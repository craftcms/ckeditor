<?php

declare(strict_types=1);

use CraftCms\Ckeditor\Data\Entry as EntryChunk;
use CraftCms\Cms\Element\Enums\PropagationMethod;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Section\Data\Section;
use CraftCms\Cms\Section\Data\SectionSiteSettings;
use CraftCms\Cms\Section\Enums\SectionType;
use CraftCms\Cms\Site\Data\Site;
use CraftCms\Cms\Site\Data\SiteGroup;
use CraftCms\Cms\Support\Facades\Drafts;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\EntryTypes;
use CraftCms\Cms\Support\Facades\Revisions;
use CraftCms\Cms\Support\Facades\Sections;
use CraftCms\Cms\Support\Facades\SiteGroups;
use CraftCms\Cms\Support\Facades\Sites;
use CraftCms\Cms\User\Models\User;

beforeEach(function () {
    $this->actingAs(User::first(), 'craft');

    $this->primarySiteId = Sites::getPrimarySite()->id;
    $this->secondSiteId = createSecondSite()->id;
});

/**
 * Creates the CKEditor setup with the given translation method, plus an owner whose primary site content has a nested entry.
 */
function createMultiSiteOwner(string $translationMethod, ?string $translationKeyFormat = null): array
{
    $setup = createCkeditorSetup([
        'translationMethod' => $translationMethod,
        'translationKeyFormat' => $translationKeyFormat,
    ], withNestedEntries: true);
    $owner = createEntry($setup['section'], $setup['entryType'], '<p>Intro</p>');
    $nested = createNestedEntry($owner, $setup['field'], $setup['nestedEntryType'], 'Original');
    $owner->setFieldValue('body', siteBody('Intro', $nested->id));
    expect(Elements::saveElement($owner))->toBeTrue();

    return [...$setup, 'owner' => $owner, 'nested' => $nested];
}

function siteBody(string $intro, int ...$entryIds): string
{
    return "<p>$intro</p>".implode('', array_map(
        fn (int $id) => sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $id),
        $entryIds,
    ));
}

function ownerForSite(Entry $owner, int $siteId, bool $drafts = false): ?Entry
{
    return Entry::find()->id($owner->id)->siteId($siteId)->drafts($drafts ? null : false)->status(null)->one();
}

/**
 * Returns the nested entry IDs referenced by the owner’s content on the given site, in order.
 *
 * @return int[]
 */
function siteEntryIds(Entry $owner, int $siteId): array
{
    preg_match_all('/data-entry-id="(\d+)"/', (string) ownerForSite($owner, $siteId)->getFieldValue('body')?->getRawContent(), $matches);

    return array_map('intval', $matches[1]);
}

function siteNestedEntry(int $id, int $siteId): ?Entry
{
    return Entry::find()->id($id)->siteId($siteId)->status(null)->one();
}

/**
 * Copies the body from one site to another, the way the Compare screen does, and returns the target site’s owner.
 */
function copyBodyToSite(Entry $owner, int $fromSiteId, int $toSiteId): Entry
{
    $to = ownerForSite($owner, $toSiteId);
    $to->setFieldValue('body', ownerForSite($owner, $fromSiteId)->getFieldValue('body')->getRawContent());
    expect(Elements::saveElement($to))->toBeTrue();

    return ownerForSite($owner, $toSiteId);
}

/**
 * Creates a third site, with the primary site’s language, in a site group of its own.
 */
function createThirdSite(): Site
{
    $group = new SiteGroup(['name' => 'Other']);
    expect(SiteGroups::saveGroup($group))->toBeTrue();

    $site = new Site([
        'groupId' => $group->id,
        'name' => 'Third',
        'handle' => 'third',
        'language' => Sites::getPrimarySite()->language,
        'baseUrl' => 'https://localhost/third/',
    ]);
    expect(Sites::saveSite($site))->toBeTrue();

    return $site;
}

/**
 * Creates an owner with a nested entry in a section that only has the primary site,
 * then adds the second site to the section and resaves the owner, as Craft’s resave job does.
 *
 * @return array{owner: Entry, nested: Entry}
 */
function createOwnerThenAddSite(string $translationMethod, int $primarySiteId, int $newSiteId): array
{
    $nestedEntryType = createEntryType('quote');
    $field = createCkeditorField([
        'translationMethod' => $translationMethod,
        'toolbar' => ['createEntry'],
        'entryTypes' => [['uid' => $nestedEntryType->uid]],
    ]);
    $entryType = createEntryType('page', [$field]);

    $section = new Section([
        'name' => 'Pages',
        'handle' => 'pages',
        'type' => SectionType::Channel,
        'entryTypes' => [$entryType->id],
        'siteSettings' => [new SectionSiteSettings(['siteId' => $primarySiteId])],
    ]);
    expect(Sections::saveSection($section))->toBeTrue();
    $section = Sections::getSectionById($section->id);

    $owner = createEntry($section, $entryType, '<p>Intro</p>');
    $nested = createNestedEntry($owner, $field, $nestedEntryType, 'Original');
    $owner->setFieldValue('body', siteBody('Intro', $nested->id));
    expect(Elements::saveElement($owner))->toBeTrue()
        ->and(ownerForSite($owner, $newSiteId))->toBeNull();

    $section->setSiteSettings([
        new SectionSiteSettings(['siteId' => $primarySiteId]),
        new SectionSiteSettings(['siteId' => $newSiteId]),
    ]);
    expect(Sections::saveSection($section))->toBeTrue()
        ->and(Elements::saveElement(ownerForSite($owner, $primarySiteId)))->toBeTrue();

    return ['owner' => $owner, 'nested' => $nested];
}

describe('fields that aren’t translatable', function () {
    it('shares nested entries across sites', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('none');

        expect(siteEntryIds($owner, $this->secondSiteId))->toBe([$nested->id])
            ->and(siteNestedEntry($nested->id, $this->secondSiteId)?->title)->toBe('Original');
    });

    it('applies content changes on one site to every site', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('none');

        $secondSiteOwner = ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', siteBody('Changed', $nested->id));
        Elements::saveElement($secondSiteOwner);

        expect((string) ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent())
            ->toContain('<p>Changed</p>');
    });
});

describe('fields translated per site', function () {
    it('keeps each site’s content and nested entries separate', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('site');

        expect(siteEntryIds($owner, $this->primarySiteId))->toBe([$nested->id])
            ->and(siteEntryIds($owner, $this->secondSiteId))->toBe([])
            ->and(siteNestedEntry($nested->id, $this->secondSiteId))->toBeNull();
    });

    it('doesn’t apply content changes on one site to the others', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('site');

        $secondSiteOwner = ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', siteBody('Zweite'));
        Elements::saveElement($secondSiteOwner);

        expect((string) ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent())
            ->toBe(siteBody('Intro', $nested->id));
    });

    it('copies content to another site with its own copies of the nested entries', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('site');

        // The Compare screen copies the value as is, and the field duplicates the nested entries on save
        $to = ownerForSite($owner, $this->secondSiteId);
        $to->setFieldValue('body', ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
        Elements::saveElement($to);

        $entryIds = siteEntryIds($owner, $this->secondSiteId);
        $copy = siteNestedEntry($entryIds[0], $this->secondSiteId);

        expect($entryIds)->toHaveCount(1)
            ->and($entryIds[0])->not->toBe($nested->id)
            ->and($copy?->title)->toBe('Original')
            ->and($copy?->primaryOwnerId)->toBe($owner->id)
            // The source site is left alone
            ->and(siteEntryIds($owner, $this->primarySiteId))->toBe([$nested->id]);
    });

    it('copies content without nested entries as is', function () {
        $setup = createCkeditorSetup(['translationMethod' => 'site']);
        $owner = createEntry($setup['section'], $setup['entryType'], '<p>Hello <strong>world</strong></p>');

        $to = ownerForSite($owner, $this->secondSiteId);
        $to->setFieldValue('body', ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
        Elements::saveElement($to);

        expect((string) ownerForSite($owner, $this->secondSiteId)->getFieldValue('body')->getRawContent())
            ->toBe('<p>Hello <strong>world</strong></p>');
    });
});

describe('translation methods', function () {
    // The second site has another language in the same site group; the third has the same language in another group
    it('shares nested entries with the sites that share the field’s value', function (string $translationMethod, ?string $keyFormat, array $shared) {
        $sites = ['second' => $this->secondSiteId, 'third' => createThirdSite()->id];
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner($translationMethod, $keyFormat);

        foreach ($sites as $handle => $siteId) {
            if ($shared[$handle]) {
                expect(siteEntryIds($owner, $siteId))->toBe([$nested->id], $handle)
                    ->and(siteNestedEntry($nested->id, $siteId)?->title)->toBe('Original', $handle);
            } else {
                expect(siteEntryIds($owner, $siteId))->toBe([], $handle)
                    ->and(siteNestedEntry($nested->id, $siteId))->toBeNull($handle);
            }
        }
    })->with([
        'not translatable' => ['none', null, ['second' => true, 'third' => true]],
        'per site' => ['site', null, ['second' => false, 'third' => false]],
        'per site group' => ['siteGroup', null, ['second' => true, 'third' => false]],
        'per language' => ['language', null, ['second' => false, 'third' => true]],
        'custom' => ['custom', "{{ site.handle == 'second' ? 'b' : 'a' }}", ['second' => false, 'third' => true]],
    ]);
});

describe('adding a site to the section', function () {
    it('gives the new site its own copies of nested entries in a field translated per site', function () {
        ['owner' => $owner, 'nested' => $nested] = createOwnerThenAddSite('site', $this->primarySiteId, $this->secondSiteId);

        $entryIds = siteEntryIds($owner, $this->secondSiteId);
        $copy = siteNestedEntry($entryIds[0] ?? 0, $this->secondSiteId);

        expect($entryIds)->toHaveCount(1)
            ->and($entryIds[0])->not->toBe($nested->id)
            ->and($copy?->title)->toBe('Original')
            ->and($copy?->primaryOwnerId)->toBe($owner->id)
            ->and(siteEntryIds($owner, $this->primarySiteId))->toBe([$nested->id])
            ->and(siteNestedEntry($nested->id, $this->primarySiteId)?->title)->toBe('Original');
    });

    it('shares nested entries with the new site in a field that isn’t translatable', function () {
        ['owner' => $owner, 'nested' => $nested] = createOwnerThenAddSite('none', $this->primarySiteId, $this->secondSiteId);

        expect(siteEntryIds($owner, $this->secondSiteId))->toBe([$nested->id])
            ->and(siteNestedEntry($nested->id, $this->secondSiteId)?->title)->toBe('Original');
    });
});

describe('drafts', function () {
    it('only applies a draft’s changes to the site they were made in', function () {
        ['owner' => $owner, 'nested' => $nested, 'field' => $field, 'nestedEntryType' => $nestedEntryType] = createMultiSiteOwner('site');
        copyBodyToSite($owner, $this->primarySiteId, $this->secondSiteId);
        $secondSiteCopyId = siteEntryIds($owner, $this->secondSiteId)[0];

        $draft = Drafts::createDraft($owner, User::first()->id);
        $secondSiteDraft = Entry::find()->id($draft->id)->siteId($this->secondSiteId)->drafts()->status(null)->one();
        $added = createNestedEntry($secondSiteDraft, $field, $nestedEntryType, 'Hinzugefügt');
        $secondSiteDraft->setFieldValue('body', siteBody('Zweite', $secondSiteCopyId, $added->id));
        expect(Elements::saveElement($secondSiteDraft))->toBeTrue();

        Drafts::applyDraft($secondSiteDraft);

        $secondSiteIds = siteEntryIds($owner, $this->secondSiteId);

        expect(siteEntryIds($owner, $this->primarySiteId))->toBe([$nested->id])
            ->and(siteNestedEntry($nested->id, $this->primarySiteId)?->title)->toBe('Original')
            ->and(array_map(fn (int $id) => siteNestedEntry($id, $this->secondSiteId)?->title, $secondSiteIds))->toBe(['Original', 'Hinzugefügt'])
            ->and($secondSiteIds[0])->toBe($secondSiteCopyId)
            ->and(siteNestedEntry($secondSiteIds[1], $this->secondSiteId)?->primaryOwnerId)->toBe($owner->id);
    });

    it('applies a draft’s changes in one site to every site when the field isn’t translatable', function () {
        ['owner' => $owner, 'nested' => $nested, 'field' => $field, 'nestedEntryType' => $nestedEntryType] = createMultiSiteOwner('none');

        $draft = Drafts::createDraft($owner, User::first()->id);
        $secondSiteDraft = Entry::find()->id($draft->id)->siteId($this->secondSiteId)->drafts()->status(null)->one();
        $added = createNestedEntry($secondSiteDraft, $field, $nestedEntryType, 'Added');
        $secondSiteDraft->setFieldValue('body', siteBody('Intro', $nested->id, $added->id));
        expect(Elements::saveElement($secondSiteDraft))->toBeTrue();

        Drafts::applyDraft($secondSiteDraft);

        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = siteEntryIds($owner, $siteId);
            expect(array_map(fn (int $id) => siteNestedEntry($id, $siteId)?->title, $entryIds))->toBe(['Original', 'Added'], "Site $siteId")
                ->and($entryIds[0])->toBe($nested->id);
        }

        expect(siteEntryIds($owner, $this->primarySiteId))->toBe(siteEntryIds($owner, $this->secondSiteId));
    });
});

describe('revisions', function () {
    it('gives each site’s content in a revision its own revisions of the nested entries', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('site');
        copyBodyToSite($owner, $this->primarySiteId, $this->secondSiteId);
        $secondSiteCopyId = siteEntryIds($owner, $this->secondSiteId)[0];

        $revisionId = Revisions::createRevision(ownerForSite($owner, $this->primarySiteId), force: true);

        foreach ([$this->primarySiteId => $nested->id, $this->secondSiteId => $secondSiteCopyId] as $siteId => $liveId) {
            $revision = Entry::find()->id($revisionId)->siteId($siteId)->revisions()->status(null)->one();
            $entryIds = embeddedEntryIds($revision);
            $copy = Entry::find()->id($entryIds[0] ?? 0)->siteId($siteId)->revisions()->status(null)->one();

            expect($entryIds)->toHaveCount(1, "Site $siteId")
                ->and($copy?->getCanonicalId())->toBe($liveId, "Site $siteId")
                ->and($copy?->title)->toBe('Original', "Site $siteId");
        }
    });
});

describe('deleting or disabling content for one site', function () {
    it('keeps shared nested entries when the owner is deleted for another site', function () {
        ['owner' => $owner, 'nested' => $nested, 'section' => $section] = createMultiSiteOwner('none');
        // Entries can only be deleted for a site when their section doesn’t propagate them to every site
        $section->propagationMethod = PropagationMethod::Custom;
        expect(Sections::saveSection($section))->toBeTrue();

        Elements::deleteElementForSite(ownerForSite($owner, $this->secondSiteId));

        expect(ownerForSite($owner, $this->secondSiteId))->toBeNull()
            ->and(siteEntryIds($owner, $this->primarySiteId))->toBe([$nested->id])
            ->and(siteNestedEntry($nested->id, $this->primarySiteId)?->title)->toBe('Original');
    });

    it('leaves out a nested entry on the sites it’s disabled for', function () {
        ['owner' => $owner, 'nested' => $nested] = createMultiSiteOwner('none');

        $secondSiteNested = siteNestedEntry($nested->id, $this->secondSiteId);
        $secondSiteNested->enabled = true;
        $secondSiteNested->setEnabledForSite(false);
        expect(Elements::saveElement($secondSiteNested))->toBeTrue();

        $renderedIds = fn (int $siteId) => ownerForSite($owner, $siteId)->getFieldValue('body')->getChunks()
            ->filter(fn ($chunk) => $chunk instanceof EntryChunk)
            ->map(fn (EntryChunk $chunk) => $chunk->entryId)
            ->values()
            ->all();

        expect($renderedIds($this->primarySiteId))->toBe([$nested->id])
            ->and($renderedIds($this->secondSiteId))->toBe([]);
    });
});

describe('unpublished drafts', function () {
    it('gives each site exactly one copy of a nested entry added before the first save', function () {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = createCkeditorSetup(['translationMethod' => 'site'], withNestedEntries: true);

        // A fresh entry starts as an unpublished draft, which the editor autosaves to every site
        $entry = new Entry(['sectionId' => $section->id, 'typeId' => $entryType->id, 'title' => 'Fresh']);
        expect(Drafts::saveElementAsDraft($entry, User::first()->id, markAsSaved: false))->toBeTrue();

        $nested = createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        expect(Elements::saveElement($draft))->toBeTrue();

        // Then it’s fully saved
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Drafts::applyDraft($draft);

        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = siteEntryIds($owner, $siteId);
            $ownedIds = Entry::find()->ownerId($owner->id)->fieldId($field->id)->siteId($siteId)->status(null)->ids();

            expect($entryIds)->toHaveCount(1)
                ->and($ownedIds)->toBe($entryIds)
                ->and(siteNestedEntry($entryIds[0], $siteId)?->title)->toBe('Added');
        }

        expect(siteEntryIds($owner, $this->primarySiteId))->not->toBe(siteEntryIds($owner, $this->secondSiteId));
    });

    it('keeps each site’s copy of a nested entry when later saves don’t post the field', function () {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = createCkeditorSetup(['translationMethod' => 'site'], withNestedEntries: true);

        $entry = new Entry(['sectionId' => $section->id, 'typeId' => $entryType->id, 'title' => 'Fresh']);
        expect(Drafts::saveElementAsDraft($entry, User::first()->id, markAsSaved: false))->toBeTrue();

        $nested = createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        expect(Elements::saveElement($draft))->toBeTrue();

        // The editor only posts changed values, so the next autosave doesn’t include the field
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->title = 'Fresh (edited)';
        $draft->propagateAll = true;
        expect(Elements::saveElement($draft))->toBeTrue();

        // Neither does the full save
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Drafts::applyDraft($draft);

        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = siteEntryIds($owner, $siteId);
            $ownedIds = Entry::find()->ownerId($owner->id)->fieldId($field->id)->siteId($siteId)->status(null)->ids();

            expect($entryIds)->toHaveCount(1)
                ->and($ownedIds)->toBe($entryIds)
                ->and(siteNestedEntry($entryIds[0], $siteId)?->title)->toBe('Added');
        }

        expect(siteEntryIds($owner, $this->secondSiteId))->not->toBe([$nested->id]);
    });

    it('doesn’t copy nested entries to other sites when autosaving a required field', function () {
        [
            'field' => $field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = createCkeditorSetup(['translationMethod' => 'site'], withNestedEntries: true);

        $entryType->getFieldLayout()->getCustomFieldElements()[0]->required = true;
        expect(EntryTypes::saveEntryType($entryType))->toBeTrue();

        $entry = new Entry(['sectionId' => $section->id, 'typeId' => $entryType->id, 'title' => 'Fresh']);
        expect(Drafts::saveElementAsDraft($entry, User::first()->id, markAsSaved: false))->toBeTrue();
        $nested = createNestedEntry($entry, $field, $nestedEntryType, 'Added');

        // An autosave that only saves the draft’s own site
        $draft = ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', siteBody('Intro', $nested->id));
        expect(Elements::saveElement($draft, runValidation: false))->toBeTrue();

        expect(ownerForSite($entry, $this->secondSiteId, drafts: true)->getFieldValue('body'))->toBeNull()
            ->and(Entry::find()->ownerId($entry->id)->fieldId($field->id)->siteId($this->secondSiteId)->drafts(null)->status(null)->ids())->toBe([]);
    });
});

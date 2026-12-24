<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Attribute\Skip;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\enums\PropagationMethod;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use craft\models\Site;
use craft\models\SiteGroup;

/**
 * Covers nested entries on several sites: each translation method, copying content between sites,
 * drafts and revisions, adding a site to the section, and deleting or disabling content for one site.
 */
class MultiSiteNestedEntriesTest extends Unit
{
    use CkeditorTestHelpers;

    private int $primarySiteId;
    private int $secondSiteId;

    protected function _before(): void
    {
        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());

        $this->primarySiteId = Craft::$app->getSites()->getPrimarySite()->id;
        $this->secondSiteId = $this->createSecondSite()->id;
    }

    protected function _after(): void
    {
        Craft::$app->getUser()->setIdentity(null);
    }

    // Fields that aren’t translatable

    public function testSharesNestedEntriesAcrossSites(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->secondSiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->secondSiteId)?->title);
    }

    public function testAppliesContentChangesOnOneSiteToEverySite(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        $secondSiteOwner = $this->ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', $this->siteBody('Changed', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteOwner));

        self::assertStringContainsString('<p>Changed</p>', $this->ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
    }

    // Fields translated per site

    public function testKeepsEachSitesContentAndNestedEntriesSeparate(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
        self::assertSame([], $this->siteEntryIds($owner, $this->secondSiteId));
        self::assertNull($this->siteNestedEntry($nested->id, $this->secondSiteId));
    }

    public function testDoesntApplyContentChangesOnOneSiteToTheOthers(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        $secondSiteOwner = $this->ownerForSite($owner, $this->secondSiteId);
        $secondSiteOwner->setFieldValue('body', $this->siteBody('Zweite'));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteOwner));

        self::assertSame($this->siteBody('Intro', $nested->id), $this->ownerForSite($owner, $this->primarySiteId)->getFieldValue('body')->getRawContent());
    }

    public function testCopiesContentToAnotherSiteWithItsOwnCopiesOfTheNestedEntries(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);

        $this->copyBodyToSecondSite($owner);

        $entryIds = $this->siteEntryIds($owner, $this->secondSiteId);
        $copy = $this->siteNestedEntry($entryIds[0], $this->secondSiteId);

        self::assertCount(1, $entryIds);
        self::assertNotSame($nested->id, $entryIds[0]);
        self::assertSame('Original', $copy?->title);
        self::assertSame($owner->id, $copy?->primaryOwnerId);
        // The source site is left alone
        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
    }

    public function testCopiesContentWithoutNestedEntriesAsIs(): void
    {
        $setup = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE]);
        $owner = $this->createEntry($setup['section'], $setup['entryType'], '<p>Hello <strong>world</strong></p>');

        $this->copyBodyToSecondSite($owner);

        self::assertSame('<p>Hello <strong>world</strong></p>', $this->ownerForSite($owner, $this->secondSiteId)->getFieldValue('body')->getRawContent());
    }

    // Translation methods

    /**
     * Each site’s handle maps to whether it shares the primary site’s content and nested entries.
     * The second site has another language in the same site group; the third has the same language in another group.
     */
    public static function translationMethodProvider(): array
    {
        return [
            'not translatable' => [Field::TRANSLATION_METHOD_NONE, null, ['second' => true, 'third' => true]],
            'per site' => [Field::TRANSLATION_METHOD_SITE, null, ['second' => false, 'third' => false]],
            'per site group' => [Field::TRANSLATION_METHOD_SITE_GROUP, null, ['second' => true, 'third' => false]],
            'per language' => [Field::TRANSLATION_METHOD_LANGUAGE, null, ['second' => false, 'third' => true]],
            'custom' => [Field::TRANSLATION_METHOD_CUSTOM, "{{ site.handle == 'second' ? 'b' : 'a' }}", ['second' => false, 'third' => true]],
        ];
    }

    /**
     * @dataProvider translationMethodProvider
     * @param array<string, bool> $shared
     */
    public function testSharesNestedEntriesWithTheSitesThatShareTheFieldsValue(string $translationMethod, ?string $keyFormat, array $shared): void
    {
        $sites = ['second' => $this->secondSiteId, 'third' => $this->createThirdSite()->id];
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner($translationMethod, $keyFormat);

        foreach ($sites as $handle => $siteId) {
            if ($shared[$handle]) {
                self::assertSame([$nested->id], $this->siteEntryIds($owner, $siteId), $handle);
                self::assertSame('Original', $this->siteNestedEntry($nested->id, $siteId)?->title, $handle);
            } else {
                self::assertSame([], $this->siteEntryIds($owner, $siteId), $handle);
                self::assertNull($this->siteNestedEntry($nested->id, $siteId), $handle);
            }
        }
    }

    // Adding a site to the section

    public function testGivesANewSiteItsOwnCopiesOfNestedEntriesInAFieldTranslatedPerSite(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createOwnerThenAddSecondSite(Field::TRANSLATION_METHOD_SITE);

        $entryIds = $this->siteEntryIds($owner, $this->secondSiteId);
        $copy = $this->siteNestedEntry($entryIds[0] ?? 0, $this->secondSiteId);

        self::assertCount(1, $entryIds);
        self::assertNotSame($nested->id, $entryIds[0]);
        self::assertSame('Original', $copy?->title);
        self::assertSame($owner->id, $copy?->primaryOwnerId);
        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->primarySiteId)?->title);
    }

    public function testSharesNestedEntriesWithANewSiteInAFieldThatIsntTranslatable(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createOwnerThenAddSecondSite(Field::TRANSLATION_METHOD_NONE);

        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->secondSiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->secondSiteId)?->title);
    }

    // Drafts

    public function testOnlyAppliesADraftsChangesToTheSiteTheyWereMadeIn(): void
    {
        ['owner' => $owner, 'nested' => $nested, 'field' => $field, 'nestedEntryType' => $nestedEntryType]
            = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);
        $this->copyBodyToSecondSite($owner);
        $secondSiteCopyId = $this->siteEntryIds($owner, $this->secondSiteId)[0];

        $draft = Craft::$app->getDrafts()->createDraft($owner, User::find()->admin()->one()->id);
        $secondSiteDraft = Entry::find()->id($draft->id)->siteId($this->secondSiteId)->drafts()->status(null)->one();
        $added = $this->createNestedEntry($secondSiteDraft, $field, $nestedEntryType, 'Hinzugefügt');
        $secondSiteDraft->setFieldValue('body', $this->siteBody('Zweite', $secondSiteCopyId, $added->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteDraft));

        Craft::$app->getDrafts()->applyDraft($secondSiteDraft);

        $secondSiteIds = $this->siteEntryIds($owner, $this->secondSiteId);
        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->primarySiteId)?->title);
        self::assertSame(
            ['Original', 'Hinzugefügt'],
            array_map(fn(int $id) => $this->siteNestedEntry($id, $this->secondSiteId)?->title, $secondSiteIds),
        );
        self::assertSame($secondSiteCopyId, $secondSiteIds[0]);
        self::assertSame($owner->id, $this->siteNestedEntry($secondSiteIds[1], $this->secondSiteId)?->primaryOwnerId);
    }

    public function testAppliesADraftsChangesInOneSiteToEverySiteWhenTheFieldIsntTranslatable(): void
    {
        ['owner' => $owner, 'nested' => $nested, 'field' => $field, 'nestedEntryType' => $nestedEntryType]
            = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        $draft = Craft::$app->getDrafts()->createDraft($owner, User::find()->admin()->one()->id);
        $secondSiteDraft = Entry::find()->id($draft->id)->siteId($this->secondSiteId)->drafts()->status(null)->one();
        $added = $this->createNestedEntry($secondSiteDraft, $field, $nestedEntryType, 'Added');
        $secondSiteDraft->setFieldValue('body', $this->siteBody('Intro', $nested->id, $added->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteDraft));

        Craft::$app->getDrafts()->applyDraft($secondSiteDraft);

        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = $this->siteEntryIds($owner, $siteId);
            self::assertSame(['Original', 'Added'], array_map(fn(int $id) => $this->siteNestedEntry($id, $siteId)?->title, $entryIds), "Site $siteId");
            self::assertSame($nested->id, $entryIds[0]);
        }
        self::assertSame($this->siteEntryIds($owner, $this->primarySiteId), $this->siteEntryIds($owner, $this->secondSiteId));
    }

    // Revisions

    public function testGivesEachSitesContentInARevisionItsOwnRevisionsOfTheNestedEntries(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_SITE);
        $this->copyBodyToSecondSite($owner);
        $secondSiteCopyId = $this->siteEntryIds($owner, $this->secondSiteId)[0];

        $revisionId = Craft::$app->getRevisions()->createRevision($this->ownerForSite($owner, $this->primarySiteId), force: true);

        foreach ([$this->primarySiteId => $nested->id, $this->secondSiteId => $secondSiteCopyId] as $siteId => $liveId) {
            $revision = Entry::find()->id($revisionId)->siteId($siteId)->revisions()->status(null)->one();
            $entryIds = $this->embeddedEntryIds($revision);
            $copy = Entry::find()->id($entryIds[0] ?? 0)->siteId($siteId)->revisions()->status(null)->one();

            self::assertCount(1, $entryIds, "Site $siteId");
            self::assertSame($liveId, $copy?->getCanonicalId(), "Site $siteId");
            self::assertSame('Original', $copy?->title, "Site $siteId");
        }
    }

    // Deleting or disabling content for one site

    public function testKeepsSharedNestedEntriesWhenTheOwnerIsDeletedForAnotherSite(): void
    {
        ['owner' => $owner, 'nested' => $nested, 'section' => $section] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);
        // Entries can only be deleted for a site when their section doesn’t propagate them to every site
        $section->propagationMethod = PropagationMethod::Custom;
        self::assertTrue(Craft::$app->getEntries()->saveSection($section));

        Craft::$app->getElements()->deleteElementForSite($this->ownerForSite($owner, $this->secondSiteId));

        self::assertNull($this->ownerForSite($owner, $this->secondSiteId));
        self::assertSame([$nested->id], $this->siteEntryIds($owner, $this->primarySiteId));
        self::assertSame('Original', $this->siteNestedEntry($nested->id, $this->primarySiteId)?->title);
    }

    public function testLeavesOutANestedEntryOnTheSitesItsDisabledFor(): void
    {
        ['owner' => $owner, 'nested' => $nested] = $this->createMultiSiteOwner(Field::TRANSLATION_METHOD_NONE);

        $secondSiteNested = $this->siteNestedEntry($nested->id, $this->secondSiteId);
        $secondSiteNested->enabled = true;
        $secondSiteNested->setEnabledForSite(false);
        self::assertTrue(Craft::$app->getElements()->saveElement($secondSiteNested));

        $renderedIds = fn(int $siteId) => $this->ownerForSite($owner, $siteId)->getFieldValue('body')->getChunks()
            ->filter(fn($chunk) => $chunk instanceof EntryChunk)
            ->map(fn(EntryChunk $chunk) => $chunk->entryId)
            ->values()
            ->all();

        self::assertSame([$nested->id], $renderedIds($this->primarySiteId));
        self::assertSame([], $renderedIds($this->secondSiteId));
    }

    // Unpublished drafts

    public function testGivesEachSiteExactlyOneCopyOfANestedEntryAddedBeforeTheFirstSave(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        // A fresh entry starts as an unpublished draft, which the editor autosaves to every site
        $entry = $this->createUnpublishedDraft($section);

        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // Then it’s fully saved
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Craft::$app->getDrafts()->applyDraft($draft);

        $this->assertEachSiteHasOneCopy($owner, $field, 'Added');
        self::assertNotSame($this->siteEntryIds($owner, $this->primarySiteId), $this->siteEntryIds($owner, $this->secondSiteId));
    }

    #[Skip('5.x bug: after applying the draft, the second site’s content points at a different nested entry than the one the site owns')]
    public function testKeepsEachSitesCopyOfANestedEntryWhenLaterSavesDontPostTheField(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        $entry = $this->createUnpublishedDraft($section);

        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // The editor only posts changed values, so the next autosave doesn’t include the field
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->title = 'Fresh (edited)';
        $draft->propagateAll = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft));

        // Neither does the full save
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->propagateAll = true;
        $owner = Craft::$app->getDrafts()->applyDraft($draft);

        $this->assertEachSiteHasOneCopy($owner, $field, 'Added');
        self::assertNotSame([$nested->id], $this->siteEntryIds($owner, $this->secondSiteId));
    }

    public function testDoesntCopyNestedEntriesToOtherSitesWhenAutosavingARequiredField(): void
    {
        ['field' => $field, 'section' => $section, 'entryType' => $entryType, 'nestedEntryType' => $nestedEntryType]
            = $this->createCkeditorSetup(['translationMethod' => Field::TRANSLATION_METHOD_SITE], withNestedEntries: true);

        $entryType->getFieldLayout()->getCustomFieldElements()[0]->required = true;
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($entryType));

        $entry = $this->createUnpublishedDraft($section);
        $nested = $this->createNestedEntry($entry, $field, $nestedEntryType, 'Added');

        // An autosave that only saves the draft’s own site
        $draft = $this->ownerForSite($entry, $this->primarySiteId, drafts: true);
        $draft->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($draft, false));

        self::assertNull($this->ownerForSite($entry, $this->secondSiteId, drafts: true)->getFieldValue('body'));
        self::assertSame([], Entry::find()->ownerId($entry->id)->fieldId($field->id)->siteId($this->secondSiteId)->drafts(null)->status(null)->ids());
    }

    /**
     * Creates the CKEditor setup with the given translation method, plus an owner whose primary site content has a nested entry.
     */
    private function createMultiSiteOwner(string $translationMethod, ?string $translationKeyFormat = null): array
    {
        $setup = $this->createCkeditorSetup([
            'translationMethod' => $translationMethod,
            'translationKeyFormat' => $translationKeyFormat,
        ], withNestedEntries: true);
        $owner = $this->createEntry($setup['section'], $setup['entryType'], '<p>Intro</p>');
        $nested = $this->createNestedEntry($owner, $setup['field'], $setup['nestedEntryType'], 'Original');
        $owner->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        return [...$setup, 'owner' => $owner, 'nested' => $nested];
    }

    /**
     * Creates an owner with a nested entry in a section that only has the primary site,
     * then adds the second site to the section and resaves the owner, as Craft’s resave job does.
     */
    private function createOwnerThenAddSecondSite(string $translationMethod): array
    {
        $nestedEntryType = $this->createEntryType('quote');
        $field = $this->createCkeditorField([
            'translationMethod' => $translationMethod,
            'toolbar' => ['createEntry'],
            'entryTypes' => [$nestedEntryType],
        ]);
        $entryType = $this->createEntryType('page', [$field]);

        $section = new Section([
            'name' => 'Pages',
            'handle' => 'pages',
            'type' => Section::TYPE_CHANNEL,
            'siteSettings' => [new Section_SiteSettings(['siteId' => $this->primarySiteId, 'hasUrls' => false])],
        ]);
        $section->setEntryTypes([$entryType]);
        self::assertTrue(Craft::$app->getEntries()->saveSection($section));

        $owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
        $nested = $this->createNestedEntry($owner, $field, $nestedEntryType, 'Original');
        $owner->setFieldValue('body', $this->siteBody('Intro', $nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));
        self::assertNull($this->ownerForSite($owner, $this->secondSiteId));

        $section->setSiteSettings([
            new Section_SiteSettings(['siteId' => $this->primarySiteId, 'hasUrls' => false]),
            new Section_SiteSettings(['siteId' => $this->secondSiteId, 'hasUrls' => false]),
        ]);
        self::assertTrue(Craft::$app->getEntries()->saveSection($section));
        self::assertTrue(Craft::$app->getElements()->saveElement($this->ownerForSite($owner, $this->primarySiteId)));

        return ['owner' => $owner, 'nested' => $nested];
    }

    /**
     * Creates a third site, with the primary site’s language, in a site group of its own.
     */
    private function createThirdSite(): Site
    {
        $group = new SiteGroup(['name' => 'Other']);
        self::assertTrue(Craft::$app->getSites()->saveGroup($group));

        $site = new Site([
            'groupId' => $group->id,
            'name' => 'Third',
            'handle' => 'third',
            'language' => Craft::$app->getSites()->getPrimarySite()->language,
            'hasUrls' => true,
            'baseUrl' => 'https://localhost/third/',
        ]);
        self::assertTrue(Craft::$app->getSites()->saveSite($site));

        return $site;
    }

    private function createUnpublishedDraft(Section $section): Entry
    {
        $entry = new Entry([
            'sectionId' => $section->id,
            'typeId' => $section->getEntryTypes()[0]->id,
            'title' => 'Fresh',
        ]);
        self::assertTrue(Craft::$app->getDrafts()->saveElementAsDraft($entry, User::find()->admin()->one()->id, markAsSaved: false));

        return $entry;
    }

    private function assertEachSiteHasOneCopy(Entry $owner, Field $field, string $title): void
    {
        foreach ([$this->primarySiteId, $this->secondSiteId] as $siteId) {
            $entryIds = $this->siteEntryIds($owner, $siteId);
            $ownedIds = array_map('intval', Entry::find()->ownerId($owner->id)->fieldId($field->id)->siteId($siteId)->status(null)->ids());

            self::assertCount(1, $entryIds);
            self::assertSame($entryIds, $ownedIds, "Site $siteId");
            self::assertSame($title, $this->siteNestedEntry($entryIds[0], $siteId)?->title);
        }
    }

    /**
     * Copies the body from the primary site to the second one, the way the “Copy value from site” action does.
     */
    private function copyBodyToSecondSite(Entry $owner): void
    {
        $to = $this->ownerForSite($owner, $this->secondSiteId);
        /** @var Field $field */
        $field = $to->getFieldLayout()->getFieldByHandle('body');
        $field->copyCrossSiteValue($this->ownerForSite($owner, $this->primarySiteId), $to);
        self::assertTrue(Craft::$app->getElements()->saveElement($to));
    }

    private function siteBody(string $intro, int ...$entryIds): string
    {
        return "<p>$intro</p>" . $this->entryEmbeds(...$entryIds);
    }

    private function ownerForSite(Entry $owner, int $siteId, bool $drafts = false): ?Entry
    {
        return Entry::find()->id($owner->id)->siteId($siteId)->drafts($drafts ? null : false)->status(null)->one();
    }

    /**
     * Returns the nested entry IDs referenced by the owner’s content on the given site, in order.
     *
     * @return int[]
     */
    private function siteEntryIds(Entry $owner, int $siteId): array
    {
        return $this->embeddedEntryIds($this->ownerForSite($owner, $siteId));
    }

    private function siteNestedEntry(int $id, int $siteId): ?Entry
    {
        return Entry::find()->id($id)->siteId($siteId)->status(null)->one();
    }
}

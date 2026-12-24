<?php

declare(strict_types=1);

use CraftCms\Cms\Element\Validation\ElementRules;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Field\PlainText;
use CraftCms\Cms\Support\Facades\Drafts;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\Entries;
use CraftCms\Cms\Support\Facades\EntryTypes;
use CraftCms\Cms\Support\Facades\Fields;
use CraftCms\Cms\Support\Facades\Sections;
use CraftCms\Cms\User\Models\User;

beforeEach(function () {
    $this->actingAs(User::first(), 'craft');

    [
        'field' => $this->field,
        'section' => $this->section,
        'entryType' => $this->entryType,
        'nestedEntryType' => $this->nestedEntryType,
    ] = createCkeditorSetup(withNestedEntries: true);

    $this->owner = createEntry($this->section, $this->entryType, '<p>Intro</p>');
    $this->nested = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Original');
    saveBody($this->owner, $this->nested->id);
});

/**
 * Saves the element with the given nested entry IDs placed after an intro paragraph.
 */
function saveBody(Entry $element, int ...$entryIds): void
{
    $element->setFieldValue('body', '<p>Intro</p>'.implode('', array_map(
        fn (int $id) => sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $id),
        $entryIds,
    )));

    expect(Elements::saveElement($element))->toBeTrue();
}

/**
 * Returns the nested entry IDs referenced by the element’s saved content, in order.
 *
 * @return int[]
 */
function bodyEntryIds(Entry $element): array
{
    $element = Entry::find()->id($element->id)->drafts(null)->status(null)->one();
    preg_match_all('/data-entry-id="(\d+)"/', $element->getFieldValue('body')->getRawContent(), $matches);

    return array_map('intval', $matches[1]);
}

function findNestedEntry(int $id, bool $trashed = false): ?Entry
{
    return Entry::find()->id($id)->status(null)->drafts(null)->trashed($trashed)->one();
}

/**
 * Returns the titles of the given nested entries, or null for any that can’t be found.
 *
 * @param  int[]  $entryIds
 * @return array<string|null>
 */
function nestedEntryTitles(array $entryIds): array
{
    return array_map(fn (int $id) => findNestedEntry($id)?->title, $entryIds);
}

/**
 * Returns the IDs of the entries an owner has in the given field, in their saved order.
 *
 * @return int[]
 */
function ownedEntryIds(int $ownerId, int $fieldId): array
{
    return array_map('intval', Entry::find()->ownerId($ownerId)->fieldId($fieldId)->status(null)->ids());
}

/**
 * Creates a new entry the way the control panel does, as an unpublished draft.
 */
function createUnpublishedOwner(Entry $like): Entry
{
    $entry = new Entry(['sectionId' => $like->sectionId, 'typeId' => $like->typeId, 'title' => 'Fresh']);
    expect(Drafts::saveElementAsDraft($entry, User::first()->id, markAsSaved: false))->toBeTrue();

    return $entry;
}

describe('drafts', function () {
    beforeEach(function () {
        $this->draft = Drafts::createDraft($this->owner, User::first()->id);
    });

    it('shares the owner’s nested entries with a new draft', function () {
        expect(bodyEntryIds($this->draft))->toBe([$this->nested->id])
            ->and(Entry::find()->id($this->nested->id)->ownerId($this->draft->id)->status(null)->exists())->toBeTrue();
    });

    it('doesn’t change the owner until the draft is applied', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        expect(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(bodyEntryIds($this->draft))->toBe([$this->nested->id, $added->id]);
    });

    it('points the owner’s content at the new entries once the draft is applied', function () {
        // An existing entry edited in the draft gets copied for it, as the editor does via `duplicate-nested-entry`
        $copy = Elements::duplicateElement($this->nested, [
            'primaryOwnerId' => $this->draft->id,
            'ownerId' => $this->draft->id,
        ]);
        $copy->title = 'Edited';
        Elements::saveElement($copy);

        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $copy->id, $added->id);

        Drafts::applyDraft($this->draft);

        $entryIds = bodyEntryIds($this->owner);
        $entries = array_map(fn (int $id) => findNestedEntry($id), $entryIds);

        expect($entryIds)->toHaveCount(2)
            ->not->toContain($this->nested->id, $copy->id, $added->id)
            ->and(array_map(fn (?Entry $entry) => $entry?->title, $entries))->toBe(['Edited', 'Added'])
            ->and(array_map(fn (Entry $entry) => $entry->primaryOwnerId, $entries))->toBe([$this->owner->id, $this->owner->id])
            ->and(array_map(fn (Entry $entry) => $entry->fieldId, $entries))->toBe([$this->field->id, $this->field->id]);
    });

    it('keeps unchanged entries and moves entries added in the draft to the owner', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        Drafts::applyDraft($this->draft);

        $entryIds = bodyEntryIds($this->owner);
        $newEntry = findNestedEntry($entryIds[1]);

        expect($entryIds)->toHaveCount(2)
            ->and($entryIds[0])->toBe($this->nested->id)
            ->and($entryIds[1])->not->toBe($added->id)
            ->and($newEntry?->title)->toBe('Added')
            ->and($newEntry?->primaryOwnerId)->toBe($this->owner->id);
    });

    it('removes the draft’s own copies once the draft is applied', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        Drafts::applyDraft($this->draft);

        expect(findNestedEntry($added->id))->toBeNull()
            ->and(findNestedEntry($added->id, trashed: true))->toBeNull();
    });

    it('trashes entries replaced by the draft once it’s applied', function () {
        $copy = Elements::duplicateElement($this->nested, [
            'primaryOwnerId' => $this->draft->id,
            'ownerId' => $this->draft->id,
        ]);
        saveBody($this->draft, $copy->id);

        Drafts::applyDraft($this->draft);

        expect(findNestedEntry($this->nested->id))->toBeNull()
            ->and(findNestedEntry($this->nested->id, trashed: true))->not->toBeNull();
    });

    it('trashes entries removed in the draft once it’s applied', function () {
        saveBody($this->draft);

        expect(findNestedEntry($this->nested->id))->not->toBeNull();

        Drafts::applyDraft($this->draft);

        expect(bodyEntryIds($this->owner))->toBe([])
            ->and(findNestedEntry($this->nested->id))->toBeNull()
            ->and(findNestedEntry($this->nested->id, trashed: true))->not->toBeNull();
    });

    it('applies a provisional draft’s nested entries to the owner', function () {
        // The editor autosaves changes to a provisional draft, then applies it when the entry is saved
        $draft = Drafts::createDraft($this->owner, User::first()->id, provisional: true);
        $added = createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($draft, $this->nested->id, $added->id);

        Drafts::applyDraft($draft);

        $entryIds = bodyEntryIds($this->owner);

        expect(nestedEntryTitles($entryIds))->toBe(['Original', 'Added'])
            ->and($entryIds[0])->toBe($this->nested->id)
            ->and(findNestedEntry($entryIds[1])->primaryOwnerId)->toBe($this->owner->id)
            ->and(Entry::find()->draftOf($this->owner)->provisionalDrafts()->status(null)->exists())->toBeFalse();
    });

    it('gives a draft the entries added to its owner after it was created', function () {
        // Craft compares change dates to the second
        sleep(1);
        $live = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Live');
        saveBody($this->owner, $this->nested->id, $live->id);

        // The control panel merges the owner’s changes whenever it loads the draft
        $draft = Entry::find()->id($this->draft->id)->drafts()->status(null)->one();
        Elements::mergeCanonicalChanges($draft);

        expect(bodyEntryIds($draft))->toBe([$this->nested->id, $live->id])
            ->and(Entry::find()->id($live->id)->ownerId($draft->id)->status(null)->exists())->toBeTrue();

        Drafts::applyDraft($draft);

        expect(bodyEntryIds($this->owner))->toBe([$this->nested->id, $live->id])
            ->and(findNestedEntry($live->id))->not->toBeNull();
    });

    it('keeps the draft’s content when it’s applied after the owner changed', function () {
        $draftAdded = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'From the draft');
        saveBody($this->draft, $this->nested->id, $draftAdded->id);

        sleep(1);
        $live = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Live');
        saveBody($this->owner, $live->id, $this->nested->id);

        $draft = Entry::find()->id($this->draft->id)->drafts()->status(null)->one();
        Elements::mergeCanonicalChanges($draft);
        Drafts::applyDraft($draft);

        $entryIds = bodyEntryIds($this->owner);

        expect(nestedEntryTitles($entryIds))->toBe(['Original', 'From the draft'])
            ->and(ownedEntryIds($this->owner->id, $this->field->id))->toBe($entryIds)
            ->and(findNestedEntry($live->id))->toBeNull();
    });

    it('keeps nested entries when saving a draft as a new draft', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        // “Save as a new draft”, then the source draft is discarded
        $draft = Entry::find()->id($this->draft->id)->drafts()->status(null)->one();
        $newDraft = Elements::duplicateElement($draft, [
            'isProvisionalDraft' => false,
            'draftId' => $draft->draftId,
        ], copyModifiedFields: true);
        expect(Elements::deleteElement($draft, true))->toBeTrue();

        $entryIds = bodyEntryIds($newDraft);

        expect(nestedEntryTitles($entryIds))->toBe(['Original', 'Added'])
            ->and($entryIds[0])->toBe($this->nested->id)
            ->and($entryIds[1])->not->toBe($added->id)
            ->and(findNestedEntry($entryIds[1])->primaryOwnerId)->toBe($newDraft->id);

        Drafts::applyDraft(Entry::find()->id($newDraft->id)->drafts()->status(null)->one());

        expect(nestedEntryTitles(bodyEntryIds($this->owner)))->toBe(['Original', 'Added']);
    });

    it('only deletes the entries added in a draft when the draft is deleted', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        expect(Elements::deleteElement($this->draft, true))->toBeTrue();

        expect(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(findNestedEntry($this->nested->id))->not->toBeNull()
            ->and(findNestedEntry($added->id))->toBeNull()
            ->and(findNestedEntry($added->id, trashed: true))->toBeNull();
    });

    it('keeps an entry that’s removed from a draft and put back', function () {
        saveBody($this->draft);
        // Undone, so the draft’s content points at the entry again
        saveBody($this->draft, $this->nested->id);

        expect(Entry::find()->id($this->nested->id)->ownerId($this->draft->id)->status(null)->exists())->toBeTrue();

        Drafts::applyDraft($this->draft);

        expect(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(findNestedEntry($this->nested->id)?->title)->toBe('Original');
    });

    it('gives the editor the new entry IDs once the draft is applied', function () {
        $added = createNestedEntry($this->draft, $this->field, $this->nestedEntryType, 'Added');
        saveBody($this->draft, $this->nested->id, $added->id);

        Drafts::applyDraft($this->draft);

        $response = $this->postJson(cpAction('field-value'), [
            'ownerId' => $this->owner->id,
            'layoutElementUid' => $this->entryType->getFieldLayout()->getCustomFieldElements()[0]->uid,
        ])->assertOk();

        foreach (bodyEntryIds($this->owner) as $id) {
            expect($response->json('value'))->toContain(sprintf('data-entry-id="%s"', $id));
        }

        expect($response->json('value'))->not->toContain(sprintf('data-entry-id="%s"', $added->id));
    });
});

describe('new entries', function () {
    it('gives a new entry the nested entries added before its first save', function () {
        $entry = createUnpublishedOwner($this->owner);
        $nested = createNestedEntry($entry, $this->field, $this->nestedEntryType, 'Added');
        saveBody($entry, $nested->id);

        $owner = Drafts::applyDraft(Entry::find()->id($entry->id)->drafts()->status(null)->one());

        $entryIds = bodyEntryIds($owner);
        $saved = findNestedEntry($entryIds[0] ?? 0);

        expect($owner->getIsDraft())->toBeFalse()
            ->and(nestedEntryTitles($entryIds))->toBe(['Added'])
            ->and($saved->getIsDraft())->toBeFalse()
            ->and($saved->primaryOwnerId)->toBe($owner->id)
            ->and(ownedEntryIds($owner->id, $this->field->id))->toBe($entryIds);
    });

    it('deletes the nested entries of a new entry that’s discarded', function () {
        $entry = createUnpublishedOwner($this->owner);
        $nested = createNestedEntry($entry, $this->field, $this->nestedEntryType, 'Added');
        saveBody($entry, $nested->id);

        expect(Elements::deleteElement($entry, true))->toBeTrue();

        expect(findNestedEntry($nested->id))->toBeNull()
            ->and(findNestedEntry($nested->id, trashed: true))->toBeNull();
    });
});

describe('duplicating the owner', function () {
    it('copies the nested entries and points the copy’s content at them', function () {
        $second = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        saveBody($this->owner, $this->nested->id, $second->id);

        $duplicate = Elements::duplicateElement($this->owner);

        $entryIds = bodyEntryIds($duplicate);
        $entries = array_map(fn (int $id) => findNestedEntry($id), $entryIds);

        expect($entryIds)->toHaveCount(2)
            ->not->toContain($this->nested->id, $second->id)
            ->and(array_map(fn (?Entry $entry) => $entry?->title, $entries))->toBe(['Original', 'Second'])
            ->and(array_map(fn (Entry $entry) => $entry->primaryOwnerId, $entries))->toBe([$duplicate->id, $duplicate->id]);
    });

    it('leaves the original owner and its nested entries alone', function () {
        Elements::duplicateElement($this->owner);

        expect(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(findNestedEntry($this->nested->id)->primaryOwnerId)->toBe($this->owner->id);
    });

    it('keeps the nested entries in content order', function () {
        // Created in a different order from the one they appear in
        $second = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        $third = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Third');
        saveBody($this->owner, $third->id, $this->nested->id, $second->id);

        $duplicate = Elements::duplicateElement($this->owner);

        expect(nestedEntryTitles(bodyEntryIds($duplicate)))->toBe(['Third', 'Original', 'Second'])
            ->and(nestedEntryTitles(ownedEntryIds($duplicate->id, $this->field->id)))->toBe(['Third', 'Original', 'Second']);
    });

    it('copies entries nested within nested entries', function () {
        // A nested entry type with the same CKEditor field, so its entries can have their own nested entries
        $groupType = createEntryType('group', [$this->field]);
        $field = Fields::getFieldById($this->field->id);
        $field->setEntryTypes([['uid' => $this->nestedEntryType->uid], ['uid' => $groupType->uid]]);
        expect(Fields::saveField($field))->toBeTrue();

        $owner = createEntry($this->section, $this->entryType, '<p>Intro</p>', 'Another entry');
        $group = createNestedEntry($owner, $field, $groupType, 'Group');
        $inner = createNestedEntry($group, $field, $this->nestedEntryType, 'Inner');
        $group->setFieldValue('body', entryEmbeds($inner->id));
        expect(Elements::saveElement($group))->toBeTrue();
        saveBody($owner, $group->id);

        $duplicate = Elements::duplicateElement($owner);

        $groupCopy = findNestedEntry(bodyEntryIds($duplicate)[0] ?? 0);
        $innerIds = embeddedEntryIds($groupCopy);
        $innerCopy = findNestedEntry($innerIds[0] ?? 0);

        expect($groupCopy?->id)->not->toBe($group->id)
            ->and($groupCopy?->primaryOwnerId)->toBe($duplicate->id)
            ->and($innerIds)->toHaveCount(1)
            ->and($innerCopy?->id)->not->toBe($inner->id)
            ->and($innerCopy?->title)->toBe('Inner')
            ->and($innerCopy?->primaryOwnerId)->toBe($groupCopy?->id)
            // The original group keeps its own inner entry
            ->and(embeddedEntryIds(findNestedEntry($group->id)))->toBe([$inner->id]);
    });
});

describe('deleting and restoring the owner', function () {
    it('trashes and restores the nested entries with their owner', function () {
        expect(Elements::deleteElement($this->owner))->toBeTrue()
            ->and(findNestedEntry($this->nested->id, trashed: true))->not->toBeNull();

        $owner = Entry::find()->id($this->owner->id)->trashed()->status(null)->one();
        expect(Elements::restoreElement($owner))->toBeTrue();

        expect(findNestedEntry($this->nested->id)?->primaryOwnerId)->toBe($this->owner->id)
            ->and(bodyEntryIds($this->owner))->toBe([$this->nested->id]);
    });
});

describe('removing nested entries from the content', function () {
    it('trashes an entry removed from the content', function () {
        saveBody($this->owner);

        expect(findNestedEntry($this->nested->id))->toBeNull()
            ->and(findNestedEntry($this->nested->id, trashed: true))->not->toBeNull();
    });

    it('only trashes the entries that were removed', function () {
        $second = createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        saveBody($this->owner, $this->nested->id, $second->id);

        saveBody($this->owner, $second->id);

        expect(findNestedEntry($this->nested->id))->toBeNull()
            ->and(findNestedEntry($second->id))->not->toBeNull();
    });

    it('restores an entry that’s put back into the content', function () {
        saveBody($this->owner);
        saveBody($this->owner, $this->nested->id);

        $restored = findNestedEntry($this->nested->id);

        expect($restored)->not->toBeNull()
            ->and($restored->primaryOwnerId)->toBe($this->owner->id)
            ->and(bodyEntryIds($this->owner))->toBe([$this->nested->id]);
    });
});

describe('other changes to the owner', function () {
    it('keeps nested entries when the owner’s entry type changes', function () {
        $articleType = createEntryType('article', [$this->field]);
        $section = Sections::getSectionById($this->section->id);
        $section->setEntryTypes([$this->entryType, $articleType]);
        expect(Sections::saveSection($section))->toBeTrue();

        // As the element editor does when the entry type menu changes
        $owner = Entry::find()->id($this->owner->id)->one();
        $owner->setAttributesFromRequest(['typeId' => $articleType->id]);
        expect(Elements::saveElement($owner))->toBeTrue();

        expect(Entry::find()->id($this->owner->id)->one()->typeId)->toBe($articleType->id)
            ->and(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(findNestedEntry($this->nested->id)?->primaryOwnerId)->toBe($this->owner->id);
    });

    it('keeps nested entries when the owner moves to another section', function () {
        $articles = createSection($this->entryType, 'articles');

        expect(Entries::moveEntryToSection(Entry::find()->id($this->owner->id)->one(), $articles))->toBeTrue();

        expect(Entry::find()->id($this->owner->id)->one()->sectionId)->toBe($articles->id)
            ->and(bodyEntryIds($this->owner))->toBe([$this->nested->id])
            ->and(findNestedEntry($this->nested->id)?->primaryOwnerId)->toBe($this->owner->id);
    });

    it('refuses to publish the owner while a nested entry is invalid', function () {
        // A nested entry type with a required field
        $source = Fields::createField(['type' => PlainText::class, 'name' => 'Source', 'handle' => 'source']);
        expect(Fields::saveField($source))->toBeTrue();
        $citationType = createEntryType('citation', [$source]);
        $citationType->getFieldLayout()->getCustomFieldElements()[0]->required = true;
        expect(EntryTypes::saveEntryType($citationType))->toBeTrue();
        $field = Fields::getFieldById($this->field->id);
        $field->setEntryTypes([['uid' => $this->nestedEntryType->uid], ['uid' => $citationType->uid]]);
        expect(Fields::saveField($field))->toBeTrue();

        // Saved without a value for it, as it can be while it’s a draft
        $citation = new Entry([
            'fieldId' => $this->field->id,
            'ownerId' => $this->owner->id,
            'typeId' => $citationType->id,
            'title' => 'Citation',
        ]);
        expect(Elements::saveElement($citation, runValidation: false))->toBeTrue();

        $owner = Entry::find()->id($this->owner->id)->one();
        $owner->setFieldValue('body', '<p>Intro</p>'.entryEmbeds($this->nested->id, $citation->id));
        $owner->ruleset->useScenario(ElementRules::SCENARIO_LIVE);

        expect(Elements::saveElement($owner))->toBeFalse()
            ->and($owner->errors()->get('body'))->toBe(['Validation errors found in one nested entry within the *Body* field; please fix them.'])
            ->and($owner->getInvalidNestedElementIds())->toBe([$citation->id]);
    });

    it('includes nested entry content in the owner’s search keywords', function () {
        $owner = Entry::find()->id($this->owner->id)->one();

        expect($this->field->getSearchKeywords($owner->getFieldValue('body'), $owner))
            ->toContain('Intro')
            ->toContain('Original');
    });
});

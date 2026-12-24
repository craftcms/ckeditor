<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\fields\PlainText;
use craft\models\EntryType;
use craft\models\Section;

/**
 * Covers keeping nested entries in sync with their owner’s content: drafts, duplicating, deleting and
 * restoring the owner, removing entries from the content, and other changes to the owner.
 */
class NestedEntriesSyncTest extends Unit
{
    use CkeditorTestHelpers;

    private Field $field;
    private Section $section;
    private EntryType $entryType;
    private EntryType $nestedEntryType;
    private Entry $owner;
    private Entry $nested;

    protected function _before(): void
    {
        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());

        [
            'field' => $this->field,
            'section' => $this->section,
            'entryType' => $this->entryType,
            'nestedEntryType' => $this->nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($this->section, $this->entryType, '<p>Intro</p>');
        $this->nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Original');
        $this->saveBody($this->owner, $this->nested->id);
    }

    protected function _after(): void
    {
        Craft::$app->getUser()->setIdentity(null);
    }

    // Drafts

    public function testSharesTheOwnersNestedEntriesWithANewDraft(): void
    {
        $draft = $this->createDraft();

        self::assertSame([$this->nested->id], $this->bodyEntryIds($draft));
        self::assertTrue(Entry::find()->id($this->nested->id)->ownerId($draft->id)->status(null)->exists());
    }

    public function testDoesntChangeTheOwnerUntilTheDraftIsApplied(): void
    {
        $draft = $this->createDraft();
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertSame([$this->nested->id, $added->id], $this->bodyEntryIds($draft));
    }

    public function testPointsTheOwnersContentAtTheNewEntriesOnceTheDraftIsApplied(): void
    {
        $draft = $this->createDraft();

        // An existing entry edited in the draft gets copied for it, as the editor does via `duplicate-nested-entry`
        $copy = Craft::$app->getElements()->duplicateElement($this->nested, [
            'primaryOwnerId' => $draft->id,
            'ownerId' => $draft->id,
        ]);
        $copy->title = 'Edited';
        self::assertTrue(Craft::$app->getElements()->saveElement($copy));

        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $copy->id, $added->id);

        Craft::$app->getDrafts()->applyDraft($draft);

        $entryIds = $this->bodyEntryIds($this->owner);
        $entries = array_map(fn(int $id) => $this->findNestedEntry($id), $entryIds);

        self::assertCount(2, $entryIds);
        foreach ([$this->nested->id, $copy->id, $added->id] as $oldId) {
            self::assertNotContains($oldId, $entryIds);
        }
        self::assertSame(['Edited', 'Added'], array_map(fn(?Entry $entry) => $entry?->title, $entries));
        self::assertSame([$this->owner->id, $this->owner->id], array_map(fn(Entry $entry) => $entry->primaryOwnerId, $entries));
        self::assertSame([$this->field->id, $this->field->id], array_map(fn(Entry $entry) => $entry->fieldId, $entries));
    }

    public function testKeepsUnchangedEntriesAndMovesEntriesAddedInTheDraftToTheOwner(): void
    {
        $draft = $this->createDraft();
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        Craft::$app->getDrafts()->applyDraft($draft);

        $entryIds = $this->bodyEntryIds($this->owner);
        $newEntry = $this->findNestedEntry($entryIds[1]);

        self::assertCount(2, $entryIds);
        self::assertSame($this->nested->id, $entryIds[0]);
        self::assertNotSame($added->id, $entryIds[1]);
        self::assertSame('Added', $newEntry?->title);
        self::assertSame($this->owner->id, $newEntry?->primaryOwnerId);
    }

    public function testRemovesTheDraftsOwnCopiesOnceTheDraftIsApplied(): void
    {
        $draft = $this->createDraft();
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        Craft::$app->getDrafts()->applyDraft($draft);

        self::assertNull($this->findNestedEntry($added->id));
        self::assertNull($this->findNestedEntry($added->id, trashed: true));
    }

    public function testTrashesEntriesReplacedByTheDraftOnceItsApplied(): void
    {
        $draft = $this->createDraft();
        $copy = Craft::$app->getElements()->duplicateElement($this->nested, [
            'primaryOwnerId' => $draft->id,
            'ownerId' => $draft->id,
        ]);
        $this->saveBody($draft, $copy->id);

        Craft::$app->getDrafts()->applyDraft($draft);

        self::assertNull($this->findNestedEntry($this->nested->id));
        self::assertNotNull($this->findNestedEntry($this->nested->id, trashed: true));
    }

    public function testTrashesEntriesRemovedInTheDraftOnceItsApplied(): void
    {
        $draft = $this->createDraft();
        $this->saveBody($draft);

        self::assertNotNull($this->findNestedEntry($this->nested->id));

        Craft::$app->getDrafts()->applyDraft($draft);

        self::assertSame([], $this->bodyEntryIds($this->owner));
        self::assertNull($this->findNestedEntry($this->nested->id));
        self::assertNotNull($this->findNestedEntry($this->nested->id, trashed: true));
    }


    public function testAppliesAProvisionalDraftsNestedEntriesToTheOwner(): void
    {
        // The editor autosaves changes to a provisional draft, then applies it when the entry is saved
        $draft = $this->createDraft(provisional: true);
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        Craft::$app->getDrafts()->applyDraft($draft);

        $entryIds = $this->bodyEntryIds($this->owner);

        self::assertSame(['Original', 'Added'], $this->titles($entryIds));
        self::assertSame($this->nested->id, $entryIds[0]);
        self::assertSame($this->owner->id, $this->findNestedEntry($entryIds[1])->primaryOwnerId);
        self::assertFalse(Entry::find()->draftOf($this->owner)->provisionalDrafts()->status(null)->exists());
    }

    public function testGivesADraftTheEntriesAddedToItsOwnerAfterItWasCreated(): void
    {
        $draft = $this->createDraft();

        // Craft compares change dates to the second
        sleep(1);
        $live = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Live');
        $this->saveBody($this->owner, $this->nested->id, $live->id);

        // The control panel merges the owner’s changes whenever it loads the draft
        $draft = Entry::find()->id($draft->id)->drafts()->status(null)->one();
        Craft::$app->getElements()->mergeCanonicalChanges($draft);

        self::assertSame([$this->nested->id, $live->id], $this->bodyEntryIds($draft));
        self::assertTrue(Entry::find()->id($live->id)->ownerId($draft->id)->status(null)->exists());

        Craft::$app->getDrafts()->applyDraft($draft);

        self::assertSame([$this->nested->id, $live->id], $this->bodyEntryIds($this->owner));
        self::assertNotNull($this->findNestedEntry($live->id));
    }

    public function testKeepsTheDraftsContentWhenItsAppliedAfterTheOwnerChanged(): void
    {
        $draft = $this->createDraft();
        $draftAdded = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'From the draft');
        $this->saveBody($draft, $this->nested->id, $draftAdded->id);

        sleep(1);
        $live = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Live');
        $this->saveBody($this->owner, $live->id, $this->nested->id);

        $draft = Entry::find()->id($draft->id)->drafts()->status(null)->one();
        Craft::$app->getElements()->mergeCanonicalChanges($draft);
        Craft::$app->getDrafts()->applyDraft($draft);

        $entryIds = $this->bodyEntryIds($this->owner);
        $ownedIds = array_map('intval', Entry::find()->ownerId($this->owner->id)->fieldId($this->field->id)->status(null)->ids());

        self::assertSame(['Original', 'From the draft'], $this->titles($entryIds));
        self::assertSame($entryIds, $ownedIds);
        self::assertNull($this->findNestedEntry($live->id));
    }

    public function testKeepsNestedEntriesWhenSavingADraftAsANewDraft(): void
    {
        $draft = $this->createDraft();
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        // “Save as a new draft”, then the source draft is discarded
        $draft = Entry::find()->id($draft->id)->drafts()->status(null)->one();
        $newDraft = Craft::$app->getElements()->duplicateElement($draft, [
            'isProvisionalDraft' => false,
            'draftId' => $draft->draftId,
        ], copyModifiedFields: true);
        self::assertTrue(Craft::$app->getElements()->deleteElement($draft, true));

        $entryIds = $this->bodyEntryIds($newDraft);

        self::assertSame(['Original', 'Added'], $this->titles($entryIds));
        self::assertSame($this->nested->id, $entryIds[0]);
        self::assertNotSame($added->id, $entryIds[1]);
        self::assertSame($newDraft->id, $this->findNestedEntry($entryIds[1])->primaryOwnerId);

        Craft::$app->getDrafts()->applyDraft(Entry::find()->id($newDraft->id)->drafts()->status(null)->one());

        self::assertSame(['Original', 'Added'], $this->titles($this->bodyEntryIds($this->owner)));
    }

    public function testDeletingADraftOnlyDeletesTheEntriesAddedInIt(): void
    {
        $draft = $this->createDraft();
        $added = $this->createNestedEntry($draft, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($draft, $this->nested->id, $added->id);

        self::assertTrue(Craft::$app->getElements()->deleteElement($draft, true));

        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertNotNull($this->findNestedEntry($this->nested->id));
        self::assertNull($this->findNestedEntry($added->id));
        self::assertNull($this->findNestedEntry($added->id, trashed: true));
    }

    public function testKeepsAnEntryThatsRemovedFromADraftAndPutBack(): void
    {
        $draft = $this->createDraft();
        $this->saveBody($draft);
        // Undone, so the draft’s content points at the entry again
        $this->saveBody($draft, $this->nested->id);

        self::assertTrue(Entry::find()->id($this->nested->id)->ownerId($draft->id)->status(null)->exists());

        Craft::$app->getDrafts()->applyDraft($draft);

        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertSame('Original', $this->findNestedEntry($this->nested->id)?->title);
    }

    public function testGivesANewEntryTheNestedEntriesAddedBeforeItsFirstSave(): void
    {
        $entry = $this->createUnpublishedDraft();
        $nested = $this->createNestedEntry($entry, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($entry, $nested->id);

        $owner = Craft::$app->getDrafts()->applyDraft(Entry::find()->id($entry->id)->drafts()->status(null)->one());

        $entryIds = $this->bodyEntryIds($owner);
        $saved = $this->findNestedEntry($entryIds[0] ?? 0);

        self::assertFalse($owner->getIsDraft());
        self::assertSame(['Added'], $this->titles($entryIds));
        self::assertFalse($saved->getIsDraft());
        self::assertSame($owner->id, $saved->primaryOwnerId);
        self::assertSame($entryIds, array_map('intval', Entry::find()->ownerId($owner->id)->fieldId($this->field->id)->status(null)->ids()));
    }

    public function testDeletesTheNestedEntriesOfANewEntryThatsDiscarded(): void
    {
        $entry = $this->createUnpublishedDraft();
        $nested = $this->createNestedEntry($entry, $this->field, $this->nestedEntryType, 'Added');
        $this->saveBody($entry, $nested->id);

        self::assertTrue(Craft::$app->getElements()->deleteElement($entry, true));

        self::assertNull($this->findNestedEntry($nested->id));
        self::assertNull($this->findNestedEntry($nested->id, trashed: true));
    }

    // Duplicating the owner

    public function testDuplicatingCopiesTheNestedEntriesAndPointsTheCopysContentAtThem(): void
    {
        $second = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        $this->saveBody($this->owner, $this->nested->id, $second->id);

        $duplicate = Craft::$app->getElements()->duplicateElement($this->owner);

        $entryIds = $this->bodyEntryIds($duplicate);
        $entries = array_map(fn(int $id) => $this->findNestedEntry($id), $entryIds);

        self::assertCount(2, $entryIds);
        self::assertNotContains($this->nested->id, $entryIds);
        self::assertNotContains($second->id, $entryIds);
        self::assertSame(['Original', 'Second'], array_map(fn(?Entry $entry) => $entry?->title, $entries));
        self::assertSame([$duplicate->id, $duplicate->id], array_map(fn(Entry $entry) => $entry->primaryOwnerId, $entries));
    }

    public function testDuplicatingLeavesTheOriginalOwnerAndItsNestedEntriesAlone(): void
    {
        Craft::$app->getElements()->duplicateElement($this->owner);

        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertSame($this->owner->id, $this->findNestedEntry($this->nested->id)->primaryOwnerId);
    }


    public function testDuplicatingKeepsTheNestedEntriesInContentOrder(): void
    {
        // Created in a different order from the one they appear in
        $second = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        $third = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Third');
        $this->saveBody($this->owner, $third->id, $this->nested->id, $second->id);

        $duplicate = Craft::$app->getElements()->duplicateElement($this->owner);

        self::assertSame(['Third', 'Original', 'Second'], $this->titles($this->bodyEntryIds($duplicate)));
        self::assertSame(['Third', 'Original', 'Second'], Entry::find()->ownerId($duplicate->id)->fieldId($this->field->id)->status(null)->select(['title'])->column());
    }

    public function testDuplicatingCopiesEntriesNestedWithinNestedEntries(): void
    {
        ['owner' => $owner, 'group' => $group, 'inner' => $inner] = $this->createGroupWithInnerEntry($this->nestedEntryType);

        $duplicate = Craft::$app->getElements()->duplicateElement($owner);

        $groupCopy = $this->findNestedEntry($this->embeddedEntryIds($duplicate, 'content')[0] ?? 0);
        $innerIds = $this->embeddedEntryIds($groupCopy, 'content');
        $innerCopy = $this->findNestedEntry($innerIds[0] ?? 0);

        self::assertNotSame($group->id, $groupCopy?->id);
        self::assertSame($duplicate->id, $groupCopy?->primaryOwnerId);
        self::assertCount(1, $innerIds);
        self::assertNotSame($inner->id, $innerCopy?->id);
        self::assertSame('Inner', $innerCopy?->title);
        self::assertSame($groupCopy?->id, $innerCopy?->primaryOwnerId);
        // The original group keeps its own inner entry
        self::assertSame([$inner->id], $this->embeddedEntryIds($this->findNestedEntry($group->id), 'content'));
    }

    // Deleting and restoring the owner

    public function testTrashesAndRestoresTheNestedEntriesWithTheirOwner(): void
    {
        self::assertTrue(Craft::$app->getElements()->deleteElement($this->owner));
        self::assertNotNull($this->findNestedEntry($this->nested->id, trashed: true));

        $owner = Entry::find()->id($this->owner->id)->trashed()->status(null)->one();
        self::assertTrue(Craft::$app->getElements()->restoreElement($owner));

        self::assertSame($this->owner->id, $this->findNestedEntry($this->nested->id)?->primaryOwnerId);
        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
    }

    // Removing nested entries from the content

    public function testTrashesAnEntryRemovedFromTheContent(): void
    {
        $this->saveBody($this->owner);

        self::assertNull($this->findNestedEntry($this->nested->id));
        self::assertNotNull($this->findNestedEntry($this->nested->id, trashed: true));
    }

    public function testOnlyTrashesTheEntriesThatWereRemoved(): void
    {
        $second = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Second');
        $this->saveBody($this->owner, $this->nested->id, $second->id);

        $this->saveBody($this->owner, $second->id);

        self::assertNull($this->findNestedEntry($this->nested->id));
        self::assertNotNull($this->findNestedEntry($second->id));
    }

    public function testRestoresAnEntryThatsPutBackIntoTheContent(): void
    {
        $this->saveBody($this->owner);
        $this->saveBody($this->owner, $this->nested->id);

        $restored = $this->findNestedEntry($this->nested->id);

        self::assertNotNull($restored);
        self::assertSame($this->owner->id, $restored->primaryOwnerId);
        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
    }


    // Other changes to the owner

    public function testKeepsNestedEntriesWhenTheOwnersEntryTypeChanges(): void
    {
        $articleType = $this->createEntryType('article', [$this->field]);
        $this->section->setEntryTypes([$this->entryType, $articleType]);
        self::assertTrue(Craft::$app->getEntries()->saveSection($this->section));

        // As the element editor does when the entry type menu changes
        $owner = Entry::find()->id($this->owner->id)->one();
        $owner->setAttributesFromRequest(['typeId' => $articleType->id]);
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        self::assertSame($articleType->id, Entry::find()->id($this->owner->id)->one()->typeId);
        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertSame($this->owner->id, $this->findNestedEntry($this->nested->id)?->primaryOwnerId);
    }

    public function testKeepsNestedEntriesWhenTheOwnerMovesToAnotherSection(): void
    {
        $articles = $this->createSection($this->entryType, 'articles');

        self::assertTrue(Craft::$app->getEntries()->moveEntryToSection(Entry::find()->id($this->owner->id)->one(), $articles));

        self::assertSame($articles->id, Entry::find()->id($this->owner->id)->one()->sectionId);
        self::assertSame([$this->nested->id], $this->bodyEntryIds($this->owner));
        self::assertSame($this->owner->id, $this->findNestedEntry($this->nested->id)?->primaryOwnerId);
    }

    public function testRefusesToPublishTheOwnerWhileANestedEntryIsInvalid(): void
    {
        // A nested entry type with a required field
        $source = new PlainText(['name' => 'Source', 'handle' => 'source']);
        self::assertTrue(Craft::$app->getFields()->saveField($source));
        $citationType = $this->createEntryType('citation', [$source]);
        $citationType->getFieldLayout()->getCustomFieldElements()[0]->required = true;
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($citationType));
        $this->field->setEntryTypes([$this->nestedEntryType, $citationType]);
        self::assertTrue(Craft::$app->getFields()->saveField($this->field));

        // Saved without a value for it, as it can be while it’s a draft
        $citation = new Entry([
            'fieldId' => $this->field->id,
            'ownerId' => $this->owner->id,
            'typeId' => $citationType->id,
            'title' => 'Citation',
        ]);
        self::assertTrue(Craft::$app->getElements()->saveElement($citation, false));

        $owner = Entry::find()->id($this->owner->id)->one();
        $owner->setFieldValue('body', '<p>Intro</p>' . $this->entryEmbeds($this->nested->id, $citation->id));
        $owner->setScenario(Entry::SCENARIO_LIVE);

        self::assertFalse(Craft::$app->getElements()->saveElement($owner));
        self::assertSame(['Validation errors found in one nested entry within the *Body* field; please fix them.'], $owner->getErrors('body'));
        self::assertSame([$citation->id], $owner->getInvalidNestedElementIds());
    }

    public function testIncludesNestedEntryContentInTheOwnersSearchKeywords(): void
    {
        $owner = Entry::find()->id($this->owner->id)->one();

        $keywords = $this->field->getSearchKeywords($owner->getFieldValue('body'), $owner);

        self::assertStringContainsStringIgnoringCase('Intro', $keywords);
        self::assertStringContainsStringIgnoringCase('Original', $keywords);
    }

    private function createDraft(bool $provisional = false): Entry
    {
        return Craft::$app->getDrafts()->createDraft($this->owner, User::find()->admin()->one()->id, provisional: $provisional);
    }

    /**
     * Creates a new entry the way the control panel does, as an unpublished draft.
     */
    private function createUnpublishedDraft(): Entry
    {
        $entry = new Entry([
            'sectionId' => $this->section->id,
            'typeId' => $this->entryType->id,
            'title' => 'Fresh',
        ]);
        self::assertTrue(Craft::$app->getDrafts()->saveElementAsDraft($entry, User::find()->admin()->one()->id, markAsSaved: false));

        return $entry;
    }

    /**
     * Returns the titles of the given nested entries, or null for any that can’t be found.
     *
     * @param int[] $entryIds
     * @return array<string|null>
     */
    private function titles(array $entryIds): array
    {
        return array_map(fn(int $id) => $this->findNestedEntry($id)?->title, $entryIds);
    }

    /**
     * Saves the element with the given nested entry IDs placed after an intro paragraph.
     */
    private function saveBody(Entry $element, int ...$entryIds): void
    {
        $element->setFieldValue('body', '<p>Intro</p>' . $this->entryEmbeds(...$entryIds));

        self::assertTrue(Craft::$app->getElements()->saveElement($element));
    }

    /**
     * Returns the nested entry IDs referenced by the element’s saved content, in order.
     *
     * @return int[]
     */
    private function bodyEntryIds(Entry $element): array
    {
        return $this->embeddedEntryIds(Entry::find()->id($element->id)->drafts(null)->status(null)->one());
    }

    private function findNestedEntry(int $id, bool $trashed = false): ?Entry
    {
        return Entry::find()->id($id)->status(null)->drafts(null)->trashed($trashed)->one();
    }
}

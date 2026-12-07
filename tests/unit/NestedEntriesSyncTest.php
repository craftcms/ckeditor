<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\models\EntryType;

/**
 * Covers keeping nested entries in sync with their owner’s content: drafts, duplicating the owner,
 * and removing entries from the content.
 */
class NestedEntriesSyncTest extends Unit
{
    use CkeditorTestHelpers;

    private Field $field;
    private EntryType $nestedEntryType;
    private Entry $owner;
    private Entry $nested;

    protected function _before(): void
    {
        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());

        [
            'field' => $this->field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $this->nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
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

    private function createDraft(): Entry
    {
        return Craft::$app->getDrafts()->createDraft($this->owner, User::find()->admin()->one()->id);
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

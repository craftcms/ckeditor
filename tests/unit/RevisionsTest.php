<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\Field;
use craft\elements\Asset;
use craft\elements\Entry;
use craft\elements\User;
use craft\queue\jobs\PruneRevisions;

/**
 * Covers nested entries in revisions: creating, viewing, reverting to and pruning them.
 */
class RevisionsTest extends Unit
{
    use CkeditorTestHelpers;

    private Field $field;
    private Entry $owner;
    private Entry $nested;
    private int $revisionId;
    private Entry $revision;

    protected function _before(): void
    {
        Craft::$app->getUser()->setIdentity(User::find()->admin()->one());

        [
            'field' => $this->field,
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $owner = $this->createEntry($section, $entryType, '<p>Intro</p>');
        $this->nested = $this->createNestedEntry($owner, $this->field, $nestedEntryType, 'Original');
        $owner->setFieldValue('body', '<p>Intro</p>' . $this->entryEmbeds($this->nested->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        $this->owner = Entry::find()->id($owner->id)->one();
        $this->revisionId = Craft::$app->getRevisions()->createRevision($this->owner, force: true);
        $this->revision = Entry::find()->id($this->revisionId)->revisions()->status(null)->one();
    }

    protected function _after(): void
    {
        Craft::$app->getUser()->setIdentity(null);
    }

    public function testCopiesTheNestedEntriesForANewRevision(): void
    {
        $copies = $this->revisionNestedEntries($this->revisionId);

        self::assertCount(1, $copies);
        self::assertNotSame($this->nested->id, $copies[0]->id);
        self::assertSame($this->nested->id, $copies[0]->getCanonicalId());
        self::assertSame('Original', $copies[0]->title);
    }

    public function testLeavesTheOwnersContentPointingAtTheLiveNestedEntries(): void
    {
        self::assertSame([$this->nested->id], $this->embeddedEntryIds(Entry::find()->id($this->owner->id)->one()));
    }

    public function testPointsTheRevisionsContentAtItsCopiesOfTheNestedEntries(): void
    {
        $copy = $this->revisionNestedEntries($this->revisionId)[0];

        self::assertSame([$copy->id], $this->embeddedEntryIds($this->revision));
    }

    public function testGivesTheOwnerItsOwnCopiesOfTheNestedEntriesWhenRevertingToTheRevision(): void
    {
        $revisionCopy = $this->revisionNestedEntries($this->revisionId)[0];

        // Change the live nested entry, so the revert has something to undo
        $this->nested->title = 'Changed';
        self::assertTrue(Craft::$app->getElements()->saveElement($this->nested));

        // 6.x copies the revision’s value over on its Compare screen; 5.x reverts to the revision instead
        Craft::$app->getRevisions()->revertToRevision($this->revision, User::find()->admin()->one()->id);

        $entryIds = $this->embeddedEntryIds(Entry::find()->id($this->owner->id)->one());
        $copy = Entry::find()->id($entryIds[0] ?? 0)->status(null)->one();

        self::assertCount(1, $entryIds);
        self::assertNotSame($revisionCopy->id, $entryIds[0]);
        self::assertFalse($copy?->getIsRevision());
        self::assertSame($this->owner->id, $copy?->primaryOwnerId);
        self::assertSame('Original', $copy?->title);
        // The revision keeps its own copy
        self::assertSame([$revisionCopy->id], array_map(fn(Entry $entry) => $entry->id, $this->revisionNestedEntries($this->revisionId)));
    }

    public function testKeepsEachRevisionsOwnSnapshotOfTheNestedEntries(): void
    {
        // Craft reuses a nested entry’s last revision unless it changed since, comparing dates to the second
        sleep(1);
        $this->nested->title = 'Changed';
        self::assertTrue(Craft::$app->getElements()->saveElement($this->nested));
        $newRevisionId = Craft::$app->getRevisions()->createRevision(Entry::find()->id($this->owner->id)->one(), force: true);

        self::assertSame(['Original'], $this->revisionEntryTitles($this->revision));
        self::assertSame(['Changed'], $this->revisionEntryTitles(Entry::find()->id($newRevisionId)->revisions()->status(null)->one()));
    }

    public function testShowsARevisionsCopiesOfTheNestedEntriesAfterTheLiveOnesChange(): void
    {
        $this->nested->title = 'Changed';
        self::assertTrue(Craft::$app->getElements()->saveElement($this->nested));

        $revision = Entry::find()->id($this->revisionId)->revisions()->status(null)->one();
        $entries = $revision->getFieldValue('body')->getChunks()
            ->filter(fn($chunk) => $chunk instanceof EntryChunk)
            ->map(fn(EntryChunk $chunk) => $chunk->getEntry()?->title)
            ->values()
            ->all();

        self::assertSame(['Original'], $entries);
    }

    public function testRestoresAnEntryRemovedSinceTheRevisionWhenReverting(): void
    {
        $owner = Entry::find()->id($this->owner->id)->one();
        $owner->setFieldValue('body', '<p>Intro</p>');
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));
        self::assertNull(Entry::find()->id($this->nested->id)->status(null)->one());

        Craft::$app->getRevisions()->revertToRevision($this->revision, User::find()->admin()->one()->id);

        $entryIds = $this->embeddedEntryIds(Entry::find()->id($this->owner->id)->one());
        $restored = Entry::find()->id($entryIds[0] ?? 0)->status(null)->one();

        self::assertCount(1, $entryIds);
        self::assertSame('Original', $restored?->title);
        self::assertFalse($restored?->getIsRevision());
        self::assertSame($this->owner->id, $restored?->primaryOwnerId);
        self::assertSame($entryIds, array_map('intval', Entry::find()->ownerId($this->owner->id)->fieldId($this->field->id)->status(null)->ids()));
    }

    public function testKeepsTheRemainingRevisionsNestedEntriesWhenPruningRevisions(): void
    {
        foreach (['Second', 'Third'] as $title) {
            sleep(1);
            $this->nested->title = $title;
            self::assertTrue(Craft::$app->getElements()->saveElement($this->nested));
            Craft::$app->getRevisions()->createRevision(Entry::find()->id($this->owner->id)->one(), force: true);
        }

        (new PruneRevisions([
            'elementType' => Entry::class,
            'canonicalId' => $this->owner->id,
            'siteId' => $this->owner->siteId,
            'maxRevisions' => 2,
        ]))->execute(Craft::$app->getQueue());

        $revisions = Entry::find()->revisionOf($this->owner->id)->status(null)->orderBy(['num' => SORT_ASC])->all();

        self::assertSame([['Second'], ['Third']], array_map(fn(Entry $revision) => $this->revisionEntryTitles($revision), $revisions));
        self::assertSame([], $this->revisionNestedEntries($this->revisionId));
        // The live entry is left alone
        self::assertSame([$this->nested->id], $this->embeddedEntryIds(Entry::find()->id($this->owner->id)->one()));
    }

    public function testCopiesEntriesNestedWithinNestedEntriesAsRevisionsWithoutCreatingLiveCopies(): void
    {
        ['owner' => $owner, 'group' => $group, 'inner' => $inner] = $this->createGroupWithInnerEntry($this->nested->getType());

        $revisionId = Craft::$app->getRevisions()->createRevision(Entry::find()->id($owner->id)->one(), force: true);

        $groupRevision = $this->revisionNestedEntries($revisionId)[0];
        $innerCopies = Entry::find()->title('Inner')->status(null)->revisions(null)->trashed(null)->all();
        $innerRevision = array_values(array_filter($innerCopies, fn(Entry $entry) => $entry->getIsRevision()))[0] ?? null;

        self::assertCount(2, $innerCopies);
        self::assertContains($inner->id, array_map(fn(Entry $entry) => $entry->id, $innerCopies));
        self::assertSame($inner->id, $innerRevision?->getCanonicalId());
        self::assertSame($groupRevision->id, $innerRevision?->primaryOwnerId);
        self::assertSame([$innerRevision?->id], $this->embeddedEntryIds($groupRevision, 'content'));
    }

    public function testLeavesTemporaryUploadsInEntriesNestedWithinNestedEntriesAloneWhenCreatingARevision(): void
    {
        $volume = $this->createVolume(hasUrls: false);

        // A file uploaded while the field had no upload location, so it’s still a temporary upload
        $tempAsset = $this->uploadAsset(Craft::$app->getAssets()->getUserTemporaryUploadFolder(), 'notes.txt', 'contents');

        ['field' => $field, 'owner' => $owner] = $this->createGroupWithInnerEntry($this->nested->getType(), fn(int $innerId) => sprintf(
            '<p><a href="https://localhost/notes.txt#asset:%s:url">Notes</a></p>%s',
            $tempAsset->id,
            $this->entryEmbeds($innerId),
        ));

        // The field gets a dynamic upload location afterwards
        $field->defaultUploadLocationVolume = $volume->uid;
        $field->defaultUploadLocationSubpath = '{id}';
        self::assertTrue(Craft::$app->getFields()->saveField($field));

        // Entry type layouts (cached with their sections) keep a copy of the field without the upload location
        Craft::$app->getFields()->reset();
        Craft::$app->getEntries()->reset();

        Craft::$app->getRevisions()->createRevision(Entry::find()->id($owner->id)->one(), force: true);

        self::assertTrue(Asset::find()->id($tempAsset->id)->volumeId(':empty:')->exists());
    }

    /**
     * Returns the titles of the nested entries that a revision’s content points at, in order.
     *
     * @return array<string|null>
     */
    private function revisionEntryTitles(Entry $revision): array
    {
        return array_map(
            fn(int $id) => Entry::find()->id($id)->revisions(null)->status(null)->trashed(null)->one()?->title,
            $this->embeddedEntryIds($revision),
        );
    }

    /**
     * Returns the revisions of nested entries owned by the given revision.
     *
     * @return Entry[]
     */
    private function revisionNestedEntries(int $revisionId): array
    {
        return Entry::find()->ownerId($revisionId)->revisions()->status(null)->trashed(null)->all();
    }
}

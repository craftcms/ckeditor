<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Asset;
use craft\elements\Entry;
use craft\elements\User;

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

    public function testCopiesEntriesNestedWithinNestedEntriesAsRevisionsWithoutCreatingLiveCopies(): void
    {
        ['owner' => $owner, 'group' => $group, 'inner' => $inner] = $this->createGroupWithInnerEntry();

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

        ['field' => $field, 'owner' => $owner] = $this->createGroupWithInnerEntry(fn(int $innerId) => sprintf(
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
     * Creates an entry whose content has a “group” nested entry, which has an “inner” nested entry of its own.
     *
     * Uses its own `content` field, which is saved with both entry types before the page entry type is created,
     * since entry type layouts keep a copy of the field as it was when they were created.
     *
     * @param callable|null $groupBody Returns the group’s content, given the inner entry’s ID
     * @return array{field: Field, owner: Entry, group: Entry, inner: Entry}
     */
    private function createGroupWithInnerEntry(?callable $groupBody = null): array
    {
        $quoteType = $this->nested->getType();
        $field = $this->createCkeditorField(['toolbar' => ['createEntry'], 'entryTypes' => [$quoteType]], 'content');

        // A nested entry type with the same CKEditor field, so its entries can have their own nested entries
        $groupType = $this->createEntryType('group', [$field]);
        $field->setEntryTypes([$quoteType, $groupType]);
        self::assertTrue(Craft::$app->getFields()->saveField($field));

        $articleType = $this->createEntryType('article', [$field]);
        $owner = $this->createEntry($this->createSection($articleType, 'articles'), $articleType, title: 'Another entry');
        $group = $this->createNestedEntry($owner, $field, $groupType, 'Group');
        $inner = $this->createNestedEntry($group, $field, $quoteType, 'Inner');
        $group->setFieldValue('content', $groupBody ? $groupBody($inner->id) : $this->entryEmbeds($inner->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($group));
        $owner->setFieldValue('content', '<p>Intro</p>' . $this->entryEmbeds($group->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        return ['field' => $field, 'owner' => $owner, 'group' => $group, 'inner' => $inner];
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

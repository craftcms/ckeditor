<?php

declare(strict_types=1);

use CraftCms\Ckeditor\Data\Entry as EntryChunk;
use CraftCms\Cms\Asset\AssetUploadHandler;
use CraftCms\Cms\Asset\Data\AssetIngest;
use CraftCms\Cms\Asset\Data\Volume;
use CraftCms\Cms\Asset\Elements\Asset;
use CraftCms\Cms\Element\Jobs\PruneRevisions;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Filesystem\Data\UploadedFile;
use CraftCms\Cms\Support\Facades\Assets;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\Fields;
use CraftCms\Cms\Support\Facades\Revisions;
use CraftCms\Cms\Support\Facades\Volumes;
use CraftCms\Cms\User\Models\User;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->actingAs(User::first(), 'craft');

    [
        'field' => $this->field,
        'section' => $section,
        'entryType' => $entryType,
        'nestedEntryType' => $nestedEntryType,
    ] = createCkeditorSetup(withNestedEntries: true);

    $owner = createEntry($section, $entryType, '<p>Intro</p>');
    $this->nested = createNestedEntry($owner, $this->field, $nestedEntryType, 'Original');
    $owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $this->nested->id));
    Elements::saveElement($owner);

    $this->owner = Entry::find()->id($owner->id)->one();
    $this->revisionId = Revisions::createRevision($this->owner, force: true);
    $this->revision = Entry::find()->id($this->revisionId)->revisions()->status(null)->one();
});

/**
 * Returns the revisions of nested entries owned by the given revision.
 *
 * @return Entry[]
 */
function revisionNestedEntries(int $revisionId): array
{
    return Entry::find()->ownerId($revisionId)->revisions()->status(null)->trashed(null)->all();
}

/**
 * Returns the titles of the nested entries that a revision’s content points at, in order.
 *
 * @return array<string|null>
 */
function revisionEntryTitles(Entry $revision): array
{
    return array_map(
        fn (int $id) => Entry::find()->id($id)->revisions(null)->status(null)->trashed(null)->one()?->title,
        embeddedEntryIds($revision),
    );
}

/**
 * Saves the owner without the nested entry, which trashes it.
 */
function removeNestedEntryFromOwner(Entry $owner, Entry $nested): void
{
    $owner = Entry::find()->id($owner->id)->one();
    $owner->setFieldValue('body', '<p>Intro</p>');
    expect(Elements::saveElement($owner))->toBeTrue()
        ->and(Entry::find()->id($nested->id)->status(null)->one())->toBeNull();
}

/**
 * Checks that the owner’s content points at one live nested entry with the original title.
 */
function expectOwnerToHaveItsOwnOriginalEntry(Entry $owner, int $fieldId): void
{
    $entryIds = embeddedEntryIds(Entry::find()->id($owner->id)->one());
    $restored = Entry::find()->id($entryIds[0] ?? 0)->status(null)->one();

    expect($entryIds)->toHaveCount(1)
        ->and($restored?->title)->toBe('Original')
        ->and($restored?->getIsRevision())->toBeFalse()
        ->and($restored?->primaryOwnerId)->toBe($owner->id)
        ->and(array_map('intval', Entry::find()->ownerId($owner->id)->fieldId($fieldId)->status(null)->ids()))->toBe($entryIds);
}

it('copies the nested entries for a new revision', function () {
    $copies = revisionNestedEntries($this->revisionId);

    expect($copies)->toHaveCount(1)
        ->and($copies[0]->id)->not->toBe($this->nested->id)
        ->and($copies[0]->getCanonicalId())->toBe($this->nested->id)
        ->and($copies[0]->title)->toBe('Original');
});

it('leaves the owner’s content pointing at the live nested entries', function () {
    expect(Entry::find()->id($this->owner->id)->one()->getFieldValue('body')->getRawContent())
        ->toContain(sprintf('data-entry-id="%s"', $this->nested->id));
});

it('points the revision’s content at its copies of the nested entries', function () {
    $copy = revisionNestedEntries($this->revisionId)[0];

    expect($this->revision->getFieldValue('body')->getRawContent())
        ->toContain(sprintf('data-entry-id="%s"', $copy->id))
        ->not->toContain(sprintf('data-entry-id="%s"', $this->nested->id));
});

it('gives the owner its own copies of the nested entries when the revision’s content is copied to it', function () {
    $revisionCopy = revisionNestedEntries($this->revisionId)[0];

    // Change the live nested entry, so the copy has something to undo
    $this->nested->title = 'Changed';
    expect(Elements::saveElement($this->nested))->toBeTrue();

    // The Compare screen copies the value as is, and the field duplicates the nested entries on save
    $this->owner->setFieldValue('body', $this->revision->getFieldValue('body')->getRawContent());
    expect(Elements::saveElement($this->owner))->toBeTrue();

    preg_match_all('/data-entry-id="(\d+)"/', (string) Entry::find()->id($this->owner->id)->one()->getFieldValue('body')->getRawContent(), $matches);
    $entryIds = array_map('intval', $matches[1]);
    $copy = Entry::find()->id($entryIds[0] ?? 0)->status(null)->one();

    expect($entryIds)->toHaveCount(1)
        ->and($entryIds[0])->not->toBe($revisionCopy->id)
        ->and($copy?->getIsRevision())->toBeFalse()
        ->and($copy?->primaryOwnerId)->toBe($this->owner->id)
        ->and($copy?->title)->toBe('Original')
        // The revision keeps its own copy
        ->and(array_map(fn (Entry $entry) => $entry->id, revisionNestedEntries($this->revisionId)))->toBe([$revisionCopy->id]);
});

it('keeps each revision’s own snapshot of the nested entries', function () {
    // Craft reuses a nested entry’s last revision unless it changed since, comparing dates to the second
    sleep(1);
    $this->nested->title = 'Changed';
    expect(Elements::saveElement($this->nested))->toBeTrue();
    $newRevisionId = Revisions::createRevision(Entry::find()->id($this->owner->id)->one(), force: true);

    expect(revisionEntryTitles($this->revision))->toBe(['Original'])
        ->and(revisionEntryTitles(Entry::find()->id($newRevisionId)->revisions()->status(null)->one()))->toBe(['Changed']);
});

it('shows a revision’s copies of the nested entries after the live ones change', function () {
    $this->nested->title = 'Changed';
    expect(Elements::saveElement($this->nested))->toBeTrue();

    $revision = Entry::find()->id($this->revisionId)->revisions()->status(null)->one();
    $titles = $revision->getFieldValue('body')->getChunks()
        ->filter(fn ($chunk) => $chunk instanceof EntryChunk)
        ->map(fn (EntryChunk $chunk) => $chunk->getEntry()?->title)
        ->values()
        ->all();

    expect($titles)->toBe(['Original']);
});

it('restores an entry removed since the revision when reverting to it', function () {
    removeNestedEntryFromOwner($this->owner, $this->nested);

    Revisions::revertToRevision($this->revision, User::first()->id);

    expectOwnerToHaveItsOwnOriginalEntry($this->owner, $this->field->id);
});

it('restores an entry removed since the revision when the revision’s content is copied back', function () {
    removeNestedEntryFromOwner($this->owner, $this->nested);

    // The Compare screen copies the value as is
    $owner = Entry::find()->id($this->owner->id)->one();
    $owner->setFieldValue('body', $this->revision->getFieldValue('body')->getRawContent());
    expect(Elements::saveElement($owner))->toBeTrue();

    expectOwnerToHaveItsOwnOriginalEntry($this->owner, $this->field->id);
});

it('keeps the remaining revisions’ nested entries when pruning revisions', function () {
    foreach (['Second', 'Third'] as $title) {
        sleep(1);
        $this->nested->title = $title;
        expect(Elements::saveElement($this->nested))->toBeTrue();
        Revisions::createRevision(Entry::find()->id($this->owner->id)->one(), force: true);
    }

    new PruneRevisions(Entry::class, $this->owner->id, $this->owner->siteId, 2)->handle();

    $revisions = Entry::find()->revisionOf($this->owner->id)->status(null)->orderBy(['num' => SORT_ASC])->all();

    expect(array_map(fn (Entry $revision) => revisionEntryTitles($revision), $revisions))->toBe([['Second'], ['Third']])
        ->and(revisionNestedEntries($this->revisionId))->toBe([])
        // The live entry is left alone
        ->and(embeddedEntryIds(Entry::find()->id($this->owner->id)->one()))->toBe([$this->nested->id]);
});

it('copies entries nested within nested entries as revisions, without creating live copies', function () {
    // A nested entry type with the same CKEditor field, so its entries can have their own nested entries
    $groupType = createEntryType('group', [$this->field]);
    $field = Fields::getFieldById($this->field->id);
    $field->setEntryTypes([['uid' => $this->nested->getType()->uid], ['uid' => $groupType->uid]]);
    expect(Fields::saveField($field))->toBeTrue();

    $owner = createEntry($this->owner->getSection(), $this->owner->getType(), '<p>Intro</p>', 'Another entry');
    $group = createNestedEntry($owner, $field, $groupType, 'Group');
    $inner = createNestedEntry($group, $field, $this->nested->getType(), 'Inner');
    $group->setFieldValue('body', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $inner->id));
    expect(Elements::saveElement($group))->toBeTrue();
    $owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $group->id));
    expect(Elements::saveElement($owner))->toBeTrue();

    $revisionId = Revisions::createRevision(Entry::find()->id($owner->id)->one(), force: true);

    $groupRevision = revisionNestedEntries($revisionId)[0];
    $innerCopies = Entry::find()->title('Inner')->status(null)->revisions(null)->trashed(null)->all();
    $innerRevision = collect($innerCopies)->first(fn (Entry $entry) => $entry->getIsRevision());

    expect(array_map(fn (Entry $entry) => $entry->id, $innerCopies))->toHaveCount(2)
        ->toContain($inner->id)
        ->and($innerRevision?->getCanonicalId())->toBe($inner->id)
        ->and($innerRevision?->primaryOwnerId)->toBe($groupRevision->id)
        ->and($groupRevision->getFieldValue('body')->getRawContent())
        ->toContain(sprintf('data-entry-id="%s"', $innerRevision?->id));
});

it('leaves temporary uploads in entries nested within nested entries alone when creating a revision', function () {
    config()->set('filesystems.disks.ckeditor-source', ['driver' => 'local', 'root' => storage_path('framework/testing/ckeditor-source')]);
    config()->set('filesystems.disks.ckeditor-images', ['driver' => 'local', 'root' => storage_path('framework/testing/ckeditor-images')]);
    Storage::fake('ckeditor-source');
    Storage::fake('ckeditor-images');
    Storage::fake('craft-asset-temp');

    $volume = new Volume(['name' => 'Images', 'handle' => 'images', 'fsHandle' => 'ckeditor-images']);
    expect(Volumes::saveVolume($volume))->toBeTrue();

    // A file uploaded while the field had no upload location, so it’s still a temporary upload
    Storage::disk('ckeditor-source')->put('notes.txt', 'contents');
    $tempAsset = app(AssetUploadHandler::class)->ingest(new AssetIngest(
        source: new UploadedFile(Storage::disk('ckeditor-source'), 'notes.txt', 'notes.txt'),
        filename: 'notes.txt',
        mimeType: 'text/plain',
        folder: Assets::getUserTemporaryUploadFolder(),
        sanitizeOnUpload: false,
    ))->asset;

    $groupType = createEntryType('group', [$this->field]);
    $field = Fields::getFieldById($this->field->id);
    $field->setEntryTypes([['uid' => $this->nested->getType()->uid], ['uid' => $groupType->uid]]);
    expect(Fields::saveField($field))->toBeTrue();

    $owner = createEntry($this->owner->getSection(), $this->owner->getType(), '<p>Intro</p>', 'Another entry');
    $group = createNestedEntry($owner, $field, $groupType, 'Group');
    $inner = createNestedEntry($group, $field, $this->nested->getType(), 'Inner');
    $group->setFieldValue('body', sprintf(
        '<p><a href="https://localhost/notes.txt#asset:%s:url">Notes</a></p><craft-entry data-entry-id="%s"></craft-entry>',
        $tempAsset->id,
        $inner->id,
    ));
    expect(Elements::saveElement($group))->toBeTrue();
    $owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $group->id));
    expect(Elements::saveElement($owner))->toBeTrue();

    // The field gets a dynamic upload location afterwards
    $field = Fields::getFieldById($this->field->id);
    $field->defaultUploadLocationVolume = $volume->uid;
    $field->defaultUploadLocationSubpath = '{id}';
    expect(Fields::saveField($field))->toBeTrue();

    Revisions::createRevision(Entry::find()->id($owner->id)->one(), force: true);

    expect(Asset::find()->id($tempAsset->id)->volumeId(':empty:')->exists())->toBeTrue();
});

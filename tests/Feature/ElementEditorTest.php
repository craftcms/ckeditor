<?php

declare(strict_types=1);

use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Http\Requests\ElementRequest;
use CraftCms\Cms\Section\Data\SectionSiteSettings;
use CraftCms\Cms\Support\Facades\Drafts;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\Fields;
use CraftCms\Cms\Support\Facades\Sections;
use CraftCms\Cms\User\Models\User;

/*
 * Covers editing nested entries through the control panel, by sending the requests the element editor and the
 * CKEditor field send: autosaving the owner’s provisional draft, creating and editing nested entries in slideouts,
 * pasting entries from another entry, and applying or discarding the owner’s changes.
 */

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
    $this->owner->setFieldValue('body', editorBody([$this->nested->id]));
    expect(Elements::saveElement($this->owner))->toBeTrue();
});

/**
 * @param  int[]  $entryIds
 */
function editorBody(array $entryIds, string $intro = 'Intro'): string
{
    return "<p>$intro</p>".entryEmbeds(...$entryIds);
}

/**
 * Sends a control panel action request and returns its JSON response, after checking that it succeeded.
 */
function editorPost(string $action, array $params): array
{
    // Tests send every request through one app, which keeps the element request and the controllers built with it,
    // so a later request would see the earlier one’s input
    app()->forgetInstance(ElementRequest::class);
    foreach (app('router')->getRoutes() as $route) {
        $route->flushController();
    }

    return test()->postJson("/admin/actions/$action", $params)->assertOk()->json();
}

/**
 * Autosaves the owner’s body, the way the element editor does, and returns its provisional draft’s draft ID.
 */
function autosaveOwner(Entry $owner, string $body, ?int $draftId = null): int
{
    return editorPost('elements/save-draft', array_filter([
        'elementId' => $owner->id,
        'draftId' => $draftId,
        'provisional' => 1,
        'siteId' => $owner->siteId,
        'fields' => ['body' => $body],
    ]))['draftId'];
}

function draftElementId(int $draftId): int
{
    return Entry::find()->draftId($draftId)->provisionalDrafts()->site('*')->status(null)->one()->id;
}

/**
 * Saves a nested entry’s changes for the owner’s draft, as its slideout does when the owner is being edited,
 * and returns the ID of the draft’s copy of it.
 */
function saveNestedEntryForDraft(Entry $nested, int $ownerDraftId, string $title): int
{
    // The slideout autosaves the nested entry’s changes to a provisional draft first
    $nestedDraft = Drafts::createDraft($nested, User::first()->id, provisional: true);
    $nestedDraft->title = $title;
    expect(Elements::saveElement($nestedDraft))->toBeTrue();

    return editorPost('elements/save-nested-element-for-derivative', [
        'elementId' => $nested->id,
        'draftId' => $nestedDraft->draftId,
        'provisional' => 1,
        'siteId' => $nested->siteId,
        'newOwnerId' => draftElementId($ownerDraftId),
    ])['element']['id'];
}

function applyOwnerDraft(Entry $owner, int $draftId): void
{
    editorPost('elements/apply-draft', [
        'elementId' => $owner->id,
        'draftId' => $draftId,
        'provisional' => 1,
        'siteId' => $owner->siteId,
    ]);
}

function editorEntry(int $id, bool $drafts = false): ?Entry
{
    return Entry::find()->id($id)->drafts($drafts ? null : false)->status(null)->one();
}

/**
 * @return int[]
 */
function editorOwnedEntryIds(int $ownerId, int $fieldId): array
{
    return array_map('intval', Entry::find()->ownerId($ownerId)->fieldId($fieldId)->status(null)->ids());
}

it('edits an existing nested entry in the owner’s draft', function () {
    $ownerDraftId = autosaveOwner($this->owner, editorBody([$this->nested->id], 'Changed'));

    $copyId = saveNestedEntryForDraft($this->nested, $ownerDraftId, 'Edited');
    autosaveOwner($this->owner, editorBody([$copyId], 'Changed'), $ownerDraftId);

    // The owner and its nested entry don’t change until the owner is saved
    expect(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([$this->nested->id])
        ->and(editorEntry($this->nested->id)->title)->toBe('Original');

    applyOwnerDraft($this->owner, $ownerDraftId);

    expect(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([$this->nested->id])
        ->and(editorEntry($this->nested->id)->title)->toBe('Edited')
        ->and(editorOwnedEntryIds($this->owner->id, $this->field->id))->toBe([$this->nested->id])
        ->and(editorEntry($copyId, drafts: true))->toBeNull();
});

it('keeps the nested entry’s ID when it’s edited twice in the owner’s draft', function () {
    $ownerDraftId = autosaveOwner($this->owner, editorBody([$this->nested->id], 'Changed'));
    $copyId = saveNestedEntryForDraft($this->nested, $ownerDraftId, 'Edited');
    autosaveOwner($this->owner, editorBody([$copyId], 'Changed'), $ownerDraftId);

    // The draft’s copy is opened again, and saved through its own provisional draft
    $copyDraft = Drafts::createDraft(editorEntry($copyId, drafts: true), User::first()->id, provisional: true);
    $copyDraft->title = 'Edited again';
    expect(Elements::saveElement($copyDraft))->toBeTrue();
    editorPost('elements/apply-draft', [
        'elementId' => $copyId,
        'draftId' => $copyDraft->draftId,
        'provisional' => 1,
        'siteId' => $this->owner->siteId,
    ]);

    applyOwnerDraft($this->owner, $ownerDraftId);

    expect(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([$this->nested->id])
        ->and(editorEntry($this->nested->id)->title)->toBe('Edited again')
        ->and(editorOwnedEntryIds($this->owner->id, $this->field->id))->toBe([$this->nested->id]);
});

it('adds a new nested entry in the owner’s draft', function () {
    $ownerDraftId = autosaveOwner($this->owner, editorBody([$this->nested->id], 'Changed'));

    // The “New entry” button creates the entry for the owner’s draft, then its slideout saves it
    $created = editorPost('elements/create', [
        'elementType' => Entry::class,
        'typeId' => $this->nestedEntryType->id,
        'fieldId' => $this->field->id,
        'ownerId' => draftElementId($ownerDraftId),
        'siteId' => $this->owner->siteId,
    ])['element'];
    $newId = editorPost('elements/apply-draft', [
        'elementId' => $created['id'],
        'draftId' => $created['draftId'],
        'siteId' => $this->owner->siteId,
        'title' => 'Added',
    ])['element']['id'];
    autosaveOwner($this->owner, editorBody([$this->nested->id, $newId], 'Changed'), $ownerDraftId);

    expect(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([$this->nested->id]);

    applyOwnerDraft($this->owner, $ownerDraftId);

    $entryIds = embeddedEntryIds(editorEntry($this->owner->id));
    $added = editorEntry($entryIds[1] ?? 0);

    expect($entryIds)->toHaveCount(2)
        ->and($entryIds[0])->toBe($this->nested->id)
        ->and($added?->title)->toBe('Added')
        ->and($added?->getIsDraft())->toBeFalse()
        ->and($added?->primaryOwnerId)->toBe($this->owner->id)
        ->and(editorOwnedEntryIds($this->owner->id, $this->field->id))->toBe($entryIds);
});

it('removes a nested entry in the owner’s draft', function () {
    $ownerDraftId = autosaveOwner($this->owner, editorBody([], 'Changed'));

    expect(editorEntry($this->nested->id))->not->toBeNull();

    applyOwnerDraft($this->owner, $ownerDraftId);

    expect(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([])
        ->and(editorEntry($this->nested->id))->toBeNull()
        ->and(Entry::find()->id($this->nested->id)->trashed()->status(null)->one())->not->toBeNull();
});

it('discards the owner’s changes without touching its nested entries', function () {
    $ownerDraftId = autosaveOwner($this->owner, editorBody([$this->nested->id], 'Changed'));
    $copyId = saveNestedEntryForDraft($this->nested, $ownerDraftId, 'Edited');
    autosaveOwner($this->owner, editorBody([$copyId], 'Changed'), $ownerDraftId);

    editorPost('elements/delete-draft', [
        'elementId' => $this->owner->id,
        'draftId' => $ownerDraftId,
        'provisional' => 1,
        'siteId' => $this->owner->siteId,
    ]);

    expect((string) editorEntry($this->owner->id)->getFieldValue('body')->getRawContent())->toBe(editorBody([$this->nested->id]))
        ->and(editorEntry($this->nested->id)->title)->toBe('Original')
        ->and(editorEntry($copyId, drafts: true))->toBeNull()
        ->and(Entry::find()->draftOf($this->owner->id)->provisionalDrafts()->status(null)->exists())->toBeFalse();
});

it('edits a nested entry in the owner’s draft for one site', function () {
    $field = Fields::getFieldById($this->field->id);
    $field->translationMethod = 'site';
    expect(Fields::saveField($field))->toBeTrue();

    // Add a second site to the section, and resave the owner as Craft’s resave job does
    $secondSite = createSecondSite();
    $section = Sections::getSectionById($this->section->id);
    $section->setSiteSettings([
        ...array_values($section->getSiteSettings()),
        new SectionSiteSettings(['siteId' => $secondSite->id]),
    ]);
    expect(Sections::saveSection($section))->toBeTrue()
        ->and(Elements::saveElement(editorEntry($this->owner->id)))->toBeTrue();

    // The second site gets its own copy of the content and its nested entry, as the Compare screen copies it
    $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();
    $secondSiteOwner->setFieldValue('body', editorBody([$this->nested->id]));
    expect(Elements::saveElement($secondSiteOwner))->toBeTrue();
    $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();
    $secondSiteNested = Entry::find()->id(embeddedEntryIds($secondSiteOwner)[0])->siteId($secondSite->id)->one();
    expect($secondSiteNested->id)->not->toBe($this->nested->id);

    $ownerDraftId = autosaveOwner($secondSiteOwner, editorBody([$secondSiteNested->id], 'Zweite'));
    $copyId = saveNestedEntryForDraft($secondSiteNested, $ownerDraftId, 'Bearbeitet');
    autosaveOwner($secondSiteOwner, editorBody([$copyId], 'Zweite'), $ownerDraftId);
    applyOwnerDraft($secondSiteOwner, $ownerDraftId);

    $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();

    expect(embeddedEntryIds($secondSiteOwner))->toBe([$secondSiteNested->id])
        ->and(Entry::find()->id($secondSiteNested->id)->siteId($secondSite->id)->one()?->title)->toBe('Bearbeitet')
        // The primary site’s content and nested entry are left alone
        ->and((string) editorEntry($this->owner->id)->getFieldValue('body')->getRawContent())->toBe(editorBody([$this->nested->id]))
        ->and(editorEntry($this->nested->id)->title)->toBe('Original');
});

it('pastes a nested entry into another entry’s draft', function () {
    $target = createEntry($this->section, $this->entryType, '<p>Target</p>', 'Target');
    $targetDraftId = autosaveOwner($target, '<p>Target changed</p>');

    // The field asks for a copy owned by the draft it’s pasted into
    $pastedId = editorPost('ckeditor/ckeditor/duplicate-nested-entry', [
        'entryId' => $this->nested->id,
        'sourceSiteId' => $this->owner->siteId,
        'targetSiteId' => $target->siteId,
        'targetEntryTypeIds' => [$this->nestedEntryType->id],
        'targetOwnerId' => draftElementId($targetDraftId),
        'targetLayoutElementUid' => $this->entryType->getFieldLayout()->getCustomFieldElements()[0]->uid,
    ])['newEntryId'];
    autosaveOwner($target, '<p>Target changed</p>'.entryEmbeds($pastedId), $targetDraftId);

    applyOwnerDraft($target, $targetDraftId);

    $entryIds = embeddedEntryIds(editorEntry($target->id));
    $pasted = editorEntry($entryIds[0] ?? 0);

    expect($entryIds)->toHaveCount(1)
        ->and($entryIds[0])->not->toBe($this->nested->id)
        ->and($pasted?->title)->toBe('Original')
        ->and($pasted?->primaryOwnerId)->toBe($target->id)
        ->and(editorOwnedEntryIds($target->id, $this->field->id))->toBe($entryIds)
        // The entry it was copied from is left alone
        ->and(embeddedEntryIds(editorEntry($this->owner->id)))->toBe([$this->nested->id])
        ->and(editorOwnedEntryIds($this->owner->id, $this->field->id))->toBe([$this->nested->id]);
});

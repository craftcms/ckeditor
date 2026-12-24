<?php

namespace craftcms\ckeditortests\functional;

use CkeditorTestHelpers;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\models\EntryType;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use FunctionalTester;

/**
 * Covers editing nested entries through the control panel, by sending the requests the element editor
 * and the CKEditor field send: autosaving the owner’s provisional draft, creating and editing nested entries
 * in slideouts, pasting entries from another entry, and applying or discarding the owner’s changes.
 */
class ElementEditorCest
{
    use CkeditorTestHelpers;

    private Field $field;
    private Section $section;
    private EntryType $entryType;
    private EntryType $nestedEntryType;
    private Entry $owner;
    private Entry $nested;

    public function _before(FunctionalTester $I): void
    {
        $I->haveHttpHeader('Accept', 'application/json');

        [
            'field' => $this->field,
            'section' => $this->section,
            'entryType' => $this->entryType,
            'nestedEntryType' => $this->nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($this->section, $this->entryType, '<p>Intro</p>');
        $this->nested = $this->createNestedEntry($this->owner, $this->field, $this->nestedEntryType, 'Original');
        $this->owner->setFieldValue('body', $this->body([$this->nested->id]));
        $I->assertTrue(Craft::$app->getElements()->saveElement($this->owner));

        $I->amLoggedInAs(User::find()->admin()->one());
    }

    public function editsAnExistingNestedEntryInTheOwnersDraft(FunctionalTester $I): void
    {
        $ownerDraftId = $this->autosaveOwner($I, $this->body([$this->nested->id], intro: 'Changed'));

        $copyId = $this->saveNestedEntryForDraft($I, $this->nested, $ownerDraftId, 'Edited');
        $this->autosaveOwner($I, $this->body([$copyId], intro: 'Changed'), $ownerDraftId);

        // The owner and its nested entry don’t change until the owner is saved
        $I->assertSame([$this->nested->id], $this->embeddedEntryIds($this->freshOwner()));
        $I->assertSame('Original', $this->findEntry($this->nested->id)->title);

        $this->applyOwnerDraft($I, $ownerDraftId);

        $I->assertSame([$this->nested->id], $this->embeddedEntryIds($this->freshOwner()));
        $I->assertSame('Edited', $this->findEntry($this->nested->id)->title);
        $I->assertSame([$this->nested->id], $this->ownedEntryIds($this->owner->id));
        $I->assertNull($this->findEntry($copyId, drafts: true));
    }

    public function keepsTheNestedEntrysIdWhenItsEditedTwiceInTheOwnersDraft(FunctionalTester $I): void
    {
        $ownerDraftId = $this->autosaveOwner($I, $this->body([$this->nested->id], intro: 'Changed'));
        $copyId = $this->saveNestedEntryForDraft($I, $this->nested, $ownerDraftId, 'Edited');
        $this->autosaveOwner($I, $this->body([$copyId], intro: 'Changed'), $ownerDraftId);

        // The draft’s copy is opened again, and saved through its own provisional draft
        $copy = $this->findEntry($copyId, drafts: true);
        $copyDraft = Craft::$app->getDrafts()->createDraft($copy, User::find()->admin()->one()->id, provisional: true);
        $copyDraft->title = 'Edited again';
        $I->assertTrue(Craft::$app->getElements()->saveElement($copyDraft));
        $this->post($I, 'elements/apply-draft', [
            'elementId' => $copyId,
            'draftId' => $copyDraft->draftId,
            'provisional' => 1,
            'siteId' => $this->owner->siteId,
        ]);

        $this->applyOwnerDraft($I, $ownerDraftId);

        $I->assertSame([$this->nested->id], $this->embeddedEntryIds($this->freshOwner()));
        $I->assertSame('Edited again', $this->findEntry($this->nested->id)->title);
        $I->assertSame([$this->nested->id], $this->ownedEntryIds($this->owner->id));
    }

    public function addsANewNestedEntryInTheOwnersDraft(FunctionalTester $I): void
    {
        $ownerDraftId = $this->autosaveOwner($I, $this->body([$this->nested->id], intro: 'Changed'));

        // The “New entry” button creates the entry for the owner’s draft, then its slideout saves it
        $created = $this->post($I, 'elements/create', [
            'elementType' => Entry::class,
            'typeId' => $this->nestedEntryType->id,
            'fieldId' => $this->field->id,
            'ownerId' => $this->draftElementId($ownerDraftId),
            'siteId' => $this->owner->siteId,
        ])['element'];
        $newId = $this->post($I, 'elements/apply-draft', [
            'elementId' => $created['id'],
            'draftId' => $created['draftId'],
            'siteId' => $this->owner->siteId,
            'title' => 'Added',
        ])['element']['id'];
        $this->autosaveOwner($I, $this->body([$this->nested->id, $newId], intro: 'Changed'), $ownerDraftId);

        $I->assertSame([$this->nested->id], $this->embeddedEntryIds($this->freshOwner()));

        $this->applyOwnerDraft($I, $ownerDraftId);

        $entryIds = $this->embeddedEntryIds($this->freshOwner());
        $added = $this->findEntry($entryIds[1] ?? 0);

        $I->assertCount(2, $entryIds);
        $I->assertSame($this->nested->id, $entryIds[0]);
        $I->assertSame('Added', $added?->title);
        $I->assertFalse($added?->getIsDraft());
        $I->assertSame($this->owner->id, $added?->primaryOwnerId);
        $I->assertSame($entryIds, $this->ownedEntryIds($this->owner->id));
    }

    public function refusesToCreateANestedEntryForAMissingOwner(FunctionalTester $I): void
    {
        $cpTrigger = Craft::$app->getConfig()->getGeneral()->cpTrigger;
        $I->sendAjaxPostRequest("/$cpTrigger/actions/elements/create", [
            'elementType' => Entry::class,
            'typeId' => $this->nestedEntryType->id,
            'fieldId' => $this->field->id,
            'ownerId' => 999999,
            'siteId' => $this->owner->siteId,
        ]);

        $I->seeResponseCodeIs(403);
    }

    public function removesANestedEntryInTheOwnersDraft(FunctionalTester $I): void
    {
        $ownerDraftId = $this->autosaveOwner($I, $this->body([], intro: 'Changed'));

        $I->assertNotNull($this->findEntry($this->nested->id));

        $this->applyOwnerDraft($I, $ownerDraftId);

        $I->assertSame([], $this->embeddedEntryIds($this->freshOwner()));
        $I->assertNull($this->findEntry($this->nested->id));
        $I->assertNotNull(Entry::find()->id($this->nested->id)->trashed()->status(null)->one());
    }

    public function discardsTheOwnersChangesWithoutTouchingItsNestedEntries(FunctionalTester $I): void
    {
        $ownerDraftId = $this->autosaveOwner($I, $this->body([$this->nested->id], intro: 'Changed'));
        $copyId = $this->saveNestedEntryForDraft($I, $this->nested, $ownerDraftId, 'Edited');
        $this->autosaveOwner($I, $this->body([$copyId], intro: 'Changed'), $ownerDraftId);

        $this->post($I, 'elements/delete-draft', [
            'elementId' => $this->owner->id,
            'draftId' => $ownerDraftId,
            'provisional' => 1,
            'siteId' => $this->owner->siteId,
        ]);

        $I->assertSame($this->body([$this->nested->id]), $this->freshOwner()->getFieldValue('body')->getRawContent());
        $I->assertSame('Original', $this->findEntry($this->nested->id)->title);
        $I->assertNull($this->findEntry($copyId, drafts: true));
        $I->assertFalse(Entry::find()->draftOf($this->owner->id)->provisionalDrafts()->status(null)->exists());
    }

    public function editsANestedEntryInTheOwnersDraftForOneSite(FunctionalTester $I): void
    {
        $this->field->translationMethod = Field::TRANSLATION_METHOD_SITE;
        $I->assertTrue(Craft::$app->getFields()->saveField($this->field));
        // Entry type layouts (cached with their sections) keep a copy of the field as it was
        Craft::$app->getFields()->reset();
        Craft::$app->getEntries()->reset();

        // Add a second site to the section, and resave the owner as Craft’s resave job does
        $secondSite = $this->createSecondSite();
        $section = Craft::$app->getEntries()->getSectionById($this->section->id);
        $section->setSiteSettings([
            ...array_values($section->getSiteSettings()),
            new Section_SiteSettings(['siteId' => $secondSite->id, 'hasUrls' => false]),
        ]);
        $I->assertTrue(Craft::$app->getEntries()->saveSection($section));
        $I->assertTrue(Craft::$app->getElements()->saveElement($this->freshOwner()));

        // The second site gets its own copy of the content and its nested entry
        $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();
        $this->field->copyCrossSiteValue($this->freshOwner(), $secondSiteOwner);
        $I->assertTrue(Craft::$app->getElements()->saveElement($secondSiteOwner));
        $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();
        $secondSiteNested = Entry::find()->id($this->embeddedEntryIds($secondSiteOwner)[0])->siteId($secondSite->id)->one();
        $I->assertNotSame($this->nested->id, $secondSiteNested->id);

        $ownerDraftId = $this->autosaveOwner($I, $this->body([$secondSiteNested->id], intro: 'Zweite'), owner: $secondSiteOwner);
        $copyId = $this->saveNestedEntryForDraft($I, $secondSiteNested, $ownerDraftId, 'Bearbeitet');
        $this->autosaveOwner($I, $this->body([$copyId], intro: 'Zweite'), $ownerDraftId, $secondSiteOwner);
        $this->applyOwnerDraft($I, $ownerDraftId, $secondSiteOwner);

        $secondSiteOwner = Entry::find()->id($this->owner->id)->siteId($secondSite->id)->one();
        $I->assertSame([$secondSiteNested->id], $this->embeddedEntryIds($secondSiteOwner));
        $I->assertSame('Bearbeitet', Entry::find()->id($secondSiteNested->id)->siteId($secondSite->id)->one()?->title);
        // The primary site’s content and nested entry are left alone
        $I->assertSame($this->body([$this->nested->id]), $this->freshOwner()->getFieldValue('body')->getRawContent());
        $I->assertSame('Original', $this->findEntry($this->nested->id)->title);
    }

    public function pastesANestedEntryIntoAnotherEntrysDraft(FunctionalTester $I): void
    {
        $target = $this->createEntry($this->section, $this->entryType, '<p>Target</p>', 'Target');
        $targetDraftId = $this->autosaveOwner($I, '<p>Target changed</p>', owner: $target);

        // The field asks for a copy owned by the draft it’s pasted into
        $pastedId = $this->post($I, 'ckeditor/ckeditor/duplicate-nested-entry', [
            'entryId' => $this->nested->id,
            'sourceSiteId' => $this->owner->siteId,
            'targetSiteId' => $target->siteId,
            'targetEntryTypeIds' => [$this->nestedEntryType->id],
            'targetOwnerId' => $this->draftElementId($targetDraftId),
            'targetLayoutElementUid' => $this->entryType->getFieldLayout()->getCustomFieldElements()[0]->uid,
        ])['newEntryId'];
        $this->autosaveOwner($I, '<p>Target changed</p>' . $this->entryEmbeds($pastedId), $targetDraftId, $target);

        $this->applyOwnerDraft($I, $targetDraftId, $target);

        $entryIds = $this->embeddedEntryIds(Entry::find()->id($target->id)->one());
        $pasted = $this->findEntry($entryIds[0] ?? 0);

        $I->assertCount(1, $entryIds);
        $I->assertNotSame($this->nested->id, $entryIds[0]);
        $I->assertSame('Original', $pasted?->title);
        $I->assertSame($target->id, $pasted?->primaryOwnerId);
        $I->assertSame($entryIds, $this->ownedEntryIds($target->id));
        // The entry it was copied from is left alone
        $I->assertSame([$this->nested->id], $this->embeddedEntryIds($this->freshOwner()));
        $I->assertSame([$this->nested->id], $this->ownedEntryIds($this->owner->id));
    }

    /**
     * Autosaves the owner’s body, the way the element editor does, and returns its provisional draft’s draft ID.
     */
    private function autosaveOwner(FunctionalTester $I, string $body, ?int $draftId = null, ?Entry $owner = null): int
    {
        $owner ??= $this->owner;

        return $this->post($I, 'elements/save-draft', array_filter([
            'elementId' => $owner->id,
            'draftId' => $draftId,
            'provisional' => 1,
            'siteId' => $owner->siteId,
            'fields' => ['body' => $body],
        ]))['element']['draftId'];
    }

    /**
     * Saves a nested entry’s changes for the owner’s draft, as its slideout does when the owner is being edited,
     * and returns the ID of the draft’s copy of it.
     */
    private function saveNestedEntryForDraft(FunctionalTester $I, Entry $nested, int $ownerDraftId, string $title): int
    {
        // The slideout autosaves the nested entry’s changes to a provisional draft first
        $nestedDraft = Craft::$app->getDrafts()->createDraft($nested, User::find()->admin()->one()->id, provisional: true);
        $nestedDraft->title = $title;
        $I->assertTrue(Craft::$app->getElements()->saveElement($nestedDraft));

        return $this->post($I, 'elements/save-nested-element-for-derivative', [
            'elementId' => $nested->id,
            'draftId' => $nestedDraft->draftId,
            'provisional' => 1,
            'siteId' => $nested->siteId,
            'newOwnerId' => $this->draftElementId($ownerDraftId),
        ])['element']['id'];
    }

    private function applyOwnerDraft(FunctionalTester $I, int $draftId, ?Entry $owner = null): void
    {
        $owner ??= $this->owner;

        $this->post($I, 'elements/apply-draft', [
            'elementId' => $owner->id,
            'draftId' => $draftId,
            'provisional' => 1,
            'siteId' => $owner->siteId,
        ]);
    }

    /**
     * Sends a control panel action request and returns its JSON response, after checking that it succeeded.
     */
    private function post(FunctionalTester $I, string $action, array $params): array
    {
        $cpTrigger = Craft::$app->getConfig()->getGeneral()->cpTrigger;
        $I->sendAjaxPostRequest("/$cpTrigger/actions/$action", $params);
        $response = json_decode($I->grabPageSource(), true) ?? [];
        $I->seeResponseCodeIs(200);

        return $response;
    }

    /**
     * @param int[] $entryIds
     */
    private function body(array $entryIds, string $intro = 'Intro'): string
    {
        return "<p>$intro</p>" . $this->entryEmbeds(...$entryIds);
    }

    private function draftElementId(int $draftId): int
    {
        return Entry::find()->draftId($draftId)->provisionalDrafts()->status(null)->one()->id;
    }

    private function freshOwner(): Entry
    {
        return Entry::find()->id($this->owner->id)->one();
    }

    private function findEntry(int $id, bool $drafts = false): ?Entry
    {
        return Entry::find()->id($id)->drafts($drafts ? null : false)->status(null)->one();
    }

    /**
     * @return int[]
     */
    private function ownedEntryIds(int $ownerId): array
    {
        return array_map('intval', Entry::find()->ownerId($ownerId)->fieldId($this->field->id)->status(null)->ids());
    }
}

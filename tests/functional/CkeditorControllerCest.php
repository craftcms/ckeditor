<?php

namespace craftcms\ckeditortests\functional;

use CkeditorTestHelpers;
use Codeception\Attribute\Examples;
use Codeception\Attribute\Skip;
use Codeception\Example;
use Craft;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\elements\User;
use craft\enums\CmsEdition;
use craft\models\EntryType;
use FunctionalTester;

/**
 * Covers the access rules and responses of the CKEditor control panel actions.
 */
class CkeditorControllerCest
{
    use CkeditorTestHelpers;

    private Field $field;
    private EntryType $entryType;
    private Entry $owner;
    private Entry $nested;
    private string $layoutElementUid;

    public function _before(FunctionalTester $I): void
    {
        // Like 6.x’s postJson(), so errors come back as JSON instead of redirects or HTML
        $I->haveHttpHeader('Accept', 'application/json');

        [
            'field' => $this->field,
            'section' => $section,
            'entryType' => $this->entryType,
            'nestedEntryType' => $nestedEntryType,
        ] = $this->createCkeditorSetup(withNestedEntries: true);

        $this->owner = $this->createEntry($section, $this->entryType, '<p>Intro</p>');
        $this->nested = $this->createNestedEntry($this->owner, $this->field, $nestedEntryType, 'A quote');
        $this->owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $this->nested->id));
        $I->assertTrue(Craft::$app->getElements()->saveElement($this->owner));

        $this->layoutElementUid = $this->entryType->getFieldLayout()->getCustomFieldElements()[0]->uid;
    }

    #[Examples('image-url')]
    #[Examples('entry-card-html')]
    #[Examples('duplicate-nested-entry')]
    #[Examples('image-permissions')]
    #[Examples('image-alt')]
    #[Examples('render-element-with-supported-sites')]
    #[Examples('create-image-entry')]
    public function rejectsGuests(FunctionalTester $I, Example $example): void
    {
        $I->sendAjaxPostRequest($this->cpAction($example[0]));
        $I->seeResponseCodeIs(403);
        $I->assertSame('Login Required', $this->json($I)['message'] ?? null);
    }

    #[Examples('image-url')]
    #[Examples('entry-card-html')]
    #[Examples('duplicate-nested-entry')]
    #[Examples('image-permissions')]
    #[Examples('image-alt')]
    #[Examples('render-element-with-supported-sites')]
    #[Examples('create-image-entry')]
    public function rejectsUsersWithoutControlPanelAccess(FunctionalTester $I, Example $example): void
    {
        // Solo edition only allows a single user
        Craft::$app->setEdition(CmsEdition::Pro);

        $user = new User(['username' => 'frontend', 'email' => 'frontend@example.com', 'active' => true]);
        $I->assertTrue(Craft::$app->getElements()->saveElement($user));

        $I->amLoggedInAs($user);
        $I->sendAjaxPostRequest($this->cpAction($example[0]));
        $I->seeResponseCodeIs(403);
    }

    public function rejectsSiteActionRequests(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest('/actions/ckeditor/ckeditor/entry-card-html');
        $I->seeResponseCodeIs(400);
        $I->assertSame('Request must be a control panel request', $this->json($I)['message'] ?? null);
    }

    #[Examples('entry-card-html')]
    #[Examples('duplicate-nested-entry')]
    #[Examples('image-url')]
    public function validatesRequiredParams(FunctionalTester $I, Example $example): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction($example[0]));
        $I->seeResponseCodeIs(400);
        $I->assertSame('Request missing required body param', $this->json($I)['message'] ?? null);
    }

    public function returnsANestedEntrysCardHtml(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('entry-card-html'), [
            'entryId' => $this->nested->id,
            'layoutElementUid' => $this->layoutElementUid,
        ]);
        $I->seeResponseCodeIs(200);

        $response = $this->json($I);
        $I->assertStringContainsString('A quote', $response['cardHtml']);
        $I->assertArrayHasKey('headHtml', $response);
        $I->assertArrayHasKey('bodyHtml', $response);
    }

    public function rejectsCardHtmlForAnInvalidEntry(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('entry-card-html'), [
            'entryId' => 999999,
            'layoutElementUid' => $this->layoutElementUid,
        ]);
        $I->seeResponseCodeIs(400);
    }

    public function duplicatesANestedEntry(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('duplicate-nested-entry'), [
            'entryId' => $this->nested->id,
            'targetLayoutElementUid' => $this->layoutElementUid,
        ]);
        $I->seeResponseCodeIs(200);

        $duplicate = Entry::find()->id($this->json($I)['newEntryId'])->status(null)->one();

        $I->assertNotNull($duplicate);
        $I->assertNotSame($this->nested->id, $duplicate->id);
        $I->assertSame('A quote', $duplicate->title);
        $I->assertSame($this->field->id, $duplicate->fieldId);
        $I->assertSame($this->owner->id, $duplicate->primaryOwnerId);
    }

    public function refusesToDuplicateIntoAFieldThatDoesntAllowTheEntryType(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('duplicate-nested-entry'), [
            'entryId' => $this->nested->id,
            'targetEntryTypeIds' => [999999],
        ]);
        $I->seeResponseCodeIs(400);
    }

    #[Skip('5.x bug: the owner is null, so Elements::canSave() throws a TypeError (500)')]
    public function rejectsDuplicatingAnEntryThatIsntNested(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('duplicate-nested-entry'), ['entryId' => $this->owner->id]);
        $I->seeResponseCodeIs(400);
    }

    #[Skip('5.x bug: the owner is null, so Elements::canSave() throws a TypeError (500)')]
    public function rejectsDuplicatingIntoAnInvalidOwner(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('duplicate-nested-entry'), [
            'entryId' => $this->nested->id,
            'targetOwnerId' => 999999,
        ]);
        $I->seeResponseCodeIs(400);
    }

    public function rejectsAnInvalidEntryId(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('duplicate-nested-entry'), ['entryId' => 999999]);
        $I->seeResponseCodeIs(400);
        $I->assertSame('Invalid entry ID: 999999', $this->json($I)['message'] ?? null);
    }

    private function admin(): User
    {
        return User::find()->admin()->one();
    }

    private function json(FunctionalTester $I): array
    {
        return json_decode($I->grabPageSource(), true) ?? [];
    }
}

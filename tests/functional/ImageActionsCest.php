<?php

namespace craftcms\ckeditortests\functional;

use CkeditorTestHelpers;
use Codeception\Attribute\Examples;
use Codeception\Example;
use Craft;
use craft\ckeditor\Field;
use craft\db\Query;
use craft\db\Table;
use craft\elements\Asset;
use craft\elements\Entry;
use craft\elements\User;
use craft\enums\CmsEdition;
use craft\events\DefineAssetUrlEvent;
use craft\fields\Assets;
use craft\helpers\DateTimeHelper;
use craft\models\EntryType;
use craft\models\Volume;
use FunctionalTester;
use yii\base\Event;

/**
 * Covers the CKEditor control panel actions for images.
 */
class ImageActionsCest
{
    use CkeditorTestHelpers;

    private Volume $volume;
    private Asset $image;

    public function _before(FunctionalTester $I): void
    {
        // Like 6.x’s postJson(), so errors come back as JSON instead of redirects or HTML
        $I->haveHttpHeader('Accept', 'application/json');

        $this->volume = $this->createVolume();
        $folder = Craft::$app->getAssets()->getRootFolderByVolumeId($this->volume->id);
        $this->image = $this->uploadAsset($folder, 'photo.png', $this->pngContents(40, 30));
    }

    // image-url

    public function imageUrlReturnsAnImagesUrlAndDimensions(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $this->image->id]);
        $I->seeResponseCodeIs(200);

        $dateModified = DateTimeHelper::toDateTime((new Query())
            ->select('dateModified')
            ->from(Table::ASSETS)
            ->where(['id' => $this->image->id])
            ->scalar())->getTimestamp();

        $I->assertSame([
            'url' => $this->image->getUrl(),
            'width' => 40,
            'height' => 30,
            'dateModified' => $dateModified,
            'revision' => (string)$dateModified,
        ], $this->json($I));
    }

    public function imageUrlReturnsNoRevisionForUrlsFromOtherServices(FunctionalTester $I): void
    {
        // Like a CDN’s signed transform URLs, which break when params are added (#477)
        $url = 'https://cdn.example.com/photo.png?w=40&s=abc123';
        $handler = function(DefineAssetUrlEvent $event) use ($url) {
            $event->url = $url;
        };
        Event::on(Asset::class, Asset::EVENT_DEFINE_URL, $handler);

        try {
            $I->amLoggedInAs($this->admin());
            $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $this->image->id]);
            $I->seeResponseCodeIs(200);

            $json = $this->json($I);
            $I->assertSame($url, $json['url']);
            $I->assertNull($json['revision']);
        } finally {
            Event::off(Asset::class, Asset::EVENT_DEFINE_URL, $handler);
        }
    }

    public function imageUrlReturnsNoRevisionWhenTheUrlAlreadyHasOne(FunctionalTester $I): void
    {
        // With revAssetUrls on, Craft adds its own v param, so the editor mustn’t add a second one
        $generalConfig = Craft::$app->getConfig()->getGeneral();
        $revAssetUrls = $generalConfig->revAssetUrls;
        $generalConfig->revAssetUrls = true;

        try {
            $I->amLoggedInAs($this->admin());
            $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $this->image->id]);
            $I->seeResponseCodeIs(200);

            $json = $this->json($I);
            $I->assertStringContainsString('?v=', $json['url']);
            $I->assertNull($json['revision']);
        } finally {
            $generalConfig->revAssetUrls = $revAssetUrls;
        }
    }

    public function fieldInputIncludesTheRevisionsOfReferencedImages(FunctionalTester $I): void
    {
        $folder = Craft::$app->getAssets()->getRootFolderByVolumeId($this->volume->id);
        // An image the field doesn’t reference, which mustn’t get a revision
        $this->uploadAsset($folder, 'other.png', $this->pngContents(20, 10));
        ['field' => $field, 'section' => $section, 'entryType' => $entryType] = $this->createCkeditorSetup();
        $entry = $this->createEntry($section, $entryType, sprintf(
            '<figure class="image"><img src="{asset:%s:url}"></figure>',
            $this->image->id,
        ));

        $I->amLoggedInAs($this->admin());
        $view = Craft::$app->getView();
        $view->startScriptBuffer();
        $field->getInputHtml($entry->getFieldValue('body'), $entry);
        $js = implode("\n", array_merge(...array_values($view->clearScriptBuffer())));
        $I->assertMatchesRegularExpression('/"assetRevisions":(\{(?:[^{}]|\{[^{}]*\})*\})/', $js);
        preg_match('/"assetRevisions":(\{(?:[^{}]|\{[^{}]*\})*\})/', $js, $match);

        $dateModified = DateTimeHelper::toDateTime((new Query())
            ->select('dateModified')
            ->from(Table::ASSETS)
            ->where(['id' => $this->image->id])
            ->scalar())->getTimestamp();

        $I->assertSame([
            (string)$this->image->id => [
                'dateModified' => $dateModified,
                'revision' => (string)$dateModified,
            ],
        ], json_decode($match[1], true));
    }

    public function imageUrlRejectsAssetsThatArentImages(FunctionalTester $I): void
    {
        $folder = Craft::$app->getAssets()->getRootFolderByVolumeId($this->volume->id);
        $file = $this->uploadAsset($folder, 'notes.txt', 'Some text');

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $file->id]);
        $I->seeResponseCodeIs(404);
    }

    public function imageUrlRejectsUnknownAssets(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => 999999]);
        $I->seeResponseCodeIs(404);
    }

    // image-alt

    public function imageAltReturnsAnImagesAlternativeText(FunctionalTester $I): void
    {
        $this->image->alt = 'A black rectangle';
        $I->assertTrue(Craft::$app->getElements()->saveElement($this->image));

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-alt'), ['assetId' => $this->image->id]);
        $I->seeResponseCodeIs(200);

        $I->assertSame([
            'alt' => 'A black rectangle',
            'siteId' => $this->image->siteId,
        ], $this->json($I));
    }

    public function imageAltValidatesTheAssetId(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-alt'));
        $I->seeResponseCodeIs(400);
        $I->assertSame('Request missing required body param', $this->json($I)['message'] ?? null);
    }

    // image-permissions

    public function imagePermissionsLetAdminsPreviewAndEditImages(FunctionalTester $I): void
    {
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-permissions'), ['assetId' => $this->image->id]);
        $I->seeResponseCodeIs(200);

        $I->assertSame(['previewable' => true, 'editable' => true], $this->json($I));
    }

    public function imagePermissionsDontLetUsersWithoutImageEditingPermissionsEditImages(FunctionalTester $I): void
    {
        $user = $this->createAuthor(['accessCp', "viewAssets:{$this->volume->uid}"]);

        $I->amLoggedInAs($user);
        $I->sendAjaxPostRequest($this->cpAction('image-permissions'), ['assetId' => $this->image->id]);
        $I->seeResponseCodeIs(200);

        $I->assertSame(['previewable' => true, 'editable' => false], $this->json($I));
    }

    #[Examples('own image', true, true)]
    #[Examples('someone else’s image', false, false)]
    public function imagePermissionsLetUsersEditTheirOwnImagesButNotOtherPeoplesWithoutPermission(FunctionalTester $I, Example $example): void
    {
        [, $ownImage, $editable] = $example;

        $user = $this->createAuthor([
            'accessCp',
            "viewAssets:{$this->volume->uid}",
            "editImages:{$this->volume->uid}",
        ]);

        if ($ownImage) {
            $this->image->uploaderId = $user->id;
            $I->assertTrue(Craft::$app->getElements()->saveElement($this->image));
        }

        $I->amLoggedInAs($user);
        $I->sendAjaxPostRequest($this->cpAction('image-permissions'), ['assetId' => $this->image->id]);
        $I->seeResponseCodeIs(200);

        $I->assertSame($editable, $this->json($I)['editable'] ?? null);
    }

    // create-image-entry

    public function createImageEntryCreatesANestedEntryForAnImage(FunctionalTester $I): void
    {
        ['field' => $field, 'owner' => $owner, 'imageEntryType' => $imageEntryType] = $this->createImageEntrySetup();

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('create-image-entry'), [
            'fieldId' => $field->id,
            'ownerId' => $owner->id,
            'siteId' => $owner->siteId,
            'assetIds' => [$this->image->id],
        ]);
        $I->seeResponseCodeIs(200);

        $response = $this->json($I);
        $I->assertSame($owner->siteId, (int)$response['siteId']);

        $entry = Entry::find()->id($response['entryId'])->status(null)->drafts(null)->one();

        $I->assertSame($imageEntryType->id, $entry->typeId);
        $I->assertSame($field->id, $entry->fieldId);
        $I->assertSame($owner->id, $entry->getOwnerId());
        $I->assertSame([$this->image->id], $entry->getFieldValue('image')->ids());
    }

    public function createImageEntryValidatesRequiredParams(FunctionalTester $I): void
    {
        $this->createImageEntrySetup();

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('create-image-entry'));
        $I->seeResponseCodeIs(400);
        $I->assertSame('Request missing required body param', $this->json($I)['message'] ?? null);
    }

    public function createImageEntryRejectsAnInvalidOwner(FunctionalTester $I): void
    {
        ['field' => $field, 'owner' => $owner] = $this->createImageEntrySetup();

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('create-image-entry'), [
            'fieldId' => $field->id,
            'ownerId' => 999999,
            'siteId' => $owner->siteId,
            'assetIds' => [$this->image->id],
        ]);
        $I->seeResponseCodeIs(400);
    }

    public function createImageEntryRejectsFieldsThatDontStoreImagesAsEntries(FunctionalTester $I): void
    {
        ['owner' => $owner] = $this->createImageEntrySetup();
        $field = $this->createCkeditorField(handle: 'summary');

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('create-image-entry'), [
            'fieldId' => $field->id,
            'ownerId' => $owner->id,
            'siteId' => $owner->siteId,
            'assetIds' => [$this->image->id],
        ]);
        $I->seeResponseCodeIs(400);
        $I->assertSame("Invalid CKEditor field: $field->id", $this->json($I)['message'] ?? null);
    }

    public function createImageEntryRejectsFieldsThatArentCkeditorFields(FunctionalTester $I): void
    {
        ['owner' => $owner] = $this->createImageEntrySetup();
        $imageField = Craft::$app->getFields()->getFieldByHandle('image');

        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('create-image-entry'), [
            'fieldId' => $imageField->id,
            'ownerId' => $owner->id,
            'siteId' => $owner->siteId,
            'assetIds' => [$this->image->id],
        ]);
        $I->seeResponseCodeIs(400);
    }

    /**
     * Creates a CKEditor field that stores images as nested entries, and an owner entry for it.
     *
     * @return array{field: Field, owner: Entry, imageEntryType: EntryType}
     */
    private function createImageEntrySetup(): array
    {
        $imageField = new Assets(['name' => 'Image', 'handle' => 'image']);
        if (!Craft::$app->getFields()->saveField($imageField)) {
            throw new \RuntimeException(json_encode($imageField->getErrors()));
        }

        $imageEntryType = $this->createEntryType('imageBlock', [$imageField]);

        ['field' => $field, 'section' => $section, 'entryType' => $entryType] = $this->createCkeditorSetup([
            'imageMode' => Field::IMAGE_MODE_ENTRIES,
            'entryTypes' => [$imageEntryType],
            'imageEntryTypeUid' => $imageEntryType->uid,
            'imageFieldUid' => $imageEntryType->getFieldLayout()->getCustomFieldElements()[0]->uid,
        ]);

        return [
            'field' => $field,
            'owner' => $this->createEntry($section, $entryType, '<p>Intro</p>'),
            'imageEntryType' => $imageEntryType,
        ];
    }

    private function createAuthor(array $permissions): User
    {
        // Solo edition only allows a single user
        Craft::$app->setEdition(CmsEdition::Pro);

        $user = new User(['username' => 'author', 'email' => 'author@example.com', 'active' => true]);
        if (!Craft::$app->getElements()->saveElement($user)) {
            throw new \RuntimeException(json_encode($user->getErrors()));
        }
        Craft::$app->getUserPermissions()->saveUserPermissions($user->id, $permissions);

        return $user;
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

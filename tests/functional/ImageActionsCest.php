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
use craft\models\ImageTransform;
use craft\models\Volume;
use FunctionalTester;
use yii\base\Event;

/**
 * Covers the CKEditor control panel actions for images.
 */
class ImageActionsCest
{
    use CkeditorTestHelpers;

    // The editor config’s assetRevisions object, nested up to three levels deep
    private const ASSET_REVISIONS_PATTERN = '/"assetRevisions":(\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/';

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

        $version = (string)$this->dateModified($this->image);

        $I->assertSame([
            'url' => $this->image->getUrl(),
            'width' => 40,
            'height' => 30,
            'version' => $version,
            'revision' => $version,
        ], $this->json($I));
    }

    public function imageUrlReturnsANewVersionWhenOnlyTheFocalPointChanges(FunctionalTester $I): void
    {
        // Changing the focal point deletes the asset’s transforms, but keeps its file and dateModified
        $I->amLoggedInAs($this->admin());
        $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $this->image->id]);
        $before = $this->json($I)['version'];

        $this->image->setFocalPoint(['x' => 0.25, 'y' => 0.75]);
        $I->assertTrue(Craft::$app->getElements()->saveElement($this->image));
        $I->assertSame((string)$this->dateModified($this->image), $before);

        $I->sendAjaxPostRequest($this->cpAction('image-url'), ['assetId' => $this->image->id]);
        $I->assertNotSame($before, $this->json($I)['version']);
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

    public function imageRevisionIsNullForUrlsWithAnotherVersion(FunctionalTester $I): void
    {
        // Like Craft’s transform URLs with revAssetUrls on, versioned by the transform’s dateUpdated
        $url = $this->image->getUrl() . '?v=123';

        $I->assertNotNull(Field::imageRevision($this->image, $this->image->getUrl()));
        $I->assertNull(Field::imageRevision($this->image, $url));
    }

    public function fieldInputIncludesTheRevisionsOfReferencedImageUrls(FunctionalTester $I): void
    {
        $folder = Craft::$app->getAssets()->getRootFolderByVolumeId($this->volume->id);
        // An image the field doesn’t reference, which mustn’t get a revision
        $this->uploadAsset($folder, 'other.png', $this->pngContents(20, 10));
        $transform = new ImageTransform(['name' => 'Small', 'handle' => 'small', 'width' => 20, 'height' => 15]);
        $I->assertTrue(Craft::$app->getImageTransforms()->saveTransform($transform));
        ['field' => $field, 'section' => $section, 'entryType' => $entryType] = $this->createCkeditorSetup();
        $entry = $this->createEntry($section, $entryType, sprintf(
            '<figure class="image"><img src="{asset:%1$s:url}"></figure><figure class="image"><img src="{asset:%1$s:transform:small}"></figure>',
            $this->image->id,
        ));

        // The original is on the asset’s filesystem, but its transforms are signed URLs from another service
        $handler = function(DefineAssetUrlEvent $event) {
            if ($event->transform) {
                $event->url = 'https://cdn.example.com/photo.png?w=20&s=abc123';
            }
        };
        Event::on(Asset::class, Asset::EVENT_DEFINE_URL, $handler);

        try {
            $I->amLoggedInAs($this->admin());
            $view = Craft::$app->getView();
            $view->startScriptBuffer();
            $field->getInputHtml($entry->getFieldValue('body'), $entry);
            $js = implode("\n", array_merge(...array_values($view->clearScriptBuffer())));
        } finally {
            Event::off(Asset::class, Asset::EVENT_DEFINE_URL, $handler);
        }

        $I->assertMatchesRegularExpression(self::ASSET_REVISIONS_PATTERN, $js);
        preg_match(self::ASSET_REVISIONS_PATTERN, $js, $match);
        $version = (string)$this->dateModified($this->image);

        $I->assertSame([
            $this->image->id => [
                'version' => $version,
                'revisions' => ['' => $version, 'small' => null],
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

    private function dateModified(Asset $asset): int
    {
        return DateTimeHelper::toDateTime((new Query())
            ->select('dateModified')
            ->from(Table::ASSETS)
            ->where(['id' => $asset->id])
            ->scalar())->getTimestamp();
    }

    private function json(FunctionalTester $I): array
    {
        return json_decode($I->grabPageSource(), true) ?? [];
    }
}

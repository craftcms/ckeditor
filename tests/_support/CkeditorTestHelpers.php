<?php

use craft\base\FieldInterface;
use craft\ckeditor\Field;
use craft\elements\Asset;
use craft\elements\Entry;
use craft\fieldlayoutelements\CustomField;
use craft\fieldlayoutelements\entries\EntryTitleField;
use craft\fs\Local;
use craft\models\EntryType;
use craft\models\FieldLayout;
use craft\models\FieldLayoutTab;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use craft\models\Site;
use craft\models\Volume;
use craft\models\VolumeFolder;
use PHPUnit\Framework\Assert;

/**
 * Creates the fields, entry types, sections, entries and sites that CKEditor tests need.
 */
trait CkeditorTestHelpers
{
    /**
     * Creates and saves a CKEditor field.
     */
    protected function createCkeditorField(array $settings = [], string $handle = 'body'): Field
    {
        $field = new Field([
            'name' => ucfirst($handle),
            'handle' => $handle,
            ...$settings,
        ]);

        Assert::assertTrue(Craft::$app->getFields()->saveField($field));

        return $field;
    }

    /**
     * Creates and saves an entry type with the given custom fields in its layout.
     *
     * A string key sets the handle of that field’s layout instance, so a field can be added more than once.
     *
     * @param FieldInterface[] $fields
     */
    protected function createEntryType(string $handle, array $fields = []): EntryType
    {
        $fieldLayout = new FieldLayout(['type' => Entry::class]);
        $fieldLayout->setTabs([
            new FieldLayoutTab([
                'name' => 'Content',
                'layout' => $fieldLayout,
                'elements' => [
                    new EntryTitleField(),
                    ...array_map(
                        fn($key, FieldInterface $field) => new CustomField($field, is_string($key) ? ['handle' => $key] : []),
                        array_keys($fields),
                        $fields,
                    ),
                ],
            ]),
        ]);

        $entryType = new EntryType(['name' => ucfirst($handle), 'handle' => $handle]);
        $entryType->setFieldLayout($fieldLayout);

        Assert::assertTrue(Craft::$app->getEntries()->saveEntryType($entryType));

        return Craft::$app->getEntries()->getEntryTypeById($entryType->id);
    }

    /**
     * Creates and saves a channel section for the given entry type, enabled for every site.
     */
    protected function createSection(EntryType $entryType, string $handle = 'pages'): Section
    {
        $section = new Section([
            'name' => ucfirst($handle),
            'handle' => $handle,
            'type' => Section::TYPE_CHANNEL,
            'siteSettings' => array_map(fn(Site $site) => new Section_SiteSettings([
                'siteId' => $site->id,
                'hasUrls' => false,
            ]), Craft::$app->getSites()->getAllSites()),
        ]);
        $section->setEntryTypes([$entryType]);

        Assert::assertTrue(Craft::$app->getEntries()->saveSection($section));

        return Craft::$app->getEntries()->getSectionById($section->id);
    }

    /**
     * Creates a section whose entries have a CKEditor field, optionally allowing nested entries of a given type.
     *
     * @return array{field: Field, section: Section, entryType: EntryType, nestedEntryType: ?EntryType}
     */
    protected function createCkeditorSetup(array $fieldSettings = [], bool $withNestedEntries = false): array
    {
        $nestedEntryType = null;

        if ($withNestedEntries) {
            $nestedEntryType = $this->createEntryType('quote');
            $fieldSettings = [
                'toolbar' => ['heading', '|', 'bold', 'italic', 'link', 'createEntry'],
                'entryTypes' => [$nestedEntryType],
                ...$fieldSettings,
            ];
        }

        $field = $this->createCkeditorField($fieldSettings);
        $entryType = $this->createEntryType('page', [$field]);
        $section = $this->createSection($entryType);

        return [
            'field' => Craft::$app->getFields()->getFieldById($field->id),
            'section' => $section,
            'entryType' => $entryType,
            'nestedEntryType' => $nestedEntryType,
        ];
    }

    /**
     * Creates and saves an entry in the given section, with the given CKEditor field value.
     */
    protected function createEntry(Section $section, EntryType $entryType, ?string $body = null, string $title = 'Test entry'): Entry
    {
        $entry = new Entry([
            'sectionId' => $section->id,
            'typeId' => $entryType->id,
            'title' => $title,
        ]);

        if ($body !== null) {
            $entry->setFieldValue('body', $body);
        }

        Assert::assertTrue(Craft::$app->getElements()->saveElement($entry), json_encode($entry->getErrors()));

        return Entry::find()->id($entry->id)->status(null)->one();
    }

    /**
     * Creates and saves an entry nested within the given owner’s CKEditor field.
     */
    protected function createNestedEntry(Entry $owner, Field $field, EntryType $entryType, string $title = 'Nested entry'): Entry
    {
        $entry = new Entry([
            'fieldId' => $field->id,
            'ownerId' => $owner->id,
            'typeId' => $entryType->id,
            'siteId' => $owner->siteId,
            'title' => $title,
        ]);

        Assert::assertTrue(Craft::$app->getElements()->saveElement($entry), json_encode($entry->getErrors()));

        return Entry::find()->id($entry->id)->status(null)->one();
    }

    /**
     * Returns the markup that embeds the given nested entries in a CKEditor field.
     */
    protected function entryEmbeds(int ...$entryIds): string
    {
        return implode('', array_map(
            fn(int $id) => sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $id),
            $entryIds,
        ));
    }

    /**
     * Returns the nested entry IDs that an element’s saved field content refers to, in order.
     *
     * @return int[]
     */
    protected function embeddedEntryIds(?Entry $element, string $handle = 'body'): array
    {
        preg_match_all('/data-entry-id="(\d+)"/', (string)$element?->getFieldValue($handle)?->getRawContent(), $matches);

        return array_map('intval', $matches[1]);
    }

    /**
     * Creates and saves a volume backed by a local filesystem in the system temp folder (Craft doesn’t allow one within tests/).
     */
    protected function createVolume(string $handle = 'images', bool $hasUrls = true): Volume
    {
        $fs = Craft::$app->getFs()->createFilesystem([
            'type' => Local::class,
            'name' => ucfirst($handle),
            'handle' => $handle,
            'hasUrls' => $hasUrls,
            'url' => $hasUrls ? 'https://localhost/uploads' : null,
            'settings' => ['path' => sys_get_temp_dir() . "/craft-ckeditor-tests/$handle"],
        ]);
        Assert::assertTrue(Craft::$app->getFs()->saveFilesystem($fs), json_encode($fs->getErrors()));

        $volume = new Volume(['name' => ucfirst($handle), 'handle' => $handle, 'fsHandle' => $handle]);
        Assert::assertTrue(Craft::$app->getVolumes()->saveVolume($volume), json_encode($volume->getErrors()));

        return $volume;
    }

    /**
     * Uploads a file with the given contents into a folder.
     */
    protected function uploadAsset(VolumeFolder $folder, string $filename, string $contents): Asset
    {
        $tempPath = tempnam(sys_get_temp_dir(), 'cke');
        file_put_contents($tempPath, $contents);

        $asset = new Asset([
            'tempFilePath' => $tempPath,
            'filename' => $filename,
            'newFolderId' => $folder->id,
            'volumeId' => $folder->volumeId,
            'avoidFilenameConflicts' => true,
        ]);
        $asset->setScenario(Asset::SCENARIO_CREATE);
        Assert::assertTrue(Craft::$app->getElements()->saveElement($asset), json_encode($asset->getErrors()));

        return Asset::find()->id($asset->id)->volumeId($folder->volumeId ?? ':empty:')->one();
    }

    /**
     * Returns the contents of a PNG image with the given dimensions.
     */
    protected function pngContents(int $width, int $height): string
    {
        $image = imagecreatetruecolor($width, $height);
        ob_start();
        imagepng($image);

        return (string)ob_get_clean();
    }

    /**
     * Returns the URL for a CKEditor control panel action.
     */
    protected function cpAction(string $action): string
    {
        $cpTrigger = Craft::$app->getConfig()->getGeneral()->cpTrigger;
        return "/$cpTrigger/actions/ckeditor/ckeditor/$action";
    }

    /**
     * Creates and saves a second site in the primary site’s group.
     */
    protected function createSecondSite(string $handle = 'second', string $language = 'de-DE'): Site
    {
        $primarySite = Craft::$app->getSites()->getPrimarySite();
        $site = new Site([
            'groupId' => $primarySite->groupId,
            'name' => ucfirst($handle),
            'handle' => $handle,
            'language' => $language,
            'hasUrls' => true,
            'baseUrl' => "https://localhost/$handle/",
        ]);

        Assert::assertTrue(Craft::$app->getSites()->saveSite($site));

        // Element queries ignore `siteId` until this cached value knows there are several sites
        Craft::$app->getIsMultiSite(true, true);

        return Craft::$app->getSites()->getSiteById($site->id);
    }
}

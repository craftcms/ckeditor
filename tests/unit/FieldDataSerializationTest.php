<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\data\BaseChunk;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\data\FieldData;
use craft\ckeditor\data\Markup;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\fieldlayoutelements\CustomField;
use craft\models\EntryType;
use craft\models\FieldLayout;
use craft\models\FieldLayoutTab;
use craft\models\Section;
use craft\models\Section_SiteSettings;

/**
 * Covers serializing a CKEditor field value (e.g. when it’s stored in the cache)
 * whose owner element can’t be serialized.
 */
class FieldDataSerializationTest extends Unit
{
    private int $ownerId;
    /** @var int[] */
    private array $nestedEntryIds = [];

    protected function _before(): void
    {
        $blockType = new EntryType(['name' => 'Block', 'handle' => 'block']);
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($blockType));

        $field = new Field([
            'name' => 'Body',
            'handle' => 'body',
            'entryTypes' => [$blockType],
            'toolbar' => ['createEntry'],
        ]);
        self::assertTrue(Craft::$app->getFields()->saveField($field));

        $fieldLayout = new FieldLayout(['type' => Entry::class]);
        $fieldLayout->setTabs([
            new FieldLayoutTab([
                'name' => 'Content',
                'layout' => $fieldLayout,
                'elements' => [new CustomField($field)],
            ]),
        ]);
        $pageType = new EntryType(['name' => 'Page', 'handle' => 'page']);
        $pageType->setFieldLayout($fieldLayout);
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($pageType));

        $section = new Section([
            'name' => 'Pages',
            'handle' => 'pages',
            'type' => Section::TYPE_CHANNEL,
            'siteSettings' => [
                new Section_SiteSettings([
                    'siteId' => Craft::$app->getSites()->getPrimarySite()->id,
                    'hasUrls' => false,
                ]),
            ],
        ]);
        $section->setEntryTypes([$pageType]);
        self::assertTrue(Craft::$app->getEntries()->saveSection($section));

        $owner = new Entry(['sectionId' => $section->id, 'typeId' => $pageType->id, 'title' => 'Owner']);
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        foreach (['One', 'Two'] as $title) {
            $entry = new Entry([
                'fieldId' => $field->id,
                'ownerId' => $owner->id,
                'typeId' => $blockType->id,
                'title' => $title,
            ]);
            self::assertTrue(Craft::$app->getElements()->saveElement($entry));
            $this->nestedEntryIds[] = $entry->id;
        }

        $owner->setFieldValue('body', sprintf(
            '<p>Before</p><craft-entry data-entry-id="%s"></craft-entry><craft-entry data-entry-id="%s"></craft-entry><p>After</p>',
            ...$this->nestedEntryIds,
        ));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));
        $this->ownerId = $owner->id;
    }

    public function testSerializingValue(): void
    {
        $this->assertCopyLoadsContent(unserialize(serialize($this->value())));
    }

    public function testSerializingValueAfterLoadingNestedEntries(): void
    {
        $value = $this->value();
        // Loads the nested entries with the owner set on them
        $value->getChunks();

        $this->assertCopyLoadsContent(unserialize(serialize($value)));
    }

    /**
     * Returns the field value of an owner that can’t be serialized, like one with a closure event handler attached.
     */
    private function value(): FieldData
    {
        $owner = Entry::find()->id($this->ownerId)->one();
        $owner->on('foo', fn() => null);
        return $owner->getFieldValue('body');
    }

    private function assertCopyLoadsContent(FieldData $copy): void
    {
        self::assertSame(Craft::$app->getSites()->getPrimarySite()->id, $copy->getSiteId());
        self::assertSame(
            ['<p>Before</p>', $this->nestedEntryIds[0], $this->nestedEntryIds[1], '<p>After</p>'],
            $copy->getChunks()->map(fn(BaseChunk $chunk) => match (true) {
                $chunk instanceof Markup => $chunk->rawHtml,
                $chunk instanceof EntryChunk => $chunk->getEntry()?->id,
            })->values()->all(),
        );
    }
}

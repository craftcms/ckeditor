<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use Craft;
use craft\base\Element;
use craft\ckeditor\data\BaseChunk;
use craft\ckeditor\data\Entry as EntryChunk;
use craft\ckeditor\data\FieldData;
use craft\ckeditor\Field;
use craft\elements\Entry;
use craft\events\ModelEvent;
use craft\fieldlayoutelements\CustomField;
use craft\models\EntryType;
use craft\models\FieldLayout;
use craft\models\FieldLayoutTab;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use craft\models\Site;
use RuntimeException;
use yii\base\Event;

/**
 * Covers saving an entry whose layout uses one CKEditor field twice (`body` and `relatedIntro`),
 * across two sites with the same language, so both sites share the field's nested entries.
 */
class FieldPropagationTest extends Unit
{
    private Field $field;
    private EntryType $blockType;
    private Section $section;
    private int $siteAId;
    private int $siteBId;

    protected function _before(): void
    {
        $sitesService = Craft::$app->getSites();
        $primarySite = $sitesService->getPrimarySite();
        $this->siteAId = $primarySite->id;

        $siteB = new Site([
            'groupId' => $primarySite->groupId,
            'name' => 'Site B',
            'handle' => 'siteB',
            'language' => $primarySite->language,
            'hasUrls' => false,
        ]);
        self::assertTrue($sitesService->saveSite($siteB));
        $this->siteBId = $siteB->id;
        // Element queries ignore `siteId` until this cached value knows there are several sites
        Craft::$app->getIsMultiSite(true, true);

        $entriesService = Craft::$app->getEntries();
        $this->blockType = new EntryType(['name' => 'Block', 'handle' => 'block']);
        self::assertTrue($entriesService->saveEntryType($this->blockType));

        $this->field = new Field([
            'name' => 'Body',
            'handle' => 'body',
            'translationMethod' => Field::TRANSLATION_METHOD_LANGUAGE,
            'entryTypes' => [$this->blockType],
            'toolbar' => ['createEntry'],
        ]);
        self::assertTrue(Craft::$app->getFields()->saveField($this->field));

        $fieldLayout = new FieldLayout(['type' => Entry::class]);
        $fieldLayout->setTabs([
            new FieldLayoutTab([
                'name' => 'Content',
                'layout' => $fieldLayout,
                'elements' => [
                    new CustomField($this->field),
                    new CustomField($this->field, ['handle' => 'relatedIntro']),
                ],
            ]),
        ]);
        $pageType = new EntryType(['name' => 'Page', 'handle' => 'page']);
        $pageType->setFieldLayout($fieldLayout);
        self::assertTrue($entriesService->saveEntryType($pageType));

        $this->section = new Section([
            'name' => 'Pages',
            'handle' => 'pages',
            'type' => Section::TYPE_CHANNEL,
            'siteSettings' => array_map(fn(int $siteId) => new Section_SiteSettings([
                'siteId' => $siteId,
                'hasUrls' => false,
            ]), [$this->siteAId, $this->siteBId]),
        ]);
        $this->section->setEntryTypes([$pageType]);
        self::assertTrue($entriesService->saveSection($this->section));

        // Fail instead of hanging if nested entries keep getting duplicated
        $newNestedEntries = 0;
        Event::on(Entry::class, Element::EVENT_BEFORE_SAVE, function(ModelEvent $event) use (&$newNestedEntries) {
            /** @var Entry $entry */
            $entry = $event->sender;
            if (!$entry->id && $entry->fieldId === $this->field->id && ++$newNestedEntries > 20) {
                throw new RuntimeException('Nested entries are being duplicated recursively.');
            }
        });
    }

    protected function _after(): void
    {
        Event::offAll();
    }

    public function testSavingEmptyInstanceKeepsNestedEntriesOfOtherInstance(): void
    {
        $owner = $this->createOwner();
        $entryIds = [$this->createNestedEntry($owner), $this->createNestedEntry($owner)];

        $owner->setFieldValue('body', $this->embeds($entryIds));
        $owner->setFieldValue('relatedIntro', '');
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        $this->assertNestedEntries($owner->id, [
            'body' => $entryIds,
            'relatedIntro' => [],
        ]);
    }

    public function testSavingSeveralInstancesKeepsTheirNestedEntries(): void
    {
        $owner = $this->createOwner();
        $bodyEntryIds = [$this->createNestedEntry($owner), $this->createNestedEntry($owner)];
        $introEntryIds = [$this->createNestedEntry($owner)];

        $owner->setFieldValue('body', $this->embeds($bodyEntryIds));
        $owner->setFieldValue('relatedIntro', $this->embeds($introEntryIds));
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));

        $this->assertNestedEntries($owner->id, [
            'body' => $bodyEntryIds,
            'relatedIntro' => $introEntryIds,
        ]);
    }

    private function createOwner(): Entry
    {
        $owner = new Entry([
            'sectionId' => $this->section->id,
            'typeId' => $this->section->getEntryTypes()[0]->id,
            'siteId' => $this->siteAId,
            'title' => 'Owner',
        ]);
        self::assertTrue(Craft::$app->getElements()->saveElement($owner));
        return $owner;
    }

    private function createNestedEntry(Entry $owner): int
    {
        $entry = new Entry([
            'fieldId' => $this->field->id,
            'ownerId' => $owner->id,
            'typeId' => $this->blockType->id,
            'siteId' => $owner->siteId,
        ]);
        self::assertTrue(Craft::$app->getElements()->saveElement($entry));
        return $entry->id;
    }

    private function embeds(array $entryIds): string
    {
        return implode('', array_map(
            fn(int $id) => sprintf('<craft-entry data-entry-id="%s">&nbsp;</craft-entry>', $id),
            $entryIds,
        ));
    }

    /**
     * Asserts that in both sites, each field instance references the expected nested entries,
     * and that the owner owns exactly those entries, none of them trashed.
     *
     * @param array<string,int[]> $expectedIds Nested entry IDs indexed by field instance handle
     */
    private function assertNestedEntries(int $ownerId, array $expectedIds): void
    {
        foreach ([$this->siteAId, $this->siteBId] as $siteId) {
            $owner = Entry::find()->id($ownerId)->siteId($siteId)->status(null)->one();

            foreach ($expectedIds as $handle => $ids) {
                /** @var FieldData|null $value */
                $value = $owner->getFieldValue($handle);
                $referencedIds = $value?->getChunks(false)
                    ->filter(fn(BaseChunk $chunk) => $chunk instanceof EntryChunk)
                    ->map(fn(EntryChunk $chunk) => $chunk->entryId)
                    ->values()
                    ->all() ?? [];
                self::assertSame($ids, $referencedIds, "Nested entries referenced by $handle in site $siteId");
            }

            $ownedIds = Entry::find()
                ->fieldId($this->field->id)
                ->ownerId($ownerId)
                ->siteId($siteId)
                ->status(null)
                ->orderBy(['elements.id' => SORT_ASC])
                ->ids();
            self::assertSame(array_merge(...array_values($expectedIds)), $ownedIds, "Nested entries owned in site $siteId");
        }

        self::assertSame(0, (int)Entry::find()->fieldId($this->field->id)->trashed()->status(null)->siteId('*')->count());
    }
}

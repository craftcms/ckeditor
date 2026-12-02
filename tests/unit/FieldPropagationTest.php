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
    private ?Field $otherField = null;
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

        $this->blockType = new EntryType(['name' => 'Block', 'handle' => 'block']);
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($this->blockType));

        // Fail instead of hanging if nested entries keep getting duplicated
        $newNestedEntries = 0;
        Event::on(Entry::class, Element::EVENT_BEFORE_SAVE, function(ModelEvent $event) use (&$newNestedEntries) {
            /** @var Entry $entry */
            $entry = $event->sender;
            if (!$entry->id && isset($this->field) && in_array($entry->fieldId, $this->fieldIds()) && ++$newNestedEntries > 20) {
                throw new RuntimeException('Nested entries are being duplicated recursively.');
            }
        });
    }

    /**
     * Creates the CKEditor field and a section whose entry type uses it twice, as `body` and `relatedIntro`,
     * optionally with a second CKEditor field, `sidebar`.
     */
    private function setUpField(string $translationMethod, bool $required = false, bool $withOtherField = false): void
    {
        $this->field = new Field([
            'name' => 'Body',
            'handle' => 'body',
            'translationMethod' => $translationMethod,
            'entryTypes' => [$this->blockType],
            'toolbar' => ['createEntry'],
        ]);
        self::assertTrue(Craft::$app->getFields()->saveField($this->field));

        if ($withOtherField) {
            $this->otherField = new Field([
                'name' => 'Sidebar',
                'handle' => 'sidebar',
                'translationMethod' => $translationMethod,
                'entryTypes' => [$this->blockType],
                'toolbar' => ['createEntry'],
            ]);
            self::assertTrue(Craft::$app->getFields()->saveField($this->otherField));
        }

        $fieldLayout = new FieldLayout(['type' => Entry::class]);
        $fieldLayout->setTabs([
            new FieldLayoutTab([
                'name' => 'Content',
                'layout' => $fieldLayout,
                'elements' => [
                    new CustomField($this->field, ['required' => $required]),
                    new CustomField($this->field, ['handle' => 'relatedIntro', 'required' => $required]),
                    ...($this->otherField ? [new CustomField($this->otherField, ['required' => $required])] : []),
                ],
            ]),
        ]);
        $pageType = new EntryType(['name' => 'Page', 'handle' => 'page']);
        $pageType->setFieldLayout($fieldLayout);
        self::assertTrue(Craft::$app->getEntries()->saveEntryType($pageType));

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
        self::assertTrue(Craft::$app->getEntries()->saveSection($this->section));
    }

    protected function _after(): void
    {
        Event::offAll();
    }

    public function testSavingEmptyInstanceKeepsNestedEntriesOfOtherInstance(): void
    {
        $this->setUpField(Field::TRANSLATION_METHOD_LANGUAGE);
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
        $this->setUpField(Field::TRANSLATION_METHOD_LANGUAGE);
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

    public function testApplyingUnpublishedDraftDuplicatesNestedEntriesOnce(): void
    {
        $this->setUpField(Field::TRANSLATION_METHOD_SITE, true);
        $draft = $this->createUnpublishedDraft();
        $bodyEntryIds = [$this->createNestedEntry($draft), $this->createNestedEntry($draft)];
        $introEntryIds = [$this->createNestedEntry($draft)];
        $draft->setFieldValue('body', $this->embeds($bodyEntryIds));
        $draft->setFieldValue('relatedIntro', $this->embeds($introEntryIds));
        self::assertTrue(Craft::$app->getElements()->saveElement($draft, false));

        $ownerId = $this->applyDraft($draft);

        self::assertSame($bodyEntryIds, $this->referencedIds($ownerId, $this->siteAId, 'body'));
        self::assertSame($introEntryIds, $this->referencedIds($ownerId, $this->siteAId, 'relatedIntro'));
        self::assertSame(array_merge($bodyEntryIds, $introEntryIds), $this->ownedIds($ownerId, $this->siteAId));

        // Site B gets its own copies, one for each nested entry, with each instance pointing at its copies
        $siteBBodyIds = $this->referencedIds($ownerId, $this->siteBId, 'body');
        $siteBIntroIds = $this->referencedIds($ownerId, $this->siteBId, 'relatedIntro');
        self::assertCount(2, $siteBBodyIds);
        self::assertCount(1, $siteBIntroIds);
        self::assertEmpty(array_intersect(array_merge($siteBBodyIds, $siteBIntroIds), array_merge($bodyEntryIds, $introEntryIds)));
        self::assertSame(array_merge($siteBBodyIds, $siteBIntroIds), $this->ownedIds($ownerId, $this->siteBId));

        self::assertSame(0, $this->trashedCount());
    }

    public function testApplyingUnpublishedDraftDuplicatesEachFieldOnce(): void
    {
        $this->setUpField(Field::TRANSLATION_METHOD_SITE, true, true);
        $draft = $this->createUnpublishedDraft();
        $bodyEntryIds = [$this->createNestedEntry($draft), $this->createNestedEntry($draft)];
        $sidebarEntryIds = [$this->createNestedEntry($draft, $this->otherField)];
        $draft->setFieldValue('body', $this->embeds($bodyEntryIds));
        $draft->setFieldValue('relatedIntro', '<p>Intro</p>');
        $draft->setFieldValue('sidebar', $this->embeds($sidebarEntryIds));
        self::assertTrue(Craft::$app->getElements()->saveElement($draft, false));

        $ownerId = $this->applyDraft($draft);

        $siteBBodyIds = $this->referencedIds($ownerId, $this->siteBId, 'body');
        $siteBSidebarIds = $this->referencedIds($ownerId, $this->siteBId, 'sidebar');
        self::assertCount(2, $siteBBodyIds);
        self::assertCount(1, $siteBSidebarIds);
        self::assertEmpty(array_intersect($siteBBodyIds, $bodyEntryIds));
        self::assertEmpty(array_intersect($siteBSidebarIds, $sidebarEntryIds));
        self::assertSame($siteBBodyIds, $this->ownedIds($ownerId, $this->siteBId));
        self::assertSame($siteBSidebarIds, $this->ownedIds($ownerId, $this->siteBId, $this->otherField));

        self::assertSame(0, $this->trashedCount());
    }

    public function testCopyingEmptyValueFromAnotherSite(): void
    {
        $this->setUpField(Field::TRANSLATION_METHOD_SITE);
        $owner = $this->createOwner();
        $siteBOwner = Entry::find()->id($owner->id)->siteId($this->siteBId)->status(null)->one();
        $siteBOwner->setFieldValue('body', '<p>Site B</p>');
        self::assertTrue(Craft::$app->getElements()->saveElement($siteBOwner));

        $siteAOwner = Entry::find()->id($owner->id)->siteId($this->siteAId)->status(null)->one();
        $siteBOwner = Entry::find()->id($owner->id)->siteId($this->siteBId)->status(null)->one();
        self::assertNull($siteAOwner->getFieldValue('body'));
        self::assertSame('<p>Site B</p>', $siteBOwner->getFieldValue('body')?->getRawContent());

        $this->field->copyCrossSiteValue($siteAOwner, $siteBOwner);
        self::assertTrue(Craft::$app->getElements()->saveElement($siteBOwner));

        $siteBOwner = Entry::find()->id($owner->id)->siteId($this->siteBId)->status(null)->one();
        self::assertNull($siteBOwner->getFieldValue('body'));
    }

    private function createUnpublishedDraft(): Entry
    {
        $draft = new Entry([
            'sectionId' => $this->section->id,
            'typeId' => $this->section->getEntryTypes()[0]->id,
            'siteId' => $this->siteAId,
            'title' => 'Owner',
        ]);
        self::assertTrue(Craft::$app->getDrafts()->saveElementAsDraft($draft, null, null, null, false));
        return $draft;
    }

    /**
     * Applies an unpublished draft the way ElementsController::actionApplyDraft() does, and returns the owner's ID.
     */
    private function applyDraft(Entry $draft): int
    {
        $draft = Entry::find()->id($draft->id)->drafts()->siteId($this->siteAId)->status(null)->one();
        $draft->setScenario(Element::SCENARIO_LIVE);
        $draft->propagateRequired = true;
        $draft->applyingDraft = true;
        self::assertTrue(Craft::$app->getElements()->saveElement($draft, crossSiteValidate: true, saveContent: false));
        $draft->applyingDraft = false;
        $draft->propagateRequired = false;
        return Craft::$app->getDrafts()->applyDraft($draft)->id;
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

    private function createNestedEntry(Entry $owner, ?Field $field = null): int
    {
        $entry = new Entry([
            'fieldId' => ($field ?? $this->field)->id,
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
            foreach ($expectedIds as $handle => $ids) {
                self::assertSame($ids, $this->referencedIds($ownerId, $siteId, $handle), "Nested entries referenced by $handle in site $siteId");
            }
            self::assertSame(array_merge(...array_values($expectedIds)), $this->ownedIds($ownerId, $siteId), "Nested entries owned in site $siteId");
        }

        self::assertSame(0, $this->trashedCount());
    }

    /**
     * @return int[]
     */
    private function referencedIds(int $ownerId, int $siteId, string $handle): array
    {
        $owner = Entry::find()->id($ownerId)->siteId($siteId)->status(null)->one();
        /** @var FieldData|null $value */
        $value = $owner->getFieldValue($handle);
        return $value?->getChunks(false)
            ->filter(fn(BaseChunk $chunk) => $chunk instanceof EntryChunk)
            ->map(fn(EntryChunk $chunk) => $chunk->entryId)
            ->values()
            ->all() ?? [];
    }

    /**
     * @return int[]
     */
    private function ownedIds(int $ownerId, int $siteId, ?Field $field = null): array
    {
        return Entry::find()
            ->fieldId(($field ?? $this->field)->id)
            ->ownerId($ownerId)
            ->siteId($siteId)
            ->status(null)
            ->orderBy(['elements.id' => SORT_ASC])
            ->ids();
    }

    /**
     * @return int[]
     */
    private function fieldIds(): array
    {
        return array_values(array_filter([$this->field->id, $this->otherField?->id]));
    }

    private function trashedCount(): int
    {
        return (int)Entry::find()->fieldId($this->fieldIds())->trashed()->status(null)->siteId('*')->count();
    }
}

<?php

namespace craftcms\ckeditortests\unit;

use CkeditorTestHelpers;
use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use Craft;
use craft\base\Element;
use craft\ckeditor\deletionblockers\ReferenceDeletionBlocker;
use craft\ckeditor\Field;
use craft\ckeditor\jobs\ReplaceReferences;
use craft\ckeditor\Plugin;
use craft\db\Query;
use craft\db\Table;
use craft\elements\ElementCollection;
use craft\elements\Entry;
use craft\elements\User;
use craft\fieldlayoutelements\CustomField;
use craft\helpers\Json;
use craft\models\EntryType;
use craft\models\FieldLayout;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use craft\models\Site;
use craft\queue\QueueInterface;
use craft\services\Elements;
use DateTime;
use PHPUnit\Framework\MockObject\MockObject;
use ReflectionMethod;

class ReplaceReferencesTest extends Unit
{
    use CkeditorTestHelpers;

    private mixed $previousApp = null;

    protected function _before(): void
    {
        $this->previousApp = Craft::$app;
    }

    protected function _after(): void
    {
        Craft::$app = $this->previousApp;
        Craft::$app?->getUser()->setIdentity(null);
    }

    #[DataProvider('refTagProvider')]
    public function testReplacesReferenceTagsWithoutCorruptingFallback(string $input, string $expected, bool $shouldSave): void
    {
        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->with('field-uid-1')
            ->willReturn($this->layoutElement('body'));

        $item = $this->item($fieldLayout, ['body' => $input]);
        $savedValue = null;
        $item->expects($shouldSave ? self::once() : self::never())
            ->method('setFieldValue')
            ->with('body', self::callback(function(string $value) use (&$savedValue) {
                $savedValue = $value;
                return true;
            }));
        $this->mockApp($item, $shouldSave);

        $this->runJob($item, ['field-uid-1']);

        if ($shouldSave) {
            self::assertSame($expected, $savedValue);
        }
    }

    public static function refTagProvider(): array
    {
        return [
            'without fallback' => [
                '<a href="{entry:5:url}">Link</a>',
                '<a href="{entry:9:url}">Link</a>',
                true,
            ],
            'with explicit fallback' => [
                '<a href="{entry:5:url||/fallback}">Link</a>',
                '<a href="{entry:9:url||/fallback}">Link</a>',
                true,
            ],
            'with site and attribute, without fallback' => [
                '<a href="{entry:5@2:url}">Link</a>',
                '<a href="{entry:9@2:url}">Link</a>',
                true,
            ],
            'unrelated target id is left unchanged' => [
                '<a href="{entry:7:url}">Link</a>',
                '<a href="{entry:7:url}">Link</a>',
                false,
            ],
        ];
    }

    public function testSkipsReferencesWithMissingFieldLayoutElement(): void
    {
        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->with('missing-field-uid')
            ->willReturn(null);

        $item = $this->item($fieldLayout);
        $item->expects(self::never())->method('getBehavior');
        $item->expects(self::never())->method('setFieldValue');
        $this->mockApp($item, false);

        $this->runJob($item, ['missing-field-uid']);
    }

    public function testSkipsReferencesWhenElementHasNoFieldLayout(): void
    {
        $item = $this->item(null);
        $item->expects(self::never())->method('getBehavior');
        $item->expects(self::never())->method('setFieldValue');
        $this->mockApp($item, false);

        $this->runJob($item, ['some-field-uid']);
    }

    public function testReplacesReferencesInValidFieldWhenAnotherFieldIsMissingFromLayout(): void
    {
        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->willReturnMap([
                ['missing-field-uid', null],
                ['valid-field-uid', $this->layoutElement('body')],
            ]);

        $item = $this->item($fieldLayout, ['body' => '<a href="{entry:5:url}">Link</a>']);
        $item->expects(self::once())
            ->method('setFieldValue')
            ->with('body', '<a href="{entry:9:url}">Link</a>');
        $this->mockApp($item, true);

        $this->runJob($item, ['missing-field-uid', 'valid-field-uid']);
    }

    public function testReplacesReferencesInDisabledPendingExpiredAndLiveElements(): void
    {
        ['section' => $section, 'entryType' => $entryType] = $this->createUrlCkeditorSetup();
        $siteId = Craft::$app->getSites()->getPrimarySite()->id;

        $old = $this->createEntry($section, $entryType, title: 'Old');
        $new = $this->createEntry($section, $entryType, title: 'New');
        $other = $this->createEntry($section, $entryType, title: 'Other');

        $live = $this->createEntryWithAttributes($section, $entryType, 'Live', $this->entryLink($old->id));
        $disabled = $this->createEntryWithAttributes($section, $entryType, 'Disabled', $this->entryLink($old->id), [
            'enabled' => false,
        ]);
        $pending = $this->createEntryWithAttributes($section, $entryType, 'Pending', $this->entryLink($old->id), [
            'postDate' => new DateTime('+1 day'),
        ]);
        $expired = $this->createEntryWithAttributes($section, $entryType, 'Expired', $this->entryLink($old->id), [
            'expiryDate' => new DateTime('-1 day'),
        ]);
        $unrelated = $this->createEntryWithAttributes($section, $entryType, 'Unrelated', $this->entryLink($other->id));

        $blockerBefore = new ReferenceDeletionBlocker(ElementCollection::make([$old]), false);
        self::assertTrue($blockerBefore->isActive());

        $refs = $this->collectRefs($old->id, $siteId);
        $sourceIds = array_column($refs, 'sourceId');
        foreach ([$live, $disabled, $pending, $expired] as $source) {
            self::assertContains($source->id, $sourceIds);
        }

        $this->executeReplaceJob($refs, $old->id, $new->id, $siteId);

        foreach ([$live, $disabled, $pending, $expired] as $source) {
            $reloaded = Entry::find()->id($source->id)->status(null)->one();
            self::assertNotNull($reloaded);
            self::assertSame($this->storedEntryLink($new), $reloaded->getFieldValue('body')->getRawContent(), $source->title);
        }

        self::assertFalse(Entry::find()->id($disabled->id)->status(null)->one()->enabled);
        self::assertSame(
            $this->storedEntryLink($other),
            Entry::find()->id($unrelated->id)->status(null)->one()->getFieldValue('body')->getRawContent(),
        );

        $blockerAfter = new ReferenceDeletionBlocker(ElementCollection::make([$old]), false);
        self::assertFalse($blockerAfter->isActive());
    }

    public function testReplacesReferencesInDraftsAndProvisionalDraftsWhileLeavingRevisionsUnchanged(): void
    {
        $admin = User::find()->admin()->one();
        Craft::$app->getUser()->setIdentity($admin);

        ['section' => $section, 'entryType' => $entryType] = $this->createUrlCkeditorSetup();
        $siteId = Craft::$app->getSites()->getPrimarySite()->id;

        $old = $this->createEntry($section, $entryType, title: 'Old');
        $new = $this->createEntry($section, $entryType, title: 'New');
        $other = $this->createEntry($section, $entryType, title: 'Other');

        // Saved draft of a canonical entry
        $canonicalForDraft = $this->createEntryWithAttributes($section, $entryType, 'Canonical For Draft', $this->entryLink($other->id));
        $draft = Craft::$app->getDrafts()->createDraft($canonicalForDraft, $admin->id);
        $draft->setFieldValue('body', $this->entryLink($old->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($draft), Json::encode($draft->getErrors()));

        // Provisional draft of a canonical entry
        $canonicalForProvisional = $this->createEntryWithAttributes($section, $entryType, 'Canonical For Provisional', $this->entryLink($other->id));
        $provisionalDraft = Craft::$app->getDrafts()->createDraft($canonicalForProvisional, $admin->id, provisional: true);
        $provisionalDraft->setFieldValue('body', $this->entryLink($old->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($provisionalDraft), Json::encode($provisionalDraft->getErrors()));

        // Unpublished draft
        $unpublishedDraft = new Entry([
            'sectionId' => $section->id,
            'typeId' => $entryType->id,
            'title' => 'Unpublished Draft',
        ]);
        $unpublishedDraft->setFieldValue('body', $this->entryLink($old->id));
        self::assertTrue(
            Craft::$app->getDrafts()->saveElementAsDraft($unpublishedDraft, $admin->id, 'Unpublished Draft'),
            Json::encode($unpublishedDraft->getErrors()),
        );

        // Live entry with an auto-created revision
        $revisedEntry = $this->createEntryWithAttributes($section, $entryType, 'Revised Entry', $this->entryLink($old->id));
        $revision = Entry::find()->revisionOf($revisedEntry->id)->status(null)->one();
        self::assertNotNull($revision);

        $refs = $this->collectRefs($old->id, $siteId);
        self::assertEqualsCanonicalizing(
            [$draft->id, $provisionalDraft->id, $unpublishedDraft->id, $revisedEntry->id, $revision->id],
            array_column($refs, 'sourceId'),
        );

        $this->executeReplaceJob($refs, $old->id, $new->id, $siteId);

        $reloadedDraft = Entry::find()->draftId($draft->draftId)->status(null)->one();
        self::assertSame($this->storedEntryLink($new), $reloadedDraft->getFieldValue('body')->getRawContent());
        self::assertTrue($reloadedDraft->getIsDraft());
        self::assertSame(
            $this->storedEntryLink($other),
            Entry::find()->id($canonicalForDraft->id)->status(null)->one()->getFieldValue('body')->getRawContent(),
        );

        $reloadedProvisional = Entry::find()->draftId($provisionalDraft->draftId)->provisionalDrafts()->status(null)->one();
        self::assertSame($this->storedEntryLink($new), $reloadedProvisional->getFieldValue('body')->getRawContent());
        self::assertTrue($reloadedProvisional->isProvisionalDraft);
        self::assertSame(
            $this->storedEntryLink($other),
            Entry::find()->id($canonicalForProvisional->id)->status(null)->one()->getFieldValue('body')->getRawContent(),
        );

        $reloadedUnpublished = Entry::find()->draftId($unpublishedDraft->draftId)->status(null)->one();
        self::assertSame($this->storedEntryLink($new), $reloadedUnpublished->getFieldValue('body')->getRawContent());

        $reloadedLive = Entry::find()->id($revisedEntry->id)->status(null)->one();
        self::assertSame($this->storedEntryLink($new), $reloadedLive->getFieldValue('body')->getRawContent());

        // Revisions remain as they were saved
        $reloadedRevision = Entry::find()->id($revision->id)->revisions()->status(null)->one();
        self::assertSame($this->storedEntryLink($old), $reloadedRevision->getFieldValue('body')->getRawContent());
    }

    public function testReplacesReferencesInSiteDisabledEntry(): void
    {
        $secondSite = $this->createSecondSite();
        $primarySite = Craft::$app->getSites()->getPrimarySite();
        ['section' => $section, 'entryType' => $entryType] = $this->createUrlCkeditorSetup([
            'translationMethod' => Field::TRANSLATION_METHOD_SITE,
        ]);

        $old = $this->createEntry($section, $entryType, title: 'Old');
        $new = $this->createEntry($section, $entryType, title: 'New');
        $other = $this->createEntry($section, $entryType, title: 'Other');

        $entry = $this->createEntryWithAttributes($section, $entryType, 'Localized Entry', $this->entryLink($other->id));

        $entryInSecondSite = Entry::find()->id($entry->id)->siteId($secondSite->id)->status(null)->one();
        $entryInSecondSite->setEnabledForSite(false);
        $entryInSecondSite->setFieldValue('body', $this->entryLink($old->id));
        self::assertTrue(Craft::$app->getElements()->saveElement($entryInSecondSite), Json::encode($entryInSecondSite->getErrors()));

        $refs = $this->collectRefs($old->id, $secondSite->id);
        self::assertContains($entry->id, array_column($refs, 'sourceId'));

        $this->executeReplaceJob($refs, $old->id, $new->id, $secondSite->id);

        $newInSecondSite = Entry::find()->id($new->id)->siteId($secondSite->id)->status(null)->one();
        $reloadedSecond = Entry::find()->id($entry->id)->siteId($secondSite->id)->status(null)->one();
        self::assertSame($this->storedEntryLink($newInSecondSite), $reloadedSecond->getFieldValue('body')->getRawContent());
        self::assertFalse($reloadedSecond->getEnabledForSite());

        $reloadedPrimary = Entry::find()->id($entry->id)->siteId($primarySite->id)->status(null)->one();
        self::assertSame($this->storedEntryLink($other), $reloadedPrimary->getFieldValue('body')->getRawContent());
    }

    public function testHandlesEmptyRefsList(): void
    {
        ['section' => $section, 'entryType' => $entryType] = $this->createUrlCkeditorSetup();
        $siteId = Craft::$app->getSites()->getPrimarySite()->id;

        $old = $this->createEntry($section, $entryType, title: 'Old');
        $new = $this->createEntry($section, $entryType, title: 'New');
        $entry = $this->createEntryWithAttributes($section, $entryType, 'Keep', $this->entryLink($old->id));

        $this->executeReplaceJob([], $old->id, $new->id, $siteId);

        self::assertSame(
            $this->storedEntryLink($old),
            Entry::find()->id($entry->id)->status(null)->one()->getFieldValue('body')->getRawContent(),
        );
    }

    /**
     * Creates a section whose entries have URLs and a CKEditor field.
     *
     * @param array<string,mixed> $fieldSettings
     * @return array{section: Section, entryType: EntryType}
     */
    private function createUrlCkeditorSetup(array $fieldSettings = []): array
    {
        $field = $this->createCkeditorField($fieldSettings);
        $entryType = $this->createEntryType('page', [$field]);

        $section = new Section([
            'name' => 'Pages',
            'handle' => 'pages',
            'type' => Section::TYPE_CHANNEL,
            'siteSettings' => array_map(fn(Site $site) => new Section_SiteSettings([
                'siteId' => $site->id,
                'hasUrls' => true,
                'uriFormat' => 'pages/{slug}',
            ]), Craft::$app->getSites()->getAllSites()),
        ]);
        $section->setEntryTypes([$entryType]);
        self::assertTrue(Craft::$app->getEntries()->saveSection($section));

        return [
            'section' => Craft::$app->getEntries()->getSectionById($section->id),
            'entryType' => $entryType,
        ];
    }

    private function entryLink(int $entryId): string
    {
        return sprintf('<p><a href="{entry:%d:url}">Link</a></p>', $entryId);
    }

    private function storedEntryLink(Entry $entry): string
    {
        return sprintf('<p><a href="{entry:%d:url||%s}">Link</a></p>', $entry->id, $entry->getUrl());
    }

    /**
     * @param array<string,mixed> $attributes
     */
    private function createEntryWithAttributes(
        Section $section,
        EntryType $entryType,
        string $title,
        string $body,
        array $attributes = [],
    ): Entry {
        $entry = new Entry([
            'sectionId' => $section->id,
            'typeId' => $entryType->id,
            'title' => $title,
            ...$attributes,
        ]);
        $entry->setFieldValue('body', $body);
        self::assertTrue(Craft::$app->getElements()->saveElement($entry), Json::encode($entry->getErrors()));

        return Entry::find()->id($entry->id)->status(null)->one();
    }

    /**
     * Collects references the same way ReplaceReferencesController::actionReplace() does.
     *
     * @return array<int,array{fieldInstanceUid:string,sourceId:int}>
     */
    private function collectRefs(int $targetId, int $siteId): array
    {
        return array_map(
            fn(array $row) => [
                'fieldInstanceUid' => $row['fieldInstanceUid'],
                'sourceId' => (int)$row['sourceId'],
            ],
            (new Query())
                ->select(['r.fieldInstanceUid', 'r.sourceId'])
                ->from(['r' => Plugin::TABLE_REFERENCES])
                ->innerJoin(['e' => Table::ELEMENTS], '[[e.id]] = [[r.sourceId]]')
                ->where([
                    'r.targetId' => $targetId,
                    'r.sourceSiteId' => $siteId,
                    'e.type' => Entry::class,
                ])
                ->all(),
        );
    }

    /**
     * @param array<int,array{fieldInstanceUid:string,sourceId:int}> $refs
     */
    private function executeReplaceJob(array $refs, int $oldTargetId, int $newTargetId, int $siteId): void
    {
        $queue = Craft::$app->getQueue();
        self::assertInstanceOf(QueueInterface::class, $queue);
        $queue->push(new ReplaceReferences([
            'sourceElementType' => Entry::class,
            'sourceSiteId' => $siteId,
            'targetElementType' => Entry::class,
            'refs' => $refs,
            'oldTargetIds' => [$oldTargetId],
            'newTargetId' => $newTargetId,
        ]));
        $queue->run();
    }

    private function layoutElement(string $handle): CustomField
    {
        $field = $this->createMock(Field::class);
        $field->handle = $handle;

        $layoutElement = $this->createMock(CustomField::class);
        $layoutElement->method('getField')->willReturn($field);

        return $layoutElement;
    }

    /**
     * @param array<string,string> $fieldValues
     */
    private function item(?FieldLayout $fieldLayout, array $fieldValues = []): Element&MockObject
    {
        $item = $this->createMock(Element::class);
        $item->id = 100;
        $item->method('getFieldLayout')->willReturn($fieldLayout);
        $item->method('getBehavior')->with('customFields')->willReturn((object)$fieldValues);

        return $item;
    }

    /**
     * Replaces Craft::$app with a stub whose Elements service expects the item to be saved or not.
     */
    private function mockApp(Element $item, bool $shouldSave): void
    {
        $elementsService = $this->createMock(Elements::class);
        $elementsService->expects($shouldSave ? self::once() : self::never())
            ->method('saveElement')
            ->with($item, false, false)
            ->willReturn(true);

        Craft::$app = new class($elementsService) {
            public function __construct(private readonly Elements $elements)
            {
            }

            public function getElements(): Elements
            {
                return $this->elements;
            }

            public function getQueue(): object
            {
                return (object)['ttr' => 300];
            }
        };
    }

    /**
     * @param string[] $fieldInstanceUids
     */
    private function runJob(Element $item, array $fieldInstanceUids): void
    {
        $job = new ReplaceReferences([
            'refs' => array_map(fn(string $uid) => [
                'sourceId' => $item->id,
                'fieldInstanceUid' => $uid,
            ], $fieldInstanceUids),
            'oldTargetIds' => [5],
            'newTargetId' => 9,
        ]);

        (new ReflectionMethod(ReplaceReferences::class, 'processItem'))->invoke($job, $item);
    }
}

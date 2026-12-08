<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Attribute\DataProvider;
use Craft;
use craft\base\Element;
use craft\ckeditor\Field;
use craft\ckeditor\jobs\ReplaceReferences;
use craft\fieldlayoutelements\CustomField;
use craft\models\FieldLayout;
use craft\services\Elements;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

class ReplaceReferencesTest extends TestCase
{
    private mixed $previousApp = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->previousApp = Craft::$app;
    }

    protected function tearDown(): void
    {
        Craft::$app = $this->previousApp;
        parent::tearDown();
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

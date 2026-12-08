<?php

namespace craftcms\ckeditortests\unit;

use Craft;
use craft\base\Element;
use craft\ckeditor\Field;
use craft\ckeditor\jobs\ReplaceReferences;
use craft\fieldlayoutelements\CustomField;
use craft\models\FieldLayout;
use craft\services\Elements;
use PHPUnit\Framework\Attributes\DataProvider;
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
        $fieldHandle = 'body';
        $fieldInstanceUid = 'field-uid-1';

        $field = $this->createMock(Field::class);
        $field->handle = $fieldHandle;

        $layoutElement = $this->createMock(CustomField::class);
        $layoutElement->method('getField')->willReturn($field);

        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->with($fieldInstanceUid)
            ->willReturn($layoutElement);

        $behavior = (object)[
            $fieldHandle => $input,
        ];

        $savedValue = null;
        $item = $this->createMock(Element::class);
        $item->id = 100;
        $item->method('getFieldLayout')->willReturn($fieldLayout);
        $item->method('getBehavior')->with('customFields')->willReturn($behavior);
        $item->expects($shouldSave ? self::once() : self::never())
            ->method('setFieldValue')
            ->with($fieldHandle, self::callback(function(string $value) use (&$savedValue) {
                $savedValue = $value;
                return true;
            }));

        $elementsService = $this->createMock(Elements::class);
        $elementsService->expects($shouldSave ? self::once() : self::never())
            ->method('saveElement')
            ->with($item, false, false)
            ->willReturn(true);

        $app = new class($elementsService) {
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
        Craft::$app = $app;

        $job = new ReplaceReferences([
            'refs' => [
                [
                    'sourceId' => 100,
                    'fieldInstanceUid' => $fieldInstanceUid,
                ],
            ],
            'oldTargetIds' => [5],
            'newTargetId' => 9,
        ]);

        $method = new ReflectionMethod(ReplaceReferences::class, 'processItem');
        $method->invoke($job, $item);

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
}

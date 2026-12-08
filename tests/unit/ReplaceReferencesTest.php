<?php

namespace craftcms\ckeditortests\unit;

use craft\base\Element;
use craft\ckeditor\Field;
use craft\ckeditor\jobs\ReplaceReferences;
use craft\fieldlayoutelements\CustomField;
use craft\models\FieldLayout;
use PHPUnit\Framework\TestCase;

class ReplaceReferencesTest extends TestCase
{
    public function testSkipsReferencesWithMissingFieldLayoutElement(): void
    {
        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->with('missing-field-uid')
            ->willReturn(null);

        $item = $this->createMock(Element::class);
        $item->id = 42;
        $item->method('getFieldLayout')->willReturn($fieldLayout);
        $item->expects(self::never())->method('setFieldValue');

        $job = $this->createJob([
            [
                'sourceId' => 42,
                'fieldInstanceUid' => 'missing-field-uid',
            ],
        ]);

        $job->runProcessItem($item);
    }

    public function testSkipsReferencesWhenElementHasNoFieldLayout(): void
    {
        $item = $this->createMock(Element::class);
        $item->id = 42;
        $item->method('getFieldLayout')->willReturn(null);
        $item->expects(self::never())->method('setFieldValue');

        $job = $this->createJob([
            [
                'sourceId' => 42,
                'fieldInstanceUid' => 'some-field-uid',
            ],
        ]);

        $job->runProcessItem($item);
    }

    public function testProcessesValidFieldWhenAnotherReferenceHasMissingLayoutElement(): void
    {
        $field = $this->createMock(Field::class);
        $field->handle = 'body';

        $layoutElement = $this->createMock(CustomField::class);
        $layoutElement->method('getField')->willReturn($field);

        $fieldLayout = $this->createMock(FieldLayout::class);
        $fieldLayout->method('getElementByUid')
            ->willReturnMap([
                ['missing-field-uid', null],
                ['valid-field-uid', $layoutElement],
            ]);

        $behavior = (object)['body' => '<p>No matching refs here</p>'];

        $item = $this->createMock(Element::class);
        $item->id = 42;
        $item->method('getFieldLayout')->willReturn($fieldLayout);
        $item->expects(self::once())
            ->method('getBehavior')
            ->with('customFields')
            ->willReturn($behavior);
        $item->expects(self::never())->method('setFieldValue');

        $job = $this->createJob([
            [
                'sourceId' => 42,
                'fieldInstanceUid' => 'missing-field-uid',
            ],
            [
                'sourceId' => 42,
                'fieldInstanceUid' => 'valid-field-uid',
            ],
        ]);

        $job->runProcessItem($item);
    }

    /**
     * @param array<int, array{sourceId: int, fieldInstanceUid: string}> $refs
     */
    private function createJob(array $refs): ReplaceReferences
    {
        return new class($refs) extends ReplaceReferences {
            public function __construct(array $refs)
            {
                $this->refs = $refs;
                $this->oldTargetIds = [10];
                $this->newTargetId = 20;
            }

            public function runProcessItem(mixed $item): void
            {
                $this->processItem($item);
            }
        };
    }
}

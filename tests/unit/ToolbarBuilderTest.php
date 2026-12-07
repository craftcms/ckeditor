<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use craft\ckeditor\console\ToolbarBuilder;

class ToolbarBuilderTest extends Unit
{
    public function testAddsButtonsOnceButAllowsRepeatedSeparators(): void
    {
        $toolbar = new ToolbarBuilder(['bold']);

        $toolbar->addButton('bold');
        $toolbar->addButton('|');
        $toolbar->addButton('italic');
        $toolbar->addButton('|');

        self::assertSame(['bold', '|', 'italic', '|'], $toolbar->buttons);
    }

    public function testReportsWhetherAndWhereAButtonExists(): void
    {
        $toolbar = new ToolbarBuilder(['heading', 'bold']);

        self::assertTrue($toolbar->hasButton('bold'));
        self::assertFalse($toolbar->hasButton('italic'));
        self::assertSame(1, $toolbar->getButtonPos('bold'));
        self::assertFalse($toolbar->getButtonPos('italic'));
    }

    public function testAddsAButtonAtAPosition(): void
    {
        $toolbar = new ToolbarBuilder(['heading', 'italic']);

        $toolbar->addButtonAt('bold', 1);
        $toolbar->addButtonAt('bold', 0);

        self::assertSame(['heading', 'bold', 'italic'], $toolbar->buttons);
    }

    #[DataProvider('addButtonBeforeProvider')]
    public function testAddsAButtonBeforeAnotherOne(array $buttons, array $expected): void
    {
        $toolbar = new ToolbarBuilder($buttons);

        $toolbar->addButtonBefore('bold', 'italic');

        self::assertSame($expected, $toolbar->buttons);
    }

    public static function addButtonBeforeProvider(): array
    {
        return [
            'anchor exists' => [['heading', 'italic'], ['heading', 'bold', 'italic']],
            'anchor missing' => [['heading'], ['heading', 'bold']],
        ];
    }

    #[DataProvider('addButtonAfterProvider')]
    public function testAddsAButtonAfterAnotherOne(array $buttons, array $expected): void
    {
        $toolbar = new ToolbarBuilder($buttons);

        $toolbar->addButtonAfter('italic', 'bold');

        self::assertSame($expected, $toolbar->buttons);
    }

    public static function addButtonAfterProvider(): array
    {
        return [
            'anchor exists' => [['bold', 'link'], ['bold', 'italic', 'link']],
            'anchor missing' => [['link'], ['link', 'italic']],
        ];
    }

    public function testRemovesButtons(): void
    {
        $toolbar = new ToolbarBuilder(['heading', 'bold', 'italic', 'link']);

        $toolbar->removeButton('bold');
        $toolbar->removeButton('missing');
        $toolbar->removeButtonAt(0);

        self::assertSame(['italic', 'link'], $toolbar->buttons);
    }

    public function testReplacesAButtonAtAPosition(): void
    {
        $toolbar = new ToolbarBuilder(['bold', 'italic']);

        $toolbar->replaceButtonAt(1, 'underline');

        self::assertSame(['bold', 'underline'], $toolbar->buttons);
    }

    public function testIteratesOverTheButtons(): void
    {
        $toolbar = new ToolbarBuilder(['bold', 'italic']);

        self::assertSame(['bold', 'italic'], iterator_to_array($toolbar->getIterator()));
    }
}

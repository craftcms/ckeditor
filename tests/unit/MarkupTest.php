<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use craft\ckeditor\data\Markup;
use yii\base\UnknownPropertyException;

class MarkupTest extends Unit
{
    public function testExposesItsTypeAndHtml(): void
    {
        $markup = new Markup('<p>Hello <strong>world</strong></p>', 1);

        self::assertSame('markup', $markup->getType());
        self::assertSame('markup', $markup->type);
        self::assertSame('<p>Hello <strong>world</strong></p>', $markup->getHtml());
        self::assertSame('<p>Hello <strong>world</strong></p>', $markup->html);
        self::assertSame('<p>Hello <strong>world</strong></p>', (string)$markup);
        self::assertTrue(isset($markup->type, $markup->html));
        self::assertFalse(isset($markup->foo));
    }

    public function testThrowsWhenGettingAnUnknownProperty(): void
    {
        $this->expectException(UnknownPropertyException::class);
        (new Markup('<p>Hello</p>', 1))->foo;
    }

    public function testConvertsToMarkdown(): void
    {
        $markup = new Markup('<h2>Title</h2><p>Hello <strong>world</strong></p>', 1);

        self::assertSame("## Title\n\nHello **world**", $markup->getMarkdown());
    }

    public function testConvertsToPlainText(): void
    {
        $markup = new Markup('<p>Hello <a href="https://craftcms.com">world</a></p>', 1);

        self::assertSame('Hello world', $markup->getPlainText());
    }
}

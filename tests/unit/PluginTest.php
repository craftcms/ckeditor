<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use Craft;
use craft\ckeditor\console\controllers\ConvertController;
use craft\ckeditor\Field;
use craft\ckeditor\models\Settings;
use craft\ckeditor\Plugin;
use ReflectionMethod;

class PluginTest extends Unit
{
    public function testInstallsAndEnablesThePlugin(): void
    {
        $plugins = Craft::$app->getPlugins();

        self::assertInstanceOf(Plugin::class, $plugins->getPlugin('ckeditor'));
        self::assertTrue($plugins->isPluginInstalled('ckeditor'));
        self::assertTrue($plugins->isPluginEnabled('ckeditor'));
    }

    public function testRegistersTheCkeditorFieldType(): void
    {
        self::assertContains(Field::class, Craft::$app->getFields()->getAllFieldTypes());
        self::assertContains(Field::class, Craft::$app->getFields()->getNestedEntryFieldTypes());
    }

    public function testProvidesItsSettings(): void
    {
        self::assertInstanceOf(Settings::class, Plugin::getInstance()->getSettings());
    }

    public function testProvidesASettingsPage(): void
    {
        self::assertTrue(Plugin::getInstance()->hasCpSettings);
        self::assertNotEmpty((new ReflectionMethod(Plugin::class, 'settingsHtml'))->invoke(Plugin::getInstance()));
    }

    public function testRegistersItsConsoleCommands(): void
    {
        [$controller] = Plugin::getInstance()->createController('convert');

        self::assertInstanceOf(ConvertController::class, $controller);
        self::assertArrayHasKey('matrix', $controller->actions());
        self::assertArrayHasKey('redactor', $controller->actions());
    }
}

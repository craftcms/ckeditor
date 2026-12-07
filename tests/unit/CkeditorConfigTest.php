<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use craft\ckeditor\helpers\CkeditorConfig;
use ReflectionProperty;

class CkeditorConfigTest extends Unit
{
    private const STATE_PROPERTIES = ['pluginsByPackage', 'pluginButtonMap', 'toolbarItems'];

    private array $state = [];

    // CkeditorConfig keeps its registry in static properties, so restore them after each test.
    protected function _before(): void
    {
        foreach (self::STATE_PROPERTIES as $property) {
            $this->state[$property] = (new ReflectionProperty(CkeditorConfig::class, $property))->getValue();
        }
    }

    protected function _after(): void
    {
        foreach ($this->state as $property => $value) {
            (new ReflectionProperty(CkeditorConfig::class, $property))->setValue(null, $value);
        }
    }

    public function testProvidesTheCorePackagesByDefault(): void
    {
        self::assertSame(['ckeditor5', '@craftcms/ckeditor'], CkeditorConfig::getPluginPackages());
        $this->assertContainsAll(['Bold', 'Paragraph'], CkeditorConfig::getPluginsByPackage('ckeditor5'));
        $this->assertContainsAll(['CraftLink', 'CraftEntries'], CkeditorConfig::getPluginsByPackage('@craftcms/ckeditor'));
        self::assertSame([], CkeditorConfig::getPluginsByPackage('unknown'));
        $this->assertContainsAll(['Bold', 'CraftLink'], CkeditorConfig::getAllPlugins());
    }

    public function testRegistersAThirdPartyPackage(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', [
            'plugins' => ['Tokens'],
            'toolbarItems' => ['tokens'],
        ]);

        self::assertContains('@acme/tokens', CkeditorConfig::getPluginPackages());
        self::assertSame(['Tokens'], CkeditorConfig::getPluginsByPackage('@acme/tokens'));
        self::assertContains('Tokens', CkeditorConfig::getAllPlugins());
        self::assertContains('tokens', CkeditorConfig::getToolbarItems());
        self::assertContains([
            'package' => '@acme/tokens',
            'plugins' => ['Tokens'],
            'buttons' => ['tokens'],
        ], CkeditorConfig::$pluginButtonMap);
    }

    public function testMergesPluginsWhenAPackageIsRegisteredMoreThanOnce(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens', 'TokenPicker'], 'toolbarItems' => ['tokens']]);

        $toolbarItems = array_filter(CkeditorConfig::getToolbarItems(), fn($item) => $item === 'tokens');

        self::assertSame(['Tokens', 'TokenPicker'], CkeditorConfig::getPluginsByPackage('@acme/tokens'));
        self::assertCount(1, $toolbarItems);
    }

    public function testRegistersFirstPartyPluginsUnderTheCkeditor5Package(): void
    {
        CkeditorConfig::registerFirstPartyPackage(['Highlight'], ['highlight']);

        self::assertContains('Highlight', CkeditorConfig::getPluginsByPackage('ckeditor5'));
        self::assertContains('highlight', CkeditorConfig::getToolbarItems());
    }

    public function testNormalizesToolbarItems(): void
    {
        self::assertSame([
            [['button' => 'bold']],
            [['button' => 'outdent'], ['button' => 'indent']],
            [['button' => 'heading', 'configOption' => 'heading']],
        ], CkeditorConfig::normalizeToolbarItems([
            'bold',
            ['outdent', 'indent'],
            ['button' => 'heading', 'configOption' => 'heading'],
        ]));
    }

    public function testImportsEveryPluginWhenNoToolbarIsGiven(): void
    {
        [$statements, $references, $namespaces] = CkeditorConfig::getImports();

        self::assertSame(['ckeditor5', '@craftcms/ckeditor'], $namespaces);
        self::assertStringContainsString('from "ckeditor5";', $statements);
        self::assertStringContainsString('from "@craftcms/ckeditor";', $statements);
        $this->assertContainsAll(['Bold', 'Table', 'CraftLink'], $references);
    }

    public function testOnlyReferencesThePluginsTheToolbarNeeds(): void
    {
        [$statements, $references] = CkeditorConfig::getImports(['bold', 'link']);

        $this->assertContainsAll(['Bold', 'CraftLink', 'LinkEditing', 'Paragraph'], $references);
        foreach (['Italic', 'Table', 'CraftEntries'] as $plugin) {
            self::assertNotContains($plugin, $references);
        }
        // Core packages are imported in full, so custom config JS can still use any of their plugins
        self::assertStringContainsString('Italic', $statements);
    }

    public function testLeavesOutRemovedPlugins(): void
    {
        [, $references] = CkeditorConfig::getImports(['bold'], ['Bold']);

        self::assertNotContains('Bold', $references);
    }

    public function testReferencesThirdPartyPluginsThroughANamespaceImport(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);

        [$statements, $references, $namespaces] = CkeditorConfig::getImports(['tokens']);

        self::assertStringContainsString('import * as __ckePackage0 from "@acme/tokens";', $statements);
        self::assertContains('__ckePackage0.Tokens', $references);
        self::assertContains('@acme/tokens', $namespaces);
    }

    public function testSkipsThirdPartyPackagesTheToolbarDoesNotUse(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);

        [$statements, $references, $namespaces] = CkeditorConfig::getImports(['bold']);

        self::assertStringNotContainsString('@acme/tokens', $statements);
        self::assertNotContains('__ckePackage0.Tokens', $references);
        self::assertNotContains('@acme/tokens', $namespaces);
    }

    public function testImportsThirdPartyPluginsThatTheConfigJsRefersToByName(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);

        [$statements, , $namespaces] = CkeditorConfig::getImports(['bold'], [], 'return { extraPlugins: [Tokens] };');

        self::assertStringContainsString('import {Tokens} from "@acme/tokens";', $statements);
        self::assertContains('@acme/tokens', $namespaces);
    }

    #[DataProvider('configJsWithoutPluginReferencesProvider')]
    public function testIgnoresPluginNamesInStringsAndPropertyNamesWithinConfigJs(string $configJs): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);

        [$statements] = CkeditorConfig::getImports(['bold'], [], $configJs);

        self::assertStringNotContainsString('@acme/tokens', $statements);
    }

    public static function configJsWithoutPluginReferencesProvider(): array
    {
        return [
            'string' => ["return { removePlugins: ['Tokens'] };"],
            'property' => ['return { foo: config.Tokens };'],
        ];
    }

    public function testDoesNotImportPluginNamesThatMoreThanOnePackageProvides(): void
    {
        CkeditorConfig::registerPackage('@acme/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['tokens']]);
        CkeditorConfig::registerPackage('@other/tokens', ['plugins' => ['Tokens'], 'toolbarItems' => ['otherTokens']]);

        [$statements] = CkeditorConfig::getImports(['bold'], [], 'return { extraPlugins: [Tokens] };');

        self::assertStringNotContainsString('import {Tokens}', $statements);
    }

    public function testReturnsTheAdvancedLinkOptions(): void
    {
        $options = CkeditorConfig::advanceLinkOptions();

        self::assertSame([
            'urlSuffix',
            'target',
            'title',
            'class',
            'id',
            'rel',
            'ariaLabel',
            'download',
        ], array_column($options, 'value'));

        foreach ($options as $option) {
            self::assertArrayHasKey('label', $option);
            self::assertArrayHasKey('value', $option);
            self::assertArrayHasKey('conversion', $option);
        }
    }

    private function assertContainsAll(array $needles, array $haystack): void
    {
        foreach ($needles as $needle) {
            self::assertContains($needle, $haystack);
        }
    }
}

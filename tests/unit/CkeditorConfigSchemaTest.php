<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use craft\ckeditor\helpers\CkeditorConfigSchema;
use craft\helpers\Json;
use Opis\JsonSchema\Validator;

class CkeditorConfigSchemaTest extends Unit
{
    public function testCreatesAJsonSchemaRootedAtEditorConfig(): void
    {
        $schema = CkeditorConfigSchema::create();

        self::assertSame('#/$defs/EditorConfig', $schema['$ref']);
        self::assertArrayHasKey('EditorConfig', $schema['$defs']);
        self::assertSame('AlignmentConfig', $schema['$defs']['AlignmentConfig']['title']);
        self::assertSame('object', $schema['$defs']['AlignmentConfig']['type']);
    }

    public function testReplacesEveryInterfaceWithAResolvableRef(): void
    {
        $schema = CkeditorConfigSchema::create();
        $keys = [];
        $refs = [];

        array_walk_recursive($schema, function($value, $key) use (&$keys, &$refs) {
            $keys[] = $key;

            if ($key === '$ref') {
                $refs[] = $value;
            }
        });

        self::assertNotContains('interface', $keys);
        self::assertNotEmpty($refs);

        foreach (array_unique($refs) as $ref) {
            self::assertArrayHasKey(str_replace('#/$defs/', '', $ref), $schema['$defs']);
        }
    }

    /**
     * @dataProvider validConfigProvider
     */
    public function testAcceptsValidConfig(array $config): void
    {
        self::assertTrue($this->validate($config));
    }

    public static function validConfigProvider(): array
    {
        return [
            'toolbar item names' => [['table' => ['contentToolbar' => ['tableRow', 'tableColumn', 'mergeTableCells']]]],
            'grouped toolbar items' => [['table' => ['tableToolbar' => [['label' => 'More', 'items' => ['tableRow']]]]]],
            'table properties colors' => [['table' => ['tableProperties' => ['borderColors' => [['color' => 'red']]]]]],
            'custom heading model' => [['heading' => ['options' => [['model' => 'headingFancy', 'view' => 'h2', 'title' => 'Fancy', 'class' => 'fancy']]]]],
            'numeric converter priority' => [['heading' => ['options' => [['model' => 'heading2', 'view' => 'h2', 'title' => 'H2', 'class' => 'h2', 'converterPriority' => 5]]]]],
            'mixed table palette' => [['table' => ['tableCellProperties' => ['borderColors' => ['red', ['color' => 'blue']]]]]],
            'HTML support matcher' => [['htmlSupport' => ['disallow' => [['name' => 'script', 'attributes' => true]]]]],
            'color names' => [['fontColor' => ['colors' => ['red', 'hsl(0, 0%, 0%)']]]],
            'list style types' => [['list' => ['properties' => ['styles' => ['numbered']]]]],
        ];
    }

    /**
     * @dataProvider invalidConfigProvider
     */
    public function testRejectsInvalidConfig(array $config): void
    {
        self::assertFalse($this->validate($config));
    }

    public static function invalidConfigProvider(): array
    {
        return [
            'table properties colors' => [['table' => ['tableProperties' => ['borderColors' => 'red']]]],
            'media embed previews' => [['mediaEmbed' => ['previewsInData' => 'yes']]],
            'find and replace UI type' => [['findAndReplace' => ['uiType' => 'modal']]],
            'HTML support string pattern' => [['htmlSupport' => ['allow' => ['div']]]],
            'HTML support legacy key' => [['htmlSupport' => ['disallow' => [['key' => 'script']]]]],
        ];
    }

    private function validate(array $config): bool
    {
        $schema = Json::decode(Json::encode(CkeditorConfigSchema::create()), false);
        $schema->{'$id'} = 'https://craftcms.com/ckeditor-config.json';
        $data = Json::decode(Json::encode($config), false);
        return (new Validator())->validate($data, $schema)->isValid();
    }
}

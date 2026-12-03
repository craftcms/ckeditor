<?php

namespace craftcms\ckeditortests\unit;

use Codeception\Test\Unit;
use craft\ckeditor\helpers\CkeditorConfigSchema;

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
}

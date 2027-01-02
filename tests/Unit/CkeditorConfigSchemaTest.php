<?php

declare(strict_types=1);

use CraftCms\Ckeditor\Support\CkeditorConfigSchema;
use Opis\JsonSchema\Validator;

it('creates a JSON schema rooted at EditorConfig', function () {
    $schema = CkeditorConfigSchema::create();

    expect($schema['$ref'])->toBe('#/$defs/EditorConfig')
        ->and($schema['$defs'])->toHaveKey('EditorConfig')
        ->and($schema['$defs']['AlignmentConfig']['title'])->toBe('AlignmentConfig')
        ->and($schema['$defs']['AlignmentConfig']['type'])->toBe('object');
});

it('replaces every interface with a resolvable $ref', function () {
    $schema = CkeditorConfigSchema::create();
    $refs = [];

    array_walk_recursive($schema, function ($value, $key) use (&$refs) {
        expect($key)->not->toBe('interface');

        if ($key === '$ref') {
            $refs[] = $value;
        }
    });

    expect($refs)->not->toBeEmpty();

    foreach (array_unique($refs) as $ref) {
        expect($schema['$defs'])->toHaveKey(str_replace('#/$defs/', '', $ref));
    }
});

function validateCkeditorConfig(array $config): bool
{
    $schema = json_decode(json_encode(CkeditorConfigSchema::create()));
    $schema->{'$id'} = 'https://craftcms.com/ckeditor-config.json';
    $data = json_decode(json_encode($config));

    return (new Validator)->validate($data, $schema)->isValid();
}

it('accepts valid config', function (array $config) {
    expect(validateCkeditorConfig($config))->toBeTrue();
})->with([
    'toolbar item names' => [['table' => ['contentToolbar' => ['tableRow', 'tableColumn', 'mergeTableCells']]]],
    'grouped toolbar items' => [['table' => ['tableToolbar' => [['label' => 'More', 'items' => ['tableRow']]]]]],
    'table properties colors' => [['table' => ['tableProperties' => ['borderColors' => [['color' => 'red']]]]]],
    'custom heading model' => [['heading' => ['options' => [['model' => 'headingFancy', 'view' => 'h2', 'title' => 'Fancy', 'class' => 'fancy']]]]],
    'numeric converter priority' => [['heading' => ['options' => [['model' => 'heading2', 'view' => 'h2', 'title' => 'H2', 'class' => 'h2', 'converterPriority' => 5]]]]],
    'mixed table palette' => [['table' => ['tableCellProperties' => ['borderColors' => ['red', ['color' => 'blue']]]]]],
    'HTML support matcher' => [['htmlSupport' => ['disallow' => [['name' => 'script', 'attributes' => true]]]]],
    'color names' => [['fontColor' => ['colors' => ['red', 'hsl(0, 0%, 0%)']]]],
    'list style types' => [['list' => ['properties' => ['styles' => ['numbered']]]]],
]);

it('rejects invalid config', function (array $config) {
    expect(validateCkeditorConfig($config))->toBeFalse();
})->with([
    'table properties colors' => [['table' => ['tableProperties' => ['borderColors' => 'red']]]],
    'media embed previews' => [['mediaEmbed' => ['previewsInData' => 'yes']]],
    'find and replace UI type' => [['findAndReplace' => ['uiType' => 'modal']]],
    'HTML support string pattern' => [['htmlSupport' => ['allow' => ['div']]]],
    'HTML support legacy key' => [['htmlSupport' => ['disallow' => [['key' => 'script']]]]],
]);

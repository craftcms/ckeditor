<?php

declare(strict_types=1);

use CraftCms\Ckeditor\Data\Entry as EntryChunk;
use CraftCms\Ckeditor\Data\FieldData;
use CraftCms\Ckeditor\Events\EditorConfigResolving;
use CraftCms\Ckeditor\Events\HtmlSanitizerConfigResolving;
use CraftCms\Ckeditor\Events\LinkOptionsResolving;
use CraftCms\Ckeditor\Field;
use CraftCms\Cms\Asset\Conditions\ViewableConditionRule;
use CraftCms\Cms\Asset\Data\Volume;
use CraftCms\Cms\Asset\Elements\Asset;
use CraftCms\Cms\Element\Enums\PropagationMethod;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Field\FieldContext;
use CraftCms\Cms\Field\LinkTypes;
use CraftCms\Cms\Field\LinkTypes\Sms;
use CraftCms\Cms\Support\Facades\Deprecator;
use CraftCms\Cms\Support\Facades\Elements;
use CraftCms\Cms\Support\Facades\ElementSources;
use CraftCms\Cms\Support\Facades\Fields;
use CraftCms\Cms\Support\Facades\HtmlSanitizers;
use CraftCms\Cms\Support\Facades\Volumes;
use CraftCms\Cms\Ui\UiContext;
use CraftCms\Cms\Ui\UiResolver;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Event;

it('normalizes values to field data', function () {
    $field = createCkeditorField();

    $value = $field->normalizeValue('<p>Hello</p>');

    expect($value)->toBeInstanceOf(FieldData::class)
        ->and($value->getRawContent())->toBe('<p>Hello</p>')
        ->and((string) $value)->toBe('<p>Hello</p>');
});

it('serializes empty values as null', function (mixed $value) {
    expect(createCkeditorField()->serializeValue($value, null))->toBeNull();
})->with([
    'null' => null,
    'empty string' => '',
]);

it('round-trips content through an entry', function () {
    ['section' => $section, 'entryType' => $entryType] = createCkeditorSetup();

    $entry = createEntry($section, $entryType, '<h2>Title</h2><p>Hello <strong>world</strong></p>');

    expect((string) $entry->getFieldValue('body'))->toBe('<h2>Title</h2><p>Hello <strong>world</strong></p>');
});

it('sanitizes unsafe HTML', function () {
    $field = createCkeditorField();

    $serialized = $field->serializeValue('<p onclick="alert(1)">Hello</p><script>alert(1)</script>', null);

    expect($serialized)->toBe('<p>Hello</p>');
});

it('keeps the attributes CKEditor needs', function () {
    $field = createCkeditorField(['toolbar' => ['bulletedList', 'numberedList', 'link']]);

    $html = '<ol start="3" reversed><li data-list-item-id="a1">One</li></ol><p><a href="https://craftcms.com" target="_blank" rel="noopener" class="btn">Link</a></p>';

    expect($field->serializeValue($html, null))->toContain(
        'start="3"',
        'reversed',
        'data-list-item-id="a1"',
        'target="_blank"',
        'rel="noopener"',
        'class="btn"',
    );
});

it('keeps inline styles', function (array $toolbar) {
    $field = createCkeditorField(['toolbar' => $toolbar]);

    $html = '<h2 style="text-align:right;">Title</h2>'.
        '<p style="text-align:center;">Hello <span style="color:#ff0000;">world</span></p>'.
        '<ol style="list-style-type:upper-roman;"><li style="text-align:center;">One</li></ol>'.
        '<ul style="list-style-type:square;"><li>Two</li></ul>';

    expect($field->serializeValue($html, null))->toContain(
        '<h2 style="text-align:right;">',
        '<p style="text-align:center;">',
        '<span style="color:#ff0000;">',
        '<li style="text-align:center;">',
    );
})->with([
    'without list buttons' => [['alignment', 'fontColor']],
    'with list buttons' => [['alignment', 'fontColor', 'bulletedList', 'numberedList']],
]);

it('only adds list attributes to named sanitizers when the toolbar has the list button', function (array $toolbar, bool $allowed) {
    HtmlSanitizers::extend('strict', ['allow_elements' => ['p' => ['style'], 'ol' => [], 'li' => []]]);

    $field = createCkeditorField(['toolbar' => $toolbar, 'htmlSanitizer' => 'strict']);

    $list = '<ol style="list-style-type:upper-roman;" reversed><li>One</li></ol>';
    $html = '<p style="text-align:center;">Hello</p>'.$list;

    expect($field->serializeValue($html, null))
        ->toBe($allowed ? $html : '<p style="text-align:center;">Hello</p><ol><li>One</li></ol>');
})->with([
    'with numberedList' => [['alignment', 'numberedList'], true],
    'without numberedList' => [['alignment'], false],
]);

it('only allows nested entry tags when the field can create entries', function (array $toolbar, bool $allowed) {
    $field = createCkeditorField(['toolbar' => $toolbar]);

    $serialized = $field->serializeValue('<p>Hello</p><craft-entry data-entry-id="1"></craft-entry>', null);

    expect(str_contains($serialized, '<craft-entry data-entry-id="1">'))->toBe($allowed);
})->with([
    'with createEntry' => [['bold', 'createEntry'], true],
    'without createEntry' => [['bold'], false],
]);

it('lets plugins modify the HTML sanitizer config', function () {
    Event::listen(function (HtmlSanitizerConfigResolving $event) {
        $event->config = $event->config->allowElement('mark');
    });

    $field = createCkeditorField();

    expect($field->serializeValue('<p><mark>Hello</mark></p>', null))->toBe('<p><mark>Hello</mark></p>');
});

it('extends named sanitizers with the markup CKEditor needs', function () {
    HtmlSanitizers::extend('strict', ['allow_elements' => ['p' => [], 'ul' => [], 'li' => []]]);

    $dispatched = false;
    Event::listen(function (HtmlSanitizerConfigResolving $event) use (&$dispatched) {
        $dispatched = true;
    });

    $field = createCkeditorField([
        'toolbar' => ['bulletedList', 'createEntry'],
        'htmlSanitizer' => 'strict',
    ]);

    $html = '<p>Hello</p><ul><li data-list-item-id="a1">One</li></ul><craft-entry data-entry-id="1"></craft-entry>';

    expect($field->serializeValue($html, null))->toBe($html)
        ->and($dispatched)->toBeTrue();
});

it('offers the allowed link types, besides URL, in the field’s order', function (array $settings, array $expected) {
    $linkOptions = null;
    Event::listen(function (EditorConfigResolving $event) use (&$linkOptions) {
        $linkOptions = $event->baseConfig['linkOptions'] ?? [];
    });

    createCkeditorField(['toolbar' => ['link'], ...$settings])
        ->uiControl(new FieldContext('body'));

    expect(array_column($linkOptions, 'id'))->toBe($expected);
})->with([
    'a new field' => [[], ['entry', 'asset']],
    'some' => [['linkSettings' => ['types' => ['sms', 'url', 'email']]], ['sms', 'email']],
    'only URL' => [['linkSettings' => ['types' => []]], []],
]);

it('keeps URL as the last link type', function (mixed $types, array $expected) {
    $field = createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => $types]]);

    expect(Fields::getFieldById($field->id)->linkSettingsTypes)->toBe($expected);
})->with([
    'added' => [['tel', 'email'], ['tel', 'email', 'url']],
    'moved' => [['url', 'tel'], ['tel', 'url']],
    // an empty selection is posted as an empty string
    'nothing else' => ['', ['url']],
]);

it('gives element link types their sources, criteria and condition', function () {
    $linkOptions = null;
    Event::listen(function (EditorConfigResolving $event) use (&$linkOptions) {
        $linkOptions = $event->baseConfig['linkOptions'];
    });

    createCkeditorField([
        'toolbar' => ['link'],
        'linkSettings' => [
            'types' => ['asset'],
            'typeSettings' => ['asset' => ['sources' => ['volume:abc'], 'showUnpermittedVolumes' => true]],
        ],
    ])->uiControl(new FieldContext('body'));

    expect($linkOptions[0])
        ->toMatchArray([
            'kind' => 'element',
            'elementType' => Asset::class,
            'refHandle' => 'asset',
            'sources' => ['volume:abc'],
            'criteria' => ['uploaderId' => null],
            'condition' => null,
        ])
        ->not->toHaveKey('elementSelectConfig');
});

it('gives fields saved before they had link settings the links they offered', function (array $settings, array $types, ?array $assetSettings, bool $viewableAssetsOnly) {
    // volumes are given by handle; only `public` has URLs
    $uids = [];
    foreach (['public' => true, 'private' => false] as $handle => $hasUrls) {
        config()->set("filesystems.disks.ckeditor-$handle", ['driver' => 'local', 'root' => storage_path("framework/testing/ckeditor-$handle")]);
        $volume = new Volume(['name' => ucfirst($handle), 'handle' => $handle, 'fsHandle' => "ckeditor-$handle", 'hasUrls' => $hasUrls]);
        expect(Volumes::saveVolume($volume))->toBeTrue();
        $uids[$handle] = $volume->uid;
    }
    if (is_array($settings['availableVolumes'] ?? null)) {
        $settings['availableVolumes'] = array_map(fn (string $handle) => $uids[$handle], $settings['availableVolumes']);
    }
    if (isset($assetSettings['sources'])) {
        $assetSettings['sources'] = array_map(fn (string $source) => isset($uids[$source]) ? 'volume:'.$uids[$source] : $source, $assetSettings['sources']);
    }
    ElementSources::saveSources(Asset::class, [['type' => 'custom', 'key' => 'custom:recent', 'label' => 'Recent']]);

    $field = createCkeditorField(['toolbar' => ['link'], 'advancedLinkFields' => ['title', 'target'], ...$settings]);
    $field = Fields::getFieldById($field->id);

    expect($field->linkSettingsTypes)->toBe($types)
        ->and($field->linkSettingsAdvancedFields)->toBe(['title', 'target'])
        ->and($field->linkSettingsTypeSettings['entry'])->toBe(['showUnpermittedSections' => true])
        ->and(array_column(Deprecator::getRequestLogs(), 'key'))->toContain('ckeditor.advancedLinkFields');

    if ($assetSettings === null) {
        expect($field->linkSettingsTypeSettings)->not->toHaveKey('asset');

        return;
    }

    $asset = $field->linkSettingsTypeSettings['asset'];
    expect(Arr::except($asset, 'selectionCondition'))->toMatchArray($assetSettings)
        ->and(($asset['selectionCondition']['conditionRules']['rules'][0]['class'] ?? null) === ViewableConditionRule::class)
        ->toBe($viewableAssetsOnly);
})->with([
    'all volumes' => [[], ['entry', 'asset', 'url'], ['showUnpermittedVolumes' => false], true],
    // volumes without URLs are left out, as the field couldn’t link to their files; custom sources are kept
    'some volumes, with unpermitted files' => [
        ['availableVolumes' => ['private', 'public'], 'showUnpermittedVolumes' => true, 'showUnpermittedFiles' => true],
        ['entry', 'asset', 'url'],
        ['sources' => ['public', 'custom:recent'], 'showUnpermittedVolumes' => true],
        false,
    ],
    'only volumes without URLs' => [['availableVolumes' => ['private']], ['entry', 'url'], null, false],
    'no volumes' => [['availableVolumes' => null], ['entry', 'url'], null, false],
]);

it('keeps the deprecated advancedLinkFields property working', function () {
    $field = createCkeditorField(['toolbar' => ['link']]);

    $field->advancedLinkFields = ['title', 'target'];
    $field->advancedLinkFields[] = 'rel';
    unset($field->advancedLinkFields[0]);

    expect(array_values($field->linkSettingsAdvancedFields))->toBe(['target', 'rel'])
        ->and(array_values($field->advancedLinkFields))->toBe(['target', 'rel'])
        ->and($field->getSettings())->not->toHaveKey('advancedLinkFields')
        ->and(array_column(Deprecator::getRequestLogs(), 'key'))->toContain(Field::class.'::$advancedLinkFields');
});

it('ignores LinkOptionsResolving listeners, with a deprecation warning', function () {
    $linkOptions = null;
    Event::listen(function (LinkOptionsResolving $event) {
        $event->linkOptions[] = ['label' => 'Products', 'elementType' => Entry::class];
    });
    Event::listen(function (EditorConfigResolving $event) use (&$linkOptions) {
        $linkOptions = $event->baseConfig['linkOptions'] ?? [];
    });

    createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => ['email']]])
        ->uiControl(new FieldContext('body'));

    expect(array_column($linkOptions, 'label'))->toBe(['Email'])
        ->and(array_column(Deprecator::getRequestLogs(), 'key'))->toContain(LinkOptionsResolving::class);
});

it('keeps text links', function (array $types, string $href, string $expected) {
    $field = createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => $types]]);

    $serialized = $field->serializeValue("<p><a href=\"$href\">Link</a></p>", null);

    expect($serialized)->toBe("<p><a href=\"$expected\">Link</a></p>");
})->with([
    'email' => [['email'], 'mailto:anna@example.com?subject=Hi', 'mailto:anna@example.com?subject=Hi'],
    'phone' => [['tel'], 'tel:+48123456789', 'tel:+48123456789'],
    // spaces are replaced like Link fields do, as the sanitizer removes URLs with spaces
    'phone with spaces' => [['tel'], 'tel:+48 123 456 789', 'tel:+48-123-456-789'],
    'sms with spaces' => [['sms'], 'sms:+48 600 100 200', 'sms:+48-600-100-200'],
    'sms' => [['sms'], 'sms:+48600100200', 'sms:+48600100200'],
    'sms with a body' => [['sms'], 'sms:+48600100200?body=Hi%20there', 'sms:+48600100200?body=Hi%20there'],
    // spaces in the query string are encoded, not replaced
    'sms with spaces in its body' => [['sms'], 'sms:+48 600 100 200?body=Hi there', 'sms:+48-600-100-200?body=Hi%20there'],
    'email with spaces in its subject' => [['email'], 'mailto:anna@example.com?subject=Hello there', 'mailto:anna@example.com?subject=Hello%20there'],
    // whitespace around the value is trimmed, as the sanitizer removes such links
    'phone with whitespace around it' => [['tel'], " tel:+48 123\n", 'tel:+48-123'],
    // links of the types a field doesn’t allow are only blocked in the link form, so existing ones keep working
    'sms when not allowed' => [['email'], 'sms:+48 600 100 200', 'sms:+48-600-100-200'],
    'email when not allowed' => [[], 'mailto:anna@example.com', 'mailto:anna@example.com'],
]);

it('keeps text links whatever other attributes the link has', function (string $link) {
    $field = createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => ['tel']]]);

    expect($field->serializeValue("<p>$link</p>", null))->toContain('href="tel:+48-123"');
})->with([
    'single-quoted' => ["<a href='tel:+48 123'>Call</a>"],
    'after a value with `>`' => ['<a title="a > b" href="tel:+48 123">Call</a>'],
    'before a value with `href=`' => ['<a href="tel:+48 123" title="see href=\'x\'">Call</a>'],
    'before an attribute ending in `href`' => ['<a href="tel:+48 123" data-href="x">Call</a>'],
    'after an attribute starting with `href`' => ['<a hreflang="pl" href="tel:+48 123">Call</a>'],
]);

it('leaves link markup inside attribute values alone', function () {
    $field = createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => ['tel']]]);

    expect($field->serializeValue('<p title="Example: <a href=\'tel:+48 123\'>Call</a>">Text</p>', null))
        ->toBe('<p title="Example: &lt;a href=&#039;tel:+48 123&#039;&gt;Call&lt;/a&gt;">Text</p>');
});

it('tells the editor which link schemes the field doesn’t allow', function () {
    $config = null;
    Event::listen(function (EditorConfigResolving $event) use (&$config) {
        $config = $event->baseConfig;
    });

    // a type whose prefix has URL’s scheme doesn’t block it, as URL links are always allowed
    $whatsApp = new class extends Sms
    {
        public static function id(): string
        {
            return 'whatsapp';
        }

        protected function urlPrefix(): string
        {
            return 'https://wa.me/';
        }
    };
    app(LinkTypes::class)->register($whatsApp::class);

    createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => ['tel']]])
        ->uiControl(new FieldContext('body'));

    expect($config['disallowedLinkSchemes'])->toBe(['mailto' => 'Email', 'sms' => 'SMS']);
});

it('lists the link types besides URL in its settings, without a Label field setting', function () {
    $field = createCkeditorField(['toolbar' => ['link'], 'linkSettings' => ['types' => ['tel', 'entry']]]);
    $context = new UiContext(namespace: 'settings');
    $payload = app(UiResolver::class)->resolve($field->settingsUi($context), $context);
    $flatten = function (array $nodes) use (&$flatten): array {
        return array_merge(...array_map(fn (array $node) => [$node, ...$flatten($node['children'] ?? [])], $nodes));
    };
    $controls = collect($flatten(array_map(fn ($node): array => $node->jsonSerialize(), $payload->nodes)))
        ->pluck('control')->filter()->keyBy(fn (array $control): string => implode('.', $control['path']));
    $types = array_column($controls['settings.linkSettings.types']['props']['options'], 'value');

    expect(array_slice($types, 0, 2))->toBe(['tel', 'entry'])
        ->and($types)->not->toContain('url')
        ->and($controls->keys())->not->toContain('settings.linkSettings.showLabelField')
        ->and($controls->keys()->filter(fn (string $path) => str_starts_with($path, 'settings.linkSettings.typeSettings.url')))->toBeEmpty();
});

it('preserves page breaks', function () {
    $field = createCkeditorField(['toolbar' => ['pageBreak']]);

    $html = '<p>One</p><div class="page-break" style="page-break-after:always;"><span style="display:none;">&nbsp;</span></div><p>Two</p>';

    expect($field->serializeValue($html, null))->toBe($html);
});

it('saves nested entries with their owner', function () {
    [
        'field' => $field,
        'section' => $section,
        'entryType' => $entryType,
        'nestedEntryType' => $nestedEntryType,
    ] = createCkeditorSetup(withNestedEntries: true);

    $owner = createEntry($section, $entryType, '<p>Intro</p>');
    $nested = createNestedEntry($owner, $field, $nestedEntryType, 'A quote');

    $owner->setFieldValue('body', sprintf('<p>Intro</p><craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
    expect(Elements::saveElement($owner))->toBeTrue();

    $nested = Entry::find()->id($nested->id)->status(null)->one();

    expect($nested->fieldId)->toBe($field->id)
        ->and($nested->primaryOwnerId)->toBe($owner->id)
        ->and($nested->getOwner()->id)->toBe($owner->id);
});

it('doesn’t copy nested entries pasted into a field that can’t create entries', function () {
    [
        'field' => $field,
        'section' => $section,
        'entryType' => $entryType,
        'nestedEntryType' => $nestedEntryType,
    ] = createCkeditorSetup(['toolbar' => ['bold']], withNestedEntries: true);

    $source = createEntry($section, $entryType, '<p>Source</p>', 'Source');
    $nested = createNestedEntry($source, $field, $nestedEntryType, 'A quote');
    $target = createEntry($section, $entryType, '<p>Target</p>', 'Target');

    $target->setFieldValue('body', sprintf('<p>Target</p><craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
    expect(Elements::saveElement($target))->toBeTrue();

    expect((string) Entry::find()->id($target->id)->one()->getFieldValue('body')->getRawContent())->toBe('<p>Target</p>')
        ->and(array_map('intval', Entry::find()->fieldId($field->id)->status(null)->ids()))->toBe([$nested->id]);
});

it('manages nested entries with the field’s current settings', function () {
    ['field' => $field] = createCkeditorSetup(withNestedEntries: true);
    expect(Field::entryManager($field)->propagationMethod)->toBe(PropagationMethod::All);

    $field->translationMethod = 'site';
    expect(Fields::saveField($field))->toBeTrue();

    expect(Field::entryManager(Fields::getFieldById($field->id))->propagationMethod)->toBe(PropagationMethod::None);
});

it('copies the nested entries of a field with multiple instances once', function () {
    $nestedEntryType = createEntryType('quote');
    $field = createCkeditorField([
        'toolbar' => ['bold', 'createEntry'],
        'entryTypes' => [['uid' => $nestedEntryType->uid]],
    ]);
    $entryType = createEntryType('page', [$field, 'body2' => $field]);

    $owner = createEntry(createSection($entryType), $entryType, '<p>Intro</p>');
    $first = createNestedEntry($owner, $field, $nestedEntryType, 'First');
    $second = createNestedEntry($owner, $field, $nestedEntryType, 'Second');
    $owner->setFieldValue('body', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $first->id));
    $owner->setFieldValue('body2', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $second->id));
    expect(Elements::saveElement($owner))->toBeTrue();

    $duplicate = Entry::find()->id(Elements::duplicateElement($owner)->id)->one();
    $entryIds = fn (string $handle) => array_map('intval', $duplicate->getFieldValue($handle)->getChunks(false)
        ->filter(fn ($chunk) => $chunk instanceof EntryChunk)
        ->map(fn (EntryChunk $chunk) => $chunk->entryId)
        ->all());
    $ownedIds = array_map('intval', Entry::find()->ownerId($duplicate->id)->fieldId($field->id)->status(null)->ids());
    sort($ownedIds);

    expect($ownedIds)->toHaveCount(2)
        ->and([...$entryIds('body'), ...$entryIds('body2')])->toBe($ownedIds)
        ->and(Entry::find()->fieldId($field->id)->status(null)->count())->toBe(4);
});

it('deletes nested entries along with their owner', function () {
    [
        'field' => $field,
        'section' => $section,
        'entryType' => $entryType,
        'nestedEntryType' => $nestedEntryType,
    ] = createCkeditorSetup(withNestedEntries: true);

    $owner = createEntry($section, $entryType, '<p>Intro</p>');
    $nested = createNestedEntry($owner, $field, $nestedEntryType, 'A quote');
    $owner->setFieldValue('body', sprintf('<craft-entry data-entry-id="%s"></craft-entry>', $nested->id));
    Elements::saveElement($owner);

    expect(Elements::deleteElement($owner))->toBeTrue()
        ->and(Entry::find()->id($nested->id)->status(null)->exists())->toBeFalse();
});

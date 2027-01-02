# Upgrading to CKEditor 6.0 (Craft 6)

This guide lists what changed in 6.0 and what you need to update in your project, templates and custom code.

## Requirements

- Craft CMS 6.0 or later
- PHP 8.5 or later
- `craftcms/yii2-adapter` is no longer needed. If your project still has it installed (e.g. for other plugins), CKEditor fields also offer category links.

## Upgrade steps

1. Update CKEditor to 5.9.0 or later on Craft 5, and run its migrations.
2. Upgrade your project to Craft 6.
3. Update the plugin: `composer require craftcms/ckeditor:^6.0`.
4. Run the migrations (`php artisan craft:migrate:all`). CKEditor’s migration renames the stored field type and moves its reference tracking into Craft’s field references table.
5. Review the breaking changes below and update your code.

## Breaking changes

### Classes and namespaces

The plugin’s namespace changed from `craft\ckeditor` to `CraftCms\Ckeditor`, and classes moved into Laravel-style folders. The old class names are no longer available, so update any code that references them.

| Before | After |
| --- | --- |
| `craft\ckeditor\Plugin` | `CraftCms\Ckeditor\Plugin` |
| `craft\ckeditor\Field` | `CraftCms\Ckeditor\Field` |
| `craft\ckeditor\models\Settings` | `CraftCms\Ckeditor\Settings` |
| `craft\ckeditor\models\EntryType` | `CraftCms\Ckeditor\Data\EntryType` |
| `craft\ckeditor\data\BaseChunk` | `CraftCms\Ckeditor\Data\BaseChunk` |
| `craft\ckeditor\data\Entry` | `CraftCms\Ckeditor\Data\Entry` |
| `craft\ckeditor\data\FieldData` | `CraftCms\Ckeditor\Data\FieldData` |
| `craft\ckeditor\data\Markup` | `CraftCms\Ckeditor\Data\Markup` |
| `craft\ckeditor\helpers\CkeditorConfig` | `CraftCms\Ckeditor\Support\CkeditorConfig` |
| `craft\ckeditor\helpers\CkeditorConfigSchema` | `CraftCms\Ckeditor\Support\CkeditorConfigSchema` |
| `craft\ckeditor\controllers\CkeditorController` | `CraftCms\Ckeditor\Http\Controllers\CkeditorController` |

`CraftCms\Ckeditor\Data\BaseChunk` no longer extends `yii\base\BaseObject`. Getting an unknown property throws a `LogicException`.

### Reference tracking

CKEditor no longer tracks references itself. Craft 6 tracks the elements referenced by any HTML field (including CKEditor fields) in its `fieldreferences` table, and warns about them when a referenced element is deleted, with an option to replace the references.

- Removed the `ckeditor_references` table. The upgrade migration copies its rows into `fieldreferences`.
- Removed `craft\ckeditor\Plugin::TABLE_REFERENCES`.
- Removed `craft\ckeditor\deletionblockers\ReferenceDeletionBlocker`. Use `CraftCms\Cms\Element\DeletionBlockers\FieldReferencesDeletionBlocker`.
- Removed `craft\ckeditor\controllers\ReplaceReferencesController` and the `ckeditor/replace-references/modal` and `ckeditor/replace-references/replace` actions. Craft’s own `delete-elements/replace-references-modal` action replaces them.
- Removed `craft\ckeditor\jobs\ReplaceReferences`. Use `CraftCms\Cms\Element\Jobs\ReplaceReferences`.

### Plugin class and settings

- `CraftCms\Ckeditor\Plugin` extends `CraftCms\Cms\Plugin\Plugin`. Initialization moved from `init()` to `boot()`.
- `CraftCms\Ckeditor\Settings` extends `CraftCms\Cms\Plugin\PluginSettings`.
- The plugin settings page is built with Craft’s UI builder (`settingsUi()`), and the `ckeditor/_settings.twig` template was removed.
- Packages are registered with `CkeditorAssets::registerPackage()`, from a plugin’s or module’s `boot()` method (see [CKEditor packages and assets](#ckeditor-packages-and-assets)).

### Routes and action URLs

The `ckeditor/ckeditor/*` action URLs are unchanged. They now require a logged-in control panel user.

The `ckeditor/field-settings/apply-entry-type-indicators` and `ckeditor/field-settings/render-image-field` actions, and `craft\ckeditor\controllers\FieldSettingsController`, were removed along with the legacy field settings.

### Control panel input and field settings

CKEditor fields render natively in Craft 6’s control panel.

- The field input is a UI control (`CraftCms\Ckeditor\Ui\Controls\CkeditorControl`, Vue component `ckeditor:editor`), returned from `Field::uiControl()`. `Field::inputHtml()` and `getStaticHtml()` no longer render the editor.
- The field settings are built with Craft’s UI builder (`Field::settingsUi()`). The toolbar builder, config options and custom styles are a single control (`CraftCms\Ckeditor\Ui\Controls\EditorConfigControl`, Vue component `ckeditor:editor-config`), which posts its values as an `editorConfig` setting.
- The **Expand to a separate button** / **Collapse to a dropdown** chip action and the “Show as a separate button” indicator are unchanged, as is the stored `entryTypes[].expanded` config. It needs a Craft version that supports `EntryTypeSelect::extraValueKeys()`.
- The config options (JSON/JavaScript) and custom styles (CSS) settings use Craft’s `<craft-code-editor>` (CodeMirror 6) instead of `nystudio107/craft-code-editor` (Monaco). `craft-code-editor.com` JSON schema URIs and the `codeeditor/autocomplete` action are no longer used.
- Nested entries and image entries are created for the owner element’s draft, as in Craft 5.
- The field type’s icon is Craft’s `paragraph` system icon, since the control panel only supports system icons.
- Removed the `ckeditor/_settings.twig`, `ckeditor/_field-settings.twig`, `ckeditor/_entry-type-select.twig` and `ckeditor/_image-field-select.twig` templates.
- Removed `Field::getEnableSourceEditingForNonAdmins()` and `setEnableSourceEditingForNonAdmins()` (deprecated since 4.5.0). Use `Field::$sourceEditingGroups`. Field configs with the old `enableSourceEditingForNonAdmins` setting are still converted to `sourceEditingGroups`.

### Category links

Craft 6 only provides categories through `craftcms/yii2-adapter`. CKEditor offers category link options when the adapter’s `Category` element type is installed, and leaves them out otherwise. Existing `{category:…}` reference tags in field values are left intact.

### Events

CKEditor’s Yii-style events were replaced by Laravel event classes. There is no `sender`; each event carries the field (and the element, where there is one).

| Before | After |
| --- | --- |
| `craft\ckeditor\Field::EVENT_MODIFY_CONFIG` (`craft\ckeditor\events\ModifyConfigEvent`) | `CraftCms\Ckeditor\Events\EditorConfigResolving` |
| `craft\ckeditor\Field::EVENT_DEFINE_LINK_OPTIONS` (`craft\ckeditor\events\DefineLinkOptionsEvent`) | Removed. Register a link type with `CraftCms\Cms\Field\LinkTypes` instead (see [Link types](#link-types)). |
| `craft\ckeditor\Field::EVENT_MODIFY_PURIFIER_CONFIG` (`craft\htmlfield\events\ModifyPurifierConfigEvent`) | `CraftCms\Ckeditor\Events\HtmlSanitizerConfigResolving` (see [HTML sanitizing](#html-sanitizing)) |

Before:

```php
use craft\ckeditor\events\DefineLinkOptionsEvent;
use craft\ckeditor\events\ModifyConfigEvent;
use craft\ckeditor\Field;
use yii\base\Event;

Event::on(Field::class, Field::EVENT_MODIFY_CONFIG, function(ModifyConfigEvent $event) {
    $event->toolbar[] = 'underline';
});

Event::on(Field::class, Field::EVENT_DEFINE_LINK_OPTIONS, function(DefineLinkOptionsEvent $event) {
    $event->linkOptions[] = [
        'label' => 'Products',
        'elementType' => Product::class,
    ];
});
```

After:

```php
use CraftCms\Ckeditor\Events\EditorConfigResolving;
use Illuminate\Support\Facades\Event;

Event::listen(function(EditorConfigResolving $event): void {
    // $event->field, $event->element, $event->baseConfig and $event->toolbar
    $event->toolbar[] = 'underline';
});
```

### Link types

CKEditor fields now have the same link settings as Link and Markdown fields, in a “Links” settings group:

- “Allowed Link Types” chooses which link types each field offers, and in which order. It lists the types registered with Craft’s `CraftCms\Cms\Field\LinkTypes` registry: entries, assets, email, phone and SMS, plus categories when `craftcms/yii2-adapter` is installed. URL links are always available, after the other types, so URL isn’t listed.
- Each element link type has its own sources and “Selectable {Type} Condition” setting. Asset link sources no longer follow the field’s “Available Volumes”, which now only apply to images.
- “Advanced Fields” replaces “Advanced Link Fields”.

Fields saved before these settings existed get settings that offer the links they did before: entries from all sections, categories when they exist, and assets from the field’s available volumes, limited to files the author can view unless “Show unpermitted files” was on. `Field::$advancedLinkFields` is deprecated; use `$linkSettingsAdvancedFields`, alongside `$linkSettingsTypes` and `$linkSettingsTypeSettings`.

The link form doesn’t let authors add or change links of the types a field doesn’t allow, but existing ones keep working.

To add a link type, register it with the registry instead of listening for `EVENT_DEFINE_LINK_OPTIONS`. Admins then choose which fields offer it, as they do for Link fields. Element link types extend `CraftCms\Cms\Field\LinkTypes\BaseElementLinkType`, and text link types (such as email addresses) extend `CraftCms\Cms\Field\LinkTypes\BaseTextLinkType`.

```php
use CraftCms\Cms\Field\LinkTypes;

public function boot(LinkTypes $linkTypes): void
{
    // ProductLinkType extends BaseElementLinkType.
    // A text link type (BaseTextLinkType) needs a URL prefix with a scheme, such as `skype:`,
    // so the field’s HTML sanitizer allows that scheme. Prefixes without one, such as `www.`, add no scheme.
    $linkTypes->register(ProductLinkType::class);
}
```

### GraphQL

The GraphQL classes moved from `craft\ckeditor\gql` to `CraftCms\Ckeditor\Gql` (`Generator`, `CkeditorData` and `CkeditorMarkup`). The schema is unchanged.

### Console commands

The console commands are now Artisan commands. The old command names still work as aliases.

| Before | After |
| --- | --- |
| `php craft ckeditor/convert` / `ckeditor/convert/redactor` | `php artisan ckeditor:convert:redactor` |
| `php craft ckeditor/convert/matrix <handle>` | `php artisan ckeditor:convert:matrix <handle>` |

- `ckeditor:convert:matrix` now generates a Laravel content migration in `database/migrations/`, which extends `CraftCms\Ckeditor\Database\Migrations\BaseConvertMatrixContentMigration`. Run it on other environments with `php artisan craft:migrate:all`.
- Removed `craft\ckeditor\migrations\BaseConvertMatrixContentMigration`. Content migrations it generated under Craft 5 should have run before upgrading.
- Removed `craft\ckeditor\console\controllers\ConvertController`, `craft\ckeditor\console\actions\ConvertMatrix` and `craft\ckeditor\console\actions\ConvertRedactor`. `craft\ckeditor\console\ToolbarBuilder` is now `CraftCms\Ckeditor\Console\ToolbarBuilder`.

### CKEditor packages and assets

Yii asset bundles are gone. CKEditor’s own files are published to `public/vendor/craftcms/ckeditor/`, and packages that provide CKEditor plugins are registered as `CkeditorPackage` objects.

| Before | After |
| --- | --- |
| `craft\ckeditor\web\assets\BaseCkeditorPackageAsset` | `CraftCms\Ckeditor\Data\CkeditorPackage` |
| `craft\ckeditor\Plugin::registerCkeditorPackage()` | `CraftCms\Ckeditor\Support\CkeditorAssets::registerPackage()` |
| `craft\ckeditor\Plugin::registerCkeditorPackageBundles()` | `CraftCms\Ckeditor\Support\CkeditorAssets::registerPackageAssets()` |
| `craft\ckeditor\Plugin::getCkeditorPackages()` | `CraftCms\Ckeditor\Support\CkeditorAssets::getPackages()` |
| `BaseCkeditorPackageAsset::uiLanguage()` / `getImportCompliantLanguage()` | `CkeditorAssets::uiLanguage()` / `getImportCompliantLanguage()` |
| `craft\ckeditor\web\assets\ckeditor\CkeditorAsset` | Removed. Use `CkeditorAssets::registerEditorAssets()`. |
| `craft\ckeditor\web\assets\fieldsettings\FieldSettingsAsset` | Removed. Use `CkeditorAssets::registerFieldSettingsAssets()`. |
| `CkeditorAsset::EVENT_PUBLISH` | Removed (deprecated since 3.5.0). |
| `craft\ckeditor\helpers\CkeditorConfig::getImportStatements()` | Removed (deprecated since 5.8.0). |

Before:

```php
use craft\ckeditor\web\assets\BaseCkeditorPackageAsset;

class TokensAsset extends BaseCkeditorPackageAsset
{
    public $sourcePath = __DIR__ . '/build';
    public string $namespace = '@craftcms/ckeditor5-tokens';
    public $js = [['tokens.js', 'type' => 'module']];
    public array $pluginNames = ['Tokens'];
    public array $toolbarItems = ['tokens'];
}

\craft\ckeditor\Plugin::registerCkeditorPackage(TokensAsset::class, 'tokens.js');
```

After (from your plugin’s `boot()` method, with the package’s files published via `$publishables`):

```php
use CraftCms\Ckeditor\Data\CkeditorPackage;
use CraftCms\Ckeditor\Support\CkeditorAssets;

public function boot(CkeditorAssets $ckeditorAssets): void
{
    $ckeditorAssets->registerPackage(new CkeditorPackage(
        namespace: '@craftcms/ckeditor5-tokens',
        url: $this->asset('tokens/tokens.js'),
        pluginNames: ['Tokens'],
        toolbarItems: ['tokens'],
    ));
}
```

### HTML sanitizing

CKEditor field values are now sanitized with Craft’s HTML sanitizers (`CraftCms\Cms\Support\Facades\HtmlSanitizers`, built on `symfony/html-sanitizer`) instead of HTML Purifier, via `craftcms/html-field` 4.

- The **Purify HTML** and **HTML Purifier Config** field settings are replaced by **Sanitize HTML** and **HTML Sanitizer**. Existing field settings are mapped automatically: `purifyHtml` becomes `sanitizeHtml`, and `purifierConfig: 'Simple.json'` becomes `htmlSanitizer: 'Simple'`.
- CKEditor extends the selected sanitizer’s config with the markup the field needs (list styles and `data-list-item-id`, to-do list checkboxes, link `aria-label`, and `<craft-entry>` tags), as it did for every HTML Purifier config. Link `target` and `rel` attributes are only allowed when the field’s link options or advanced link fields can add them, and the default sanitizer also gets `class` attributes. Sanitizers registered as instances (e.g. `HtmlSanitizers::extend('name', new HtmlSanitizer(...))`) can’t be extended, so they’re used as-is, and must allow that markup themselves.
- `config/craft/htmlpurifier/*.json` files are deprecated, and only loaded when the Yii 2 adapter is installed. They’re registered as sanitizer instances, so CKEditor doesn’t extend them, and any markup they don’t allow (including `<craft-entry>` tags for nested entries) is removed when content is saved. Recreate them as array config files in `config/craft/sanitizers/`, keeping the same file name so fields continue to reference them.

| Before | After |
| --- | --- |
| `craft\ckeditor\Field::EVENT_MODIFY_PURIFIER_CONFIG` | `CraftCms\Ckeditor\Events\HtmlSanitizerConfigResolving`, dispatched after CKEditor extends the selected sanitizer’s config (not for sanitizers registered as instances). To change every HTML field, use `HtmlSanitizers::defaults()`; to use a different sanitizer, register one with `HtmlSanitizers::extend()` and select it in the field settings. |
| `craft\htmlfield\events\ModifyPurifierConfigEvent` | Removed (by `craftcms/html-field` 4). |

Before:

```php
use craft\ckeditor\Field;
use craft\htmlfield\events\ModifyPurifierConfigEvent;
use yii\base\Event;

Event::on(Field::class, Field::EVENT_MODIFY_PURIFIER_CONFIG, function(ModifyPurifierConfigEvent $event) {
    $event->config->set('HTML.AllowedComments', ['pagebreak']);
});
```

After:

```php
use CraftCms\Ckeditor\Events\HtmlSanitizerConfigResolving;
use Illuminate\Support\Facades\Event;

Event::listen(function(HtmlSanitizerConfigResolving $event): void {
    // HtmlSanitizerConfig is immutable, so assign the modified config back
    $event->config = $event->config->allowElement('mark');
});
```

### Config files

- CKEditor config files (custom JS/JSON config and CSS files referenced by field settings) are read from `config/craft/ckeditor/` instead of `config/ckeditor/`.
- The plugin settings config file moved from `config/ckeditor.php` to `config/craft/ckeditor.php`. Use Laravel’s `env()` instead of `craft\helpers\App::env()`.

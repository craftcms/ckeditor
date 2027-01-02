# Release Notes for CKEditor for Craft CMS

## Unreleased

- CKEditor now requires Craft CMS 6.0.0-beta.8 or later.
- The “Config Options” and “Custom Styles” field settings now have code editors with syntax highlighting and validation, and autocomplete for JSON config options. ([cms#22476](https://github.com/craftcms/cms/issues/22476))
- Added “Email”, “Phone” and “SMS” link types. ([#646](https://github.com/craftcms/ckeditor/issues/646))
- CKEditor fields now have the same link settings as Link and Markdown fields: the link types they offer, which can be any registered with `CraftCms\Cms\Field\LinkTypes`, each type’s sources and selection condition, and advanced fields. URL links are always available. ([#646](https://github.com/craftcms/ckeditor/issues/646))
- Added `CraftCms\Ckeditor\Field::$linkSettingsAdvancedFields`, `$linkSettingsTypes` and `$linkSettingsTypeSettings`. ([#646](https://github.com/craftcms/ckeditor/issues/646))
- Deprecated `CraftCms\Ckeditor\Field::$advancedLinkFields`. `$linkSettingsAdvancedFields` should be used instead. ([#646](https://github.com/craftcms/ckeditor/issues/646))
- Deprecated `CraftCms\Ckeditor\Events\LinkOptionsResolving`, which no longer has any effect. Link types should be registered with `CraftCms\Cms\Field\LinkTypes` instead. ([#646](https://github.com/craftcms/ckeditor/issues/646))
- Fixed a fatal error that occurred when comparing CKEditor field values from different elements. ([#706](https://github.com/craftcms/ckeditor/issues/706))
- Fixed a bug where media embeds could be removed or left unconverted in CKEditor fields with “Parse embeds” enabled. ([#712](https://github.com/craftcms/ckeditor/pull/712))
- Fixed a bug where nested entries that had been removed since a revision weren’t restored when the revision’s CKEditor field value was copied back. ([#715](https://github.com/craftcms/ckeditor/pull/715))

## 6.0.0-beta.4 - 2026-12-08

- MCP tools now return CKEditor field values as a list of markup and nested entry chunks when the field is requested via `fields`. ([#689](https://github.com/craftcms/ckeditor/pull/689))
- MCP tools now return CKEditor nested entry tags with `data-entry-type` and `data-entry-status` attributes. The public MCP server only returns tags for nested entries within its approved scope. ([#689](https://github.com/craftcms/ckeditor/pull/689))
- CKEditor fields now implement `CraftCms\Cms\Field\Contracts\McpOutputFieldInterface`. ([#689](https://github.com/craftcms/ckeditor/pull/689))
- Fixed a bug where pressing <kbd>Esc</kbd> or <kbd>Ctrl</kbd>/<kbd>Command</kbd> + <kbd>S</kbd> in a fullscreen CKEditor field closed the Preview, slideout, or modal behind it. ([#651](https://github.com/craftcms/ckeditor/issues/651), [#698](https://github.com/craftcms/ckeditor/pull/698))
- Fixed an error that occurred when caching CKEditor field values. ([#694](https://github.com/craftcms/ckeditor/issues/694), [#695](https://github.com/craftcms/ckeditor/pull/695))

## 6.0.0-beta.3 - 2026-12-02

- Craft CMS 6.0.0-beta.3 or later is now required, as CKEditor now reads the GraphQL and asset settings from Craft’s new config objects.
- Improved the performance of element edit pages with CKEditor fields. Adding anything to the page, such as a menu, tooltip, or slideout, no longer restyles hundreds of elements. ([#673](https://github.com/craftcms/ckeditor/issues/673), [#674](https://github.com/craftcms/ckeditor/pull/674))
- Fixed a bug where pasting nested entries into a CKEditor field that can’t create entries created orphaned nested entries. ([#665](https://github.com/craftcms/ckeditor/issues/665), [#683](https://github.com/craftcms/ckeditor/pull/683))
- Fixed a bug where long-running processes could manage nested entries with a CKEditor field’s outdated settings. ([#665](https://github.com/craftcms/ckeditor/issues/665), [#683](https://github.com/craftcms/ckeditor/pull/683))
- Fixed a bug where inline styles, such as text alignment and font colors, were removed when saving CKEditor fields with HTML sanitizing enabled. ([#676](https://github.com/craftcms/ckeditor/issues/676), [#679](https://github.com/craftcms/ckeditor/pull/679))
- Fixed a bug where creating a revision could create duplicate nested entries, if a CKEditor field’s nested entries had their own nested entries. ([#670](https://github.com/craftcms/ckeditor/pull/670))
- Fixed a bug where creating a revision could move temporary image uploads for nested entries’ CKEditor fields. ([#670](https://github.com/craftcms/ckeditor/pull/670))
- Fixed a bug where rendering nested entries executed duplicate queries for their owner element. ([#647](https://github.com/craftcms/ckeditor/issues/647), [#681](https://github.com/craftcms/ckeditor/pull/681))
- Fixed a bug where config options from JSON config files weren’t respected when saving elements. ([#636](https://github.com/craftcms/ckeditor/issues/636), [#680](https://github.com/craftcms/ckeditor/pull/680))
- Fixed a bug where saving an element could replace the nested entries in its CKEditor fields with deleted copies, if the field’s values were shared with other sites. ([#687](https://github.com/craftcms/ckeditor/pull/687))
- Fixed a bug where applying an unpublished draft created and deleted extra copies of nested entries, if a required CKEditor field was used more than once in the field layout. ([#687](https://github.com/craftcms/ckeditor/pull/687))
- Fixed a bug where autosaving an unpublished draft copied its nested entries to other sites without updating their content, if a CKEditor field was required. ([#688](https://github.com/craftcms/ckeditor/pull/688))

## 6.0.0-beta.2 - 2026-11-24

- CKEditor fields and the toolbar builder now use the control panel’s theme colors, so they look right in dark mode. ([#648](https://github.com/craftcms/ckeditor/issues/648), [#652](https://github.com/craftcms/ckeditor/pull/652))
- Fixed an error that occurred when outputting CKEditor fields with Twig 3.31 or later. ([#668](https://github.com/craftcms/ckeditor/issues/668), [#669](https://github.com/craftcms/ckeditor/pull/669))
- Fixed a bug where `|trim|length` returned the wrong value for CKEditor fields with Twig 3.31 or later. ([#669](https://github.com/craftcms/ckeditor/pull/669))
- Fixed a bug where CKEditor field content was hard to read in dark mode. ([#648](https://github.com/craftcms/ckeditor/issues/648), [#652](https://github.com/craftcms/ckeditor/pull/652))
- Fixed a bug where the CKEditor toolbar stuck too far down the page when scrolling a long field. ([#649](https://github.com/craftcms/ckeditor/issues/649), [#653](https://github.com/craftcms/ckeditor/pull/653))
- Fixed a bug where loading an element’s edit page moved keyboard focus into CKEditor fields that contained nested entries. ([#650](https://github.com/craftcms/ckeditor/issues/650), [#654](https://github.com/craftcms/ckeditor/pull/654))
- Fixed a bug where some CKEditor field settings and advanced link field labels weren’t translated. ([#661](https://github.com/craftcms/ckeditor/pull/661))

## 6.0.0-beta.1 - 2026-11-10

- Added the “License Key” plugin setting, which can be set to a commercial CKEditor license key. ([#638](https://github.com/craftcms/ckeditor/pull/638))
- CKEditor fields now respect `licenseKey` values set via their config options. ([#638](https://github.com/craftcms/ckeditor/pull/638))
- Added `craft\ckeditor\models\Settings`.
- CKEditor’s control panel JavaScript no longer uses jQuery, Garnish, or the `Craft.*` globals. It imports what it needs from `@craftcms/cp` and `@craftcms/garnish` instead, so CKEditor fields work on a control panel without `craftcms/yii2-adapter` installed.
- The `Craft.showCkeditorInspector` and `Craft.revAssetUrls` globals are now `window.CKE_SHOW_INSPECTOR` and `window.CKE_REV_ASSET_URLS`.
- The config options and custom styles mode pickers now render as `<craft-listbox>`.
- Upload progress is now reported by the upload notification instead of a progress bar below the field.

## 5.9.0 - 2026-10-06

- Updated CKEditor to 48.5.2. ([#633](https://github.com/craftcms/ckeditor/issues/633))
- Fixed an `InvalidSubpathException` error that occurred when editing an element with a CKEditor field that had “Insert image” in its toolbar, if the field’s default upload location contained a variable that couldn’t be resolved yet (e.g. `{slug}`). ([#618](https://github.com/craftcms/ckeditor/issues/618), [#630](https://github.com/craftcms/ckeditor/pull/630))
- Fixed a bug where links with styles and advanced link fields could be split into multiple links when their displayed text was changed. ([#631](https://github.com/craftcms/ckeditor/issues/631), [#632](https://github.com/craftcms/ckeditor/pull/632))
- Fixed a bug where links with styles and advanced link fields could become difficult to edit or unlink. ([#631](https://github.com/craftcms/ckeditor/issues/631), [#632](https://github.com/craftcms/ckeditor/pull/632))

## 5.8.0 - 2026-09-28

- CKEditor packages registered by plugins that load after CKEditor, including from `Craft::$app->onInit()` callbacks, are now registered properly. ([#621](https://github.com/craftcms/ckeditor/issues/621))
- CKEditor fields now only import third-party CKEditor packages, and register their asset bundles, when one of the package’s toolbar items is in the field’s toolbar. Packages without toolbar items are still loaded for every field.
- Third-party CKEditor plugins are now referenced via namespace imports, so plugins with the same name from different packages no longer conflict. Custom config JS can still refer to them by name (e.g. `extraPlugins: [Tokens]`), as long as the name is unique.
- Added `craft\ckeditor\Plugin::registerCkeditorPackageBundles()`.
- Deprecated `craft\ckeditor\helpers\CkeditorConfig::getImportStatements()`.
- Package asset bundles are no longer registered automatically whenever `CkeditorAsset` is registered.
- Fixed a bug where package toolbar items were registered again each time a CKEditor field was rendered.
- Fixed a bug where grouped toolbar items from third-party packages weren’t matched against the field’s toolbar.
- Fixed a bug where all of a package’s toolbar items were shown as a single group in the toolbar builder, instead of as separately-placeable items and groups.
- Fixed a bug where the “Displayed text” value was ignored when inserting a new element link, and the element’s title was used instead. ([#617](https://github.com/craftcms/ckeditor/pull/617))
- Fixed a bug where links’ types would change to “URL” if a URL suffix was entered before an element was chosen. ([#619](https://github.com/craftcms/ckeditor/issues/619), [#624](https://github.com/craftcms/ckeditor/pull/624))
- Fixed an error that could occur when uninstalling CKEditor. ([#623](https://github.com/craftcms/ckeditor/issues/623))

## 5.7.0 - 2026-08-10

- Assets inserted as `<img>` tags now populate the `alt` attribute with the asset’s Alternative Text value. If left unedited, the `alt` attribute will stay in sync with the asset. ([#585](https://github.com/craftcms/ckeditor/pull/585))
- Images’ alternative text modals now have a “Sync from asset” button. ([#585](https://github.com/craftcms/ckeditor/pull/585))
- Added Dutch translations. ([#603](https://github.com/craftcms/ckeditor/pull/603))
- Improved Norwegian translations. ([#601](https://github.com/craftcms/ckeditor/pull/601), [#602](https://github.com/craftcms/ckeditor/pull/602))
- Fixed a bug where selected image transforms were being forgotten, if the transform changed the file format. ([#588](https://github.com/craftcms/ckeditor/issues/588))
- Fixed a bug where downloadable links’ `download` attributes were sometimes getting set to the value `"true"`. ([#606](https://github.com/craftcms/ckeditor/issues/606))
- Fixed a bug where custom styles weren’t being applied in fullscreen mode. ([#614](https://github.com/craftcms/ckeditor/issues/614))
- Fixed a bug where entry deletion blockers were factoring in drafts and revisions that referenced the to-be-deleted entry. ([#600](https://github.com/craftcms/ckeditor/issues/600))
- Fixed a bug where images could be set to malformed URLs after saving via the Image Editor. ([#477](https://github.com/craftcms/ckeditor/issues/477), [#595](https://github.com/craftcms/ckeditor/issues/595))
- Fixed a bug where the editor could become unresponsive after toggling an advanced link field’s lightswitch before choosing a link target. ([#612](https://github.com/craftcms/ckeditor/issues/612))
- Fixed a styling issue with the Link modal. ([#610](https://github.com/craftcms/ckeditor/issues/610))
- Fixed a [high-severity](https://github.com/craftcms/cms/security/policy#severity--remediation) authorization bypass vulnerability. (GHSA-jcjm-q9x2-72xv)

## 5.6.1 - 2026-05-13

- Fixed errors that could occur if the `ckeditor_references` table didn’t exist yet. ([#584](https://github.com/craftcms/ckeditor/issues/584))

## 5.6.0 - 2026-05-13

> [!NOTE]  
> Elements that contain CKEditor fields must be resaved before the new deletion blocker can take effect. That can be done automatically by running the following command:
>
> ```sh
> php craft resave/all --with-fields=myCkeditorField1,myCkeditorField2
> ```

- CKEditor now requires Craft CMS 5.10 or later.
- Added a deletion blocker for elements that are referenced within CKEditor fields. ([#576](https://github.com/craftcms/ckeditor/pull/576))
- Fixed a bug where custom `removePlugins` config values weren’t being respected. ([#578](https://github.com/craftcms/ckeditor/issues/578))
- Fixed a bug where consecutive “Open in new tab?” and “Download” advanced link options were being displayed side-by-side. ([#575](https://github.com/craftcms/ckeditor/issues/575))
- Fixed a bug where CKEditor fields with list items could get marked as dirty before any changes were actually made to them. ([#554](https://github.com/craftcms/ckeditor/issues/554))
- Fixed a bug where “Copy value from site…” actions weren’t working properly with CKEditor fields. ([#580](https://github.com/craftcms/ckeditor/issues/580))

## 5.5.0 - 2026-04-27

- Improved the styling of Link modals. ([#562](https://github.com/craftcms/ckeditor/pull/562))
- Updated CKEditor 5 to 48.0.1. ([#518](https://github.com/craftcms/ckeditor/pull/518))
- Fixed an error that could occur when selecting an entry in the Link modal. ([#556](https://github.com/craftcms/ckeditor/issues/556))
- Fixed a bug where the current text selection wasn’t respected when adding a new link. ([#558](https://github.com/craftcms/ckeditor/issues/558))
- Fixed a bug where nested entry cards weren’t showing validation errors. ([#564](https://github.com/craftcms/ckeditor/issues/564))

## 5.4.0 - 2026-03-30

- New links now default to the first available link type option (usually “Entry”). ([#550](https://github.com/craftcms/ckeditor/pull/550))
- Fixed a bug where invisible characters were being stripped out of field contents. ([#537](https://github.com/craftcms/ckeditor/issues/537))
- Fixed a bug where Link modals had empty Site menus when no element was selected. ([#534](https://github.com/craftcms/ckeditor/discussions/534), [#545](https://github.com/craftcms/ckeditor/issues/545))
- Fixed a bug where downloadable links’ `download` attributes were getting set to the value `"download"`. ([#551](https://github.com/craftcms/ckeditor/issues/551))
- Fixed an error that occurred when copy/pasting a nested entry within a nested CKEditor field on a non-primary site. ([#548](https://github.com/craftcms/ckeditor/issues/548))
- Fixed a bug where CKEditor fields with list items would get marked as dirty before any changes were actually made to them. ([#554](https://github.com/craftcms/ckeditor/issues/554))

## 5.3.1 - 2026-03-20

- Fixed an error that could occur when updating to CKEditor 5.

## 5.3.0 - 2026-03-20

- It’s now possible to set the “Config Options” setting to a JS or JSON file within `config/ckeditor/`. ([#540](https://github.com/craftcms/ckeditor/pull/540))
- It’s now possible to set the “Custom Styles” setting to a CSS file within `config/ckeditor/`. ([#540](https://github.com/craftcms/ckeditor/pull/540))
- The v5 migration now automatically creates JS/JSON/CSS files within `config/ckeditor/` for any Config Options/Custom Styles from CKEditor Configs that were used by two or more fields. ([#540](https://github.com/craftcms/ckeditor/pull/540))
- Fixed an error that could occur when registering a custom CKEditor plugin. ([#531](https://github.com/craftcms/ckeditor/issues/531))

## 5.2.1 - 2026-03-18

- Fixed a bug where `@import` statements within custom styles weren’t working. ([#538](https://github.com/craftcms/ckeditor/pull/538))
- Fixed a bug where CKEditor Config settings could be lost when updating to CKEditor 5. ([#517](https://github.com/craftcms/ckeditor/issues/517))

## 5.2.0 - 2026-03-12

- It’s now possible to drag-and-drop images into fields with the “Nested entries” image mode, if the “Add nested content” button is present, but not “Insert image”. ([#524](https://github.com/craftcms/ckeditor/issues/524))
- Added `craft\ckeditor\web\assets\BaseCkeditorPackageAsset::getImportCompliantLanguage()`.
- Fixed a bug where custom `toolbar` config settings were getting ignored. ([#522](https://github.com/craftcms/ckeditor/issues/522))
- Fixed a bug where files uploaded to Assets fields could also be added to nearby CKEditor fields. ([#523](https://github.com/craftcms/ckeditor/issues/523))
- Fixed an error that could occur when registering a custom CKEditor plugin. ([#525](https://github.com/craftcms/ckeditor/issues/525))
- Fixed a JavaScript error that occurred if the control panel was being translated into a language that CKEditor doesn’t support. ([#526](https://github.com/craftcms/ckeditor/issues/526))

## 5.1.0 - 2026-03-05

- Updated CKEditor 5 to 47.6.0. ([#518](https://github.com/craftcms/ckeditor/pull/518))
- Fixed an error that could occur if a CKEditor field’s value was instantiated without a known site ID. ([#500](https://github.com/craftcms/ckeditor/issues/500))
- Fixed an error that occurred if a CKEditor field was saved with no selected heading levels. ([#511](https://github.com/craftcms/ckeditor/issues/511))
- Fixed a bug where inline entry type creation wasn’t working. ([#515](https://github.com/craftcms/ckeditor/pull/515))
- Fixed a bug where import map URLs could have query strings appended to them. ([#516](https://github.com/craftcms/ckeditor/pull/516))
- Fixed an arrer that could occur when applying project config changes, if a newly-added entry type was selected by a CKEditor field. ([#512](https://github.com/craftcms/ckeditor/issues/512))

## 5.0.1 - 2026-03-03

- Fixed a bug where new nested entries created for images weren’t always respecting the selected entry type. ([#510](https://github.com/craftcms/ckeditor/issues/510))

## 5.0.0 - 2026-03-03

> [!IMPORTANT]
> Third party CKEditor plugins are now registered as modules. See [#363](https://github.com/craftcms/ckeditor/pull/363) for details on how to update existing Craft plugins.

- CKEditor now requires Craft CMS 5.9 or later.
- Added support for fullscreen mode. ([#399](https://github.com/craftcms/ckeditor/pull/399))
- The link modal UI now reflects Craft’s native Link fields. ([#375](https://github.com/craftcms/ckeditor/pull/375))
- It’s now possible to choose which entry types should get a dedicated toolbar button versus be listed within the “Add nested content” menu. ([#423](https://github.com/craftcms/ckeditor/pull/423))
- Added support for drag-n-drop image uploading. ([#486](https://github.com/craftcms/ckeditor/pull/486))
- Added support for inserting new images as nested entries. ([#509](https://github.com/craftcms/ckeditor/pull/509))
- Added the “Advanced Link Fields” setting. ([#375](https://github.com/craftcms/ckeditor/pull/375))
- Custom editor styles now get registered with a higher specificity than the default editor styles. ([#433](https://github.com/craftcms/ckeditor/pull/433))
- Added `craft\ckeditor\Field::$advancedLinkFields`.
- Added `craft\ckeditor\Field::$css`.
- Added `craft\ckeditor\Field::$headingLevels`.
- Added `craft\ckeditor\Field::$imageEntryTypeUid`.
- Added `craft\ckeditor\Field::$imageFieldUid`.
- Added `craft\ckeditor\Field::$imageMode`.
- Added `craft\ckeditor\Field::$js`.
- Added `craft\ckeditor\Field::$options`.
- Added `craft\ckeditor\Field::$toolbar`.
- Added `craft\ckeditor\Field::IMAGE_MODE_ENTRIES`.
- Added `craft\ckeditor\Field::IMAGE_MODE_IMG`.
- Added `craft\ckeditor\Field::entryType()`.
- Added `craft\ckeditor\Field::getImageEntryType()`.
- Added `craft\ckeditor\Field::getImageField()`.
- Added `craft\ckeditor\Field::getJson()`.
- Added `craft\ckeditor\Field::setJson()`.
- Added `craft\ckeditor\helpers\CkeditorConfig`. ([#363](https://github.com/craftcms/ckeditor/pull/363))
- Added `craft\ckeditor\web\assets\BaseCkeditorPackageAsset::$namespace`. ([#363](https://github.com/craftcms/ckeditor/pull/363))
- Updated CKEditor 5 to 47.5.0. ([#502](https://github.com/craftcms/ckeditor/pull/502))
- Fixed a JavaScript error that could occur when editing an element in a slideout. ([#429](https://github.com/craftcms/ckeditor/pull/429))

## 4.11.3 - 2026-03-05

- Fixed an error that could occur if a CKEditor field’s value was instantiated without a known site ID. ([#500](https://github.com/craftcms/ckeditor/issues/500))

## 4.11.2 - 2026-03-02

- Fixed an error that could occur when creating a nested entry. ([#505](https://github.com/craftcms/ckeditor/issues/505))
- Fixed a bug where `&nbps;` briefly appeared below the editor on page load, if the “Show word count” setting was enabled. ([#507](https://github.com/craftcms/ckeditor/issues/507))

## 4.11.1 - 2026-02-18

- Fixed a bug where CKEditor field values weren’t always getting propagated to other sites (with duplicated nested entries) when creating a new element. ([#479](https://github.com/craftcms/ckeditor/pull/479))
- Fixed styling issues on CKEditor config edit screens. ([#494](https://github.com/craftcms/ckeditor/pull/494))

## 4.11.0 - 2025-11-19

- Statically-rendered CKEditor fields are now shown in read-only mode. ([#466](https://github.com/craftcms/ckeditor/pull/466))
- Fixed a bug where `reversed` attributes were being removed from `<ol>` elements by HTML Purifier. ([#463](https://github.com/craftcms/ckeditor/issues/463))
- Fixed a bug where custom heading level configs weren’t always respected. ([#470](https://github.com/craftcms/ckeditor/pull/470))
- Fixed a bug where selected heading levels weren’t always allowed within CKEditor fields. ([#470](https://github.com/craftcms/ckeditor/pull/470))
- Fixed a bug where soft-deleted nested Matrix entries were getting restored by the `convert/matrix` command. ([#468](https://github.com/craftcms/ckeditor/issues/468))

## 4.10.1 - 2025-08-18

- Fixed a bug where heading levels specified via `heading.options` were being ignored if their corresponding checkbox wasn’t checked. ([#456](https://github.com/craftcms/ckeditor/issues/456))

## 4.10.0 - 2025-08-12

- Added support for cross-site field value copying. ([#450](https://github.com/craftcms/ckeditor/pull/450))
- Fixed a bug where the CKEditor toolbar overflow menu could be cut off within Live Preview. ([#417](https://github.com/craftcms/ckeditor/issues/417))
- Fixed a bug where the Field Limit setting was treating multibyte characters as multiple characters. ([#441](https://github.com/craftcms/ckeditor/issues/441))
- Fixed a bug where the `ckeditor/convert` command wasn’t fully converting all Redactor fields within nested field contexts. ([#432](https://github.com/craftcms/ckeditor/issues/432))
- Fixed a JavaScript error that occurred if a CKEditor field wasn’t configured with any link options. ([#435](https://github.com/craftcms/ckeditor/issues/435))
- Fixed a bug where the `heading.options` CKEditor config option was overriding the available heading levels defined by the “Heading Levels” setting. ([#431](https://github.com/craftcms/ckeditor/issues/431))
- Fixed a bug where new paragraphs were getting inserted automatically after newly-added nested entries. ([#416](https://github.com/craftcms/ckeditor/issues/416))
- Fixed a JavaScript error that occurred when saving a nested entry, for an owner element that didn’t use the new element editor (like global sets). ([#419](https://github.com/craftcms/ckeditor/issues/419))
- Fixed a bug where entry type toolbar buttons didn’t always meet minimum contrast requirements. ([#424](https://github.com/craftcms/ckeditor/pull/424))

## 4.9.0 - 2025-05-23

- Added the “Parse embeds” field setting. ([#409](https://github.com/craftcms/ckeditor/pull/409))
- Added the “Show toolbar buttons for entry types with icons” field settings. ([#413](https://github.com/craftcms/ckeditor/pull/413))
- Fixed an error that occurred when copy/pasting a nested entry from a top-level element’s CKEditor field into a nested element’s CKEditor field. ([#408](https://github.com/craftcms/ckeditor/issues/408))
- Fixed an error that could occur when generating a GraphQL introspection schema, if a CKEditor field’s GraphQL Mode setting was set to “Full data”. ([#414](https://github.com/craftcms/ckeditor/issues/414))

## 4.8.0 - 2025-04-30

- Added the “Field Limit” field setting, which can be set to a character limit or word limit. ([#384](https://github.com/craftcms/ckeditor/pull/384))
- Added the “GraphQL Mode” field setting. ([#403](https://github.com/craftcms/ckeditor/pull/403))
- Editor toolbars now have dedicated nested entry creation buttons, for entry types that have icons. Any entry types that don’t have an icon are now grouped into a “+” menu. ([#404](https://github.com/craftcms/ckeditor/pull/404))
- Improved the styling of CKEditor fields. ([craftcms/cms#17164](https://github.com/craftcms/cms/discussions/17164))
- The “Anchors” CKEditor plugin has been replaced with CKEditor’s new built-in [Bookmarks](https://ckeditor.com/docs/ckeditor5/latest/features/bookmarks.html) plugin. ([#397](https://github.com/craftcms/ckeditor/pull/397))
- Removed the “‘New’ Button Label” field setting. ([#404](https://github.com/craftcms/ckeditor/pull/404))
- Updated CKEditor 5 to 45.0.0. ([#397](https://github.com/craftcms/ckeditor/pull/397))
- Added `craft\ckeditor\Field::$characterLimit`.
- Added `craft\ckeditor\Field::$fullGraphqlData`.
- Added `craft\ckeditor\data\FieldData::getEntries()`.
- Added `craft\ckeditor\data\Markup::getMarkdown()`.
- Added `craft\ckeditor\data\Markup::getPlainText()`.
- Added `craft\ckeditor\gql\CkeditorData`.
- Added `craft\ckeditor\gql\CkeditorMarkup`.
- Added `craft\ckeditor\gql\Generator`.
- Fixed a bug where it wasn’t easily possible to drag a toolbar button to the last position in the toolbar, if that meant wrapping the buttons to a new row.
- Fixed a JavaScript error that could prevent the toolbar configurator from loading, when editing a CKEditor config within a slideout. ([#401](https://github.com/craftcms/ckeditor/pull/401))

## 4.7.0 - 2025-04-21

- Nested entry cards no longer have edit buttons within their toolbars, or hyperlink their titles. ([#387](https://github.com/craftcms/ckeditor/pull/387))
- JavaScript-based CKEditor configs can now access the CKEditor instance via an `instance` variable. ([#385](https://github.com/craftcms/ckeditor/pull/385))
- Fixed a bug where expanded toolbar menus could be masked by a subsequent CKEditor field’s toolbar. ([#376](https://github.com/craftcms/ckeditor/issues/376))
- Fixed a bug where back-end word limit validation wasn’t handling multiple words separated only by HTML tags properly. ([#383](https://github.com/craftcms/ckeditor/pull/383))
- Fixed a bug where focus wasn’t getting handled properly when closing nested entry slideouts. ([#388](https://github.com/craftcms/ckeditor/issues/388))
- Fixed a bug where CKEditor fields were inheriting the text color from Matrix field blocks. ([#390](https://github.com/craftcms/ckeditor/issues/390))

## 4.6.0 - 2025-02-18

- Added the ability to override entry type names and handles for CKEditor fields. ([#369](https://github.com/craftcms/ckeditor/discussions/369))
- CKEditor fields now show provisional drafts for nested entries when previewing an owner element. ([#340](https://github.com/craftcms/ckeditor/pull/340))
- Fixed an error that occurred if the “Who should see the ‘Source’ button?” field setting was totally blank. ([#359](https://github.com/craftcms/ckeditor/issues/359))

## 4.5.0 - 2025-01-23

- CKEditor now requires Craft CMS 5.6+.
- Added support for viewing CKEditor settings when `allowAdminChanges` is disabled. ([#358](https://github.com/craftcms/ckeditor/pull/358))
- CKEditor fields no longer have extra bottom padding, and the CKEditor logo is now displayed over the bottom border. ([#252](https://github.com/craftcms/ckeditor/pull/252))
- Added the ability to show the “Source” button for specific user groups. ([#318](https://github.com/craftcms/ckeditor/pull/318))
- Added `craft\ckeditor\Field::$sourceEditingGroups`.
- Deprecated `craft\ckeditor\Field::$enableSourceEditingForNonAdmins`.
- Updated CKEditor 5 to 44.0.0.
- Fixed a bug where toolbar menus weren’t usable within slideouts. ([#345](https://github.com/craftcms/ckeditor/issues/345))
- Fixed a bug where “Edit entry” buttons were only partially translated. ([#337](https://github.com/craftcms/ckeditor/issues/337))
- Fixed a bug where copying and pasting nested entries wasn’t working on non-primary sites. ([#315](https://github.com/craftcms/ckeditor/issues/315))
- Fixed an error that could occur when editing nested entries on newly-created provisional drafts. ([#339](https://github.com/craftcms/ckeditor/pull/339))
- Fixed an error that occurred when editing a CKEditor field, if its CKEditor config had been deleted. ([#344](https://github.com/craftcms/ckeditor/issues/344))

## 4.4.0 - 2024-11-12

- When saving a nested entry within a CKEditor field, the changes are now saved to a draft of the owner element, rather than published immediately. ([craftcms/cms#16002](https://github.com/craftcms/cms/pull/16002), [#308](https://github.com/craftcms/ckeditor/pull/308))

## 4.3.1 - 2024-10-20

- Fixed a bug where sticky toolbars weren’t positioned correctly.

## 4.3.0 - 2024-10-19

- Image toolbars now include an “Edit Image” button. ([#253](https://github.com/craftcms/ckeditor/issues/253))
- The `ckeditor/convert/redactor` command now ensures that it’s being run interactively.
- CKEditor container divs now have `data-config` attributes, set to the CKEditor config’s handle. ([#284](https://github.com/craftcms/ckeditor/issues/284))
- Fixed a bug where page breaks were being lost.
- Fixed a bug where menus within overflown toolbar items weren’t fully visible. ([#286](https://github.com/craftcms/ckeditor/issues/286))
- Fixed an error that occurred when editing a nested entry, if it didn’t exist in the primary site. ([#295](https://github.com/craftcms/ckeditor/issues/295))

## 4.2.0 - 2024-08-15

- CKEditor now requires Craft CMS 5.3+.
- Added the `ckeditor/convert/matrix` command. ([#234](https://github.com/craftcms/ckeditor/pull/234))
- CKEditor fields can now be merged together. ([#277](https://github.com/craftcms/ckeditor/pull/277))
- CKEditor configs created via the `ckeditor/convert` command now allow modifying HTML attributes, classes, and styles within the source view, if the Redactor config included the `html` button. ([#264](https://github.com/craftcms/ckeditor/pull/264), [#263](https://github.com/craftcms/ckeditor/issues/263))
- Added `craft\ckeditor\migrations\BaseConvertMatrixContentMigration`.
- Fixed a bug where CKEditor fields’ search keywords were including nested entries’ rendered partial templates rather than nested entries’ search keywords.
- Fixed a bug where nested entries weren’t always getting propagated correctly. ([#254](https://github.com/craftcms/ckeditor/issues/254))
- Fixed a bug where code blocks created by a Redactor field only had `<pre>` tags with no `<code>` tags inside them. ([#258](https://github.com/craftcms/ckeditor/issues/258))
- Fixed a bug where dropdown menus didn’t have a maximum height. ([#268](https://github.com/craftcms/ckeditor/issues/268))
- Fixed a bug where word counts weren’t handling unicode characters correctly. ([#275](https://github.com/craftcms/ckeditor/issues/275))

## 4.1.0 - 2024-06-12

- Entry cards now display provisional changes, with an “Edited” label.
- It’s now possible to loop over CKEditor field values from templates, which will split the value into chunks representing HTML markup and nested entry entries. ([#241](https://github.com/craftcms/ckeditor/pull/241))
- It’s now possible to copy/paste nested entries across CKEditor fields, as long as the entry type is allowed. ([#237](https://github.com/craftcms/ckeditor/discussions/237))
- Added `craft\ckeditor\events\ModifyConfigEvent::$toolbar`. ([#233](https://github.com/craftcms/ckeditor/pull/233))
- CKEditor now requires Craft CMS 5.2+.
- Fixed a bug where nested entry edit pages could have a “Delete for site” action.
- Fixed a bug where disabled nested entries were getting rendered on the front end. ([#246](https://github.com/craftcms/ckeditor/issues/246))
- Fixed a bug where disabled nested entries could get deleted.

## 4.0.6 - 2024-05-15

- Fixed a bug where newly-created nested entries were getting soft-deleted. ([#229](https://github.com/craftcms/ckeditor/issues/229))

## 4.0.5 - 2024-05-14

- Fixed a bug where nested entries weren’t visible when viewing revisions. ([#227](https://github.com/craftcms/ckeditor/issues/227))
- Fixed a bug where nested entry cards were getting rendered after page load. ([#221](https://github.com/craftcms/ckeditor/discussions/221))
- Fixed a bug where nested entry cards were getting labelled as invalid, for newly-created, then deleted, then restored entries. ([#224](https://github.com/craftcms/ckeditor/issues/224), [#228](https://github.com/craftcms/ckeditor/pull/228))
- Fixed a bug where deleting and restoring an existing nested entry wouldn’t restore the entry’s ownership data. ([#228](https://github.com/craftcms/ckeditor/pull/228))
- Fixed a bug where soft-deleted entries weren’t getting rendered on front-end preview requests. ([#223](https://github.com/craftcms/ckeditor/pull/223))

## 4.0.4 - 2024-04-25

- Fixed a bug where front-end links included element reference URL fragments. ([#197](https://github.com/craftcms/ckeditor/issues/197))
- Fixed a bug where `resave` commands would replace nested entries with their rendered output in stored CKEditor field values. ([#211](https://github.com/craftcms/ckeditor/issues/211))

## 4.0.3 - 2024-03-28

- Fixed a bug where the `ckeditor/convert` command wasn’t checking for and removing the old `configFile` Redactor setting. ([#199](https://github.com/craftcms/ckeditor/issues/199))

## 4.0.2 - 2024-03-19

- Fixed a bug where the “Insert image” toolbar button wasn’t available when editing CKEditor configs. ([#195](https://github.com/craftcms/ckeditor/issues/195))

## 4.0.1 - 2024-03-15

- Fixed an error that could occur when editing an entry with nested CKEditor entries that used a soft-deleted entry type. ([#191](https://github.com/craftcms/ckeditor/issues/191))
- Fixed a bug where revisions weren’t getting created for the owner element, when CKEditor fields were edited. ([#194](https://github.com/craftcms/ckeditor/pull/194))

## 4.0.0 - 2024-03-14

- CKEditor now requires Craft CMS 5.0.0-beta.7 or later.
- Added the ability to embed nested entries within CKEditor fields.
- Added the “Entry Types” field setting.
- Added the “‘New’ Button Label” field setting. ([#159](https://github.com/craftcms/ckeditor/discussions/159))
- It’s now possible to edit the selected CKEditor config from field settings.
- The CKEditor inspector is now shown for admin users, if a `CRAFT_SHOW_CKEDITOR_INSPECTOR` environment variable is set to `true`.
- Added `craft\ckeditor\Field::entryManager()`.

## 3.8.0 - 2024-02-21

- Added support for creating anchor links. ([#169](https://github.com/craftcms/ckeditor/discussions/169))
- Improved accessibility for screen readers. ([#74](https://github.com/craftcms/ckeditor/issues/74), [#166](https://github.com/craftcms/ckeditor/pull/166))
- Fixed a bug where resized images weren’t getting updated `width` and `height` attributes. ([#165](https://github.com/craftcms/ckeditor/pull/165))
- Fixed JavaScript warnings. ([#168](https://github.com/craftcms/ckeditor/issues/168), [#171](https://github.com/craftcms/ckeditor/pull/171))

## 3.7.3 - 2024-02-08

- Fixed a JavaScript error. ([#161](https://github.com/craftcms/ckeditor/issues/161))

## 3.7.2 - 2024-02-07

- Added the `IndentBlock` CKEditor plugin, enabling the “Increase indent” and “Decrease indent” buttons to work on headings and paragraphs. ([#156](https://github.com/craftcms/ckeditor/pull/156))

## 3.7.1 - 2024-02-01

- Fixed a JavaScript error.

## 3.7.0 - 2024-02-01

- Link element selector modals now include custom sources. ([#139](https://github.com/craftcms/ckeditor/issues/139))
- Updated CKEditor 5 to 41.0.0. ([#141](https://github.com/craftcms/ckeditor/issues/141), [#148](https://github.com/craftcms/ckeditor/pull/148))
- Added the `RemoveFormat` CKEditor plugin. ([#143](https://github.com/craftcms/ckeditor/issues/143))
- Added the `TodoDocumentList` CKEditor plugin. ([#148](https://github.com/craftcms/ckeditor/pull/148))
- Removed the `List`, `ListProperties`, and `TodoList` CKEditor plugins. ([#148](https://github.com/craftcms/ckeditor/pull/148))
- CKEditor fields now get a `not-allowed` cursor when viewing entry revisions. ([#142](https://github.com/craftcms/ckeditor/pull/142))
- Fixed a bug where the CKEditor config-creation slideout could keep reappearing if canceled. ([#138](https://github.com/craftcms/ckeditor/pull/138))
- Fixed a conflict with `nystudio107/craft-code-editor` 1.0.14 and 1.0.15. ([#150](https://github.com/craftcms/ckeditor/issues/150))

## 3.6.0 - 2023-09-13

- CKEditor is now released under the GPL-3.0 license.
- HTML Purifier is now configured to allow `style` attributes on `<ol>` and `<ul>` tags, when bulleted/numbered lists are allowed. ([#136](https://github.com/craftcms/ckeditor/issues/136))
- Updated CKEditor 5 to 39.0.2.

## 3.5.1 - 2023-08-29

- Fixed a bug where CKEditor inputs weren’t getting any padding within slideouts. ([#126](https://github.com/craftcms/ckeditor/issues/126))
- Fixed a bug where the image transform menu wasn’t visible if only one transform was selected for the field. ([#131](https://github.com/craftcms/ckeditor/issues/131))

## 3.5.0 - 2023-08-22

- CKEditor now requires Craft 4.5.0 or later.
- Added the “Word Limit” field setting. ([#107](https://github.com/craftcms/ckeditor/issues/107))
- Added the “List Plugin” CKEditor config setting. ([#112](https://github.com/craftcms/ckeditor/issues/112), [#122](https://github.com/craftcms/ckeditor/pull/122))
- Added the [Text part language](https://ckeditor.com/docs/ckeditor5/latest/features/language.html) feature.
- Added keyboard shortcuts for switching the heading type for a given block. ([#106](https://github.com/craftcms/ckeditor/issues/106), [#116](https://github.com/craftcms/ckeditor/pull/116))
- CKEditor config edit pages now have a “Save and continue editing” alternative submit action, and the <kbd>Command</kbd>/<kbd>Ctrl</kbd> + <kbd>S</kbd> keyboard shortcut now redirects back to the edit page. ([#108](https://github.com/craftcms/ckeditor/discussions/108))
- CKEditor config edit pages now have a “Save as a new config” alternative submit action. ([#110](https://github.com/craftcms/ckeditor/discussions/110))
- The `ckeditor/convert` action will now find and convert `craft\fields\MissingField` instances that were meant to be Redactor fields.
- CKEditor fields with the “Insert table” button now include the `TableProperties` and `TableCellProperties` plugins. ([#103](https://github.com/craftcms/ckeditor/issues/103), [#115](https://github.com/craftcms/ckeditor/discussions/115))
- Norwegian Bokmål and Nynorsk both now load the main Norwegian (no) UI translations. ([#113](https://github.com/craftcms/ckeditor/issues/113))
- Added support for setting the [`toolbar.shouldNotGroupWhenFull`](https://ckeditor.com/docs/ckeditor5/latest/api/module_core_editor_editorconfig-ToolbarConfig.html#member-shouldNotGroupWhenFull) CKEditor config option. ([#124](https://github.com/craftcms/ckeditor/discussions/124))
- The `Attr.AllowedFrameTargets` and `Attr.AllowedRel` HTML Purifier config settings are now automatically set based on the CKEditor `link` configuration. ([#79](https://github.com/craftcms/ckeditor/issues/79))
- `input[type=checkbox]` is now automatically added to the HTML Purifier definition, for editors that include the To-do List button. ([#121](https://github.com/craftcms/ckeditor/pull/121))
- Added `craft\ckeditor\Plugin::registerCkeditorPackage()`.
- Deprecated `craft\ckeditor\web\assets\ckeditor\CkeditorAsset::EVENT_PUBLISH`.
- Fixed a bug where could get marked as dirty when focussed, without making any changes. ([#90](https://github.com/craftcms/ckeditor/issues/90))
- Fixed a bug where the Norwegian Nynorsk UI translations weren’t working. ([#113](https://github.com/craftcms/ckeditor/issues/113))
- Updated CKEditor 5 to 39.0.1.

## 3.4.0 - 2023-05-16

- Added the ability to change an image’s transform. ([#94](https://github.com/craftcms/ckeditor/discussions/94))
- Added support for [registering additional CKEditor plugins](https://github.com/craftcms/ckeditor#adding-ckeditor-plugins). ([#97](https://github.com/craftcms/ckeditor/pull/97))
- CKEditor configs generated from Redactor fields no longer set `link.addTargetToExternalLinks = true` for Redactor fields that had `linkNewTab` enabled. ([#98](https://github.com/craftcms/ckeditor/issues/98))
- Image and media markup defined by Redactor fields now gets updated to be consistent with how CKEditor likes it. ([#96](https://github.com/craftcms/ckeditor/issues/96), [#100](https://github.com/craftcms/ckeditor/pull/100))
- Fixed a JavaScript error that occurred if there were no sections, category groups, or volumes.
- Fixed a bug where inserted images were missing their ref tag hashes, if no transform was selected and the field was configured with a default transform.
- Added `craft\ckeditor\web\assets\BaseCkeditorPackageAsset`.
- Added `craft\ckeditor\web\assets\ckeditor\CkeditorAsset::EVENT_PUBLISH`.
- Updated CKEditor 5 to 37.1.0.

## 3.3.0 - 2023-05-02

- Added the “Show the ‘Source’ button for non-admin users?” field setting. ([#82](https://github.com/craftcms/ckeditor/issues/82))
- Link dropdowns now include an “Insert link” option. ([#78](https://github.com/craftcms/ckeditor/discussions/78))
- Link edit forms now include a site selection dropdown, when the URL contains a localizable element’s reference tag. ([#89](https://github.com/craftcms/ckeditor/discussions/89))
- Tables now show a toolbar with row, column, and cell-merging controls. ([#81](https://github.com/craftcms/ckeditor/issues/81))
- Improved the styling of code blocks’ language labels.
- Fixed a bug where fields with `<br>` tags and non-breaking spaces would get marked as dirty without making any changes. ([#85](https://github.com/craftcms/ckeditor/issues/85), [#90](https://github.com/craftcms/ckeditor/issues/90))
- Fixed a bug where changes in Source mode weren’t getting saved, unless Source mode was deactivated. ([#84](https://github.com/craftcms/ckeditor/issues/84))

## 3.2.1 - 2023-04-23

- Fixed an error that occurred when a CKEditor field was used in Quick Post widgets.

## 3.2.0 - 2023-04-19

- Added the “Show word count” field setting. ([#75](https://github.com/craftcms/ckeditor/issues/75))
- Added the [Font](https://ckeditor.com/docs/ckeditor5/latest/features/font.html#configuring-the-font-size-feature) CKEditor plugin, which provides “Font Size” “Font Family”, “Font Color”, and “Font Background Color” toolbar buttons.
- Ordered/unordered list buttons now include [additional options](https://ckeditor.com/docs/ckeditor5/latest/features/lists/lists.html#list-properties).
- Config options are now automatically updated when “Heading”, “Style”, “Alignment”, and “Font Size” buttons are added/removed in the toolbar. ([#73](https://github.com/craftcms/ckeditor/pull/73))
- Fixed a bug where unordered lists weren’t padded. ([#72](https://github.com/craftcms/ckeditor/issues/72))

## 3.1.0 - 2023-04-17

- Added the “Heading Levels” CKEditor config setting.
- Added the `ckeditor/convert` command, for converting Redactor fields/configs to CKEditor. ([#68](https://github.com/craftcms/ckeditor/pull/68))
- “Config Options” settings can now be entered as JSON, with autocompletion and automatic JavaScript-to-JSON reformatting on paste. ([#66](https://github.com/craftcms/ckeditor/pull/66), [#67](https://github.com/craftcms/ckeditor/pull/67))
- The `placeholder` config option now gets translated, when the config options are defined as JSON.
- Images now have caption and alternative text toolbar items by default.
- CKEditor instances no longer support editing features that aren’t explicitly allowed via toolbar items. ([#65](https://github.com/craftcms/ckeditor/discussions/65))
- Added `craft\ckeditor\events\ModifyConfigEvent`.
- Added `craft\ckeditor\Field::EVENT_MODIFY_CONFIG`. ([#70](https://github.com/craftcms/ckeditor/discussions/70))
- Fixed a bug where editor toolbars would overlap the control panel header when scrolling.
- Fixed a bug where the editor UI wasn’t getting translated.

## 3.0.0 - 2023-04-12

> **Warning**
> This is a major overhaul of the plugin. Your existing CKEditor fields and content will remain in-tact, however you’ll need to reconfigure your fields with a new CKEditor Config.

- CKEditor 5 now comes bundled with the plugin.
- Dropped support for CKEditor 4 and custom builds.
- Added globally-managed CKEditor configurations, featuring drag-n-drop toolbars, and inputs for defining custom config options and CSS styles.
- Added the ability to create links to entries, categories, and assets.
- Added the ability to insert asset images, optionally with a transform pre-applied.
- The “Available Volumes”, “Available Transforms”, “Default Transform”, “Show unpermitted volumes”, and “Show unpermitted files” field settings are now supported for CKEditor 5.
- Removed the “Initialization Code” field setting.
- Added `craft\ckeditor\Field::EVENT_DEFINE_LINK_OPTIONS`.
- Added `craft\ckeditor\events\DefineLinkOptionsEvent`.
- Removed `craft\ckeditor\events\ModifyPurifierConfigEvent`.

## 2.2.0 - 2023-01-04
- CKEditor now requires Craft CMS 4.3.6 or later.
- Fixed a bug where CKEditor 4 stopped working when used within a Matrix block, if the block was moved to a new position. ([#23](https://github.com/craftcms/ckeditor/issues/23))
- Fixed a bug where changes made in source mode weren’t saved unless additional changes were made in WYSIWYG mode afterward. ([#34](https://github.com/craftcms/ckeditor/pull/56))

## 2.1.0 - 2022-12-16
- Added RTL language support. ([#33](https://github.com/craftcms/ckeditor/issues/33), [#55](https://github.com/craftcms/ckeditor/pull/55))
- Fixed a bug where it wasn’t possible to browse files. ([#45](https://github.com/craftcms/ckeditor/issues/45))

## 2.0.0 - 2022-05-03

### Added
- Added Craft 4 compatibility

## 1.5.0 - 2023-01-04
- CKEditor now requires Craft CMS 3.7.63 or later.
- Fixed a bug where CKEditor 4 stopped working when used within a Matrix block, if the block was moved to a new position. ([#23](https://github.com/craftcms/ckeditor/issues/23))
- Fixed a bug where changes made in source mode weren’t saved unless additional changes were made in WYSIWYG mode afterward. ([#34](https://github.com/craftcms/ckeditor/pull/56))

## 1.4.0 - 2022-12-16
- Added RTL language support. ([#33](https://github.com/craftcms/ckeditor/issues/33), [#55](https://github.com/craftcms/ckeditor/pull/55))

## 1.3.0 - 2022-02-11

### Changed
- Static element URLs that contain query string parameters are no longer converted to reference tags.

### Deprecated
- Deprecated `craft\ckeditor\events\ModifyPurifierConfigEvent`. `craft\htmlfield\events\ModifyPurifierConfigEvent` should be used instead.

### Fixed
- Fixed a bug where reference tags weren’t getting parsed on the front end.

## 1.2.1 - 2022-02-10

### Fixed
- Fixed an error that occurred if Redactor wasn’t also installed.

## 1.2.0 - 2022-02-08

### Added
- Added support for CKEditor 4’s [file manager integration](https://ckeditor.com/docs/ckeditor4/latest/guide/dev_file_browse_upload.html). ([#11](https://github.com/craftcms/ckeditor/issues/11))
- Added the “Show unpermitted volumes” field setting (CKEditor 4 only).
- Added the “Available unpermitted files” field setting (CKEditor 4 only).
- Added the “Available Volumes” field setting (CKEditor 4 only).
- Added the “Available Transforms” field setting (CKEditor 4 only).
- Added the “Default Transform” field setting (CKEditor 4 only).
- CKEditor fields now convert static element URLs to reference tags on save.

### Changed
- CKEditor now requires Craft 3.7.31 or later.
- The “Initialization Code” field setting now auto-expands its height to fit the contents.
- Custom initialization code can now reference `language`, `filebrowserBrowseUrl`, and `filebrowserImageBrowseUrl` constants, which are predefined.
- It’s now possible to include SVG images within field values, without them being removed by HTML Purifier. They will be sanitized with SVG Sanitizer instead.
- CKEditor 5 32.0.0 is now used by default, if a custom CKEditor Build URL hasn’t been set.

## 1.1.2 - 2021-05-01

### Changed
- Fixed a bug where privacy-enhanced YouTube video embeds were getting stripped out by HTML Purifier. ([craftcms/redactor#312](https://github.com/craftcms/redactor/issues/312))

## 1.1.1 - 2021-04-16

### Changed
- Improved content styles.

## 1.1.0 - 2021-04-16

### Added
- Added support for the “Inline” and “Balloon” CKEditor 5 distributions.

### Changed
- Improved the focussed editor styling.

## 1.0.0.1 - 2021-04-16

### Fixed
- Fixed a PHP error that occurred when saving CKEditor fields.

## 1.0.0 - 2021-04-16

### Added
- Added partial support for CKEditor 4.
- Added the “CKEditor Build URL” plugin setting, making it possible to customize which CKEditor build is used.
- Added the “Initialization Code” field setting, making it possible to take control over the editor initialization and configuration.
- Added `craft\ckeditor\Field::EVENT_MODIFY_PURIFIER_CONFIG`, which makes it possible to modify the HTML Purifier config at runtime.

### Changed
- The plugin now requires Craft 3.6 or later.
- CKEditor 5 (27.0.0, “classic” build) is now used by default.
- The default HTML Purifier config now allows video embeds from YouTube and Vimeo.

## 1.0.0-beta.3 - 2020-03-27

### Changed
- CKEditor fields’ default HTML Purifier config now allows `id` attributes. ([craftcms/redactor#82](https://github.com/craftcms/redactor/issues/82))

### Fixed
- Fixed a bug where content changes weren’t getting saved in Craft 3.4. ([#22](https://github.com/craftcms/ckeditor/issues/22))
- Fixed a deprecation error. ([#17](https://github.com/craftcms/ckeditor/issues/17))
- Fixed a bug where an empty CKEditor field would return some HTML content.

## 1.0.0-beta.2 - 2018-01-15

### Changed
- Improved the field content legibility.

### Fixed
- Fixed a bug where lists were’t getting indented, and were missing their bullets/numerals. ([#1](https://github.com/craftcms/ckeditor/issues/1))

## 1.0.0-beta.1 - 2017-12-04

Initial release.

---
name: upgrading-ckeditor
description: Upgrades the bundled CKEditor 5 (the ckeditor5 npm package) in the craftcms/ckeditor plugin, and keeps the plugin's CKEditor integration in sync with it, including the registered plugins and toolbar items and the Config Options JSON schema in CkeditorConfigSchema. Use when bumping CKEditor, when adding a CKEditor plugin or toolbar item to the field, or when the Config Options autocomplete or validation is missing or rejects an option.
---

# Upgrading CKEditor

The field loads CKEditor's browser build from `src/web/assets/ckeditor/dist/lib`, and several parts of the plugin mirror what that build offers: the registered plugins and toolbar items, the Config Options JSON schema, and the Craft plugins that extend CKEditor classes. Each must be checked against the new version, or the plugin silently drifts from CKEditor.

## Steps

1. Raise the `ckeditor5` floor in `package.json` to the new version and run `npm install`. Raise `@ckeditor/ckeditor5-dev-translations` and `@ckeditor/ckeditor5-inspector` too when CKEditor's release notes require it.
2. Rebuild from a clean `dist/lib`, since `cp -r` nests directories into an existing one:

   ```sh
   rm -rf src/web/assets/ckeditor/dist/lib && npm run build
   ```

   `git status` must not show `dist/lib/browser/` or `dist/lib/translations/translations/`.
3. Read CKEditor's changelog between the two versions, including every major release's breaking changes. Look for new or renamed plugins and toolbar items, new, renamed, or retyped config options, changes to the classes listed in "Code that builds on CKEditor internals" below, and CSS changes to anything `src/web/assets/ckeditor/src/ckeditor5-craftcms.css` overrides, such as `--ck-*` custom properties and class names.
4. Register any CKEditor plugin the field should now offer in `src/helpers/CkeditorConfig.php`: add it to `$pluginsByPackage['ckeditor5']`, map it to its buttons in `$pluginButtonMap` so it only loads when the toolbar uses it, and add its buttons to `$toolbarItems`. The toolbar builder gets each button's icon and label from CKEditor, so it needs no other change. Remove or rename plugins CKEditor dropped or renamed.
5. Update the Config Options schema, as `reference/config-schema.md` describes. Read it on every upgrade, and whenever step 4 registers a plugin.
6. Run `vendor/bin/codecept run`, then in a Craft install with the rebuilt plugin, open a CKEditor field's settings and an entry with a CKEditor field, and check that the toolbar builder lists every button and that the editor, nested entries, links, and images work.
7. Add a changelog entry in the repo's usual form, such as `- Updated CKEditor to 48.6.0.`, and commit the rebuilt `dist/` files with the source changes.

On 6.x, the same work uses 6.x paths, and the 6.x version of this skill adds steps for CKEditor's CSS.

## Code that builds on CKEditor internals

These Craft plugins extend CKEditor classes or reach into their private members. Check each against the new version's source in `node_modules/@ckeditor/`:

- `src/web/assets/ckeditor/src/link/linkui.js`: `CraftLinkUI` adds views to `LinkUI`'s form and reorders its focus through private members such as `formView._focusables` and `_unboundChildren`, and reads `propertiesView` and `linkProviderItemsView`. Private members can change in any release.
- `src/web/assets/ckeditor/src/image/imageinsert/imageinsertui.js` and `image/imagealt/imagetextalternativeui.js`: `CraftImageInsertUI` and `CraftImageTextAlternativeUI` subclass `ImageInsertUI` and `ImageTextAlternativeUI` and override their methods, so check those methods' signatures and what they register.
- `src/web/assets/ckeditor/src/entries/entriesui.js`: uses `WidgetToolbarRepository` for the nested entry toolbar.
- `src/web/assets/ckeditor/src/ckeditor5-craftcms.js`: creates the `ClassicEditor`, and handles clipboard input through `ClipboardPipeline` events.
- `src/Field.php`: removes `MediaEmbedToolbar` to work around ckeditor/ckeditor5#9824. Check whether a newer version fixed it.

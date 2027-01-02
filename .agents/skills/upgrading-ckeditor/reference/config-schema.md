# Keeping the Config Options schema in sync

The Config Options setting in a CKEditor field's settings uses a JSON schema for autocomplete and validation. `CkeditorConfigSchema::interfaces()` defines it by hand, so it drifts from CKEditor whenever CKEditor adds, renames, or retypes an option. A wrong type shows up as an error marker on valid config, and a missing option gets no autocomplete. Review it on every CKEditor upgrade, and whenever the plugin loads a new CKEditor plugin.

Paths differ by branch:

- 5.x: `src/helpers/CkeditorConfigSchema.php`, `src/helpers/CkeditorConfig.php`, and `tests/unit/CkeditorConfigSchemaTest.php` (Codeception).
- 6.x: `src/Support/CkeditorConfigSchema.php`, `src/Support/CkeditorConfig.php`, and `tests/Unit/CkeditorConfigSchemaTest.php` (Pest).

Keep `interfaces()` identical on both branches, and make the same schema change on each, as paired PRs. Compare them with:

```sh
diff <(git show origin/5.x:src/helpers/CkeditorConfigSchema.php | sed -n '/function interfaces/,/function create/p') \
     <(git show origin/6.x:src/Support/CkeditorConfigSchema.php | sed -n '/function interfaces/,/function create/p')
```

## Which options belong in the schema

Describe an option only when all of these hold:

- A plugin the field loads reads it. The loaded plugins are `CkeditorConfig::$pluginsByPackage['ckeditor5']`, minus what `Field` removes, such as `MediaEmbedToolbar`. Leave out options for plugins the field doesn't load, such as `ImageResize`, `MediaEmbedStyle`, `TableLayout`, or `TableScroll`, until the plugin is registered.
- JSON can express it. Leave out options that take functions, regular expressions, DOM elements, or plugin classes, such as `link.decorators` with `mode: "automatic"`, `mediaEmbed.providers`, or `wordCount.onUpdate`. Only the JSON editor uses the schema.
- The field doesn't overwrite it. `Field` replaces `toolbar.items` with the field's toolbar, so the schema leaves out `toolbar.items` and keeps `toolbar.removeItems`.

`Field` merges the field's base config with the custom config one level deep, so a custom top-level option such as `table` or `image` replaces the field's default for that option. Keep that in mind before describing an option that the base config in `Field` sets, such as `ui`.

## Finding what changed

List the options each loaded plugin reads, and compare them with the schema:

```sh
cd node_modules/@ckeditor
for p in alignment bookmark code-block find-and-replace font fullscreen heading html-embed html-support image indent language link list media-embed style table typing word-count; do
  echo "== $p: $(grep -oE "config\.(get|define)\(\s*['\"][a-zA-Z.]+['\"]" ckeditor5-$p/dist/index.js | sed -E "s/.*['\"]([a-zA-Z.]+)['\"]/\1/" | sort -u | tr '\n' ' ')"
done
```

Add a package to the loop when the field loads a plugin from it. For the type of each option, read the package's `dist/*config.d.ts` file, such as `ckeditor5-table/dist/tableconfig.d.ts`, and `ckeditor5-core/dist/editor/editorconfig.d.ts` for top-level options. Strip the doc comments to see the shape:

```sh
perl -0pe 's#/\*.*?\*/##gs; s#\n\s*\n#\n#g' node_modules/@ckeditor/ckeditor5-table/dist/tableconfig.d.ts
```

To see which plugin reads an option, search the package's `dist/index.js` for the `config.get()` call and the `pluginName` of the class around it.

## Gotchas

- The TypeScript types can be narrower than what CKEditor accepts at runtime. `HeadingElementOption.converterPriority` is typed `"low" | "normal" | "high"`, but the priority resolver in `ckeditor5-utils` also accepts `highest`, `lowest`, and numbers, and the heading plugin itself passes a number. When a type looks narrow, check the code that reads the value.
- The types can also be wider than what matters. `heading.options[]` for `model: "paragraph"` is typed with `upcastAlso`, but `HeadingEditing` skips the paragraph option. Describe only options that have an effect.
- Follow type aliases to their definitions. `ColorOption` in `ckeditor5-ui` is a string or an object, so every color palette accepts color names.
- Template literal types such as `` `heading${string}` `` become a `pattern` (`^heading`), with the common values in an `enum` alongside it for autocomplete.
- Every value under `properties` must be a schema array, such as `['type' => 'string']` or `['interface' => 'TableColorConfig']`. A bare string compiles with PHP but makes strict JSON Schema validators reject the whole schema.
- `create()` adds `'type' => 'object'` to every definition without `anyOf`, `oneOf`, `allOf`, `not`, or `enum`. A definition that also accepts a string, such as `ToolbarConfigItem` or `ColorOption`, needs a top-level `anyOf`.
- `MatcherObjectPattern` sets `additionalProperties: false`, because CKEditor ignores unknown keys, and a `htmlSupport.disallow` rule with only an unknown key, such as the legacy `key`, matches every element. Keep it closed when adding properties.
- Give each new definition a `description` linking its API page, such as `https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TableConfig.html`, and keep definitions in alphabetical order.

## Verifying

`CkeditorConfigSchemaTest` validates sample configs with `opis/json-schema`, which Craft installs through `mcp/sdk`. For each option you add or change, add a valid config to the accepted cases, and an invalid one to the rejected cases when the new type can catch a mistake, such as a wrong enum value. Then check that the tests fail with the schema change reverted.

Also validate the field's own base config from `Field` against the schema, in a scratch test, since a schema that flags the field's defaults shows errors to every user.

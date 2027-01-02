<?php

/**
 * @link https://craftcms.com/
 *
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

declare(strict_types=1);

namespace CraftCms\Ckeditor\Support;

use CraftCms\Ckeditor\Field;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;

/**
 * CkeditorConfigOptions helper
 *
 * @author Pixel & Tonic, Inc. <support@pixelandtonic.com>
 *
 * @since 3.0.0
 */
final class CkeditorConfigSchema
{
    private static function interfaces(): array
    {
        return [
            'AlignmentConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_alignment_alignmentconfig-AlignmentConfig.html',
                'properties' => [
                    'options' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['interface' => 'SupportedOption'],
                                [
                                    'type' => 'object',
                                    'properties' => [
                                        'className' => ['type' => 'string'],
                                        'name' => ['interface' => 'SupportedOption'],
                                    ],
                                    'required' => ['className', 'name'],
                                ],
                            ],
                        ],
                    ],
                ],
                'default' => [
                    'options' => ['left', 'right'],
                ],
            ],
            'BookmarkConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_bookmark_bookmarkconfig-BookmarkConfig.html',
                'properties' => [
                    'enableNonEmptyAnchorConversion' => ['type' => 'boolean'],
                    'toolbar' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                ],
            ],
            'ClassList' => [
                'title' => 'Class name or list of class names',
                'anyOf' => [
                    ['type' => 'string'],
                    [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                ],
            ],
            'CodeBlockConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_code-block_codeblockconfig-CodeBlockConfig.html',
                'properties' => [
                    'indentSequence' => ['type' => 'string'],
                    'languages' => [
                        'type' => 'array',
                        'items' => [
                            'interface' => 'CodeBlockLanguageDefinition',
                        ],
                    ],
                ],
                'default' => [
                    'indentSequence' => '  ',
                    'languages' => [
                        ['label' => 'CSS', 'language' => 'css'],
                        ['label' => 'HTML', 'language' => 'html'],
                        ['label' => 'JavaScript', 'language' => 'javascript'],
                        ['label' => 'Twig', 'language' => 'twig'],
                    ],
                ],
            ],
            'CodeBlockLanguageDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_code-block_codeblockconfig-CodeBlockLanguageDefinition.html',
                'properties' => [
                    'class' => ['type' => 'string'],
                    'label' => ['type' => 'string'],
                    'language' => ['type' => 'string'],
                ],
                'required' => ['label', 'language'],
            ],
            'ColorOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_ui_colorgrid_utils-ColorOption.html',
                'anyOf' => [
                    ['type' => 'string'],
                    [
                        'type' => 'object',
                        'properties' => [
                            'color' => ['type' => 'string'],
                            'hasBorder' => ['type' => 'boolean'],
                            'label' => ['type' => 'string'],
                        ],
                        'required' => ['color'],
                    ],
                ],
            ],
            'ColorPickerConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_ui_colorpicker_utils-ColorPickerConfig.html',
                'anyOf' => [
                    ['enum' => [false]],
                    [
                        'type' => 'object',
                        'properties' => [
                            'format' => ['enum' => ['hex', 'rgb', 'hsl', 'hwb', 'lab', 'lch']],
                        ],
                    ],
                ],
            ],
            'EditorConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_core_editor_editorconfig-EditorConfig.html',
                'properties' => [
                    'alignment' => ['interface' => 'AlignmentConfig'],
                    'bookmark' => ['interface' => 'BookmarkConfig'],
                    'codeBlock' => ['interface' => 'CodeBlockConfig'],
                    'findAndReplace' => ['interface' => 'FindAndReplaceConfig'],
                    'fontBackgroundColor' => ['interface' => 'FontColorConfig'],
                    'fontColor' => ['interface' => 'FontColorConfig'],
                    'fontFamily' => ['interface' => 'FontFamilyConfig'],
                    'fontSize' => ['interface' => 'FontSizeConfig'],
                    'fullscreen' => ['interface' => 'FullscreenConfig'],
                    'heading' => ['interface' => 'HeadingConfig'],
                    'htmlEmbed' => ['interface' => 'HtmlEmbedConfig'],
                    'htmlSupport' => ['interface' => 'GeneralHtmlSupportConfig'],
                    'image' => ['interface' => 'ImageConfig'],
                    'indentBlock' => ['interface' => 'IndentBlockConfig'],
                    'language' => [
                        'anyOf' => [
                            ['type' => 'string'],
                            ['interface' => 'LanguageConfig'],
                        ],
                        'default' => [
                            'textPartLanguage' => Field::textPartLanguage(),
                        ],
                    ],
                    'licenseKey' => ['type' => 'string'],
                    'link' => ['interface' => 'LinkConfig'],
                    'list' => ['interface' => 'ListConfig'],
                    'mediaEmbed' => ['interface' => 'MediaEmbedConfig'],
                    'placeholder' => [
                        'type' => 'string',
                        'default' => 'Type some text…',
                    ],
                    'removePlugins' => ['interface' => 'PluginList'],
                    'style' => ['interface' => 'StyleConfig'],
                    'table' => ['interface' => 'TableConfig'],
                    'toolbar' => ['interface' => 'ToolbarConfig'],
                    'typing' => ['interface' => 'TypingConfig'],
                    'wordCount' => ['interface' => 'WordCountConfig'],
                ],
            ],
            'ElementDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_elementdefinition-ElementDefinition.html',
                'anyOf' => [
                    ['type' => 'string'],
                    ['interface' => 'ElementObjectDefinition'],
                ],
            ],
            'ElementObjectDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_elementdefinition-ElementObjectDefinition.html',
                'properties' => [
                    'attributes' => ['type' => 'object'],
                    'classes' => ['interface' => 'ClassList'],
                    'name' => ['type' => 'string'],
                    'priority' => ['type' => 'number'],
                    'styles' => ['type' => 'object'],
                ],
                'required' => ['name'],
            ],
            'FontColorConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_font_fontconfig-FontColorConfig.html#member-columns',
                'properties' => [
                    'colorPicker' => ['interface' => 'ColorPickerConfig'],
                    'colors' => [
                        'type' => 'array',
                        'items' => ['interface' => 'ColorOption'],
                    ],
                    'columns' => ['type' => 'integer'],
                    'documentColors' => ['type' => 'integer'],
                ],
            ],
            'FindAndReplaceConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_find-and-replace_findandreplaceconfig-FindAndReplaceConfig.html',
                'properties' => [
                    'uiType' => ['enum' => ['dialog', 'dropdown']],
                ],
                'default' => [
                    'uiType' => 'dropdown',
                ],
            ],
            'FontFamilyConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_font_fontconfig-FontFamilyConfig.html',
                'properties' => [
                    'options' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['type' => 'string'],
                                ['interface' => 'FontFamilyOption'],
                            ],
                        ],
                    ],
                    'supportAllValues' => ['type' => 'boolean'],
                ],
            ],
            'FontFamilyOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_font_fontconfig-FontFamilyOption.html',
                'properties' => [
                    'model' => ['type' => 'string'],
                    'title' => ['type' => 'string'],
                    'upcastAlso' => [
                        'type' => 'array',
                        'items' => ['interface' => 'MatcherPattern'],
                    ],
                    'view' => ['interface' => 'ElementDefinition'],
                ],
                'required' => ['title'],
            ],
            'FontSizeConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_font_fontconfig-FontSizeConfig.html',
                'properties' => [
                    'options' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['type' => 'string'],
                                ['type' => 'integer'],
                                ['interface' => 'FontSizeOption'],
                            ],
                        ],
                    ],
                    'supportAllValues' => ['type' => 'boolean'],
                ],
                'default' => [
                    'options' => [
                        'tiny',
                        'small',
                        'big',
                        'huge',
                    ],
                ],
            ],
            'FontSizeOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_font_fontconfig-FontSizeOption.html',
                'properties' => [
                    'model' => ['type' => 'string'],
                    'title' => ['type' => 'string'],
                    'upcastAlso' => [
                        'type' => 'array',
                        'items' => ['interface' => 'MatcherPattern'],
                    ],
                    'view' => ['interface' => 'ElementDefinition'],
                ],
                'required' => ['title'],
            ],
            'FullscreenConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_fullscreen_fullscreenconfig-FullscreenConfig.html',
                'properties' => [
                    'menuBar' => [
                        'type' => 'object',
                        'properties' => [
                            'isVisible' => ['type' => 'boolean'],
                        ],
                    ],
                    'toolbar' => [
                        'type' => 'object',
                        'properties' => [
                            'shouldNotGroupWhenFull' => ['type' => 'boolean'],
                        ],
                    ],
                ],
                'default' => [
                    'menuBar' => [
                        'isVisible' => false,
                    ],
                ],
            ],
            'GeneralHtmlSupportConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_html-support_generalhtmlsupportconfig-GeneralHtmlSupportConfig.html',
                'properties' => [
                    'allow' => [
                        'type' => 'array',
                        'items' => ['interface' => 'MatcherObjectPattern'],
                    ],
                    'allowEmpty' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'disallow' => [
                        'type' => 'array',
                        'items' => ['interface' => 'MatcherObjectPattern'],
                    ],
                    'htmlIframeSandbox' => [
                        'anyOf' => [
                            ['type' => 'boolean'],
                            [
                                'type' => 'array',
                                'items' => ['type' => 'string'],
                            ],
                        ],
                    ],
                    'preserveEmptyBlocksInEditingView' => ['type' => 'boolean'],
                ],
            ],
            'HeadingConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_heading_headingconfig-HeadingConfig.html',
                'properties' => [
                    'options' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['interface' => 'HeadingElementOption'],
                                ['interface' => 'HeadingParagraphOption'],
                            ],
                        ],
                    ],
                ],
            ],
            'HeadingElementOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_heading_headingconfig-HeadingElementOption.html',
                'properties' => [
                    'class' => ['type' => 'string'],
                    'converterPriority' => [
                        'anyOf' => [
                            ['enum' => ['highest', 'high', 'normal', 'low', 'lowest']],
                            ['type' => 'number'],
                        ],
                    ],
                    'icon' => ['type' => 'string'],
                    'model' => [
                        'anyOf' => [
                            ['enum' => ['heading1', 'heading2', 'heading3', 'heading4', 'heading5', 'heading6']],
                            ['type' => 'string', 'pattern' => '^heading'],
                        ],
                    ],
                    'title' => ['type' => 'string'],
                    'upcastAlso' => ['interface' => 'HeadingUpcastAlso'],
                    'view' => ['interface' => 'ElementDefinition'],
                ],
                'required' => ['class', 'model', 'title', 'view'],
            ],
            'HeadingParagraphOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_heading_headingconfig-HeadingParagraphOption.html',
                'properties' => [
                    'class' => ['type' => 'string'],
                    'icon' => ['type' => 'string'],
                    'model' => ['enum' => ['paragraph']],
                    'title' => ['type' => 'string'],
                ],
                'required' => ['class', 'model', 'title'],
            ],
            'HeadingUpcastAlso' => [
                'title' => 'Element definition, matcher pattern, or a list of them',
                'anyOf' => [
                    ['interface' => 'ElementDefinition'],
                    ['interface' => 'MatcherObjectPattern'],
                    [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['interface' => 'ElementDefinition'],
                                ['interface' => 'MatcherObjectPattern'],
                            ],
                        ],
                    ],
                ],
            ],
            'HtmlEmbedConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_html-embed_htmlembedconfig-HtmlEmbedConfig.html',
                'properties' => [
                    'showPreviews' => ['type' => 'boolean'],
                ],
                'default' => [
                    'showPreviews' => false,
                ],
            ],
            'ImageConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_image_imageconfig-ImageConfig.html',
                'properties' => [
                    'insert' => ['interface' => 'ImageInsertConfig'],
                    'styles' => ['interface' => 'ImageStyleConfig'],
                    'toolbar' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['type' => 'string'],
                                ['interface' => 'ImageStyleDropdownDefinition'],
                            ],
                        ],
                    ],
                ],
            ],
            'ImageInsertConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_image_imageconfig-ImageInsertConfig.html',
                'properties' => [
                    'type' => ['enum' => ['auto', 'block', 'inline']],
                    'integrations' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                ],
            ],
            'ImageStyleConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_image_imageconfig-ImageStyleConfig.html',
                'properties' => [
                    'options' => [
                        'type' => 'array',
                        'items' => [
                            'anyOf' => [
                                ['type' => 'string'],
                                ['interface' => 'ImageStyleOptionDefinition'],
                            ],
                        ],
                    ],
                ],
            ],
            'ImageStyleDropdownDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_image_imageconfig-ImageStyleDropdownDefinition.html',
                'properties' => [
                    'defaultItem' => ['type' => 'string'],
                    'items' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'name' => ['type' => 'string'],
                    'title' => ['type' => 'string'],
                ],
                'required' => ['defaultItem', 'items', 'name'],
            ],
            'ImageStyleOptionDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_image_imageconfig-ImageStyleOptionDefinition.html',
                'properties' => [
                    'className' => ['type' => 'string'],
                    'icon' => ['type' => 'string'],
                    'isDefault' => ['type' => 'boolean'],
                    'modelElements' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'name' => ['type' => 'string'],
                    'title' => ['type' => 'string'],
                ],
                'required' => ['icon', 'modelElements', 'name', 'title'],
            ],
            'IndentBlockConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_indent_indentconfig-IndentBlockConfig.html',
                'properties' => [
                    'classes' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'offset' => ['type' => 'number'],
                    'unit' => ['type' => 'string'],
                ],
            ],
            'LanguageConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_core_editor_editorconfig-LanguageConfig.html',
                'properties' => [
                    'content' => ['type' => 'string'],
                    'textPartLanguage' => [
                        'type' => 'array',
                        'items' => ['interface' => 'TextPartLanguageOption'],
                    ],
                    'ui' => ['type' => 'string'],
                ],
            ],
            'LanguageDirection' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_utils_language-LanguageDirection.html',
                'enum' => ['ltr', 'rtl'],
            ],
            'LinkConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_link_linkconfig-LinkConfig.html',
                'properties' => [
                    'addTargetToExternalLinks' => ['type' => 'boolean'],
                    'allowCreatingEmptyLinks' => ['type' => 'boolean'],
                    'allowedProtocols' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'decorators' => [
                        'type' => 'object',
                        'patternProperties' => [
                            // Automatic decorators need a callback function, so only manual ones can be defined in JSON
                            '.*' => ['interface' => 'LinkDecoratorManualDefinition'],
                        ],
                    ],
                    'defaultProtocol' => ['type' => 'string'],
                    'toolbar' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                ],
                'default' => [
                    'addTargetToExternalLinks' => true,
                ],
            ],
            'LinkDecoratorManualDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_link_linkconfig-LinkDecoratorManualDefinition.html',
                'properties' => [
                    'attributes' => ['type' => 'object'],
                    'classes' => ['interface' => 'ClassList'],
                    'defaultValue' => ['type' => 'boolean'],
                    'label' => ['type' => 'string'],
                    'mode' => ['enum' => ['manual']],
                    'styles' => ['type' => 'object'],
                ],
                'required' => ['label', 'mode'],
            ],
            'ListConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_list_listconfig-ListConfig.html',
                'properties' => [
                    'enableListItemMarkerFormatting' => ['type' => 'boolean'],
                    'enableSkipLevelLists' => ['type' => 'boolean'],
                    'multiBlock' => ['type' => 'boolean'],
                    'properties' => ['interface' => 'ListPropertiesConfig'],
                ],
                'default' => [
                    'properties' => [
                        'styles' => true,
                        'startIndex' => true,
                        'reversed' => true,
                    ],
                ],
            ],
            'ListPropertiesConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_list_listconfig-ListPropertiesConfig.html',
                'properties' => [
                    'reversed' => ['type' => 'boolean'],
                    'startIndex' => ['type' => 'boolean'],
                    'styles' => [
                        'anyOf' => [
                            ['type' => 'boolean'],
                            ['interface' => 'ListPropertiesStyleConfig'],
                            ['interface' => 'ListPropertiesStyleListTypes'],
                        ],
                    ],
                ],
            ],
            'ListPropertiesStyleConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_list_listconfig-ListPropertiesStyleConfig.html',
                'properties' => [
                    'listStyleTypes' => [
                        'type' => 'object',
                        'properties' => [
                            'bulleted' => [
                                'type' => 'array',
                                'items' => ['enum' => ['disc', 'circle', 'square']],
                            ],
                            'numbered' => [
                                'type' => 'array',
                                'items' => [
                                    'enum' => ['decimal', 'decimal-leading-zero', 'lower-roman', 'upper-roman', 'lower-latin', 'upper-latin', 'arabic-indic'],
                                ],
                            ],
                        ],
                    ],
                    'listTypes' => ['interface' => 'ListPropertiesStyleListTypes'],
                    'useAttribute' => ['type' => 'boolean'],
                ],
            ],
            'ListPropertiesStyleListTypes' => [
                'title' => 'List type or list of list types',
                'anyOf' => [
                    ['enum' => ['bulleted', 'numbered']],
                    [
                        'type' => 'array',
                        'items' => ['enum' => ['bulleted', 'numbered']],
                    ],
                ],
            ],
            'MatcherObjectPattern' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_matcher-MatcherObjectPattern.html',
                'properties' => [
                    'attributes' => ['interface' => 'PropertyPatterns'],
                    'classes' => ['interface' => 'PropertyPatterns'],
                    'name' => ['type' => 'string'],
                    'styles' => ['interface' => 'PropertyPatterns'],
                ],
                'additionalProperties' => false,
            ],
            'MatcherPattern' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_matcher-MatcherPattern.html',
                'anyOf' => [
                    ['type' => 'string'],
                    ['interface' => 'MatcherObjectPattern'],
                ],
            ],
            'MediaEmbedConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_media-embed_mediaembedconfig-MediaEmbedConfig.html',
                'properties' => [
                    'previewsInData' => ['type' => 'boolean'],
                    'removeProviders' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                ],
            ],
            'PluginList' => [
                'title' => 'List of plugin names',
                'type' => 'array',
                'items' => ['enum' => CkeditorConfig::getAllPlugins()],
            ],
            'PropertyPatterns' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_matcher-PropertyPatterns.html',
                'type' => ['boolean', 'string', 'object', 'array'],
            ],
            'StyleConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_style_styleconfig-StyleConfig.html',
                'properties' => [
                    'definitions' => [
                        'type' => 'array',
                        'items' => ['interface' => 'StyleDefinition'],
                    ],
                ],
                'default' => [
                    'definitions' => [
                        ['name' => 'Red heading', 'element' => 'h2', 'classes' => ['red-heading']],
                        ['name' => 'Vibrant code', 'element' => 'pre', 'classes' => ['vibrant-code']],
                        ['name' => 'Marker', 'element' => 'span', 'classes' => ['marker']],
                    ],
                ],
            ],
            'StyleDefinition' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_style_styleconfig-StyleDefinition.html',
                'properties' => [
                    'classes' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'element' => ['type' => 'string'],
                    'name' => ['type' => 'string'],
                ],
                'required' => ['classes', 'element', 'name'],
            ],
            'SupportedOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_alignment_alignmentconfig-SupportedOption.html',
                'enum' => ['left', 'right', 'center', 'justify'],
            ],
            'TableCellPropertiesConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TableCellPropertiesConfig.html',
                'properties' => [
                    'backgroundColors' => ['interface' => 'TableColorConfig'],
                    'borderColors' => ['interface' => 'TableColorConfig'],
                    'colorPicker' => ['interface' => 'ColorPickerConfig'],
                    'defaultProperties' => ['interface' => 'TableCellPropertiesOptions'],
                    'scopedHeaders' => ['type' => 'boolean'],
                ],
            ],
            'TableCellPropertiesOptions' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TableCellPropertiesOptions.html',
                'properties' => [
                    'backgroundColor' => ['type' => 'string'],
                    'borderColor' => ['type' => 'string'],
                    'borderStyle' => ['type' => 'string'],
                    'borderWidth' => ['type' => 'string'],
                    'height' => ['type' => 'string'],
                    'horizontalAlignment' => ['type' => 'string'],
                    'padding' => ['type' => 'string'],
                    'verticalAlignment' => ['type' => 'string'],
                    'width' => ['type' => 'string'],
                ],
            ],
            'TableColorConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TableColorConfig.html',
                'type' => 'array',
                'items' => ['interface' => 'ColorOption'],
            ],
            'TableConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TableConfig.html',
                'properties' => [
                    'contentToolbar' => [
                        'type' => 'array',
                        'items' => ['interface' => 'ToolbarConfigItem'],
                    ],
                    'defaultFooters' => ['type' => 'integer'],
                    'defaultHeadings' => [
                        'type' => 'object',
                        'properties' => [
                            'columns' => ['type' => 'integer'],
                            'rows' => ['type' => 'integer'],
                        ],
                    ],
                    'enableFooters' => ['type' => 'boolean'],
                    'showHiddenBorders' => ['type' => 'boolean'],
                    'tableCaption' => [
                        'type' => 'object',
                        'properties' => [
                            'useCaptionElement' => ['type' => 'boolean'],
                        ],
                    ],
                    'tableCellProperties' => ['interface' => 'TableCellPropertiesConfig'],
                    'tableProperties' => ['interface' => 'TablePropertiesConfig'],
                    'tableToolbar' => [
                        'type' => 'array',
                        'items' => ['interface' => 'ToolbarConfigItem'],
                    ],
                ],
            ],
            'TablePropertiesConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TablePropertiesConfig.html',
                'properties' => [
                    'alignment' => [
                        'type' => 'object',
                        'properties' => [
                            'useInlineStyles' => ['type' => 'boolean'],
                        ],
                    ],
                    'backgroundColors' => ['interface' => 'TableColorConfig'],
                    'borderColors' => ['interface' => 'TableColorConfig'],
                    'colorPicker' => ['interface' => 'ColorPickerConfig'],
                    'defaultProperties' => ['interface' => 'TablePropertiesOptions'],
                ],
            ],
            'TablePropertiesOptions' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_table_tableconfig-TablePropertiesOptions.html',
                'properties' => [
                    'alignment' => ['type' => 'string'],
                    'backgroundColor' => ['type' => 'string'],
                    'borderColor' => ['type' => 'string'],
                    'borderStyle' => ['type' => 'string'],
                    'borderWidth' => ['type' => 'string'],
                    'height' => ['type' => 'string'],
                    'width' => ['type' => 'string'],
                ],
            ],
            'TextPartLanguageOption' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_language_textpartlanguageconfig-TextPartLanguageOption.html',
                'properties' => [
                    'languageCode' => ['type' => 'string'],
                    'textDirection' => ['interface' => 'LanguageDirection'],
                    'title' => ['type' => 'string'],
                ],
                'required' => ['languageCode', 'title'],
            ],
            'ToolbarConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_core_editor_editorconfig-ToolbarConfig.html',
                'properties' => [
                    'removeItems' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                    ],
                    'shouldNotGroupWhenFull' => ['type' => 'boolean'],
                ],
                'default' => [
                    'shouldNotGroupWhenFull' => true,
                ],
            ],
            'ToolbarConfigItem' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_core_editor_editorconfig-ToolbarConfigItem.html',
                'anyOf' => [
                    ['type' => 'string'],
                    [
                        'type' => 'object',
                        'properties' => [
                            'icon' => [
                                'anyOf' => [
                                    ['type' => 'string'],
                                    ['enum' => [false]],
                                ],
                            ],
                            'items' => [
                                'type' => 'array',
                                'items' => ['interface' => 'ToolbarConfigItem'],
                            ],
                            'label' => ['type' => 'string'],
                            'tooltip' => ['type' => ['boolean', 'string']],
                            'withText' => ['type' => 'boolean'],
                        ],
                        'required' => ['items', 'label'],
                    ],
                ],
            ],
            'TypingConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_typing_typingconfig-TypingConfig.html',
                'properties' => [
                    'undoStep' => ['type' => 'integer'],
                ],
            ],
            'WordCountConfig' => [
                'description' => 'https://ckeditor.com/docs/ckeditor5/latest/api/module_word-count_wordcountconfig-WordCountConfig.html',
                'properties' => [
                    'displayCharacters' => ['type' => 'boolean'],
                    'displayWords' => ['type' => 'boolean'],
                ],
                'default' => [
                    'displayWords' => true,
                    'displayCharacters' => false,
                ],
            ],
        ];
    }

    public static function create(): array
    {
        // create defs based on the interfaces
        $defs = Collection::make(self::interfaces())
            ->mapWithKeys(function ($def, $name) {
                $def += ['title' => $name];
                if ((
                    $def['allOf'] ??
                    $def['anyOf'] ??
                    $def['oneOf'] ??
                    $def['not'] ??
                    $def['enum'] ??
                    false
                ) === false) {
                    $def += ['type' => 'object'];
                }

                return [$name => $def];
            })
            ->all();

        return self::interface2ref([
            'interface' => 'EditorConfig',
            '$defs' => $defs,
        ]);
    }

    private static function interface2ref(array $item): array
    {
        $interface = Arr::pull($item, 'interface');
        if ($interface) {
            $item = ['$ref' => sprintf('#/$defs/%s', $interface)] + $item;
        }

        foreach ($item as &$value) {
            if (is_array($value)) {
                $value = self::interface2ref($value);
            }
        }

        return $item;
    }
}

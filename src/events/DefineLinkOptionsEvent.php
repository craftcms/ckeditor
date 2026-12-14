<?php
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

namespace craft\ckeditor\events;

use yii\base\Event;

/**
 * DefineLinkOptionsEvent class.
 *
 * @author Pixel & Tonic, Inc. <support@pixelandtonic.com>
 * @since 3.0.0
 */
class DefineLinkOptionsEvent extends Event
{
    /**
     * @var array The registered link options
     */
    public array $linkOptions = [];

    /**
     * @var array The text link options (e.g. Email), which are shown after “URL” in the link type menu.
     *
     * Each text link option is represented by an array with the following keys:
     * - `id` – a unique identifier, e.g. `email`
     * - `label` – the user-facing option label
     * - `prefixes` – the prefixes links of this type can start with, e.g. `['mailto:']`. The first one gets added to new links.
     * - `inputAttributes` – HTML attributes for the link input. Only `inputmode` is used, e.g. `['inputmode' => 'email']`.
     *
     * Options with a new prefix (e.g. `skype:`) also need an HTML Purifier URI scheme for it,
     * allowed via `URI.AllowedSchemes`. Otherwise their URLs are removed when the field is saved.
     *
     * @since 5.12.0
     */
    public array $textLinkOptions = [];
}

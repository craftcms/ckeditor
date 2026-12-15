/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

import {ImageUtils, Plugin} from 'ckeditor5';
import ImageEditorCommand from './imageeditorcommand';

export default class ImageEditorEditing extends Plugin {
  static get requires() {
    return [ImageUtils];
  }

  static get pluginName() {
    return 'ImageEditorEditing';
  }

  init() {
    const editor = this.editor;
    const imageEditorCommand = new ImageEditorCommand(editor);
    editor.commands.add('imageEditor', imageEditorCommand);

    for (const [assetId, revision] of Object.entries(
      editor.config.get('assetRevisions') ?? {},
    )) {
      imageEditorCommand.revisions.set(assetId, revision);
    }

    // Add each asset’s revision to its image URL in the editor, so browsers that cache images
    // by URL (such as Firefox, even across page loads) show the latest file.
    // The model and the saved content keep the URL without it.
    editor.editing.downcastDispatcher.on(
      'attribute:src:imageBlock',
      (evt, data, conversionApi) => {
        const match = data.attributeNewValue?.match(
          /^([^#]*)(#asset:(\d+).*)$/,
        );
        const revision = match && imageEditorCommand.revisions.get(match[3]);

        if (!revision) {
          return;
        }

        const [, url, fragment] = match;
        const img = editor.plugins
          .get(ImageUtils)
          .findViewImgElement(conversionApi.mapper.toViewElement(data.item));

        conversionApi.writer.setAttribute(
          'src',
          url + (url.includes('?') ? '&' : '?') + revision + fragment,
          img,
        );
      },
      {priority: 'low'},
    );
  }
}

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
    editor.commands.add('imageEditor', new ImageEditorCommand(editor));

    // When each image asset’s file was last modified, by asset ID
    this.revisions = new Map(
      Object.entries(editor.config.get('assetRevisions') ?? {}),
    );

    // Add each asset’s revision to its image URL in the editor, so browsers that cache images
    // by URL (such as Firefox, even across page loads) show the latest file.
    // The model and the saved content keep the URL without it.
    editor.editing.downcastDispatcher.on(
      'attribute:src:imageBlock',
      (evt, data, conversionApi) => {
        const match = data.attributeNewValue?.match(
          /^([^#]*)(#asset:(\d+).*)$/,
        );
        const revision = match && this.revisions.get(match[3]);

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

    // Craft broadcasts saveElement when an asset is saved, including from the Image Editor,
    // the Assets index’s Replace file action, or another tab
    if (Craft.messageReceiver) {
      const onMessage = (event) => {
        if (event.data?.event === 'saveElement' && event.data.id) {
          this._refreshImages(String(event.data.id)).catch(() => {});
        }
      };
      Craft.messageReceiver.addEventListener('message', onMessage);
      editor.on('destroy', () => {
        Craft.messageReceiver.removeEventListener('message', onMessage);
      });
    }
  }

  /**
   * Shows the latest file for the asset’s images, if it has changed.
   *
   * @param {string} assetId
   * @private
   */
  async _refreshImages(assetId) {
    if (!this._images(assetId).length) {
      return;
    }

    const {data} = await Craft.sendActionRequest(
      'POST',
      'ckeditor/ckeditor/image-url',
      {data: {assetId}},
    );

    // The asset was saved without changing its file, such as a new title
    if (
      !data.dateModified ||
      data.dateModified === this.revisions.get(assetId)
    ) {
      return;
    }

    // Replacing a file deletes its transforms, so generate them again before showing them
    const transforms = new Set(
      this._images(assetId)
        .map((image) => image.transform)
        .filter(Boolean),
    );
    await Promise.all(
      [...transforms].map((handle) =>
        Craft.sendActionRequest('POST', 'assets/generate-transform', {
          data: {assetId, handle},
        }),
      ),
    );

    if (this.editor.state === 'destroyed') {
      return;
    }

    this.revisions.set(assetId, data.dateModified);

    // Render the images again with the new revision, without changing the content
    for (const {element} of this._images(assetId)) {
      this.editor.editing.reconvertItem(element);
    }
  }

  /**
   * Returns the editor’s block images for an asset.
   *
   * @param {string} assetId
   * @returns {{element: *, transform: string|undefined}[]}
   * @private
   */
  _images(assetId) {
    const model = this.editor.model;
    const images = [];

    for (const {item} of model
      .createRangeIn(model.document.getRoot())
      .getWalker({ignoreElementEnd: true})) {
      if (!item.is('element', 'imageBlock')) {
        continue;
      }

      const match = item
        .getAttribute('src')
        ?.match(/#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/);

      if (match?.[1] === assetId) {
        images.push({element: item, transform: match[2]});
      }
    }

    return images;
  }
}

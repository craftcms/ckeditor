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

    // Each image asset’s dateModified and revision, by asset ID (see craft\ckeditor\Field::imageRevision())
    this.assets = new Map(
      Object.entries(editor.config.get('assetRevisions') ?? {}),
    );

    // The latest URL of each image asset and transform that has been refreshed, by key
    this.urls = new Map();

    // Show each image with its latest URL and revision in the editor, so browsers that cache images
    // by URL (such as Firefox, even across page loads) show the latest file.
    // The model and the saved content keep their URL.
    editor.editing.downcastDispatcher.on(
      'attribute:src:imageBlock',
      (evt, data, conversionApi) => {
        const match = data.attributeNewValue?.match(
          /^([^#]*)(#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?.*)$/,
        );

        if (!match) {
          return;
        }

        const [, modelUrl, fragment, assetId, transform] = match;
        let url = this.urls.get(this._key(assetId, transform)) ?? modelUrl;
        const revision = this.assets.get(assetId)?.revision;

        if (revision) {
          url +=
            (url.includes('?') ? '&' : '?') +
            'v=' +
            encodeURIComponent(revision);
        }

        if (url === modelUrl) {
          return;
        }

        const img = editor.plugins
          .get(ImageUtils)
          .findViewImgElement(conversionApi.mapper.toViewElement(data.item));

        conversionApi.writer.setAttribute('src', url + fragment, img);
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
    const images = this._images(assetId);

    if (!images.length) {
      return;
    }

    const {data} = await Craft.sendActionRequest(
      'POST',
      'ckeditor/ckeditor/image-url',
      {data: {assetId}},
    );

    // The asset was saved without changing its file, such as with a new title
    if (data.dateModified === this.assets.get(assetId)?.dateModified) {
      return;
    }

    const urls = new Map();

    for (const image of images) {
      const key = this._key(assetId, image.transform);

      if (urls.has(key)) {
        continue;
      }

      let url = data.url;

      if (image.transform) {
        // Replacing a file deletes its transforms, so generate them again
        const response = await Craft.sendActionRequest(
          'POST',
          'assets/generate-transform',
          {data: {assetId, handle: image.transform}},
        );
        url = response.data.url;
      }

      // An image whose URL doesn’t change only shows the new file once its cached copy is replaced,
      // which works in most browsers, but not Firefox
      if (!data.revision && url === (this.urls.get(key) ?? image.url)) {
        await fetch(url, {
          cache: 'reload',
          mode: 'no-cors',
          credentials: 'include',
        }).catch(() => {});
      }

      urls.set(key, url);
    }

    if (this.editor.state === 'destroyed') {
      return;
    }

    this.assets.set(assetId, {
      dateModified: data.dateModified,
      revision: data.revision,
    });
    for (const [key, url] of urls) {
      this.urls.set(key, url);
    }

    // Render the images again with their new URLs, without changing the content
    for (const {element} of this._images(assetId)) {
      this.editor.editing.reconvertItem(element);
    }
  }

  /**
   * Returns the editor’s block images for an asset.
   *
   * @param {string} assetId
   * @returns {{element: *, url: string, transform: string|undefined}[]}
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
        ?.match(/^([^#]*)#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/);

      if (match?.[2] === assetId) {
        images.push({element: item, url: match[1], transform: match[3]});
      }
    }

    return images;
  }

  _key(assetId, transform) {
    return `${assetId}:${transform ?? ''}`;
  }
}

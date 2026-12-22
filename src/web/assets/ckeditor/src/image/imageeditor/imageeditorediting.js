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

    // Each image asset’s version, and the revision of each of its URLs by transform handle
    // (or '' for the original), by asset ID. See craft\ckeditor\Field::imageRevision().
    this.assets = new Map(
      Object.entries(editor.config.get('assetRevisions') ?? {}),
    );

    // The version each asset’s images were last refreshed for, by asset ID. Kept apart from
    // this.assets, which imageUrl() updates for a single URL.
    this.versions = new Map(
      [...this.assets].map(([assetId, {version}]) => [assetId, version]),
    );

    // The latest URL of each image asset and transform that has been refreshed, by key
    this.urls = new Map();

    // The latest refresh started for each asset, by asset ID
    this.refreshes = new Map();

    // Show each image with its latest URL and revision in the editor, so browsers that cache images
    // by URL (such as Firefox, even across page loads) show the latest file.
    // The model and the saved content keep their URL.
    editor.editing.downcastDispatcher.on(
      'attribute:src:imageBlock',
      (evt, data, conversionApi) => {
        const match = data.attributeNewValue?.match(
          /^([^#]*)(#asset:(\d+)(?:@\d+)?(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?.*)$/,
        );

        if (!match) {
          return;
        }

        const [, modelUrl, fragment, assetId, transform] = match;
        let url = this.urls.get(this._key(assetId, transform)) ?? modelUrl;
        const revision = this.assets.get(assetId)?.revisions?.[transform ?? ''];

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
   * Returns an asset URL from the server, such as when an image is switched to another transform, and
   * records its revision so the editing view shows the URL with it.
   *
   * @param {string|number} assetId
   * @param {string|null|undefined} transform
   * @returns {Promise<Object>} The `ckeditor/ckeditor/image-url` response data
   */
  async imageUrl(assetId, transform) {
    assetId = String(assetId);
    let data, refresh;

    // Ask again if the asset was refreshed during the request, as the response may be for an older file
    do {
      refresh = this.refreshes.get(assetId);
      ({data} = await Craft.sendActionRequest(
        'POST',
        'ckeditor/ckeditor/image-url',
        {data: {assetId, transform}},
      ));
    } while (this.refreshes.get(assetId) !== refresh);

    this._setImageRevision(assetId, transform, data);
    return data;
  }

  /**
   * @param {string} assetId
   * @param {string|null|undefined} transform
   * @param {{version: string|null, revision: string|null}} data
   * @private
   */
  _setImageRevision(assetId, transform, {version, revision}) {
    let asset = this.assets.get(assetId);

    // Revisions from an older version of the asset are out of date
    if (!asset || asset.version !== version) {
      asset = {version, revisions: {}};
      this.assets.set(assetId, asset);
    }

    asset.revisions[transform ?? ''] = revision;
    this.urls.delete(this._key(assetId, transform));
  }

  /**
   * Shows the latest file for the asset’s images, if it has changed.
   *
   * @param {string} assetId
   * @private
   */
  async _refreshImages(assetId) {
    // Only the latest refresh for an asset applies its result, so an earlier one that finishes
    // later can’t bring back an older file. Start one even when no images are shown, so imageUrl()
    // asks again for an image that’s being inserted.
    const refresh = Symbol();
    this.refreshes.set(assetId, refresh);

    const images = this._images(assetId);

    if (!images.length) {
      return;
    }

    const {data} = await Craft.sendActionRequest(
      'POST',
      'ckeditor/ckeditor/image-url',
      {data: {assetId}},
    );

    // The asset was saved without changing its file or focal point, such as with a new title
    if (data.version === this.versions.get(assetId)) {
      return;
    }

    const urls = new Map();
    // Keep the original’s revision even when only transforms are shown, for when it’s added back
    let revisions = {'': data.revision};

    for (const image of images) {
      const key = this._key(assetId, image.transform);

      if (urls.has(key)) {
        continue;
      }

      let {url, revision} = data;

      if (image.transform) {
        // Replacing a file or changing its focal point deletes its transforms, so generate them again
        await Craft.sendActionRequest('POST', 'assets/generate-transform', {
          data: {assetId, handle: image.transform},
        });
        ({
          data: {url, revision},
        } = await Craft.sendActionRequest(
          'POST',
          'ckeditor/ckeditor/image-url',
          {data: {assetId, transform: image.transform}},
        ));
      }

      // An image whose URL doesn’t change only shows the new file once its cached copy is replaced,
      // which works in most browsers, but not Firefox
      if (!revision && url === (this.urls.get(key) ?? image.url)) {
        await fetch(url, {
          cache: 'reload',
          mode: 'no-cors',
          credentials: 'include',
        }).catch(() => {});
      }

      urls.set(key, url);
      revisions[image.transform ?? ''] = revision;
    }

    if (
      this.editor.state === 'destroyed' ||
      this.refreshes.get(assetId) !== refresh
    ) {
      return;
    }

    // Keep revisions recorded for this version while the refresh ran, such as for a new transform
    const asset = this.assets.get(assetId);
    if (asset?.version === data.version) {
      revisions = {...asset.revisions, ...revisions};
    }
    this.assets.set(assetId, {version: data.version, revisions});
    this.versions.set(assetId, data.version);
    // Forget URLs from earlier refreshes, which may be out of date
    for (const key of [...this.urls.keys()]) {
      if (key.startsWith(`${assetId}:`)) {
        this.urls.delete(key);
      }
    }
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
        ?.match(
          /^([^#]*)#asset:(\d+)(?:@\d+)?(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/,
        );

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

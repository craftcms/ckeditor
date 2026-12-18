/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

import {Command} from 'ckeditor5';

/**
 * The transform image command.
 */
export default class ImageEditorCommand extends Command {
  refresh() {
    const element = this._element();
    const srcInfo = this._srcInfo(element);
    this.isEnabled = !!srcInfo;

    // if the command is still enabled - check permissions too
    if (this.isEnabled) {
      let data = {
        assetId: srcInfo.assetId,
      };

      Craft.sendActionRequest('POST', 'ckeditor/ckeditor/image-permissions', {
        data,
      }).then((response) => {
        if (response.data.editable === false) {
          this.isEnabled = false;
        }
      });
    }
  }

  /**
   * Returns the selected image element.
   */
  _element() {
    const editor = this.editor;
    const imageUtils = editor.plugins.get('ImageUtils');
    return imageUtils.getClosestSelectedImageElement(
      editor.model.document.selection,
    );
  }

  /**
   * Checks if element has a src attribute and at least an asset id.
   * Returns null if not and array containing src, asset id and transform (if used).
   *
   * @param element
   * @returns {{transform: *, src: *, assetId: *}|null}
   * @private
   */
  _srcInfo(element) {
    if (!element || !element.hasAttribute('src')) {
      return null;
    }

    const src = element.getAttribute('src');
    const match = src.match(
      /(.*)#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/,
    );
    if (!match) {
      return null;
    }

    return {
      src,
      assetId: match[2],
      transform: match[3],
    };
  }

  /**
   * Executes the command.
   *
   * @fires execute
   */
  execute() {
    const srcInfo = this._srcInfo(this._element());

    if (srcInfo) {
      // ImageEditorEditing refreshes the image when the Image Editor broadcasts the saved asset
      new Craft.AssetImageEditor(srcInfo.assetId, {
        allowSavingAsNew: false, // todo: we might want to change that, but currently we're doing the same functionality as in Redactor
        allowDegreeFractions: Craft.isImagick,
      });
    }
  }
}

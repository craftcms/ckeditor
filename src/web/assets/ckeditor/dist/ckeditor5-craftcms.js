var Nb = Object.defineProperty;
var Pb = (de, p, h) => p in de ? Nb(de, p, { enumerable: !0, configurable: !0, writable: !0, value: h }) : de[p] = h;
var kn = (de, p, h) => Pb(de, typeof p != "symbol" ? p + "" : p, h);
import { ImageTextAlternativeUI as Db, ButtonView as Bn, FormRowView as Ib, ImageInsertUI as Rb, IconImage as Mb, Command as Us, Plugin as Ot, ImageUtils as Vs, Collection as ro, ViewModel as Hn, createDropdown as oo, DropdownButtonView as Ab, IconObjectSizeMedium as zb, addListToDropdown as Ti, Widget as Lb, viewToModelPositionOutsideModelElement as jb, toWidget as Vb, DomEventObserver as Ub, View as $t, IconPlus as cp, WidgetToolbarRepository as rp, isWidget as Fb, findAttributeRange as op, LinkUI as ip, ContextualBalloon as $b, ModelRange as Hb, SwitchButtonView as Bb, LabeledFieldView as Wb, createLabeledInputText as qb, ClassicEditor as Kb, SourceEditing as up, Heading as Qb } from "ckeditor5";
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
const ap = /#asset:\d+(?:@\d+)?:alt$/, Yb = /#asset:(\d+)(?:@(\d+))?/;
class Sv extends Db {
  static get pluginName() {
    return "CraftImageTextAlternativeUI";
  }
  constructor() {
    super(...arguments), this._syncButton = null, this._syncButtonRow = null;
  }
  _createForm() {
    super._createForm(), this._createSyncButton(), this.listenTo(
      this._form,
      "submit",
      () => {
        const p = this._form.labeledInput.fieldView, h = this.editor.commands.get("imageTextAlternative").value || "";
        ap.test(h) && p.element.value === this._visibleAltText(h) && (p.value = p.element.value = h);
      },
      { priority: "high" }
    );
  }
  _showForm() {
    super._showForm();
    const p = this._form.labeledInput.fieldView, h = this._visibleAltText(p.element.value);
    p.value = p.element.value = h, this._syncButton.isEnabled = !!this._srcInfo(this._selectedImage()), p.select();
  }
  _visibleAltText(p) {
    return p.replace(ap, "");
  }
  _selectedImage() {
    return this.editor.plugins.get("ImageUtils").getClosestSelectedImageElement(
      this.editor.model.document.selection
    );
  }
  _srcInfo(p) {
    if (!p || !p.hasAttribute("src"))
      return null;
    const h = p.getAttribute("src").match(Yb);
    return h ? {
      assetId: h[1],
      siteId: h[2] ?? null
    } : null;
  }
  _createSyncButton() {
    const p = this.editor, h = new Bn(p.locale);
    h.set({
      label: Craft.t("ckeditor", "Sync from asset"),
      withText: !0,
      class: "btn"
    }), h.render(), this.listenTo(h, "execute", () => this._syncFromAsset());
    const k = new Ib(p.locale, {
      children: [h]
    });
    this._form.children.add(k), this._form.focusTracker.add(h.element), this._form._focusables.add(h), this._syncButton = h, this._syncButtonRow = k;
  }
  async _syncFromAsset() {
    var ne, G;
    const p = this._selectedImage(), h = this._srcInfo(p);
    if (!h)
      return;
    let k;
    try {
      k = await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/image-alt",
        {
          data: {
            assetId: h.assetId,
            siteId: h.siteId ?? this.editor.config.get("elementSiteId")
          }
        }
      );
    } catch (we) {
      throw Craft.cp.displayError((G = (ne = we == null ? void 0 : we.response) == null ? void 0 : ne.data) == null ? void 0 : G.message), we;
    }
    const S = k.data.siteId ?? h.siteId, R = k.data.alt ?? "", z = `${R}#asset:${h.assetId}${S ? `@${S}` : ""}:alt`, F = this._form.labeledInput.fieldView;
    if (F.value == R) {
      Craft.cp.displaySuccess(
        Craft.t("ckeditor", "The alternative text was already in sync.")
      );
      return;
    }
    F.value = F.element.value = R, this.editor.execute("imageTextAlternative", {
      newValue: z
    }), Craft.cp.displaySuccess(
      Craft.t("ckeditor", "The alternative text was synced from the asset.")
    );
  }
  destroy() {
    this._syncButton && this._syncButton.destroy(), super.destroy();
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class Tv extends Rb {
  static get pluginName() {
    return "CraftImageInsertUI";
  }
  constructor() {
    super(...arguments), this.$container = null, this.progressBar = null, this.$fileInput = null, this.uploader = null;
  }
  init() {
    if (!this._imageSources) {
      console.warn(
        'Omitting the "image" CKEditor toolbar button, because there aren’t any permitted volumes.'
      );
      return;
    }
    if (this._imageMode === "entries" && !this._imageFieldHandle) {
      console.warn(
        'Omitting the "image" CKEditor toolbar button, because no image field was selected.'
      );
      return;
    }
    const p = this.editor.ui.componentFactory, h = (k) => this._createToolbarImageButton(k);
    p.add("insertImage", h), p.add("imageInsert", h), this._attachUploader();
  }
  get _imageMode() {
    return this.editor.config.get("imageMode");
  }
  get _imageSources() {
    return this.editor.config.get("imageSources");
  }
  get _imageModalSettings() {
    return this.editor.config.get("imageModalSettings") ?? {};
  }
  get _imageFieldHandle() {
    return this.editor.config.get("imageFieldHandle");
  }
  /**
   * Returns Craft.ElementEditor instance that the CKEditor field belongs to.
   *
   * @returns {*}
   */
  get _elementEditor() {
    return $(this.editor.ui.view.element).closest(
      "form,.lp-editor-container"
    ).data("elementEditor");
  }
  _createToolbarImageButton(p) {
    const h = this.editor, k = h.t, S = new Bn(p);
    S.isEnabled = !0, S.label = k("Insert image"), S.icon = Mb, S.tooltip = !0;
    const R = h.commands.get("insertImage");
    return S.bind("isEnabled").to(R), this.listenTo(S, "execute", () => this._showImageSelectModal()), S;
  }
  _showImageSelectModal() {
    const p = this._imageSources, h = this.editor, k = h.config, S = Object.assign({}, k.get("assetSelectionCriteria"), {
      kind: "image"
    });
    Craft.createElementSelectorModal("craft\\elements\\Asset", {
      ...this._imageModalSettings,
      storageKey: `ckeditor:${this.pluginName}:'craft\\elements\\Asset'`,
      sources: p,
      criteria: S,
      defaultSiteId: k.get("elementSiteId"),
      transforms: k.get("transforms"),
      autoFocusSearchBox: !1,
      multiSelect: !0,
      onSelect: (R, z) => {
        this._processSelectedAssets(R, z).then(() => {
          h.editing.view.focus();
        });
      },
      onHide: () => {
        h.editing.view.focus();
      },
      closeOtherModals: !1
    });
  }
  async _processSelectedAssets(p, h) {
    if (!p.length)
      return;
    if (this._imageMode === "entries") {
      for (const z of p)
        await this._createImageEntry(z.id);
      return;
    }
    const k = this.editor, S = k.config.get("defaultTransform"), R = [];
    for (const z of p) {
      const F = z.siteId ?? k.config.get("elementSiteId"), ne = `${z.$element.data("alt") ?? ""}#asset:${z.id}${F ? `@${F}` : ""}:alt`, G = await this._getTransformUrl(
        z.id,
        h ?? S
      );
      R.push({ src: G, alt: ne });
    }
    k.execute("insertImage", { source: R });
  }
  async _createImageEntry(p) {
    const h = this.editor, k = this._elementEditor, S = $(h.sourceElement).attr("name");
    k && S && await k.setFormValue(S, "*");
    const R = h.config.get(
      "nestedElementAttributes"
    ), z = {
      ...R
    };
    k && (await k.markDeltaNameAsModified(h.sourceElement.name), z.ownerId = k.getDraftElementId(
      R.ownerId
    ));
    let F;
    try {
      F = await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/create-image-entry",
        {
          data: {
            ...z,
            assetIds: [p]
          }
        }
      );
    } catch (ne) {
      throw Craft.cp.displayError(), ne;
    }
    h.commands.execute("insertEntry", {
      entryId: F.data.entryId,
      siteId: F.data.siteId
    });
  }
  _buildAssetUrl(p, h, k) {
    return `${h}#asset:${p}:${k ? "transform:" + k : "url"}`;
  }
  _removeTransformFromUrl(p) {
    return p.replace(/(^|\/)_[^\/]+(\/\d+)?\/([^\/]+)$/, "$1$3");
  }
  _isTransformUrl(p) {
    return /(^|\/)_[^\/]+(\/\d+)?(\/[^\/]+)$/.test(p);
  }
  async _getTransformUrl(p, h) {
    const k = this.editor.plugins;
    let S;
    try {
      S = k.has("ImageEditorEditing") ? await k.get("ImageEditorEditing").imageUrl(p, h) : (await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/image-url",
        {
          data: {
            assetId: p,
            transform: h
          }
        }
      )).data;
    } catch {
      alert("There was an error generating the transform URL.");
    }
    return this._buildAssetUrl(p, S.url, h);
  }
  _getAssetUrlComponents(p) {
    const h = p.match(
      /(.*)#asset:(\d+):(url|transform):?([a-zA-Z][a-zA-Z0-9_]*)?/
    );
    return h ? {
      url: h[1],
      assetId: h[2],
      transform: h[3] !== "url" ? h[4] : null
    } : null;
  }
  /**
   * Attach the uploader with drag event handler
   */
  _attachUploader() {
    const p = this.editor, h = p.config.get("defaultUploadFolderId");
    h && (this.$container = $(p.sourceElement).closest(".input"), this.progressBar = new Craft.ProgressBar(
      $('<div class="progress-shade"></div>').appendTo(this.$container)
    ), this.$fileInput = $("<input/>", {
      type: "file",
      class: "hidden",
      multiple: !0
    }).insertAfter(p.sourceElement), this.uploader = Craft.createUploader(null, this.$container, {
      dropZone: this.$container,
      fileInput: this.$fileInput,
      allowedKinds: ["image"],
      canAddMoreFiles: !0,
      events: {
        fileuploadstart: this._onUploadStart.bind(this),
        fileuploadprogressall: this._onUploadProgress.bind(this),
        fileuploaddone: this._onUploadComplete.bind(this),
        fileuploadfail: this._onUploadFailure.bind(this)
      }
    }), this.uploader.setParams({
      folderId: h,
      siteId: p.config.get("elementSiteId")
    }), p.editing.view.document.on(
      "drop",
      async (k, S) => {
        p.editing.view, p.model;
        const R = p.editing.mapper, z = S.dropRange;
        if (z) {
          const F = z.start, ne = R.toModelPosition(F);
          p.model.change((G) => {
            G.setSelection(ne, 0);
          });
        }
      },
      { priority: "high" }
    ));
  }
  /**
   * On upload start.
   */
  _onUploadStart() {
    this.progressBar.$progressBar.css({
      top: Math.round(this.$container.outerHeight() / 2) - 6
    }), this.$container.addClass("uploading"), this.progressBar.resetProgressBar(), this.progressBar.showProgressBar();
  }
  /**
   * On upload progress.
   */
  _onUploadProgress(p, h = null) {
    h = p instanceof CustomEvent ? p.detail : h;
    var k = parseInt(Math.min(h.loaded / h.total, 1) * 100, 10);
    this.progressBar.setProgressPercentage(k);
  }
  /**
   * On a file being uploaded.
   */
  async _onUploadComplete(p, h = null) {
    const k = p instanceof CustomEvent ? p.detail : h.result;
    if (this.progressBar.hideProgressBar(), this.$container.removeClass("uploading"), this._imageMode === "entries") {
      await this._createImageEntry(k.assetId);
      return;
    }
    const S = this.editor.config.get("defaultTransform"), R = this._isTransformUrl(k.url);
    let z;
    !k.url || !R && S ? z = await this._getTransformUrl(k.assetId, S) : z = this._buildAssetUrl(
      k.assetId,
      k.url,
      R ? transform : S
    ), this.editor.execute("insertImage", { source: z, breakBlock: !0 });
  }
  /**
   * On Upload Failure.
   */
  _onUploadFailure(p, h = null) {
    var ne, G;
    const k = p instanceof CustomEvent ? p.detail : (ne = h == null ? void 0 : h.jqXHR) == null ? void 0 : ne.responseJSON;
    let { message: S, filename: R, errors: z } = k || {};
    R = R || ((G = h == null ? void 0 : h.files) == null ? void 0 : G[0].name);
    let F = z ? Object.values(z).flat() : [];
    S || (F.length ? S = F.join(`
`) : R ? S = Craft.t("app", "Upload failed for “{filename}”.", { filename: R }) : S = Craft.t("app", "Upload failed.")), Craft.cp.displayError(S), this.progressBar.hideProgressBar(), this.$container.removeClass("uploading");
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class Gb extends Us {
  refresh() {
    const p = this._element(), h = this._srcInfo(p);
    this.isEnabled = !!h, h ? this.value = {
      transform: h.transform
    } : this.value = null;
  }
  _element() {
    const p = this.editor;
    return p.plugins.get("ImageUtils").getClosestSelectedImageElement(
      p.model.document.selection
    );
  }
  _srcInfo(p) {
    if (!p || !p.hasAttribute("src"))
      return null;
    const h = p.getAttribute("src"), k = h.match(
      /#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/
    );
    return k ? {
      src: h,
      assetId: k[1],
      transform: k[2]
    } : null;
  }
  /**
   * Executes the command.
   *
   * ```js
   * // Applies the `thumb` transform
   * editor.execute( 'transformImage', { transform: 'thumb' } );
   *
   * // Removes the transform
   * editor.execute( 'transformImage', { transform: null } );
   * ```
   *
   * @param options
   * @param options.transform The new transform for the image.
   * @fires execute
   */
  execute(p) {
    const h = this.editor, k = h.model, S = this._element(), R = this._srcInfo(S);
    if (this.value = {
      transform: p.transform
    }, R) {
      const z = `#asset:${R.assetId}` + (p.transform ? `:transform:${p.transform}` : "");
      k.change((F) => {
        const ne = R.src.replace(/#.*/, "") + z;
        F.setAttribute("src", ne, S);
      }), (h.plugins.has("ImageEditorEditing") ? h.plugins.get("ImageEditorEditing").imageUrl(R.assetId, p.transform) : Craft.sendActionRequest("post", "ckeditor/ckeditor/image-url", {
        data: {
          assetId: R.assetId,
          transform: p.transform
        }
      }).then(({ data: F }) => F)).then((F) => {
        k.change((ne) => {
          const G = F.url + z;
          ne.setAttribute("src", G, S), F.width && ne.setAttribute("width", F.width, S), F.height && ne.setAttribute("height", F.height, S);
        });
      });
    }
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class dp extends Ot {
  static get requires() {
    return [Vs];
  }
  static get pluginName() {
    return "ImageTransformEditing";
  }
  constructor(p) {
    super(p), p.config.define("transforms", []);
  }
  init() {
    const p = this.editor, h = new Gb(p);
    p.commands.add("transformImage", h);
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
const Xb = zb;
class Zb extends Ot {
  static get requires() {
    return [dp];
  }
  static get pluginName() {
    return "ImageTransformUI";
  }
  init() {
    const p = this.editor, h = p.config.get("transforms"), k = p.commands.get("transformImage");
    this.bind("isEnabled").to(k), this._registerImageTransformDropdown(h);
  }
  /**
   * A helper function that creates a dropdown component for the plugin containing all the transform options defined in
   * the editor configuration.
   *
   * @param transforms An array of the available image transforms.
   */
  _registerImageTransformDropdown(p) {
    const h = this.editor, k = h.t, S = {
      name: "transformImage:original",
      value: null
    }, R = [
      S,
      ...p.map((F) => ({
        label: F.name,
        name: `transformImage:${F.handle}`,
        value: F.handle
      }))
    ], z = (F) => {
      const ne = h.commands.get("transformImage"), G = oo(F, Ab), we = G.buttonView;
      return we.set({
        tooltip: k("Resize image"),
        commandValue: null,
        icon: Xb,
        isToggleable: !0,
        label: this._getOptionLabelValue(S),
        withText: !0,
        class: "ck-resize-image-button"
      }), we.bind("label").to(ne, "value", (ge) => {
        if (!ge || !ge.transform)
          return this._getOptionLabelValue(S);
        const Ce = p.find(
          (Ae) => Ae.handle === ge.transform
        );
        return Ce ? Ce.name : ge.transform;
      }), G.bind("isEnabled").to(this), Ti(
        G,
        () => this._getTransformDropdownListItemDefinitions(R, ne),
        {
          ariaLabel: k("Image resize list")
        }
      ), this.listenTo(G, "execute", (ge) => {
        h.execute(ge.source.commandName, {
          transform: ge.source.commandValue
        }), h.editing.view.focus();
      }), G;
    };
    h.ui.componentFactory.add("transformImage", z);
  }
  /**
   * A helper function for creating an option label value string.
   *
   * @param option A transform option object.
   * @returns The option label.
   */
  _getOptionLabelValue(p) {
    return p.label || p.value || this.editor.t("Original");
  }
  /**
   * A helper function that parses the transform options and returns list item definitions ready for use in the dropdown.
   *
   * @param options The transform options.
   * @param command The transform image command.
   * @returns Dropdown item definitions.
   */
  _getTransformDropdownListItemDefinitions(p, h) {
    const k = new ro();
    return p.map((S) => {
      const R = {
        type: "button",
        model: new Hn({
          commandName: "transformImage",
          commandValue: S.value,
          label: this._getOptionLabelValue(S),
          withText: !0,
          icon: null
        })
      };
      R.model.bind("isOn").to(h, "value", Jb(S.value)), k.add(R);
    }), k;
  }
}
function Jb(de) {
  return (p) => {
    const h = p;
    return de === null && h === de ? !0 : h !== null && h.transform === de;
  };
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class Ov extends Ot {
  static get requires() {
    return [dp, Zb];
  }
  static get pluginName() {
    return "ImageTransform";
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class ev extends Us {
  refresh() {
    const p = this._element(), h = this._srcInfo(p);
    if (this.isEnabled = !!h, this.isEnabled) {
      let k = {
        assetId: h.assetId
      };
      Craft.sendActionRequest("POST", "ckeditor/ckeditor/image-permissions", {
        data: k
      }).then((S) => {
        S.data.editable === !1 && (this.isEnabled = !1);
      });
    }
  }
  /**
   * Returns the selected image element.
   */
  _element() {
    const p = this.editor;
    return p.plugins.get("ImageUtils").getClosestSelectedImageElement(
      p.model.document.selection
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
  _srcInfo(p) {
    if (!p || !p.hasAttribute("src"))
      return null;
    const h = p.getAttribute("src"), k = h.match(
      /(.*)#asset:(\d+)(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/
    );
    return k ? {
      src: h,
      assetId: k[2],
      transform: k[3]
    } : null;
  }
  /**
   * Executes the command.
   *
   * @fires execute
   */
  execute() {
    const p = this._srcInfo(this._element());
    p && new Craft.AssetImageEditor(p.assetId, {
      allowSavingAsNew: !1,
      // todo: we might want to change that, but currently we're doing the same functionality as in Redactor
      allowDegreeFractions: Craft.isImagick
    });
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class pp extends Ot {
  static get requires() {
    return [Vs];
  }
  static get pluginName() {
    return "ImageEditorEditing";
  }
  init() {
    const p = this.editor;
    if (p.commands.add("imageEditor", new ev(p)), this.assets = new Map(
      Object.entries(p.config.get("assetRevisions") ?? {})
    ), this.versions = new Map(
      [...this.assets].map(([h, { version: k }]) => [h, k])
    ), this.urls = /* @__PURE__ */ new Map(), this.refreshes = /* @__PURE__ */ new Map(), p.editing.downcastDispatcher.on(
      "attribute:src:imageBlock",
      (h, k, S) => {
        var Ae, Ye, mt;
        const R = (Ae = k.attributeNewValue) == null ? void 0 : Ae.match(
          /^([^#]*)(#asset:(\d+)(?:@\d+)?(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?.*)$/
        );
        if (!R)
          return;
        const [, z, F, ne, G] = R;
        let we = this.urls.get(this._key(ne, G)) ?? z;
        const ge = (mt = (Ye = this.assets.get(ne)) == null ? void 0 : Ye.revisions) == null ? void 0 : mt[G ?? ""];
        if (ge && (we += (we.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(ge)), we === z)
          return;
        const Ce = p.plugins.get(Vs).findViewImgElement(S.mapper.toViewElement(k.item));
        S.writer.setAttribute("src", we + F, Ce);
      },
      { priority: "low" }
    ), Craft.messageReceiver) {
      const h = (k) => {
        var S;
        ((S = k.data) == null ? void 0 : S.event) === "saveElement" && k.data.id && this._refreshImages(String(k.data.id)).catch(() => {
        });
      };
      Craft.messageReceiver.addEventListener("message", h), p.on("destroy", () => {
        Craft.messageReceiver.removeEventListener("message", h);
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
  async imageUrl(p, h) {
    p = String(p);
    let k, S;
    do
      S = this.refreshes.get(p), { data: k } = await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/image-url",
        { data: { assetId: p, transform: h } }
      );
    while (this.refreshes.get(p) !== S);
    return this._setImageRevision(p, h, k), k;
  }
  /**
   * @param {string} assetId
   * @param {string|null|undefined} transform
   * @param {{version: string|null, revision: string|null}} data
   * @private
   */
  _setImageRevision(p, h, { version: k, revision: S }) {
    let R = this.assets.get(p);
    (!R || R.version !== k) && (R = { version: k, revisions: {} }, this.assets.set(p, R)), R.revisions[h ?? ""] = S, this.urls.delete(this._key(p, h));
  }
  /**
   * Shows the latest file for the asset’s images, if it has changed.
   *
   * @param {string} assetId
   * @private
   */
  async _refreshImages(p) {
    const h = Symbol();
    this.refreshes.set(p, h);
    const k = this._images(p);
    if (!k.length)
      return;
    const { data: S } = await Craft.sendActionRequest(
      "POST",
      "ckeditor/ckeditor/image-url",
      { data: { assetId: p } }
    );
    if (S.version === this.versions.get(p))
      return;
    const R = /* @__PURE__ */ new Map();
    let z = { "": S.revision };
    for (const ne of k) {
      const G = this._key(p, ne.transform);
      if (R.has(G))
        continue;
      let { url: we, revision: ge } = S;
      ne.transform && (await Craft.sendActionRequest("POST", "assets/generate-transform", {
        data: { assetId: p, handle: ne.transform }
      }), {
        data: { url: we, revision: ge }
      } = await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/image-url",
        { data: { assetId: p, transform: ne.transform } }
      )), !ge && we === (this.urls.get(G) ?? ne.url) && await fetch(we, {
        cache: "reload",
        mode: "no-cors",
        credentials: "include"
      }).catch(() => {
      }), R.set(G, we), z[ne.transform ?? ""] = ge;
    }
    if (this.editor.state === "destroyed" || this.refreshes.get(p) !== h)
      return;
    const F = this.assets.get(p);
    (F == null ? void 0 : F.version) === S.version && (z = { ...F.revisions, ...z }), this.assets.set(p, { version: S.version, revisions: z }), this.versions.set(p, S.version);
    for (const ne of [...this.urls.keys()])
      ne.startsWith(`${p}:`) && this.urls.delete(ne);
    for (const [ne, G] of R)
      this.urls.set(ne, G);
    for (const { element: ne } of this._images(p))
      this.editor.editing.reconvertItem(ne);
  }
  /**
   * Returns the editor’s block images for an asset.
   *
   * @param {string} assetId
   * @returns {{element: *, url: string, transform: string|undefined}[]}
   * @private
   */
  _images(p) {
    var S;
    const h = this.editor.model, k = [];
    for (const { item: R } of h.createRangeIn(h.document.getRoot()).getWalker({ ignoreElementEnd: !0 })) {
      if (!R.is("element", "imageBlock"))
        continue;
      const z = (S = R.getAttribute("src")) == null ? void 0 : S.match(
        /^([^#]*)#asset:(\d+)(?:@\d+)?(?::transform:([a-zA-Z][a-zA-Z0-9_]*))?/
      );
      (z == null ? void 0 : z[2]) === p && k.push({ element: R, url: z[1], transform: z[3] });
    }
    return k;
  }
  _key(p, h) {
    return `${p}:${h ?? ""}`;
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class tv extends Ot {
  static get requires() {
    return [pp];
  }
  static get pluginName() {
    return "ImageEditorUI";
  }
  init() {
    const h = this.editor.commands.get("imageEditor");
    this.bind("isEnabled").to(h), this._registerImageEditorButton();
  }
  /**
   * A helper function that creates a button component for the plugin that triggers launch of the Image Editor.
   */
  _registerImageEditorButton() {
    const p = this.editor, h = p.t, k = p.commands.get("imageEditor"), S = () => {
      const R = new Bn();
      return R.set({
        label: h("Edit Image"),
        withText: !0
      }), R.bind("isEnabled").to(k), this.listenTo(R, "execute", (z) => {
        p.execute("imageEditor"), p.editing.view.focus();
      }), R;
    };
    p.ui.componentFactory.add("imageEditor", S);
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class Nv extends Ot {
  static get requires() {
    return [pp, tv];
  }
  static get pluginName() {
    return "ImageEditor";
  }
}
class nv extends Us {
  execute(p) {
    const h = this.editor, k = h.model.document.selection;
    if (!k.isCollapsed && k.getFirstRange()) {
      const R = k.getSelectedElement();
      h.execute("insertParagraph", {
        position: h.model.createPositionAfter(R)
      });
    }
    h.model.change((R) => {
      const z = R.createElement("craftEntryModel", {
        ...Object.fromEntries(k.getAttributes()),
        cardHtml: p.cardHtml,
        entryId: p.entryId,
        siteId: p.siteId
      });
      h.model.insertObject(z, null, null, {
        setSelection: "on"
      });
    });
  }
  refresh() {
    this.isEnabled = !0;
  }
}
class rv extends Ot {
  /**
   * @inheritDoc
   */
  static get requires() {
    return [Lb];
  }
  /**
   * @inheritDoc
   */
  static get pluginName() {
    return "CraftEntriesEditing";
  }
  /**
   * @inheritDoc
   */
  init() {
    this._defineSchema(), this._defineConverters();
    const p = this.editor;
    p.commands.add("insertEntry", new nv(p)), p.editing.mapper.on(
      "viewToModelPosition",
      jb(p.model, (h) => {
        h.hasClass("cke-entry-card");
      })
    );
  }
  /**
   * Defines model schema for our widget.
   * @private
   */
  _defineSchema() {
    this.editor.model.schema.register("craftEntryModel", {
      inheritAllFrom: "$blockObject",
      allowAttributes: ["cardHtml", "entryId", "siteId"],
      allowChildren: !1
    });
  }
  /**
   * Defines conversion methods for model and both editing and data views.
   * @private
   */
  _defineConverters() {
    const p = this.editor.conversion;
    p.for("upcast").elementToElement({
      view: {
        name: "craft-entry"
        // has to be lower case
      },
      model: (k, { writer: S }) => {
        const R = k.getAttribute("data-card-html"), z = k.getAttribute("data-entry-id"), F = k.getAttribute("data-site-id") ?? null;
        return S.createElement("craftEntryModel", {
          cardHtml: R,
          entryId: z,
          siteId: F
        });
      }
    }), p.for("editingDowncast").elementToElement({
      model: "craftEntryModel",
      view: (k, { writer: S }) => {
        const R = k.getAttribute("entryId") ?? null, z = k.getAttribute("siteId") ?? null, F = S.createContainerElement("div", {
          class: "cke-entry-card",
          "data-entry-id": R,
          "data-site-id": z
        });
        return h(k, S, F), Vb(F, S);
      }
    }), p.for("dataDowncast").elementToElement({
      model: "craftEntryModel",
      view: (k, { writer: S }) => {
        const R = k.getAttribute("entryId") ?? null, z = k.getAttribute("siteId") ?? null;
        return S.createContainerElement("craft-entry", {
          "data-entry-id": R,
          "data-site-id": z
        });
      }
    });
    const h = (k, S, R) => {
      this._getCardHtml(k).then((z) => {
        const F = S.createRawElement(
          "div",
          null,
          function(G) {
            G.innerHTML = z.cardHtml, Craft.appendHeadHtml(z.headHtml), Craft.appendBodyHtml(z.bodyHtml);
          }
        );
        S.insert(S.createPositionAt(R, 0), F);
        const ne = this.editor;
        ne.editing.view.focus(), setTimeout(() => {
          Craft.cp.elementThumbLoader.load($(ne.ui.element));
        }, 100), ne.model.change((G) => {
          ne.ui.update(), $(ne.sourceElement).trigger("keyup");
        });
      });
    };
  }
  /**
   * Get card html either from the attribute or via ajax request. In both cases, return via a promise.
   *
   * @param modelItem
   * @returns {Promise<unknown>|Promise<T | string>}
   * @private
   */
  async _getCardHtml(p) {
    var F, ne, G;
    let h = p.getAttribute("cardHtml") ?? null;
    if (h)
      return { cardHtml: h };
    let k = $(this.editor.sourceElement).parents(".field");
    const S = $(k[0]).data("layout-element"), R = p.getAttribute("entryId") ?? null, z = p.getAttribute("siteId") ?? null;
    try {
      const we = this.editor, Ce = $(we.ui.view.element).closest(
        "form,.lp-editor-container"
      ).data("elementEditor");
      Ce && await Ce.checkForm();
      const { data: Ae } = await Craft.sendActionRequest(
        "POST",
        "ckeditor/ckeditor/entry-card-html",
        {
          data: {
            entryId: R,
            siteId: z,
            layoutElementUid: S
          }
        }
      );
      return Ae;
    } catch (we) {
      return console.error((F = we == null ? void 0 : we.response) == null ? void 0 : F.data), { cardHtml: '<div class="element card"><div class="card-content"><div class="card-heading"><div class="label error"><span>' + (((G = (ne = we == null ? void 0 : we.response) == null ? void 0 : ne.data) == null ? void 0 : G.message) || "An unknown error occurred.") + "</span></div></div></div></div>" };
    }
  }
}
class ov extends Ub {
  constructor(p) {
    super(p), this.domEventType = "dblclick";
  }
  onDomEvent(p) {
    this.fire(p.type, p);
  }
}
class iv extends $t {
  constructor(p, h = {}) {
    super(p), this.set("isFocused", !1), this.entriesUi = h.entriesUi, this.editor = this.entriesUi.editor, this.entryType = h.entryType;
    const k = this.editor.commands.get("insertEntry");
    let S = new Bn(), R = {
      commandValue: this.entryType.model.commandValue,
      //entry type id
      label: this.entryType.model.label,
      withText: !this.entryType.model.icon,
      tooltip: Craft.t("app", "New {type}", {
        type: this.entryType.model.label
      })
    }, z = ["btn", "ck-reset_all-excluded"];
    this.entryType.model.icon && z.push(["icon", "cp-icon"]), R.class = z.join(" "), this.entryType.model.withIcon && (R.icon = this.entryType.model.icon), S.set(R), this.listenTo(S, "execute", (F) => {
      this.entriesUi._showCreateEntrySlideout(F.source.commandValue);
    }), S.bind("isEnabled").to(k), this.setTemplate({
      tag: "div",
      attributes: {
        // ck-reset_all-excluded class is needed so that CKE doesn't mess with the styles we already have
        class: ["entry-type-button"]
      },
      children: [S]
    });
  }
  // this is needed so that the button is focusable
  focus() {
    this.element.children[0].focus();
  }
}
class av extends $t {
  constructor(p, h = {}) {
    super(p), this.bindTemplate, this.set("isFocused", !1), this.entriesUi = h.entriesUi, this.editor = this.entriesUi.editor;
    const k = h.entryTypes, S = this.editor.commands.get("insertEntry");
    let R = new ro();
    k.forEach((F) => {
      F.model.color && (F.model.class || (F.model.class = ""), F.model.class += "icon " + F.model.color), R.add(F);
    });
    const z = oo(p);
    z.buttonView.set({
      label: Craft.t("ckeditor", "Add nested content"),
      icon: cp,
      tooltip: !0,
      withText: !1
    }), z.bind("isEnabled").to(S), z.id = Craft.uuid(), Ti(z, () => R, {
      ariaLabel: Craft.t("ckeditor", "Entry types list")
    }), this.listenTo(z, "execute", (F) => {
      this.entriesUi._showCreateEntrySlideout(F.source.commandValue);
    }), this.setTemplate({
      tag: "div",
      attributes: {
        // ck-reset_all-excluded class is needed so that CKE doesn't mess with the styles we already have
        class: ["entry-type-button"]
      },
      children: [z]
    });
  }
  // this is needed so that the dropdown button is focusable
  focus() {
    this.element.children[0].children[0].focus();
  }
}
class sv extends $t {
  constructor(p, h = {}) {
    super(p), this.bindTemplate, this.set("isFocused", !1), this.entriesUi = h.entriesUi, this.editor = this.entriesUi.editor;
    const k = this.editor.commands.get("insertEntry"), S = oo(p);
    S.buttonView.set({
      label: Craft.t("ckeditor", "Add nested content"),
      icon: cp,
      tooltip: !0,
      withText: !1
    }), S.bind("isEnabled").to(k), S.id = Craft.uuid(), this.listenTo(S, "execute", (R) => {
      this.entriesUi._showCreateEntrySlideout(R.source.commandValue);
    }), this.setTemplate({
      tag: "div",
      attributes: {
        // ck-reset_all-excluded class is needed so that CKE doesn't mess with the styles we already have
        class: ["entry-type-button"],
        tabindex: -1
      },
      children: [S]
    });
  }
  // this is needed so that the button is focusable
  focus() {
    this.element.focus();
  }
}
class lv extends Ot {
  /**
   * @inheritDoc
   */
  static get requires() {
    return [rp];
  }
  /**
   * @inheritDoc
   */
  static get pluginName() {
    return "CraftEntriesUI";
  }
  /**
   * @inheritDoc
   */
  init() {
    this._createToolbarEntriesButtons(), this.editor.ui.componentFactory.add("editEntryBtn", (p) => this._createEditEntryBtn(p)), this._listenToEvents();
  }
  /**
   * @inheritDoc
   */
  afterInit() {
    this.editor.plugins.get(
      rp
    ).register("entriesBalloon", {
      ariaLabel: Craft.t("ckeditor", "Entry toolbar"),
      // Toolbar Buttons
      items: ["editEntryBtn"],
      // If a related element is returned the toolbar is attached
      getRelatedElement: (h) => {
        const k = h.getSelectedElement();
        return k && Fb(k) && k.hasClass("cke-entry-card") ? k : null;
      }
    });
  }
  /**
   * Hook up event listeners
   *
   * @private
   */
  _listenToEvents() {
    const p = this.editor.editing.view, h = p.document;
    p.addObserver(ov), this.editor.listenTo(h, "dblclick", (k, S) => {
      if (!this.editor.isReadOnly) {
        const R = this.editor.editing.mapper.toModelElement(
          S.target.parent
        );
        R.name === "craftEntryModel" && this._initEditEntrySlideout(S, R);
      }
    });
  }
  _initEditEntrySlideout(p = null, h = null) {
    if (this.editor.isReadOnly)
      return;
    h === null && (h = this.editor.model.document.selection.getSelectedElement());
    const k = h.getAttribute("entryId"), S = h.getAttribute("siteId") ?? null;
    this._showEditEntrySlideout(k, S, h);
  }
  /**
   * Creates toolbar buttons that allow for an entry of given type to be inserted into the editor
   *
   * @private
   */
  _createToolbarEntriesButtons() {
    const h = this.editor.config.get("entryTypeOptions");
    if (!(!h || !h.length))
      if (h.length == 1 && h[0].value == "fake")
        this.editor.ui.componentFactory.add(
          "createEntry",
          (k) => new sv(this.editor.locale, {
            entriesUi: this
          })
        );
      else {
        let k = this._getEntryTypeButtonsCollection(
          h ?? []
        ), S = k.filter((z) => z.model.expanded), R = k.filter((z) => !z.model.expanded);
        S.forEach((z, F) => {
          this.editor.ui.componentFactory.add(
            `createEntry-${z.model.uid}`,
            (ne) => new iv(this.editor.locale, {
              entriesUi: this,
              entryType: z
            })
          );
        }), R.length && this.editor.ui.componentFactory.add(
          "createEntry",
          (z) => new av(this.editor.locale, {
            entriesUi: this,
            entryTypes: R
          })
        );
      }
  }
  /**
   * Creates a list of entry type options that go into the insert entry button
   *
   * @param options
   * @returns {Collection<Record<string, any>>}
   * @private
   */
  _getEntryTypeButtonsCollection(p) {
    const h = new ro();
    return p.map((k) => {
      const S = {
        type: "button",
        model: new Hn({
          commandValue: k.value,
          //entry type id
          color: k.expanded ? null : k.color,
          expanded: k.expanded,
          icon: k.icon,
          label: k.label || k.value,
          uid: k.uid,
          withIcon: k.icon,
          withText: k.expanded ? !k.icon : !0
          // items in a dropdown should always have text
        })
      };
      h.add(S);
    }), h;
  }
  /**
   * Creates an edit entry button that shows in the contextual balloon for each craft entry widget
   * @param locale
   * @returns {ButtonView}
   * @private
   */
  _createEditEntryBtn(p) {
    if (this.editor.isReadOnly)
      return;
    const h = new Bn(p);
    return h.set({
      isEnabled: !0,
      label: Craft.t("app", "Edit {type}", {
        type: Craft.elementTypeNames["craft\\elements\\Entry"][2]
      }),
      tooltip: !0,
      withText: !0
    }), this.listenTo(h, "execute", (k) => {
      this._initEditEntrySlideout();
    }), h;
  }
  /**
   * Returns Craft.ElementEditor instance that the CKEditor field belongs to.
   *
   * @returns {*}
   */
  getElementEditor() {
    return $(this.editor.ui.view.element).closest(
      "form,.lp-editor-container"
    ).data("elementEditor");
  }
  /**
   * Returns HTML of the card by the entry ID.
   *
   * @param entryId
   * @returns {*}
   * @private
   */
  _getCardElement(p) {
    return $(this.editor.ui.element).find('.element.card[data-id="' + p + '"]');
  }
  /**
   * Opens an element editor for existing entry
   *
   * @param entryId
   * @private
   */
  _showEditEntrySlideout(p, h, k) {
    const S = this.editor, R = S.model, z = this.getElementEditor();
    let F = this._getCardElement(p);
    const ne = F.data("owner-id");
    let G = {
      siteId: h
    }, we = F.parents(".field");
    we.length && $(we[0]).hasClass("has-errors") && (G.prevalidate = !0);
    const ge = Craft.createElementEditor(this.elementType, null, {
      elementId: p,
      params: G,
      onLoad: () => {
        ge.elementEditor.on("update", () => {
          Craft.Preview.refresh();
        });
      },
      onBeforeSubmit: async () => {
        if (F !== null && Garnish.hasAttr(F, "data-owner-is-canonical") && (!z || !z.settings.isUnpublishedDraft)) {
          await ge.elementEditor.checkForm(!0, !0);
          let Ce = $(S.sourceElement).attr("name");
          z && Ce && await z.setFormValue(Ce, "*"), z && z.settings.draftId && ge.elementEditor.settings.draftId && (ge.elementEditor.settings.saveParams || (ge.elementEditor.settings.saveParams = {}), ge.elementEditor.settings.saveParams.action = "elements/save-nested-element-for-derivative", ge.elementEditor.settings.saveParams.newOwnerId = z.getDraftElementId(ne));
        }
      },
      onSubmit: (Ce) => {
        let Ae = this._getCardElement(p);
        Ae !== null && Ce.data.id != Ae.data("id") && (Ae.attr("data-id", Ce.data.id).data("id", Ce.data.id).data("owner-id", Ce.data.ownerId), S.editing.model.change((Ye) => {
          Ye.setAttribute("entryId", Ce.data.id, k), S.ui.update();
        }), Craft.refreshElementInstances(Ce.data.id));
      }
    });
    ge.on("beforeClose", () => {
      R.change((Ce) => {
        Ce.setSelection(Ce.createPositionAfter(k)), S.editing.view.focus();
      });
    }), ge.on("close", () => {
      S.editing.view.focus();
    });
  }
  /**
   * Creates new entry and opens the element editor for it
   *
   * @param entryTypeId
   * @private
   */
  async _showCreateEntrySlideout(p) {
    var ge, Ce;
    const h = this.editor, k = h.model, R = k.document.selection.getFirstRange(), z = h.config.get(
      "nestedElementAttributes"
    ), F = Object.assign({}, z, {
      typeId: p
    }), ne = this.getElementEditor();
    ne && (await ne.markDeltaNameAsModified(h.sourceElement.name), F.ownerId = ne.getDraftElementId(
      z.ownerId
    ));
    let G;
    try {
      G = (await Craft.sendActionRequest(
        "POST",
        "elements/create",
        {
          data: F
        }
      )).data;
    } catch (Ae) {
      throw Craft.cp.displayError((Ce = (ge = Ae == null ? void 0 : Ae.response) == null ? void 0 : ge.data) == null ? void 0 : Ce.error), Ae;
    }
    const we = Craft.createElementEditor(this.elementType, {
      elementId: G.element.id,
      draftId: G.element.draftId,
      params: {
        fresh: 1,
        siteId: G.element.siteId
      },
      onSubmit: (Ae) => {
        h.commands.execute("insertEntry", {
          entryId: Ae.data.id,
          siteId: Ae.data.siteId
        });
      }
    });
    we.on("beforeClose", () => {
      we.$triggerElement = null, k.change((Ae) => {
        Ae.setSelection(
          Ae.createPositionAt(
            h.model.document.getRoot(),
            R.end.path[0]
          )
        );
      }), h.editing.view.focus();
    });
  }
}
class cv extends Ot {
  static get requires() {
    return [rv, lv];
  }
  static get pluginName() {
    return "CraftEntries";
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
function fp(de, p) {
  if (p)
    return de.type === "bool" && de.value == !0 ? "" : p;
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class uv extends Ot {
  static get pluginName() {
    return "CraftLinkEditing";
  }
  constructor() {
    super(...arguments), this.conversionData = [], this.editor.config.define("advancedLinkFields", []);
  }
  init() {
    const h = this.editor.config.get("advancedLinkFields");
    this.conversionData = h.map((k) => k.conversion ?? null).filter((k) => k), this._defineSchema(), this._defineConverters(), this._adjustLinkCommand(), this._adjustUnlinkCommand();
  }
  _defineSchema() {
    const p = this.editor.model.schema;
    let h = this.conversionData.map((k) => k.model);
    p.extend("$text", {
      allowAttributes: h
    });
  }
  _defineConverters() {
    const p = this.editor.conversion;
    for (let h = 0; h < this.conversionData.length; h++)
      p.for("downcast").attributeToElement({
        model: this.conversionData[h].model,
        view: (k, { writer: S }) => {
          const R = S.createAttributeElement(
            "a",
            { [this.conversionData[h].view]: k },
            { priority: 5 }
          );
          return S.setCustomProperty("link", !0, R), R;
        }
      }), p.for("upcast").attributeToAttribute({
        view: {
          name: "a",
          key: this.conversionData[h].view
        },
        model: {
          key: this.conversionData[h].model,
          value: (k, S) => k.getAttribute(this.conversionData[h].view)
        }
      });
    p.for("editingDowncast").add((h) => {
      h.on(
        "attribute:linkHref",
        (k, S, { mapper: R, writer: z }) => {
          if (!S.attributeNewValue || !S.item.is("$textProxy"))
            return;
          const F = R.toViewRange(S.range);
          for (const ne of F.getItems())
            for (const G of ne.getAncestors())
              G.is("attributeElement", "a") && G.hasAttribute("href") && !G.getCustomProperty("link") && z.setCustomProperty("link", !0, G);
        },
        { priority: "low" }
      );
    });
  }
  _adjustLinkCommand() {
    const p = this.editor, h = p.commands.get("link");
    let k = !1;
    h.on(
      "execute",
      (S, R) => {
        if (k) {
          k = !1;
          return;
        }
        S.stop(), k = !0;
        const z = R[3] || {}, F = p.model.document.selection;
        p.model.change((ne) => {
          p.execute("link", ...R);
          const G = F.getFirstPosition();
          let we = null;
          if (F.isCollapsed) {
            const ge = G.textNode || G.nodeBefore;
            we = ge != null && ge.hasAttribute("linkHref") ? op(
              G,
              "linkHref",
              ge.getAttribute("linkHref"),
              p.model
            ) : ne.createRangeOn(ge);
          }
          this.conversionData.forEach((ge) => {
            const Ce = fp(
              ge,
              z[ge.model]
            );
            if (F.isCollapsed)
              Ce !== void 0 ? ne.setAttribute(ge.model, Ce, we) : ne.removeAttribute(ge.model, we);
            else {
              const Ae = p.model.schema.getValidRanges(
                F.getRanges(),
                ge.model
              );
              for (const Ye of Ae)
                Ce !== void 0 ? ne.setAttribute(ge.model, Ce, Ye) : ne.removeAttribute(ge.model, Ye);
            }
          });
        });
      },
      { priority: "high" }
    );
  }
  _adjustUnlinkCommand() {
    const p = this.editor, h = p.commands.get("unlink"), { model: k } = p, { selection: S } = k.document;
    let R = !1;
    h.on(
      "execute",
      (z) => {
        R || (z.stop(), k.change(() => {
          R = !0, p.execute("unlink"), R = !1, k.change((F) => {
            let ne;
            this.conversionData.forEach((G) => {
              S.isCollapsed ? ne = [
                op(
                  S.getFirstPosition(),
                  G.model,
                  S.getAttribute(G.model),
                  k
                )
              ] : ne = k.schema.getValidRanges(
                S.getRanges(),
                G.model
              );
              for (const we of ne)
                F.removeAttribute(G.model, we);
            });
          });
        }));
      },
      { priority: "high" }
    );
  }
}
class dv extends $t {
  constructor(p, h = {}) {
    super(p), this.bindTemplate, this.set("isFocused", !1), this.linkUi = h.linkUi, this.editor = this.linkUi.editor, this.elementId = this.linkUi._getLinkElementId(), this.siteId = this.linkUi._getLinkSiteId(), this.linkOption = h.linkOption;
    const k = this.linkUi._getLinkElementRefHandle();
    if (this.button = null, k) {
      const S = this.linkUi.linkTypeDropdownItemModels[k];
      this.linkUi.linkTypeDropdownView.buttonView.label == S.label && (this.button = Craft.t("app", "Loading"));
    }
    this.button == null && (this.button = new Bn(), this.button.set({
      label: Craft.t("app", "Choose"),
      withText: !0,
      class: "btn add icon dashed"
    })), this.setTemplate({
      tag: "div",
      attributes: {
        // ck-reset_all-excluded class is needed so that CKE doesn't mess with the styles we already have
        class: ["elementselect", "ck-reset_all-excluded"],
        tabindex: 0
      },
      children: [this.button]
    });
  }
  // this is needed so that the '.elementselect' is focusable
  focus() {
    this.element.focus();
  }
  render() {
    super.render();
    const p = this.linkUi, h = p._linkUI, k = this.linkOption;
    this.element.addEventListener("click", function(S) {
      if (this.children[0].classList.contains("add") || S.target.classList.contains("ck-button__label")) {
        const R = h.formView.displayedTextInputView.fieldView.element.value;
        h._hideUI(!1), p._showElementSelectorModal(k, R);
      }
    }), this.element.children.length == 0 && Craft.sendActionRequest(
      "POST",
      "ckeditor/ckeditor/render-element-with-supported-sites",
      {
        data: {
          elements: [
            {
              type: k.elementType,
              id: this.elementId,
              siteId: this.siteId,
              instances: [
                {
                  context: "field",
                  ui: "chip",
                  sortable: !1,
                  showActionMenu: !1
                }
              ]
            }
          ]
        }
      }
    ).then((S) => {
      var R, z, F, ne;
      if (Object.keys(S.data.elements).length > 0) {
        if (Craft.isMultiSite && this.linkUi.sitesView != null)
          for (const [ge, Ce] of Object.entries(
            this.linkUi.sitesView.siteDropdownItemModels
          ))
            S.data.siteIds.includes(parseInt(ge)) || ge == "current" ? Ce.set("isEnabled", !0) : Ce.set("isEnabled", !1);
        this.element.innerHTML = S.data.elements[this.elementId][0], Craft.appendHeadHtml(S.data.headHtml), Craft.appendBodyHtml(S.data.bodyHtml);
        let G = this.element.firstChild;
        const we = [
          {
            icon: "arrows-rotate",
            label: Craft.t("app", "Replace"),
            callback: () => {
              this.linkUi._showElementSelectorModal(this.linkOption);
            }
          },
          {
            icon: "remove",
            label: Craft.t("app", "Remove"),
            callback: () => {
              this.editor.commands.get("unlink").execute();
            }
          }
        ];
        Craft.addActionsToChip(G, we), (z = (R = this.linkUi.sitesView) == null ? void 0 : R.siteDropdownView) != null && z.buttonView && ((F = this.linkUi.sitesView) == null || F.siteDropdownView.buttonView.set(
          "isVisible",
          !0
        )), p._alignFocus();
      } else if (((ne = this.linkUi.previousLinkValue) == null ? void 0 : ne.length) > 0) {
        const { formView: G } = this.linkUi._linkUI;
        G.urlInputView.fieldView.set(
          "value",
          this.linkUi.previousLinkValue
        );
      } else
        this.button = new Bn(), this.button.set({
          label: Craft.t("app", "Choose"),
          withText: !0,
          class: "btn add icon dashed"
        }), this.button.render(), this.element.innerHTML = this.button.element.outerHTML;
    }).catch((S) => {
      var R, z, F, ne;
      throw Craft.cp.displayError((z = (R = S == null ? void 0 : S.response) == null ? void 0 : R.data) == null ? void 0 : z.message), ((ne = (F = S == null ? void 0 : S.response) == null ? void 0 : F.data) == null ? void 0 : ne.message) ?? S;
    });
  }
}
class pv extends $t {
  constructor(p, h = {}) {
    super(p), this.bindTemplate, this.set("isFocused", !1), this.linkUi = h.linkUi, this.editor = this.linkUi.editor, this.elementId = this.linkUi._getLinkElementId(), this.siteId = this.linkUi._getLinkSiteId(), this.linkOption = h.linkOption, this.linkUi._getLinkElementRefHandle(), this.siteDropdownView = oo(this.linkUi._linkUI.formView.locale), this.siteDropdownItemModels = null, this.localizedRefHandleRE = null;
    const k = CKE_LOCALIZED_REF_HANDLES.join("|");
    this.localizedRefHandleRE = new RegExp(
      `(#(?:${k}):\\d+)(?:@(\\d+))?`
    ), this.setTemplate({
      tag: "div",
      attributes: {
        // ck-reset_all-excluded class is needed so that CKE doesn't mess with the styles we already have
        class: ["sites-dropdown", "ck-reset_all-excluded"],
        tabindex: 0
      },
      children: [this.siteDropdownView]
    });
  }
  // this is needed so that the '.elementselect' is focusable
  focus() {
    this.element.focus();
  }
  render() {
    super.render(), this._sitesDropdown();
  }
  _sitesDropdown() {
    const { formView: p } = this.linkUi._linkUI, { urlInputView: h } = p, { fieldView: k } = h;
    this.siteDropdownView.buttonView.set({
      label: "",
      withText: !0,
      isVisible: !0
    }), this.siteDropdownItemModels = Object.fromEntries(
      Craft.sites.map((S) => [
        S.id,
        new Hn({
          label: S.name,
          siteId: S.id,
          withText: !0
        })
      ])
    ), this.siteDropdownItemModels.current = new Hn({
      label: Craft.t("ckeditor", "Link to the current site"),
      siteId: null,
      withText: !0
    }), Ti(
      this.siteDropdownView,
      new ro([
        ...Craft.sites.map((S) => ({
          type: "button",
          model: this.siteDropdownItemModels[S.id]
        })),
        {
          type: "button",
          model: this.siteDropdownItemModels.current
        }
      ])
    ), this.siteDropdownView.on("execute", (S) => {
      const R = this.linkUi._urlInputRefMatch(this.localizedRefHandleRE);
      if (!R) {
        console.warn(
          `No reference tag hash present in URL: ${this.linkUi._urlInputValue()}`
        );
        return;
      }
      const { siteId: z } = S.source;
      let F = R[1];
      z && (F += `@${z}`), this.linkUi.previousLinkValue = this.linkUi._urlInputValue();
      const ne = this.linkUi._urlInputValue().replace(R[0], F);
      p.urlInputView.fieldView.set("value", ne), this._toggleSiteDropdownView();
    }), this.listenTo(k, "change:value", () => {
      this._toggleSiteDropdownView();
    }), this.listenTo(k, "input", () => {
      this._toggleSiteDropdownView();
    });
  }
  _toggleSiteDropdownView() {
    const p = this.linkUi._urlInputRefMatch(this.localizedRefHandleRE);
    if (p) {
      this.siteDropdownView.buttonView.set("isVisible", !0);
      let h = p[2] ? parseInt(p[2], 10) : null;
      h && typeof this.siteDropdownItemModels[h] > "u" && (h = null), this._selectSiteDropdownItem(h), this.siteDropdownView.buttonView.set("isVisible", !0);
    } else
      this.siteDropdownView.buttonView.set("isVisible", !1);
  }
  _selectSiteDropdownItem(p) {
    const h = this.siteDropdownItemModels[p ?? "current"], k = p ? Craft.t("ckeditor", "Site: {name}", { name: h.label }) : h.label;
    this.siteDropdownView.buttonView.set("label", k), Object.values(this.siteDropdownItemModels).forEach((S) => {
      S.set("isOn", S.siteId === h.siteId);
    });
  }
}
class fv extends $t {
  constructor(p, h = {}) {
    super(p);
    const k = this.bindTemplate;
    this.set("label", Craft.t("app", "Advanced")), this.linkUi = h.linkUi, this.editor = this.linkUi.editor, this.children = this.createCollection(), this.advancedChildren = this.createCollection(), this.setTemplate({
      tag: "details",
      attributes: {
        class: ["ck", "ck-form__details", "link-type-advanced"]
      },
      children: this.children
    }), this.summary = new $t(p), this.summary.setTemplate({
      tag: "summary",
      attributes: {
        class: ["ck", "ck-form__details__summary"]
      },
      children: [{ text: k.to("label") }]
    }), this.children.add(this.summary), this.advancedFieldsContainer = new $t(p), this.advancedFieldsContainer.setTemplate({
      tag: "div",
      attributes: {
        class: ["meta", "pane", "hairline"]
      },
      children: this.advancedChildren
    }), this.children.add(this.advancedFieldsContainer);
  }
  // this is needed so that the "Advanced" summary is focused when you tab into the details container
  focus() {
    this.summary.element.focus();
  }
  render() {
    super.render(), this.element.addEventListener("toggle", this.onToggle.bind(this));
  }
  // this is needed to control the focus order
  onToggle(p) {
    const { formView: h } = this.linkUi._linkUI;
    if (p.target.open) {
      const k = h._focusables.getIndex(this);
      this.advancedChildren._items.forEach((S, R) => {
        h._focusables.add(S, k + R + 1), h.focusTracker.add(S.element, k + R + 1);
      });
    } else
      this.advancedChildren._items.forEach((k, S) => {
        h._focusables.remove(k), h.focusTracker.remove(k.element);
      });
  }
}
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
class hv extends Ot {
  static get requires() {
    return [ip];
  }
  static get pluginName() {
    return "CraftLinkUI";
  }
  constructor() {
    super(...arguments), this.linkTypeWrapperView = null, this.advancedView = null, this.elementInputView = null, this.sitesView = null, this.urlSuffixInputView = null, this.previousLinkValue = null, this.linkTypeDropdownView = null, this.linkTypeDropdownItemModels = [], this.elementTypeRefHandleRE = null, this.textLinkOption = null, this.textLinkPrefix = null, this.urlWithRefHandleRE = null, this.conversionData = [], this.linkOptions = [], this.textLinkOptions = [], this.advancedLinkFields = [], this.editor.config.define("linkOptions", []), this.editor.config.define("textLinkOptions", []), this.editor.config.define("advancedLinkFields", []), this.editor.config.set("link.allowedProtocols", [
      // CKEditor's defaults, which apply when the setting isn't set
      ...this.editor.config.get("link.allowedProtocols") ?? [
        "https?",
        "ftps?",
        "mailto"
      ],
      "tel",
      "sms",
      ...this.editor.config.get("textLinkOptions").flatMap(
        (p) => p.prefixes.map(
          (h) => (
            // escaped, as CKEditor joins these into a regular expression
            h.replace(/:.*$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          )
        )
      )
    ]);
  }
  init() {
    const p = this.editor;
    this._linkUI = p.plugins.get(ip), this._balloon = p.plugins.get($b), this.linkOptions = p.config.get("linkOptions"), this.textLinkOptions = p.config.get("textLinkOptions"), this.advancedLinkFields = p.config.get("advancedLinkFields"), this.conversionData = this.advancedLinkFields.map((k) => k.conversion ?? null).filter((k) => k);
    const h = CKE_LOCALIZED_REF_HANDLES.join("|");
    this.elementTypeRefHandleRE = new RegExp(
      `(#((?:${h})):\\d+)`
    ), this.urlWithRefHandleRE = new RegExp(
      `(.+)(#((?:${h})):(\\d+))(?:@(\\d+))?`
    ), this._modifyFormViewTemplate(), this._balloon.on(
      "set:visibleView",
      (k, S, R, z) => {
        const { formView: F, propertiesView: ne, linkProviderItemsView: G } = this._linkUI;
        R === z || R !== F || (z !== ne && z !== G && F.urlInputView.fieldView.set("value", null), this._alignFocus());
      }
    );
  }
  /**
   * Reset focus order of the extra fields we're adding to the link form view
   */
  _alignFocus() {
    const { formView: p } = this._linkUI;
    let h = 0;
    this.linkTypeWrapperView && (this.linkTypeWrapperView._unboundChildren._items.forEach((k) => {
      p._focusables.has(k) && p._focusables.remove(k), p.focusTracker.remove(k.element), p._focusables.add(k, h), p.focusTracker.add(k.element, h), h++;
    }), this.advancedView !== null && (p._focusables.has(this.advancedView) && p._focusables.remove(this.advancedView), p.focusTracker.remove(this.advancedView), p._focusables.add(this.advancedView, h), p.focusTracker.add(this.advancedView.element, h)));
  }
  /**
   * Add all our custom fields (for element linking and advanced fields) to the link form view.
   */
  _modifyFormViewTemplate() {
    this._linkUI.formView || this._linkUI._createViews();
    const { formView: p } = this._linkUI;
    p.template.attributes.class.push(
      "ck-link-form_layout-vertical",
      "ck-vertical-form"
    ), this._linkOptionsDropdown(), this.advancedLinkFields && this.advancedLinkFields.length && this._advancedLinkFields();
  }
  /**
   * Get the value of the "default" URL input field.
   */
  _urlInputValue() {
    return this._linkUI.formView.urlInputView.fieldView.element.value;
  }
  /**
   * Returns whether the "default" URL input field value matched given regular expression.
   */
  _urlInputRefMatch(p) {
    return this._urlInputValue().match(p);
  }
  ////////////////////// Link Options Dropdown (link types) //////////////////////
  /**
   * Create a link type dropdown.
   */
  _linkOptionsDropdown() {
    const { formView: p } = this._linkUI, { urlInputView: h } = p, { fieldView: k } = h;
    this.linkTypeDropdownView = oo(p.locale), this.linkTypeDropdownView.buttonView.set({
      label: "",
      withText: !0,
      isVisible: !0
    }), this.linkTypeDropdownItemModels = Object.fromEntries(
      this._getLinkListItemDefinitions().map((S) => [S.handle, S])
    ), Ti(
      this.linkTypeDropdownView,
      new ro([
        ...this._getLinkListItemDefinitions().map((S) => ({
          type: "button",
          model: this.linkTypeDropdownItemModels[S.handle]
        }))
      ])
    ), k.isEmpty && this._showLinkTypeForm("default"), this.linkTypeDropdownView.on("execute", (S) => {
      this._selectLinkType(S.source);
    }), this.listenTo(k, "change:value", () => {
      if (k.value === null)
        return;
      const { option: S, prefix: R, address: z } = this._parseTextLink(
        this._urlInputValue()
      );
      this.textLinkOption = S, this.textLinkPrefix = R, S && (k.element.value = z), this._toggleLinkTypeDropdownView();
      const F = this._getLinkElementRefHandle();
      F ? this._showLinkTypeForm(
        this.linkTypeDropdownItemModels[F].linkOption
      ) : !S && this._urlInputValue().length == 0 && this.linkOptions.length ? this._selectLinkType(
        this.linkTypeDropdownItemModels[this.linkOptions[0].refHandle]
      ) : this._showLinkTypeForm("default");
    }), this.listenTo(k, "input", () => {
      this._toggleLinkTypeDropdownView();
    }), p.on(
      "submit",
      () => {
        const S = this._urlInputValue().trim();
        if (!this.textLinkOption)
          return;
        const R = this.editor.commands.get("link").value ?? "", z = this._parseTextLink(R);
        if (S === "" && (z.option !== this.textLinkOption || z.address !== ""))
          return;
        const { option: F, prefix: ne, address: G } = this._parseTextLink(S), we = F === this.textLinkOption ? G : S;
        k.element.value = (F === this.textLinkOption ? ne : this._textLinkPrefix()) + we;
        const { displayedTextInputView: ge } = p, Ce = ge.fieldView.element.value;
        ge.isEnabled && (Ce === "" || z.option && Ce === z.address) && (ge.fieldView.element.value = we);
      },
      { priority: "high" }
    );
  }
  /**
   * Get the refHandle from the URL field value.
   */
  _getLinkElementRefHandle() {
    let p = null;
    const h = this._urlInputValue().match(this.elementTypeRefHandleRE);
    return h && (p = h[2], p && typeof this.linkTypeDropdownItemModels[p] > "u" && (p = null)), p;
  }
  /**
   * Get element ID from the URL field value.
   */
  _getLinkElementId() {
    let p = null;
    const h = this._urlInputRefMatch(this.urlWithRefHandleRE);
    return h && (p = h[4] ? parseInt(h[4], 10) : null), p;
  }
  /**
   * Get site ID from the URL field value.
   */
  _getLinkSiteId() {
    let p = null;
    const h = this._urlInputRefMatch(this.urlWithRefHandleRE);
    return h && (p = h[5] ? parseInt(h[5], 10) : null), p;
  }
  /**
   * Toggle between element link and default URL link fields.
   */
  _toggleLinkTypeDropdownView() {
    let p = this._getLinkElementRefHandle();
    p ? (this.linkTypeDropdownView.buttonView.set("isVisible", !0), this._selectLinkTypeDropdownItem(p)) : this._selectLinkTypeDropdownItem(
      this.textLinkOption ? this._textLinkTypeHandle(this.textLinkOption) : "default"
    );
  }
  /**
   * Select link type from the dropdown.
   */
  _selectLinkTypeDropdownItem(p) {
    const h = this.linkTypeDropdownItemModels[p], k = p ? Craft.t("app", "{name}", { name: h.label }) : h.label;
    this.linkTypeDropdownView.buttonView.set("label", k), Object.values(this.linkTypeDropdownItemModels).forEach((S) => {
      S.set("isOn", S.handle === h.handle);
    });
  }
  /**
   * Select a link type from the menu, and show its form.
   */
  _selectLinkType({ linkOption: p, textLinkOption: h, handle: k }) {
    if (p) {
      const S = this._urlInputValue().trim();
      if (this.textLinkOption && S !== "") {
        const { option: R } = this._parseTextLink(S);
        this._linkUI.formView.urlInputView.fieldView.element.value = R === this.textLinkOption ? S : this._textLinkPrefix() + S;
      }
      this.textLinkOption = null, this._selectLinkTypeDropdownItem(p.refHandle), this._showLinkTypeForm(p);
    } else {
      this.textLinkOption !== (h ?? null) && (this.textLinkPrefix = null), this.textLinkOption = h ?? null;
      const { option: S, prefix: R, address: z } = this._parseTextLink(
        this._urlInputValue()
      );
      S && S === this.textLinkOption && (this._linkUI.formView.urlInputView.fieldView.element.value = z, this.textLinkPrefix = R), this._selectLinkTypeDropdownItem(k), this._showLinkTypeForm("default");
    }
  }
  /**
   * Returns the text link option whose prefix the value starts with (in any case), that prefix,
   * and the value without that prefix.
   */
  _parseTextLink(p) {
    for (const h of this.textLinkOptions) {
      const k = h.prefixes.find(
        (S) => p.toLowerCase().startsWith(S.toLowerCase())
      );
      if (k)
        return { option: h, prefix: k, address: p.slice(k.length) };
    }
    return { option: null, prefix: null, address: p };
  }
  /**
   * Returns whether a link target has been set: a URL, or the selected text link type
   * of the link being edited, which may not have an address (e.g. `mailto:`).
   */
  _hasLinkTarget() {
    if (this._urlInputValue().trim() !== "")
      return !0;
    const { option: p } = this._parseTextLink(
      this.editor.commands.get("link").value ?? ""
    );
    return this.textLinkOption !== null && p === this.textLinkOption;
  }
  /**
   * Returns the prefix to add to the selected text link option's value:
   * the one the link had, or the option's first one for a new link.
   */
  _textLinkPrefix() {
    return this.textLinkOption ? this.textLinkPrefix ?? this.textLinkOption.prefixes[0] : "";
  }
  /**
   * Get the link type dropdown handle for a text link option.
   * (Prefixed so it can't clash with an element type's ref handle.)
   */
  _textLinkTypeHandle(p) {
    return `text:${p.id}`;
  }
  /**
   * Get a list of all the options that should be shown in the link type dropdown.
   */
  _getLinkListItemDefinitions() {
    const p = [];
    for (const h of this.linkOptions)
      p.push(
        new Hn({
          label: h.label,
          handle: h.refHandle,
          linkOption: h,
          withText: !0
        })
      );
    p.push(
      new Hn({
        label: Craft.t("app", "URL"),
        handle: "default",
        withText: !0
      })
    );
    for (const h of this.textLinkOptions)
      p.push(
        new Hn({
          label: h.label,
          handle: this._textLinkTypeHandle(h),
          textLinkOption: h,
          withText: !0
        })
      );
    return p;
  }
  /**
   * Place the link type fields in the form.
   */
  _showLinkTypeForm(p) {
    var F, ne, G, we, ge, Ce;
    const { formView: h } = this._linkUI, { children: k } = h, { urlInputView: S } = h, { displayedTextInputView: R } = h;
    R.focus(), this.linkTypeWrapperView !== null && k.remove(this.linkTypeWrapperView), p === "default" ? (this.elementInputView = S, S.fieldView.inputMode = ((ne = (F = this.textLinkOption) == null ? void 0 : F.inputAttributes) == null ? void 0 : ne.inputmode) ?? "url", this.sitesView !== null && (we = (G = this.sitesView) == null ? void 0 : G.siteDropdownView) != null && we.buttonView && this.sitesView.siteDropdownView.buttonView.set("isVisible", !1)) : (this.elementInputView = new dv(h.locale, {
      linkUi: this,
      linkOption: p,
      value: this._urlInputValue()
    }), this.sitesView !== null && (Ce = (ge = this.sitesView) == null ? void 0 : ge.siteDropdownView) != null && Ce.buttonView && this.sitesView.siteDropdownView.buttonView.set("isVisible", !1));
    let z = [
      this.linkTypeDropdownView,
      this.elementInputView
    ];
    if (Craft.isMultiSite && this.sitesView == null && (this.sitesView = new pv(h.locale, {
      linkUi: this,
      linkOption: p
    })), this.sitesView != null) {
      let Ae = new $t();
      Ae.setTemplate({
        tag: "span",
        attributes: {
          class: ["break"]
        }
      }), z.push(Ae, this.sitesView);
    }
    this.linkTypeWrapperView = new $t(), this.linkTypeWrapperView.setTemplate({
      tag: "div",
      children: z,
      attributes: {
        class: [
          "ck",
          "ck-form__row",
          "ck-form__row_large-top-padding",
          "link-type-group",
          "flex"
        ]
      }
    }), k.add(this.linkTypeWrapperView, 2);
  }
  /**
   * Show element selector modal for given element type (link option).
   */
  _showElementSelectorModal(p, h) {
    const k = this.editor, S = k.model, R = S.document.selection, z = R.isCollapsed, F = R.getFirstRange(), ne = this._linkUI._getSelectedLinkElement(), G = () => {
      k.editing.view.focus(), !z && F && S.change((we) => {
        we.setSelection(F);
      }), this._linkUI._hideFakeVisualSelection();
    };
    ne || this._linkUI._showFakeVisualSelection(), Craft.createElementSelectorModal(p.elementType, {
      storageKey: `ckeditor:${this.pluginName}:${p.elementType}`,
      sources: p.sources,
      criteria: p.criteria,
      defaultSiteId: k.config.get("elementSiteId"),
      autoFocusSearchBox: !1,
      onSelect: (we) => {
        var ge;
        if (we.length) {
          const Ce = we[0], Ae = ((ge = this.urlSuffixInputView) == null ? void 0 : ge.fieldView.element.value.trim()) ?? "", Ye = `${Ce.url}${Ae}#${p.refHandle}:${Ce.id}@${Ce.siteId}`;
          if (k.editing.view.focus(), (!z || ne) && F) {
            S.change((Ht) => {
              Ht.setSelection(F);
            });
            const mt = k.commands.get("link");
            let xt = this._getAdvancedFieldValues();
            mt.execute(Ye, {}, void 0, xt);
          } else
            S.change((mt) => {
              let xt = this._getAdvancedFieldValues(), Ht = { linkHref: Ye };
              this.conversionData.forEach((Ge) => {
                const gt = fp(
                  Ge,
                  xt[Ge.model]
                );
                gt !== void 0 && (Ht[Ge.model] = gt);
              });
              const wn = h || Ce.label;
              if (mt.insertText(wn, Ht, R.getFirstPosition()), F instanceof Hb)
                try {
                  const Ge = F.clone();
                  Ge.end.path[1] += wn.length, mt.setSelection(Ge);
                } catch {
                }
            });
          setTimeout(() => {
            this._linkUI._showUI(!0);
          }, 100);
        } else
          G();
      },
      onCancel: () => {
        G();
      },
      closeOtherModals: !1
    });
  }
  ////////////////////// Advanced Link Fields //////////////////////
  /**
   * Set up advanced link field.
   */
  _advancedLinkFields() {
    this._addAdvancedLinkFieldInputs(), this._handleAdvancedLinkFieldsFormSubmit(), this._trackAdvancedLinkFieldsValueChange();
  }
  /**
   * Create advanced link field inputs and add them to the link form view.
   */
  _addAdvancedLinkFieldInputs() {
    var S;
    const p = this.editor.commands.get("link"), { formView: h } = this._linkUI, { children: k } = h;
    this.advancedView = new fv(h.locale, {
      linkUi: this
    }), k.add(this.advancedView, 3);
    for (const R of this.advancedLinkFields) {
      let z = (S = R.conversion) == null ? void 0 : S.model;
      if (z && typeof h[z] > "u")
        if (R.conversion.type === "bool") {
          const F = new Bb();
          F.set({
            withText: !0,
            label: R.label,
            isToggleable: !0
          }), R.tooltip && (F.tooltip = R.tooltip), this.advancedView.advancedChildren.add(F), h[z] = F, h[z].bind("isOn").to(p, z, (ne) => ne === void 0 ? (h[z].element.value = "", !1) : (h[z].element.value = R.conversion.value, !0)), F.on("execute", () => {
            F.isOn ? (F.isOn = !1, h[z].element.value = "") : (F.isOn = !0, h[z].element.value = R.conversion.value);
          });
        } else {
          let F = this._addLabeledField(R);
          h[z] = F, h[z].fieldView.bind("value").to(p, z), h[z].fieldView.element.value = p[z] || "";
        }
      else if (R.value === "urlSuffix") {
        this.urlSuffixInputView = this._addLabeledField(R), this.listenTo(
          this.urlSuffixInputView.fieldView,
          "change:isFocused",
          (ne, G, we, ge) => {
            if (we !== ge && !we) {
              if (!this._hasLinkTarget())
                return;
              this._applyUrlSuffix(ne.source.element.value);
            }
          }
        ), this.listenTo(h.urlInputView.fieldView, "change:value", (ne) => {
          this._toggleUrlSuffixInputView(
            this.urlSuffixInputView,
            ne.source.isEmpty
          );
        });
        let F = !1;
        this.listenTo(
          h.urlInputView.fieldView,
          "change:isFocused",
          (ne, G, we) => {
            var Ae;
            const ge = !this._hasLinkTarget();
            if (we && (F = ge), ge)
              return;
            const Ce = (Ae = this.urlSuffixInputView) == null ? void 0 : Ae.fieldView.element.value.trim();
            if (!we && F && Ce !== "" && this._getUrlSuffix() === "") {
              this._applyUrlSuffix(Ce);
              return;
            }
            this._toggleUrlSuffixInputView(
              this.urlSuffixInputView,
              ne.source.isEmpty
            );
          }
        );
      }
    }
  }
  /**
   * Create a labeled field for given advanced field.
   */
  _addLabeledField(p) {
    const { formView: h } = this._linkUI;
    let k = new Wb(
      h.locale,
      qb
    );
    return k.label = p.label, p.tooltip && (k.infoText = p.tooltip), this.advancedView.advancedChildren.add(k), k;
  }
  /**
   * Populate URL suffix advanced field with content.
   * e.g. if a query string was added directly to the default URL input field,
   * ensure the value is also showing in the URL Suffix advanced field.
   */
  _toggleUrlSuffixInputView(p, h) {
    p.fieldView.set(
      "value",
      h ? "" : this._getUrlSuffix()
    );
  }
  /**
   * Get the URL field value without the {refTag} portion.
   */
  _getUrlWithoutRefTag() {
    const p = this._urlInputRefMatch(this.urlWithRefHandleRE);
    return p ? p[1] : this._urlInputValue();
  }
  /**
   * Get the query params and anchor from the URL field value.
   */
  _getUrlSuffix() {
    const p = this._getUrlWithoutRefTag();
    try {
      let h = new URL(p);
      return h.search + h.hash;
    } catch {
      const k = p.search(/[?#]/);
      return k === -1 ? "" : p.slice(k);
    }
  }
  /**
   * Replace the query params and anchor in the URL field value with given URL suffix.
   */
  _applyUrlSuffix(p) {
    const { formView: h } = this._linkUI, k = this._getUrlWithoutRefTag();
    let S;
    try {
      let z = new URL(k);
      S = k.replace(z.hash, "").replace(z.search, "");
    } catch {
      S = k.split("#")[0].split("?")[0];
    }
    const R = this._urlInputValue().replace(
      k,
      S.trim() + p.trim()
    );
    h.urlInputView.fieldView.set(
      "value",
      this._textLinkPrefix() + R
    );
  }
  /**
   * When link form is submitted, pass the advanced field values the link command.
   */
  _handleAdvancedLinkFieldsFormSubmit() {
    const h = this.editor.commands.get("link"), { formView: k } = this._linkUI;
    k.on(
      "submit",
      () => {
        if (!k.isValid())
          return;
        let S = this._getAdvancedFieldValues();
        h.once(
          "execute",
          (R, z) => {
            z[3] = z[3] ? Object.assign(z[3], S) : S;
          },
          { priority: "highest" }
        );
      },
      { priority: "high" }
    );
  }
  /**
   * Update the link command when the advanced field value changes.
   */
  _trackAdvancedLinkFieldsValueChange() {
    const p = this.editor, h = p.commands.get("link"), k = p.model.document.selection;
    this.conversionData.forEach((S) => {
      h.set(S.model, null), p.model.document.on("change", () => {
        h[S.model] = k.getAttribute(S.model);
      });
    });
  }
  /**
   * Get the values of all the advanced fields.
   */
  _getAdvancedFieldValues() {
    const { formView: p } = this._linkUI;
    let h = {};
    return this.conversionData.forEach((k) => {
      let S = [];
      k.type === "bool" ? S[k.model] = p[k.model].element.value : S[k.model] = p[k.model].fieldView.element.value, Object.assign(h, S);
    }), h;
  }
}
class Pv extends Ot {
  static get requires() {
    return [uv, hv];
  }
  static get pluginName() {
    return "CraftLink";
  }
}
var sp = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : {};
function mv(de) {
  return de && de.__esModule && Object.prototype.hasOwnProperty.call(de, "default") ? de.default : de;
}
var Si = { exports: {} }, gv = Si.exports, lp;
function yv() {
  return lp || (lp = 1, (function(de, p) {
    (function() {
      ((h, k = {}) => {
        if (typeof document > "u") return;
        let S = document.createElement("style");
        k.styleId && (S.id = k.styleId);
        for (let R of Object.keys(k.attributes || {})) S.setAttribute(R, k.attributes[R]);
        S.setAttribute("data-cke-inspector", "true"), S.appendChild(document.createTextNode(h)), document.head.appendChild(S);
      })(`.ck-inspector{--ck-inspector-color-tab-background-hover:#00000012;--ck-inspector-color-tab-active-border:#0dacef}.ck-inspector .ck-inspector-horizontal-nav{-webkit-user-select:none;user-select:none;flex-direction:row;align-self:stretch;display:flex}.ck-inspector .ck-inspector-horizontal-nav .ck-inspector-horizontal-nav__item{-webkit-appearance:none;background:0 0;border:0;border-bottom:2px solid #0000;align-self:stretch;padding:.5em 1em}.ck-inspector .ck-inspector-horizontal-nav .ck-inspector-horizontal-nav__item:hover{background:var(--ck-inspector-color-tab-background-hover)}.ck-inspector .ck-inspector-horizontal-nav .ck-inspector-horizontal-nav__item.ck-inspector-horizontal-nav__item_active{border-bottom-color:var(--ck-inspector-color-tab-active-border)}.ck-inspector{--ck-inspector-navbox-empty-background:#fafafa}.ck-inspector .ck-inspector-navbox{flex-direction:column;align-items:stretch;height:100%;display:flex}.ck-inspector .ck-inspector-navbox .ck-inspector-navbox__navigation{border-bottom:1px solid var(--ck-inspector-color-border);-webkit-user-select:none;user-select:none;flex-flow:row;align-items:center;width:100%;min-height:30px;max-height:30px;display:flex}.ck-inspector .ck-inspector-navbox .ck-inspector-navbox__content{flex-direction:row;height:100%;display:flex;overflow:hidden}.ck-inspector{--ck-inspector-icon-size:19px;--ck-inspector-button-size:calc(4px + var(--ck-inspector-icon-size));--ck-inspector-color-button:#777;--ck-inspector-color-button-hover:#222;--ck-inspector-color-button-on:#0f79e2}.ck-inspector .ck-inspector-button{width:var(--ck-inspector-button-size);height:var(--ck-inspector-button-size);color:var(--ck-inspector-color-button);border:0;border-radius:2px;padding:2px;overflow:hidden}.ck-inspector .ck-inspector-button.ck-inspector-button_on,.ck-inspector .ck-inspector-button.ck-inspector-button_on:hover{color:var(--ck-inspector-color-button-on);opacity:1}.ck-inspector .ck-inspector-button.ck-inspector-button_disabled{opacity:.3}.ck-inspector .ck-inspector-button>span{display:none}.ck-inspector .ck-inspector-button:hover{color:var(--ck-inspector-color-button-hover)}.ck-inspector .ck-inspector-button svg{width:var(--ck-inspector-icon-size);height:var(--ck-inspector-icon-size)}.ck-inspector .ck-inspector-button svg,.ck-inspector .ck-inspector-button svg *{fill:currentColor}.ck-inspector{--ck-inspector-explorer-width:300px}.ck-inspector .ck-inspector-pane{width:100%;display:flex}.ck-inspector .ck-inspector-pane.ck-inspector-pane_empty{background:var(--ck-inspector-navbox-empty-background);justify-content:center;align-items:center;padding:1em}.ck-inspector .ck-inspector-pane.ck-inspector-pane_empty p{text-align:center;align-self:center;width:100%}.ck-inspector .ck-inspector-pane>.ck-inspector-navbox:last-child{min-width:var(--ck-inspector-explorer-width);width:var(--ck-inspector-explorer-width)}.ck-inspector .ck-inspector-pane.ck-inspector-pane_vsplit>.ck-inspector-navbox:first-child{border-right:1px solid var(--ck-inspector-color-border);flex:auto;overflow:hidden}.ck-inspector .ck-inspector-pane.ck-inspector-pane_vsplit>.ck-inspector-navbox:first-child .ck-inspector-navbox__navigation{align-items:center}.ck-inspector .ck-inspector-pane.ck-inspector-pane_vsplit>.ck-inspector-navbox:first-child .ck-inspector-tree__config label{margin:0 .5em}.ck-inspector .ck-inspector-pane.ck-inspector-pane_vsplit>.ck-inspector-navbox:first-child .ck-inspector-tree__config input+label{margin-right:1em}.ck-inspector-side-pane{position:relative}.ck-inspector{--ck-inspector-color-tree-node-hover:#eaf2fb;--ck-inspector-color-tree-node-name:#882680;--ck-inspector-color-tree-node-attribute-name:#8a8a8a;--ck-inspector-color-tree-node-tag:#aaa;--ck-inspector-color-tree-node-attribute:#9a4819;--ck-inspector-color-tree-node-attribute-value:#2a43ac;--ck-inspector-color-tree-text-border:#b7b7b7;--ck-inspector-color-tree-node-border-hover:#b0c6e0;--ck-inspector-color-tree-content-delimiter:#ddd;--ck-inspector-color-tree-node-active-bg:#f5faff;--ck-inspector-color-tree-node-name-active-bg:#2b98f0;--ck-inspector-color-tree-node-inactive:#8a8a8a;--ck-inspector-color-tree-selection:#ff1744;--ck-inspector-color-tree-position:black;--ck-inspector-color-comment:green}.ck-inspector .ck-inspector-tree{background:var(--ck-inspector-color-white);-webkit-user-select:none;user-select:none;width:100%;height:100%;padding:1em;overflow:auto}.ck-inspector-tree .ck-inspector-tree-node__attribute{font:inherit;color:var(--ck-inspector-color-tree-node-tag);margin-left:.4em}.ck-inspector-tree .ck-inspector-tree-node__attribute .ck-inspector-tree-node__attribute__name{color:var(--ck-inspector-color-tree-node-attribute)}.ck-inspector-tree .ck-inspector-tree-node__attribute .ck-inspector-tree-node__attribute__value{color:var(--ck-inspector-color-tree-node-attribute-value)}.ck-inspector-tree .ck-inspector-tree-node__attribute .ck-inspector-tree-node__attribute__value:before{content:"=\\""}.ck-inspector-tree .ck-inspector-tree-node__attribute .ck-inspector-tree-node__attribute__value:after{content:"\\""}.ck-inspector-tree .ck-inspector-tree-node .ck-inspector-tree-node__name{color:var(--ck-inspector-color-tree-node-name);border-left:1px solid #0000;width:100%;padding:0 .1em;display:inline-block}.ck-inspector-tree .ck-inspector-tree-node .ck-inspector-tree-node__name:hover{background:var(--ck-inspector-color-tree-node-hover)}.ck-inspector-tree .ck-inspector-tree-node .ck-inspector-tree-node__content{border-left:1px solid var(--ck-inspector-color-tree-content-delimiter);white-space:pre-wrap;padding:1px .5em 1px 1.5em}.ck-inspector-tree .ck-inspector-tree-node:not(.ck-inspector-tree-node_tagless) .ck-inspector-tree-node__name>.ck-inspector-tree-node__name__bracket_open:after{content:"<";color:var(--ck-inspector-color-tree-node-tag)}.ck-inspector-tree .ck-inspector-tree-node:not(.ck-inspector-tree-node_tagless) .ck-inspector-tree-node__name .ck-inspector-tree-node__name__bracket_close:after{content:">";color:var(--ck-inspector-color-tree-node-tag)}.ck-inspector-tree .ck-inspector-tree-node:not(.ck-inspector-tree-node_tagless).ck-inspector-tree-node_empty .ck-inspector-tree-node__name:after{content:" />"}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_tagless .ck-inspector-tree-node__content{display:none}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__name:not(.ck-inspector-tree-node__name_close),.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__name:not(.ck-inspector-tree-node__name_close) :not(.ck-inspector-tree__position),.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__name:not(.ck-inspector-tree-node__name_close)>.ck-inspector-tree-node__name__bracket:after{background:var(--ck-inspector-color-tree-node-name-active-bg);color:var(--ck-inspector-color-white)}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__content,.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__name_close{background:var(--ck-inspector-color-tree-node-active-bg)}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__content{border-left-color:var(--ck-inspector-color-tree-node-name-active-bg)}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_active>.ck-inspector-tree-node__name{border-left:1px solid var(--ck-inspector-color-tree-node-name-active-bg)}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_disabled{opacity:.8}.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_disabled .ck-inspector-tree-node__name,.ck-inspector-tree .ck-inspector-tree-node.ck-inspector-tree-node_disabled .ck-inspector-tree-node__name *{color:var(--ck-inspector-color-tree-node-inactive)}.ck-inspector-tree .ck-inspector-tree-text{margin-bottom:1px;display:block}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-node__content{border:1px dotted var(--ck-inspector-color-tree-text-border);word-break:break-all;border-radius:2px;margin-right:1px;padding:0 1px;display:inline-block}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-text__attributes:not(:empty){margin-right:.5em}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-text__attributes .ck-inspector-tree-node__attribute{background:var(--ck-inspector-color-tree-node-attribute-name);border-radius:2px;padding:0 .5em}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-text__attributes .ck-inspector-tree-node__attribute+.ck-inspector-tree-node__attribute{margin-left:.2em}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-text__attributes .ck-inspector-tree-node__attribute>*{color:var(--ck-inspector-color-white)}.ck-inspector-tree .ck-inspector-tree-text .ck-inspector-tree-text__attributes .ck-inspector-tree-node__attribute:first-child{margin-left:0}.ck-inspector-tree .ck-inspector-tree-text.ck-inspector-tree-node_active .ck-inspector-tree-node__content{border-style:solid;border-color:var(--ck-inspector-color-tree-node-name-active-bg)}.ck-inspector-tree .ck-inspector-tree-text.ck-inspector-tree-node_active .ck-inspector-tree-node__attribute{background:var(--ck-inspector-color-white)}.ck-inspector-tree .ck-inspector-tree-text.ck-inspector-tree-node_active .ck-inspector-tree-node__attribute>*{color:var(--ck-inspector-color-tree-node-name-active-bg)}.ck-inspector-tree .ck-inspector-tree-text.ck-inspector-tree-node_active>.ck-inspector-tree-node__content{background:var(--ck-inspector-color-tree-node-name-active-bg);color:var(--ck-inspector-color-white)}.ck-inspector-tree .ck-inspector-tree-text:not(.ck-inspector-tree-node_active) .ck-inspector-tree-node__content:hover{background:var(--ck-inspector-color-tree-node-hover);border-style:solid;border-color:var(--ck-inspector-color-tree-node-border-hover)}.ck-inspector-tree.ck-inspector-tree_text-direction_ltr .ck-inspector-tree-node__content{direction:ltr}.ck-inspector-tree.ck-inspector-tree_text-direction_rtl .ck-inspector-tree-node__content{direction:rtl}.ck-inspector-tree.ck-inspector-tree_text-direction_rtl .ck-inspector-tree-node__content .ck-inspector-tree-node__name{direction:ltr}.ck-inspector-tree.ck-inspector-tree_text-direction_rtl .ck-inspector-tree__position{transform:rotate(180deg)}.ck-inspector-tree .ck-inspector-tree-comment{color:var(--ck-inspector-color-comment);font-style:italic}.ck-inspector-tree .ck-inspector-tree-comment a{color:inherit;text-decoration:underline}.ck-inspector-tree_compact-text .ck-inspector-tree-text,.ck-inspector-tree_compact-text .ck-inspector-tree-text .ck-inspector-tree-node__content{display:inline}.ck-inspector .ck-inspector__tree__navigation{border-bottom:1px solid var(--ck-inspector-color-border);padding:.5em 1em}.ck-inspector .ck-inspector__tree__navigation label{margin-right:.5em}.ck-inspector-tree .ck-inspector-tree__position{cursor:default;pointer-events:none;vertical-align:top;height:100%;display:inline-block;position:relative}.ck-inspector-tree .ck-inspector-tree__position:after{content:"";border:1px solid var(--ck-inspector-color-tree-position);width:0;margin-left:-1px;position:absolute;top:0;bottom:0}.ck-inspector-tree .ck-inspector-tree__position:before{margin-left:-1px}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_selection{z-index:2;--ck-inspector-color-tree-position:var(--ck-inspector-color-tree-selection)}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_selection:before{content:"";border-top:2px solid var(--ck-inspector-color-tree-position);border-bottom:2px solid var(--ck-inspector-color-tree-position);width:8px;position:absolute;top:-1px;bottom:-1px;left:0}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_selection.ck-inspector-tree__position_end:before{left:auto;right:-1px}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_marker{z-index:1}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_marker:before{content:"";cursor:default;border-style:solid;border-width:7px 7px 0 0;border-color:var(--ck-inspector-color-tree-position) transparent transparent transparent;width:0;height:0;display:block;position:absolute;top:-1px;left:0}.ck-inspector-tree .ck-inspector-tree__position.ck-inspector-tree__position_marker.ck-inspector-tree__position_end:before{border-width:0 7px 7px 0;border-color:transparent var(--ck-inspector-color-tree-position) transparent transparent;left:-5px}.ck-inspector .ck-inspector-checkbox{vertical-align:middle}.ck-inspector{--ck-inspector-color-property-list-property-name:#d0363f;--ck-inspector-color-property-list-property-value-true:green;--ck-inspector-color-property-list-property-value-false:red;--ck-inspector-color-property-list-property-value-unknown:#888;--ck-inspector-color-property-list-background:#f5f5f5;--ck-inspector-color-property-list-title-collapser:#727272}.ck-inspector .ck-inspector-property-list{background:var(--ck-inspector-color-white);grid-template-columns:auto 1fr;display:grid}.ck-inspector .ck-inspector-property-list>:nth-of-type(odd){background:var(--ck-inspector-color-property-list-background)}.ck-inspector .ck-inspector-property-list>:nth-of-type(2n){background:var(--ck-inspector-color-white)}.ck-inspector .ck-inspector-property-list dt{min-width:15em;padding:0 .7em 0 1.2em}.ck-inspector .ck-inspector-property-list dt.ck-inspector-property-list__title_collapsible button{vertical-align:middle;border-style:solid;border-width:3.5px 0 3.5px 6px;border-color:transparent transparent transparent var(--ck-inspector-color-property-list-title-collapser);width:0;height:0;margin-left:-9px;margin-right:.3em;transition:transform .2s ease-in-out;display:inline-block;overflow:hidden;transform:rotate(0)}.ck-inspector .ck-inspector-property-list dt.ck-inspector-property-list__title_expanded button{transform:rotate(90deg)}.ck-inspector .ck-inspector-property-list dt.ck-inspector-property-list__title_collapsed+dd+.ck-inspector-property-list{display:none}.ck-inspector .ck-inspector-property-list dt .ck-inspector-property-list__title__color-box{vertical-align:text-top;border:1px solid #000;border-radius:2px;width:12px;height:12px;margin-right:3px;display:inline-block}.ck-inspector .ck-inspector-property-list dt.ck-inspector-property-list__title_clickable label:hover{cursor:pointer;text-decoration:underline}.ck-inspector .ck-inspector-property-list dt label{color:var(--ck-inspector-color-property-list-property-name)}.ck-inspector .ck-inspector-property-list dd{padding-right:.7em}.ck-inspector .ck-inspector-property-list dd input{width:100%}.ck-inspector .ck-inspector-property-list dd input[value=false]{color:var(--ck-inspector-color-property-list-property-value-false)}.ck-inspector .ck-inspector-property-list dd input[value=true]{color:var(--ck-inspector-color-property-list-property-value-true)}.ck-inspector .ck-inspector-property-list dd input[value=undefined],.ck-inspector .ck-inspector-property-list dd input[value="function() {…}"]{color:var(--ck-inspector-color-property-list-property-value-unknown)}.ck-inspector .ck-inspector-property-list dd input[value="function() {…}"]{font-style:italic}.ck-inspector .ck-inspector-property-list .ck-inspector-property-list{background:0 0;grid-column:1/-1;margin-left:1em}.ck-inspector .ck-inspector-property-list .ck-inspector-property-list>:nth-of-type(odd),.ck-inspector .ck-inspector-property-list .ck-inspector-property-list>:nth-of-type(2n){background:0 0}.ck-inspector .ck-inspector__object-inspector{background:var(--ck-inspector-color-white);width:100%;overflow:auto}.ck-inspector .ck-inspector__object-inspector h2,.ck-inspector .ck-inspector__object-inspector h3{flex-flow:row;display:flex}.ck-inspector .ck-inspector__object-inspector h2{text-overflow:ellipsis;align-items:center;padding:1em;display:flex;overflow:hidden}.ck-inspector .ck-inspector__object-inspector h2>span{white-space:nowrap;text-overflow:ellipsis;margin-right:auto;display:block;overflow:hidden}.ck-inspector .ck-inspector__object-inspector h2>.ck-inspector-button{flex-shrink:0;margin-left:.5em}.ck-inspector .ck-inspector__object-inspector h2 a{color:var(--ck-inspector-color-tree-node-name);font-weight:700}.ck-inspector .ck-inspector__object-inspector h2 a,.ck-inspector .ck-inspector__object-inspector h2 a>*{cursor:pointer}.ck-inspector .ck-inspector__object-inspector h2 em:before,.ck-inspector .ck-inspector__object-inspector h2 em:after{content:"\\""}.ck-inspector .ck-inspector__object-inspector h3{align-items:center;padding:.4em .7em;font-size:12px;display:flex}.ck-inspector .ck-inspector__object-inspector h3 a{color:inherit;margin-right:auto;font-weight:700}.ck-inspector .ck-inspector__object-inspector h3 .ck-inspector-button{visibility:hidden}.ck-inspector .ck-inspector__object-inspector h3:hover .ck-inspector-button{visibility:visible}.ck-inspector .ck-inspector__object-inspector hr{border-top:1px solid var(--ck-inspector-color-border)}.ck-inspector-model-tree__hide-markers .ck-inspector-tree__position.ck-inspector-tree__position_marker{display:none}.ck-inspector-modal{--ck-inspector-set-data-modal-overlay:#00000080;--ck-inspector-set-data-modal-shadow:#0000000f;--ck-inspector-set-data-modal-button-background:#eee;--ck-inspector-set-data-modal-button-background-hover:#ddd;--ck-inspector-set-data-modal-save-button-background:#1976d2;--ck-inspector-set-data-modal-save-button-background-hover:#0b60b5}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal{z-index:999999;background-color:var(--ck-inspector-set-data-modal-overlay);position:fixed;inset:0}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content{border:1px solid var(--ck-inspector-color-border);background:var(--ck-inspector-color-white);box-shadow:0 1px 1px var(--ck-inspector-set-data-modal-shadow), 0 2px 2px var(--ck-inspector-set-data-modal-shadow), 0 4px 4px var(--ck-inspector-set-data-modal-shadow), 0 8px 8px var(--ck-inspector-set-data-modal-shadow), 0 16px 16px var(--ck-inspector-set-data-modal-shadow);border-radius:2px;outline:none;flex-direction:column;justify-content:space-between;width:100%;max-width:calc(100vw - 160px);height:100%;max-height:calc(100vh - 160px);display:flex;position:absolute;top:50%;left:50%;overflow:auto;transform:translate(-50%,-50%)}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content h2{background:var(--ck-inspector-color-background);border-bottom:1px solid var(--ck-inspector-color-border);margin:0;padding:12px 20px;font-size:14px;font-weight:700}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content textarea{border:1px solid var(--ck-inspector-color-border);resize:none;border-radius:2px;flex-grow:1;margin:20px;padding:10px;font-family:monospace;font-size:14px}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content button{white-space:nowrap;border:1px solid var(--ck-inspector-color-border);border-radius:2px;padding:10px 20px;font-size:14px}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content button:hover{background:var(--ck-inspector-set-data-modal-button-background-hover)}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons{justify-content:center;margin:0 20px 20px;display:flex}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons button+button{margin-left:20px}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons button:first-child{margin-right:auto}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons button:not(:first-child){flex-basis:20%}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons button:last-child{background:var(--ck-inspector-set-data-modal-save-button-background);border-color:var(--ck-inspector-set-data-modal-save-button-background);color:#fff;font-weight:700}.ck-inspector-modal.ck-inspector-quick-actions__set-data-modal .ck-inspector-quick-actions__set-data-modal__content .ck-inspector-quick-actions__set-data-modal__buttons button:last-child:hover{background:var(--ck-inspector-set-data-modal-save-button-background-hover)}.ck-inspector .ck-inspector-editor-quick-actions{flex-flow:row;place-content:center;align-items:center;display:flex}.ck-inspector .ck-inspector-editor-quick-actions>.ck-inspector-button{margin-left:.3em}.ck-inspector .ck-inspector-editor-quick-actions>.ck-inspector-button.ck-inspector-button_data-copied{color:green;animation-name:ck-inspector-bounce-in;animation-duration:.5s}@keyframes ck-inspector-bounce-in{0%{opacity:0;transform:scale3d(.5,.5,.5)}20%{transform:scale3d(1.1,1.1,1.1)}40%{transform:scale3d(.8,.8,.8)}60%{opacity:1;transform:scale3d(1.05,1.05,1.05)}to{opacity:1;transform:scale(1)}}.ck-inspector,.ck-inspector-portal{--ck-inspector-color-white:#fff;--ck-inspector-color-black:#000;--ck-inspector-color-background:#f3f3f3;--ck-inspector-color-link:#005cc6;--ck-inspector-code-font-size:11px;--ck-inspector-code-font-family:monaco,Consolas,Lucida Console,monospace;--ck-inspector-color-border:#d0d0d0}.ck-inspector,.ck-inspector :not(select),.ck-inspector-portal,.ck-inspector-portal :not(select){box-sizing:border-box;word-wrap:break-word;-webkit-font-smoothing:auto;background:0 0;border:0;width:auto;height:auto;margin:0;padding:0;font-family:Arial,Helvetica Neue,Helvetica,sans-serif;font-size:12px;font-weight:400;line-height:17px;text-decoration:none;transition:none;position:static}.ck-inspector{border-collapse:collapse;color:var(--ck-inspector-color-black);text-align:left;white-space:normal;cursor:auto;float:none;background:var(--ck-inspector-color-background);border-top:1px solid var(--ck-inspector-color-border);z-index:9999;overflow:hidden}.ck-inspector.ck-inspector_collapsed>.ck-inspector-navbox>.ck-inspector-navbox__navigation .ck-inspector-horizontal-nav{display:none}.ck-inspector .ck-inspector-navbox__navigation__logo{text-indent:100px;white-space:nowrap;background-image:url("data:image/svg+xml;charset=UTF-8,%3csvg width='68' height='64' xmlns='http://www.w3.org/2000/svg'%3e%3cg fill='none' fill-rule='evenodd'%3e%3cpath d='M43.71 11.025a11.508 11.508 0 0 0-1.213 5.159c0 6.42 5.244 11.625 11.713 11.625.083 0 .167 0 .25-.002v16.282c0 1.955-1.05 3.761-2.756 4.739L30.986 60.7a5.548 5.548 0 0 1-5.512 0L4.756 48.828A5.464 5.464 0 0 1 2 44.089V20.344c0-1.955 1.05-3.76 2.756-4.738L25.474 3.733a5.548 5.548 0 0 1 5.512 0l12.724 7.292z' fill='%23FFF'/%3e%3cpath d='M45.684 8.79a12.604 12.604 0 0 0-1.329 5.65c0 7.032 5.744 12.733 12.829 12.733.091 0 .183-.001.274-.003v17.834c0 2.14-1.151 4.119-3.019 5.19L31.747 63.196a6.076 6.076 0 0 1-6.037 0L3.02 50.193A5.984 5.984 0 0 1 0 45.003V18.997c0-2.14 1.15-4.119 3.019-5.19L25.71.804a6.076 6.076 0 0 1 6.037 0l13.937 7.986zM16.244 20.68c-.834 0-1.51.671-1.51 1.498v.715c0 .828.676 1.498 1.51 1.498h25.489c.833 0 1.51-.67 1.51-1.498v-.715c0-.827-.677-1.498-1.51-1.498h-25.49zm0 9.227c-.834 0-1.51.671-1.51 1.498v.715c0 .828.676 1.498 1.51 1.498h18.479c.833 0 1.509-.67 1.509-1.498v-.715c0-.827-.676-1.498-1.51-1.498H16.244zm0 9.227c-.834 0-1.51.671-1.51 1.498v.715c0 .828.676 1.498 1.51 1.498h25.489c.833 0 1.51-.67 1.51-1.498v-.715c0-.827-.677-1.498-1.51-1.498h-25.49zm41.191-14.459c-5.835 0-10.565-4.695-10.565-10.486 0-5.792 4.73-10.487 10.565-10.487C63.27 3.703 68 8.398 68 14.19c0 5.791-4.73 10.486-10.565 10.486zm3.422-8.68c0-.467-.084-.875-.251-1.225a2.547 2.547 0 0 0-.686-.88 2.888 2.888 0 0 0-1.026-.531 4.418 4.418 0 0 0-1.259-.175c-.134 0-.283.006-.447.018a2.72 2.72 0 0 0-.446.07l.075-1.4h3.587v-1.8h-5.462l-.214 5.06c.319-.116.682-.21 1.089-.28.406-.071.77-.107 1.088-.107.218 0 .437.021.655.063.218.041.413.114.585.218s.313.244.422.419c.109.175.163.391.163.65 0 .424-.132.745-.396.961a1.434 1.434 0 0 1-.938.325c-.352 0-.656-.1-.912-.3-.256-.2-.43-.453-.523-.762l-1.925.588c.1.35.258.664.472.943.214.279.47.514.767.706.298.191.63.339.995.443.365.104.749.156 1.151.156.437 0 .86-.064 1.272-.193.41-.13.778-.323 1.1-.581.324-.258.582-.585.775-.981.193-.396.29-.864.29-1.405z' fill='%231EBC61' fill-rule='nonzero'/%3e%3c/g%3e%3c/svg%3e");background-position:50%;background-repeat:no-repeat;background-size:contain;align-self:center;width:1.8em;height:1.8em;margin-left:1em;margin-right:1em;display:block;overflow:hidden}.ck-inspector .ck-inspector-navbox__navigation__toggle{margin-right:1em}.ck-inspector .ck-inspector-navbox__navigation__toggle.ck-inspector-navbox__navigation__toggle_up{transform:rotate(180deg)}.ck-inspector .ck-inspector-editor-selector{margin-left:auto;margin-right:.3em}@media screen and (width<=680px){.ck-inspector .ck-inspector-editor-selector label{display:none}}.ck-inspector .ck-inspector-editor-selector select{margin-left:.5em}.ck-inspector .ck-inspector-code,.ck-inspector .ck-inspector-code *{font-size:var(--ck-inspector-code-font-size);font-family:var(--ck-inspector-code-font-family);cursor:default}.ck-inspector a{color:var(--ck-inspector-color-link);text-decoration:none}.ck-inspector a:hover{cursor:pointer;text-decoration:underline}.ck-inspector button{outline:0}.ck-inspector .ck-inspector-separator{border-right:1px solid var(--ck-inspector-color-border);vertical-align:middle;width:0;height:20px;margin:0 .5em;display:inline-block}html body.ck-inspector-body-expanded{margin-bottom:var(--ck-inspector-height)}html body.ck-inspector-body-collapsed{margin-bottom:var(--ck-inspector-collapsed-height)}.ck-inspector-wrapper *{box-sizing:border-box}
/*$vite$:1*/`, {});
    })(), (function(h, k) {
      de.exports = k();
    })(gv, function() {
      var Yi, Gi, Xi, Zi, Ji, ea, ta;
      var h = Object.create, k = Object.defineProperty, S = Object.getOwnPropertyDescriptor, R = Object.getOwnPropertyNames, z = Object.getPrototypeOf, F = Object.prototype.hasOwnProperty, ne = (n, o) => () => (n && (o = n(n = 0)), o), G = (n, o) => () => (o || (n((o = { exports: {} }).exports, o), n = null), o.exports), we = (n, o) => {
        let a = {};
        for (var l in n) k(a, l, { get: n[l], enumerable: !0 });
        return k(a, Symbol.toStringTag, { value: "Module" }), a;
      }, ge = (n, o, a, l) => {
        if (o && typeof o == "object" || typeof o == "function") for (var c = R(o), d = 0, u = c.length, y; d < u; d++) y = c[d], !F.call(n, y) && y !== a && k(n, y, { get: ((b) => o[b]).bind(null, y), enumerable: !(l = S(o, y)) || l.enumerable });
        return n;
      }, Ce = (n, o, a) => (a = n == null ? {} : h(z(n)), ge(!n || !n.__esModule ? k(a, "default", { value: n, enumerable: !0 }) : a, n)), Ae = (n) => F.call(n, "module.exports") ? n["module.exports"] : ge(k({}, "__esModule", { value: !0 }), n), Ye = G(((n, o) => {
        var a = Object.getOwnPropertySymbols, l = Object.prototype.hasOwnProperty, c = Object.prototype.propertyIsEnumerable;
        function d(y) {
          if (y == null) throw TypeError("Object.assign cannot be called with null or undefined");
          return Object(y);
        }
        function u() {
          try {
            if (!Object.assign) return !1;
            var y = new String("abc");
            if (y[5] = "de", Object.getOwnPropertyNames(y)[0] === "5") return !1;
            for (var b = {}, g = 0; g < 10; g++) b["_" + String.fromCharCode(g)] = g;
            if (Object.getOwnPropertyNames(b).map(function(_) {
              return b[_];
            }).join("") !== "0123456789") return !1;
            var E = {};
            return "abcdefghijklmnopqrst".split("").forEach(function(_) {
              E[_] = _;
            }), Object.keys(Object.assign({}, E)).join("") === "abcdefghijklmnopqrst";
          } catch {
            return !1;
          }
        }
        o.exports = u() ? Object.assign : function(y, b) {
          for (var g, E = d(y), _, N = 1; N < arguments.length; N++) {
            for (var T in g = Object(arguments[N]), g) l.call(g, T) && (E[T] = g[T]);
            if (a) {
              _ = a(g);
              for (var O = 0; O < _.length; O++) c.call(g, _[O]) && (E[_[O]] = g[_[O]]);
            }
          }
          return E;
        };
      })), mt = G(((n) => {
        var o = Ye(), a = typeof Symbol == "function" && Symbol.for, l = a ? Symbol.for("react.element") : 60103, c = a ? Symbol.for("react.portal") : 60106, d = a ? Symbol.for("react.fragment") : 60107, u = a ? Symbol.for("react.strict_mode") : 60108, y = a ? Symbol.for("react.profiler") : 60114, b = a ? Symbol.for("react.provider") : 60109, g = a ? Symbol.for("react.context") : 60110, E = a ? Symbol.for("react.forward_ref") : 60112, _ = a ? Symbol.for("react.suspense") : 60113, N = a ? Symbol.for("react.memo") : 60115, T = a ? Symbol.for("react.lazy") : 60116, O = typeof Symbol == "function" && Symbol.iterator;
        function M(C) {
          for (var V = "https://reactjs.org/docs/error-decoder.html?invariant=" + C, ie = 1; ie < arguments.length; ie++) V += "&args[]=" + encodeURIComponent(arguments[ie]);
          return "Minified React error #" + C + "; visit " + V + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
        }
        var Y = { isMounted: function() {
          return !1;
        }, enqueueForceUpdate: function() {
        }, enqueueReplaceState: function() {
        }, enqueueSetState: function() {
        } }, le = {};
        function ae(C, V, ie) {
          this.props = C, this.context = V, this.refs = le, this.updater = ie || Y;
        }
        ae.prototype.isReactComponent = {}, ae.prototype.setState = function(C, V) {
          if (typeof C != "object" && typeof C != "function" && C != null) throw Error(M(85));
          this.updater.enqueueSetState(this, C, V, "setState");
        }, ae.prototype.forceUpdate = function(C) {
          this.updater.enqueueForceUpdate(this, C, "forceUpdate");
        };
        function se() {
        }
        se.prototype = ae.prototype;
        function pe(C, V, ie) {
          this.props = C, this.context = V, this.refs = le, this.updater = ie || Y;
        }
        var be = pe.prototype = new se();
        be.constructor = pe, o(be, ae.prototype), be.isPureReactComponent = !0;
        var J = { current: null }, Ee = Object.prototype.hasOwnProperty, L = { key: !0, ref: !0, __self: !0, __source: !0 };
        function U(C, V, ie) {
          var he, xe = {}, Ie = null, Oe = null;
          if (V != null) for (he in V.ref !== void 0 && (Oe = V.ref), V.key !== void 0 && (Ie = "" + V.key), V) Ee.call(V, he) && !L.hasOwnProperty(he) && (xe[he] = V[he]);
          var Te = arguments.length - 2;
          if (Te === 1) xe.children = ie;
          else if (1 < Te) {
            for (var Ue = Array(Te), Ke = 0; Ke < Te; Ke++) Ue[Ke] = arguments[Ke + 2];
            xe.children = Ue;
          }
          if (C && C.defaultProps) for (he in Te = C.defaultProps, Te) xe[he] === void 0 && (xe[he] = Te[he]);
          return { $$typeof: l, type: C, key: Ie, ref: Oe, props: xe, _owner: J.current };
        }
        function te(C, V) {
          return { $$typeof: l, type: C.type, key: V, ref: C.ref, props: C.props, _owner: C._owner };
        }
        function D(C) {
          return typeof C == "object" && !!C && C.$$typeof === l;
        }
        function w(C) {
          var V = { "=": "=0", ":": "=2" };
          return "$" + ("" + C).replace(/[=:]/g, function(ie) {
            return V[ie];
          });
        }
        var A = /\/+/g, X = [];
        function ce(C, V, ie, he) {
          if (X.length) {
            var xe = X.pop();
            return xe.result = C, xe.keyPrefix = V, xe.func = ie, xe.context = he, xe.count = 0, xe;
          }
          return { result: C, keyPrefix: V, func: ie, context: he, count: 0 };
        }
        function K(C) {
          C.result = null, C.keyPrefix = null, C.func = null, C.context = null, C.count = 0, 10 > X.length && X.push(C);
        }
        function ee(C, V, ie, he) {
          var xe = typeof C;
          (xe === "undefined" || xe === "boolean") && (C = null);
          var Ie = !1;
          if (C === null) Ie = !0;
          else switch (xe) {
            case "string":
            case "number":
              Ie = !0;
              break;
            case "object":
              switch (C.$$typeof) {
                case l:
                case c:
                  Ie = !0;
              }
          }
          if (Ie) return ie(he, C, V === "" ? "." + Z(C, 0) : V), 1;
          if (Ie = 0, V = V === "" ? "." : V + ":", Array.isArray(C)) for (var Oe = 0; Oe < C.length; Oe++) {
            xe = C[Oe];
            var Te = V + Z(xe, Oe);
            Ie += ee(xe, Te, ie, he);
          }
          else if (typeof C != "object" || !C ? Te = null : (Te = O && C[O] || C["@@iterator"], Te = typeof Te == "function" ? Te : null), typeof Te == "function") for (C = Te.call(C), Oe = 0; !(xe = C.next()).done; ) xe = xe.value, Te = V + Z(xe, Oe++), Ie += ee(xe, Te, ie, he);
          else if (xe === "object") throw ie = "" + C, Error(M(31, ie === "[object Object]" ? "object with keys {" + Object.keys(C).join(", ") + "}" : ie, ""));
          return Ie;
        }
        function ye(C, V, ie) {
          return C == null ? 0 : ee(C, "", V, ie);
        }
        function Z(C, V) {
          return typeof C == "object" && C && C.key != null ? w(C.key) : V.toString(36);
        }
        function De(C, V) {
          C.func.call(C.context, V, C.count++);
        }
        function q(C, V, ie) {
          var he = C.result, xe = C.keyPrefix;
          C = C.func.call(C.context, V, C.count++), Array.isArray(C) ? oe(C, he, ie, function(Ie) {
            return Ie;
          }) : C != null && (D(C) && (C = te(C, xe + (!C.key || V && V.key === C.key ? "" : ("" + C.key).replace(A, "$&/") + "/") + ie)), he.push(C));
        }
        function oe(C, V, ie, he, xe) {
          var Ie = "";
          ie != null && (Ie = ("" + ie).replace(A, "$&/") + "/"), V = ce(V, Ie, he, xe), ye(C, q, V), K(V);
        }
        var re = { current: null };
        function P() {
          var C = re.current;
          if (C === null) throw Error(M(321));
          return C;
        }
        var W = { ReactCurrentDispatcher: re, ReactCurrentBatchConfig: { suspense: null }, ReactCurrentOwner: J, IsSomeRendererActing: { current: !1 }, assign: o };
        n.Children = { map: function(C, V, ie) {
          if (C == null) return C;
          var he = [];
          return oe(C, he, null, V, ie), he;
        }, forEach: function(C, V, ie) {
          if (C == null) return C;
          V = ce(null, null, V, ie), ye(C, De, V), K(V);
        }, count: function(C) {
          return ye(C, function() {
            return null;
          }, null);
        }, toArray: function(C) {
          var V = [];
          return oe(C, V, null, function(ie) {
            return ie;
          }), V;
        }, only: function(C) {
          if (!D(C)) throw Error(M(143));
          return C;
        } }, n.Component = ae, n.Fragment = d, n.Profiler = y, n.PureComponent = pe, n.StrictMode = u, n.Suspense = _, n.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W, n.cloneElement = function(C, V, ie) {
          if (C == null) throw Error(M(267, C));
          var he = o({}, C.props), xe = C.key, Ie = C.ref, Oe = C._owner;
          if (V != null) {
            if (V.ref !== void 0 && (Ie = V.ref, Oe = J.current), V.key !== void 0 && (xe = "" + V.key), C.type && C.type.defaultProps) var Te = C.type.defaultProps;
            for (Ue in V) Ee.call(V, Ue) && !L.hasOwnProperty(Ue) && (he[Ue] = V[Ue] === void 0 && Te !== void 0 ? Te[Ue] : V[Ue]);
          }
          var Ue = arguments.length - 2;
          if (Ue === 1) he.children = ie;
          else if (1 < Ue) {
            Te = Array(Ue);
            for (var Ke = 0; Ke < Ue; Ke++) Te[Ke] = arguments[Ke + 2];
            he.children = Te;
          }
          return { $$typeof: l, type: C.type, key: xe, ref: Ie, props: he, _owner: Oe };
        }, n.createContext = function(C, V) {
          return V === void 0 && (V = null), C = { $$typeof: g, _calculateChangedBits: V, _currentValue: C, _currentValue2: C, _threadCount: 0, Provider: null, Consumer: null }, C.Provider = { $$typeof: b, _context: C }, C.Consumer = C;
        }, n.createElement = U, n.createFactory = function(C) {
          var V = U.bind(null, C);
          return V.type = C, V;
        }, n.createRef = function() {
          return { current: null };
        }, n.forwardRef = function(C) {
          return { $$typeof: E, render: C };
        }, n.isValidElement = D, n.lazy = function(C) {
          return { $$typeof: T, _ctor: C, _status: -1, _result: null };
        }, n.memo = function(C, V) {
          return { $$typeof: N, type: C, compare: V === void 0 ? null : V };
        }, n.useCallback = function(C, V) {
          return P().useCallback(C, V);
        }, n.useContext = function(C, V) {
          return P().useContext(C, V);
        }, n.useDebugValue = function() {
        }, n.useEffect = function(C, V) {
          return P().useEffect(C, V);
        }, n.useImperativeHandle = function(C, V, ie) {
          return P().useImperativeHandle(C, V, ie);
        }, n.useLayoutEffect = function(C, V) {
          return P().useLayoutEffect(C, V);
        }, n.useMemo = function(C, V) {
          return P().useMemo(C, V);
        }, n.useReducer = function(C, V, ie) {
          return P().useReducer(C, V, ie);
        }, n.useRef = function(C) {
          return P().useRef(C);
        }, n.useState = function(C) {
          return P().useState(C);
        }, n.version = "16.14.0";
      })), xt = G(((n, o) => {
        o.exports = mt();
      })), Ht = G(((n) => {
        var o, a, l, c, d;
        if (typeof window > "u" || typeof MessageChannel != "function") {
          var u = null, y = null, b = function() {
            if (u !== null) try {
              var P = n.unstable_now();
              u(!0, P), u = null;
            } catch (W) {
              throw setTimeout(b, 0), W;
            }
          }, g = Date.now();
          n.unstable_now = function() {
            return Date.now() - g;
          }, o = function(P) {
            u === null ? (u = P, setTimeout(b, 0)) : setTimeout(o, 0, P);
          }, a = function(P, W) {
            y = setTimeout(P, W);
          }, l = function() {
            clearTimeout(y);
          }, c = function() {
            return !1;
          }, d = n.unstable_forceFrameRate = function() {
          };
        } else {
          var E = window.performance, _ = window.Date, N = window.setTimeout, T = window.clearTimeout;
          if (typeof console < "u") {
            var O = window.cancelAnimationFrame;
            typeof window.requestAnimationFrame != "function" && console.error("This browser doesn't support requestAnimationFrame. Make sure that you load a polyfill in older browsers. https://fb.me/react-polyfills"), typeof O != "function" && console.error("This browser doesn't support cancelAnimationFrame. Make sure that you load a polyfill in older browsers. https://fb.me/react-polyfills");
          }
          if (typeof E == "object" && typeof E.now == "function") n.unstable_now = function() {
            return E.now();
          };
          else {
            var M = _.now();
            n.unstable_now = function() {
              return _.now() - M;
            };
          }
          var Y = !1, le = null, ae = -1, se = 5, pe = 0;
          c = function() {
            return n.unstable_now() >= pe;
          }, d = function() {
          }, n.unstable_forceFrameRate = function(P) {
            0 > P || 125 < P ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing framerates higher than 125 fps is not unsupported") : se = 0 < P ? Math.floor(1e3 / P) : 5;
          };
          var be = new MessageChannel(), J = be.port2;
          be.port1.onmessage = function() {
            if (le !== null) {
              var P = n.unstable_now();
              pe = P + se;
              try {
                le(!0, P) ? J.postMessage(null) : (Y = !1, le = null);
              } catch (W) {
                throw J.postMessage(null), W;
              }
            } else Y = !1;
          }, o = function(P) {
            le = P, Y || (Y = !0, J.postMessage(null));
          }, a = function(P, W) {
            ae = N(function() {
              P(n.unstable_now());
            }, W);
          }, l = function() {
            T(ae), ae = -1;
          };
        }
        function Ee(P, W) {
          var C = P.length;
          P.push(W);
          e: for (; ; ) {
            var V = C - 1 >>> 1, ie = P[V];
            if (ie !== void 0 && 0 < te(ie, W)) P[V] = W, P[C] = ie, C = V;
            else break e;
          }
        }
        function L(P) {
          return P = P[0], P === void 0 ? null : P;
        }
        function U(P) {
          var W = P[0];
          if (W !== void 0) {
            var C = P.pop();
            if (C !== W) {
              P[0] = C;
              e: for (var V = 0, ie = P.length; V < ie; ) {
                var he = 2 * (V + 1) - 1, xe = P[he], Ie = he + 1, Oe = P[Ie];
                if (xe !== void 0 && 0 > te(xe, C)) Oe !== void 0 && 0 > te(Oe, xe) ? (P[V] = Oe, P[Ie] = C, V = Ie) : (P[V] = xe, P[he] = C, V = he);
                else if (Oe !== void 0 && 0 > te(Oe, C)) P[V] = Oe, P[Ie] = C, V = Ie;
                else break e;
              }
            }
            return W;
          }
          return null;
        }
        function te(P, W) {
          var C = P.sortIndex - W.sortIndex;
          return C === 0 ? P.id - W.id : C;
        }
        var D = [], w = [], A = 1, X = null, ce = 3, K = !1, ee = !1, ye = !1;
        function Z(P) {
          for (var W = L(w); W !== null; ) {
            if (W.callback === null) U(w);
            else if (W.startTime <= P) U(w), W.sortIndex = W.expirationTime, Ee(D, W);
            else break;
            W = L(w);
          }
        }
        function De(P) {
          if (ye = !1, Z(P), !ee) if (L(D) !== null) ee = !0, o(q);
          else {
            var W = L(w);
            W !== null && a(De, W.startTime - P);
          }
        }
        function q(P, W) {
          ee = !1, ye && (ye = !1, l()), K = !0;
          var C = ce;
          try {
            for (Z(W), X = L(D); X !== null && (!(X.expirationTime > W) || P && !c()); ) {
              var V = X.callback;
              if (V !== null) {
                X.callback = null, ce = X.priorityLevel;
                var ie = V(X.expirationTime <= W);
                W = n.unstable_now(), typeof ie == "function" ? X.callback = ie : X === L(D) && U(D), Z(W);
              } else U(D);
              X = L(D);
            }
            if (X !== null) var he = !0;
            else {
              var xe = L(w);
              xe !== null && a(De, xe.startTime - W), he = !1;
            }
            return he;
          } finally {
            X = null, ce = C, K = !1;
          }
        }
        function oe(P) {
          switch (P) {
            case 1:
              return -1;
            case 2:
              return 250;
            case 5:
              return 1073741823;
            case 4:
              return 1e4;
            default:
              return 5e3;
          }
        }
        var re = d;
        n.unstable_IdlePriority = 5, n.unstable_ImmediatePriority = 1, n.unstable_LowPriority = 4, n.unstable_NormalPriority = 3, n.unstable_Profiling = null, n.unstable_UserBlockingPriority = 2, n.unstable_cancelCallback = function(P) {
          P.callback = null;
        }, n.unstable_continueExecution = function() {
          ee || K || (ee = !0, o(q));
        }, n.unstable_getCurrentPriorityLevel = function() {
          return ce;
        }, n.unstable_getFirstCallbackNode = function() {
          return L(D);
        }, n.unstable_next = function(P) {
          switch (ce) {
            case 1:
            case 2:
            case 3:
              var W = 3;
              break;
            default:
              W = ce;
          }
          var C = ce;
          ce = W;
          try {
            return P();
          } finally {
            ce = C;
          }
        }, n.unstable_pauseExecution = function() {
        }, n.unstable_requestPaint = re, n.unstable_runWithPriority = function(P, W) {
          switch (P) {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
              break;
            default:
              P = 3;
          }
          var C = ce;
          ce = P;
          try {
            return W();
          } finally {
            ce = C;
          }
        }, n.unstable_scheduleCallback = function(P, W, C) {
          var V = n.unstable_now();
          if (typeof C == "object" && C) {
            var ie = C.delay;
            ie = typeof ie == "number" && 0 < ie ? V + ie : V, C = typeof C.timeout == "number" ? C.timeout : oe(P);
          } else C = oe(P), ie = V;
          return C = ie + C, P = { id: A++, callback: W, priorityLevel: P, startTime: ie, expirationTime: C, sortIndex: -1 }, ie > V ? (P.sortIndex = ie, Ee(w, P), L(D) === null && P === L(w) && (ye ? l() : ye = !0, a(De, ie - V))) : (P.sortIndex = C, Ee(D, P), ee || K || (ee = !0, o(q))), P;
        }, n.unstable_shouldYield = function() {
          var P = n.unstable_now();
          Z(P);
          var W = L(D);
          return W !== X && X !== null && W !== null && W.callback !== null && W.startTime <= P && W.expirationTime < X.expirationTime || c();
        }, n.unstable_wrapCallback = function(P) {
          var W = ce;
          return function() {
            var C = ce;
            ce = W;
            try {
              return P.apply(this, arguments);
            } finally {
              ce = C;
            }
          };
        };
      })), wn = G(((n, o) => {
        o.exports = Ht();
      })), Ge = G(((n) => {
        var o = xt(), a = Ye(), l = wn();
        function c(e) {
          for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, r = 1; r < arguments.length; r++) t += "&args[]=" + encodeURIComponent(arguments[r]);
          return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
        }
        if (!o) throw Error(c(227));
        function d(e, t, r, i, s, f, m, x, H) {
          var B = Array.prototype.slice.call(arguments, 3);
          try {
            t.apply(r, B);
          } catch (me) {
            this.onError(me);
          }
        }
        var u = !1, y = null, b = !1, g = null, E = { onError: function(e) {
          u = !0, y = e;
        } };
        function _(e, t, r, i, s, f, m, x, H) {
          u = !1, y = null, d.apply(E, arguments);
        }
        function N(e, t, r, i, s, f, m, x, H) {
          if (_.apply(this, arguments), u) {
            if (u) {
              var B = y;
              u = !1, y = null;
            } else throw Error(c(198));
            b || (b = !0, g = B);
          }
        }
        var T = null, O = null, M = null;
        function Y(e, t, r) {
          var i = e.type || "unknown-event";
          e.currentTarget = M(r), N(i, t, void 0, e), e.currentTarget = null;
        }
        var le = null, ae = {};
        function se() {
          if (le) for (var e in ae) {
            var t = ae[e], r = le.indexOf(e);
            if (!(-1 < r)) throw Error(c(96, e));
            if (!be[r]) {
              if (!t.extractEvents) throw Error(c(97, e));
              for (var i in be[r] = t, r = t.eventTypes, r) {
                var s = void 0, f = r[i], m = t, x = i;
                if (J.hasOwnProperty(x)) throw Error(c(99, x));
                J[x] = f;
                var H = f.phasedRegistrationNames;
                if (H) {
                  for (s in H) H.hasOwnProperty(s) && pe(H[s], m, x);
                  s = !0;
                } else f.registrationName ? (pe(f.registrationName, m, x), s = !0) : s = !1;
                if (!s) throw Error(c(98, i, e));
              }
            }
          }
        }
        function pe(e, t, r) {
          if (Ee[e]) throw Error(c(100, e));
          Ee[e] = t, L[e] = t.eventTypes[r].dependencies;
        }
        var be = [], J = {}, Ee = {}, L = {};
        function U(e) {
          var t = !1, r;
          for (r in e) if (e.hasOwnProperty(r)) {
            var i = e[r];
            if (!ae.hasOwnProperty(r) || ae[r] !== i) {
              if (ae[r]) throw Error(c(102, r));
              ae[r] = i, t = !0;
            }
          }
          t && se();
        }
        var te = !(typeof window > "u" || window.document === void 0 || window.document.createElement === void 0), D = null, w = null, A = null;
        function X(e) {
          if (e = O(e)) {
            if (typeof D != "function") throw Error(c(280));
            var t = e.stateNode;
            t && (t = T(t), D(e.stateNode, e.type, t));
          }
        }
        function ce(e) {
          w ? A ? A.push(e) : A = [e] : w = e;
        }
        function K() {
          if (w) {
            var e = w, t = A;
            if (A = w = null, X(e), t) for (e = 0; e < t.length; e++) X(t[e]);
          }
        }
        function ee(e, t) {
          return e(t);
        }
        function ye(e, t, r, i, s) {
          return e(t, r, i, s);
        }
        function Z() {
        }
        var De = ee, q = !1, oe = !1;
        function re() {
          (w !== null || A !== null) && (Z(), K());
        }
        function P(e, t, r) {
          if (oe) return e(t, r);
          oe = !0;
          try {
            return De(e, t, r);
          } finally {
            oe = !1, re();
          }
        }
        var W = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, C = Object.prototype.hasOwnProperty, V = {}, ie = {};
        function he(e) {
          return C.call(ie, e) ? !0 : C.call(V, e) ? !1 : W.test(e) ? ie[e] = !0 : (V[e] = !0, !1);
        }
        function xe(e, t, r, i) {
          if (r !== null && r.type === 0) return !1;
          switch (typeof t) {
            case "function":
            case "symbol":
              return !0;
            case "boolean":
              return i ? !1 : r === null ? (e = e.toLowerCase().slice(0, 5), e !== "data-" && e !== "aria-") : !r.acceptsBooleans;
            default:
              return !1;
          }
        }
        function Ie(e, t, r, i) {
          if (t == null || xe(e, t, r, i)) return !0;
          if (i) return !1;
          if (r !== null) switch (r.type) {
            case 3:
              return !t;
            case 4:
              return t === !1;
            case 5:
              return isNaN(t);
            case 6:
              return isNaN(t) || 1 > t;
          }
          return !1;
        }
        function Oe(e, t, r, i, s, f) {
          this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = i, this.attributeNamespace = s, this.mustUseProperty = r, this.propertyName = e, this.type = t, this.sanitizeURL = f;
        }
        var Te = {};
        "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e) {
          Te[e] = new Oe(e, 0, !1, e, null, !1);
        }), [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(e) {
          var t = e[0];
          Te[t] = new Oe(t, 1, !1, e[1], null, !1);
        }), ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(e) {
          Te[e] = new Oe(e, 2, !1, e.toLowerCase(), null, !1);
        }), ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(e) {
          Te[e] = new Oe(e, 2, !1, e, null, !1);
        }), "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e) {
          Te[e] = new Oe(e, 3, !1, e.toLowerCase(), null, !1);
        }), ["checked", "multiple", "muted", "selected"].forEach(function(e) {
          Te[e] = new Oe(e, 3, !0, e, null, !1);
        }), ["capture", "download"].forEach(function(e) {
          Te[e] = new Oe(e, 4, !1, e, null, !1);
        }), ["cols", "rows", "size", "span"].forEach(function(e) {
          Te[e] = new Oe(e, 6, !1, e, null, !1);
        }), ["rowSpan", "start"].forEach(function(e) {
          Te[e] = new Oe(e, 5, !1, e.toLowerCase(), null, !1);
        });
        var Ue = /[\-:]([a-z])/g;
        function Ke(e) {
          return e[1].toUpperCase();
        }
        "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e) {
          var t = e.replace(Ue, Ke);
          Te[t] = new Oe(t, 1, !1, e, null, !1);
        }), "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e) {
          var t = e.replace(Ue, Ke);
          Te[t] = new Oe(t, 1, !1, e, "http://www.w3.org/1999/xlink", !1);
        }), ["xml:base", "xml:lang", "xml:space"].forEach(function(e) {
          var t = e.replace(Ue, Ke);
          Te[t] = new Oe(t, 1, !1, e, "http://www.w3.org/XML/1998/namespace", !1);
        }), ["tabIndex", "crossOrigin"].forEach(function(e) {
          Te[e] = new Oe(e, 1, !1, e.toLowerCase(), null, !1);
        }), Te.xlinkHref = new Oe("xlinkHref", 1, !1, "xlink:href", "http://www.w3.org/1999/xlink", !0), ["src", "href", "action", "formAction"].forEach(function(e) {
          Te[e] = new Oe(e, 1, !1, e.toLowerCase(), null, !0);
        });
        var Qe = o.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
        Qe.hasOwnProperty("ReactCurrentDispatcher") || (Qe.ReactCurrentDispatcher = { current: null }), Qe.hasOwnProperty("ReactCurrentBatchConfig") || (Qe.ReactCurrentBatchConfig = { suspense: null });
        function tn(e, t, r, i) {
          var s = Te.hasOwnProperty(t) ? Te[t] : null;
          (s === null ? !i && !(!(2 < t.length) || t[0] !== "o" && t[0] !== "O" || t[1] !== "n" && t[1] !== "N") : s.type === 0) || (Ie(t, r, s, i) && (r = null), i || s === null ? he(t) && (r === null ? e.removeAttribute(t) : e.setAttribute(t, "" + r)) : s.mustUseProperty ? e[s.propertyName] = r === null ? s.type === 3 ? !1 : "" : r : (t = s.attributeName, i = s.attributeNamespace, r === null ? e.removeAttribute(t) : (s = s.type, r = s === 3 || s === 4 && r === !0 ? "" : "" + r, i ? e.setAttributeNS(i, t, r) : e.setAttribute(t, r))));
        }
        var Eo = /^(.*)[\\\/]/, st = typeof Symbol == "function" && Symbol.for, xo = st ? Symbol.for("react.element") : 60103, Xn = st ? Symbol.for("react.portal") : 60106, Tn = st ? Symbol.for("react.fragment") : 60107, _c = st ? Symbol.for("react.strict_mode") : 60108, _o = st ? Symbol.for("react.profiler") : 60114, Cc = st ? Symbol.for("react.provider") : 60109, Sc = st ? Symbol.for("react.context") : 60110, Bg = st ? Symbol.for("react.concurrent_mode") : 60111, na = st ? Symbol.for("react.forward_ref") : 60112, Co = st ? Symbol.for("react.suspense") : 60113, ra = st ? Symbol.for("react.suspense_list") : 60120, oa = st ? Symbol.for("react.memo") : 60115, Tc = st ? Symbol.for("react.lazy") : 60116, Oc = st ? Symbol.for("react.block") : 60121, Nc = typeof Symbol == "function" && Symbol.iterator;
        function xr(e) {
          return typeof e != "object" || !e ? null : (e = Nc && e[Nc] || e["@@iterator"], typeof e == "function" ? e : null);
        }
        function Wg(e) {
          if (e._status === -1) {
            e._status = 0;
            var t = e._ctor;
            t = t(), e._result = t, t.then(function(r) {
              e._status === 0 && (r = r.default, e._status = 1, e._result = r);
            }, function(r) {
              e._status === 0 && (e._status = 2, e._result = r);
            });
          }
        }
        function Bt(e) {
          if (e == null) return null;
          if (typeof e == "function") return e.displayName || e.name || null;
          if (typeof e == "string") return e;
          switch (e) {
            case Tn:
              return "Fragment";
            case Xn:
              return "Portal";
            case _o:
              return "Profiler";
            case _c:
              return "StrictMode";
            case Co:
              return "Suspense";
            case ra:
              return "SuspenseList";
          }
          if (typeof e == "object") switch (e.$$typeof) {
            case Sc:
              return "Context.Consumer";
            case Cc:
              return "Context.Provider";
            case na:
              var t = e.render;
              return t = t.displayName || t.name || "", e.displayName || (t === "" ? "ForwardRef" : "ForwardRef(" + t + ")");
            case oa:
              return Bt(e.type);
            case Oc:
              return Bt(e.render);
            case Tc:
              if (e = e._status === 1 ? e._result : null) return Bt(e);
          }
          return null;
        }
        function ia(e) {
          var t = "";
          do {
            e: switch (e.tag) {
              case 3:
              case 4:
              case 6:
              case 7:
              case 10:
              case 9:
                var r = "";
                break e;
              default:
                var i = e._debugOwner, s = e._debugSource, f = Bt(e.type);
                r = null, i && (r = Bt(i.type)), i = f, f = "", s ? f = " (at " + s.fileName.replace(Eo, "") + ":" + s.lineNumber + ")" : r && (f = " (created by " + r + ")"), r = `
    in ` + (i || "Unknown") + f;
            }
            t += r, e = e.return;
          } while (e);
          return t;
        }
        function nn(e) {
          switch (typeof e) {
            case "boolean":
            case "number":
            case "object":
            case "string":
            case "undefined":
              return e;
            default:
              return "";
          }
        }
        function Pc(e) {
          var t = e.type;
          return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
        }
        function qg(e) {
          var t = Pc(e) ? "checked" : "value", r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t), i = "" + e[t];
          if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
            var s = r.get, f = r.set;
            return Object.defineProperty(e, t, { configurable: !0, get: function() {
              return s.call(this);
            }, set: function(m) {
              i = "" + m, f.call(this, m);
            } }), Object.defineProperty(e, t, { enumerable: r.enumerable }), { getValue: function() {
              return i;
            }, setValue: function(m) {
              i = "" + m;
            }, stopTracking: function() {
              e._valueTracker = null, delete e[t];
            } };
          }
        }
        function So(e) {
          e._valueTracker || (e._valueTracker = qg(e));
        }
        function Dc(e) {
          if (!e) return !1;
          var t = e._valueTracker;
          if (!t) return !0;
          var r = t.getValue(), i = "";
          return e && (i = Pc(e) ? e.checked ? "true" : "false" : e.value), e = i, e === r ? !1 : (t.setValue(e), !0);
        }
        function aa(e, t) {
          var r = t.checked;
          return a({}, t, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: r ?? e._wrapperState.initialChecked });
        }
        function Ic(e, t) {
          var r = t.defaultValue == null ? "" : t.defaultValue, i = t.checked == null ? t.defaultChecked : t.checked;
          r = nn(t.value == null ? r : t.value), e._wrapperState = { initialChecked: i, initialValue: r, controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null };
        }
        function Rc(e, t) {
          t = t.checked, t != null && tn(e, "checked", t, !1);
        }
        function sa(e, t) {
          Rc(e, t);
          var r = nn(t.value), i = t.type;
          if (r != null) i === "number" ? (r === 0 && e.value === "" || e.value != r) && (e.value = "" + r) : e.value !== "" + r && (e.value = "" + r);
          else if (i === "submit" || i === "reset") {
            e.removeAttribute("value");
            return;
          }
          t.hasOwnProperty("value") ? la(e, t.type, r) : t.hasOwnProperty("defaultValue") && la(e, t.type, nn(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked);
        }
        function Mc(e, t, r) {
          if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
            var i = t.type;
            if (!(i !== "submit" && i !== "reset" || t.value !== void 0 && t.value !== null)) return;
            t = "" + e._wrapperState.initialValue, r || t === e.value || (e.value = t), e.defaultValue = t;
          }
          r = e.name, r !== "" && (e.name = ""), e.defaultChecked = !!e._wrapperState.initialChecked, r !== "" && (e.name = r);
        }
        function la(e, t, r) {
          (t !== "number" || e.ownerDocument.activeElement !== e) && (r == null ? e.defaultValue = "" + e._wrapperState.initialValue : e.defaultValue !== "" + r && (e.defaultValue = "" + r));
        }
        function Kg(e) {
          var t = "";
          return o.Children.forEach(e, function(r) {
            r != null && (t += r);
          }), t;
        }
        function ca(e, t) {
          return e = a({ children: void 0 }, t), (t = Kg(t.children)) && (e.children = t), e;
        }
        function Zn(e, t, r, i) {
          if (e = e.options, t) {
            t = {};
            for (var s = 0; s < r.length; s++) t["$" + r[s]] = !0;
            for (r = 0; r < e.length; r++) s = t.hasOwnProperty("$" + e[r].value), e[r].selected !== s && (e[r].selected = s), s && i && (e[r].defaultSelected = !0);
          } else {
            for (r = "" + nn(r), t = null, s = 0; s < e.length; s++) {
              if (e[s].value === r) {
                e[s].selected = !0, i && (e[s].defaultSelected = !0);
                return;
              }
              t !== null || e[s].disabled || (t = e[s]);
            }
            t !== null && (t.selected = !0);
          }
        }
        function ua(e, t) {
          if (t.dangerouslySetInnerHTML != null) throw Error(c(91));
          return a({}, t, { value: void 0, defaultValue: void 0, children: "" + e._wrapperState.initialValue });
        }
        function Ac(e, t) {
          var r = t.value;
          if (r == null) {
            if (r = t.children, t = t.defaultValue, r != null) {
              if (t != null) throw Error(c(92));
              if (Array.isArray(r)) {
                if (!(1 >= r.length)) throw Error(c(93));
                r = r[0];
              }
              t = r;
            }
            t ?? (t = ""), r = t;
          }
          e._wrapperState = { initialValue: nn(r) };
        }
        function zc(e, t) {
          var r = nn(t.value), i = nn(t.defaultValue);
          r != null && (r = "" + r, r !== e.value && (e.value = r), t.defaultValue == null && e.defaultValue !== r && (e.defaultValue = r)), i != null && (e.defaultValue = "" + i);
        }
        function Lc(e) {
          var t = e.textContent;
          t === e._wrapperState.initialValue && t !== "" && t !== null && (e.value = t);
        }
        var jc = { html: "http://www.w3.org/1999/xhtml", svg: "http://www.w3.org/2000/svg" };
        function Vc(e) {
          switch (e) {
            case "svg":
              return "http://www.w3.org/2000/svg";
            case "math":
              return "http://www.w3.org/1998/Math/MathML";
            default:
              return "http://www.w3.org/1999/xhtml";
          }
        }
        function da(e, t) {
          return e == null || e === "http://www.w3.org/1999/xhtml" ? Vc(t) : e === "http://www.w3.org/2000/svg" && t === "foreignObject" ? "http://www.w3.org/1999/xhtml" : e;
        }
        var pa, Uc = (function(e) {
          return typeof MSApp < "u" && MSApp.execUnsafeLocalFunction ? function(t, r, i, s) {
            MSApp.execUnsafeLocalFunction(function() {
              return e(t, r, i, s);
            });
          } : e;
        })(function(e, t) {
          if (e.namespaceURI !== jc.svg || "innerHTML" in e) e.innerHTML = t;
          else {
            for (pa || (pa = document.createElement("div")), pa.innerHTML = "<svg>" + t.valueOf().toString() + "</svg>", t = pa.firstChild; e.firstChild; ) e.removeChild(e.firstChild);
            for (; t.firstChild; ) e.appendChild(t.firstChild);
          }
        });
        function _r(e, t) {
          if (t) {
            var r = e.firstChild;
            if (r && r === e.lastChild && r.nodeType === 3) {
              r.nodeValue = t;
              return;
            }
          }
          e.textContent = t;
        }
        function To(e, t) {
          var r = {};
          return r[e.toLowerCase()] = t.toLowerCase(), r["Webkit" + e] = "webkit" + t, r["Moz" + e] = "moz" + t, r;
        }
        var Jn = { animationend: To("Animation", "AnimationEnd"), animationiteration: To("Animation", "AnimationIteration"), animationstart: To("Animation", "AnimationStart"), transitionend: To("Transition", "TransitionEnd") }, fa = {}, Fc = {};
        te && (Fc = document.createElement("div").style, "AnimationEvent" in window || (delete Jn.animationend.animation, delete Jn.animationiteration.animation, delete Jn.animationstart.animation), "TransitionEvent" in window || delete Jn.transitionend.transition);
        function Oo(e) {
          if (fa[e]) return fa[e];
          if (!Jn[e]) return e;
          var t = Jn[e], r;
          for (r in t) if (t.hasOwnProperty(r) && r in Fc) return fa[e] = t[r];
          return e;
        }
        var $c = Oo("animationend"), Hc = Oo("animationiteration"), Bc = Oo("animationstart"), Wc = Oo("transitionend"), Cr = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), qc = new (typeof WeakMap == "function" ? WeakMap : Map)();
        function ha(e) {
          var t = qc.get(e);
          return t === void 0 && (t = /* @__PURE__ */ new Map(), qc.set(e, t)), t;
        }
        function On(e) {
          var t = e, r = e;
          if (e.alternate) for (; t.return; ) t = t.return;
          else {
            e = t;
            do
              t = e, t.effectTag & 1026 && (r = t.return), e = t.return;
            while (e);
          }
          return t.tag === 3 ? r : null;
        }
        function Kc(e) {
          if (e.tag === 13) {
            var t = e.memoizedState;
            if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
          }
          return null;
        }
        function Qc(e) {
          if (On(e) !== e) throw Error(c(188));
        }
        function Qg(e) {
          var t = e.alternate;
          if (!t) {
            if (t = On(e), t === null) throw Error(c(188));
            return t === e ? e : null;
          }
          for (var r = e, i = t; ; ) {
            var s = r.return;
            if (s === null) break;
            var f = s.alternate;
            if (f === null) {
              if (i = s.return, i !== null) {
                r = i;
                continue;
              }
              break;
            }
            if (s.child === f.child) {
              for (f = s.child; f; ) {
                if (f === r) return Qc(s), e;
                if (f === i) return Qc(s), t;
                f = f.sibling;
              }
              throw Error(c(188));
            }
            if (r.return !== i.return) r = s, i = f;
            else {
              for (var m = !1, x = s.child; x; ) {
                if (x === r) {
                  m = !0, r = s, i = f;
                  break;
                }
                if (x === i) {
                  m = !0, i = s, r = f;
                  break;
                }
                x = x.sibling;
              }
              if (!m) {
                for (x = f.child; x; ) {
                  if (x === r) {
                    m = !0, r = f, i = s;
                    break;
                  }
                  if (x === i) {
                    m = !0, i = f, r = s;
                    break;
                  }
                  x = x.sibling;
                }
                if (!m) throw Error(c(189));
              }
            }
            if (r.alternate !== i) throw Error(c(190));
          }
          if (r.tag !== 3) throw Error(c(188));
          return r.stateNode.current === r ? e : t;
        }
        function Yc(e) {
          if (e = Qg(e), !e) return null;
          for (var t = e; ; ) {
            if (t.tag === 5 || t.tag === 6) return t;
            if (t.child) t.child.return = t, t = t.child;
            else {
              if (t === e) break;
              for (; !t.sibling; ) {
                if (!t.return || t.return === e) return null;
                t = t.return;
              }
              t.sibling.return = t.return, t = t.sibling;
            }
          }
          return null;
        }
        function er(e, t) {
          if (t == null) throw Error(c(30));
          return e == null ? t : Array.isArray(e) ? Array.isArray(t) ? (e.push.apply(e, t), e) : (e.push(t), e) : Array.isArray(t) ? [e].concat(t) : [e, t];
        }
        function ma(e, t, r) {
          Array.isArray(e) ? e.forEach(t, r) : e && t.call(r, e);
        }
        var Sr = null;
        function Yg(e) {
          if (e) {
            var t = e._dispatchListeners, r = e._dispatchInstances;
            if (Array.isArray(t)) for (var i = 0; i < t.length && !e.isPropagationStopped(); i++) Y(e, t[i], r[i]);
            else t && Y(e, t, r);
            e._dispatchListeners = null, e._dispatchInstances = null, e.isPersistent() || e.constructor.release(e);
          }
        }
        function No(e) {
          if (e !== null && (Sr = er(Sr, e)), e = Sr, Sr = null, e) {
            if (ma(e, Yg), Sr) throw Error(c(95));
            if (b) throw e = g, b = !1, g = null, e;
          }
        }
        function ga(e) {
          return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
        }
        function Gc(e) {
          if (!te) return !1;
          e = "on" + e;
          var t = e in document;
          return t || (t = (t = document.createElement("div"), t.setAttribute(e, "return;"), typeof t[e] == "function")), t;
        }
        var Po = [];
        function Xc(e) {
          e.topLevelType = null, e.nativeEvent = null, e.targetInst = null, e.ancestors.length = 0, 10 > Po.length && Po.push(e);
        }
        function Zc(e, t, r, i) {
          if (Po.length) {
            var s = Po.pop();
            return s.topLevelType = e, s.eventSystemFlags = i, s.nativeEvent = t, s.targetInst = r, s;
          }
          return { topLevelType: e, eventSystemFlags: i, nativeEvent: t, targetInst: r, ancestors: [] };
        }
        function Jc(e) {
          var t = e.targetInst, r = t;
          do {
            if (!r) {
              e.ancestors.push(r);
              break;
            }
            var i = r;
            if (i.tag === 3) i = i.stateNode.containerInfo;
            else {
              for (; i.return; ) i = i.return;
              i = i.tag === 3 ? i.stateNode.containerInfo : null;
            }
            if (!i) break;
            t = r.tag, t !== 5 && t !== 6 || e.ancestors.push(r), r = Ar(i);
          } while (r);
          for (r = 0; r < e.ancestors.length; r++) {
            t = e.ancestors[r];
            var s = ga(e.nativeEvent);
            i = e.topLevelType;
            var f = e.nativeEvent, m = e.eventSystemFlags;
            r === 0 && (m |= 64);
            for (var x = null, H = 0; H < be.length; H++) {
              var B = be[H];
              B && (B = B.extractEvents(i, t, f, s, m)) && (x = er(x, B));
            }
            No(x);
          }
        }
        function ya(e, t, r) {
          if (!r.has(e)) {
            switch (e) {
              case "scroll":
                Ir(t, "scroll", !0);
                break;
              case "focus":
              case "blur":
                Ir(t, "focus", !0), Ir(t, "blur", !0), r.set("blur", null), r.set("focus", null);
                break;
              case "cancel":
              case "close":
                Gc(e) && Ir(t, e, !0);
                break;
              case "invalid":
              case "submit":
              case "reset":
                break;
              default:
                Cr.indexOf(e) === -1 && $e(e, t);
            }
            r.set(e, null);
          }
        }
        var eu, ba, tu, va = !1, At = [], rn = null, on = null, an = null, Tr = /* @__PURE__ */ new Map(), Or = /* @__PURE__ */ new Map(), Nr = [], ka = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput close cancel copy cut paste click change contextmenu reset submit".split(" "), Gg = "focus blur dragenter dragleave mouseover mouseout pointerover pointerout gotpointercapture lostpointercapture".split(" ");
        function Xg(e, t) {
          var r = ha(t);
          ka.forEach(function(i) {
            ya(i, t, r);
          }), Gg.forEach(function(i) {
            ya(i, t, r);
          });
        }
        function wa(e, t, r, i, s) {
          return { blockedOn: e, topLevelType: t, eventSystemFlags: r | 32, nativeEvent: s, container: i };
        }
        function nu(e, t) {
          switch (e) {
            case "focus":
            case "blur":
              rn = null;
              break;
            case "dragenter":
            case "dragleave":
              on = null;
              break;
            case "mouseover":
            case "mouseout":
              an = null;
              break;
            case "pointerover":
            case "pointerout":
              Tr.delete(t.pointerId);
              break;
            case "gotpointercapture":
            case "lostpointercapture":
              Or.delete(t.pointerId);
          }
        }
        function Pr(e, t, r, i, s, f) {
          return e === null || e.nativeEvent !== f ? (e = wa(t, r, i, s, f), t !== null && (t = zr(t), t !== null && ba(t)), e) : (e.eventSystemFlags |= i, e);
        }
        function Zg(e, t, r, i, s) {
          switch (t) {
            case "focus":
              return rn = Pr(rn, e, t, r, i, s), !0;
            case "dragenter":
              return on = Pr(on, e, t, r, i, s), !0;
            case "mouseover":
              return an = Pr(an, e, t, r, i, s), !0;
            case "pointerover":
              var f = s.pointerId;
              return Tr.set(f, Pr(Tr.get(f) || null, e, t, r, i, s)), !0;
            case "gotpointercapture":
              return f = s.pointerId, Or.set(f, Pr(Or.get(f) || null, e, t, r, i, s)), !0;
          }
          return !1;
        }
        function Jg(e) {
          var t = Ar(e.target);
          if (t !== null) {
            var r = On(t);
            if (r !== null) {
              if (t = r.tag, t === 13) {
                if (t = Kc(r), t !== null) {
                  e.blockedOn = t, l.unstable_runWithPriority(e.priority, function() {
                    tu(r);
                  });
                  return;
                }
              } else if (t === 3 && r.stateNode.hydrate) {
                e.blockedOn = r.tag === 3 ? r.stateNode.containerInfo : null;
                return;
              }
            }
          }
          e.blockedOn = null;
        }
        function Do(e) {
          if (e.blockedOn !== null) return !1;
          var t = Ca(e.topLevelType, e.eventSystemFlags, e.container, e.nativeEvent);
          if (t !== null) {
            var r = zr(t);
            return r !== null && ba(r), e.blockedOn = t, !1;
          }
          return !0;
        }
        function ru(e, t, r) {
          Do(e) && r.delete(t);
        }
        function ey() {
          for (va = !1; 0 < At.length; ) {
            var e = At[0];
            if (e.blockedOn !== null) {
              e = zr(e.blockedOn), e !== null && eu(e);
              break;
            }
            var t = Ca(e.topLevelType, e.eventSystemFlags, e.container, e.nativeEvent);
            t === null ? At.shift() : e.blockedOn = t;
          }
          rn !== null && Do(rn) && (rn = null), on !== null && Do(on) && (on = null), an !== null && Do(an) && (an = null), Tr.forEach(ru), Or.forEach(ru);
        }
        function Dr(e, t) {
          e.blockedOn === t && (e.blockedOn = null, va || (va = !0, l.unstable_scheduleCallback(l.unstable_NormalPriority, ey)));
        }
        function ou(e) {
          function t(s) {
            return Dr(s, e);
          }
          if (0 < At.length) {
            Dr(At[0], e);
            for (var r = 1; r < At.length; r++) {
              var i = At[r];
              i.blockedOn === e && (i.blockedOn = null);
            }
          }
          for (rn !== null && Dr(rn, e), on !== null && Dr(on, e), an !== null && Dr(an, e), Tr.forEach(t), Or.forEach(t), r = 0; r < Nr.length; r++) i = Nr[r], i.blockedOn === e && (i.blockedOn = null);
          for (; 0 < Nr.length && (r = Nr[0], r.blockedOn === null); ) Jg(r), r.blockedOn === null && Nr.shift();
        }
        var iu = {}, au = /* @__PURE__ */ new Map(), Ea = /* @__PURE__ */ new Map(), ty = ["abort", "abort", $c, "animationEnd", Hc, "animationIteration", Bc, "animationStart", "canplay", "canPlay", "canplaythrough", "canPlayThrough", "durationchange", "durationChange", "emptied", "emptied", "encrypted", "encrypted", "ended", "ended", "error", "error", "gotpointercapture", "gotPointerCapture", "load", "load", "loadeddata", "loadedData", "loadedmetadata", "loadedMetadata", "loadstart", "loadStart", "lostpointercapture", "lostPointerCapture", "playing", "playing", "progress", "progress", "seeking", "seeking", "stalled", "stalled", "suspend", "suspend", "timeupdate", "timeUpdate", Wc, "transitionEnd", "waiting", "waiting"];
        function xa(e, t) {
          for (var r = 0; r < e.length; r += 2) {
            var i = e[r], s = e[r + 1], f = "on" + (s[0].toUpperCase() + s.slice(1));
            f = { phasedRegistrationNames: { bubbled: f, captured: f + "Capture" }, dependencies: [i], eventPriority: t }, Ea.set(i, t), au.set(i, f), iu[s] = f;
          }
        }
        xa("blur blur cancel cancel click click close close contextmenu contextMenu copy copy cut cut auxclick auxClick dblclick doubleClick dragend dragEnd dragstart dragStart drop drop focus focus input input invalid invalid keydown keyDown keypress keyPress keyup keyUp mousedown mouseDown mouseup mouseUp paste paste pause pause play play pointercancel pointerCancel pointerdown pointerDown pointerup pointerUp ratechange rateChange reset reset seeked seeked submit submit touchcancel touchCancel touchend touchEnd touchstart touchStart volumechange volumeChange".split(" "), 0), xa("drag drag dragenter dragEnter dragexit dragExit dragleave dragLeave dragover dragOver mousemove mouseMove mouseout mouseOut mouseover mouseOver pointermove pointerMove pointerout pointerOut pointerover pointerOver scroll scroll toggle toggle touchmove touchMove wheel wheel".split(" "), 1), xa(ty, 2);
        for (var su = "change selectionchange textInput compositionstart compositionend compositionupdate".split(" "), _a = 0; _a < su.length; _a++) Ea.set(su[_a], 0);
        var ny = l.unstable_UserBlockingPriority, ry = l.unstable_runWithPriority, Io = !0;
        function $e(e, t) {
          Ir(t, e, !1);
        }
        function Ir(e, t, r) {
          var i = Ea.get(t);
          switch (i === void 0 ? 2 : i) {
            case 0:
              i = oy.bind(null, t, 1, e);
              break;
            case 1:
              i = iy.bind(null, t, 1, e);
              break;
            default:
              i = Ro.bind(null, t, 1, e);
          }
          r ? e.addEventListener(t, i, !0) : e.addEventListener(t, i, !1);
        }
        function oy(e, t, r, i) {
          q || Z();
          var s = Ro, f = q;
          q = !0;
          try {
            ye(s, e, t, r, i);
          } finally {
            (q = f) || re();
          }
        }
        function iy(e, t, r, i) {
          ry(ny, Ro.bind(null, e, t, r, i));
        }
        function Ro(e, t, r, i) {
          if (Io) if (0 < At.length && -1 < ka.indexOf(e)) e = wa(null, e, t, r, i), At.push(e);
          else {
            var s = Ca(e, t, r, i);
            if (s === null) nu(e, i);
            else if (-1 < ka.indexOf(e)) e = wa(s, e, t, r, i), At.push(e);
            else if (!Zg(s, e, t, r, i)) {
              nu(e, i), e = Zc(e, i, null, t);
              try {
                P(Jc, e);
              } finally {
                Xc(e);
              }
            }
          }
        }
        function Ca(e, t, r, i) {
          if (r = ga(i), r = Ar(r), r !== null) {
            var s = On(r);
            if (s === null) r = null;
            else {
              var f = s.tag;
              if (f === 13) {
                if (r = Kc(s), r !== null) return r;
                r = null;
              } else if (f === 3) {
                if (s.stateNode.hydrate) return s.tag === 3 ? s.stateNode.containerInfo : null;
                r = null;
              } else s !== r && (r = null);
            }
          }
          e = Zc(e, i, r, t);
          try {
            P(Jc, e);
          } finally {
            Xc(e);
          }
          return null;
        }
        var Rr = { animationIterationCount: !0, borderImageOutset: !0, borderImageSlice: !0, borderImageWidth: !0, boxFlex: !0, boxFlexGroup: !0, boxOrdinalGroup: !0, columnCount: !0, columns: !0, flex: !0, flexGrow: !0, flexPositive: !0, flexShrink: !0, flexNegative: !0, flexOrder: !0, gridArea: !0, gridRow: !0, gridRowEnd: !0, gridRowSpan: !0, gridRowStart: !0, gridColumn: !0, gridColumnEnd: !0, gridColumnSpan: !0, gridColumnStart: !0, fontWeight: !0, lineClamp: !0, lineHeight: !0, opacity: !0, order: !0, orphans: !0, tabSize: !0, widows: !0, zIndex: !0, zoom: !0, fillOpacity: !0, floodOpacity: !0, stopOpacity: !0, strokeDasharray: !0, strokeDashoffset: !0, strokeMiterlimit: !0, strokeOpacity: !0, strokeWidth: !0 }, ay = ["Webkit", "ms", "Moz", "O"];
        Object.keys(Rr).forEach(function(e) {
          ay.forEach(function(t) {
            t = t + e.charAt(0).toUpperCase() + e.substring(1), Rr[t] = Rr[e];
          });
        });
        function lu(e, t, r) {
          return t == null || typeof t == "boolean" || t === "" ? "" : r || typeof t != "number" || t === 0 || Rr.hasOwnProperty(e) && Rr[e] ? ("" + t).trim() : t + "px";
        }
        function cu(e, t) {
          for (var r in e = e.style, t) if (t.hasOwnProperty(r)) {
            var i = r.indexOf("--") === 0, s = lu(r, t[r], i);
            r === "float" && (r = "cssFloat"), i ? e.setProperty(r, s) : e[r] = s;
          }
        }
        var sy = a({ menuitem: !0 }, { area: !0, base: !0, br: !0, col: !0, embed: !0, hr: !0, img: !0, input: !0, keygen: !0, link: !0, meta: !0, param: !0, source: !0, track: !0, wbr: !0 });
        function Sa(e, t) {
          if (t) {
            if (sy[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(c(137, e, ""));
            if (t.dangerouslySetInnerHTML != null) {
              if (t.children != null) throw Error(c(60));
              if (!(typeof t.dangerouslySetInnerHTML == "object" && "__html" in t.dangerouslySetInnerHTML)) throw Error(c(61));
            }
            if (t.style != null && typeof t.style != "object") throw Error(c(62, ""));
          }
        }
        function Ta(e, t) {
          if (e.indexOf("-") === -1) return typeof t.is == "string";
          switch (e) {
            case "annotation-xml":
            case "color-profile":
            case "font-face":
            case "font-face-src":
            case "font-face-uri":
            case "font-face-format":
            case "font-face-name":
            case "missing-glyph":
              return !1;
            default:
              return !0;
          }
        }
        var uu = jc.html;
        function Wt(e, t) {
          e = e.nodeType === 9 || e.nodeType === 11 ? e : e.ownerDocument;
          var r = ha(e);
          t = L[t];
          for (var i = 0; i < t.length; i++) ya(t[i], e, r);
        }
        function Mo() {
        }
        function Oa(e) {
          if (e || (e = typeof document < "u" ? document : void 0), e === void 0) return null;
          try {
            return e.activeElement || e.body;
          } catch {
            return e.body;
          }
        }
        function du(e) {
          for (; e && e.firstChild; ) e = e.firstChild;
          return e;
        }
        function pu(e, t) {
          var r = du(e);
          e = 0;
          for (var i; r; ) {
            if (r.nodeType === 3) {
              if (i = e + r.textContent.length, e <= t && i >= t) return { node: r, offset: t - e };
              e = i;
            }
            e: {
              for (; r; ) {
                if (r.nextSibling) {
                  r = r.nextSibling;
                  break e;
                }
                r = r.parentNode;
              }
              r = void 0;
            }
            r = du(r);
          }
        }
        function fu(e, t) {
          return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? fu(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
        }
        function hu() {
          for (var e = window, t = Oa(); t instanceof e.HTMLIFrameElement; ) {
            try {
              var r = typeof t.contentWindow.location.href == "string";
            } catch {
              r = !1;
            }
            if (r) e = t.contentWindow;
            else break;
            t = Oa(e.document);
          }
          return t;
        }
        function Na(e) {
          var t = e && e.nodeName && e.nodeName.toLowerCase();
          return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
        }
        var mu = "$", gu = "/$", Pa = "$?", Da = "$!", Ia = null, Ra = null;
        function yu(e, t) {
          switch (e) {
            case "button":
            case "input":
            case "select":
            case "textarea":
              return !!t.autoFocus;
          }
          return !1;
        }
        function Ma(e, t) {
          return e === "textarea" || e === "option" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
        }
        var Aa = typeof setTimeout == "function" ? setTimeout : void 0, ly = typeof clearTimeout == "function" ? clearTimeout : void 0;
        function tr(e) {
          for (; e != null; e = e.nextSibling) {
            var t = e.nodeType;
            if (t === 1 || t === 3) break;
          }
          return e;
        }
        function bu(e) {
          e = e.previousSibling;
          for (var t = 0; e; ) {
            if (e.nodeType === 8) {
              var r = e.data;
              if (r === mu || r === Da || r === Pa) {
                if (t === 0) return e;
                t--;
              } else r === gu && t++;
            }
            e = e.previousSibling;
          }
          return null;
        }
        var za = Math.random().toString(36).slice(2), sn = "__reactInternalInstance$" + za, Ao = "__reactEventHandlers$" + za, Mr = "__reactContainere$" + za;
        function Ar(e) {
          var t = e[sn];
          if (t) return t;
          for (var r = e.parentNode; r; ) {
            if (t = r[Mr] || r[sn]) {
              if (r = t.alternate, t.child !== null || r !== null && r.child !== null) for (e = bu(e); e !== null; ) {
                if (r = e[sn]) return r;
                e = bu(e);
              }
              return t;
            }
            e = r, r = e.parentNode;
          }
          return null;
        }
        function zr(e) {
          return e = e[sn] || e[Mr], !e || e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3 ? null : e;
        }
        function Nn(e) {
          if (e.tag === 5 || e.tag === 6) return e.stateNode;
          throw Error(c(33));
        }
        function La(e) {
          return e[Ao] || null;
        }
        function qt(e) {
          do
            e = e.return;
          while (e && e.tag !== 5);
          return e || null;
        }
        function vu(e, t) {
          var r = e.stateNode;
          if (!r) return null;
          var i = T(r);
          if (!i) return null;
          r = i[t];
          e: switch (t) {
            case "onClick":
            case "onClickCapture":
            case "onDoubleClick":
            case "onDoubleClickCapture":
            case "onMouseDown":
            case "onMouseDownCapture":
            case "onMouseMove":
            case "onMouseMoveCapture":
            case "onMouseUp":
            case "onMouseUpCapture":
            case "onMouseEnter":
              (i = !i.disabled) || (e = e.type, i = !(e === "button" || e === "input" || e === "select" || e === "textarea")), e = !i;
              break e;
            default:
              e = !1;
          }
          if (e) return null;
          if (r && typeof r != "function") throw Error(c(231, t, typeof r));
          return r;
        }
        function ku(e, t, r) {
          (t = vu(e, r.dispatchConfig.phasedRegistrationNames[t])) && (r._dispatchListeners = er(r._dispatchListeners, t), r._dispatchInstances = er(r._dispatchInstances, e));
        }
        function cy(e) {
          if (e && e.dispatchConfig.phasedRegistrationNames) {
            for (var t = e._targetInst, r = []; t; ) r.push(t), t = qt(t);
            for (t = r.length; 0 < t--; ) ku(r[t], "captured", e);
            for (t = 0; t < r.length; t++) ku(r[t], "bubbled", e);
          }
        }
        function ja(e, t, r) {
          e && r && r.dispatchConfig.registrationName && (t = vu(e, r.dispatchConfig.registrationName)) && (r._dispatchListeners = er(r._dispatchListeners, t), r._dispatchInstances = er(r._dispatchInstances, e));
        }
        function uy(e) {
          e && e.dispatchConfig.registrationName && ja(e._targetInst, null, e);
        }
        function nr(e) {
          ma(e, cy);
        }
        var ln = null, Va = null, zo = null;
        function wu() {
          if (zo) return zo;
          var e, t = Va, r = t.length, i, s = "value" in ln ? ln.value : ln.textContent, f = s.length;
          for (e = 0; e < r && t[e] === s[e]; e++) ;
          var m = r - e;
          for (i = 1; i <= m && t[r - i] === s[f - i]; i++) ;
          return zo = s.slice(e, 1 < i ? 1 - i : void 0);
        }
        function Lo() {
          return !0;
        }
        function jo() {
          return !1;
        }
        function bt(e, t, r, i) {
          for (var s in this.dispatchConfig = e, this._targetInst = t, this.nativeEvent = r, e = this.constructor.Interface, e) e.hasOwnProperty(s) && ((t = e[s]) ? this[s] = t(r) : s === "target" ? this.target = i : this[s] = r[s]);
          return this.isDefaultPrevented = (r.defaultPrevented == null ? r.returnValue === !1 : r.defaultPrevented) ? Lo : jo, this.isPropagationStopped = jo, this;
        }
        a(bt.prototype, { preventDefault: function() {
          this.defaultPrevented = !0;
          var e = this.nativeEvent;
          e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Lo);
        }, stopPropagation: function() {
          var e = this.nativeEvent;
          e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Lo);
        }, persist: function() {
          this.isPersistent = Lo;
        }, isPersistent: jo, destructor: function() {
          var e = this.constructor.Interface, t;
          for (t in e) this[t] = null;
          this.nativeEvent = this._targetInst = this.dispatchConfig = null, this.isPropagationStopped = this.isDefaultPrevented = jo, this._dispatchInstances = this._dispatchListeners = null;
        } }), bt.Interface = { type: null, target: null, currentTarget: function() {
          return null;
        }, eventPhase: null, bubbles: null, cancelable: null, timeStamp: function(e) {
          return e.timeStamp || Date.now();
        }, defaultPrevented: null, isTrusted: null }, bt.extend = function(e) {
          function t() {
          }
          function r() {
            return i.apply(this, arguments);
          }
          var i = this;
          t.prototype = i.prototype;
          var s = new t();
          return a(s, r.prototype), r.prototype = s, r.prototype.constructor = r, r.Interface = a({}, i.Interface, e), r.extend = i.extend, Eu(r), r;
        }, Eu(bt);
        function dy(e, t, r, i) {
          if (this.eventPool.length) {
            var s = this.eventPool.pop();
            return this.call(s, e, t, r, i), s;
          }
          return new this(e, t, r, i);
        }
        function py(e) {
          if (!(e instanceof this)) throw Error(c(279));
          e.destructor(), 10 > this.eventPool.length && this.eventPool.push(e);
        }
        function Eu(e) {
          e.eventPool = [], e.getPooled = dy, e.release = py;
        }
        var fy = bt.extend({ data: null }), hy = bt.extend({ data: null }), my = [9, 13, 27, 32], Ua = te && "CompositionEvent" in window, Lr = null;
        te && "documentMode" in document && (Lr = document.documentMode);
        var gy = te && "TextEvent" in window && !Lr, xu = te && (!Ua || Lr && 8 < Lr && 11 >= Lr), _u = " ", Kt = { beforeInput: { phasedRegistrationNames: { bubbled: "onBeforeInput", captured: "onBeforeInputCapture" }, dependencies: ["compositionend", "keypress", "textInput", "paste"] }, compositionEnd: { phasedRegistrationNames: { bubbled: "onCompositionEnd", captured: "onCompositionEndCapture" }, dependencies: "blur compositionend keydown keypress keyup mousedown".split(" ") }, compositionStart: { phasedRegistrationNames: { bubbled: "onCompositionStart", captured: "onCompositionStartCapture" }, dependencies: "blur compositionstart keydown keypress keyup mousedown".split(" ") }, compositionUpdate: { phasedRegistrationNames: { bubbled: "onCompositionUpdate", captured: "onCompositionUpdateCapture" }, dependencies: "blur compositionupdate keydown keypress keyup mousedown".split(" ") } }, Cu = !1;
        function Su(e, t) {
          switch (e) {
            case "keyup":
              return my.indexOf(t.keyCode) !== -1;
            case "keydown":
              return t.keyCode !== 229;
            case "keypress":
            case "mousedown":
            case "blur":
              return !0;
            default:
              return !1;
          }
        }
        function Tu(e) {
          return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
        }
        var rr = !1;
        function yy(e, t) {
          switch (e) {
            case "compositionend":
              return Tu(t);
            case "keypress":
              return t.which === 32 ? (Cu = !0, _u) : null;
            case "textInput":
              return e = t.data, e === _u && Cu ? null : e;
            default:
              return null;
          }
        }
        function by(e, t) {
          if (rr) return e === "compositionend" || !Ua && Su(e, t) ? (e = wu(), zo = Va = ln = null, rr = !1, e) : null;
          switch (e) {
            case "paste":
              return null;
            case "keypress":
              if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
                if (t.char && 1 < t.char.length) return t.char;
                if (t.which) return String.fromCharCode(t.which);
              }
              return null;
            case "compositionend":
              return xu && t.locale !== "ko" ? null : t.data;
            default:
              return null;
          }
        }
        var vy = { eventTypes: Kt, extractEvents: function(e, t, r, i) {
          var s;
          if (Ua) e: {
            switch (e) {
              case "compositionstart":
                var f = Kt.compositionStart;
                break e;
              case "compositionend":
                f = Kt.compositionEnd;
                break e;
              case "compositionupdate":
                f = Kt.compositionUpdate;
                break e;
            }
            f = void 0;
          }
          else rr ? Su(e, r) && (f = Kt.compositionEnd) : e === "keydown" && r.keyCode === 229 && (f = Kt.compositionStart);
          return f ? (xu && r.locale !== "ko" && (rr || f !== Kt.compositionStart ? f === Kt.compositionEnd && rr && (s = wu()) : (ln = i, Va = "value" in ln ? ln.value : ln.textContent, rr = !0)), f = fy.getPooled(f, t, r, i), s ? f.data = s : (s = Tu(r), s !== null && (f.data = s)), nr(f), s = f) : s = null, (e = gy ? yy(e, r) : by(e, r)) ? (t = hy.getPooled(Kt.beforeInput, t, r, i), t.data = e, nr(t)) : t = null, s === null ? t : t === null ? s : [s, t];
        } }, ky = { color: !0, date: !0, datetime: !0, "datetime-local": !0, email: !0, month: !0, number: !0, password: !0, range: !0, search: !0, tel: !0, text: !0, time: !0, url: !0, week: !0 };
        function Ou(e) {
          var t = e && e.nodeName && e.nodeName.toLowerCase();
          return t === "input" ? !!ky[e.type] : t === "textarea";
        }
        var Nu = { change: { phasedRegistrationNames: { bubbled: "onChange", captured: "onChangeCapture" }, dependencies: "blur change click focus input keydown keyup selectionchange".split(" ") } };
        function Pu(e, t, r) {
          return e = bt.getPooled(Nu.change, e, t, r), e.type = "change", ce(r), nr(e), e;
        }
        var jr = null, Vr = null;
        function wy(e) {
          No(e);
        }
        function Vo(e) {
          if (Dc(Nn(e))) return e;
        }
        function Ey(e, t) {
          if (e === "change") return t;
        }
        var Fa = !1;
        te && (Fa = Gc("input") && (!document.documentMode || 9 < document.documentMode));
        function Du() {
          jr && (jr.detachEvent("onpropertychange", Iu), Vr = jr = null);
        }
        function Iu(e) {
          if (e.propertyName === "value" && Vo(Vr)) if (e = Pu(Vr, e, ga(e)), q) No(e);
          else {
            q = !0;
            try {
              ee(wy, e);
            } finally {
              q = !1, re();
            }
          }
        }
        function xy(e, t, r) {
          e === "focus" ? (Du(), jr = t, Vr = r, jr.attachEvent("onpropertychange", Iu)) : e === "blur" && Du();
        }
        function _y(e) {
          if (e === "selectionchange" || e === "keyup" || e === "keydown") return Vo(Vr);
        }
        function Cy(e, t) {
          if (e === "click") return Vo(t);
        }
        function Sy(e, t) {
          if (e === "input" || e === "change") return Vo(t);
        }
        var Ty = { eventTypes: Nu, _isInputEventSupported: Fa, extractEvents: function(e, t, r, i) {
          var s = t ? Nn(t) : window, f = s.nodeName && s.nodeName.toLowerCase();
          if (f === "select" || f === "input" && s.type === "file") var m = Ey;
          else if (Ou(s)) if (Fa) m = Sy;
          else {
            m = _y;
            var x = xy;
          }
          else (f = s.nodeName) && f.toLowerCase() === "input" && (s.type === "checkbox" || s.type === "radio") && (m = Cy);
          if (m && (m = m(e, t))) return Pu(m, r, i);
          x && x(e, s, t), e === "blur" && (e = s._wrapperState) && e.controlled && s.type === "number" && la(s, "number", s.value);
        } }, Ur = bt.extend({ view: null, detail: null }), Oy = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
        function Ny(e) {
          var t = this.nativeEvent;
          return t.getModifierState ? t.getModifierState(e) : (e = Oy[e]) ? !!t[e] : !1;
        }
        function $a() {
          return Ny;
        }
        var Ru = 0, Mu = 0, Au = !1, zu = !1, Fr = Ur.extend({ screenX: null, screenY: null, clientX: null, clientY: null, pageX: null, pageY: null, ctrlKey: null, shiftKey: null, altKey: null, metaKey: null, getModifierState: $a, button: null, buttons: null, relatedTarget: function(e) {
          return e.relatedTarget || (e.fromElement === e.srcElement ? e.toElement : e.fromElement);
        }, movementX: function(e) {
          if ("movementX" in e) return e.movementX;
          var t = Ru;
          return Ru = e.screenX, Au ? e.type === "mousemove" ? e.screenX - t : 0 : (Au = !0, 0);
        }, movementY: function(e) {
          if ("movementY" in e) return e.movementY;
          var t = Mu;
          return Mu = e.screenY, zu ? e.type === "mousemove" ? e.screenY - t : 0 : (zu = !0, 0);
        } }), Lu = Fr.extend({ pointerId: null, width: null, height: null, pressure: null, tangentialPressure: null, tiltX: null, tiltY: null, twist: null, pointerType: null, isPrimary: null }), $r = { mouseEnter: { registrationName: "onMouseEnter", dependencies: ["mouseout", "mouseover"] }, mouseLeave: { registrationName: "onMouseLeave", dependencies: ["mouseout", "mouseover"] }, pointerEnter: { registrationName: "onPointerEnter", dependencies: ["pointerout", "pointerover"] }, pointerLeave: { registrationName: "onPointerLeave", dependencies: ["pointerout", "pointerover"] } }, Py = { eventTypes: $r, extractEvents: function(e, t, r, i, s) {
          var f = e === "mouseover" || e === "pointerover", m = e === "mouseout" || e === "pointerout";
          if (f && !(s & 32) && (r.relatedTarget || r.fromElement) || !m && !f) return null;
          if (f = i.window === i ? i : (f = i.ownerDocument) ? f.defaultView || f.parentWindow : window, m) {
            if (m = t, t = (t = r.relatedTarget || r.toElement) ? Ar(t) : null, t !== null) {
              var x = On(t);
              (t !== x || t.tag !== 5 && t.tag !== 6) && (t = null);
            }
          } else m = null;
          if (m === t) return null;
          if (e === "mouseout" || e === "mouseover") var H = Fr, B = $r.mouseLeave, me = $r.mouseEnter, ve = "mouse";
          else (e === "pointerout" || e === "pointerover") && (H = Lu, B = $r.pointerLeave, me = $r.pointerEnter, ve = "pointer");
          if (e = m == null ? f : Nn(m), f = t == null ? f : Nn(t), B = H.getPooled(B, m, r, i), B.type = ve + "leave", B.target = e, B.relatedTarget = f, r = H.getPooled(me, t, r, i), r.type = ve + "enter", r.target = f, r.relatedTarget = e, i = m, ve = t, i && ve) e: {
            for (H = i, me = ve, m = 0, e = H; e; e = qt(e)) m++;
            for (e = 0, t = me; t; t = qt(t)) e++;
            for (; 0 < m - e; ) H = qt(H), m--;
            for (; 0 < e - m; ) me = qt(me), e--;
            for (; m--; ) {
              if (H === me || H === me.alternate) break e;
              H = qt(H), me = qt(me);
            }
            H = null;
          }
          else H = null;
          for (me = H, H = []; i && i !== me && (m = i.alternate, !(m !== null && m === me)); ) H.push(i), i = qt(i);
          for (i = []; ve && ve !== me && (m = ve.alternate, !(m !== null && m === me)); ) i.push(ve), ve = qt(ve);
          for (ve = 0; ve < H.length; ve++) ja(H[ve], "bubbled", B);
          for (ve = i.length; 0 < ve--; ) ja(i[ve], "captured", r);
          return s & 64 ? [B, r] : [B];
        } };
        function Dy(e, t) {
          return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
        }
        var Pn = typeof Object.is == "function" ? Object.is : Dy, Iy = Object.prototype.hasOwnProperty;
        function Hr(e, t) {
          if (Pn(e, t)) return !0;
          if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
          var r = Object.keys(e), i = Object.keys(t);
          if (r.length !== i.length) return !1;
          for (i = 0; i < r.length; i++) if (!Iy.call(t, r[i]) || !Pn(e[r[i]], t[r[i]])) return !1;
          return !0;
        }
        var Ry = te && "documentMode" in document && 11 >= document.documentMode, ju = { select: { phasedRegistrationNames: { bubbled: "onSelect", captured: "onSelectCapture" }, dependencies: "blur contextmenu dragend focus keydown keyup mousedown mouseup selectionchange".split(" ") } }, or = null, Ha = null, Br = null, Ba = !1;
        function Vu(e, t) {
          var r = t.window === t ? t.document : t.nodeType === 9 ? t : t.ownerDocument;
          return Ba || or == null || or !== Oa(r) ? null : (r = or, "selectionStart" in r && Na(r) ? r = { start: r.selectionStart, end: r.selectionEnd } : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = { anchorNode: r.anchorNode, anchorOffset: r.anchorOffset, focusNode: r.focusNode, focusOffset: r.focusOffset }), Br && Hr(Br, r) ? null : (Br = r, e = bt.getPooled(ju.select, Ha, e, t), e.type = "select", e.target = or, nr(e), e));
        }
        var My = { eventTypes: ju, extractEvents: function(e, t, r, i, s, f) {
          if (s = f || (i.window === i ? i.document : i.nodeType === 9 ? i : i.ownerDocument), !(f = !s)) {
            e: {
              s = ha(s), f = L.onSelect;
              for (var m = 0; m < f.length; m++) if (!s.has(f[m])) {
                s = !1;
                break e;
              }
              s = !0;
            }
            f = !s;
          }
          if (f) return null;
          switch (s = t ? Nn(t) : window, e) {
            case "focus":
              (Ou(s) || s.contentEditable === "true") && (or = s, Ha = t, Br = null);
              break;
            case "blur":
              Br = Ha = or = null;
              break;
            case "mousedown":
              Ba = !0;
              break;
            case "contextmenu":
            case "mouseup":
            case "dragend":
              return Ba = !1, Vu(r, i);
            case "selectionchange":
              if (Ry) break;
            case "keydown":
            case "keyup":
              return Vu(r, i);
          }
          return null;
        } }, Ay = bt.extend({ animationName: null, elapsedTime: null, pseudoElement: null }), zy = bt.extend({ clipboardData: function(e) {
          return "clipboardData" in e ? e.clipboardData : window.clipboardData;
        } }), Ly = Ur.extend({ relatedTarget: null });
        function Uo(e) {
          var t = e.keyCode;
          return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
        }
        var jy = { Esc: "Escape", Spacebar: " ", Left: "ArrowLeft", Up: "ArrowUp", Right: "ArrowRight", Down: "ArrowDown", Del: "Delete", Win: "OS", Menu: "ContextMenu", Apps: "ContextMenu", Scroll: "ScrollLock", MozPrintableKey: "Unidentified" }, Vy = { 8: "Backspace", 9: "Tab", 12: "Clear", 13: "Enter", 16: "Shift", 17: "Control", 18: "Alt", 19: "Pause", 20: "CapsLock", 27: "Escape", 32: " ", 33: "PageUp", 34: "PageDown", 35: "End", 36: "Home", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown", 45: "Insert", 46: "Delete", 112: "F1", 113: "F2", 114: "F3", 115: "F4", 116: "F5", 117: "F6", 118: "F7", 119: "F8", 120: "F9", 121: "F10", 122: "F11", 123: "F12", 144: "NumLock", 145: "ScrollLock", 224: "Meta" }, Uy = Ur.extend({ key: function(e) {
          if (e.key) {
            var t = jy[e.key] || e.key;
            if (t !== "Unidentified") return t;
          }
          return e.type === "keypress" ? (e = Uo(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Vy[e.keyCode] || "Unidentified" : "";
        }, location: null, ctrlKey: null, shiftKey: null, altKey: null, metaKey: null, repeat: null, locale: null, getModifierState: $a, charCode: function(e) {
          return e.type === "keypress" ? Uo(e) : 0;
        }, keyCode: function(e) {
          return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
        }, which: function(e) {
          return e.type === "keypress" ? Uo(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
        } }), Fy = Fr.extend({ dataTransfer: null }), $y = Ur.extend({ touches: null, targetTouches: null, changedTouches: null, altKey: null, metaKey: null, ctrlKey: null, shiftKey: null, getModifierState: $a }), Hy = bt.extend({ propertyName: null, elapsedTime: null, pseudoElement: null }), By = Fr.extend({ deltaX: function(e) {
          return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
        }, deltaY: function(e) {
          return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
        }, deltaZ: null, deltaMode: null }), Wy = { eventTypes: iu, extractEvents: function(e, t, r, i) {
          var s = au.get(e);
          if (!s) return null;
          switch (e) {
            case "keypress":
              if (Uo(r) === 0) return null;
            case "keydown":
            case "keyup":
              e = Uy;
              break;
            case "blur":
            case "focus":
              e = Ly;
              break;
            case "click":
              if (r.button === 2) return null;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              e = Fr;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              e = Fy;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              e = $y;
              break;
            case $c:
            case Hc:
            case Bc:
              e = Ay;
              break;
            case Wc:
              e = Hy;
              break;
            case "scroll":
              e = Ur;
              break;
            case "wheel":
              e = By;
              break;
            case "copy":
            case "cut":
            case "paste":
              e = zy;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              e = Lu;
              break;
            default:
              e = bt;
          }
          return t = e.getPooled(s, t, r, i), nr(t), t;
        } };
        if (le) throw Error(c(101));
        le = Array.prototype.slice.call("ResponderEventPlugin SimpleEventPlugin EnterLeaveEventPlugin ChangeEventPlugin SelectEventPlugin BeforeInputEventPlugin".split(" ")), se();
        var qy = zr;
        T = La, O = qy, M = Nn, U({ SimpleEventPlugin: Wy, EnterLeaveEventPlugin: Py, ChangeEventPlugin: Ty, SelectEventPlugin: My, BeforeInputEventPlugin: vy });
        var Wa = [], ir = -1;
        function Fe(e) {
          0 > ir || (e.current = Wa[ir], Wa[ir] = null, ir--);
        }
        function We(e, t) {
          ir++, Wa[ir] = e.current, e.current = t;
        }
        var cn = {}, lt = { current: cn }, pt = { current: !1 }, Dn = cn;
        function ar(e, t) {
          var r = e.type.contextTypes;
          if (!r) return cn;
          var i = e.stateNode;
          if (i && i.__reactInternalMemoizedUnmaskedChildContext === t) return i.__reactInternalMemoizedMaskedChildContext;
          var s = {}, f;
          for (f in r) s[f] = t[f];
          return i && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = t, e.__reactInternalMemoizedMaskedChildContext = s), s;
        }
        function ft(e) {
          return e = e.childContextTypes, e != null;
        }
        function Fo() {
          Fe(pt), Fe(lt);
        }
        function Uu(e, t, r) {
          if (lt.current !== cn) throw Error(c(168));
          We(lt, t), We(pt, r);
        }
        function Fu(e, t, r) {
          var i = e.stateNode;
          if (e = t.childContextTypes, typeof i.getChildContext != "function") return r;
          for (var s in i = i.getChildContext(), i) if (!(s in e)) throw Error(c(108, Bt(t) || "Unknown", s));
          return a({}, r, {}, i);
        }
        function $o(e) {
          return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || cn, Dn = lt.current, We(lt, e), We(pt, pt.current), !0;
        }
        function $u(e, t, r) {
          var i = e.stateNode;
          if (!i) throw Error(c(169));
          r ? (e = Fu(e, t, Dn), i.__reactInternalMemoizedMergedChildContext = e, Fe(pt), Fe(lt), We(lt, e)) : Fe(pt), We(pt, r);
        }
        var Ky = l.unstable_runWithPriority, qa = l.unstable_scheduleCallback, Hu = l.unstable_cancelCallback, Bu = l.unstable_requestPaint, Ka = l.unstable_now, Qy = l.unstable_getCurrentPriorityLevel, Ho = l.unstable_ImmediatePriority, Wu = l.unstable_UserBlockingPriority, qu = l.unstable_NormalPriority, Ku = l.unstable_LowPriority, Qu = l.unstable_IdlePriority, Yu = {}, Yy = l.unstable_shouldYield, Gy = Bu === void 0 ? function() {
        } : Bu, Qt = null, Bo = null, Qa = !1, Gu = Ka(), _t = 1e4 > Gu ? Ka : function() {
          return Ka() - Gu;
        };
        function Wo() {
          switch (Qy()) {
            case Ho:
              return 99;
            case Wu:
              return 98;
            case qu:
              return 97;
            case Ku:
              return 96;
            case Qu:
              return 95;
            default:
              throw Error(c(332));
          }
        }
        function Xu(e) {
          switch (e) {
            case 99:
              return Ho;
            case 98:
              return Wu;
            case 97:
              return qu;
            case 96:
              return Ku;
            case 95:
              return Qu;
            default:
              throw Error(c(332));
          }
        }
        function un(e, t) {
          return e = Xu(e), Ky(e, t);
        }
        function Zu(e, t, r) {
          return e = Xu(e), qa(e, t, r);
        }
        function Ju(e) {
          return Qt === null ? (Qt = [e], Bo = qa(Ho, ed)) : Qt.push(e), Yu;
        }
        function zt() {
          if (Bo !== null) {
            var e = Bo;
            Bo = null, Hu(e);
          }
          ed();
        }
        function ed() {
          if (!Qa && Qt !== null) {
            Qa = !0;
            var e = 0;
            try {
              var t = Qt;
              un(99, function() {
                for (; e < t.length; e++) {
                  var r = t[e];
                  do
                    r = r(!0);
                  while (r !== null);
                }
              }), Qt = null;
            } catch (r) {
              throw Qt !== null && (Qt = Qt.slice(e + 1)), qa(Ho, zt), r;
            } finally {
              Qa = !1;
            }
          }
        }
        function qo(e, t, r) {
          return r /= 10, 1073741821 - (((1073741821 - e + t / 10) / r | 0) + 1) * r;
        }
        function Dt(e, t) {
          if (e && e.defaultProps) for (var r in t = a({}, t), e = e.defaultProps, e) t[r] === void 0 && (t[r] = e[r]);
          return t;
        }
        var Ko = { current: null }, Qo = null, sr = null, Yo = null;
        function Ya() {
          Yo = sr = Qo = null;
        }
        function Ga(e) {
          var t = Ko.current;
          Fe(Ko), e.type._context._currentValue = t;
        }
        function td(e, t) {
          for (; e !== null; ) {
            var r = e.alternate;
            if (e.childExpirationTime < t) e.childExpirationTime = t, r !== null && r.childExpirationTime < t && (r.childExpirationTime = t);
            else if (r !== null && r.childExpirationTime < t) r.childExpirationTime = t;
            else break;
            e = e.return;
          }
        }
        function lr(e, t) {
          Qo = e, Yo = sr = null, e = e.dependencies, e !== null && e.firstContext !== null && (e.expirationTime >= t && (jt = !0), e.firstContext = null);
        }
        function Ct(e, t) {
          if (Yo !== e && t !== !1 && t !== 0) if ((typeof t != "number" || t === 1073741823) && (Yo = e, t = 1073741823), t = { context: e, observedBits: t, next: null }, sr === null) {
            if (Qo === null) throw Error(c(308));
            sr = t, Qo.dependencies = { expirationTime: 0, firstContext: t, responders: null };
          } else sr = sr.next = t;
          return e._currentValue;
        }
        var dn = !1;
        function Xa(e) {
          e.updateQueue = { baseState: e.memoizedState, baseQueue: null, shared: { pending: null }, effects: null };
        }
        function Za(e, t) {
          e = e.updateQueue, t.updateQueue === e && (t.updateQueue = { baseState: e.baseState, baseQueue: e.baseQueue, shared: e.shared, effects: e.effects });
        }
        function pn(e, t) {
          return e = { expirationTime: e, suspenseConfig: t, tag: 0, payload: null, callback: null, next: null }, e.next = e;
        }
        function fn(e, t) {
          if (e = e.updateQueue, e !== null) {
            e = e.shared;
            var r = e.pending;
            r === null ? t.next = t : (t.next = r.next, r.next = t), e.pending = t;
          }
        }
        function nd(e, t) {
          var r = e.alternate;
          r !== null && Za(r, e), e = e.updateQueue, r = e.baseQueue, r === null ? (e.baseQueue = t.next = t, t.next = t) : (t.next = r.next, r.next = t);
        }
        function Wr(e, t, r, i) {
          var s = e.updateQueue;
          dn = !1;
          var f = s.baseQueue, m = s.shared.pending;
          if (m !== null) {
            if (f !== null) {
              var x = f.next;
              f.next = m.next, m.next = x;
            }
            f = m, s.shared.pending = null, x = e.alternate, x !== null && (x = x.updateQueue, x !== null && (x.baseQueue = m));
          }
          if (f !== null) {
            x = f.next;
            var H = s.baseState, B = 0, me = null, ve = null, ze = null;
            if (x !== null) {
              var je = x;
              do {
                if (m = je.expirationTime, m < i) {
                  var Tt = { expirationTime: je.expirationTime, suspenseConfig: je.suspenseConfig, tag: je.tag, payload: je.payload, callback: je.callback, next: null };
                  ze === null ? (ve = ze = Tt, me = H) : ze = ze.next = Tt, m > B && (B = m);
                } else {
                  ze !== null && (ze = ze.next = { expirationTime: 1073741823, suspenseConfig: je.suspenseConfig, tag: je.tag, payload: je.payload, callback: je.callback, next: null }), Yd(m, je.suspenseConfig);
                  e: {
                    var it = e, j = je;
                    switch (m = t, Tt = r, j.tag) {
                      case 1:
                        if (it = j.payload, typeof it == "function") {
                          H = it.call(Tt, H, m);
                          break e;
                        }
                        H = it;
                        break e;
                      case 3:
                        it.effectTag = it.effectTag & -4097 | 64;
                      case 0:
                        if (it = j.payload, m = typeof it == "function" ? it.call(Tt, H, m) : it, m == null) break e;
                        H = a({}, H, m);
                        break e;
                      case 2:
                        dn = !0;
                    }
                  }
                  je.callback !== null && (e.effectTag |= 32, m = s.effects, m === null ? s.effects = [je] : m.push(je));
                }
                if (je = je.next, je === null || je === x) {
                  if (m = s.shared.pending, m === null) break;
                  je = f.next = m.next, m.next = x, s.baseQueue = f = m, s.shared.pending = null;
                }
              } while (!0);
            }
            ze === null ? me = H : ze.next = ve, s.baseState = me, s.baseQueue = ze, Ei(B), e.expirationTime = B, e.memoizedState = H;
          }
        }
        function rd(e, t, r) {
          if (e = t.effects, t.effects = null, e !== null) for (t = 0; t < e.length; t++) {
            var i = e[t], s = i.callback;
            if (s !== null) {
              if (i.callback = null, i = s, s = r, typeof i != "function") throw Error(c(191, i));
              i.call(s);
            }
          }
        }
        var qr = Qe.ReactCurrentBatchConfig, od = new o.Component().refs;
        function Go(e, t, r, i) {
          t = e.memoizedState, r = r(i, t), r = r == null ? t : a({}, t, r), e.memoizedState = r, e.expirationTime === 0 && (e.updateQueue.baseState = r);
        }
        var Xo = { isMounted: function(e) {
          return (e = e._reactInternalFiber) ? On(e) === e : !1;
        }, enqueueSetState: function(e, t, r) {
          e = e._reactInternalFiber;
          var i = Ut(), s = qr.suspense;
          i = Ln(i, e, s), s = pn(i, s), s.payload = t, r != null && (s.callback = r), fn(e, s), yn(e, i);
        }, enqueueReplaceState: function(e, t, r) {
          e = e._reactInternalFiber;
          var i = Ut(), s = qr.suspense;
          i = Ln(i, e, s), s = pn(i, s), s.tag = 1, s.payload = t, r != null && (s.callback = r), fn(e, s), yn(e, i);
        }, enqueueForceUpdate: function(e, t) {
          e = e._reactInternalFiber;
          var r = Ut(), i = qr.suspense;
          r = Ln(r, e, i), i = pn(r, i), i.tag = 2, t != null && (i.callback = t), fn(e, i), yn(e, r);
        } };
        function id(e, t, r, i, s, f, m) {
          return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(i, f, m) : t.prototype && t.prototype.isPureReactComponent ? !Hr(r, i) || !Hr(s, f) : !0;
        }
        function ad(e, t, r) {
          var i = !1, s = cn, f = t.contextType;
          return typeof f == "object" && f ? f = Ct(f) : (s = ft(t) ? Dn : lt.current, i = t.contextTypes, f = (i = i != null) ? ar(e, s) : cn), t = new t(r, f), e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = Xo, e.stateNode = t, t._reactInternalFiber = e, i && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = s, e.__reactInternalMemoizedMaskedChildContext = f), t;
        }
        function sd(e, t, r, i) {
          e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(r, i), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(r, i), t.state !== e && Xo.enqueueReplaceState(t, t.state, null);
        }
        function Ja(e, t, r, i) {
          var s = e.stateNode;
          s.props = r, s.state = e.memoizedState, s.refs = od, Xa(e);
          var f = t.contextType;
          typeof f == "object" && f ? s.context = Ct(f) : (f = ft(t) ? Dn : lt.current, s.context = ar(e, f)), Wr(e, r, s, i), s.state = e.memoizedState, f = t.getDerivedStateFromProps, typeof f == "function" && (Go(e, t, f, r), s.state = e.memoizedState), typeof t.getDerivedStateFromProps == "function" || typeof s.getSnapshotBeforeUpdate == "function" || typeof s.UNSAFE_componentWillMount != "function" && typeof s.componentWillMount != "function" || (t = s.state, typeof s.componentWillMount == "function" && s.componentWillMount(), typeof s.UNSAFE_componentWillMount == "function" && s.UNSAFE_componentWillMount(), t !== s.state && Xo.enqueueReplaceState(s, s.state, null), Wr(e, r, s, i), s.state = e.memoizedState), typeof s.componentDidMount == "function" && (e.effectTag |= 4);
        }
        var Zo = Array.isArray;
        function Kr(e, t, r) {
          if (e = r.ref, e !== null && typeof e != "function" && typeof e != "object") {
            if (r._owner) {
              if (r = r._owner, r) {
                if (r.tag !== 1) throw Error(c(309));
                var i = r.stateNode;
              }
              if (!i) throw Error(c(147, e));
              var s = "" + e;
              return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === s ? t.ref : (t = function(f) {
                var m = i.refs;
                m === od && (m = i.refs = {}), f === null ? delete m[s] : m[s] = f;
              }, t._stringRef = s, t);
            }
            if (typeof e != "string") throw Error(c(284));
            if (!r._owner) throw Error(c(290, e));
          }
          return e;
        }
        function Jo(e, t) {
          if (e.type !== "textarea") throw Error(c(31, Object.prototype.toString.call(t) === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : t, ""));
        }
        function ld(e) {
          function t(j, I) {
            if (e) {
              var Q = j.lastEffect;
              Q === null ? j.firstEffect = j.lastEffect = I : (Q.nextEffect = I, j.lastEffect = I), I.nextEffect = null, I.effectTag = 8;
            }
          }
          function r(j, I) {
            if (!e) return null;
            for (; I !== null; ) t(j, I), I = I.sibling;
            return null;
          }
          function i(j, I) {
            for (j = /* @__PURE__ */ new Map(); I !== null; ) I.key === null ? j.set(I.index, I) : j.set(I.key, I), I = I.sibling;
            return j;
          }
          function s(j, I) {
            return j = Fn(j, I), j.index = 0, j.sibling = null, j;
          }
          function f(j, I, Q) {
            return j.index = Q, e ? (Q = j.alternate, Q === null ? (j.effectTag = 2, I) : (Q = Q.index, Q < I ? (j.effectTag = 2, I) : Q)) : I;
          }
          function m(j) {
            return e && j.alternate === null && (j.effectTag = 2), j;
          }
          function x(j, I, Q, ue) {
            return I === null || I.tag !== 6 ? (I = Rs(Q, j.mode, ue), I.return = j, I) : (I = s(I, Q), I.return = j, I);
          }
          function H(j, I, Q, ue) {
            return I !== null && I.elementType === Q.type ? (ue = s(I, Q.props), ue.ref = Kr(j, I, Q), ue.return = j, ue) : (ue = xi(Q.type, Q.key, Q.props, null, j.mode, ue), ue.ref = Kr(j, I, Q), ue.return = j, ue);
          }
          function B(j, I, Q, ue) {
            return I === null || I.tag !== 4 || I.stateNode.containerInfo !== Q.containerInfo || I.stateNode.implementation !== Q.implementation ? (I = Ms(Q, j.mode, ue), I.return = j, I) : (I = s(I, Q.children || []), I.return = j, I);
          }
          function me(j, I, Q, ue, fe) {
            return I === null || I.tag !== 7 ? (I = bn(Q, j.mode, ue, fe), I.return = j, I) : (I = s(I, Q), I.return = j, I);
          }
          function ve(j, I, Q) {
            if (typeof I == "string" || typeof I == "number") return I = Rs("" + I, j.mode, Q), I.return = j, I;
            if (typeof I == "object" && I) {
              switch (I.$$typeof) {
                case xo:
                  return Q = xi(I.type, I.key, I.props, null, j.mode, Q), Q.ref = Kr(j, null, I), Q.return = j, Q;
                case Xn:
                  return I = Ms(I, j.mode, Q), I.return = j, I;
              }
              if (Zo(I) || xr(I)) return I = bn(I, j.mode, Q, null), I.return = j, I;
              Jo(j, I);
            }
            return null;
          }
          function ze(j, I, Q, ue) {
            var fe = I === null ? null : I.key;
            if (typeof Q == "string" || typeof Q == "number") return fe === null ? x(j, I, "" + Q, ue) : null;
            if (typeof Q == "object" && Q) {
              switch (Q.$$typeof) {
                case xo:
                  return Q.key === fe ? Q.type === Tn ? me(j, I, Q.props.children, ue, fe) : H(j, I, Q, ue) : null;
                case Xn:
                  return Q.key === fe ? B(j, I, Q, ue) : null;
              }
              if (Zo(Q) || xr(Q)) return fe === null ? me(j, I, Q, ue, null) : null;
              Jo(j, Q);
            }
            return null;
          }
          function je(j, I, Q, ue, fe) {
            if (typeof ue == "string" || typeof ue == "number") return j = j.get(Q) || null, x(I, j, "" + ue, fe);
            if (typeof ue == "object" && ue) {
              switch (ue.$$typeof) {
                case xo:
                  return j = j.get(ue.key === null ? Q : ue.key) || null, ue.type === Tn ? me(I, j, ue.props.children, fe, ue.key) : H(I, j, ue, fe);
                case Xn:
                  return j = j.get(ue.key === null ? Q : ue.key) || null, B(I, j, ue, fe);
              }
              if (Zo(ue) || xr(ue)) return j = j.get(Q) || null, me(I, j, ue, fe, null);
              Jo(I, ue);
            }
            return null;
          }
          function Tt(j, I, Q, ue) {
            for (var fe = null, ke = null, Se = I, Le = I = 0, He = null; Se !== null && Le < Q.length; Le++) {
              Se.index > Le ? (He = Se, Se = null) : He = Se.sibling;
              var Me = ze(j, Se, Q[Le], ue);
              if (Me === null) {
                Se === null && (Se = He);
                break;
              }
              e && Se && Me.alternate === null && t(j, Se), I = f(Me, I, Le), ke === null ? fe = Me : ke.sibling = Me, ke = Me, Se = He;
            }
            if (Le === Q.length) return r(j, Se), fe;
            if (Se === null) {
              for (; Le < Q.length; Le++) Se = ve(j, Q[Le], ue), Se !== null && (I = f(Se, I, Le), ke === null ? fe = Se : ke.sibling = Se, ke = Se);
              return fe;
            }
            for (Se = i(j, Se); Le < Q.length; Le++) He = je(Se, j, Le, Q[Le], ue), He !== null && (e && He.alternate !== null && Se.delete(He.key === null ? Le : He.key), I = f(He, I, Le), ke === null ? fe = He : ke.sibling = He, ke = He);
            return e && Se.forEach(function(vn) {
              return t(j, vn);
            }), fe;
          }
          function it(j, I, Q, ue) {
            var fe = xr(Q);
            if (typeof fe != "function") throw Error(c(150));
            if (Q = fe.call(Q), Q == null) throw Error(c(151));
            for (var ke = fe = null, Se = I, Le = I = 0, He = null, Me = Q.next(); Se !== null && !Me.done; Le++, Me = Q.next()) {
              Se.index > Le ? (He = Se, Se = null) : He = Se.sibling;
              var vn = ze(j, Se, Me.value, ue);
              if (vn === null) {
                Se === null && (Se = He);
                break;
              }
              e && Se && vn.alternate === null && t(j, Se), I = f(vn, I, Le), ke === null ? fe = vn : ke.sibling = vn, ke = vn, Se = He;
            }
            if (Me.done) return r(j, Se), fe;
            if (Se === null) {
              for (; !Me.done; Le++, Me = Q.next()) Me = ve(j, Me.value, ue), Me !== null && (I = f(Me, I, Le), ke === null ? fe = Me : ke.sibling = Me, ke = Me);
              return fe;
            }
            for (Se = i(j, Se); !Me.done; Le++, Me = Q.next()) Me = je(Se, j, Le, Me.value, ue), Me !== null && (e && Me.alternate !== null && Se.delete(Me.key === null ? Le : Me.key), I = f(Me, I, Le), ke === null ? fe = Me : ke.sibling = Me, ke = Me);
            return e && Se.forEach(function(Ob) {
              return t(j, Ob);
            }), fe;
          }
          return function(j, I, Q, ue) {
            var fe = typeof Q == "object" && !!Q && Q.type === Tn && Q.key === null;
            fe && (Q = Q.props.children);
            var ke = typeof Q == "object" && !!Q;
            if (ke) switch (Q.$$typeof) {
              case xo:
                e: {
                  for (ke = Q.key, fe = I; fe !== null; ) {
                    if (fe.key === ke) {
                      switch (fe.tag) {
                        case 7:
                          if (Q.type === Tn) {
                            r(j, fe.sibling), I = s(fe, Q.props.children), I.return = j, j = I;
                            break e;
                          }
                          break;
                        default:
                          if (fe.elementType === Q.type) {
                            r(j, fe.sibling), I = s(fe, Q.props), I.ref = Kr(j, fe, Q), I.return = j, j = I;
                            break e;
                          }
                      }
                      r(j, fe);
                      break;
                    } else t(j, fe);
                    fe = fe.sibling;
                  }
                  Q.type === Tn ? (I = bn(Q.props.children, j.mode, ue, Q.key), I.return = j, j = I) : (ue = xi(Q.type, Q.key, Q.props, null, j.mode, ue), ue.ref = Kr(j, I, Q), ue.return = j, j = ue);
                }
                return m(j);
              case Xn:
                e: {
                  for (fe = Q.key; I !== null; ) {
                    if (I.key === fe) if (I.tag === 4 && I.stateNode.containerInfo === Q.containerInfo && I.stateNode.implementation === Q.implementation) {
                      r(j, I.sibling), I = s(I, Q.children || []), I.return = j, j = I;
                      break e;
                    } else {
                      r(j, I);
                      break;
                    }
                    else t(j, I);
                    I = I.sibling;
                  }
                  I = Ms(Q, j.mode, ue), I.return = j, j = I;
                }
                return m(j);
            }
            if (typeof Q == "string" || typeof Q == "number") return Q = "" + Q, I !== null && I.tag === 6 ? (r(j, I.sibling), I = s(I, Q), I.return = j, j = I) : (r(j, I), I = Rs(Q, j.mode, ue), I.return = j, j = I), m(j);
            if (Zo(Q)) return Tt(j, I, Q, ue);
            if (xr(Q)) return it(j, I, Q, ue);
            if (ke && Jo(j, Q), Q === void 0 && !fe) switch (j.tag) {
              case 1:
              case 0:
                throw j = j.type, Error(c(152, j.displayName || j.name || "Component"));
            }
            return r(j, I);
          };
        }
        var cr = ld(!0), es = ld(!1), Qr = {}, Lt = { current: Qr }, Yr = { current: Qr }, Gr = { current: Qr };
        function In(e) {
          if (e === Qr) throw Error(c(174));
          return e;
        }
        function ts(e, t) {
          switch (We(Gr, t), We(Yr, e), We(Lt, Qr), e = t.nodeType, e) {
            case 9:
            case 11:
              t = (t = t.documentElement) ? t.namespaceURI : da(null, "");
              break;
            default:
              e = e === 8 ? t.parentNode : t, t = e.namespaceURI || null, e = e.tagName, t = da(t, e);
          }
          Fe(Lt), We(Lt, t);
        }
        function ur() {
          Fe(Lt), Fe(Yr), Fe(Gr);
        }
        function cd(e) {
          In(Gr.current);
          var t = In(Lt.current), r = da(t, e.type);
          t !== r && (We(Yr, e), We(Lt, r));
        }
        function ns(e) {
          Yr.current === e && (Fe(Lt), Fe(Yr));
        }
        var Be = { current: 0 };
        function ei(e) {
          for (var t = e; t !== null; ) {
            if (t.tag === 13) {
              var r = t.memoizedState;
              if (r !== null && (r = r.dehydrated, r === null || r.data === Pa || r.data === Da)) return t;
            } else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
              if (t.effectTag & 64) return t;
            } else if (t.child !== null) {
              t.child.return = t, t = t.child;
              continue;
            }
            if (t === e) break;
            for (; t.sibling === null; ) {
              if (t.return === null || t.return === e) return null;
              t = t.return;
            }
            t.sibling.return = t.return, t = t.sibling;
          }
          return null;
        }
        function rs(e, t) {
          return { responder: e, props: t };
        }
        var ti = Qe.ReactCurrentDispatcher, St = Qe.ReactCurrentBatchConfig, hn = 0, Je = null, ct = null, ut = null, ni = !1;
        function vt() {
          throw Error(c(321));
        }
        function os(e, t) {
          if (t === null) return !1;
          for (var r = 0; r < t.length && r < e.length; r++) if (!Pn(e[r], t[r])) return !1;
          return !0;
        }
        function is(e, t, r, i, s, f) {
          if (hn = f, Je = t, t.memoizedState = null, t.updateQueue = null, t.expirationTime = 0, ti.current = e === null || e.memoizedState === null ? Xy : Zy, e = r(i, s), t.expirationTime === hn) {
            f = 0;
            do {
              if (t.expirationTime = 0, !(25 > f)) throw Error(c(301));
              f += 1, ut = ct = null, t.updateQueue = null, ti.current = Jy, e = r(i, s);
            } while (t.expirationTime === hn);
          }
          if (ti.current = si, t = ct !== null && ct.next !== null, hn = 0, ut = ct = Je = null, ni = !1, t) throw Error(c(300));
          return e;
        }
        function dr() {
          var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
          return ut === null ? Je.memoizedState = ut = e : ut = ut.next = e, ut;
        }
        function pr() {
          if (ct === null) {
            var e = Je.alternate;
            e = e === null ? null : e.memoizedState;
          } else e = ct.next;
          var t = ut === null ? Je.memoizedState : ut.next;
          if (t !== null) ut = t, ct = e;
          else {
            if (e === null) throw Error(c(310));
            ct = e, e = { memoizedState: ct.memoizedState, baseState: ct.baseState, baseQueue: ct.baseQueue, queue: ct.queue, next: null }, ut === null ? Je.memoizedState = ut = e : ut = ut.next = e;
          }
          return ut;
        }
        function Rn(e, t) {
          return typeof t == "function" ? t(e) : t;
        }
        function ri(e) {
          var t = pr(), r = t.queue;
          if (r === null) throw Error(c(311));
          r.lastRenderedReducer = e;
          var i = ct, s = i.baseQueue, f = r.pending;
          if (f !== null) {
            if (s !== null) {
              var m = s.next;
              s.next = f.next, f.next = m;
            }
            i.baseQueue = s = f, r.pending = null;
          }
          if (s !== null) {
            s = s.next, i = i.baseState;
            var x = m = f = null, H = s;
            do {
              var B = H.expirationTime;
              if (B < hn) {
                var me = { expirationTime: H.expirationTime, suspenseConfig: H.suspenseConfig, action: H.action, eagerReducer: H.eagerReducer, eagerState: H.eagerState, next: null };
                x === null ? (m = x = me, f = i) : x = x.next = me, B > Je.expirationTime && (Je.expirationTime = B, Ei(B));
              } else x !== null && (x = x.next = { expirationTime: 1073741823, suspenseConfig: H.suspenseConfig, action: H.action, eagerReducer: H.eagerReducer, eagerState: H.eagerState, next: null }), Yd(B, H.suspenseConfig), i = H.eagerReducer === e ? H.eagerState : e(i, H.action);
              H = H.next;
            } while (H !== null && H !== s);
            x === null ? f = i : x.next = m, Pn(i, t.memoizedState) || (jt = !0), t.memoizedState = i, t.baseState = f, t.baseQueue = x, r.lastRenderedState = i;
          }
          return [t.memoizedState, r.dispatch];
        }
        function oi(e) {
          var t = pr(), r = t.queue;
          if (r === null) throw Error(c(311));
          r.lastRenderedReducer = e;
          var i = r.dispatch, s = r.pending, f = t.memoizedState;
          if (s !== null) {
            r.pending = null;
            var m = s = s.next;
            do
              f = e(f, m.action), m = m.next;
            while (m !== s);
            Pn(f, t.memoizedState) || (jt = !0), t.memoizedState = f, t.baseQueue === null && (t.baseState = f), r.lastRenderedState = f;
          }
          return [f, i];
        }
        function as(e) {
          var t = dr();
          return typeof e == "function" && (e = e()), t.memoizedState = t.baseState = e, e = t.queue = { pending: null, dispatch: null, lastRenderedReducer: Rn, lastRenderedState: e }, e = e.dispatch = yd.bind(null, Je, e), [t.memoizedState, e];
        }
        function ss(e, t, r, i) {
          return e = { tag: e, create: t, destroy: r, deps: i, next: null }, t = Je.updateQueue, t === null ? (t = { lastEffect: null }, Je.updateQueue = t, t.lastEffect = e.next = e) : (r = t.lastEffect, r === null ? t.lastEffect = e.next = e : (i = r.next, r.next = e, e.next = i, t.lastEffect = e)), e;
        }
        function ud() {
          return pr().memoizedState;
        }
        function ls(e, t, r, i) {
          var s = dr();
          Je.effectTag |= e, s.memoizedState = ss(1 | t, r, void 0, i === void 0 ? null : i);
        }
        function cs(e, t, r, i) {
          var s = pr();
          i = i === void 0 ? null : i;
          var f = void 0;
          if (ct !== null) {
            var m = ct.memoizedState;
            if (f = m.destroy, i !== null && os(i, m.deps)) {
              ss(t, r, f, i);
              return;
            }
          }
          Je.effectTag |= e, s.memoizedState = ss(1 | t, r, f, i);
        }
        function dd(e, t) {
          return ls(516, 4, e, t);
        }
        function ii(e, t) {
          return cs(516, 4, e, t);
        }
        function pd(e, t) {
          return cs(4, 2, e, t);
        }
        function fd(e, t) {
          if (typeof t == "function") return e = e(), t(e), function() {
            t(null);
          };
          if (t != null) return e = e(), t.current = e, function() {
            t.current = null;
          };
        }
        function hd(e, t, r) {
          return r = r == null ? null : r.concat([e]), cs(4, 2, fd.bind(null, t, e), r);
        }
        function us() {
        }
        function md(e, t) {
          return dr().memoizedState = [e, t === void 0 ? null : t], e;
        }
        function ai(e, t) {
          var r = pr();
          t = t === void 0 ? null : t;
          var i = r.memoizedState;
          return i !== null && t !== null && os(t, i[1]) ? i[0] : (r.memoizedState = [e, t], e);
        }
        function gd(e, t) {
          var r = pr();
          t = t === void 0 ? null : t;
          var i = r.memoizedState;
          return i !== null && t !== null && os(t, i[1]) ? i[0] : (e = e(), r.memoizedState = [e, t], e);
        }
        function ds(e, t, r) {
          var i = Wo();
          un(98 > i ? 98 : i, function() {
            e(!0);
          }), un(97 < i ? 97 : i, function() {
            var s = St.suspense;
            St.suspense = t === void 0 ? null : t;
            try {
              e(!1), r();
            } finally {
              St.suspense = s;
            }
          });
        }
        function yd(e, t, r) {
          var i = Ut(), s = qr.suspense;
          i = Ln(i, e, s), s = { expirationTime: i, suspenseConfig: s, action: r, eagerReducer: null, eagerState: null, next: null };
          var f = t.pending;
          if (f === null ? s.next = s : (s.next = f.next, f.next = s), t.pending = s, f = e.alternate, e === Je || f !== null && f === Je) ni = !0, s.expirationTime = hn, Je.expirationTime = hn;
          else {
            if (e.expirationTime === 0 && (f === null || f.expirationTime === 0) && (f = t.lastRenderedReducer, f !== null)) try {
              var m = t.lastRenderedState, x = f(m, r);
              if (s.eagerReducer = f, s.eagerState = x, Pn(x, m)) return;
            } catch {
            }
            yn(e, i);
          }
        }
        var si = { readContext: Ct, useCallback: vt, useContext: vt, useEffect: vt, useImperativeHandle: vt, useLayoutEffect: vt, useMemo: vt, useReducer: vt, useRef: vt, useState: vt, useDebugValue: vt, useResponder: vt, useDeferredValue: vt, useTransition: vt }, Xy = { readContext: Ct, useCallback: md, useContext: Ct, useEffect: dd, useImperativeHandle: function(e, t, r) {
          return r = r == null ? null : r.concat([e]), ls(4, 2, fd.bind(null, t, e), r);
        }, useLayoutEffect: function(e, t) {
          return ls(4, 2, e, t);
        }, useMemo: function(e, t) {
          var r = dr();
          return t = t === void 0 ? null : t, e = e(), r.memoizedState = [e, t], e;
        }, useReducer: function(e, t, r) {
          var i = dr();
          return t = r === void 0 ? t : r(t), i.memoizedState = i.baseState = t, e = i.queue = { pending: null, dispatch: null, lastRenderedReducer: e, lastRenderedState: t }, e = e.dispatch = yd.bind(null, Je, e), [i.memoizedState, e];
        }, useRef: function(e) {
          var t = dr();
          return e = { current: e }, t.memoizedState = e;
        }, useState: as, useDebugValue: us, useResponder: rs, useDeferredValue: function(e, t) {
          var r = as(e), i = r[0], s = r[1];
          return dd(function() {
            var f = St.suspense;
            St.suspense = t === void 0 ? null : t;
            try {
              s(e);
            } finally {
              St.suspense = f;
            }
          }, [e, t]), i;
        }, useTransition: function(e) {
          var t = as(!1), r = t[0];
          return t = t[1], [md(ds.bind(null, t, e), [t, e]), r];
        } }, Zy = { readContext: Ct, useCallback: ai, useContext: Ct, useEffect: ii, useImperativeHandle: hd, useLayoutEffect: pd, useMemo: gd, useReducer: ri, useRef: ud, useState: function() {
          return ri(Rn);
        }, useDebugValue: us, useResponder: rs, useDeferredValue: function(e, t) {
          var r = ri(Rn), i = r[0], s = r[1];
          return ii(function() {
            var f = St.suspense;
            St.suspense = t === void 0 ? null : t;
            try {
              s(e);
            } finally {
              St.suspense = f;
            }
          }, [e, t]), i;
        }, useTransition: function(e) {
          var t = ri(Rn), r = t[0];
          return t = t[1], [ai(ds.bind(null, t, e), [t, e]), r];
        } }, Jy = { readContext: Ct, useCallback: ai, useContext: Ct, useEffect: ii, useImperativeHandle: hd, useLayoutEffect: pd, useMemo: gd, useReducer: oi, useRef: ud, useState: function() {
          return oi(Rn);
        }, useDebugValue: us, useResponder: rs, useDeferredValue: function(e, t) {
          var r = oi(Rn), i = r[0], s = r[1];
          return ii(function() {
            var f = St.suspense;
            St.suspense = t === void 0 ? null : t;
            try {
              s(e);
            } finally {
              St.suspense = f;
            }
          }, [e, t]), i;
        }, useTransition: function(e) {
          var t = oi(Rn), r = t[0];
          return t = t[1], [ai(ds.bind(null, t, e), [t, e]), r];
        } }, Yt = null, mn = null, Mn = !1;
        function bd(e, t) {
          var r = Ft(5, null, null, 0);
          r.elementType = "DELETED", r.type = "DELETED", r.stateNode = t, r.return = e, r.effectTag = 8, e.lastEffect === null ? e.firstEffect = e.lastEffect = r : (e.lastEffect.nextEffect = r, e.lastEffect = r);
        }
        function vd(e, t) {
          switch (e.tag) {
            case 5:
              var r = e.type;
              return t = t.nodeType !== 1 || r.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t === null ? !1 : (e.stateNode = t, !0);
            case 6:
              return t = e.pendingProps === "" || t.nodeType !== 3 ? null : t, t === null ? !1 : (e.stateNode = t, !0);
            case 13:
              return !1;
            default:
              return !1;
          }
        }
        function ps(e) {
          if (Mn) {
            var t = mn;
            if (t) {
              var r = t;
              if (!vd(e, t)) {
                if (t = tr(r.nextSibling), !t || !vd(e, t)) {
                  e.effectTag = e.effectTag & -1025 | 2, Mn = !1, Yt = e;
                  return;
                }
                bd(Yt, r);
              }
              Yt = e, mn = tr(t.firstChild);
            } else e.effectTag = e.effectTag & -1025 | 2, Mn = !1, Yt = e;
          }
        }
        function kd(e) {
          for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13; ) e = e.return;
          Yt = e;
        }
        function li(e) {
          if (e !== Yt) return !1;
          if (!Mn) return kd(e), Mn = !0, !1;
          var t = e.type;
          if (e.tag !== 5 || t !== "head" && t !== "body" && !Ma(t, e.memoizedProps)) for (t = mn; t; ) bd(e, t), t = tr(t.nextSibling);
          if (kd(e), e.tag === 13) {
            if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(c(317));
            e: {
              for (e = e.nextSibling, t = 0; e; ) {
                if (e.nodeType === 8) {
                  var r = e.data;
                  if (r === gu) {
                    if (t === 0) {
                      mn = tr(e.nextSibling);
                      break e;
                    }
                    t--;
                  } else r !== mu && r !== Da && r !== Pa || t++;
                }
                e = e.nextSibling;
              }
              mn = null;
            }
          } else mn = Yt ? tr(e.stateNode.nextSibling) : null;
          return !0;
        }
        function fs() {
          mn = Yt = null, Mn = !1;
        }
        var eb = Qe.ReactCurrentOwner, jt = !1;
        function kt(e, t, r, i) {
          t.child = e === null ? es(t, null, r, i) : cr(t, e.child, r, i);
        }
        function wd(e, t, r, i, s) {
          r = r.render;
          var f = t.ref;
          return lr(t, s), i = is(e, t, r, i, f, s), e !== null && !jt ? (t.updateQueue = e.updateQueue, t.effectTag &= -517, e.expirationTime <= s && (e.expirationTime = 0), Gt(e, t, s)) : (t.effectTag |= 1, kt(e, t, i, s), t.child);
        }
        function Ed(e, t, r, i, s, f) {
          if (e === null) {
            var m = r.type;
            return typeof m == "function" && !Is(m) && m.defaultProps === void 0 && r.compare === null && r.defaultProps === void 0 ? (t.tag = 15, t.type = m, xd(e, t, m, i, s, f)) : (e = xi(r.type, null, i, null, t.mode, f), e.ref = t.ref, e.return = t, t.child = e);
          }
          return m = e.child, s < f && (s = m.memoizedProps, r = r.compare, r = r === null ? Hr : r, r(s, i) && e.ref === t.ref) ? Gt(e, t, f) : (t.effectTag |= 1, e = Fn(m, i), e.ref = t.ref, e.return = t, t.child = e);
        }
        function xd(e, t, r, i, s, f) {
          return e !== null && Hr(e.memoizedProps, i) && e.ref === t.ref && (jt = !1, s < f) ? (t.expirationTime = e.expirationTime, Gt(e, t, f)) : hs(e, t, r, i, f);
        }
        function _d(e, t) {
          var r = t.ref;
          (e === null && r !== null || e !== null && e.ref !== r) && (t.effectTag |= 128);
        }
        function hs(e, t, r, i, s) {
          var f = ft(r) ? Dn : lt.current;
          return f = ar(t, f), lr(t, s), r = is(e, t, r, i, f, s), e !== null && !jt ? (t.updateQueue = e.updateQueue, t.effectTag &= -517, e.expirationTime <= s && (e.expirationTime = 0), Gt(e, t, s)) : (t.effectTag |= 1, kt(e, t, r, s), t.child);
        }
        function Cd(e, t, r, i, s) {
          if (ft(r)) {
            var f = !0;
            $o(t);
          } else f = !1;
          if (lr(t, s), t.stateNode === null) e !== null && (e.alternate = null, t.alternate = null, t.effectTag |= 2), ad(t, r, i), Ja(t, r, i, s), i = !0;
          else if (e === null) {
            var m = t.stateNode, x = t.memoizedProps;
            m.props = x;
            var H = m.context, B = r.contextType;
            typeof B == "object" && B ? B = Ct(B) : (B = ft(r) ? Dn : lt.current, B = ar(t, B));
            var me = r.getDerivedStateFromProps, ve = typeof me == "function" || typeof m.getSnapshotBeforeUpdate == "function";
            ve || typeof m.UNSAFE_componentWillReceiveProps != "function" && typeof m.componentWillReceiveProps != "function" || (x !== i || H !== B) && sd(t, m, i, B), dn = !1;
            var ze = t.memoizedState;
            m.state = ze, Wr(t, i, m, s), H = t.memoizedState, x !== i || ze !== H || pt.current || dn ? (typeof me == "function" && (Go(t, r, me, i), H = t.memoizedState), (x = dn || id(t, r, x, i, ze, H, B)) ? (ve || typeof m.UNSAFE_componentWillMount != "function" && typeof m.componentWillMount != "function" || (typeof m.componentWillMount == "function" && m.componentWillMount(), typeof m.UNSAFE_componentWillMount == "function" && m.UNSAFE_componentWillMount()), typeof m.componentDidMount == "function" && (t.effectTag |= 4)) : (typeof m.componentDidMount == "function" && (t.effectTag |= 4), t.memoizedProps = i, t.memoizedState = H), m.props = i, m.state = H, m.context = B, i = x) : (typeof m.componentDidMount == "function" && (t.effectTag |= 4), i = !1);
          } else m = t.stateNode, Za(e, t), x = t.memoizedProps, m.props = t.type === t.elementType ? x : Dt(t.type, x), H = m.context, B = r.contextType, typeof B == "object" && B ? B = Ct(B) : (B = ft(r) ? Dn : lt.current, B = ar(t, B)), me = r.getDerivedStateFromProps, (ve = typeof me == "function" || typeof m.getSnapshotBeforeUpdate == "function") || typeof m.UNSAFE_componentWillReceiveProps != "function" && typeof m.componentWillReceiveProps != "function" || (x !== i || H !== B) && sd(t, m, i, B), dn = !1, H = t.memoizedState, m.state = H, Wr(t, i, m, s), ze = t.memoizedState, x !== i || H !== ze || pt.current || dn ? (typeof me == "function" && (Go(t, r, me, i), ze = t.memoizedState), (me = dn || id(t, r, x, i, H, ze, B)) ? (ve || typeof m.UNSAFE_componentWillUpdate != "function" && typeof m.componentWillUpdate != "function" || (typeof m.componentWillUpdate == "function" && m.componentWillUpdate(i, ze, B), typeof m.UNSAFE_componentWillUpdate == "function" && m.UNSAFE_componentWillUpdate(i, ze, B)), typeof m.componentDidUpdate == "function" && (t.effectTag |= 4), typeof m.getSnapshotBeforeUpdate == "function" && (t.effectTag |= 256)) : (typeof m.componentDidUpdate != "function" || x === e.memoizedProps && H === e.memoizedState || (t.effectTag |= 4), typeof m.getSnapshotBeforeUpdate != "function" || x === e.memoizedProps && H === e.memoizedState || (t.effectTag |= 256), t.memoizedProps = i, t.memoizedState = ze), m.props = i, m.state = ze, m.context = B, i = me) : (typeof m.componentDidUpdate != "function" || x === e.memoizedProps && H === e.memoizedState || (t.effectTag |= 4), typeof m.getSnapshotBeforeUpdate != "function" || x === e.memoizedProps && H === e.memoizedState || (t.effectTag |= 256), i = !1);
          return ms(e, t, r, i, f, s);
        }
        function ms(e, t, r, i, s, f) {
          _d(e, t);
          var m = (t.effectTag & 64) != 0;
          if (!i && !m) return s && $u(t, r, !1), Gt(e, t, f);
          i = t.stateNode, eb.current = t;
          var x = m && typeof r.getDerivedStateFromError != "function" ? null : i.render();
          return t.effectTag |= 1, e !== null && m ? (t.child = cr(t, e.child, null, f), t.child = cr(t, null, x, f)) : kt(e, t, x, f), t.memoizedState = i.state, s && $u(t, r, !0), t.child;
        }
        function Sd(e) {
          var t = e.stateNode;
          t.pendingContext ? Uu(e, t.pendingContext, t.pendingContext !== t.context) : t.context && Uu(e, t.context, !1), ts(e, t.containerInfo);
        }
        var gs = { dehydrated: null, retryTime: 0 };
        function Td(e, t, r) {
          var i = t.mode, s = t.pendingProps, f = Be.current, m = !1, x;
          if ((x = (t.effectTag & 64) != 0) || (x = (f & 2) != 0 && (e === null || e.memoizedState !== null)), x ? (m = !0, t.effectTag &= -65) : e !== null && e.memoizedState === null || s.fallback === void 0 || s.unstable_avoidThisFallback === !0 || (f |= 1), We(Be, f & 1), e === null) {
            if (s.fallback !== void 0 && ps(t), m) {
              if (m = s.fallback, s = bn(null, i, 0, null), s.return = t, !(t.mode & 2)) for (e = t.memoizedState === null ? t.child : t.child.child, s.child = e; e !== null; ) e.return = s, e = e.sibling;
              return r = bn(m, i, r, null), r.return = t, s.sibling = r, t.memoizedState = gs, t.child = s, r;
            }
            return i = s.children, t.memoizedState = null, t.child = es(t, null, i, r);
          }
          if (e.memoizedState !== null) {
            if (e = e.child, i = e.sibling, m) {
              if (s = s.fallback, r = Fn(e, e.pendingProps), r.return = t, !(t.mode & 2) && (m = t.memoizedState === null ? t.child : t.child.child, m !== e.child)) for (r.child = m; m !== null; ) m.return = r, m = m.sibling;
              return i = Fn(i, s), i.return = t, r.sibling = i, r.childExpirationTime = 0, t.memoizedState = gs, t.child = r, i;
            }
            return r = cr(t, e.child, s.children, r), t.memoizedState = null, t.child = r;
          }
          if (e = e.child, m) {
            if (m = s.fallback, s = bn(null, i, 0, null), s.return = t, s.child = e, e !== null && (e.return = s), !(t.mode & 2)) for (e = t.memoizedState === null ? t.child : t.child.child, s.child = e; e !== null; ) e.return = s, e = e.sibling;
            return r = bn(m, i, r, null), r.return = t, s.sibling = r, r.effectTag |= 2, s.childExpirationTime = 0, t.memoizedState = gs, t.child = s, r;
          }
          return t.memoizedState = null, t.child = cr(t, e, s.children, r);
        }
        function Od(e, t) {
          e.expirationTime < t && (e.expirationTime = t);
          var r = e.alternate;
          r !== null && r.expirationTime < t && (r.expirationTime = t), td(e.return, t);
        }
        function ys(e, t, r, i, s, f) {
          var m = e.memoizedState;
          m === null ? e.memoizedState = { isBackwards: t, rendering: null, renderingStartTime: 0, last: i, tail: r, tailExpiration: 0, tailMode: s, lastEffect: f } : (m.isBackwards = t, m.rendering = null, m.renderingStartTime = 0, m.last = i, m.tail = r, m.tailExpiration = 0, m.tailMode = s, m.lastEffect = f);
        }
        function Nd(e, t, r) {
          var i = t.pendingProps, s = i.revealOrder, f = i.tail;
          if (kt(e, t, i.children, r), i = Be.current, i & 2) i = i & 1 | 2, t.effectTag |= 64;
          else {
            if (e !== null && e.effectTag & 64) e: for (e = t.child; e !== null; ) {
              if (e.tag === 13) e.memoizedState !== null && Od(e, r);
              else if (e.tag === 19) Od(e, r);
              else if (e.child !== null) {
                e.child.return = e, e = e.child;
                continue;
              }
              if (e === t) break e;
              for (; e.sibling === null; ) {
                if (e.return === null || e.return === t) break e;
                e = e.return;
              }
              e.sibling.return = e.return, e = e.sibling;
            }
            i &= 1;
          }
          if (We(Be, i), !(t.mode & 2)) t.memoizedState = null;
          else switch (s) {
            case "forwards":
              for (r = t.child, s = null; r !== null; ) e = r.alternate, e !== null && ei(e) === null && (s = r), r = r.sibling;
              r = s, r === null ? (s = t.child, t.child = null) : (s = r.sibling, r.sibling = null), ys(t, !1, s, r, f, t.lastEffect);
              break;
            case "backwards":
              for (r = null, s = t.child, t.child = null; s !== null; ) {
                if (e = s.alternate, e !== null && ei(e) === null) {
                  t.child = s;
                  break;
                }
                e = s.sibling, s.sibling = r, r = s, s = e;
              }
              ys(t, !0, r, null, f, t.lastEffect);
              break;
            case "together":
              ys(t, !1, null, null, void 0, t.lastEffect);
              break;
            default:
              t.memoizedState = null;
          }
          return t.child;
        }
        function Gt(e, t, r) {
          e !== null && (t.dependencies = e.dependencies);
          var i = t.expirationTime;
          if (i !== 0 && Ei(i), t.childExpirationTime < r) return null;
          if (e !== null && t.child !== e.child) throw Error(c(153));
          if (t.child !== null) {
            for (e = t.child, r = Fn(e, e.pendingProps), t.child = r, r.return = t; e.sibling !== null; ) e = e.sibling, r = r.sibling = Fn(e, e.pendingProps), r.return = t;
            r.sibling = null;
          }
          return t.child;
        }
        var tb = function(e, t) {
          for (var r = t.child; r !== null; ) {
            if (r.tag === 5 || r.tag === 6) e.appendChild(r.stateNode);
            else if (r.tag !== 4 && r.child !== null) {
              r.child.return = r, r = r.child;
              continue;
            }
            if (r === t) break;
            for (; r.sibling === null; ) {
              if (r.return === null || r.return === t) return;
              r = r.return;
            }
            r.sibling.return = r.return, r = r.sibling;
          }
        }, nb = function(e, t, r, i, s) {
          var f = e.memoizedProps;
          if (f !== i) {
            var m = t.stateNode;
            switch (In(Lt.current), e = null, r) {
              case "input":
                f = aa(m, f), i = aa(m, i), e = [];
                break;
              case "option":
                f = ca(m, f), i = ca(m, i), e = [];
                break;
              case "select":
                f = a({}, f, { value: void 0 }), i = a({}, i, { value: void 0 }), e = [];
                break;
              case "textarea":
                f = ua(m, f), i = ua(m, i), e = [];
                break;
              default:
                typeof f.onClick != "function" && typeof i.onClick == "function" && (m.onclick = Mo);
            }
            Sa(r, i);
            var x, H;
            for (x in r = null, f) if (!i.hasOwnProperty(x) && f.hasOwnProperty(x) && f[x] != null) if (x === "style") for (H in m = f[x], m) m.hasOwnProperty(H) && (r || (r = {}), r[H] = "");
            else x !== "dangerouslySetInnerHTML" && x !== "children" && x !== "suppressContentEditableWarning" && x !== "suppressHydrationWarning" && x !== "autoFocus" && (Ee.hasOwnProperty(x) ? e || (e = []) : (e || (e = [])).push(x, null));
            for (x in i) {
              var B = i[x];
              if (m = f == null ? void 0 : f[x], i.hasOwnProperty(x) && B !== m && (B != null || m != null)) if (x === "style") if (m) {
                for (H in m) !m.hasOwnProperty(H) || B && B.hasOwnProperty(H) || (r || (r = {}), r[H] = "");
                for (H in B) B.hasOwnProperty(H) && m[H] !== B[H] && (r || (r = {}), r[H] = B[H]);
              } else r || (e || (e = []), e.push(x, r)), r = B;
              else x === "dangerouslySetInnerHTML" ? (B = B ? B.__html : void 0, m = m ? m.__html : void 0, B != null && m !== B && (e || (e = [])).push(x, B)) : x === "children" ? m === B || typeof B != "string" && typeof B != "number" || (e || (e = [])).push(x, "" + B) : x !== "suppressContentEditableWarning" && x !== "suppressHydrationWarning" && (Ee.hasOwnProperty(x) ? (B != null && Wt(s, x), e || m === B || (e = [])) : (e || (e = [])).push(x, B));
            }
            r && (e || (e = [])).push("style", r), s = e, (t.updateQueue = s) && (t.effectTag |= 4);
          }
        }, rb = function(e, t, r, i) {
          r !== i && (t.effectTag |= 4);
        };
        function ci(e, t) {
          switch (e.tailMode) {
            case "hidden":
              t = e.tail;
              for (var r = null; t !== null; ) t.alternate !== null && (r = t), t = t.sibling;
              r === null ? e.tail = null : r.sibling = null;
              break;
            case "collapsed":
              r = e.tail;
              for (var i = null; r !== null; ) r.alternate !== null && (i = r), r = r.sibling;
              i === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : i.sibling = null;
          }
        }
        function ob(e, t, r) {
          var i = t.pendingProps;
          switch (t.tag) {
            case 2:
            case 16:
            case 15:
            case 0:
            case 11:
            case 7:
            case 8:
            case 12:
            case 9:
            case 14:
              return null;
            case 1:
              return ft(t.type) && Fo(), null;
            case 3:
              return ur(), Fe(pt), Fe(lt), r = t.stateNode, r.pendingContext && (r.context = r.pendingContext, r.pendingContext = null), e !== null && e.child !== null || !li(t) || (t.effectTag |= 4), null;
            case 5:
              ns(t), r = In(Gr.current);
              var s = t.type;
              if (e !== null && t.stateNode != null) nb(e, t, s, i, r), e.ref !== t.ref && (t.effectTag |= 128);
              else {
                if (!i) {
                  if (t.stateNode === null) throw Error(c(166));
                  return null;
                }
                if (e = In(Lt.current), li(t)) {
                  i = t.stateNode, s = t.type;
                  var f = t.memoizedProps;
                  switch (i[sn] = t, i[Ao] = f, s) {
                    case "iframe":
                    case "object":
                    case "embed":
                      $e("load", i);
                      break;
                    case "video":
                    case "audio":
                      for (e = 0; e < Cr.length; e++) $e(Cr[e], i);
                      break;
                    case "source":
                      $e("error", i);
                      break;
                    case "img":
                    case "image":
                    case "link":
                      $e("error", i), $e("load", i);
                      break;
                    case "form":
                      $e("reset", i), $e("submit", i);
                      break;
                    case "details":
                      $e("toggle", i);
                      break;
                    case "input":
                      Ic(i, f), $e("invalid", i), Wt(r, "onChange");
                      break;
                    case "select":
                      i._wrapperState = { wasMultiple: !!f.multiple }, $e("invalid", i), Wt(r, "onChange");
                      break;
                    case "textarea":
                      Ac(i, f), $e("invalid", i), Wt(r, "onChange");
                  }
                  for (var m in Sa(s, f), e = null, f) if (f.hasOwnProperty(m)) {
                    var x = f[m];
                    m === "children" ? typeof x == "string" ? i.textContent !== x && (e = ["children", x]) : typeof x == "number" && i.textContent !== "" + x && (e = ["children", "" + x]) : Ee.hasOwnProperty(m) && x != null && Wt(r, m);
                  }
                  switch (s) {
                    case "input":
                      So(i), Mc(i, f, !0);
                      break;
                    case "textarea":
                      So(i), Lc(i);
                      break;
                    case "select":
                    case "option":
                      break;
                    default:
                      typeof f.onClick == "function" && (i.onclick = Mo);
                  }
                  r = e, t.updateQueue = r, r !== null && (t.effectTag |= 4);
                } else {
                  switch (m = r.nodeType === 9 ? r : r.ownerDocument, e === uu && (e = Vc(s)), e === uu ? s === "script" ? (e = m.createElement("div"), e.innerHTML = "<script><\/script>", e = e.removeChild(e.firstChild)) : typeof i.is == "string" ? e = m.createElement(s, { is: i.is }) : (e = m.createElement(s), s === "select" && (m = e, i.multiple ? m.multiple = !0 : i.size && (m.size = i.size))) : e = m.createElementNS(e, s), e[sn] = t, e[Ao] = i, tb(e, t), t.stateNode = e, m = Ta(s, i), s) {
                    case "iframe":
                    case "object":
                    case "embed":
                      $e("load", e), x = i;
                      break;
                    case "video":
                    case "audio":
                      for (x = 0; x < Cr.length; x++) $e(Cr[x], e);
                      x = i;
                      break;
                    case "source":
                      $e("error", e), x = i;
                      break;
                    case "img":
                    case "image":
                    case "link":
                      $e("error", e), $e("load", e), x = i;
                      break;
                    case "form":
                      $e("reset", e), $e("submit", e), x = i;
                      break;
                    case "details":
                      $e("toggle", e), x = i;
                      break;
                    case "input":
                      Ic(e, i), x = aa(e, i), $e("invalid", e), Wt(r, "onChange");
                      break;
                    case "option":
                      x = ca(e, i);
                      break;
                    case "select":
                      e._wrapperState = { wasMultiple: !!i.multiple }, x = a({}, i, { value: void 0 }), $e("invalid", e), Wt(r, "onChange");
                      break;
                    case "textarea":
                      Ac(e, i), x = ua(e, i), $e("invalid", e), Wt(r, "onChange");
                      break;
                    default:
                      x = i;
                  }
                  Sa(s, x);
                  var H = x;
                  for (f in H) if (H.hasOwnProperty(f)) {
                    var B = H[f];
                    f === "style" ? cu(e, B) : f === "dangerouslySetInnerHTML" ? (B = B ? B.__html : void 0, B != null && Uc(e, B)) : f === "children" ? typeof B == "string" ? (s !== "textarea" || B !== "") && _r(e, B) : typeof B == "number" && _r(e, "" + B) : f !== "suppressContentEditableWarning" && f !== "suppressHydrationWarning" && f !== "autoFocus" && (Ee.hasOwnProperty(f) ? B != null && Wt(r, f) : B != null && tn(e, f, B, m));
                  }
                  switch (s) {
                    case "input":
                      So(e), Mc(e, i, !1);
                      break;
                    case "textarea":
                      So(e), Lc(e);
                      break;
                    case "option":
                      i.value != null && e.setAttribute("value", "" + nn(i.value));
                      break;
                    case "select":
                      e.multiple = !!i.multiple, r = i.value, r == null ? i.defaultValue != null && Zn(e, !!i.multiple, i.defaultValue, !0) : Zn(e, !!i.multiple, r, !1);
                      break;
                    default:
                      typeof x.onClick == "function" && (e.onclick = Mo);
                  }
                  yu(s, i) && (t.effectTag |= 4);
                }
                t.ref !== null && (t.effectTag |= 128);
              }
              return null;
            case 6:
              if (e && t.stateNode != null) rb(e, t, e.memoizedProps, i);
              else {
                if (typeof i != "string" && t.stateNode === null) throw Error(c(166));
                r = In(Gr.current), In(Lt.current), li(t) ? (r = t.stateNode, i = t.memoizedProps, r[sn] = t, r.nodeValue !== i && (t.effectTag |= 4)) : (r = (r.nodeType === 9 ? r : r.ownerDocument).createTextNode(i), r[sn] = t, t.stateNode = r);
              }
              return null;
            case 13:
              return Fe(Be), i = t.memoizedState, t.effectTag & 64 ? (t.expirationTime = r, t) : (r = i !== null, i = !1, e === null ? t.memoizedProps.fallback !== void 0 && li(t) : (s = e.memoizedState, i = s !== null, r || s === null || (s = e.child.sibling, s !== null && (f = t.firstEffect, f === null ? (t.firstEffect = t.lastEffect = s, s.nextEffect = null) : (t.firstEffect = s, s.nextEffect = f), s.effectTag = 8))), r && !i && t.mode & 2 && (e === null && t.memoizedProps.unstable_avoidThisFallback !== !0 || Be.current & 1 ? rt === An && (rt = pi) : ((rt === An || rt === pi) && (rt = fi), Zr !== 0 && wt !== null && ($n(wt, ht), ep(wt, Zr)))), (r || i) && (t.effectTag |= 4), null);
            case 4:
              return ur(), null;
            case 10:
              return Ga(t), null;
            case 17:
              return ft(t.type) && Fo(), null;
            case 19:
              if (Fe(Be), i = t.memoizedState, i === null) return null;
              if (s = (t.effectTag & 64) != 0, f = i.rendering, f === null) {
                if (s) ci(i, !1);
                else if (rt !== An || e !== null && e.effectTag & 64) for (f = t.child; f !== null; ) {
                  if (e = ei(f), e !== null) {
                    for (t.effectTag |= 64, ci(i, !1), s = e.updateQueue, s !== null && (t.updateQueue = s, t.effectTag |= 4), i.lastEffect === null && (t.firstEffect = null), t.lastEffect = i.lastEffect, i = t.child; i !== null; ) s = i, f = r, s.effectTag &= 2, s.nextEffect = null, s.firstEffect = null, s.lastEffect = null, e = s.alternate, e === null ? (s.childExpirationTime = 0, s.expirationTime = f, s.child = null, s.memoizedProps = null, s.memoizedState = null, s.updateQueue = null, s.dependencies = null) : (s.childExpirationTime = e.childExpirationTime, s.expirationTime = e.expirationTime, s.child = e.child, s.memoizedProps = e.memoizedProps, s.memoizedState = e.memoizedState, s.updateQueue = e.updateQueue, f = e.dependencies, s.dependencies = f === null ? null : { expirationTime: f.expirationTime, firstContext: f.firstContext, responders: f.responders }), i = i.sibling;
                    return We(Be, Be.current & 1 | 2), t.child;
                  }
                  f = f.sibling;
                }
              } else {
                if (!s) if (e = ei(f), e !== null) {
                  if (t.effectTag |= 64, s = !0, r = e.updateQueue, r !== null && (t.updateQueue = r, t.effectTag |= 4), ci(i, !0), i.tail === null && i.tailMode === "hidden" && !f.alternate) return t = t.lastEffect = i.lastEffect, t !== null && (t.nextEffect = null), null;
                } else 2 * _t() - i.renderingStartTime > i.tailExpiration && 1 < r && (t.effectTag |= 64, s = !0, ci(i, !1), t.expirationTime = t.childExpirationTime = r - 1);
                i.isBackwards ? (f.sibling = t.child, t.child = f) : (r = i.last, r === null ? t.child = f : r.sibling = f, i.last = f);
              }
              return i.tail === null ? null : (i.tailExpiration === 0 && (i.tailExpiration = _t() + 500), r = i.tail, i.rendering = r, i.tail = r.sibling, i.lastEffect = t.lastEffect, i.renderingStartTime = _t(), r.sibling = null, t = Be.current, We(Be, s ? t & 1 | 2 : t & 1), r);
          }
          throw Error(c(156, t.tag));
        }
        function ib(e) {
          switch (e.tag) {
            case 1:
              ft(e.type) && Fo();
              var t = e.effectTag;
              return t & 4096 ? (e.effectTag = t & -4097 | 64, e) : null;
            case 3:
              if (ur(), Fe(pt), Fe(lt), t = e.effectTag, t & 64) throw Error(c(285));
              return e.effectTag = t & -4097 | 64, e;
            case 5:
              return ns(e), null;
            case 13:
              return Fe(Be), t = e.effectTag, t & 4096 ? (e.effectTag = t & -4097 | 64, e) : null;
            case 19:
              return Fe(Be), null;
            case 4:
              return ur(), null;
            case 10:
              return Ga(e), null;
            default:
              return null;
          }
        }
        function bs(e, t) {
          return { value: e, source: t, stack: ia(t) };
        }
        var ab = typeof WeakSet == "function" ? WeakSet : Set;
        function vs(e, t) {
          var r = t.source, i = t.stack;
          i === null && r !== null && (i = ia(r)), r !== null && Bt(r.type), t = t.value, e !== null && e.tag === 1 && Bt(e.type);
          try {
            console.error(t);
          } catch (s) {
            setTimeout(function() {
              throw s;
            });
          }
        }
        function sb(e, t) {
          try {
            t.props = e.memoizedProps, t.state = e.memoizedState, t.componentWillUnmount();
          } catch (r) {
            Un(e, r);
          }
        }
        function Pd(e) {
          var t = e.ref;
          if (t !== null) if (typeof t == "function") try {
            t(null);
          } catch (r) {
            Un(e, r);
          }
          else t.current = null;
        }
        function lb(e, t) {
          switch (t.tag) {
            case 0:
            case 11:
            case 15:
            case 22:
              return;
            case 1:
              if (t.effectTag & 256 && e !== null) {
                var r = e.memoizedProps, i = e.memoizedState;
                e = t.stateNode, t = e.getSnapshotBeforeUpdate(t.elementType === t.type ? r : Dt(t.type, r), i), e.__reactInternalSnapshotBeforeUpdate = t;
              }
              return;
            case 3:
            case 5:
            case 6:
            case 4:
            case 17:
              return;
          }
          throw Error(c(163));
        }
        function Dd(e, t) {
          if (t = t.updateQueue, t = t === null ? null : t.lastEffect, t !== null) {
            var r = t = t.next;
            do {
              if ((r.tag & e) === e) {
                var i = r.destroy;
                r.destroy = void 0, i !== void 0 && i();
              }
              r = r.next;
            } while (r !== t);
          }
        }
        function Id(e, t) {
          if (t = t.updateQueue, t = t === null ? null : t.lastEffect, t !== null) {
            var r = t = t.next;
            do {
              if ((r.tag & e) === e) {
                var i = r.create;
                r.destroy = i();
              }
              r = r.next;
            } while (r !== t);
          }
        }
        function cb(e, t, r) {
          switch (r.tag) {
            case 0:
            case 11:
            case 15:
            case 22:
              Id(3, r);
              return;
            case 1:
              if (e = r.stateNode, r.effectTag & 4) if (t === null) e.componentDidMount();
              else {
                var i = r.elementType === r.type ? t.memoizedProps : Dt(r.type, t.memoizedProps);
                e.componentDidUpdate(i, t.memoizedState, e.__reactInternalSnapshotBeforeUpdate);
              }
              t = r.updateQueue, t !== null && rd(r, t, e);
              return;
            case 3:
              if (t = r.updateQueue, t !== null) {
                if (e = null, r.child !== null) switch (r.child.tag) {
                  case 5:
                    e = r.child.stateNode;
                    break;
                  case 1:
                    e = r.child.stateNode;
                }
                rd(r, t, e);
              }
              return;
            case 5:
              e = r.stateNode, t === null && r.effectTag & 4 && yu(r.type, r.memoizedProps) && e.focus();
              return;
            case 6:
              return;
            case 4:
              return;
            case 12:
              return;
            case 13:
              r.memoizedState === null && (r = r.alternate, r !== null && (r = r.memoizedState, r !== null && (r = r.dehydrated, r !== null && ou(r))));
              return;
            case 19:
            case 17:
            case 20:
            case 21:
              return;
          }
          throw Error(c(163));
        }
        function Rd(e, t, r) {
          switch (typeof Ds == "function" && Ds(t), t.tag) {
            case 0:
            case 11:
            case 14:
            case 15:
            case 22:
              if (e = t.updateQueue, e !== null && (e = e.lastEffect, e !== null)) {
                var i = e.next;
                un(97 < r ? 97 : r, function() {
                  var s = i;
                  do {
                    var f = s.destroy;
                    if (f !== void 0) {
                      var m = t;
                      try {
                        f();
                      } catch (x) {
                        Un(m, x);
                      }
                    }
                    s = s.next;
                  } while (s !== i);
                });
              }
              break;
            case 1:
              Pd(t), r = t.stateNode, typeof r.componentWillUnmount == "function" && sb(t, r);
              break;
            case 5:
              Pd(t);
              break;
            case 4:
              Ld(e, t, r);
          }
        }
        function Md(e) {
          var t = e.alternate;
          e.return = null, e.child = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.alternate = null, e.firstEffect = null, e.lastEffect = null, e.pendingProps = null, e.memoizedProps = null, e.stateNode = null, t !== null && Md(t);
        }
        function Ad(e) {
          return e.tag === 5 || e.tag === 3 || e.tag === 4;
        }
        function zd(e) {
          e: {
            for (var t = e.return; t !== null; ) {
              if (Ad(t)) {
                var r = t;
                break e;
              }
              t = t.return;
            }
            throw Error(c(160));
          }
          switch (t = r.stateNode, r.tag) {
            case 5:
              var i = !1;
              break;
            case 3:
              t = t.containerInfo, i = !0;
              break;
            case 4:
              t = t.containerInfo, i = !0;
              break;
            default:
              throw Error(c(161));
          }
          r.effectTag & 16 && (_r(t, ""), r.effectTag &= -17);
          e: t: for (r = e; ; ) {
            for (; r.sibling === null; ) {
              if (r.return === null || Ad(r.return)) {
                r = null;
                break e;
              }
              r = r.return;
            }
            for (r.sibling.return = r.return, r = r.sibling; r.tag !== 5 && r.tag !== 6 && r.tag !== 18; ) {
              if (r.effectTag & 2 || r.child === null || r.tag === 4) continue t;
              r.child.return = r, r = r.child;
            }
            if (!(r.effectTag & 2)) {
              r = r.stateNode;
              break e;
            }
          }
          i ? ks(e, r, t) : ws(e, r, t);
        }
        function ks(e, t, r) {
          var i = e.tag, s = i === 5 || i === 6;
          if (s) e = s ? e.stateNode : e.stateNode.instance, t ? r.nodeType === 8 ? r.parentNode.insertBefore(e, t) : r.insertBefore(e, t) : (r.nodeType === 8 ? (t = r.parentNode, t.insertBefore(e, r)) : (t = r, t.appendChild(e)), r = r._reactRootContainer, r != null || t.onclick !== null || (t.onclick = Mo));
          else if (i !== 4 && (e = e.child, e !== null)) for (ks(e, t, r), e = e.sibling; e !== null; ) ks(e, t, r), e = e.sibling;
        }
        function ws(e, t, r) {
          var i = e.tag, s = i === 5 || i === 6;
          if (s) e = s ? e.stateNode : e.stateNode.instance, t ? r.insertBefore(e, t) : r.appendChild(e);
          else if (i !== 4 && (e = e.child, e !== null)) for (ws(e, t, r), e = e.sibling; e !== null; ) ws(e, t, r), e = e.sibling;
        }
        function Ld(e, t, r) {
          for (var i = t, s = !1, f, m; ; ) {
            if (!s) {
              s = i.return;
              e: for (; ; ) {
                if (s === null) throw Error(c(160));
                switch (f = s.stateNode, s.tag) {
                  case 5:
                    m = !1;
                    break e;
                  case 3:
                    f = f.containerInfo, m = !0;
                    break e;
                  case 4:
                    f = f.containerInfo, m = !0;
                    break e;
                }
                s = s.return;
              }
              s = !0;
            }
            if (i.tag === 5 || i.tag === 6) {
              e: for (var x = e, H = i, B = r, me = H; ; ) if (Rd(x, me, B), me.child !== null && me.tag !== 4) me.child.return = me, me = me.child;
              else {
                if (me === H) break e;
                for (; me.sibling === null; ) {
                  if (me.return === null || me.return === H) break e;
                  me = me.return;
                }
                me.sibling.return = me.return, me = me.sibling;
              }
              m ? (x = f, H = i.stateNode, x.nodeType === 8 ? x.parentNode.removeChild(H) : x.removeChild(H)) : f.removeChild(i.stateNode);
            } else if (i.tag === 4) {
              if (i.child !== null) {
                f = i.stateNode.containerInfo, m = !0, i.child.return = i, i = i.child;
                continue;
              }
            } else if (Rd(e, i, r), i.child !== null) {
              i.child.return = i, i = i.child;
              continue;
            }
            if (i === t) break;
            for (; i.sibling === null; ) {
              if (i.return === null || i.return === t) return;
              i = i.return, i.tag === 4 && (s = !1);
            }
            i.sibling.return = i.return, i = i.sibling;
          }
        }
        function Es(e, t) {
          switch (t.tag) {
            case 0:
            case 11:
            case 14:
            case 15:
            case 22:
              Dd(3, t);
              return;
            case 1:
              return;
            case 5:
              var r = t.stateNode;
              if (r != null) {
                var i = t.memoizedProps, s = e === null ? i : e.memoizedProps;
                e = t.type;
                var f = t.updateQueue;
                if (t.updateQueue = null, f !== null) {
                  for (r[Ao] = i, e === "input" && i.type === "radio" && i.name != null && Rc(r, i), Ta(e, s), t = Ta(e, i), s = 0; s < f.length; s += 2) {
                    var m = f[s], x = f[s + 1];
                    m === "style" ? cu(r, x) : m === "dangerouslySetInnerHTML" ? Uc(r, x) : m === "children" ? _r(r, x) : tn(r, m, x, t);
                  }
                  switch (e) {
                    case "input":
                      sa(r, i);
                      break;
                    case "textarea":
                      zc(r, i);
                      break;
                    case "select":
                      t = r._wrapperState.wasMultiple, r._wrapperState.wasMultiple = !!i.multiple, e = i.value, e == null ? t !== !!i.multiple && (i.defaultValue == null ? Zn(r, !!i.multiple, i.multiple ? [] : "", !1) : Zn(r, !!i.multiple, i.defaultValue, !0)) : Zn(r, !!i.multiple, e, !1);
                  }
                }
              }
              return;
            case 6:
              if (t.stateNode === null) throw Error(c(162));
              t.stateNode.nodeValue = t.memoizedProps;
              return;
            case 3:
              t = t.stateNode, t.hydrate && (t.hydrate = !1, ou(t.containerInfo));
              return;
            case 12:
              return;
            case 13:
              if (r = t, t.memoizedState === null ? i = !1 : (i = !0, r = t.child, Cs = _t()), r !== null) e: for (e = r; ; ) {
                if (e.tag === 5) f = e.stateNode, i ? (f = f.style, typeof f.setProperty == "function" ? f.setProperty("display", "none", "important") : f.display = "none") : (f = e.stateNode, s = e.memoizedProps.style, s = s != null && s.hasOwnProperty("display") ? s.display : null, f.style.display = lu("display", s));
                else if (e.tag === 6) e.stateNode.nodeValue = i ? "" : e.memoizedProps;
                else if (e.tag === 13 && e.memoizedState !== null && e.memoizedState.dehydrated === null) {
                  f = e.child.sibling, f.return = e, e = f;
                  continue;
                } else if (e.child !== null) {
                  e.child.return = e, e = e.child;
                  continue;
                }
                if (e === r) break;
                for (; e.sibling === null; ) {
                  if (e.return === null || e.return === r) break e;
                  e = e.return;
                }
                e.sibling.return = e.return, e = e.sibling;
              }
              jd(t);
              return;
            case 19:
              jd(t);
              return;
            case 17:
              return;
          }
          throw Error(c(163));
        }
        function jd(e) {
          var t = e.updateQueue;
          if (t !== null) {
            e.updateQueue = null;
            var r = e.stateNode;
            r === null && (r = e.stateNode = new ab()), t.forEach(function(i) {
              var s = vb.bind(null, e, i);
              r.has(i) || (r.add(i), i.then(s, s));
            });
          }
        }
        var ub = typeof WeakMap == "function" ? WeakMap : Map;
        function Vd(e, t, r) {
          r = pn(r, null), r.tag = 3, r.payload = { element: null };
          var i = t.value;
          return r.callback = function() {
            yi || (yi = !0, Ss = i), vs(e, t);
          }, r;
        }
        function Ud(e, t, r) {
          r = pn(r, null), r.tag = 3;
          var i = e.type.getDerivedStateFromError;
          if (typeof i == "function") {
            var s = t.value;
            r.payload = function() {
              return vs(e, t), i(s);
            };
          }
          var f = e.stateNode;
          return f !== null && typeof f.componentDidCatch == "function" && (r.callback = function() {
            typeof i != "function" && (gn === null ? gn = /* @__PURE__ */ new Set([this]) : gn.add(this), vs(e, t));
            var m = t.stack;
            this.componentDidCatch(t.value, { componentStack: m === null ? "" : m });
          }), r;
        }
        var db = Math.ceil, ui = Qe.ReactCurrentDispatcher, Fd = Qe.ReactCurrentOwner, nt = 0, xs = 8, It = 16, Vt = 32, An = 0, di = 1, $d = 2, pi = 3, fi = 4, _s = 5, Ne = nt, wt = null, Re = null, ht = 0, rt = An, hi = null, Xt = 1073741823, Xr = 1073741823, mi = null, Zr = 0, gi = !1, Cs = 0, Hd = 500, _e = null, yi = !1, Ss = null, gn = null, bi = !1, Jr = null, eo = 90, zn = null, to = 0, Ts = null, vi = 0;
        function Ut() {
          return (Ne & (It | Vt)) === nt ? vi === 0 ? vi = 1073741821 - (_t() / 10 | 0) : vi : 1073741821 - (_t() / 10 | 0);
        }
        function Ln(e, t, r) {
          if (t = t.mode, !(t & 2)) return 1073741823;
          var i = Wo();
          if (!(t & 4)) return i === 99 ? 1073741823 : 1073741822;
          if ((Ne & It) !== nt) return ht;
          if (r !== null) e = qo(e, r.timeoutMs | 0 || 5e3, 250);
          else switch (i) {
            case 99:
              e = 1073741823;
              break;
            case 98:
              e = qo(e, 150, 100);
              break;
            case 97:
            case 96:
              e = qo(e, 5e3, 250);
              break;
            case 95:
              e = 2;
              break;
            default:
              throw Error(c(326));
          }
          return wt !== null && e === ht && --e, e;
        }
        function yn(e, t) {
          if (50 < to) throw to = 0, Ts = null, Error(c(185));
          if (e = ki(e, t), e !== null) {
            var r = Wo();
            t === 1073741823 ? (Ne & xs) !== nt && (Ne & (It | Vt)) === nt ? Os(e) : (Et(e), Ne === nt && zt()) : Et(e), (Ne & 4) === nt || r !== 98 && r !== 99 || (zn === null ? zn = /* @__PURE__ */ new Map([[e, t]]) : (r = zn.get(e), (r === void 0 || r > t) && zn.set(e, t)));
          }
        }
        function ki(e, t) {
          e.expirationTime < t && (e.expirationTime = t);
          var r = e.alternate;
          r !== null && r.expirationTime < t && (r.expirationTime = t);
          var i = e.return, s = null;
          if (i === null && e.tag === 3) s = e.stateNode;
          else for (; i !== null; ) {
            if (r = i.alternate, i.childExpirationTime < t && (i.childExpirationTime = t), r !== null && r.childExpirationTime < t && (r.childExpirationTime = t), i.return === null && i.tag === 3) {
              s = i.stateNode;
              break;
            }
            i = i.return;
          }
          return s !== null && (wt === s && (Ei(t), rt === fi && $n(s, ht)), ep(s, t)), s;
        }
        function wi(e) {
          var t = e.lastExpiredTime;
          if (t !== 0 || (t = e.firstPendingTime, !Jd(e, t))) return t;
          var r = e.lastPingedTime;
          return e = e.nextKnownPendingLevel, e = r > e ? r : e, 2 >= e && t !== e ? 0 : e;
        }
        function Et(e) {
          if (e.lastExpiredTime !== 0) e.callbackExpirationTime = 1073741823, e.callbackPriority = 99, e.callbackNode = Ju(Os.bind(null, e));
          else {
            var t = wi(e), r = e.callbackNode;
            if (t === 0) r !== null && (e.callbackNode = null, e.callbackExpirationTime = 0, e.callbackPriority = 90);
            else {
              var i = Ut();
              if (t === 1073741823 ? i = 99 : t === 1 || t === 2 ? i = 95 : (i = 10 * (1073741821 - t) - 10 * (1073741821 - i), i = 0 >= i ? 99 : 250 >= i ? 98 : 5250 >= i ? 97 : 95), r !== null) {
                var s = e.callbackPriority;
                if (e.callbackExpirationTime === t && s >= i) return;
                r !== Yu && Hu(r);
              }
              e.callbackExpirationTime = t, e.callbackPriority = i, t = t === 1073741823 ? Ju(Os.bind(null, e)) : Zu(i, Bd.bind(null, e), { timeout: 10 * (1073741821 - t) - _t() }), e.callbackNode = t;
            }
          }
        }
        function Bd(e, t) {
          if (vi = 0, t) return t = Ut(), As(e, t), Et(e), null;
          var r = wi(e);
          if (r !== 0) {
            if (t = e.callbackNode, (Ne & (It | Vt)) !== nt) throw Error(c(327));
            if (fr(), e === wt && r === ht || jn(e, r), Re !== null) {
              var i = Ne;
              Ne |= It;
              var s = Qd();
              do
                try {
                  hb();
                  break;
                } catch (x) {
                  Kd(e, x);
                }
              while (!0);
              if (Ya(), Ne = i, ui.current = s, rt === di) throw t = hi, jn(e, r), $n(e, r), Et(e), t;
              if (Re === null) switch (s = e.finishedWork = e.current.alternate, e.finishedExpirationTime = r, i = rt, wt = null, i) {
                case An:
                case di:
                  throw Error(c(345));
                case $d:
                  As(e, 2 < r ? 2 : r);
                  break;
                case pi:
                  if ($n(e, r), i = e.lastSuspendedTime, r === i && (e.nextKnownPendingLevel = Ns(s)), Xt === 1073741823 && (s = Cs + Hd - _t(), 10 < s)) {
                    if (gi) {
                      var f = e.lastPingedTime;
                      if (f === 0 || f >= r) {
                        e.lastPingedTime = r, jn(e, r);
                        break;
                      }
                    }
                    if (f = wi(e), f !== 0 && f !== r) break;
                    if (i !== 0 && i !== r) {
                      e.lastPingedTime = i;
                      break;
                    }
                    e.timeoutHandle = Aa(Vn.bind(null, e), s);
                    break;
                  }
                  Vn(e);
                  break;
                case fi:
                  if ($n(e, r), i = e.lastSuspendedTime, r === i && (e.nextKnownPendingLevel = Ns(s)), gi && (s = e.lastPingedTime, s === 0 || s >= r)) {
                    e.lastPingedTime = r, jn(e, r);
                    break;
                  }
                  if (s = wi(e), s !== 0 && s !== r) break;
                  if (i !== 0 && i !== r) {
                    e.lastPingedTime = i;
                    break;
                  }
                  if (Xr === 1073741823 ? Xt === 1073741823 ? i = 0 : (i = 10 * (1073741821 - Xt) - 5e3, s = _t(), r = 10 * (1073741821 - r) - s, i = s - i, 0 > i && (i = 0), i = (120 > i ? 120 : 480 > i ? 480 : 1080 > i ? 1080 : 1920 > i ? 1920 : 3e3 > i ? 3e3 : 4320 > i ? 4320 : 1960 * db(i / 1960)) - i, r < i && (i = r)) : i = 10 * (1073741821 - Xr) - _t(), 10 < i) {
                    e.timeoutHandle = Aa(Vn.bind(null, e), i);
                    break;
                  }
                  Vn(e);
                  break;
                case _s:
                  if (Xt !== 1073741823 && mi !== null) {
                    f = Xt;
                    var m = mi;
                    if (i = m.busyMinDurationMs | 0, 0 >= i ? i = 0 : (s = m.busyDelayMs | 0, f = _t() - (10 * (1073741821 - f) - (m.timeoutMs | 0 || 5e3)), i = f <= s ? 0 : s + i - f), 10 < i) {
                      $n(e, r), e.timeoutHandle = Aa(Vn.bind(null, e), i);
                      break;
                    }
                  }
                  Vn(e);
                  break;
                default:
                  throw Error(c(329));
              }
              if (Et(e), e.callbackNode === t) return Bd.bind(null, e);
            }
          }
          return null;
        }
        function Os(e) {
          var t = e.lastExpiredTime;
          if (t = t === 0 ? 1073741823 : t, (Ne & (It | Vt)) !== nt) throw Error(c(327));
          if (fr(), e === wt && t === ht || jn(e, t), Re !== null) {
            var r = Ne;
            Ne |= It;
            var i = Qd();
            do
              try {
                fb();
                break;
              } catch (s) {
                Kd(e, s);
              }
            while (!0);
            if (Ya(), Ne = r, ui.current = i, rt === di) throw r = hi, jn(e, t), $n(e, t), Et(e), r;
            if (Re !== null) throw Error(c(261));
            e.finishedWork = e.current.alternate, e.finishedExpirationTime = t, wt = null, Vn(e), Et(e);
          }
          return null;
        }
        function pb() {
          if (zn !== null) {
            var e = zn;
            zn = null, e.forEach(function(t, r) {
              As(r, t), Et(r);
            }), zt();
          }
        }
        function Wd(e, t) {
          var r = Ne;
          Ne |= 1;
          try {
            return e(t);
          } finally {
            Ne = r, Ne === nt && zt();
          }
        }
        function qd(e, t) {
          var r = Ne;
          Ne &= -2, Ne |= xs;
          try {
            return e(t);
          } finally {
            Ne = r, Ne === nt && zt();
          }
        }
        function jn(e, t) {
          e.finishedWork = null, e.finishedExpirationTime = 0;
          var r = e.timeoutHandle;
          if (r !== -1 && (e.timeoutHandle = -1, ly(r)), Re !== null) for (r = Re.return; r !== null; ) {
            var i = r;
            switch (i.tag) {
              case 1:
                i = i.type.childContextTypes, i != null && Fo();
                break;
              case 3:
                ur(), Fe(pt), Fe(lt);
                break;
              case 5:
                ns(i);
                break;
              case 4:
                ur();
                break;
              case 13:
                Fe(Be);
                break;
              case 19:
                Fe(Be);
                break;
              case 10:
                Ga(i);
            }
            r = r.return;
          }
          wt = e, Re = Fn(e.current, null), ht = t, rt = An, hi = null, Xr = Xt = 1073741823, mi = null, Zr = 0, gi = !1;
        }
        function Kd(e, t) {
          do {
            try {
              if (Ya(), ti.current = si, ni) for (var r = Je.memoizedState; r !== null; ) {
                var i = r.queue;
                i !== null && (i.pending = null), r = r.next;
              }
              if (hn = 0, ut = ct = Je = null, ni = !1, Re === null || Re.return === null) return rt = di, hi = t, Re = null;
              e: {
                var s = e, f = Re.return, m = Re, x = t;
                if (t = ht, m.effectTag |= 2048, m.firstEffect = m.lastEffect = null, typeof x == "object" && x && typeof x.then == "function") {
                  var H = x;
                  if (!(m.mode & 2)) {
                    var B = m.alternate;
                    B ? (m.updateQueue = B.updateQueue, m.memoizedState = B.memoizedState, m.expirationTime = B.expirationTime) : (m.updateQueue = null, m.memoizedState = null);
                  }
                  var me = (Be.current & 1) != 0, ve = f;
                  do {
                    var ze;
                    if (ze = ve.tag === 13) {
                      var je = ve.memoizedState;
                      if (je !== null) ze = je.dehydrated !== null;
                      else {
                        var Tt = ve.memoizedProps;
                        ze = Tt.fallback === void 0 ? !1 : Tt.unstable_avoidThisFallback === !0 ? !me : !0;
                      }
                    }
                    if (ze) {
                      var it = ve.updateQueue;
                      if (it === null) {
                        var j = /* @__PURE__ */ new Set();
                        j.add(H), ve.updateQueue = j;
                      } else it.add(H);
                      if (!(ve.mode & 2)) {
                        if (ve.effectTag |= 64, m.effectTag &= -2981, m.tag === 1) if (m.alternate === null) m.tag = 17;
                        else {
                          var I = pn(1073741823, null);
                          I.tag = 2, fn(m, I);
                        }
                        m.expirationTime = 1073741823;
                        break e;
                      }
                      x = void 0, m = t;
                      var Q = s.pingCache;
                      if (Q === null ? (Q = s.pingCache = new ub(), x = /* @__PURE__ */ new Set(), Q.set(H, x)) : (x = Q.get(H), x === void 0 && (x = /* @__PURE__ */ new Set(), Q.set(H, x))), !x.has(m)) {
                        x.add(m);
                        var ue = bb.bind(null, s, H, m);
                        H.then(ue, ue);
                      }
                      ve.effectTag |= 4096, ve.expirationTime = t;
                      break e;
                    }
                    ve = ve.return;
                  } while (ve !== null);
                  x = Error((Bt(m.type) || "A React component") + ` suspended while rendering, but no fallback UI was specified.

Add a <Suspense fallback=...> component higher in the tree to provide a loading indicator or placeholder to display.` + ia(m));
                }
                rt !== _s && (rt = $d), x = bs(x, m), ve = f;
                do {
                  switch (ve.tag) {
                    case 3:
                      H = x, ve.effectTag |= 4096, ve.expirationTime = t;
                      var fe = Vd(ve, H, t);
                      nd(ve, fe);
                      break e;
                    case 1:
                      H = x;
                      var ke = ve.type, Se = ve.stateNode;
                      if (!(ve.effectTag & 64) && (typeof ke.getDerivedStateFromError == "function" || Se !== null && typeof Se.componentDidCatch == "function" && (gn === null || !gn.has(Se)))) {
                        ve.effectTag |= 4096, ve.expirationTime = t;
                        var Le = Ud(ve, H, t);
                        nd(ve, Le);
                        break e;
                      }
                  }
                  ve = ve.return;
                } while (ve !== null);
              }
              Re = Xd(Re);
            } catch (He) {
              t = He;
              continue;
            }
            break;
          } while (!0);
        }
        function Qd() {
          var e = ui.current;
          return ui.current = si, e === null ? si : e;
        }
        function Yd(e, t) {
          e < Xt && 2 < e && (Xt = e), t !== null && e < Xr && 2 < e && (Xr = e, mi = t);
        }
        function Ei(e) {
          e > Zr && (Zr = e);
        }
        function fb() {
          for (; Re !== null; ) Re = Gd(Re);
        }
        function hb() {
          for (; Re !== null && !Yy(); ) Re = Gd(Re);
        }
        function Gd(e) {
          var t = kb(e.alternate, e, ht);
          return e.memoizedProps = e.pendingProps, t === null && (t = Xd(e)), Fd.current = null, t;
        }
        function Xd(e) {
          Re = e;
          do {
            var t = Re.alternate;
            if (e = Re.return, Re.effectTag & 2048) {
              if (t = ib(Re), t !== null) return t.effectTag &= 2047, t;
              e !== null && (e.firstEffect = e.lastEffect = null, e.effectTag |= 2048);
            } else {
              if (t = ob(t, Re, ht), ht === 1 || Re.childExpirationTime !== 1) {
                for (var r = 0, i = Re.child; i !== null; ) {
                  var s = i.expirationTime, f = i.childExpirationTime;
                  s > r && (r = s), f > r && (r = f), i = i.sibling;
                }
                Re.childExpirationTime = r;
              }
              if (t !== null) return t;
              e !== null && !(e.effectTag & 2048) && (e.firstEffect === null && (e.firstEffect = Re.firstEffect), Re.lastEffect !== null && (e.lastEffect !== null && (e.lastEffect.nextEffect = Re.firstEffect), e.lastEffect = Re.lastEffect), 1 < Re.effectTag && (e.lastEffect === null ? e.firstEffect = Re : e.lastEffect.nextEffect = Re, e.lastEffect = Re));
            }
            if (t = Re.sibling, t !== null) return t;
            Re = e;
          } while (Re !== null);
          return rt === An && (rt = _s), null;
        }
        function Ns(e) {
          var t = e.expirationTime;
          return e = e.childExpirationTime, t > e ? t : e;
        }
        function Vn(e) {
          var t = Wo();
          return un(99, mb.bind(null, e, t)), null;
        }
        function mb(e, t) {
          do
            fr();
          while (Jr !== null);
          if ((Ne & (It | Vt)) !== nt) throw Error(c(327));
          var r = e.finishedWork, i = e.finishedExpirationTime;
          if (r === null) return null;
          if (e.finishedWork = null, e.finishedExpirationTime = 0, r === e.current) throw Error(c(177));
          e.callbackNode = null, e.callbackExpirationTime = 0, e.callbackPriority = 90, e.nextKnownPendingLevel = 0;
          var s = Ns(r);
          if (e.firstPendingTime = s, i <= e.lastSuspendedTime ? e.firstSuspendedTime = e.lastSuspendedTime = e.nextKnownPendingLevel = 0 : i <= e.firstSuspendedTime && (e.firstSuspendedTime = i - 1), i <= e.lastPingedTime && (e.lastPingedTime = 0), i <= e.lastExpiredTime && (e.lastExpiredTime = 0), e === wt && (Re = wt = null, ht = 0), 1 < r.effectTag ? r.lastEffect === null ? s = r : (r.lastEffect.nextEffect = r, s = r.firstEffect) : s = r.firstEffect, s !== null) {
            var f = Ne;
            Ne |= Vt, Fd.current = null, Ia = Io;
            var m = hu();
            if (Na(m)) {
              if ("selectionStart" in m) var x = { start: m.selectionStart, end: m.selectionEnd };
              else e: {
                x = (x = m.ownerDocument) && x.defaultView || window;
                var H = x.getSelection && x.getSelection();
                if (H && H.rangeCount !== 0) {
                  x = H.anchorNode;
                  var B = H.anchorOffset, me = H.focusNode;
                  H = H.focusOffset;
                  try {
                    x.nodeType, me.nodeType;
                  } catch {
                    x = null;
                    break e;
                  }
                  var ve = 0, ze = -1, je = -1, Tt = 0, it = 0, j = m, I = null;
                  t: for (; ; ) {
                    for (var Q; j !== x || B !== 0 && j.nodeType !== 3 || (ze = ve + B), j !== me || H !== 0 && j.nodeType !== 3 || (je = ve + H), j.nodeType === 3 && (ve += j.nodeValue.length), (Q = j.firstChild) !== null; ) I = j, j = Q;
                    for (; ; ) {
                      if (j === m) break t;
                      if (I === x && ++Tt === B && (ze = ve), I === me && ++it === H && (je = ve), (Q = j.nextSibling) !== null) break;
                      j = I, I = j.parentNode;
                    }
                    j = Q;
                  }
                  x = ze === -1 || je === -1 ? null : { start: ze, end: je };
                } else x = null;
              }
              x || (x = { start: 0, end: 0 });
            } else x = null;
            Ra = { activeElementDetached: null, focusedElem: m, selectionRange: x }, Io = !1, _e = s;
            do
              try {
                gb();
              } catch (Me) {
                if (_e === null) throw Error(c(330));
                Un(_e, Me), _e = _e.nextEffect;
              }
            while (_e !== null);
            _e = s;
            do
              try {
                for (m = e, x = t; _e !== null; ) {
                  var ue = _e.effectTag;
                  if (ue & 16 && _r(_e.stateNode, ""), ue & 128) {
                    var fe = _e.alternate;
                    if (fe !== null) {
                      var ke = fe.ref;
                      ke !== null && (typeof ke == "function" ? ke(null) : ke.current = null);
                    }
                  }
                  switch (ue & 1038) {
                    case 2:
                      zd(_e), _e.effectTag &= -3;
                      break;
                    case 6:
                      zd(_e), _e.effectTag &= -3, Es(_e.alternate, _e);
                      break;
                    case 1024:
                      _e.effectTag &= -1025;
                      break;
                    case 1028:
                      _e.effectTag &= -1025, Es(_e.alternate, _e);
                      break;
                    case 4:
                      Es(_e.alternate, _e);
                      break;
                    case 8:
                      B = _e, Ld(m, B, x), Md(B);
                  }
                  _e = _e.nextEffect;
                }
              } catch (Me) {
                if (_e === null) throw Error(c(330));
                Un(_e, Me), _e = _e.nextEffect;
              }
            while (_e !== null);
            if (ke = Ra, fe = hu(), ue = ke.focusedElem, x = ke.selectionRange, fe !== ue && ue && ue.ownerDocument && fu(ue.ownerDocument.documentElement, ue)) {
              for (x !== null && Na(ue) && (fe = x.start, ke = x.end, ke === void 0 && (ke = fe), "selectionStart" in ue ? (ue.selectionStart = fe, ue.selectionEnd = Math.min(ke, ue.value.length)) : (ke = (fe = ue.ownerDocument || document) && fe.defaultView || window, ke.getSelection && (ke = ke.getSelection(), B = ue.textContent.length, m = Math.min(x.start, B), x = x.end === void 0 ? m : Math.min(x.end, B), !ke.extend && m > x && (B = x, x = m, m = B), B = pu(ue, m), me = pu(ue, x), B && me && (ke.rangeCount !== 1 || ke.anchorNode !== B.node || ke.anchorOffset !== B.offset || ke.focusNode !== me.node || ke.focusOffset !== me.offset) && (fe = fe.createRange(), fe.setStart(B.node, B.offset), ke.removeAllRanges(), m > x ? (ke.addRange(fe), ke.extend(me.node, me.offset)) : (fe.setEnd(me.node, me.offset), ke.addRange(fe)))))), fe = [], ke = ue; ke = ke.parentNode; ) ke.nodeType === 1 && fe.push({ element: ke, left: ke.scrollLeft, top: ke.scrollTop });
              for (typeof ue.focus == "function" && ue.focus(), ue = 0; ue < fe.length; ue++) ke = fe[ue], ke.element.scrollLeft = ke.left, ke.element.scrollTop = ke.top;
            }
            Io = !!Ia, Ra = Ia = null, e.current = r, _e = s;
            do
              try {
                for (ue = e; _e !== null; ) {
                  var Se = _e.effectTag;
                  if (Se & 36 && cb(ue, _e.alternate, _e), Se & 128) {
                    fe = void 0;
                    var Le = _e.ref;
                    if (Le !== null) {
                      var He = _e.stateNode;
                      switch (_e.tag) {
                        case 5:
                          fe = He;
                          break;
                        default:
                          fe = He;
                      }
                      typeof Le == "function" ? Le(fe) : Le.current = fe;
                    }
                  }
                  _e = _e.nextEffect;
                }
              } catch (Me) {
                if (_e === null) throw Error(c(330));
                Un(_e, Me), _e = _e.nextEffect;
              }
            while (_e !== null);
            _e = null, Gy(), Ne = f;
          } else e.current = r;
          if (bi) bi = !1, Jr = e, eo = t;
          else for (_e = s; _e !== null; ) t = _e.nextEffect, _e.nextEffect = null, _e = t;
          if (t = e.firstPendingTime, t === 0 && (gn = null), t === 1073741823 ? e === Ts ? to++ : (to = 0, Ts = e) : to = 0, typeof Ps == "function" && Ps(r.stateNode, i), Et(e), yi) throw yi = !1, e = Ss, Ss = null, e;
          return (Ne & xs) === nt && zt(), null;
        }
        function gb() {
          for (; _e !== null; ) {
            var e = _e.effectTag;
            e & 256 && lb(_e.alternate, _e), !(e & 512) || bi || (bi = !0, Zu(97, function() {
              return fr(), null;
            })), _e = _e.nextEffect;
          }
        }
        function fr() {
          if (eo !== 90) {
            var e = 97 < eo ? 97 : eo;
            return eo = 90, un(e, yb);
          }
        }
        function yb() {
          if (Jr === null) return !1;
          var e = Jr;
          if (Jr = null, (Ne & (It | Vt)) !== nt) throw Error(c(331));
          var t = Ne;
          for (Ne |= Vt, e = e.current.firstEffect; e !== null; ) {
            try {
              var r = e;
              if (r.effectTag & 512) switch (r.tag) {
                case 0:
                case 11:
                case 15:
                case 22:
                  Dd(5, r), Id(5, r);
              }
            } catch (i) {
              if (e === null) throw Error(c(330));
              Un(e, i);
            }
            r = e.nextEffect, e.nextEffect = null, e = r;
          }
          return Ne = t, zt(), !0;
        }
        function Zd(e, t, r) {
          t = bs(r, t), t = Vd(e, t, 1073741823), fn(e, t), e = ki(e, 1073741823), e !== null && Et(e);
        }
        function Un(e, t) {
          if (e.tag === 3) Zd(e, e, t);
          else for (var r = e.return; r !== null; ) {
            if (r.tag === 3) {
              Zd(r, e, t);
              break;
            } else if (r.tag === 1) {
              var i = r.stateNode;
              if (typeof r.type.getDerivedStateFromError == "function" || typeof i.componentDidCatch == "function" && (gn === null || !gn.has(i))) {
                e = bs(t, e), e = Ud(r, e, 1073741823), fn(r, e), r = ki(r, 1073741823), r !== null && Et(r);
                break;
              }
            }
            r = r.return;
          }
        }
        function bb(e, t, r) {
          var i = e.pingCache;
          i !== null && i.delete(t), wt === e && ht === r ? rt === fi || rt === pi && Xt === 1073741823 && _t() - Cs < Hd ? jn(e, ht) : gi = !0 : Jd(e, r) && (t = e.lastPingedTime, t !== 0 && t < r || (e.lastPingedTime = r, Et(e)));
        }
        function vb(e, t) {
          var r = e.stateNode;
          r !== null && r.delete(t), t = 0, t === 0 && (t = Ut(), t = Ln(t, e, null)), e = ki(e, t), e !== null && Et(e);
        }
        var kb = function(e, t, r) {
          var i = t.expirationTime;
          if (e !== null) {
            var s = t.pendingProps;
            if (e.memoizedProps !== s || pt.current) jt = !0;
            else {
              if (i < r) {
                switch (jt = !1, t.tag) {
                  case 3:
                    Sd(t), fs();
                    break;
                  case 5:
                    if (cd(t), t.mode & 4 && r !== 1 && s.hidden) return t.expirationTime = t.childExpirationTime = 1, null;
                    break;
                  case 1:
                    ft(t.type) && $o(t);
                    break;
                  case 4:
                    ts(t, t.stateNode.containerInfo);
                    break;
                  case 10:
                    i = t.memoizedProps.value, s = t.type._context, We(Ko, s._currentValue), s._currentValue = i;
                    break;
                  case 13:
                    if (t.memoizedState !== null) return i = t.child.childExpirationTime, i !== 0 && i >= r ? Td(e, t, r) : (We(Be, Be.current & 1), t = Gt(e, t, r), t === null ? null : t.sibling);
                    We(Be, Be.current & 1);
                    break;
                  case 19:
                    if (i = t.childExpirationTime >= r, e.effectTag & 64) {
                      if (i) return Nd(e, t, r);
                      t.effectTag |= 64;
                    }
                    if (s = t.memoizedState, s !== null && (s.rendering = null, s.tail = null), We(Be, Be.current), !i) return null;
                }
                return Gt(e, t, r);
              }
              jt = !1;
            }
          } else jt = !1;
          switch (t.expirationTime = 0, t.tag) {
            case 2:
              if (i = t.type, e !== null && (e.alternate = null, t.alternate = null, t.effectTag |= 2), e = t.pendingProps, s = ar(t, lt.current), lr(t, r), s = is(null, t, i, e, s, r), t.effectTag |= 1, typeof s == "object" && s && typeof s.render == "function" && s.$$typeof === void 0) {
                if (t.tag = 1, t.memoizedState = null, t.updateQueue = null, ft(i)) {
                  var f = !0;
                  $o(t);
                } else f = !1;
                t.memoizedState = s.state !== null && s.state !== void 0 ? s.state : null, Xa(t);
                var m = i.getDerivedStateFromProps;
                typeof m == "function" && Go(t, i, m, e), s.updater = Xo, t.stateNode = s, s._reactInternalFiber = t, Ja(t, i, e, r), t = ms(null, t, i, !0, f, r);
              } else t.tag = 0, kt(null, t, s, r), t = t.child;
              return t;
            case 16:
              e: {
                if (s = t.elementType, e !== null && (e.alternate = null, t.alternate = null, t.effectTag |= 2), e = t.pendingProps, Wg(s), s._status !== 1) throw s._result;
                switch (s = s._result, t.type = s, f = t.tag = xb(s), e = Dt(s, e), f) {
                  case 0:
                    t = hs(null, t, s, e, r);
                    break e;
                  case 1:
                    t = Cd(null, t, s, e, r);
                    break e;
                  case 11:
                    t = wd(null, t, s, e, r);
                    break e;
                  case 14:
                    t = Ed(null, t, s, Dt(s.type, e), i, r);
                    break e;
                }
                throw Error(c(306, s, ""));
              }
              return t;
            case 0:
              return i = t.type, s = t.pendingProps, s = t.elementType === i ? s : Dt(i, s), hs(e, t, i, s, r);
            case 1:
              return i = t.type, s = t.pendingProps, s = t.elementType === i ? s : Dt(i, s), Cd(e, t, i, s, r);
            case 3:
              if (Sd(t), i = t.updateQueue, e === null || i === null) throw Error(c(282));
              if (i = t.pendingProps, s = t.memoizedState, s = s === null ? null : s.element, Za(e, t), Wr(t, i, null, r), i = t.memoizedState.element, i === s) fs(), t = Gt(e, t, r);
              else {
                if ((s = t.stateNode.hydrate) && (mn = tr(t.stateNode.containerInfo.firstChild), Yt = t, s = Mn = !0), s) for (r = es(t, null, i, r), t.child = r; r; ) r.effectTag = r.effectTag & -3 | 1024, r = r.sibling;
                else kt(e, t, i, r), fs();
                t = t.child;
              }
              return t;
            case 5:
              return cd(t), e === null && ps(t), i = t.type, s = t.pendingProps, f = e === null ? null : e.memoizedProps, m = s.children, Ma(i, s) ? m = null : f !== null && Ma(i, f) && (t.effectTag |= 16), _d(e, t), t.mode & 4 && r !== 1 && s.hidden ? (t.expirationTime = t.childExpirationTime = 1, t = null) : (kt(e, t, m, r), t = t.child), t;
            case 6:
              return e === null && ps(t), null;
            case 13:
              return Td(e, t, r);
            case 4:
              return ts(t, t.stateNode.containerInfo), i = t.pendingProps, e === null ? t.child = cr(t, null, i, r) : kt(e, t, i, r), t.child;
            case 11:
              return i = t.type, s = t.pendingProps, s = t.elementType === i ? s : Dt(i, s), wd(e, t, i, s, r);
            case 7:
              return kt(e, t, t.pendingProps, r), t.child;
            case 8:
              return kt(e, t, t.pendingProps.children, r), t.child;
            case 12:
              return kt(e, t, t.pendingProps.children, r), t.child;
            case 10:
              e: {
                i = t.type._context, s = t.pendingProps, m = t.memoizedProps, f = s.value;
                var x = t.type._context;
                if (We(Ko, x._currentValue), x._currentValue = f, m !== null) if (x = m.value, f = Pn(x, f) ? 0 : (typeof i._calculateChangedBits == "function" ? i._calculateChangedBits(x, f) : 1073741823) | 0, f === 0) {
                  if (m.children === s.children && !pt.current) {
                    t = Gt(e, t, r);
                    break e;
                  }
                } else for (x = t.child, x !== null && (x.return = t); x !== null; ) {
                  var H = x.dependencies;
                  if (H !== null) {
                    m = x.child;
                    for (var B = H.firstContext; B !== null; ) {
                      if (B.context === i && (B.observedBits & f) !== 0) {
                        x.tag === 1 && (B = pn(r, null), B.tag = 2, fn(x, B)), x.expirationTime < r && (x.expirationTime = r), B = x.alternate, B !== null && B.expirationTime < r && (B.expirationTime = r), td(x.return, r), H.expirationTime < r && (H.expirationTime = r);
                        break;
                      }
                      B = B.next;
                    }
                  } else m = x.tag === 10 && x.type === t.type ? null : x.child;
                  if (m !== null) m.return = x;
                  else for (m = x; m !== null; ) {
                    if (m === t) {
                      m = null;
                      break;
                    }
                    if (x = m.sibling, x !== null) {
                      x.return = m.return, m = x;
                      break;
                    }
                    m = m.return;
                  }
                  x = m;
                }
                kt(e, t, s.children, r), t = t.child;
              }
              return t;
            case 9:
              return s = t.type, f = t.pendingProps, i = f.children, lr(t, r), s = Ct(s, f.unstable_observedBits), i = i(s), t.effectTag |= 1, kt(e, t, i, r), t.child;
            case 14:
              return s = t.type, f = Dt(s, t.pendingProps), f = Dt(s.type, f), Ed(e, t, s, f, i, r);
            case 15:
              return xd(e, t, t.type, t.pendingProps, i, r);
            case 17:
              return i = t.type, s = t.pendingProps, s = t.elementType === i ? s : Dt(i, s), e !== null && (e.alternate = null, t.alternate = null, t.effectTag |= 2), t.tag = 1, ft(i) ? (e = !0, $o(t)) : e = !1, lr(t, r), ad(t, i, s), Ja(t, i, s, r), ms(null, t, i, !0, e, r);
            case 19:
              return Nd(e, t, r);
          }
          throw Error(c(156, t.tag));
        }, Ps = null, Ds = null;
        function wb(e) {
          if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u") return !1;
          var t = __REACT_DEVTOOLS_GLOBAL_HOOK__;
          if (t.isDisabled || !t.supportsFiber) return !0;
          try {
            var r = t.inject(e);
            Ps = function(i) {
              try {
                t.onCommitFiberRoot(r, i, void 0, (i.current.effectTag & 64) == 64);
              } catch {
              }
            }, Ds = function(i) {
              try {
                t.onCommitFiberUnmount(r, i);
              } catch {
              }
            };
          } catch {
          }
          return !0;
        }
        function Eb(e, t, r, i) {
          this.tag = e, this.key = r, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = i, this.effectTag = 0, this.lastEffect = this.firstEffect = this.nextEffect = null, this.childExpirationTime = this.expirationTime = 0, this.alternate = null;
        }
        function Ft(e, t, r, i) {
          return new Eb(e, t, r, i);
        }
        function Is(e) {
          return e = e.prototype, !(!e || !e.isReactComponent);
        }
        function xb(e) {
          if (typeof e == "function") return +!!Is(e);
          if (e != null) {
            if (e = e.$$typeof, e === na) return 11;
            if (e === oa) return 14;
          }
          return 2;
        }
        function Fn(e, t) {
          var r = e.alternate;
          return r === null ? (r = Ft(e.tag, t, e.key, e.mode), r.elementType = e.elementType, r.type = e.type, r.stateNode = e.stateNode, r.alternate = e, e.alternate = r) : (r.pendingProps = t, r.effectTag = 0, r.nextEffect = null, r.firstEffect = null, r.lastEffect = null), r.childExpirationTime = e.childExpirationTime, r.expirationTime = e.expirationTime, r.child = e.child, r.memoizedProps = e.memoizedProps, r.memoizedState = e.memoizedState, r.updateQueue = e.updateQueue, t = e.dependencies, r.dependencies = t === null ? null : { expirationTime: t.expirationTime, firstContext: t.firstContext, responders: t.responders }, r.sibling = e.sibling, r.index = e.index, r.ref = e.ref, r;
        }
        function xi(e, t, r, i, s, f) {
          var m = 2;
          if (i = e, typeof e == "function") Is(e) && (m = 1);
          else if (typeof e == "string") m = 5;
          else e: switch (e) {
            case Tn:
              return bn(r.children, s, f, t);
            case Bg:
              m = 8, s |= 7;
              break;
            case _c:
              m = 8, s |= 1;
              break;
            case _o:
              return e = Ft(12, r, t, s | 8), e.elementType = _o, e.type = _o, e.expirationTime = f, e;
            case Co:
              return e = Ft(13, r, t, s), e.type = Co, e.elementType = Co, e.expirationTime = f, e;
            case ra:
              return e = Ft(19, r, t, s), e.elementType = ra, e.expirationTime = f, e;
            default:
              if (typeof e == "object" && e) switch (e.$$typeof) {
                case Cc:
                  m = 10;
                  break e;
                case Sc:
                  m = 9;
                  break e;
                case na:
                  m = 11;
                  break e;
                case oa:
                  m = 14;
                  break e;
                case Tc:
                  m = 16, i = null;
                  break e;
                case Oc:
                  m = 22;
                  break e;
              }
              throw Error(c(130, e == null ? e : typeof e, ""));
          }
          return t = Ft(m, r, t, s), t.elementType = e, t.type = i, t.expirationTime = f, t;
        }
        function bn(e, t, r, i) {
          return e = Ft(7, e, i, t), e.expirationTime = r, e;
        }
        function Rs(e, t, r) {
          return e = Ft(6, e, null, t), e.expirationTime = r, e;
        }
        function Ms(e, t, r) {
          return t = Ft(4, e.children === null ? [] : e.children, e.key, t), t.expirationTime = r, t.stateNode = { containerInfo: e.containerInfo, pendingChildren: null, implementation: e.implementation }, t;
        }
        function _b(e, t, r) {
          this.tag = t, this.current = null, this.containerInfo = e, this.pingCache = this.pendingChildren = null, this.finishedExpirationTime = 0, this.finishedWork = null, this.timeoutHandle = -1, this.pendingContext = this.context = null, this.hydrate = r, this.callbackNode = null, this.callbackPriority = 90, this.lastExpiredTime = this.lastPingedTime = this.nextKnownPendingLevel = this.lastSuspendedTime = this.firstSuspendedTime = this.firstPendingTime = 0;
        }
        function Jd(e, t) {
          var r = e.firstSuspendedTime;
          return e = e.lastSuspendedTime, r !== 0 && r >= t && e <= t;
        }
        function $n(e, t) {
          var r = e.firstSuspendedTime, i = e.lastSuspendedTime;
          r < t && (e.firstSuspendedTime = t), (i > t || r === 0) && (e.lastSuspendedTime = t), t <= e.lastPingedTime && (e.lastPingedTime = 0), t <= e.lastExpiredTime && (e.lastExpiredTime = 0);
        }
        function ep(e, t) {
          t > e.firstPendingTime && (e.firstPendingTime = t);
          var r = e.firstSuspendedTime;
          r !== 0 && (t >= r ? e.firstSuspendedTime = e.lastSuspendedTime = e.nextKnownPendingLevel = 0 : t >= e.lastSuspendedTime && (e.lastSuspendedTime = t + 1), t > e.nextKnownPendingLevel && (e.nextKnownPendingLevel = t));
        }
        function As(e, t) {
          var r = e.lastExpiredTime;
          (r === 0 || r > t) && (e.lastExpiredTime = t);
        }
        function _i(e, t, r, i) {
          var s = t.current, f = Ut(), m = qr.suspense;
          f = Ln(f, s, m);
          e: if (r) {
            r = r._reactInternalFiber;
            t: {
              if (On(r) !== r || r.tag !== 1) throw Error(c(170));
              var x = r;
              do {
                switch (x.tag) {
                  case 3:
                    x = x.stateNode.context;
                    break t;
                  case 1:
                    if (ft(x.type)) {
                      x = x.stateNode.__reactInternalMemoizedMergedChildContext;
                      break t;
                    }
                }
                x = x.return;
              } while (x !== null);
              throw Error(c(171));
            }
            if (r.tag === 1) {
              var H = r.type;
              if (ft(H)) {
                r = Fu(r, H, x);
                break e;
              }
            }
            r = x;
          } else r = cn;
          return t.context === null ? t.context = r : t.pendingContext = r, t = pn(f, m), t.payload = { element: e }, i = i === void 0 ? null : i, i !== null && (t.callback = i), fn(s, t), yn(s, f), f;
        }
        function zs(e) {
          if (e = e.current, !e.child) return null;
          switch (e.child.tag) {
            case 5:
              return e.child.stateNode;
            default:
              return e.child.stateNode;
          }
        }
        function tp(e, t) {
          e = e.memoizedState, e !== null && e.dehydrated !== null && e.retryTime < t && (e.retryTime = t);
        }
        function Ls(e, t) {
          tp(e, t), (e = e.alternate) && tp(e, t);
        }
        function js(e, t, r) {
          r = r != null && r.hydrate === !0;
          var i = new _b(e, t, r), s = Ft(3, null, null, t === 2 ? 7 : t === 1 ? 3 : 0);
          i.current = s, s.stateNode = i, Xa(s), e[Mr] = i.current, r && t !== 0 && Xg(e, e.nodeType === 9 ? e : e.ownerDocument), this._internalRoot = i;
        }
        js.prototype.render = function(e) {
          _i(e, this._internalRoot, null, null);
        }, js.prototype.unmount = function() {
          var e = this._internalRoot, t = e.containerInfo;
          _i(null, e, null, function() {
            t[Mr] = null;
          });
        };
        function no(e) {
          return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11 && (e.nodeType !== 8 || e.nodeValue !== " react-mount-point-unstable "));
        }
        function Cb(e, t) {
          if (t || (t = (t = e ? e.nodeType === 9 ? e.documentElement : e.firstChild : null, !(!t || t.nodeType !== 1 || !t.hasAttribute("data-reactroot")))), !t) for (var r; r = e.lastChild; ) e.removeChild(r);
          return new js(e, 0, t ? { hydrate: !0 } : void 0);
        }
        function Ci(e, t, r, i, s) {
          var f = r._reactRootContainer;
          if (f) {
            var m = f._internalRoot;
            if (typeof s == "function") {
              var x = s;
              s = function() {
                var B = zs(m);
                x.call(B);
              };
            }
            _i(t, m, e, s);
          } else {
            if (f = r._reactRootContainer = Cb(r, i), m = f._internalRoot, typeof s == "function") {
              var H = s;
              s = function() {
                var B = zs(m);
                H.call(B);
              };
            }
            qd(function() {
              _i(t, m, e, s);
            });
          }
          return zs(m);
        }
        function Sb(e, t, r) {
          var i = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
          return { $$typeof: Xn, key: i == null ? null : "" + i, children: e, containerInfo: t, implementation: r };
        }
        eu = function(e) {
          if (e.tag === 13) {
            var t = qo(Ut(), 150, 100);
            yn(e, t), Ls(e, t);
          }
        }, ba = function(e) {
          e.tag === 13 && (yn(e, 3), Ls(e, 3));
        }, tu = function(e) {
          if (e.tag === 13) {
            var t = Ut();
            t = Ln(t, e, null), yn(e, t), Ls(e, t);
          }
        }, D = function(e, t, r) {
          switch (t) {
            case "input":
              if (sa(e, r), t = r.name, r.type === "radio" && t != null) {
                for (r = e; r.parentNode; ) r = r.parentNode;
                for (r = r.querySelectorAll("input[name=" + JSON.stringify("" + t) + '][type="radio"]'), t = 0; t < r.length; t++) {
                  var i = r[t];
                  if (i !== e && i.form === e.form) {
                    var s = La(i);
                    if (!s) throw Error(c(90));
                    Dc(i), sa(i, s);
                  }
                }
              }
              break;
            case "textarea":
              zc(e, r);
              break;
            case "select":
              t = r.value, t != null && Zn(e, !!r.multiple, t, !1);
          }
        }, ee = Wd, ye = function(e, t, r, i, s) {
          var f = Ne;
          Ne |= 4;
          try {
            return un(98, e.bind(null, t, r, i, s));
          } finally {
            Ne = f, Ne === nt && zt();
          }
        }, Z = function() {
          (Ne & (1 | It | Vt)) === nt && (pb(), fr());
        }, De = function(e, t) {
          var r = Ne;
          Ne |= 2;
          try {
            return e(t);
          } finally {
            Ne = r, Ne === nt && zt();
          }
        };
        function np(e, t) {
          var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
          if (!no(t)) throw Error(c(200));
          return Sb(e, t, null, r);
        }
        var Tb = { Events: [zr, Nn, La, U, J, nr, function(e) {
          ma(e, uy);
        }, ce, K, Ro, No, fr, { current: !1 }] };
        (function(e) {
          var t = e.findFiberByHostInstance;
          return wb(a({}, e, { overrideHookState: null, overrideProps: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: Qe.ReactCurrentDispatcher, findHostInstanceByFiber: function(r) {
            return r = Yc(r), r === null ? null : r.stateNode;
          }, findFiberByHostInstance: function(r) {
            return t ? t(r) : null;
          }, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null }));
        })({ findFiberByHostInstance: Ar, bundleType: 0, version: "16.14.0", rendererPackageName: "react-dom" }), n.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = Tb, n.createPortal = np, n.findDOMNode = function(e) {
          if (e == null) return null;
          if (e.nodeType === 1) return e;
          var t = e._reactInternalFiber;
          if (t === void 0) throw typeof e.render == "function" ? Error(c(188)) : Error(c(268, Object.keys(e)));
          return e = Yc(t), e = e === null ? null : e.stateNode, e;
        }, n.flushSync = function(e, t) {
          if ((Ne & (It | Vt)) !== nt) throw Error(c(187));
          var r = Ne;
          Ne |= 1;
          try {
            return un(99, e.bind(null, t));
          } finally {
            Ne = r, zt();
          }
        }, n.hydrate = function(e, t, r) {
          if (!no(t)) throw Error(c(200));
          return Ci(null, e, t, !0, r);
        }, n.render = function(e, t, r) {
          if (!no(t)) throw Error(c(200));
          return Ci(null, e, t, !1, r);
        }, n.unmountComponentAtNode = function(e) {
          if (!no(e)) throw Error(c(40));
          return e._reactRootContainer ? (qd(function() {
            Ci(null, null, e, !1, function() {
              e._reactRootContainer = null, e[Mr] = null;
            });
          }), !0) : !1;
        }, n.unstable_batchedUpdates = Wd, n.unstable_createPortal = function(e, t) {
          return np(e, t, 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null);
        }, n.unstable_renderSubtreeIntoContainer = function(e, t, r, i) {
          if (!no(r)) throw Error(c(200));
          if (e == null || e._reactInternalFiber === void 0) throw Error(c(38));
          return Ci(e, t, r, !1, i);
        }, n.version = "16.14.0";
      })), gt = G(((n, o) => {
        function a() {
          if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function")) try {
            __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(a);
          } catch (l) {
            console.error(l);
          }
        }
        a(), o.exports = Ge();
      })), v = Ce(xt()), hr = Ce(gt());
      function dt(n) {
        return "Minified Redux error #" + n + "; visit https://redux.js.org/Errors?code=" + n + " for the full message or use the non-minified dev environment for full errors. ";
      }
      var at = (function() {
        return typeof Symbol == "function" && Symbol.observable || "@@observable";
      })(), mr = function() {
        return Math.random().toString(36).substring(7).split("").join(".");
      }, gr = { INIT: "@@redux/INIT" + mr(), REPLACE: "@@redux/REPLACE" + mr() };
      function io(n) {
        if (typeof n != "object" || !n) return !1;
        for (var o = n; Object.getPrototypeOf(o) !== null; ) o = Object.getPrototypeOf(o);
        return Object.getPrototypeOf(n) === o;
      }
      function yr(n, o, a) {
        var l;
        if (typeof o == "function" && typeof a == "function" || typeof a == "function" && typeof arguments[3] == "function") throw Error(dt(0));
        if (typeof o == "function" && a === void 0 && (a = o, o = void 0), a !== void 0) {
          if (typeof a != "function") throw Error(dt(1));
          return a(yr)(n, o);
        }
        if (typeof n != "function") throw Error(dt(2));
        var c = n, d = o, u = [], y = u, b = !1;
        function g() {
          y === u && (y = u.slice());
        }
        function E() {
          if (b) throw Error(dt(3));
          return d;
        }
        function _(M) {
          if (typeof M != "function") throw Error(dt(4));
          if (b) throw Error(dt(5));
          var Y = !0;
          return g(), y.push(M), function() {
            if (Y) {
              if (b) throw Error(dt(6));
              Y = !1, g();
              var le = y.indexOf(M);
              y.splice(le, 1), u = null;
            }
          };
        }
        function N(M) {
          if (!io(M)) throw Error(dt(7));
          if (M.type === void 0) throw Error(dt(8));
          if (b) throw Error(dt(9));
          try {
            b = !0, d = c(d, M);
          } finally {
            b = !1;
          }
          for (var Y = u = y, le = 0; le < Y.length; le++) {
            var ae = Y[le];
            ae();
          }
          return M;
        }
        function T(M) {
          if (typeof M != "function") throw Error(dt(10));
          c = M, N({ type: gr.REPLACE });
        }
        function O() {
          var M, Y = _;
          return M = { subscribe: function(le) {
            if (typeof le != "object" || !le) throw Error(dt(11));
            function ae() {
              le.next && le.next(E());
            }
            return ae(), { unsubscribe: Y(ae) };
          } }, M[at] = function() {
            return this;
          }, M;
        }
        return N({ type: gr.INIT }), l = { dispatch: N, subscribe: _, getState: E, replaceReducer: T }, l[at] = O, l;
      }
      var mp = G(((n, o) => {
        o.exports = "SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED";
      })), gp = G(((n, o) => {
        var a = mp();
        function l() {
        }
        function c() {
        }
        c.resetWarningCache = l, o.exports = function() {
          function d(b, g, E, _, N, T) {
            if (T !== a) {
              var O = Error("Calling PropTypes validators directly is not supported by the `prop-types` package. Use PropTypes.checkPropTypes() to call them. Read more at http://fb.me/use-check-prop-types");
              throw O.name = "Invariant Violation", O;
            }
          }
          d.isRequired = d;
          function u() {
            return d;
          }
          var y = { array: d, bigint: d, bool: d, func: d, number: d, object: d, string: d, symbol: d, any: d, arrayOf: u, element: d, elementType: d, instanceOf: u, node: d, objectOf: u, oneOf: u, oneOfType: u, shape: u, exact: u, checkPropTypes: c, resetWarningCache: l };
          return y.PropTypes = y, y;
        };
      })), ao = G(((n, o) => {
        o.exports = gp()();
      })), Fs = v.createContext(null);
      function yp(n) {
        n();
      }
      var $s = yp, bp = function(n) {
        return $s = n;
      }, vp = function() {
        return $s;
      };
      function kp() {
        var n = vp(), o = null, a = null;
        return { clear: function() {
          o = null, a = null;
        }, notify: function() {
          n(function() {
            for (var l = o; l; ) l.callback(), l = l.next;
          });
        }, get: function() {
          for (var l = [], c = o; c; ) l.push(c), c = c.next;
          return l;
        }, subscribe: function(l) {
          var c = !0, d = a = { callback: l, next: null, prev: a };
          return d.prev ? d.prev.next = d : o = d, function() {
            !c || o === null || (c = !1, d.next ? d.next.prev = d.prev : a = d.prev, d.prev ? d.prev.next = d.next : o = d.next);
          };
        } };
      }
      var Hs = { notify: function() {
      }, get: function() {
        return [];
      } };
      function Bs(n, o) {
        var a, l = Hs;
        function c(_) {
          return b(), l.subscribe(_);
        }
        function d() {
          l.notify();
        }
        function u() {
          E.onStateChange && E.onStateChange();
        }
        function y() {
          return !!a;
        }
        function b() {
          a || (a = o ? o.addNestedSub(u) : n.subscribe(u), l = kp());
        }
        function g() {
          a && (a(), a = void 0, l.clear(), l = Hs);
        }
        var E = { addNestedSub: c, notifyNestedSubs: d, handleChangeWrapper: u, isSubscribed: y, trySubscribe: b, tryUnsubscribe: g, getListeners: function() {
          return l;
        } };
        return E;
      }
      var Ws = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0 ? v.useLayoutEffect : v.useEffect;
      function wp(n) {
        var o = n.store, a = n.context, l = n.children, c = (0, v.useMemo)(function() {
          return { store: o, subscription: Bs(o) };
        }, [o]), d = (0, v.useMemo)(function() {
          return o.getState();
        }, [o]);
        Ws(function() {
          var y = c.subscription;
          return y.onStateChange = y.notifyNestedSubs, y.trySubscribe(), d !== o.getState() && y.notifyNestedSubs(), function() {
            y.tryUnsubscribe(), y.onStateChange = null;
          };
        }, [c, d]);
        var u = a || Fs;
        return v.createElement(u.Provider, { value: c }, l);
      }
      function Zt() {
        return Zt = Object.assign ? Object.assign.bind() : function(n) {
          for (var o = 1; o < arguments.length; o++) {
            var a = arguments[o];
            for (var l in a) ({}).hasOwnProperty.call(a, l) && (n[l] = a[l]);
          }
          return n;
        }, Zt.apply(null, arguments);
      }
      function so(n, o) {
        if (n == null) return {};
        var a = {};
        for (var l in n) if ({}.hasOwnProperty.call(n, l)) {
          if (o.indexOf(l) !== -1) continue;
          a[l] = n[l];
        }
        return a;
      }
      var Ep = G(((n) => {
        var o = typeof Symbol == "function" && Symbol.for, a = o ? Symbol.for("react.element") : 60103, l = o ? Symbol.for("react.portal") : 60106, c = o ? Symbol.for("react.fragment") : 60107, d = o ? Symbol.for("react.strict_mode") : 60108, u = o ? Symbol.for("react.profiler") : 60114, y = o ? Symbol.for("react.provider") : 60109, b = o ? Symbol.for("react.context") : 60110, g = o ? Symbol.for("react.async_mode") : 60111, E = o ? Symbol.for("react.concurrent_mode") : 60111, _ = o ? Symbol.for("react.forward_ref") : 60112, N = o ? Symbol.for("react.suspense") : 60113, T = o ? Symbol.for("react.suspense_list") : 60120, O = o ? Symbol.for("react.memo") : 60115, M = o ? Symbol.for("react.lazy") : 60116, Y = o ? Symbol.for("react.block") : 60121, le = o ? Symbol.for("react.fundamental") : 60117, ae = o ? Symbol.for("react.responder") : 60118, se = o ? Symbol.for("react.scope") : 60119;
        function pe(J) {
          if (typeof J == "object" && J) {
            var Ee = J.$$typeof;
            switch (Ee) {
              case a:
                switch (J = J.type, J) {
                  case g:
                  case E:
                  case c:
                  case u:
                  case d:
                  case N:
                    return J;
                  default:
                    switch (J && (J = J.$$typeof), J) {
                      case b:
                      case _:
                      case M:
                      case O:
                      case y:
                        return J;
                      default:
                        return Ee;
                    }
                }
              case l:
                return Ee;
            }
          }
        }
        function be(J) {
          return pe(J) === E;
        }
        n.AsyncMode = g, n.ConcurrentMode = E, n.ContextConsumer = b, n.ContextProvider = y, n.Element = a, n.ForwardRef = _, n.Fragment = c, n.Lazy = M, n.Memo = O, n.Portal = l, n.Profiler = u, n.StrictMode = d, n.Suspense = N, n.isAsyncMode = function(J) {
          return be(J) || pe(J) === g;
        }, n.isConcurrentMode = be, n.isContextConsumer = function(J) {
          return pe(J) === b;
        }, n.isContextProvider = function(J) {
          return pe(J) === y;
        }, n.isElement = function(J) {
          return typeof J == "object" && !!J && J.$$typeof === a;
        }, n.isForwardRef = function(J) {
          return pe(J) === _;
        }, n.isFragment = function(J) {
          return pe(J) === c;
        }, n.isLazy = function(J) {
          return pe(J) === M;
        }, n.isMemo = function(J) {
          return pe(J) === O;
        }, n.isPortal = function(J) {
          return pe(J) === l;
        }, n.isProfiler = function(J) {
          return pe(J) === u;
        }, n.isStrictMode = function(J) {
          return pe(J) === d;
        }, n.isSuspense = function(J) {
          return pe(J) === N;
        }, n.isValidElementType = function(J) {
          return typeof J == "string" || typeof J == "function" || J === c || J === E || J === u || J === d || J === N || J === T || typeof J == "object" && !!J && (J.$$typeof === M || J.$$typeof === O || J.$$typeof === y || J.$$typeof === b || J.$$typeof === _ || J.$$typeof === le || J.$$typeof === ae || J.$$typeof === se || J.$$typeof === Y);
        }, n.typeOf = pe;
      })), xp = G(((n, o) => {
        o.exports = Ep();
      })), _p = G(((n, o) => {
        var a = xp(), l = { childContextTypes: !0, contextType: !0, contextTypes: !0, defaultProps: !0, displayName: !0, getDefaultProps: !0, getDerivedStateFromError: !0, getDerivedStateFromProps: !0, mixins: !0, propTypes: !0, type: !0 }, c = { name: !0, length: !0, prototype: !0, caller: !0, callee: !0, arguments: !0, arity: !0 }, d = { $$typeof: !0, render: !0, defaultProps: !0, displayName: !0, propTypes: !0 }, u = { $$typeof: !0, compare: !0, defaultProps: !0, displayName: !0, propTypes: !0, type: !0 }, y = {};
        y[a.ForwardRef] = d, y[a.Memo] = u;
        function b(Y) {
          return a.isMemo(Y) ? u : y[Y.$$typeof] || l;
        }
        var g = Object.defineProperty, E = Object.getOwnPropertyNames, _ = Object.getOwnPropertySymbols, N = Object.getOwnPropertyDescriptor, T = Object.getPrototypeOf, O = Object.prototype;
        function M(Y, le, ae) {
          if (typeof le != "string") {
            if (O) {
              var se = T(le);
              se && se !== O && M(Y, se, ae);
            }
            var pe = E(le);
            _ && (pe = pe.concat(_(le)));
            for (var be = b(Y), J = b(le), Ee = 0; Ee < pe.length; ++Ee) {
              var L = pe[Ee];
              if (!c[L] && !(ae && ae[L]) && !(J && J[L]) && !(be && be[L])) {
                var U = N(le, L);
                try {
                  g(Y, L, U);
                } catch {
                }
              }
            }
          }
          return Y;
        }
        o.exports = M;
      })), Cp = G(((n) => {
        var o = 60103, a = 60106, l = 60107, c = 60108, d = 60114, u = 60109, y = 60110, b = 60112, g = 60113, E = 60120, _ = 60115, N = 60116;
        if (typeof Symbol == "function" && Symbol.for) {
          var T = Symbol.for;
          o = T("react.element"), a = T("react.portal"), l = T("react.fragment"), c = T("react.strict_mode"), d = T("react.profiler"), u = T("react.provider"), y = T("react.context"), b = T("react.forward_ref"), g = T("react.suspense"), E = T("react.suspense_list"), _ = T("react.memo"), N = T("react.lazy"), T("react.block"), T("react.server.block"), T("react.fundamental"), T("react.debug_trace_mode"), T("react.legacy_hidden");
        }
        function O(M) {
          if (typeof M == "object" && M) {
            var Y = M.$$typeof;
            switch (Y) {
              case o:
                switch (M = M.type, M) {
                  case l:
                  case d:
                  case c:
                  case g:
                  case E:
                    return M;
                  default:
                    switch (M && (M = M.$$typeof), M) {
                      case y:
                      case b:
                      case N:
                      case _:
                      case u:
                        return M;
                      default:
                        return Y;
                    }
                }
              case a:
                return Y;
            }
          }
        }
        n.isContextConsumer = function(M) {
          return O(M) === y;
        };
      })), Sp = G(((n, o) => {
        o.exports = Cp();
      })), qs = Ce(_p()), Tp = Sp(), Op = ["getDisplayName", "methodName", "renderCountProp", "shouldHandleStateChanges", "storeKey", "withRef", "forwardRef", "context"], Np = ["reactReduxForwardedRef"], Pp = [], Dp = [null, null];
      function Ip(n, o) {
        var a = n[1];
        return [o.payload, a + 1];
      }
      function Ks(n, o, a) {
        Ws(function() {
          return n.apply(void 0, o);
        }, a);
      }
      function Rp(n, o, a, l, c, d, u) {
        n.current = l, o.current = c, a.current = !1, d.current && (d.current = null, u());
      }
      function Mp(n, o, a, l, c, d, u, y, b, g) {
        if (n) {
          var E = !1, _ = null, N = function() {
            if (!E) {
              var T = o.getState(), O, M;
              try {
                O = l(T, c.current);
              } catch (Y) {
                M = Y, _ = Y;
              }
              M || (_ = null), O === d.current ? u.current || b() : (d.current = O, y.current = O, u.current = !0, g({ type: "STORE_UPDATED", payload: { error: M } }));
            }
          };
          return a.onStateChange = N, a.trySubscribe(), N(), function() {
            if (E = !0, a.tryUnsubscribe(), a.onStateChange = null, _) throw _;
          };
        }
      }
      var Ap = function() {
        return [null, 0];
      };
      function zp(n, o) {
        o === void 0 && (o = {});
        var a = o, l = a.getDisplayName, c = l === void 0 ? function(se) {
          return "ConnectAdvanced(" + se + ")";
        } : l, d = a.methodName, u = d === void 0 ? "connectAdvanced" : d, y = a.renderCountProp, b = y === void 0 ? void 0 : y, g = a.shouldHandleStateChanges, E = g === void 0 ? !0 : g, _ = a.storeKey, N = _ === void 0 ? "store" : _;
        a.withRef;
        var T = a.forwardRef, O = T === void 0 ? !1 : T, M = a.context, Y = M === void 0 ? Fs : M, le = so(a, Op), ae = Y;
        return function(se) {
          var pe = se.displayName || se.name || "Component", be = c(pe), J = Zt({}, le, { getDisplayName: c, methodName: u, renderCountProp: b, shouldHandleStateChanges: E, storeKey: N, displayName: be, wrappedComponentName: pe, WrappedComponent: se }), Ee = le.pure;
          function L(A) {
            return n(A.dispatch, J);
          }
          var U = Ee ? v.useMemo : function(A) {
            return A();
          };
          function te(A) {
            var X = (0, v.useMemo)(function() {
              var Qe = A.reactReduxForwardedRef, tn = so(A, Np);
              return [A.context, Qe, tn];
            }, [A]), ce = X[0], K = X[1], ee = X[2], ye = (0, v.useMemo)(function() {
              return ce && ce.Consumer && (0, Tp.isContextConsumer)(v.createElement(ce.Consumer, null)) ? ce : ae;
            }, [ce, ae]), Z = (0, v.useContext)(ye), De = !!A.store && !!A.store.getState && !!A.store.dispatch;
            Z && Z.store;
            var q = De ? A.store : Z.store, oe = (0, v.useMemo)(function() {
              return L(q);
            }, [q]), re = (0, v.useMemo)(function() {
              if (!E) return Dp;
              var Qe = Bs(q, De ? null : Z.subscription);
              return [Qe, Qe.notifyNestedSubs.bind(Qe)];
            }, [q, De, Z]), P = re[0], W = re[1], C = (0, v.useMemo)(function() {
              return De ? Z : Zt({}, Z, { subscription: P });
            }, [De, Z, P]), V = (0, v.useReducer)(Ip, Pp, Ap), ie = V[0][0], he = V[1];
            if (ie && ie.error) throw ie.error;
            var xe = (0, v.useRef)(), Ie = (0, v.useRef)(ee), Oe = (0, v.useRef)(), Te = (0, v.useRef)(!1), Ue = U(function() {
              return Oe.current && ee === Ie.current ? Oe.current : oe(q.getState(), ee);
            }, [q, ie, ee]);
            Ks(Rp, [Ie, xe, Te, ee, Ue, Oe, W]), Ks(Mp, [E, q, P, oe, Ie, xe, Te, Oe, W, he], [q, P, oe]);
            var Ke = (0, v.useMemo)(function() {
              return v.createElement(se, Zt({}, Ue, { ref: K }));
            }, [K, se, Ue]);
            return (0, v.useMemo)(function() {
              return E ? v.createElement(ye.Provider, { value: C }, Ke) : Ke;
            }, [ye, Ke, C]);
          }
          var D = Ee ? v.memo(te) : te;
          if (D.WrappedComponent = se, D.displayName = te.displayName = be, O) {
            var w = v.forwardRef(function(A, X) {
              return v.createElement(D, Zt({}, A, { reactReduxForwardedRef: X }));
            });
            return w.displayName = be, w.WrappedComponent = se, (0, qs.default)(w, se);
          }
          return (0, qs.default)(D, se);
        };
      }
      function Qs(n, o) {
        return n === o ? n !== 0 || o !== 0 || 1 / n == 1 / o : n !== n && o !== o;
      }
      function Oi(n, o) {
        if (Qs(n, o)) return !0;
        if (typeof n != "object" || !n || typeof o != "object" || !o) return !1;
        var a = Object.keys(n), l = Object.keys(o);
        if (a.length !== l.length) return !1;
        for (var c = 0; c < a.length; c++) if (!Object.prototype.hasOwnProperty.call(o, a[c]) || !Qs(n[a[c]], o[a[c]])) return !1;
        return !0;
      }
      function Lp(n, o) {
        var a = {}, l = function(d) {
          var u = n[d];
          typeof u == "function" && (a[d] = function() {
            return o(u.apply(void 0, arguments));
          });
        };
        for (var c in n) l(c);
        return a;
      }
      function Ni(n) {
        return function(o, a) {
          var l = n(o, a);
          function c() {
            return l;
          }
          return c.dependsOnOwnProps = !1, c;
        };
      }
      function Ys(n) {
        return n.dependsOnOwnProps !== null && n.dependsOnOwnProps !== void 0 ? !!n.dependsOnOwnProps : n.length !== 1;
      }
      function Gs(n, o) {
        return function(a, l) {
          l.displayName;
          var c = function(d, u) {
            return c.dependsOnOwnProps ? c.mapToProps(d, u) : c.mapToProps(d);
          };
          return c.dependsOnOwnProps = !0, c.mapToProps = function(d, u) {
            c.mapToProps = n, c.dependsOnOwnProps = Ys(n);
            var y = c(d, u);
            return typeof y == "function" && (c.mapToProps = y, c.dependsOnOwnProps = Ys(y), y = c(d, u)), y;
          }, c;
        };
      }
      function jp(n) {
        return typeof n == "function" ? Gs(n) : void 0;
      }
      function Vp(n) {
        return n ? void 0 : Ni(function(o) {
          return { dispatch: o };
        });
      }
      function Up(n) {
        return n && typeof n == "object" ? Ni(function(o) {
          return Lp(n, o);
        }) : void 0;
      }
      var Fp = [jp, Vp, Up];
      function $p(n) {
        return typeof n == "function" ? Gs(n) : void 0;
      }
      function Hp(n) {
        return n ? void 0 : Ni(function() {
          return {};
        });
      }
      var Bp = [$p, Hp];
      function Wp(n, o, a) {
        return Zt({}, a, n, o);
      }
      function qp(n) {
        return function(o, a) {
          a.displayName;
          var l = a.pure, c = a.areMergedPropsEqual, d = !1, u;
          return function(y, b, g) {
            var E = n(y, b, g);
            return d ? (!l || !c(E, u)) && (u = E) : (d = !0, u = E), u;
          };
        };
      }
      function Kp(n) {
        return typeof n == "function" ? qp(n) : void 0;
      }
      function Qp(n) {
        return n ? void 0 : function() {
          return Wp;
        };
      }
      var Yp = [Kp, Qp], Gp = ["initMapStateToProps", "initMapDispatchToProps", "initMergeProps"];
      function Xp(n, o, a, l) {
        return function(c, d) {
          return a(n(c, d), o(l, d), d);
        };
      }
      function Zp(n, o, a, l, c) {
        var d = c.areStatesEqual, u = c.areOwnPropsEqual, y = c.areStatePropsEqual, b = !1, g, E, _, N, T;
        function O(se, pe) {
          return g = se, E = pe, _ = n(g, E), N = o(l, E), T = a(_, N, E), b = !0, T;
        }
        function M() {
          return _ = n(g, E), o.dependsOnOwnProps && (N = o(l, E)), T = a(_, N, E), T;
        }
        function Y() {
          return n.dependsOnOwnProps && (_ = n(g, E)), o.dependsOnOwnProps && (N = o(l, E)), T = a(_, N, E), T;
        }
        function le() {
          var se = n(g, E), pe = !y(se, _);
          return _ = se, pe && (T = a(_, N, E)), T;
        }
        function ae(se, pe) {
          var be = !u(pe, E), J = !d(se, g, pe, E);
          return g = se, E = pe, be && J ? M() : be ? Y() : J ? le() : T;
        }
        return function(se, pe) {
          return b ? ae(se, pe) : O(se, pe);
        };
      }
      function Jp(n, o) {
        var a = o.initMapStateToProps, l = o.initMapDispatchToProps, c = o.initMergeProps, d = so(o, Gp), u = a(n, d), y = l(n, d), b = c(n, d);
        return (d.pure ? Zp : Xp)(u, y, b, n, d);
      }
      var ef = ["pure", "areStatesEqual", "areOwnPropsEqual", "areStatePropsEqual", "areMergedPropsEqual"];
      function Pi(n, o, a) {
        for (var l = o.length - 1; l >= 0; l--) {
          var c = o[l](n);
          if (c) return c;
        }
        return function(d, u) {
          throw Error("Invalid value of type " + typeof n + " for " + a + " argument when connecting component " + u.wrappedComponentName + ".");
        };
      }
      function tf(n, o) {
        return n === o;
      }
      function nf(n) {
        var o = {}, a = o.connectHOC, l = a === void 0 ? zp : a, c = o.mapStateToPropsFactories, d = c === void 0 ? Bp : c, u = o.mapDispatchToPropsFactories, y = u === void 0 ? Fp : u, b = o.mergePropsFactories, g = b === void 0 ? Yp : b, E = o.selectorFactory, _ = E === void 0 ? Jp : E;
        return function(N, T, O, M) {
          M === void 0 && (M = {});
          var Y = M, le = Y.pure, ae = le === void 0 ? !0 : le, se = Y.areStatesEqual, pe = se === void 0 ? tf : se, be = Y.areOwnPropsEqual, J = be === void 0 ? Oi : be, Ee = Y.areStatePropsEqual, L = Ee === void 0 ? Oi : Ee, U = Y.areMergedPropsEqual, te = U === void 0 ? Oi : U, D = so(Y, ef), w = Pi(N, d, "mapStateToProps"), A = Pi(T, y, "mapDispatchToProps"), X = Pi(O, g, "mergeProps");
          return l(_, Zt({ methodName: "connect", getDisplayName: function(ce) {
            return "Connect(" + ce + ")";
          }, shouldHandleStateChanges: !!N, initMapStateToProps: w, initMapDispatchToProps: A, initMergeProps: X, pure: ae, areStatesEqual: pe, areOwnPropsEqual: J, areStatePropsEqual: L, areMergedPropsEqual: te }, D));
        };
      }
      var qe = nf();
      bp(hr.unstable_batchedUpdates);
      var Xs = "SET_MODEL_CURRENT_ROOT_NAME", Zs = "SET_MODEL_CURRENT_NODE", Js = "SET_MODEL_ACTIVE_TAB", el = "TOGGLE_MODEL_SHOW_MARKERS", tl = "TOGGLE_MODEL_SHOW_COMPACT_TEXT", nl = "UPDATE_MODEL_STATE";
      function rf(n) {
        return { type: Xs, currentRootName: n };
      }
      function of(n) {
        return { type: Zs, currentNode: n };
      }
      function rl(n) {
        return { type: Js, tabName: n };
      }
      function af() {
        return { type: el };
      }
      function sf() {
        return { type: tl };
      }
      function ol() {
        return { type: nl };
      }
      var il = "TOGGLE_IS_COLLAPSED", al = "SET_HEIGHT", sl = "SET_SIDE_PANE_WIDTH", En = "SET_EDITORS", xn = "SET_CURRENT_EDITOR_NAME", ll = "UPDATE_CURRENT_EDITOR_IS_READ_ONLY", Wn = "SET_ACTIVE_INSPECTOR_TAB";
      function cl() {
        return { type: il };
      }
      function lf(n) {
        return { type: al, newHeight: n };
      }
      function cf(n) {
        return { type: sl, newWidth: n };
      }
      function ul(n) {
        return { type: En, editors: n };
      }
      function dl(n) {
        return { type: xn, editorName: n };
      }
      function pl(n) {
        return { type: Wn, tabName: n };
      }
      function uf() {
        return { type: ll };
      }
      function fl(n) {
        return n && n.is("element");
      }
      function hl(n) {
        return n && n.is("rootElement");
      }
      function ml(n) {
        return n.getPath ? n.getPath() : n.path;
      }
      function qn(n) {
        return { path: ml(n), stickiness: n.stickiness, index: n.index, isAtEnd: n.isAtEnd, isAtStart: n.isAtStart, offset: n.offset, textNode: n.textNode && n.textNode.data };
      }
      var Xe = class {
        static group(...n) {
          console.group(...n);
        }
        static groupEnd(...n) {
          console.groupEnd(...n);
        }
        static log(...n) {
          console.log(...n);
        }
        static warn(...n) {
          console.warn(...n);
        }
      }, df = 0;
      function pf(n) {
        let o = { editors: {}, options: {} };
        if (typeof n[0] == "string") Xe.warn(`[CKEditorInspector] The CKEditorInspector.attach( '${n[0]}', editor ) syntax has been deprecated and will be removed in the near future. To pass a name of an editor instance, use CKEditorInspector.attach( { '${n[0]}': editor } ) instead. Learn more in https://github.com/ckeditor/ckeditor5-inspector/blob/master/README.md.`), o.editors[n[0]] = n[1];
        else {
          if (hf(n[0])) o.editors[ff()] = n[0];
          else for (let a in n[0]) o.editors[a] = n[0][a];
          o.options = n[1] || o.options;
        }
        return o;
      }
      function ff() {
        return `editor-${++df}`;
      }
      function gl(n) {
        return [...n][0][0] || "";
      }
      function hf(n) {
        return !!n.model && !!n.editing;
      }
      function yl(n, o) {
        let a = Math.min(n.length, o.length);
        for (let l = 0; l < a; l++) if (n[l] != o[l]) return l;
        return n.length == o.length ? "same" : n.length < o.length ? "prefix" : "extension";
      }
      var lo = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.stringifyPath = n.quoteKey = n.isValidVariableName = n.IS_VALID_IDENTIFIER = n.quoteString = void 0;
        var o = /[\\\'\x00-\x1f\x7f-\x9f\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g, a = /* @__PURE__ */ new Map([["\b", "\\b"], ["	", "\\t"], [`
`, "\\n"], ["\f", "\\f"], ["\r", "\\r"], ["'", "\\'"], ['"', '\\"'], ["\\", "\\\\"]]);
        function l(g) {
          return a.get(g) || `\\u${`0000${g.charCodeAt(0).toString(16)}`.slice(-4)}`;
        }
        function c(g) {
          return `'${g.replace(o, l)}'`;
        }
        n.quoteString = c;
        var d = new Set("break else new var case finally return void catch for switch while continue function this with default if throw delete in try do instanceof typeof abstract enum int short boolean export interface static byte extends long super char final native synchronized class float package throws const goto private transient debugger implements protected volatile double import public let yield".split(" "));
        n.IS_VALID_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
        function u(g) {
          return typeof g == "string" && !d.has(g) && n.IS_VALID_IDENTIFIER.test(g);
        }
        n.isValidVariableName = u;
        function y(g, E) {
          return u(g) ? g : E(g);
        }
        n.quoteKey = y;
        function b(g, E) {
          let _ = "";
          for (let N of g) u(N) ? _ += `.${N}` : _ += `[${E(N)}]`;
          return _;
        }
        n.stringifyPath = b;
      })), bl = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.FunctionParser = n.dedentFunction = n.functionToString = n.USED_METHOD_KEY = void 0;
        var o = lo(), a = { " "() {
        } }[" "].toString().charAt(0) === '"', l = { Function: "function ", GeneratorFunction: "function* ", AsyncFunction: "async function ", AsyncGeneratorFunction: "async function* " }, c = { Function: "", GeneratorFunction: "*", AsyncFunction: "async ", AsyncGeneratorFunction: "async *" }, d = new Set("case delete else in instanceof new return throw typeof void , ; : + - ! ~ & | ^ * / % < > ? =".split(" "));
        n.USED_METHOD_KEY = /* @__PURE__ */ new WeakSet(), n.functionToString = (b, g, E, _) => {
          let N = typeof _ == "string" ? _ : void 0;
          return N !== void 0 && n.USED_METHOD_KEY.add(b), new y(b, g, E, N).stringify();
        };
        function u(b) {
          let g;
          for (let E of b.split(`
`).slice(1)) {
            let _ = /^[\s\t]+/.exec(E);
            if (!_) return b;
            let [N] = _;
            (g === void 0 || N.length < g.length) && (g = N);
          }
          return g ? b.split(`
${g}`).join(`
`) : b;
        }
        n.dedentFunction = u;
        var y = class {
          constructor(b, g, E, _) {
            this.fn = b, this.indent = g, this.next = E, this.key = _, this.pos = 0, this.hadKeyword = !1, this.fnString = Function.prototype.toString.call(b), this.fnType = b.constructor.name, this.keyQuote = _ === void 0 ? "" : o.quoteKey(_, E), this.keyPrefix = _ === void 0 ? "" : `${this.keyQuote}:${g ? " " : ""}`, this.isMethodCandidate = _ === void 0 ? !1 : this.fn.name === "" || this.fn.name === _;
          }
          stringify() {
            let b = this.tryParse();
            return b ? u(b) : `${this.keyPrefix}void ${this.next(this.fnString)}`;
          }
          getPrefix() {
            return this.isMethodCandidate && !this.hadKeyword ? c[this.fnType] + this.keyQuote : this.keyPrefix + l[this.fnType];
          }
          tryParse() {
            if (this.fnString[this.fnString.length - 1] !== "}") return this.keyPrefix + this.fnString;
            if (this.fn.name) {
              let g = this.tryStrippingName();
              if (g) return g;
            }
            let b = this.pos;
            if (this.consumeSyntax() === "class") return this.fnString;
            if (this.pos = b, this.tryParsePrefixTokens()) {
              let g = this.tryStrippingName();
              if (g) return g;
              let E = this.pos;
              switch (this.consumeSyntax("WORD_LIKE")) {
                case "WORD_LIKE":
                  this.isMethodCandidate && !this.hadKeyword && (E = this.pos);
                case "()":
                  if (this.fnString.substr(this.pos, 2) === "=>") return this.keyPrefix + this.fnString;
                  this.pos = E;
                case '"':
                case "'":
                case "[]":
                  return this.getPrefix() + this.fnString.substr(this.pos);
              }
            }
          }
          tryStrippingName() {
            if (a) return;
            let b = this.pos, g = this.fnString.substr(this.pos, this.fn.name.length);
            if (g === this.fn.name && (this.pos += g.length, this.consumeSyntax() === "()" && this.consumeSyntax() === "{}" && this.pos === this.fnString.length)) return (this.isMethodCandidate || !o.isValidVariableName(g)) && (b += g.length), this.getPrefix() + this.fnString.substr(b);
            this.pos = b;
          }
          tryParsePrefixTokens() {
            let b = this.pos;
            switch (this.hadKeyword = !1, this.fnType) {
              case "AsyncFunction":
                if (this.consumeSyntax() !== "async") return !1;
                b = this.pos;
              case "Function":
                return this.consumeSyntax() === "function" ? this.hadKeyword = !0 : this.pos = b, !0;
              case "AsyncGeneratorFunction":
                if (this.consumeSyntax() !== "async") return !1;
              case "GeneratorFunction":
                let g = this.consumeSyntax();
                return g === "function" && (g = this.consumeSyntax(), this.hadKeyword = !0), g === "*";
            }
          }
          consumeSyntax(b) {
            let g = this.consumeMatch(/^(?:([A-Za-z_0-9$\xA0-\uFFFF]+)|=>|\+\+|\-\-|.)/);
            if (!g) return;
            let [E, _] = g;
            if (this.consumeWhitespace(), _) return b || _;
            switch (E) {
              case "(":
                return this.consumeSyntaxUntil("(", ")");
              case "[":
                return this.consumeSyntaxUntil("[", "]");
              case "{":
                return this.consumeSyntaxUntil("{", "}");
              case "`":
                return this.consumeTemplate();
              case '"':
                return this.consumeRegExp(/^(?:[^\\"]|\\.)*"/, '"');
              case "'":
                return this.consumeRegExp(/^(?:[^\\']|\\.)*'/, "'");
            }
            return E;
          }
          consumeSyntaxUntil(b, g) {
            let E = !0;
            for (; ; ) {
              let _ = this.consumeSyntax();
              if (_ === g) return b + g;
              if (!_ || _ === ")" || _ === "]" || _ === "}") return;
              _ === "/" && E && this.consumeMatch(/^(?:\\.|[^\\\/\n[]|\[(?:\\.|[^\]])*\])+\/[a-z]*/) ? (E = !1, this.consumeWhitespace()) : E = d.has(_);
            }
          }
          consumeMatch(b) {
            let g = b.exec(this.fnString.substr(this.pos));
            return g && (this.pos += g[0].length), g;
          }
          consumeRegExp(b, g) {
            let E = b.exec(this.fnString.substr(this.pos));
            if (E) return this.pos += E[0].length, this.consumeWhitespace(), g;
          }
          consumeTemplate() {
            for (; ; ) {
              if (this.consumeMatch(/^(?:[^`$\\]|\\.|\$(?!{))*/), this.fnString[this.pos] === "`") return this.pos++, this.consumeWhitespace(), "`";
              if (!(this.fnString.substr(this.pos, 2) === "${" && (this.pos += 2, this.consumeWhitespace(), this.consumeSyntaxUntil("{", "}")))) return;
            }
          }
          consumeWhitespace() {
            this.consumeMatch(/^(?:\s|\/\/.*|\/\*[^]*?\*\/)*/);
          }
        };
        n.FunctionParser = y;
      })), mf = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.arrayToString = void 0, n.arrayToString = (o, a, l) => {
          let c = o.map(function(u, y) {
            let b = l(u, y);
            return b === void 0 ? String(b) : a + b.split(`
`).join(`
${a}`);
          }).join(a ? `,
` : ","), d = a && c ? `
` : "";
          return `[${d}${c}${d}]`;
        };
      })), gf = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.objectToString = void 0;
        var o = lo(), a = bl(), l = mf();
        n.objectToString = (y, b, g, E) => {
          if (typeof Buffer == "function" && Buffer.isBuffer(y)) return `Buffer.from(${g(y.toString("base64"))}, 'base64')`;
          if (typeof sp == "object" && y === sp) return d(y, b, g);
          let _ = u[Object.prototype.toString.call(y)];
          return _ ? _(y, b, g, E) : void 0;
        };
        var c = (y, b, g, E) => {
          let _ = b ? `
` : "", N = b ? " " : "", T = Object.keys(y).reduce(function(O, M) {
            let Y = y[M], le = g(Y, M);
            if (le === void 0) return O;
            let ae = le.split(`
`).join(`
${b}`);
            return a.USED_METHOD_KEY.has(Y) ? (O.push(`${b}${ae}`), O) : (O.push(`${b}${o.quoteKey(M, g)}:${N}${ae}`), O);
          }, []).join(`,${_}`);
          return T === "" ? "{}" : `{${_}${T}${_}}`;
        }, d = (y, b, g) => `Function(${g("return this")})()`, u = { "[object Array]": l.arrayToString, "[object Object]": c, "[object Error]": (y, b, g) => `new Error(${g(y.message)})`, "[object Date]": (y) => `new Date(${y.getTime()})`, "[object String]": (y, b, g) => `new String(${g(y.toString())})`, "[object Number]": (y) => `new Number(${y})`, "[object Boolean]": (y) => `new Boolean(${y})`, "[object Set]": (y, b, g) => `new Set(${g(Array.from(y))})`, "[object Map]": (y, b, g) => `new Map(${g(Array.from(y))})`, "[object RegExp]": String, "[object global]": d, "[object Window]": d };
      })), yf = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.toString = void 0;
        var o = lo(), a = gf(), l = bl(), c = { string: o.quoteString, number: (d) => Object.is(d, -0) ? "-0" : String(d), boolean: String, symbol: (d, u, y) => {
          let b = Symbol.keyFor(d);
          return b === void 0 ? `Symbol(${y(d.description)})` : `Symbol.for(${y(b)})`;
        }, bigint: (d, u, y) => `BigInt(${y(String(d))})`, undefined: String, object: a.objectToString, function: l.functionToString };
        n.toString = (d, u, y, b) => d === null ? "null" : c[typeof d](d, u, y, b);
      })), bf = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.stringify = void 0;
        var o = yf(), a = lo(), l = Symbol("root");
        function c(u, y, b, g = {}) {
          let E = typeof b == "string" ? b : " ".repeat(b || 0), _ = [], N = /* @__PURE__ */ new Set(), T = /* @__PURE__ */ new Map(), O = /* @__PURE__ */ new Map(), M = 0, { maxDepth: Y = 100, references: le = !1, skipUndefinedProperties: ae = !1, maxValues: se = 1e5 } = g, pe = d(y), be = (L, U) => {
            if (++M > se || ae && L === void 0 || _.length > Y) return;
            if (U === void 0) return pe(L, E, be, U);
            _.push(U);
            let te = J(L, U === l ? void 0 : U);
            return _.pop(), te;
          }, J = le ? (L, U) => {
            if (L !== null && (typeof L == "object" || typeof L == "function" || typeof L == "symbol")) {
              if (T.has(L)) return O.set(_.slice(1), T.get(L)), pe(void 0, E, be, U);
              T.set(L, _.slice(1));
            }
            return pe(L, E, be, U);
          } : (L, U) => {
            if (N.has(L)) return;
            N.add(L);
            let te = pe(L, E, be, U);
            return N.delete(L), te;
          }, Ee = be(u, l);
          if (O.size) {
            let L = E ? " " : "", U = E ? `
` : "", te = `var x${L}=${L}${Ee};${U}`;
            for (let [D, w] of O.entries()) {
              let A = a.stringifyPath(D, be), X = a.stringifyPath(w, be);
              te += `x${A}${L}=${L}x${X};${U}`;
            }
            return `(function${L}()${L}{${U}${te}return x;${U}}())`;
          }
          return Ee;
        }
        n.stringify = c;
        function d(u) {
          return u ? (y, b, g, E) => u(y, b, (_) => o.toString(_, b, g, E), E) : o.toString;
        }
      }))();
      function co(n, o = !0) {
        if (n === void 0) return "undefined";
        if (typeof n == "function") return "function() {…}";
        let a = (0, bf.stringify)(n, vf, null, { maxDepth: 2 });
        return o ? a : a.replace(/(^"|"$)/g, "");
      }
      function Ze(n) {
        let o = {};
        for (let a in n) o[a] = n[a], o[a].value = co(o[a].value);
        return o;
      }
      function vl(n, o) {
        return n.length > o ? n.substr(0, o) + `… [${n.length - o} characters left]` : n;
      }
      function vf(n, o, a) {
        return typeof n == "string" ? `"${n.replaceAll("'", '\\"')}"` : a(n);
      }
      var Di = "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_", kl = ["#03a9f4", "#fb8c00", "#009688", "#e91e63", "#4caf50", "#00bcd4", "#607d8b", "#cddc39", "#9c27b0", "#f44336", "#6d4c41", "#8bc34a", "#3f51b5", "#2196f3", "#f4511e", "#673ab7", "#ffb300"];
      function wl(n) {
        if (!n) return [];
        let o = [...n.model.document.roots];
        return o.filter(({ rootName: a }) => a !== "$graveyard").concat(o.filter(({ rootName: a }) => a === "$graveyard"));
      }
      function kf(n, o) {
        if (!n) return [];
        let a = [], l = n.model;
        for (let c of l.document.selection.getRanges()) c.root.rootName === o && a.push({ type: "selection", start: qn(c.start), end: qn(c.end) });
        return a;
      }
      function wf(n, o) {
        if (!n) return [];
        let a = [], l = n.model, c = 0;
        for (let d of l.markers) {
          let { name: u, affectsData: y, managedUsingOperations: b } = d, g = d.getStart(), E = d.getEnd();
          g.root.rootName === o && a.push({ type: "marker", marker: d, name: u, affectsData: y, managedUsingOperations: b, presentation: { color: kl[c++ % (kl.length - 1)] }, start: qn(g), end: qn(E) });
        }
        return a;
      }
      function Ef({ currentEditor: n, currentRootName: o, ranges: a, markers: l }) {
        return n ? [xl(n.model.document.getRoot(o), [...a, ...l])] : [];
      }
      function El(n, o) {
        let a = { editorNode: o, properties: {}, attributes: {} };
        fl(o) ? (hl(o) ? (a.type = "RootElement", a.name = o.rootName, a.url = `${Di}rootelement-RootElement.html`) : (a.type = "Element", a.name = o.name, a.url = `${Di}element-Element.html`), a.properties = { childCount: { value: o.childCount }, startOffset: { value: o.startOffset }, endOffset: { value: o.endOffset }, maxOffset: { value: o.maxOffset } }) : (a.name = o.data, a.type = "Text", a.url = `${Di}text-Text.html`, a.properties = { startOffset: { value: o.startOffset }, endOffset: { value: o.endOffset }, offsetSize: { value: o.offsetSize } }), a.properties.path = { value: ml(o) }, Cl(o).forEach(([l, c]) => {
          a.attributes[l] = { value: c };
        }), a.properties = Ze(a.properties), a.attributes = Ze(a.attributes);
        for (let l in a.attributes) {
          let c = {}, d = n.model.schema.getAttributeProperties(l);
          for (let u in d) c[u] = { value: d[u] };
          a.attributes[l].subProperties = Ze(c);
        }
        return a;
      }
      function xl(n, o) {
        let a = {}, { startOffset: l, endOffset: c } = n;
        return Object.assign(a, { startOffset: l, endOffset: c, node: n, path: n.getPath(), positionsBefore: [], positionsAfter: [] }), fl(n) ? xf(a, o) : Cf(a), a;
      }
      function xf(n, o) {
        let a = n.node;
        Object.assign(n, { type: "element", name: a.name, children: [], maxOffset: a.maxOffset, positions: [] });
        for (let l of a.getChildren()) n.children.push(xl(l, o));
        _f(n, o), n.attributes = _l(a);
      }
      function _f(n, o) {
        for (let a of o) {
          let l = Sf(n, a);
          for (let c of l) {
            let d = c.offset;
            if (d === 0) {
              let u = n.children[0];
              u ? u.positionsBefore.push(c) : n.positions.push(c);
            } else if (d === n.maxOffset) {
              let u = n.children[n.children.length - 1];
              u ? u.positionsAfter.push(c) : n.positions.push(c);
            } else {
              let u = c.isEnd ? 0 : n.children.length - 1, y = n.children[u];
              for (; y; ) {
                if (y.startOffset === d) {
                  y.positionsBefore.push(c);
                  break;
                }
                if (y.endOffset === d) {
                  let b = n.children[u + 1], g = y.type === "text" && b && b.type === "element", E = y.type === "element" && b && b.type === "text", _ = y.type === "text" && b && b.type === "text";
                  c.isEnd && (g || E || _) ? b.positionsBefore.push(c) : y.positionsAfter.push(c);
                  break;
                }
                if (y.startOffset < d && y.endOffset > d) {
                  y.positions.push(c);
                  break;
                }
                u += c.isEnd ? 1 : -1, y = n.children[u];
              }
            }
          }
        }
      }
      function Cf(n) {
        let o = n.node;
        Object.assign(n, { type: "text", text: o.data, positions: [], presentation: { dontRenderAttributeValue: !0 } }), n.attributes = _l(o);
      }
      function _l(n) {
        let o = Cl(n).map(([a, l]) => [a, co(l, !1)]);
        return new Map(o);
      }
      function Cl(n) {
        return [...n.getAttributes()].sort(([o], [a]) => o < a ? -1 : 1);
      }
      function Sf(n, o) {
        let a = n.path, l = o.start.path, c = o.end.path, d = [];
        return Sl(a, l) && d.push({ offset: l[l.length - 1], isEnd: !1, presentation: o.presentation || null, type: o.type, name: o.name || null }), Sl(a, c) && d.push({ offset: c[c.length - 1], isEnd: !0, presentation: o.presentation || null, type: o.type, name: o.name || null }), d;
      }
      function Sl(n, o) {
        return n.length === o.length - 1 && yl(n, o) === "prefix";
      }
      var Tf = class {
        constructor(n) {
          this._config = n;
        }
        startListening(n) {
          n.model.document.on("change", this._config.onModelChange), n.editing.view.on("render", this._config.onViewRender), n.on("change:isReadOnly", this._config.onReadOnlyChange);
        }
        stopListening(n) {
          n.model.document.off("change", this._config.onModelChange), n.editing.view.off("render", this._config.onViewRender), n.off("change:isReadOnly", this._config.onReadOnlyChange);
        }
      };
      function _n(n) {
        return n.editors.get(n.currentEditorName);
      }
      var et = class {
        static set(n, o) {
          window.localStorage.setItem("ck5-inspector-" + n, o);
        }
        static get(n) {
          return window.localStorage.getItem("ck5-inspector-" + n);
        }
      }, Of = "active-model-tab-name", Tl = "model-show-markers", Ol = "model-compact-text";
      function Nf(n, o, a) {
        let l = Pf(n, o, a);
        return l && (l.ui = Df(l.ui, a)), l;
      }
      function Pf(n, o, a) {
        if (n.ui.activeTab !== "Model") return o;
        if (!o) return Nl(n, o);
        switch (a.type) {
          case Xs:
            return If(n, o, a);
          case Zs:
            return { ...o, currentNode: a.currentNode, currentNodeDefinition: El(_n(n), a.currentNode) };
          case Wn:
          case nl:
            return { ...o, ...Ii(n, o) };
          case En:
          case xn:
            return Nl(n, o);
          default:
            return o;
        }
      }
      function Df(n, o) {
        if (!n) return { activeTab: et.get("active-model-tab-name") || "Inspect", showMarkers: et.get(Tl) === "true", showCompactText: et.get(Ol) === "true" };
        switch (o.type) {
          case Js:
            return Rf(n, o);
          case el:
            return Mf(n);
          case tl:
            return Af(n);
          default:
            return n;
        }
      }
      function If(n, o, a) {
        let l = a.currentRootName;
        return { ...o, ...Ii(n, o, { currentRootName: l }), currentNode: null, currentNodeDefinition: null, currentRootName: l };
      }
      function Rf(n, o) {
        return et.set(Of, o.tabName), { ...n, activeTab: o.tabName };
      }
      function Mf(n) {
        let o = !n.showMarkers;
        return et.set(Tl, o), { ...n, showMarkers: o };
      }
      function Af(n) {
        let o = !n.showCompactText;
        return et.set(Ol, o), { ...n, showCompactText: o };
      }
      function Nl(n, o = {}) {
        let a = _n(n);
        if (!a) return { ui: o.ui };
        let l = wl(a)[0].rootName;
        return { ...o, ...Ii(n, o, { currentRootName: l }), currentRootName: l, currentNode: null, currentNodeDefinition: null };
      }
      function Ii(n, o, a) {
        let l = _n(n), c = { ...o, ...a }, d = c.currentRootName, u = kf(l, d), y = wf(l, d), b = Ef({ currentEditor: l, currentRootName: c.currentRootName, ranges: u, markers: y }), g = c.currentNode, E = c.currentNodeDefinition;
        return g ? g.root.rootName !== d || !hl(g) && !g.parent ? (g = null, E = null) : E = El(l, g) : E = null, { treeDefinition: b, currentNode: g, currentNodeDefinition: E, ranges: u, markers: y };
      }
      var Pl = "SET_VIEW_CURRENT_ROOT_NAME", Dl = "SET_VIEW_CURRENT_NODE", Il = "SET_VIEW_ACTIVE_TAB", Rl = "TOGGLE_VIEW_SHOW_ELEMENT_TYPES", Ml = "UPDATE_VIEW_STATE";
      function zf(n) {
        return { type: Pl, currentRootName: n };
      }
      function Lf(n) {
        return { type: Dl, currentNode: n };
      }
      function Al(n) {
        return { type: Il, tabName: n };
      }
      function jf() {
        return { type: Rl };
      }
      function Ri() {
        return { type: Ml };
      }
      function Jt(n) {
        return n && n.name;
      }
      function Mi(n) {
        return n && Jt(n) && n.is("attributeElement");
      }
      function Ai(n) {
        return n && Jt(n) && n.is("emptyElement");
      }
      function zi(n) {
        return n && Jt(n) && n.is("uiElement");
      }
      function Li(n) {
        return n && Jt(n) && n.is("rawElement");
      }
      function Vf(n) {
        return n && Jt(n) && n.is("editableElement");
      }
      function uo(n) {
        return n && n.is("rootElement");
      }
      function po(n) {
        return { path: [...n.parent.getPath(), n.offset], offset: n.offset, isAtEnd: n.isAtEnd, isAtStart: n.isAtStart, parent: Uf(n.parent) };
      }
      function Uf(n) {
        return Jt(n) ? Mi(n) ? "attribute:" + n.name : uo(n) ? "root:" + n.name : "container:" + n.name : n.data;
      }
      var Nt = "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view", Ff = `&lt;!--The View UI element content has been skipped. <a href="${Nt}_uielement-UIElement.html" target="_blank">Find out why</a>. --&gt;`, $f = `&lt;!--The View raw element content has been skipped. <a href="${Nt}_rawelement-RawElement.html" target="_blank">Find out why</a>. --&gt;`;
      function zl(n) {
        return n ? [...n.editing.view.document.roots] : [];
      }
      function Hf(n, o) {
        if (!n) return [];
        let a = [], l = n.editing.view.document.selection;
        for (let c of l.getRanges()) c.root.rootName === o && a.push({ type: "selection", start: po(c.start), end: po(c.end) });
        return a;
      }
      function Bf({ currentEditor: n, currentRootName: o, ranges: a }) {
        return !n || !o ? null : [jl(n.editing.view.document.getRoot(o), [...a])];
      }
      function Ll(n) {
        let o = { editorNode: n, properties: {}, attributes: {}, customProperties: {} };
        if (Jt(n)) {
          uo(n) ? (o.type = "RootEditableElement", o.name = n.rootName, o.url = `${Nt}_rooteditableelement-RootEditableElement.html`) : (o.name = n.name, Mi(n) ? (o.type = "AttributeElement", o.url = `${Nt}_attributeelement-AttributeElement.html`) : Ai(n) ? (o.type = "EmptyElement", o.url = `${Nt}_emptyelement-EmptyElement.html`) : zi(n) ? (o.type = "UIElement", o.url = `${Nt}_uielement-UIElement.html`) : Li(n) ? (o.type = "RawElement", o.url = `${Nt}_rawelement-RawElement.html`) : Vf(n) ? (o.type = "EditableElement", o.url = `${Nt}_editableelement-EditableElement.html`) : (o.type = "ContainerElement", o.url = `${Nt}_containerelement-ContainerElement.html`)), Fl(n).forEach(([a, l]) => {
            o.attributes[a] = { value: l };
          }), o.properties = { index: { value: n.index }, isEmpty: { value: n.isEmpty }, childCount: { value: n.childCount } };
          for (let [a, l] of n.getCustomProperties()) typeof a == "symbol" && (a = a.toString()), o.customProperties[a] = { value: l };
        } else o.name = n.data, o.type = "Text", o.url = `${Nt}_text-Text.html`, o.properties = { index: { value: n.index } };
        return o.properties = Ze(o.properties), o.customProperties = Ze(o.customProperties), o.attributes = Ze(o.attributes), o;
      }
      function jl(n, o) {
        let a = {};
        return Object.assign(a, { index: n.index, path: n.getPath(), node: n, positionsBefore: [], positionsAfter: [] }), Jt(n) ? Wf(a, o) : qf(a, o), a;
      }
      function Wf(n, o) {
        let a = n.node;
        Object.assign(n, { type: "element", children: [], positions: [] }), n.name = a.name, Mi(a) ? n.elementType = "attribute" : uo(a) ? n.elementType = "root" : Ai(a) ? n.elementType = "empty" : zi(a) ? n.elementType = "ui" : Li(a) ? n.elementType = "raw" : n.elementType = "container", Ai(a) ? n.presentation = { isEmpty: !0 } : zi(a) ? n.children.push({ type: "comment", text: Ff }) : Li(a) && n.children.push({ type: "comment", text: $f });
        for (let l of a.getChildren()) n.children.push(jl(l, o));
        Kf(n, o), n.attributes = Qf(a);
      }
      function qf(n, o) {
        Object.assign(n, { type: "text", startOffset: 0, text: n.node.data, positions: [] });
        for (let a of o) {
          let l = Vl(n, a);
          n.positions.push(...l);
        }
      }
      function Kf(n, o) {
        for (let a of o) {
          let l = Vl(n, a);
          for (let c of l) {
            let d = c.offset;
            if (d === 0) {
              let u = n.children[0];
              u ? u.positionsBefore.push(c) : n.positions.push(c);
            } else if (d === n.children.length) {
              let u = n.children[n.children.length - 1];
              u ? u.positionsAfter.push(c) : n.positions.push(c);
            } else {
              let u = c.isEnd ? 0 : n.children.length - 1, y = n.children[u];
              for (; y; ) {
                if (y.index === d) {
                  y.positionsBefore.push(c);
                  break;
                }
                if (y.index + 1 === d) {
                  y.positionsAfter.push(c);
                  break;
                }
                u += c.isEnd ? 1 : -1, y = n.children[u];
              }
            }
          }
        }
      }
      function Vl(n, o) {
        let a = n.path, l = o.start.path, c = o.end.path, d = [];
        return Ul(a, l) && d.push({ offset: l[l.length - 1], isEnd: !1, presentation: o.presentation || null, type: o.type, name: o.name || null }), Ul(a, c) && d.push({ offset: c[c.length - 1], isEnd: !0, presentation: o.presentation || null, type: o.type, name: o.name || null }), d;
      }
      function Ul(n, o) {
        return n.length === o.length - 1 && yl(n, o) === "prefix";
      }
      function Qf(n) {
        let o = Fl(n).map(([a, l]) => [a, co(l, !1)]);
        return new Map(o);
      }
      function Fl(n) {
        return [...n.getAttributes()].sort(([o], [a]) => o.toUpperCase() < a.toUpperCase() ? -1 : 1);
      }
      var Yf = "active-view-tab-name", $l = "view-element-types";
      function Gf(n, o, a) {
        let l = Xf(n, o, a);
        return l && (l.ui = Zf(n, l.ui, a)), l;
      }
      function Xf(n, o, a) {
        if (n.ui.activeTab !== "View") return o;
        if (!o) return Hl(n, o);
        switch (a.type) {
          case Pl:
            return Jf(n, o, a);
          case Dl:
            return { ...o, currentNode: a.currentNode, currentNodeDefinition: Ll(a.currentNode) };
          case Wn:
          case Ml:
            return { ...o, ...ji(n, o) };
          case En:
          case xn:
            return Hl(n, o);
          default:
            return o;
        }
      }
      function Zf(n, o, a) {
        if (!o) return { activeTab: et.get("active-view-tab-name") || "Inspect", showElementTypes: et.get($l) === "true" };
        switch (a.type) {
          case Il:
            return eh(o, a);
          case Rl:
            return th(n, o);
          default:
            return o;
        }
      }
      function Jf(n, o, a) {
        let l = a.currentRootName;
        return { ...o, ...ji(n, o, { currentRootName: l }), currentNode: null, currentNodeDefinition: null, currentRootName: l };
      }
      function eh(n, o) {
        return et.set(Yf, o.tabName), { ...n, activeTab: o.tabName };
      }
      function th(n, o) {
        let a = !o.showElementTypes;
        return et.set($l, a), { ...o, showElementTypes: a };
      }
      function Hl(n, o = {}) {
        let a = zl(_n(n)), l = a[0] ? a[0].rootName : null;
        return { ...o, ...ji(n, o, { currentRootName: l }), currentRootName: l, currentNode: null, currentNodeDefinition: null };
      }
      function ji(n, o, a) {
        let l = { ...o, ...a }, c = l.currentRootName, d = Hf(_n(n), c), u = Bf({ currentEditor: _n(n), currentRootName: c, ranges: d }), y = l.currentNode, b = l.currentNodeDefinition;
        return y ? y.root.rootName !== c || !uo(y) && !y.parent ? (y = null, b = null) : b = Ll(y) : b = null, { treeDefinition: u, currentNode: y, currentNodeDefinition: b, ranges: d };
      }
      var Bl = "SET_COMMANDS_CURRENT_COMMAND_NAME", Wl = "UPDATE_COMMANDS_STATE";
      function nh(n) {
        return { type: Bl, currentCommandName: n };
      }
      function Vi() {
        return { type: Wl };
      }
      function ql({ editors: n, currentEditorName: o }, a) {
        if (!a) return null;
        let l = n.get(o).commands.get(a);
        return { currentCommandName: a, type: "Command", url: "https://ckeditor.com/docs/ckeditor5/latest/api/module_core_command-Command.html", properties: Ze({ isEnabled: { value: l.isEnabled }, value: { value: l.value } }), command: l };
      }
      function Kl({ editors: n, currentEditorName: o }) {
        if (!n.get(o)) return [];
        let a = [];
        for (let [l, c] of n.get(o).commands) {
          let d = [];
          c.value !== void 0 && d.push(["value", co(c.value, !1)]), a.push({ name: l, type: "element", children: [], node: l, attributes: d, presentation: { isEmpty: !0, cssClass: ["ck-inspector-tree-node_tagless", c.isEnabled ? "" : "ck-inspector-tree-node_disabled"].join(" ") } });
        }
        return a.sort((l, c) => l.name > c.name ? 1 : -1);
      }
      function rh(n, o, a) {
        if (n.ui.activeTab !== "Commands") return o;
        if (!o) return Ql(n, o);
        switch (a.type) {
          case Bl:
            return { ...o, currentCommandDefinition: ql(n, a.currentCommandName), currentCommandName: a.currentCommandName };
          case Wn:
          case Wl:
            return { ...o, currentCommandDefinition: ql(n, o.currentCommandName), treeDefinition: Kl(n) };
          case En:
          case xn:
            return Ql(n, o);
          default:
            return o;
        }
      }
      function Ql(n, o = {}) {
        return { ...o, currentCommandName: null, currentCommandDefinition: null, treeDefinition: Kl(n) };
      }
      var Yl = "SET_SCHEMA_CURRENT_DEFINITION_NAME";
      function Ui(n) {
        return { type: Yl, currentSchemaDefinitionName: n };
      }
      var oh = ["isBlock", "isInline", "isObject", "isContent", "isLimit", "isSelectable"];
      function Gl({ editors: n, currentEditorName: o }, a) {
        if (!a) return null;
        let l = n.get(o).model.schema, c = l.getDefinitions()[a], d = {}, u = {}, y = {}, b = {};
        for (let g of oh) c[g] && (d[g] = { value: c[g] });
        for (let g of c.allowChildren.sort()) u[g] = { value: !0, title: `Click to see the definition of ${g}` };
        for (let g of c.allowIn.sort()) y[g] = { value: !0, title: `Click to see the definition of ${g}` };
        for (let g of c.allowAttributes.sort()) b[g] = { value: !0 };
        b = Ze(b);
        for (let g in b) {
          let E = l.getAttributeProperties(g), _ = {};
          for (let N in E) _[N] = { value: E[N] };
          b[g].subProperties = Ze(_);
        }
        return { currentSchemaDefinitionName: a, type: "SchemaCompiledItemDefinition", urls: { general: "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_schema-SchemaCompiledItemDefinition.html", allowAttributes: "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_schema-SchemaItemDefinition.html#member-allowAttributes", allowChildren: "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_schema-SchemaItemDefinition.html#member-allowChildren", allowIn: "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_schema-SchemaItemDefinition.html#member-allowIn" }, properties: Ze(d), allowChildren: Ze(u), allowIn: Ze(y), allowAttributes: b, definition: c };
      }
      function Xl({ editors: n, currentEditorName: o }) {
        if (!n.get(o)) return [];
        let a = [], l = n.get(o).model.schema.getDefinitions();
        for (let c in l) a.push({ name: c, type: "element", children: [], node: c, attributes: [], presentation: { isEmpty: !0, cssClass: "ck-inspector-tree-node_tagless" } });
        return a.sort((c, d) => c.name > d.name ? 1 : -1);
      }
      function ih(n, o, a) {
        if (n.ui.activeTab !== "Schema") return o;
        if (!o) return Zl(n, o);
        switch (a.type) {
          case Yl:
            return { ...o, currentSchemaDefinition: Gl(n, a.currentSchemaDefinitionName), currentSchemaDefinitionName: a.currentSchemaDefinitionName };
          case Wn:
            return { ...o, currentSchemaDefinition: Gl(n, o.currentSchemaDefinitionName), treeDefinition: Xl(n) };
          case En:
          case xn:
            return Zl(n, o);
          default:
            return o;
        }
      }
      function Zl(n, o = {}) {
        return { ...o, currentSchemaDefinitionName: null, currentSchemaDefinition: null, treeDefinition: Xl(n) };
      }
      var ah = "active-tab-name", Jl = "is-collapsed", sh = "height", lh = "side-pane-width";
      function ch(n, o) {
        let a = uh(n, o);
        return a.currentEditorGlobals = dh(a, a.currentEditorGlobals, o), a.ui = ph(a.ui, o), a.model = Nf(a, a.model, o), a.view = Gf(a, a.view, o), a.commands = rh(a, a.commands, o), a.schema = ih(a, a.schema, o), { ...n, ...a };
      }
      function uh(n, o) {
        switch (o.type) {
          case En:
            return mh(n, o);
          case xn:
            return fh(n, o);
          default:
            return n;
        }
      }
      function dh(n, o, a) {
        switch (a.type) {
          case En:
          case xn:
            return hh(n);
          case ll:
            return ec(n, o);
          default:
            return o;
        }
      }
      function ph(n, o) {
        if (!n.activeTab) {
          let a;
          return a = n.isCollapsed === void 0 ? et.get(Jl) === "true" : n.isCollapsed, { ...n, isCollapsed: a, activeTab: et.get("active-tab-name") || "Model", height: et.get("height") || "400px", sidePaneWidth: et.get("side-pane-width") || "500px" };
        }
        switch (o.type) {
          case il:
            return bh(n);
          case al:
            return gh(n, o);
          case sl:
            return yh(n, o);
          case Wn:
            return vh(n, o);
          default:
            return n;
        }
      }
      function fh(n, o) {
        return { ...n, currentEditorName: o.editorName };
      }
      function hh(n) {
        return { ...ec(n, {}) };
      }
      function ec(n, o) {
        let a = _n(n);
        return { ...o, isReadOnly: a ? a.isReadOnly : !1 };
      }
      function mh(n, o) {
        let a = { editors: new Map(o.editors) };
        return o.editors.size ? o.editors.has(n.currentEditorName) || (a.currentEditorName = gl(o.editors)) : a.currentEditorName = null, { ...n, ...a };
      }
      function gh(n, o) {
        return et.set(sh, o.newHeight), { ...n, height: o.newHeight };
      }
      function yh(n, o) {
        return et.set(lh, o.newWidth), { ...n, sidePaneWidth: o.newWidth };
      }
      function bh(n) {
        let o = !n.isCollapsed;
        return et.set(Jl, o), { ...n, isCollapsed: o };
      }
      function vh(n, o) {
        return et.set(ah, o.tabName), { ...n, activeTab: o.tabName };
      }
      var kh = G(((n, o) => {
        (function() {
          var a = {}.hasOwnProperty;
          function l() {
            for (var u = "", y = 0; y < arguments.length; y++) {
              var b = arguments[y];
              b && (u = d(u, c(b)));
            }
            return u;
          }
          function c(u) {
            if (typeof u == "string" || typeof u == "number") return u;
            if (typeof u != "object") return "";
            if (Array.isArray(u)) return l.apply(null, u);
            if (u.toString !== Object.prototype.toString && !u.toString.toString().includes("[native code]")) return u.toString();
            var y = "";
            for (var b in u) a.call(u, b) && u[b] && (y = d(y, b));
            return y;
          }
          function d(u, y) {
            return y ? u ? u + " " + y : u + y : u;
          }
          o !== void 0 && o.exports ? (l.default = l, o.exports = l) : window.classNames = l;
        })();
      })), fo = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.findInArray = o, n.isFunction = a, n.isNum = l, n.int = c, n.dontSetMe = d;
        function o(u, y) {
          for (var b = 0, g = u.length; b < g; b++) if (y.apply(y, [u[b], b, u])) return u[b];
        }
        function a(u) {
          return typeof u == "function" || Object.prototype.toString.call(u) === "[object Function]";
        }
        function l(u) {
          return typeof u == "number" && !isNaN(u);
        }
        function c(u) {
          return parseInt(u, 10);
        }
        function d(u, y, b) {
          if (u[y]) return Error(`Invalid prop ${y} passed to ${b} - do not set this, set it on the child.`);
        }
      })), wh = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.getPrefix = a, n.browserPrefixToKey = l, n.browserPrefixToStyle = c, n.default = void 0;
        var o = ["Moz", "Webkit", "O", "ms"];
        function a() {
          var u = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : "transform";
          if (typeof window > "u" || window.document === void 0) return "";
          var y = window.document.documentElement.style;
          if (u in y) return "";
          for (var b = 0; b < o.length; b++) if (l(u, o[b]) in y) return o[b];
          return "";
        }
        function l(u, y) {
          return y ? `${y}${d(u)}` : u;
        }
        function c(u, y) {
          return y ? `-${y.toLowerCase()}-${u}` : u;
        }
        function d(u) {
          for (var y = "", b = !0, g = 0; g < u.length; g++) b ? (y += u[g].toUpperCase(), b = !1) : u[g] === "-" ? b = !0 : y += u[g];
          return y;
        }
        n.default = a();
      })), Fi = G(((n) => {
        function o(w) {
          "@babel/helpers - typeof";
          return o = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(A) {
            return typeof A;
          } : function(A) {
            return A && typeof Symbol == "function" && A.constructor === Symbol && A !== Symbol.prototype ? "symbol" : typeof A;
          }, o(w);
        }
        Object.defineProperty(n, "__esModule", { value: !0 }), n.matchesSelector = E, n.matchesSelectorAndParentsTo = _, n.addEvent = N, n.removeEvent = T, n.outerHeight = O, n.outerWidth = M, n.innerHeight = Y, n.innerWidth = le, n.offsetXYFromParent = ae, n.createCSSTransform = se, n.createSVGTransform = pe, n.getTranslation = be, n.getTouch = J, n.getTouchIdentifier = Ee, n.addUserSelectStyles = L, n.removeUserSelectStyles = U, n.addClassName = te, n.removeClassName = D;
        var a = fo(), l = d(wh());
        function c() {
          if (typeof WeakMap != "function") return null;
          var w = /* @__PURE__ */ new WeakMap();
          return c = function() {
            return w;
          }, w;
        }
        function d(w) {
          if (w && w.__esModule) return w;
          if (w === null || o(w) !== "object" && typeof w != "function") return { default: w };
          var A = c();
          if (A && A.has(w)) return A.get(w);
          var X = {}, ce = Object.defineProperty && Object.getOwnPropertyDescriptor;
          for (var K in w) if (Object.prototype.hasOwnProperty.call(w, K)) {
            var ee = ce ? Object.getOwnPropertyDescriptor(w, K) : null;
            ee && (ee.get || ee.set) ? Object.defineProperty(X, K, ee) : X[K] = w[K];
          }
          return X.default = w, A && A.set(w, X), X;
        }
        function u(w, A) {
          var X = Object.keys(w);
          if (Object.getOwnPropertySymbols) {
            var ce = Object.getOwnPropertySymbols(w);
            A && (ce = ce.filter(function(K) {
              return Object.getOwnPropertyDescriptor(w, K).enumerable;
            })), X.push.apply(X, ce);
          }
          return X;
        }
        function y(w) {
          for (var A = 1; A < arguments.length; A++) {
            var X = arguments[A] == null ? {} : arguments[A];
            A % 2 ? u(Object(X), !0).forEach(function(ce) {
              b(w, ce, X[ce]);
            }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(w, Object.getOwnPropertyDescriptors(X)) : u(Object(X)).forEach(function(ce) {
              Object.defineProperty(w, ce, Object.getOwnPropertyDescriptor(X, ce));
            });
          }
          return w;
        }
        function b(w, A, X) {
          return A in w ? Object.defineProperty(w, A, { value: X, enumerable: !0, configurable: !0, writable: !0 }) : w[A] = X, w;
        }
        var g = "";
        function E(w, A) {
          return g || (g = (0, a.findInArray)(["matches", "webkitMatchesSelector", "mozMatchesSelector", "msMatchesSelector", "oMatchesSelector"], function(X) {
            return (0, a.isFunction)(w[X]);
          })), (0, a.isFunction)(w[g]) ? w[g](A) : !1;
        }
        function _(w, A, X) {
          var ce = w;
          do {
            if (E(ce, A)) return !0;
            if (ce === X) return !1;
            ce = ce.parentNode;
          } while (ce);
          return !1;
        }
        function N(w, A, X, ce) {
          if (w) {
            var K = y({ capture: !0 }, ce);
            w.addEventListener ? w.addEventListener(A, X, K) : w.attachEvent ? w.attachEvent("on" + A, X) : w["on" + A] = X;
          }
        }
        function T(w, A, X, ce) {
          if (w) {
            var K = y({ capture: !0 }, ce);
            w.removeEventListener ? w.removeEventListener(A, X, K) : w.detachEvent ? w.detachEvent("on" + A, X) : w["on" + A] = null;
          }
        }
        function O(w) {
          var A = w.clientHeight, X = w.ownerDocument.defaultView.getComputedStyle(w);
          return A += (0, a.int)(X.borderTopWidth), A += (0, a.int)(X.borderBottomWidth), A;
        }
        function M(w) {
          var A = w.clientWidth, X = w.ownerDocument.defaultView.getComputedStyle(w);
          return A += (0, a.int)(X.borderLeftWidth), A += (0, a.int)(X.borderRightWidth), A;
        }
        function Y(w) {
          var A = w.clientHeight, X = w.ownerDocument.defaultView.getComputedStyle(w);
          return A -= (0, a.int)(X.paddingTop), A -= (0, a.int)(X.paddingBottom), A;
        }
        function le(w) {
          var A = w.clientWidth, X = w.ownerDocument.defaultView.getComputedStyle(w);
          return A -= (0, a.int)(X.paddingLeft), A -= (0, a.int)(X.paddingRight), A;
        }
        function ae(w, A, X) {
          var ce = A === A.ownerDocument.body ? { left: 0, top: 0 } : A.getBoundingClientRect();
          return { x: (w.clientX + A.scrollLeft - ce.left) / X, y: (w.clientY + A.scrollTop - ce.top) / X };
        }
        function se(w, A) {
          var X = be(w, A, "px");
          return b({}, (0, l.browserPrefixToKey)("transform", l.default), X);
        }
        function pe(w, A) {
          return be(w, A, "");
        }
        function be(w, A, X) {
          var ce = `translate(${w.x}${X},${w.y}${X})`;
          return A && (ce = `translate(${`${typeof A.x == "string" ? A.x : A.x + X}`}, ${`${typeof A.y == "string" ? A.y : A.y + X}`})` + ce), ce;
        }
        function J(w, A) {
          return w.targetTouches && (0, a.findInArray)(w.targetTouches, function(X) {
            return A === X.identifier;
          }) || w.changedTouches && (0, a.findInArray)(w.changedTouches, function(X) {
            return A === X.identifier;
          });
        }
        function Ee(w) {
          if (w.targetTouches && w.targetTouches[0]) return w.targetTouches[0].identifier;
          if (w.changedTouches && w.changedTouches[0]) return w.changedTouches[0].identifier;
        }
        function L(w) {
          if (w) {
            var A = w.getElementById("react-draggable-style-el");
            A || (A = w.createElement("style"), A.type = "text/css", A.id = "react-draggable-style-el", A.innerHTML = `.react-draggable-transparent-selection *::-moz-selection {all: inherit;}
`, A.innerHTML += `.react-draggable-transparent-selection *::selection {all: inherit;}
`, w.getElementsByTagName("head")[0].appendChild(A)), w.body && te(w.body, "react-draggable-transparent-selection");
          }
        }
        function U(w) {
          if (w) try {
            if (w.body && D(w.body, "react-draggable-transparent-selection"), w.selection) w.selection.empty();
            else {
              var A = (w.defaultView || window).getSelection();
              A && A.type !== "Caret" && A.removeAllRanges();
            }
          } catch {
          }
        }
        function te(w, A) {
          w.classList ? w.classList.add(A) : w.className.match(RegExp(`(?:^|\\s)${A}(?!\\S)`)) || (w.className += ` ${A}`);
        }
        function D(w, A) {
          w.classList ? w.classList.remove(A) : w.className = w.className.replace(RegExp(`(?:^|\\s)${A}(?!\\S)`, "g"), "");
        }
      })), tc = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.getBoundPosition = l, n.snapToGrid = c, n.canDragX = d, n.canDragY = u, n.getControlPosition = y, n.createCoreData = b, n.createDraggableData = g;
        var o = fo(), a = Fi();
        function l(N, T, O) {
          if (!N.props.bounds) return [T, O];
          var M = N.props.bounds;
          M = typeof M == "string" ? M : E(M);
          var Y = _(N);
          if (typeof M == "string") {
            var le = Y.ownerDocument, ae = le.defaultView, se = M === "parent" ? Y.parentNode : le.querySelector(M);
            if (!(se instanceof ae.HTMLElement)) throw Error('Bounds selector "' + M + '" could not find an element.');
            var pe = ae.getComputedStyle(Y), be = ae.getComputedStyle(se);
            M = { left: -Y.offsetLeft + (0, o.int)(be.paddingLeft) + (0, o.int)(pe.marginLeft), top: -Y.offsetTop + (0, o.int)(be.paddingTop) + (0, o.int)(pe.marginTop), right: (0, a.innerWidth)(se) - (0, a.outerWidth)(Y) - Y.offsetLeft + (0, o.int)(be.paddingRight) - (0, o.int)(pe.marginRight), bottom: (0, a.innerHeight)(se) - (0, a.outerHeight)(Y) - Y.offsetTop + (0, o.int)(be.paddingBottom) - (0, o.int)(pe.marginBottom) };
          }
          return (0, o.isNum)(M.right) && (T = Math.min(T, M.right)), (0, o.isNum)(M.bottom) && (O = Math.min(O, M.bottom)), (0, o.isNum)(M.left) && (T = Math.max(T, M.left)), (0, o.isNum)(M.top) && (O = Math.max(O, M.top)), [T, O];
        }
        function c(N, T, O) {
          return [Math.round(T / N[0]) * N[0], Math.round(O / N[1]) * N[1]];
        }
        function d(N) {
          return N.props.axis === "both" || N.props.axis === "x";
        }
        function u(N) {
          return N.props.axis === "both" || N.props.axis === "y";
        }
        function y(N, T, O) {
          var M = typeof T == "number" ? (0, a.getTouch)(N, T) : null;
          if (typeof T == "number" && !M) return null;
          var Y = _(O), le = O.props.offsetParent || Y.offsetParent || Y.ownerDocument.body;
          return (0, a.offsetXYFromParent)(M || N, le, O.props.scale);
        }
        function b(N, T, O) {
          var M = N.state, Y = !(0, o.isNum)(M.lastX), le = _(N);
          return Y ? { node: le, deltaX: 0, deltaY: 0, lastX: T, lastY: O, x: T, y: O } : { node: le, deltaX: T - M.lastX, deltaY: O - M.lastY, lastX: M.lastX, lastY: M.lastY, x: T, y: O };
        }
        function g(N, T) {
          var O = N.props.scale;
          return { node: T.node, x: N.state.x + T.deltaX / O, y: N.state.y + T.deltaY / O, deltaX: T.deltaX / O, deltaY: T.deltaY / O, lastX: N.state.x, lastY: N.state.y };
        }
        function E(N) {
          return { left: N.left, top: N.top, right: N.right, bottom: N.bottom };
        }
        function _(N) {
          var T = N.findDOMNode();
          if (!T) throw Error("<DraggableCore>: Unmounted during event!");
          return T;
        }
      })), nc = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.default = o;
        function o() {
        }
      })), Eh = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.default = void 0;
        var o = E(xt()), a = b(ao()), l = b(gt()), c = Fi(), d = tc(), u = fo(), y = b(nc());
        function b(K) {
          return K && K.__esModule ? K : { default: K };
        }
        function g() {
          if (typeof WeakMap != "function") return null;
          var K = /* @__PURE__ */ new WeakMap();
          return g = function() {
            return K;
          }, K;
        }
        function E(K) {
          if (K && K.__esModule) return K;
          if (K === null || _(K) !== "object" && typeof K != "function") return { default: K };
          var ee = g();
          if (ee && ee.has(K)) return ee.get(K);
          var ye = {}, Z = Object.defineProperty && Object.getOwnPropertyDescriptor;
          for (var De in K) if (Object.prototype.hasOwnProperty.call(K, De)) {
            var q = Z ? Object.getOwnPropertyDescriptor(K, De) : null;
            q && (q.get || q.set) ? Object.defineProperty(ye, De, q) : ye[De] = K[De];
          }
          return ye.default = K, ee && ee.set(K, ye), ye;
        }
        function _(K) {
          "@babel/helpers - typeof";
          return _ = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(ee) {
            return typeof ee;
          } : function(ee) {
            return ee && typeof Symbol == "function" && ee.constructor === Symbol && ee !== Symbol.prototype ? "symbol" : typeof ee;
          }, _(K);
        }
        function N(K, ee) {
          return le(K) || Y(K, ee) || O(K, ee) || T();
        }
        function T() {
          throw TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
        }
        function O(K, ee) {
          if (K) {
            if (typeof K == "string") return M(K, ee);
            var ye = Object.prototype.toString.call(K).slice(8, -1);
            if (ye === "Object" && K.constructor && (ye = K.constructor.name), ye === "Map" || ye === "Set") return Array.from(K);
            if (ye === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(ye)) return M(K, ee);
          }
        }
        function M(K, ee) {
          (ee == null || ee > K.length) && (ee = K.length);
          for (var ye = 0, Z = Array(ee); ye < ee; ye++) Z[ye] = K[ye];
          return Z;
        }
        function Y(K, ee) {
          if (!(typeof Symbol > "u" || !(Symbol.iterator in Object(K)))) {
            var ye = [], Z = !0, De = !1, q = void 0;
            try {
              for (var oe = K[Symbol.iterator](), re; !(Z = (re = oe.next()).done) && (ye.push(re.value), !(ee && ye.length === ee)); Z = !0) ;
            } catch (P) {
              De = !0, q = P;
            } finally {
              try {
                !Z && oe.return != null && oe.return();
              } finally {
                if (De) throw q;
              }
            }
            return ye;
          }
        }
        function le(K) {
          if (Array.isArray(K)) return K;
        }
        function ae(K, ee) {
          if (!(K instanceof ee)) throw TypeError("Cannot call a class as a function");
        }
        function se(K, ee) {
          for (var ye = 0; ye < ee.length; ye++) {
            var Z = ee[ye];
            Z.enumerable = Z.enumerable || !1, Z.configurable = !0, "value" in Z && (Z.writable = !0), Object.defineProperty(K, Z.key, Z);
          }
        }
        function pe(K, ee, ye) {
          return ee && se(K.prototype, ee), K;
        }
        function be(K, ee) {
          if (typeof ee != "function" && ee !== null) throw TypeError("Super expression must either be null or a function");
          K.prototype = Object.create(ee && ee.prototype, { constructor: { value: K, writable: !0, configurable: !0 } }), ee && J(K, ee);
        }
        function J(K, ee) {
          return J = Object.setPrototypeOf || function(ye, Z) {
            return ye.__proto__ = Z, ye;
          }, J(K, ee);
        }
        function Ee(K) {
          var ee = te();
          return function() {
            var ye = D(K), Z;
            if (ee) {
              var De = D(this).constructor;
              Z = Reflect.construct(ye, arguments, De);
            } else Z = ye.apply(this, arguments);
            return L(this, Z);
          };
        }
        function L(K, ee) {
          return ee && (_(ee) === "object" || typeof ee == "function") ? ee : U(K);
        }
        function U(K) {
          if (K === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
          return K;
        }
        function te() {
          if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
          if (typeof Proxy == "function") return !0;
          try {
            return Date.prototype.toString.call(Reflect.construct(Date, [], function() {
            })), !0;
          } catch {
            return !1;
          }
        }
        function D(K) {
          return D = Object.setPrototypeOf ? Object.getPrototypeOf : function(ee) {
            return ee.__proto__ || Object.getPrototypeOf(ee);
          }, D(K);
        }
        function w(K, ee, ye) {
          return ee in K ? Object.defineProperty(K, ee, { value: ye, enumerable: !0, configurable: !0, writable: !0 }) : K[ee] = ye, K;
        }
        var A = { touch: { start: "touchstart", move: "touchmove", stop: "touchend" }, mouse: { start: "mousedown", move: "mousemove", stop: "mouseup" } }, X = A.mouse, ce = (function(K) {
          be(ye, K);
          var ee = Ee(ye);
          function ye() {
            var Z;
            ae(this, ye);
            for (var De = arguments.length, q = Array(De), oe = 0; oe < De; oe++) q[oe] = arguments[oe];
            return Z = ee.call.apply(ee, [this].concat(q)), w(U(Z), "state", { dragging: !1, lastX: NaN, lastY: NaN, touchIdentifier: null }), w(U(Z), "mounted", !1), w(U(Z), "handleDragStart", function(re) {
              if (Z.props.onMouseDown(re), !Z.props.allowAnyClick && typeof re.button == "number" && re.button !== 0) return !1;
              var P = Z.findDOMNode();
              if (!P || !P.ownerDocument || !P.ownerDocument.body) throw Error("<DraggableCore> not mounted on DragStart!");
              var W = P.ownerDocument;
              if (!(Z.props.disabled || !(re.target instanceof W.defaultView.Node) || Z.props.handle && !(0, c.matchesSelectorAndParentsTo)(re.target, Z.props.handle, P) || Z.props.cancel && (0, c.matchesSelectorAndParentsTo)(re.target, Z.props.cancel, P))) {
                re.type === "touchstart" && re.preventDefault();
                var C = (0, c.getTouchIdentifier)(re);
                Z.setState({ touchIdentifier: C });
                var V = (0, d.getControlPosition)(re, C, U(Z));
                if (V != null) {
                  var ie = V.x, he = V.y, xe = (0, d.createCoreData)(U(Z), ie, he);
                  (0, y.default)("DraggableCore: handleDragStart: %j", xe), (0, y.default)("calling", Z.props.onStart), !(Z.props.onStart(re, xe) === !1 || Z.mounted === !1) && (Z.props.enableUserSelectHack && (0, c.addUserSelectStyles)(W), Z.setState({ dragging: !0, lastX: ie, lastY: he }), (0, c.addEvent)(W, X.move, Z.handleDrag), (0, c.addEvent)(W, X.stop, Z.handleDragStop));
                }
              }
            }), w(U(Z), "handleDrag", function(re) {
              var P = (0, d.getControlPosition)(re, Z.state.touchIdentifier, U(Z));
              if (P != null) {
                var W = P.x, C = P.y;
                if (Array.isArray(Z.props.grid)) {
                  var V = W - Z.state.lastX, ie = C - Z.state.lastY, he = N((0, d.snapToGrid)(Z.props.grid, V, ie), 2);
                  if (V = he[0], ie = he[1], !V && !ie) return;
                  W = Z.state.lastX + V, C = Z.state.lastY + ie;
                }
                var xe = (0, d.createCoreData)(U(Z), W, C);
                if ((0, y.default)("DraggableCore: handleDrag: %j", xe), Z.props.onDrag(re, xe) === !1 || Z.mounted === !1) {
                  try {
                    Z.handleDragStop(new MouseEvent("mouseup"));
                  } catch {
                    var Ie = document.createEvent("MouseEvents");
                    Ie.initMouseEvent("mouseup", !0, !0, window, 0, 0, 0, 0, 0, !1, !1, !1, !1, 0, null), Z.handleDragStop(Ie);
                  }
                  return;
                }
                Z.setState({ lastX: W, lastY: C });
              }
            }), w(U(Z), "handleDragStop", function(re) {
              if (Z.state.dragging) {
                var P = (0, d.getControlPosition)(re, Z.state.touchIdentifier, U(Z));
                if (P != null) {
                  var W = P.x, C = P.y, V = (0, d.createCoreData)(U(Z), W, C);
                  if (Z.props.onStop(re, V) === !1 || Z.mounted === !1) return !1;
                  var ie = Z.findDOMNode();
                  ie && Z.props.enableUserSelectHack && (0, c.removeUserSelectStyles)(ie.ownerDocument), (0, y.default)("DraggableCore: handleDragStop: %j", V), Z.setState({ dragging: !1, lastX: NaN, lastY: NaN }), ie && ((0, y.default)("DraggableCore: Removing handlers"), (0, c.removeEvent)(ie.ownerDocument, X.move, Z.handleDrag), (0, c.removeEvent)(ie.ownerDocument, X.stop, Z.handleDragStop));
                }
              }
            }), w(U(Z), "onMouseDown", function(re) {
              return X = A.mouse, Z.handleDragStart(re);
            }), w(U(Z), "onMouseUp", function(re) {
              return X = A.mouse, Z.handleDragStop(re);
            }), w(U(Z), "onTouchStart", function(re) {
              return X = A.touch, Z.handleDragStart(re);
            }), w(U(Z), "onTouchEnd", function(re) {
              return X = A.touch, Z.handleDragStop(re);
            }), Z;
          }
          return pe(ye, [{ key: "componentDidMount", value: function() {
            this.mounted = !0;
            var Z = this.findDOMNode();
            Z && (0, c.addEvent)(Z, A.touch.start, this.onTouchStart, { passive: !1 });
          } }, { key: "componentWillUnmount", value: function() {
            this.mounted = !1;
            var Z = this.findDOMNode();
            if (Z) {
              var De = Z.ownerDocument;
              (0, c.removeEvent)(De, A.mouse.move, this.handleDrag), (0, c.removeEvent)(De, A.touch.move, this.handleDrag), (0, c.removeEvent)(De, A.mouse.stop, this.handleDragStop), (0, c.removeEvent)(De, A.touch.stop, this.handleDragStop), (0, c.removeEvent)(Z, A.touch.start, this.onTouchStart, { passive: !1 }), this.props.enableUserSelectHack && (0, c.removeUserSelectStyles)(De);
            }
          } }, { key: "findDOMNode", value: function() {
            return this.props.nodeRef ? this.props.nodeRef.current : l.default.findDOMNode(this);
          } }, { key: "render", value: function() {
            return o.cloneElement(o.Children.only(this.props.children), { onMouseDown: this.onMouseDown, onMouseUp: this.onMouseUp, onTouchEnd: this.onTouchEnd });
          } }]), ye;
        })(o.Component);
        n.default = ce, w(ce, "displayName", "DraggableCore"), w(ce, "propTypes", { allowAnyClick: a.default.bool, disabled: a.default.bool, enableUserSelectHack: a.default.bool, offsetParent: function(K, ee) {
          if (K[ee] && K[ee].nodeType !== 1) throw Error("Draggable's offsetParent must be a DOM Node.");
        }, grid: a.default.arrayOf(a.default.number), handle: a.default.string, cancel: a.default.string, nodeRef: a.default.object, onStart: a.default.func, onDrag: a.default.func, onStop: a.default.func, onMouseDown: a.default.func, scale: a.default.number, className: u.dontSetMe, style: u.dontSetMe, transform: u.dontSetMe }), w(ce, "defaultProps", { allowAnyClick: !1, cancel: null, disabled: !1, enableUserSelectHack: !0, offsetParent: null, handle: null, grid: null, transform: null, onStart: function() {
        }, onDrag: function() {
        }, onStop: function() {
        }, onMouseDown: function() {
        }, scale: 1 });
      })), xh = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), Object.defineProperty(n, "DraggableCore", { enumerable: !0, get: function() {
          return b.default;
        } }), n.default = void 0;
        var o = N(xt()), a = E(ao()), l = E(gt()), c = E(kh()), d = Fi(), u = tc(), y = fo(), b = E(Eh()), g = E(nc());
        function E(q) {
          return q && q.__esModule ? q : { default: q };
        }
        function _() {
          if (typeof WeakMap != "function") return null;
          var q = /* @__PURE__ */ new WeakMap();
          return _ = function() {
            return q;
          }, q;
        }
        function N(q) {
          if (q && q.__esModule) return q;
          if (q === null || T(q) !== "object" && typeof q != "function") return { default: q };
          var oe = _();
          if (oe && oe.has(q)) return oe.get(q);
          var re = {}, P = Object.defineProperty && Object.getOwnPropertyDescriptor;
          for (var W in q) if (Object.prototype.hasOwnProperty.call(q, W)) {
            var C = P ? Object.getOwnPropertyDescriptor(q, W) : null;
            C && (C.get || C.set) ? Object.defineProperty(re, W, C) : re[W] = q[W];
          }
          return re.default = q, oe && oe.set(q, re), re;
        }
        function T(q) {
          "@babel/helpers - typeof";
          return T = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(oe) {
            return typeof oe;
          } : function(oe) {
            return oe && typeof Symbol == "function" && oe.constructor === Symbol && oe !== Symbol.prototype ? "symbol" : typeof oe;
          }, T(q);
        }
        function O() {
          return O = Object.assign || function(q) {
            for (var oe = 1; oe < arguments.length; oe++) {
              var re = arguments[oe];
              for (var P in re) Object.prototype.hasOwnProperty.call(re, P) && (q[P] = re[P]);
            }
            return q;
          }, O.apply(this, arguments);
        }
        function M(q, oe) {
          if (q == null) return {};
          var re = Y(q, oe), P, W;
          if (Object.getOwnPropertySymbols) {
            var C = Object.getOwnPropertySymbols(q);
            for (W = 0; W < C.length; W++) P = C[W], !(oe.indexOf(P) >= 0) && Object.prototype.propertyIsEnumerable.call(q, P) && (re[P] = q[P]);
          }
          return re;
        }
        function Y(q, oe) {
          if (q == null) return {};
          var re = {}, P = Object.keys(q), W, C;
          for (C = 0; C < P.length; C++) W = P[C], !(oe.indexOf(W) >= 0) && (re[W] = q[W]);
          return re;
        }
        function le(q, oe) {
          return J(q) || be(q, oe) || se(q, oe) || ae();
        }
        function ae() {
          throw TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
        }
        function se(q, oe) {
          if (q) {
            if (typeof q == "string") return pe(q, oe);
            var re = Object.prototype.toString.call(q).slice(8, -1);
            if (re === "Object" && q.constructor && (re = q.constructor.name), re === "Map" || re === "Set") return Array.from(q);
            if (re === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(re)) return pe(q, oe);
          }
        }
        function pe(q, oe) {
          (oe == null || oe > q.length) && (oe = q.length);
          for (var re = 0, P = Array(oe); re < oe; re++) P[re] = q[re];
          return P;
        }
        function be(q, oe) {
          if (!(typeof Symbol > "u" || !(Symbol.iterator in Object(q)))) {
            var re = [], P = !0, W = !1, C = void 0;
            try {
              for (var V = q[Symbol.iterator](), ie; !(P = (ie = V.next()).done) && (re.push(ie.value), !(oe && re.length === oe)); P = !0) ;
            } catch (he) {
              W = !0, C = he;
            } finally {
              try {
                !P && V.return != null && V.return();
              } finally {
                if (W) throw C;
              }
            }
            return re;
          }
        }
        function J(q) {
          if (Array.isArray(q)) return q;
        }
        function Ee(q, oe) {
          var re = Object.keys(q);
          if (Object.getOwnPropertySymbols) {
            var P = Object.getOwnPropertySymbols(q);
            oe && (P = P.filter(function(W) {
              return Object.getOwnPropertyDescriptor(q, W).enumerable;
            })), re.push.apply(re, P);
          }
          return re;
        }
        function L(q) {
          for (var oe = 1; oe < arguments.length; oe++) {
            var re = arguments[oe] == null ? {} : arguments[oe];
            oe % 2 ? Ee(Object(re), !0).forEach(function(P) {
              Z(q, P, re[P]);
            }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(q, Object.getOwnPropertyDescriptors(re)) : Ee(Object(re)).forEach(function(P) {
              Object.defineProperty(q, P, Object.getOwnPropertyDescriptor(re, P));
            });
          }
          return q;
        }
        function U(q, oe) {
          if (!(q instanceof oe)) throw TypeError("Cannot call a class as a function");
        }
        function te(q, oe) {
          for (var re = 0; re < oe.length; re++) {
            var P = oe[re];
            P.enumerable = P.enumerable || !1, P.configurable = !0, "value" in P && (P.writable = !0), Object.defineProperty(q, P.key, P);
          }
        }
        function D(q, oe, re) {
          return oe && te(q.prototype, oe), re && te(q, re), q;
        }
        function w(q, oe) {
          if (typeof oe != "function" && oe !== null) throw TypeError("Super expression must either be null or a function");
          q.prototype = Object.create(oe && oe.prototype, { constructor: { value: q, writable: !0, configurable: !0 } }), oe && A(q, oe);
        }
        function A(q, oe) {
          return A = Object.setPrototypeOf || function(re, P) {
            return re.__proto__ = P, re;
          }, A(q, oe);
        }
        function X(q) {
          var oe = ee();
          return function() {
            var re = ye(q), P;
            if (oe) {
              var W = ye(this).constructor;
              P = Reflect.construct(re, arguments, W);
            } else P = re.apply(this, arguments);
            return ce(this, P);
          };
        }
        function ce(q, oe) {
          return oe && (T(oe) === "object" || typeof oe == "function") ? oe : K(q);
        }
        function K(q) {
          if (q === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
          return q;
        }
        function ee() {
          if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
          if (typeof Proxy == "function") return !0;
          try {
            return Date.prototype.toString.call(Reflect.construct(Date, [], function() {
            })), !0;
          } catch {
            return !1;
          }
        }
        function ye(q) {
          return ye = Object.setPrototypeOf ? Object.getPrototypeOf : function(oe) {
            return oe.__proto__ || Object.getPrototypeOf(oe);
          }, ye(q);
        }
        function Z(q, oe, re) {
          return oe in q ? Object.defineProperty(q, oe, { value: re, enumerable: !0, configurable: !0, writable: !0 }) : q[oe] = re, q;
        }
        var De = (function(q) {
          w(re, q);
          var oe = X(re);
          D(re, null, [{ key: "getDerivedStateFromProps", value: function(P, W) {
            var C = P.position, V = W.prevPropsPosition;
            return C && (!V || C.x !== V.x || C.y !== V.y) ? ((0, g.default)("Draggable: getDerivedStateFromProps %j", { position: C, prevPropsPosition: V }), { x: C.x, y: C.y, prevPropsPosition: L({}, C) }) : null;
          } }]);
          function re(P) {
            var W;
            return U(this, re), W = oe.call(this, P), Z(K(W), "onDragStart", function(C, V) {
              if ((0, g.default)("Draggable: onDragStart: %j", V), W.props.onStart(C, (0, u.createDraggableData)(K(W), V)) === !1) return !1;
              W.setState({ dragging: !0, dragged: !0 });
            }), Z(K(W), "onDrag", function(C, V) {
              if (!W.state.dragging) return !1;
              (0, g.default)("Draggable: onDrag: %j", V);
              var ie = (0, u.createDraggableData)(K(W), V), he = { x: ie.x, y: ie.y };
              if (W.props.bounds) {
                var xe = he.x, Ie = he.y;
                he.x += W.state.slackX, he.y += W.state.slackY;
                var Oe = le((0, u.getBoundPosition)(K(W), he.x, he.y), 2), Te = Oe[0], Ue = Oe[1];
                he.x = Te, he.y = Ue, he.slackX = W.state.slackX + (xe - he.x), he.slackY = W.state.slackY + (Ie - he.y), ie.x = he.x, ie.y = he.y, ie.deltaX = he.x - W.state.x, ie.deltaY = he.y - W.state.y;
              }
              if (W.props.onDrag(C, ie) === !1) return !1;
              W.setState(he);
            }), Z(K(W), "onDragStop", function(C, V) {
              if (!W.state.dragging || W.props.onStop(C, (0, u.createDraggableData)(K(W), V)) === !1) return !1;
              (0, g.default)("Draggable: onDragStop: %j", V);
              var ie = { dragging: !1, slackX: 0, slackY: 0 };
              if (W.props.position) {
                var he = W.props.position, xe = he.x, Ie = he.y;
                ie.x = xe, ie.y = Ie;
              }
              W.setState(ie);
            }), W.state = { dragging: !1, dragged: !1, x: P.position ? P.position.x : P.defaultPosition.x, y: P.position ? P.position.y : P.defaultPosition.y, prevPropsPosition: L({}, P.position), slackX: 0, slackY: 0, isElementSVG: !1 }, P.position && !(P.onDrag || P.onStop) && console.warn("A `position` was applied to this <Draggable>, without drag handlers. This will make this component effectively undraggable. Please attach `onDrag` or `onStop` handlers so you can adjust the `position` of this element."), W;
          }
          return D(re, [{ key: "componentDidMount", value: function() {
            window.SVGElement !== void 0 && this.findDOMNode() instanceof window.SVGElement && this.setState({ isElementSVG: !0 });
          } }, { key: "componentWillUnmount", value: function() {
            this.setState({ dragging: !1 });
          } }, { key: "findDOMNode", value: function() {
            return this.props.nodeRef ? this.props.nodeRef.current : l.default.findDOMNode(this);
          } }, { key: "render", value: function() {
            var P, W = this.props;
            W.axis, W.bounds;
            var C = W.children, V = W.defaultPosition, ie = W.defaultClassName, he = W.defaultClassNameDragging, xe = W.defaultClassNameDragged, Ie = W.position, Oe = W.positionOffset;
            W.scale;
            var Te = M(W, ["axis", "bounds", "children", "defaultPosition", "defaultClassName", "defaultClassNameDragging", "defaultClassNameDragged", "position", "positionOffset", "scale"]), Ue = {}, Ke = null, Qe = !Ie || this.state.dragging, tn = Ie || V, Eo = { x: (0, u.canDragX)(this) && Qe ? this.state.x : tn.x, y: (0, u.canDragY)(this) && Qe ? this.state.y : tn.y };
            this.state.isElementSVG ? Ke = (0, d.createSVGTransform)(Eo, Oe) : Ue = (0, d.createCSSTransform)(Eo, Oe);
            var st = (0, c.default)(C.props.className || "", ie, (P = {}, Z(P, he, this.state.dragging), Z(P, xe, this.state.dragged), P));
            return o.createElement(b.default, O({}, Te, { onStart: this.onDragStart, onDrag: this.onDrag, onStop: this.onDragStop }), o.cloneElement(o.Children.only(C), { className: st, style: L(L({}, C.props.style), Ue), transform: Ke }));
          } }]), re;
        })(o.Component);
        n.default = De, Z(De, "displayName", "Draggable"), Z(De, "propTypes", L(L({}, b.default.propTypes), {}, { axis: a.default.oneOf(["both", "x", "y", "none"]), bounds: a.default.oneOfType([a.default.shape({ left: a.default.number, right: a.default.number, top: a.default.number, bottom: a.default.number }), a.default.string, a.default.oneOf([!1])]), defaultClassName: a.default.string, defaultClassNameDragging: a.default.string, defaultClassNameDragged: a.default.string, defaultPosition: a.default.shape({ x: a.default.number, y: a.default.number }), positionOffset: a.default.shape({ x: a.default.oneOfType([a.default.number, a.default.string]), y: a.default.oneOfType([a.default.number, a.default.string]) }), position: a.default.shape({ x: a.default.number, y: a.default.number }), className: y.dontSetMe, style: y.dontSetMe, transform: y.dontSetMe })), Z(De, "defaultProps", L(L({}, b.default.defaultProps), {}, { axis: "both", bounds: !1, defaultClassName: "react-draggable", defaultClassNameDragging: "react-draggable-dragging", defaultClassNameDragged: "react-draggable-dragged", defaultPosition: { x: 0, y: 0 }, position: null, scale: 1 }));
      })), _h = Ce(G(((n, o) => {
        var a = xh(), l = a.default, c = a.DraggableCore;
        o.exports = l, o.exports.default = l, o.exports.DraggableCore = c;
      }))()), Ch = /* @__PURE__ */ (function() {
        var n = function(o, a) {
          return n = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(l, c) {
            l.__proto__ = c;
          } || function(l, c) {
            for (var d in c) c.hasOwnProperty(d) && (l[d] = c[d]);
          }, n(o, a);
        };
        return function(o, a) {
          n(o, a);
          function l() {
            this.constructor = o;
          }
          o.prototype = a === null ? Object.create(a) : (l.prototype = a.prototype, new l());
        };
      })(), ho = function() {
        return ho = Object.assign || function(n) {
          for (var o, a = 1, l = arguments.length; a < l; a++) for (var c in o = arguments[a], o) Object.prototype.hasOwnProperty.call(o, c) && (n[c] = o[c]);
          return n;
        }, ho.apply(this, arguments);
      }, Sh = { top: { width: "100%", height: "10px", top: "-5px", left: "0px", cursor: "row-resize" }, right: { width: "10px", height: "100%", top: "0px", right: "-5px", cursor: "col-resize" }, bottom: { width: "100%", height: "10px", bottom: "-5px", left: "0px", cursor: "row-resize" }, left: { width: "10px", height: "100%", top: "0px", left: "-5px", cursor: "col-resize" }, topRight: { width: "20px", height: "20px", position: "absolute", right: "-10px", top: "-10px", cursor: "ne-resize" }, bottomRight: { width: "20px", height: "20px", position: "absolute", right: "-10px", bottom: "-10px", cursor: "se-resize" }, bottomLeft: { width: "20px", height: "20px", position: "absolute", left: "-10px", bottom: "-10px", cursor: "sw-resize" }, topLeft: { width: "20px", height: "20px", position: "absolute", left: "-10px", top: "-10px", cursor: "nw-resize" } }, Th = (function(n) {
        Ch(o, n);
        function o() {
          var a = n !== null && n.apply(this, arguments) || this;
          return a.onMouseDown = function(l) {
            a.props.onResizeStart(l, a.props.direction);
          }, a.onTouchStart = function(l) {
            a.props.onResizeStart(l, a.props.direction);
          }, a;
        }
        return o.prototype.render = function() {
          return v.createElement("div", { className: this.props.className || "", style: ho(ho({ position: "absolute", userSelect: "none" }, Sh[this.props.direction]), this.props.replaceStyles || {}), onMouseDown: this.onMouseDown, onTouchStart: this.onTouchStart }, this.props.children);
        }, o;
      })(v.PureComponent), Cn = Ce(G(((n, o) => {
        function a(T, O) {
          var M = O && O.cache ? O.cache : N, Y = O && O.serializer ? O.serializer : E;
          return (O && O.strategy ? O.strategy : y)(T, { cache: M, serializer: Y });
        }
        function l(T) {
          return T == null || typeof T == "number" || typeof T == "boolean";
        }
        function c(T, O, M, Y) {
          var le = l(Y) ? Y : M(Y), ae = O.get(le);
          return ae === void 0 && (ae = T.call(this, Y), O.set(le, ae)), ae;
        }
        function d(T, O, M) {
          var Y = Array.prototype.slice.call(arguments, 3), le = M(Y), ae = O.get(le);
          return ae === void 0 && (ae = T.apply(this, Y), O.set(le, ae)), ae;
        }
        function u(T, O, M, Y, le) {
          return M.bind(O, T, Y, le);
        }
        function y(T, O) {
          var M = T.length === 1 ? c : d;
          return u(T, this, M, O.cache.create(), O.serializer);
        }
        function b(T, O) {
          var M = d;
          return u(T, this, M, O.cache.create(), O.serializer);
        }
        function g(T, O) {
          var M = c;
          return u(T, this, M, O.cache.create(), O.serializer);
        }
        function E() {
          return JSON.stringify(arguments);
        }
        function _() {
          this.cache = /* @__PURE__ */ Object.create(null);
        }
        _.prototype.has = function(T) {
          return T in this.cache;
        }, _.prototype.get = function(T) {
          return this.cache[T];
        }, _.prototype.set = function(T, O) {
          this.cache[T] = O;
        };
        var N = { create: function() {
          return new _();
        } };
        o.exports = a, o.exports.strategies = { variadic: b, monadic: g };
      }))()), Oh = /* @__PURE__ */ (function() {
        var n = function(o, a) {
          return n = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(l, c) {
            l.__proto__ = c;
          } || function(l, c) {
            for (var d in c) c.hasOwnProperty(d) && (l[d] = c[d]);
          }, n(o, a);
        };
        return function(o, a) {
          n(o, a);
          function l() {
            this.constructor = o;
          }
          o.prototype = a === null ? Object.create(a) : (l.prototype = a.prototype, new l());
        };
      })(), Rt = function() {
        return Rt = Object.assign || function(n) {
          for (var o, a = 1, l = arguments.length; a < l; a++) for (var c in o = arguments[a], o) Object.prototype.hasOwnProperty.call(o, c) && (n[c] = o[c]);
          return n;
        }, Rt.apply(this, arguments);
      }, Nh = { width: "auto", height: "auto" }, mo = (0, Cn.default)(function(n, o, a) {
        return Math.max(Math.min(n, a), o);
      }), rc = (0, Cn.default)(function(n, o) {
        return Math.round(n / o) * o;
      }), Kn = (0, Cn.default)(function(n, o) {
        return new RegExp(n, "i").test(o);
      }), go = function(n) {
        return !!(n.touches && n.touches.length);
      }, Ph = function(n) {
        return !!((n.clientX || n.clientX === 0) && (n.clientY || n.clientY === 0));
      }, oc = (0, Cn.default)(function(n, o, a) {
        a === void 0 && (a = 0);
        var l = o.reduce(function(d, u, y) {
          return Math.abs(u - n) < Math.abs(o[d] - n) ? y : d;
        }, 0), c = Math.abs(o[l] - n);
        return a === 0 || c < a ? o[l] : n;
      }), tt = (0, Cn.default)(function(n, o) {
        return n.substr(n.length - o.length, o.length) === o;
      }), $i = (0, Cn.default)(function(n) {
        return n = n.toString(), n === "auto" || tt(n, "px") || tt(n, "%") || tt(n, "vh") || tt(n, "vw") || tt(n, "vmax") || tt(n, "vmin") ? n : n + "px";
      }), yo = function(n, o, a, l) {
        if (n && typeof n == "string") {
          if (tt(n, "px")) return Number(n.replace("px", ""));
          if (tt(n, "%")) {
            var c = Number(n.replace("%", "")) / 100;
            return o * c;
          }
          if (tt(n, "vw")) {
            var c = Number(n.replace("vw", "")) / 100;
            return a * c;
          }
          if (tt(n, "vh")) {
            var c = Number(n.replace("vh", "")) / 100;
            return l * c;
          }
        }
        return n;
      }, Dh = (0, Cn.default)(function(n, o, a, l, c, d, u) {
        return l = yo(l, n.width, o, a), c = yo(c, n.height, o, a), d = yo(d, n.width, o, a), u = yo(u, n.height, o, a), { maxWidth: l === void 0 ? void 0 : Number(l), maxHeight: c === void 0 ? void 0 : Number(c), minWidth: d === void 0 ? void 0 : Number(d), minHeight: u === void 0 ? void 0 : Number(u) };
      }), Ih = "as.style.className.grid.snap.bounds.boundsByDirection.size.defaultSize.minWidth.minHeight.maxWidth.maxHeight.lockAspectRatio.lockAspectRatioExtraWidth.lockAspectRatioExtraHeight.enable.handleStyles.handleClasses.handleWrapperStyle.handleWrapperClass.children.onResizeStart.onResize.onResizeStop.handleComponent.scale.resizeRatio.snapGap".split("."), ic = "__resizable_base__", Rh = (function(n) {
        Oh(o, n);
        function o(a) {
          var l = n.call(this, a) || this;
          return l.ratio = 1, l.resizable = null, l.parentLeft = 0, l.parentTop = 0, l.resizableLeft = 0, l.resizableRight = 0, l.resizableTop = 0, l.resizableBottom = 0, l.targetLeft = 0, l.targetTop = 0, l.appendBase = function() {
            if (!l.resizable || !l.window) return null;
            var c = l.parentNode;
            if (!c) return null;
            var d = l.window.document.createElement("div");
            return d.style.width = "100%", d.style.height = "100%", d.style.position = "absolute", d.style.transform = "scale(0, 0)", d.style.left = "0", d.style.flex = "0", d.classList ? d.classList.add(ic) : d.className += ic, c.appendChild(d), d;
          }, l.removeBase = function(c) {
            var d = l.parentNode;
            d && d.removeChild(c);
          }, l.ref = function(c) {
            c && (l.resizable = c);
          }, l.state = { isResizing: !1, width: (l.propsSize && l.propsSize.width) === void 0 ? "auto" : l.propsSize && l.propsSize.width, height: (l.propsSize && l.propsSize.height) === void 0 ? "auto" : l.propsSize && l.propsSize.height, direction: "right", original: { x: 0, y: 0, width: 0, height: 0 }, backgroundStyle: { height: "100%", width: "100%", backgroundColor: "rgba(0,0,0,0)", cursor: "auto", opacity: 0, position: "fixed", zIndex: 9999, top: "0", left: "0", bottom: "0", right: "0" }, flexBasis: void 0 }, l.onResizeStart = l.onResizeStart.bind(l), l.onMouseMove = l.onMouseMove.bind(l), l.onMouseUp = l.onMouseUp.bind(l), l;
        }
        return Object.defineProperty(o.prototype, "parentNode", { get: function() {
          return this.resizable ? this.resizable.parentNode : null;
        }, enumerable: !1, configurable: !0 }), Object.defineProperty(o.prototype, "window", { get: function() {
          return !this.resizable || !this.resizable.ownerDocument ? null : this.resizable.ownerDocument.defaultView;
        }, enumerable: !1, configurable: !0 }), Object.defineProperty(o.prototype, "propsSize", { get: function() {
          return this.props.size || this.props.defaultSize || Nh;
        }, enumerable: !1, configurable: !0 }), Object.defineProperty(o.prototype, "size", { get: function() {
          var a = 0, l = 0;
          if (this.resizable && this.window) {
            var c = this.resizable.offsetWidth, d = this.resizable.offsetHeight, u = this.resizable.style.position;
            u !== "relative" && (this.resizable.style.position = "relative"), a = this.resizable.style.width === "auto" ? c : this.resizable.offsetWidth, l = this.resizable.style.height === "auto" ? d : this.resizable.offsetHeight, this.resizable.style.position = u;
          }
          return { width: a, height: l };
        }, enumerable: !1, configurable: !0 }), Object.defineProperty(o.prototype, "sizeStyle", { get: function() {
          var a = this, l = this.props.size, c = function(d) {
            if (a.state[d] === void 0 || a.state[d] === "auto") return "auto";
            if (a.propsSize && a.propsSize[d] && tt(a.propsSize[d].toString(), "%")) {
              if (tt(a.state[d].toString(), "%")) return a.state[d].toString();
              var u = a.getParentSize();
              return Number(a.state[d].toString().replace("px", "")) / u[d] * 100 + "%";
            }
            return $i(a.state[d]);
          };
          return { width: l && l.width !== void 0 && !this.state.isResizing ? $i(l.width) : c("width"), height: l && l.height !== void 0 && !this.state.isResizing ? $i(l.height) : c("height") };
        }, enumerable: !1, configurable: !0 }), o.prototype.getParentSize = function() {
          if (!this.parentNode) return this.window ? { width: this.window.innerWidth, height: this.window.innerHeight } : { width: 0, height: 0 };
          var a = this.appendBase();
          if (!a) return { width: 0, height: 0 };
          var l = !1, c = this.parentNode.style.flexWrap;
          c !== "wrap" && (l = !0, this.parentNode.style.flexWrap = "wrap"), a.style.position = "relative", a.style.minWidth = "100%";
          var d = { width: a.offsetWidth, height: a.offsetHeight };
          return l && (this.parentNode.style.flexWrap = c), this.removeBase(a), d;
        }, o.prototype.bindEvents = function() {
          this.window && (this.window.addEventListener("mouseup", this.onMouseUp), this.window.addEventListener("mousemove", this.onMouseMove), this.window.addEventListener("mouseleave", this.onMouseUp), this.window.addEventListener("touchmove", this.onMouseMove, { capture: !0, passive: !1 }), this.window.addEventListener("touchend", this.onMouseUp));
        }, o.prototype.unbindEvents = function() {
          this.window && (this.window.removeEventListener("mouseup", this.onMouseUp), this.window.removeEventListener("mousemove", this.onMouseMove), this.window.removeEventListener("mouseleave", this.onMouseUp), this.window.removeEventListener("touchmove", this.onMouseMove, !0), this.window.removeEventListener("touchend", this.onMouseUp));
        }, o.prototype.componentDidMount = function() {
          if (!(!this.resizable || !this.window)) {
            var a = this.window.getComputedStyle(this.resizable);
            this.setState({ width: this.state.width || this.size.width, height: this.state.height || this.size.height, flexBasis: a.flexBasis === "auto" ? void 0 : a.flexBasis });
          }
        }, o.prototype.componentWillUnmount = function() {
          this.window && this.unbindEvents();
        }, o.prototype.createSizeForCssProperty = function(a, l) {
          var c = this.propsSize && this.propsSize[l];
          return this.state[l] === "auto" && this.state.original[l] === a && (c === void 0 || c === "auto") ? "auto" : a;
        }, o.prototype.calculateNewMaxFromBoundary = function(a, l) {
          var c = this.props.boundsByDirection, d = this.state.direction, u = c && Kn("left", d), y = c && Kn("top", d), b, g;
          if (this.props.bounds === "parent") {
            var E = this.parentNode;
            E && (b = u ? this.resizableRight - this.parentLeft : E.offsetWidth + (this.parentLeft - this.resizableLeft), g = y ? this.resizableBottom - this.parentTop : E.offsetHeight + (this.parentTop - this.resizableTop));
          } else this.props.bounds === "window" ? this.window && (b = u ? this.resizableRight : this.window.innerWidth - this.resizableLeft, g = y ? this.resizableBottom : this.window.innerHeight - this.resizableTop) : this.props.bounds && (b = u ? this.resizableRight - this.targetLeft : this.props.bounds.offsetWidth + (this.targetLeft - this.resizableLeft), g = y ? this.resizableBottom - this.targetTop : this.props.bounds.offsetHeight + (this.targetTop - this.resizableTop));
          return b && Number.isFinite(b) && (a = a && a < b ? a : b), g && Number.isFinite(g) && (l = l && l < g ? l : g), { maxWidth: a, maxHeight: l };
        }, o.prototype.calculateNewSizeFromDirection = function(a, l) {
          var c = this.props.scale || 1, d = this.props.resizeRatio || 1, u = this.state, y = u.direction, b = u.original, g = this.props, E = g.lockAspectRatio, _ = g.lockAspectRatioExtraHeight, N = g.lockAspectRatioExtraWidth, T = b.width, O = b.height, M = _ || 0, Y = N || 0;
          return Kn("right", y) && (T = b.width + (a - b.x) * d / c, E && (O = (T - Y) / this.ratio + M)), Kn("left", y) && (T = b.width - (a - b.x) * d / c, E && (O = (T - Y) / this.ratio + M)), Kn("bottom", y) && (O = b.height + (l - b.y) * d / c, E && (T = (O - M) * this.ratio + Y)), Kn("top", y) && (O = b.height - (l - b.y) * d / c, E && (T = (O - M) * this.ratio + Y)), { newWidth: T, newHeight: O };
        }, o.prototype.calculateNewSizeFromAspectRatio = function(a, l, c, d) {
          var u = this.props, y = u.lockAspectRatio, b = u.lockAspectRatioExtraHeight, g = u.lockAspectRatioExtraWidth, E = d.width === void 0 ? 10 : d.width, _ = c.width === void 0 || c.width < 0 ? a : c.width, N = d.height === void 0 ? 10 : d.height, T = c.height === void 0 || c.height < 0 ? l : c.height, O = b || 0, M = g || 0;
          if (y) {
            var Y = (N - O) * this.ratio + M, le = (T - O) * this.ratio + M, ae = (E - M) / this.ratio + O, se = (_ - M) / this.ratio + O, pe = Math.max(E, Y), be = Math.min(_, le), J = Math.max(N, ae), Ee = Math.min(T, se);
            a = mo(a, pe, be), l = mo(l, J, Ee);
          } else a = mo(a, E, _), l = mo(l, N, T);
          return { newWidth: a, newHeight: l };
        }, o.prototype.setBoundingClientRect = function() {
          if (this.props.bounds === "parent") {
            var a = this.parentNode;
            if (a) {
              var l = a.getBoundingClientRect();
              this.parentLeft = l.left, this.parentTop = l.top;
            }
          }
          if (this.props.bounds && typeof this.props.bounds != "string") {
            var c = this.props.bounds.getBoundingClientRect();
            this.targetLeft = c.left, this.targetTop = c.top;
          }
          if (this.resizable) {
            var d = this.resizable.getBoundingClientRect(), u = d.left, y = d.top, b = d.right, g = d.bottom;
            this.resizableLeft = u, this.resizableRight = b, this.resizableTop = y, this.resizableBottom = g;
          }
        }, o.prototype.onResizeStart = function(a, l) {
          if (!(!this.resizable || !this.window)) {
            var c = 0, d = 0;
            if (a.nativeEvent && Ph(a.nativeEvent)) {
              if (c = a.nativeEvent.clientX, d = a.nativeEvent.clientY, a.nativeEvent.which === 3) return;
            } else a.nativeEvent && go(a.nativeEvent) && (c = a.nativeEvent.touches[0].clientX, d = a.nativeEvent.touches[0].clientY);
            if (!(this.props.onResizeStart && this.resizable && this.props.onResizeStart(a, l, this.resizable) === !1)) {
              this.props.size && (this.props.size.height !== void 0 && this.props.size.height !== this.state.height && this.setState({ height: this.props.size.height }), this.props.size.width !== void 0 && this.props.size.width !== this.state.width && this.setState({ width: this.props.size.width })), this.ratio = typeof this.props.lockAspectRatio == "number" ? this.props.lockAspectRatio : this.size.width / this.size.height;
              var u, y = this.window.getComputedStyle(this.resizable);
              if (y.flexBasis !== "auto") {
                var b = this.parentNode;
                if (b) {
                  var g = this.window.getComputedStyle(b).flexDirection;
                  this.flexDir = g.startsWith("row") ? "row" : "column", u = y.flexBasis;
                }
              }
              this.setBoundingClientRect(), this.bindEvents();
              var E = { original: { x: c, y: d, width: this.size.width, height: this.size.height }, isResizing: !0, backgroundStyle: Rt(Rt({}, this.state.backgroundStyle), { cursor: this.window.getComputedStyle(a.target).cursor || "auto" }), direction: l, flexBasis: u };
              this.setState(E);
            }
          }
        }, o.prototype.onMouseMove = function(a) {
          if (!(!this.state.isResizing || !this.resizable || !this.window)) {
            if (this.window.TouchEvent && go(a)) try {
              a.preventDefault(), a.stopPropagation();
            } catch {
            }
            var l = this.props, c = l.maxWidth, d = l.maxHeight, u = l.minWidth, y = l.minHeight, b = go(a) ? a.touches[0].clientX : a.clientX, g = go(a) ? a.touches[0].clientY : a.clientY, E = this.state, _ = E.direction, N = E.original, T = E.width, O = E.height, M = this.getParentSize(), Y = Dh(M, this.window.innerWidth, this.window.innerHeight, c, d, u, y);
            c = Y.maxWidth, d = Y.maxHeight, u = Y.minWidth, y = Y.minHeight;
            var le = this.calculateNewSizeFromDirection(b, g), ae = le.newHeight, se = le.newWidth, pe = this.calculateNewMaxFromBoundary(c, d), be = this.calculateNewSizeFromAspectRatio(se, ae, { width: pe.maxWidth, height: pe.maxHeight }, { width: u, height: y });
            if (se = be.newWidth, ae = be.newHeight, this.props.grid) {
              var J = rc(se, this.props.grid[0]), Ee = rc(ae, this.props.grid[1]), L = this.props.snapGap || 0;
              se = L === 0 || Math.abs(J - se) <= L ? J : se, ae = L === 0 || Math.abs(Ee - ae) <= L ? Ee : ae;
            }
            this.props.snap && this.props.snap.x && (se = oc(se, this.props.snap.x, this.props.snapGap)), this.props.snap && this.props.snap.y && (ae = oc(ae, this.props.snap.y, this.props.snapGap));
            var U = { width: se - N.width, height: ae - N.height };
            if (T && typeof T == "string") {
              if (tt(T, "%")) {
                var te = se / M.width * 100;
                se = te + "%";
              } else if (tt(T, "vw")) {
                var D = se / this.window.innerWidth * 100;
                se = D + "vw";
              } else if (tt(T, "vh")) {
                var w = se / this.window.innerHeight * 100;
                se = w + "vh";
              }
            }
            if (O && typeof O == "string") {
              if (tt(O, "%")) {
                var te = ae / M.height * 100;
                ae = te + "%";
              } else if (tt(O, "vw")) {
                var D = ae / this.window.innerWidth * 100;
                ae = D + "vw";
              } else if (tt(O, "vh")) {
                var w = ae / this.window.innerHeight * 100;
                ae = w + "vh";
              }
            }
            var A = { width: this.createSizeForCssProperty(se, "width"), height: this.createSizeForCssProperty(ae, "height") };
            this.flexDir === "row" ? A.flexBasis = A.width : this.flexDir === "column" && (A.flexBasis = A.height), this.setState(A), this.props.onResize && this.props.onResize(a, _, this.resizable, U);
          }
        }, o.prototype.onMouseUp = function(a) {
          var l = this.state, c = l.isResizing, d = l.direction, u = l.original;
          if (!(!c || !this.resizable)) {
            var y = { width: this.size.width - u.width, height: this.size.height - u.height };
            this.props.onResizeStop && this.props.onResizeStop(a, d, this.resizable, y), this.props.size && this.setState(this.props.size), this.unbindEvents(), this.setState({ isResizing: !1, backgroundStyle: Rt(Rt({}, this.state.backgroundStyle), { cursor: "auto" }) });
          }
        }, o.prototype.updateSize = function(a) {
          this.setState({ width: a.width, height: a.height });
        }, o.prototype.renderResizer = function() {
          var a = this, l = this.props, c = l.enable, d = l.handleStyles, u = l.handleClasses, y = l.handleWrapperStyle, b = l.handleWrapperClass, g = l.handleComponent;
          if (!c) return null;
          var E = Object.keys(c).map(function(_) {
            return c[_] === !1 ? null : v.createElement(Th, { key: _, direction: _, onResizeStart: a.onResizeStart, replaceStyles: d && d[_], className: u && u[_] }, g && g[_] ? g[_] : null);
          });
          return v.createElement("div", { className: b, style: y }, E);
        }, o.prototype.render = function() {
          var a = this, l = Object.keys(this.props).reduce(function(u, y) {
            return Ih.indexOf(y) === -1 && (u[y] = a.props[y]), u;
          }, {}), c = Rt(Rt(Rt({ position: "relative", userSelect: this.state.isResizing ? "none" : "auto" }, this.props.style), this.sizeStyle), { maxWidth: this.props.maxWidth, maxHeight: this.props.maxHeight, minWidth: this.props.minWidth, minHeight: this.props.minHeight, boxSizing: "border-box", flexShrink: 0 });
          this.state.flexBasis && (c.flexBasis = this.state.flexBasis);
          var d = this.props.as || "div";
          return v.createElement(d, Rt({ ref: this.ref, style: c, className: this.props.className }, l), this.state.isResizing && v.createElement("div", { style: this.state.backgroundStyle }), this.props.children, this.renderResizer());
        }, o.defaultProps = { as: "div", onResizeStart: function() {
        }, onResize: function() {
        }, onResizeStop: function() {
        }, enable: { top: !0, right: !0, bottom: !0, left: !0, topRight: !0, bottomRight: !0, bottomLeft: !0, topLeft: !0 }, style: {}, grid: [1, 1], lockAspectRatio: !1, lockAspectRatioExtraWidth: 0, lockAspectRatioExtraHeight: 0, scale: 1, resizeRatio: 1, snapGap: 0 }, o;
      })(v.PureComponent), Hi = function(n, o) {
        return Hi = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(a, l) {
          a.__proto__ = l;
        } || function(a, l) {
          for (var c in l) l.hasOwnProperty(c) && (a[c] = l[c]);
        }, Hi(n, o);
      };
      function Mh(n, o) {
        Hi(n, o);
        function a() {
          this.constructor = n;
        }
        n.prototype = o === null ? Object.create(o) : (a.prototype = o.prototype, new a());
      }
      var Pt = function() {
        return Pt = Object.assign || function(n) {
          for (var o, a = 1, l = arguments.length; a < l; a++) for (var c in o = arguments[a], o) Object.prototype.hasOwnProperty.call(o, c) && (n[c] = o[c]);
          return n;
        }, Pt.apply(this, arguments);
      };
      function Ah(n, o) {
        var a = {};
        for (var l in n) Object.prototype.hasOwnProperty.call(n, l) && o.indexOf(l) < 0 && (a[l] = n[l]);
        if (n != null && typeof Object.getOwnPropertySymbols == "function") for (var c = 0, l = Object.getOwnPropertySymbols(n); c < l.length; c++) o.indexOf(l[c]) < 0 && Object.prototype.propertyIsEnumerable.call(n, l[c]) && (a[l[c]] = n[l[c]]);
        return a;
      }
      var zh = _h.default, Lh = { width: "auto", height: "auto", display: "inline-block", position: "absolute", top: 0, left: 0 }, jh = function(n) {
        return { bottom: n, bottomLeft: n, bottomRight: n, left: n, right: n, top: n, topLeft: n, topRight: n };
      }, ac = (function(n) {
        Mh(o, n);
        function o(a) {
          var l = n.call(this, a) || this;
          return l.resizing = !1, l.resizingPosition = { x: 0, y: 0 }, l.offsetFromParent = { left: 0, top: 0 }, l.resizableElement = { current: null }, l.refDraggable = function(c) {
            c && (l.draggable = c);
          }, l.refResizable = function(c) {
            c && (l.resizable = c, l.resizableElement.current = c.resizable);
          }, l.state = { original: { x: 0, y: 0 }, bounds: { top: 0, right: 0, bottom: 0, left: 0 }, maxWidth: a.maxWidth, maxHeight: a.maxHeight }, l.onResizeStart = l.onResizeStart.bind(l), l.onResize = l.onResize.bind(l), l.onResizeStop = l.onResizeStop.bind(l), l.onDragStart = l.onDragStart.bind(l), l.onDrag = l.onDrag.bind(l), l.onDragStop = l.onDragStop.bind(l), l.getMaxSizesFromProps = l.getMaxSizesFromProps.bind(l), l;
        }
        return o.prototype.componentDidMount = function() {
          this.updateOffsetFromParent();
          var a = this.offsetFromParent, l = a.left, c = a.top, d = this.getDraggablePosition(), u = d.x, y = d.y;
          this.draggable.setState({ x: u - l, y: y - c }), this.forceUpdate();
        }, o.prototype.getDraggablePosition = function() {
          var a = this.draggable.state;
          return { x: a.x, y: a.y };
        }, o.prototype.getParent = function() {
          return this.resizable && this.resizable.parentNode;
        }, o.prototype.getParentSize = function() {
          return this.resizable.getParentSize();
        }, o.prototype.getMaxSizesFromProps = function() {
          return { maxWidth: this.props.maxWidth === void 0 ? 2 ** 53 - 1 : this.props.maxWidth, maxHeight: this.props.maxHeight === void 0 ? 2 ** 53 - 1 : this.props.maxHeight };
        }, o.prototype.getSelfElement = function() {
          return this.resizable && this.resizable.resizable;
        }, o.prototype.getOffsetHeight = function(a) {
          var l = this.props.scale;
          switch (this.props.bounds) {
            case "window":
              return window.innerHeight / l;
            case "body":
              return document.body.offsetHeight / l;
            default:
              return a.offsetHeight;
          }
        }, o.prototype.getOffsetWidth = function(a) {
          var l = this.props.scale;
          switch (this.props.bounds) {
            case "window":
              return window.innerWidth / l;
            case "body":
              return document.body.offsetWidth / l;
            default:
              return a.offsetWidth;
          }
        }, o.prototype.onDragStart = function(a, l) {
          if (this.props.onDragStart && this.props.onDragStart(a, l), this.props.bounds) {
            var c = this.getParent(), d = this.props.scale, u;
            if (this.props.bounds === "parent") u = c;
            else if (this.props.bounds === "body") {
              var y = c.getBoundingClientRect(), b = y.left, g = y.top, E = document.body.getBoundingClientRect(), _ = -(b - c.offsetLeft * d - E.left) / d, N = -(g - c.offsetTop * d - E.top) / d, T = (document.body.offsetWidth - this.resizable.size.width * d) / d + _, O = (document.body.offsetHeight - this.resizable.size.height * d) / d + N;
              return this.setState({ bounds: { top: N, right: T, bottom: O, left: _ } });
            } else if (this.props.bounds === "window") {
              if (!this.resizable) return;
              var M = c.getBoundingClientRect(), Y = M.left, le = M.top, ae = -(Y - c.offsetLeft * d) / d, se = -(le - c.offsetTop * d) / d, T = (window.innerWidth - this.resizable.size.width * d) / d + ae, O = (window.innerHeight - this.resizable.size.height * d) / d + se;
              return this.setState({ bounds: { top: se, right: T, bottom: O, left: ae } });
            } else u = document.querySelector(this.props.bounds);
            if (!(!(u instanceof HTMLElement) || !(c instanceof HTMLElement))) {
              var pe = u.getBoundingClientRect(), be = pe.left, J = pe.top, Ee = c.getBoundingClientRect(), L = Ee.left, U = Ee.top, te = (be - L) / d, D = J - U;
              if (this.resizable) {
                this.updateOffsetFromParent();
                var w = this.offsetFromParent;
                this.setState({ bounds: { top: D - w.top, right: te + (u.offsetWidth - this.resizable.size.width) - w.left / d, bottom: D + (u.offsetHeight - this.resizable.size.height) - w.top, left: te - w.left / d } });
              }
            }
          }
        }, o.prototype.onDrag = function(a, l) {
          if (this.props.onDrag) {
            var c = this.offsetFromParent;
            return this.props.onDrag(a, Pt(Pt({}, l), { x: l.x - c.left, y: l.y - c.top }));
          }
        }, o.prototype.onDragStop = function(a, l) {
          if (this.props.onDragStop) {
            var c = this.offsetFromParent, d = c.left, u = c.top;
            return this.props.onDragStop(a, Pt(Pt({}, l), { x: l.x + d, y: l.y + u }));
          }
        }, o.prototype.onResizeStart = function(a, l, c) {
          a.stopPropagation(), this.resizing = !0;
          var d = this.props.scale, u = this.offsetFromParent, y = this.getDraggablePosition();
          if (this.resizingPosition = { x: y.x + u.left, y: y.y + u.top }, this.setState({ original: y }), this.props.bounds) {
            var b = this.getParent(), g = void 0;
            g = this.props.bounds === "parent" ? b : this.props.bounds === "body" ? document.body : this.props.bounds === "window" ? window : document.querySelector(this.props.bounds);
            var E = this.getSelfElement();
            if (E instanceof Element && (g instanceof HTMLElement || g === window) && b instanceof HTMLElement) {
              var _ = this.getMaxSizesFromProps(), N = _.maxWidth, T = _.maxHeight, O = this.getParentSize();
              if (N && typeof N == "string") if (N.endsWith("%")) {
                var M = Number(N.replace("%", "")) / 100;
                N = O.width * M;
              } else N.endsWith("px") && (N = Number(N.replace("px", "")));
              if (T && typeof T == "string") if (T.endsWith("%")) {
                var M = Number(T.replace("%", "")) / 100;
                T = O.width * M;
              } else T.endsWith("px") && (T = Number(T.replace("px", "")));
              var Y = E.getBoundingClientRect(), le = Y.left, ae = Y.top, se = this.props.bounds === "window" ? { left: 0, top: 0 } : g.getBoundingClientRect(), pe = se.left, be = se.top, J = this.getOffsetWidth(g), Ee = this.getOffsetHeight(g), L = l.toLowerCase().endsWith("left"), U = l.toLowerCase().endsWith("right"), te = l.startsWith("top"), D = l.startsWith("bottom");
              if (L && this.resizable) {
                var w = (le - pe) / d + this.resizable.size.width;
                this.setState({ maxWidth: w > Number(N) ? N : w });
              }
              if (U || this.props.lockAspectRatio && !L) {
                var w = J + (pe - le) / d;
                this.setState({ maxWidth: w > Number(N) ? N : w });
              }
              if (te && this.resizable) {
                var w = (ae - be) / d + this.resizable.size.height;
                this.setState({ maxHeight: w > Number(T) ? T : w });
              }
              if (D || this.props.lockAspectRatio && !te) {
                var w = Ee + (be - ae) / d;
                this.setState({ maxHeight: w > Number(T) ? T : w });
              }
            }
          } else this.setState({ maxWidth: this.props.maxWidth, maxHeight: this.props.maxHeight });
          this.props.onResizeStart && this.props.onResizeStart(a, l, c);
        }, o.prototype.onResize = function(a, l, c, d) {
          var u = { x: this.state.original.x, y: this.state.original.y }, y = -d.width, b = -d.height;
          ["top", "left", "topLeft", "bottomLeft", "topRight"].indexOf(l) !== -1 && (l === "bottomLeft" ? u.x += y : (l === "topRight" || (u.x += y), u.y += b)), (u.x !== this.draggable.state.x || u.y !== this.draggable.state.y) && this.draggable.setState(u), this.updateOffsetFromParent();
          var g = this.offsetFromParent, E = this.getDraggablePosition().x + g.left, _ = this.getDraggablePosition().y + g.top;
          this.resizingPosition = { x: E, y: _ }, this.props.onResize && this.props.onResize(a, l, c, d, { x: E, y: _ });
        }, o.prototype.onResizeStop = function(a, l, c, d) {
          this.resizing = !1;
          var u = this.getMaxSizesFromProps(), y = u.maxWidth, b = u.maxHeight;
          this.setState({ maxWidth: y, maxHeight: b }), this.props.onResizeStop && this.props.onResizeStop(a, l, c, d, this.resizingPosition);
        }, o.prototype.updateSize = function(a) {
          this.resizable && this.resizable.updateSize({ width: a.width, height: a.height });
        }, o.prototype.updatePosition = function(a) {
          this.draggable.setState(a);
        }, o.prototype.updateOffsetFromParent = function() {
          var a = this.props.scale, l = this.getParent(), c = this.getSelfElement();
          if (!l || c === null) return { top: 0, left: 0 };
          var d = l.getBoundingClientRect(), u = d.left, y = d.top, b = c.getBoundingClientRect(), g = this.getDraggablePosition();
          this.offsetFromParent = { left: b.left - u - g.x * a, top: b.top - y - g.y * a };
        }, o.prototype.render = function() {
          var a = this.props, l = a.disableDragging, c = a.style, d = a.dragHandleClassName, u = a.position, y = a.onMouseDown, b = a.onMouseUp, g = a.dragAxis, E = a.dragGrid, _ = a.bounds, N = a.enableUserSelectHack, T = a.cancel, O = a.children;
          a.onResizeStart, a.onResize, a.onResizeStop, a.onDragStart, a.onDrag, a.onDragStop;
          var M = a.resizeHandleStyles, Y = a.resizeHandleClasses, le = a.resizeHandleComponent, ae = a.enableResizing, se = a.resizeGrid, pe = a.resizeHandleWrapperClass, be = a.resizeHandleWrapperStyle, J = a.scale, Ee = a.allowAnyClick, L = Ah(a, "disableDragging.style.dragHandleClassName.position.onMouseDown.onMouseUp.dragAxis.dragGrid.bounds.enableUserSelectHack.cancel.children.onResizeStart.onResize.onResizeStop.onDragStart.onDrag.onDragStop.resizeHandleStyles.resizeHandleClasses.resizeHandleComponent.enableResizing.resizeGrid.resizeHandleWrapperClass.resizeHandleWrapperStyle.scale.allowAnyClick".split(".")), U = this.props.default ? Pt({}, this.props.default) : void 0;
          delete L.default;
          var te = l || d ? { cursor: "auto" } : { cursor: "move" }, D = Pt(Pt(Pt({}, Lh), te), c), w = this.offsetFromParent, A = w.left, X = w.top, ce;
          u && (ce = { x: u.x - A, y: u.y - X });
          var K = this.resizing ? void 0 : ce, ee = this.resizing ? "both" : g;
          return (0, v.createElement)(zh, { ref: this.refDraggable, handle: d ? "." + d : void 0, defaultPosition: U, onMouseDown: y, onMouseUp: b, onStart: this.onDragStart, onDrag: this.onDrag, onStop: this.onDragStop, axis: ee, disabled: l, grid: E, bounds: _ ? this.state.bounds : void 0, position: K, enableUserSelectHack: N, cancel: T, scale: J, allowAnyClick: Ee, nodeRef: this.resizableElement }, (0, v.createElement)(Rh, Pt({}, L, { ref: this.refResizable, defaultSize: U, size: this.props.size, enable: typeof ae == "boolean" ? jh(ae) : ae, onResizeStart: this.onResizeStart, onResize: this.onResize, onResizeStop: this.onResizeStop, style: D, minWidth: this.props.minWidth, minHeight: this.props.minHeight, maxWidth: this.resizing ? this.state.maxWidth : this.props.maxWidth, maxHeight: this.resizing ? this.state.maxHeight : this.props.maxHeight, grid: se, handleWrapperClass: pe, handleWrapperStyle: be, lockAspectRatio: this.props.lockAspectRatio, lockAspectRatioExtraWidth: this.props.lockAspectRatioExtraWidth, lockAspectRatioExtraHeight: this.props.lockAspectRatioExtraHeight, handleStyles: M, handleClasses: Y, handleComponent: le, scale: this.props.scale }), O));
        }, o.defaultProps = { maxWidth: 2 ** 53 - 1, maxHeight: 2 ** 53 - 1, scale: 1, onResizeStart: function() {
        }, onResize: function() {
        }, onResizeStop: function() {
        }, onDragStart: function() {
        }, onDrag: function() {
        }, onDragStop: function() {
        } }, o;
      })(v.PureComponent), Vh = class extends v.Component {
        constructor(n) {
          super(n), this.handleTabClick = this.handleTabClick.bind(this);
        }
        handleTabClick(n) {
          this.setState({ activeTab: n }, () => {
            this.props.onClick(n);
          });
        }
        render() {
          return v.createElement("div", { className: "ck-inspector-horizontal-nav" }, this.props.definitions.map((n) => v.createElement(Uh, { key: n, label: n, isActive: this.props.activeTab === n, onClick: () => this.handleTabClick(n) })));
        }
      }, Uh = class extends v.Component {
        render() {
          return v.createElement("button", { className: ["ck-inspector-horizontal-nav__item", this.props.isActive ? " ck-inspector-horizontal-nav__item_active" : ""].join(" "), key: this.props.label, onClick: this.props.onClick, type: "button" }, this.props.label);
        }
      }, br = class extends v.Component {
        render() {
          let n = Array.isArray(this.props.children) ? this.props.children : [this.props.children];
          return v.createElement("div", { className: "ck-inspector-navbox" }, n.length > 1 ? v.createElement("div", { className: "ck-inspector-navbox__navigation" }, n[0]) : "", v.createElement("div", { className: "ck-inspector-navbox__content" }, n[n.length - 1]));
        }
      }, vr = class extends v.Component {
        constructor(n) {
          super(n), this.handleTabClick = this.handleTabClick.bind(this);
        }
        handleTabClick(n) {
          this.props.onTabChange(n);
        }
        render() {
          let n = Array.isArray(this.props.children) ? this.props.children : [this.props.children];
          return v.createElement(br, null, [this.props.contentBefore, v.createElement(Vh, { key: "navigation", definitions: n.map((o) => o.props.label), activeTab: this.props.activeTab, onClick: this.handleTabClick }), this.props.contentAfter], n.filter((o) => o.props.label === this.props.activeTab));
        }
      };
      function Fh(n, o) {
        return n === o || Number.isNaN(n) && Number.isNaN(o);
      }
      function sc(n) {
        return Object.getOwnPropertySymbols(n).filter((o) => Object.prototype.propertyIsEnumerable.call(n, o));
      }
      function lc(n) {
        return n == null ? n === void 0 ? "[object Undefined]" : "[object Null]" : Object.prototype.toString.call(n);
      }
      var $h = "[object RegExp]", Hh = "[object String]", Bh = "[object Number]", Wh = "[object Boolean]", qh = "[object Symbol]", Kh = "[object Date]", Qh = "[object Map]", Yh = "[object Set]", Gh = "[object Array]", Xh = "[object Function]", Zh = "[object ArrayBuffer]", Bi = "[object Object]", Jh = "[object Error]", em = "[object DataView]", tm = "[object Uint8Array]", nm = "[object Uint8ClampedArray]", rm = "[object Uint16Array]", om = "[object Uint32Array]", im = "[object BigUint64Array]", am = "[object Int8Array]", sm = "[object Int16Array]", lm = "[object Int32Array]", cm = "[object BigInt64Array]", um = "[object Float32Array]", dm = "[object Float64Array]";
      function cc(n) {
        if (!n || typeof n != "object") return !1;
        let o = Object.getPrototypeOf(n);
        return o === null || o === Object.prototype || Object.getPrototypeOf(o) === null ? Object.prototype.toString.call(n) === "[object Object]" : !1;
      }
      function pm(n, o, a) {
        return kr(n, o, void 0, void 0, void 0, void 0, a);
      }
      function kr(n, o, a, l, c, d, u) {
        let y = u(n, o, a, l, c, d);
        if (y !== void 0) return y;
        if (typeof n == typeof o) switch (typeof n) {
          case "bigint":
          case "string":
          case "boolean":
          case "symbol":
          case "undefined":
            return n === o;
          case "number":
            return n === o || Object.is(n, o);
          case "function":
            return n === o;
          case "object":
            return wr(n, o, d, u);
        }
        return wr(n, o, d, u);
      }
      function wr(n, o, a, l) {
        if (Object.is(n, o)) return !0;
        let c = lc(n), d = lc(o);
        if (c === "[object Arguments]" && (c = Bi), d === "[object Arguments]" && (d = Bi), c !== d) return !1;
        switch (c) {
          case Hh:
            return n.toString() === o.toString();
          case Bh:
            return Fh(n.valueOf(), o.valueOf());
          case Wh:
          case Kh:
          case qh:
            return Object.is(n.valueOf(), o.valueOf());
          case $h:
            return n.source === o.source && n.flags === o.flags;
          case Xh:
            return n === o;
        }
        a ?? (a = /* @__PURE__ */ new Map());
        let u = a.get(n), y = a.get(o);
        if (u != null && y != null) return u === o;
        a.set(n, o), a.set(o, n);
        try {
          switch (c) {
            case Qh:
              if (n.size !== o.size) return !1;
              for (let [b, g] of n.entries()) if (!o.has(b) || !kr(g, o.get(b), b, n, o, a, l)) return !1;
              return !0;
            case Yh: {
              if (n.size !== o.size) return !1;
              let b = Array.from(n.values()), g = Array.from(o.values());
              for (let E = 0; E < b.length; E++) {
                let _ = b[E], N = g.findIndex((T) => kr(_, T, void 0, n, o, a, l));
                if (N === -1) return !1;
                g.splice(N, 1);
              }
              return !0;
            }
            case Gh:
            case tm:
            case nm:
            case rm:
            case om:
            case im:
            case am:
            case sm:
            case lm:
            case cm:
            case um:
            case dm:
              if (typeof Buffer < "u" && Buffer.isBuffer(n) !== Buffer.isBuffer(o) || n.length !== o.length) return !1;
              for (let b = 0; b < n.length; b++) if (!kr(n[b], o[b], b, n, o, a, l)) return !1;
              return !0;
            case Zh:
              return n.byteLength === o.byteLength ? wr(new Uint8Array(n), new Uint8Array(o), a, l) : !1;
            case em:
              return n.byteLength !== o.byteLength || n.byteOffset !== o.byteOffset ? !1 : wr(new Uint8Array(n), new Uint8Array(o), a, l);
            case Jh:
              return n.name === o.name && n.message === o.message;
            case Bi: {
              if (!(wr(n.constructor, o.constructor, a, l) || cc(n) && cc(o))) return !1;
              let b = [...Object.keys(n), ...sc(n)], g = [...Object.keys(o), ...sc(o)];
              if (b.length !== g.length) return !1;
              for (let E = 0; E < b.length; E++) {
                let _ = b[E], N = n[_];
                if (!Object.hasOwn(o, _)) return !1;
                let T = o[_];
                if (!kr(N, T, _, n, o, a, l)) return !1;
              }
              return !0;
            }
            default:
              return !1;
          }
        } finally {
          a.delete(n), a.delete(o);
        }
      }
      function fm() {
      }
      function Qn(n, o) {
        return pm(n, o, fm);
      }
      var Wi = class extends v.Component {
        render() {
          return [v.createElement("label", { htmlFor: this.props.id, key: "label" }, this.props.label, ":"), v.createElement("select", { id: this.props.id, value: this.props.value, onChange: this.props.onChange, key: "select" }, this.props.options.map((n) => v.createElement("option", { value: n, key: n }, n)))];
        }
        shouldComponentUpdate(n) {
          return !Qn(this.props, n);
        }
      }, ot = class extends v.PureComponent {
        render() {
          let n = ["ck-inspector-button", this.props.className || "", this.props.isOn ? "ck-inspector-button_on" : "", this.props.isEnabled === !1 ? "ck-inspector-button_disabled" : ""].filter((o) => o).join(" ");
          return v.createElement("button", { className: n, type: "button", onClick: this.props.isEnabled === !1 ? () => {
          } : this.props.onClick, title: this.props.title || this.props.text }, v.createElement("span", null, this.props.text), this.props.icon);
        }
      }, yt = class extends v.Component {
        render() {
          return v.createElement("div", { className: ["ck-inspector-pane", this.props.splitVertically ? "ck-inspector-pane_vsplit" : "", this.props.isEmpty ? "ck-inspector-pane_empty" : ""].join(" ") }, this.props.children);
        }
      }, en = v.createContext({ document: typeof document > "u" ? null : document, window: typeof window > "u" ? null : window }), hm = 200, mm = { position: "relative" }, gm = (Yi = class extends v.Component {
        get maxSidePaneWidth() {
          let n = this.context.window;
          return Math.min(n.innerWidth - 400, n.innerWidth * 0.8);
        }
        render() {
          return v.createElement("div", { className: "ck-inspector-side-pane" }, v.createElement(ac, { enableResizing: { left: !0 }, disableDragging: !0, minWidth: hm, maxWidth: this.maxSidePaneWidth, style: mm, position: { x: "100%", y: "100%" }, size: { width: this.props.sidePaneWidth, height: "100%" }, onResizeStop: (n, o, a) => this.props.setSidePaneWidth(a.style.width) }, this.props.children));
        }
      }, kn(Yi, "contextType", en), Yi), bo = qe(({ ui: { sidePaneWidth: n } }) => ({ sidePaneWidth: n }), { setSidePaneWidth: cf })(gm), uc = class extends v.Component {
        constructor(n) {
          super(n), this.handleClick = this.handleClick.bind(this);
        }
        handleClick(n) {
          this.globalTreeProps.onClick(n, this.definition.node);
        }
        getChildren() {
          return this.definition.children.map((n, o) => pc(n, o, this.props.globalTreeProps));
        }
        get definition() {
          return this.props.definition;
        }
        get globalTreeProps() {
          return this.props.globalTreeProps || {};
        }
        get isActive() {
          return this.definition.node === this.globalTreeProps.activeNode;
        }
        shouldComponentUpdate(n) {
          return !Qn(this.props, n);
        }
      }, ym = 500, dc = class extends v.PureComponent {
        render() {
          let n, o = vl(this.props.value, ym);
          return this.props.dontRenderValue || (n = v.createElement("span", { className: "ck-inspector-tree-node__attribute__value" }, o)), v.createElement("span", { className: "ck-inspector-tree-node__attribute" }, v.createElement("span", { className: "ck-inspector-tree-node__attribute__name", title: o }, this.props.name), n);
        }
      }, Yn = class extends v.Component {
        render() {
          let n = this.props.definition, o = { className: ["ck-inspector-tree__position", n.type === "selection" ? "ck-inspector-tree__position_selection" : "", n.type === "marker" ? "ck-inspector-tree__position_marker" : "", n.isEnd ? "ck-inspector-tree__position_end" : ""].join(" "), style: {} };
          return n.presentation && n.presentation.color && (o.style["--ck-inspector-color-tree-position"] = n.presentation.color), n.type === "marker" && (o["data-marker-name"] = n.name), v.createElement("span", o, "​");
        }
        shouldComponentUpdate(n) {
          return !Qn(this.props, n);
        }
      }, bm = class extends uc {
        render() {
          let n = this.definition, o = n.presentation, a = o && o.isEmpty, l = o && o.cssClass, c = this.getChildren(), d = ["ck-inspector-code", "ck-inspector-tree-node", this.isActive ? "ck-inspector-tree-node_active" : "", a ? "ck-inspector-tree-node_empty" : "", l], u = [], y = [];
          n.positionsBefore && n.positionsBefore.forEach((g, E) => {
            u.push(v.createElement(Yn, { key: "position-before:" + E, definition: g }));
          }), n.positionsAfter && n.positionsAfter.forEach((g, E) => {
            y.push(v.createElement(Yn, { key: "position-after:" + E, definition: g }));
          }), n.positions && n.positions.forEach((g, E) => {
            c.push(v.createElement(Yn, { key: "position" + E, definition: g }));
          });
          let b = n.name;
          return this.globalTreeProps.showElementTypes && (b = n.elementType + ":" + b), v.createElement("div", { className: d.join(" "), onClick: this.handleClick }, u, v.createElement("span", { className: "ck-inspector-tree-node__name" }, v.createElement("span", { className: "ck-inspector-tree-node__name__bracket ck-inspector-tree-node__name__bracket_open" }), b, this.getAttributes(), a ? "" : v.createElement("span", { className: "ck-inspector-tree-node__name__bracket ck-inspector-tree-node__name__bracket_close" })), v.createElement("div", { className: "ck-inspector-tree-node__content" }, c), a ? "" : v.createElement("span", { className: "ck-inspector-tree-node__name ck-inspector-tree-node__name_close" }, v.createElement("span", { className: "ck-inspector-tree-node__name__bracket ck-inspector-tree-node__name__bracket_open" }), "/", b, v.createElement("span", { className: "ck-inspector-tree-node__name__bracket ck-inspector-tree-node__name__bracket_close" }), y));
        }
        getAttributes() {
          let n = [], o = this.definition;
          for (let [a, l] of o.attributes) n.push(v.createElement(dc, { key: a, name: a, value: l }));
          return n;
        }
        shouldComponentUpdate(n) {
          return !Qn(this.props, n);
        }
      }, vm = class extends uc {
        render() {
          let n = this.definition, o = ["ck-inspector-tree-text", this.isActive ? "ck-inspector-tree-node_active" : ""].join(" "), a = this.definition.text;
          n.positions && n.positions.length && (a = a.split(""), Array.from(n.positions).sort((c, d) => c.offset < d.offset ? -1 : c.offset === d.offset ? 0 : 1).reverse().forEach((c, d) => {
            a.splice(c.offset - n.startOffset, 0, v.createElement(Yn, { key: "position" + d, definition: c }));
          }));
          let l = [a];
          return n.positionsBefore && n.positionsBefore.length && n.positionsBefore.forEach((c, d) => {
            l.unshift(v.createElement(Yn, { key: "position-before:" + d, definition: c }));
          }), n.positionsAfter && n.positionsAfter.length && n.positionsAfter.forEach((c, d) => {
            l.push(v.createElement(Yn, { key: "position-after:" + d, definition: c }));
          }), v.createElement("span", { className: o, onClick: this.handleClick }, v.createElement("span", { className: "ck-inspector-tree-node__content" }, this.globalTreeProps.showCompactText ? "" : this.getAttributes(), this.globalTreeProps.showCompactText ? "" : '"', l, this.globalTreeProps.showCompactText ? "" : '"'));
        }
        getAttributes() {
          let n = [], o = this.definition, a = o.presentation, l = a && a.dontRenderAttributeValue;
          for (let [c, d] of o.attributes) n.push(v.createElement(dc, { key: c, name: c, value: d, dontRenderValue: l }));
          return v.createElement("span", { className: "ck-inspector-tree-text__attributes" }, n);
        }
        shouldComponentUpdate(n) {
          return !Qn(this.props, n);
        }
      }, km = class extends v.Component {
        render() {
          return v.createElement("span", { className: "ck-inspector-tree-comment", dangerouslySetInnerHTML: { __html: this.props.definition.text } });
        }
      };
      function pc(n, o, a) {
        if (n.type === "element") return v.createElement(bm, { key: o, definition: n, globalTreeProps: a });
        if (n.type === "text") return v.createElement(vm, { key: o, definition: n, globalTreeProps: a });
        if (n.type === "comment") return v.createElement(km, { key: o, definition: n });
      }
      var vo = class extends v.Component {
        render() {
          let n;
          return n = this.props.definition ? this.props.definition.map((o, a) => pc(o, a, { onClick: this.props.onClick, showCompactText: this.props.showCompactText, showElementTypes: this.props.showElementTypes, activeNode: this.props.activeNode })) : "Nothing to show.", v.createElement("div", { className: ["ck-inspector-tree", ...this.props.className || [], this.props.textDirection ? "ck-inspector-tree_text-direction_" + this.props.textDirection : "", this.props.showCompactText ? "ck-inspector-tree_compact-text" : ""].join(" ") }, n);
        }
      }, qi = class extends v.PureComponent {
        render() {
          return [v.createElement("input", { type: "checkbox", className: "ck-inspector-checkbox", id: this.props.id, key: "input", checked: this.props.isChecked, onChange: this.props.onChange }), v.createElement("label", { htmlFor: this.props.id, key: "label" }, this.props.label)];
        }
      }, wm = class extends v.Component {
        constructor(n) {
          super(n), this.handleTreeClick = this.handleTreeClick.bind(this), this.handleRootChange = this.handleRootChange.bind(this);
        }
        handleTreeClick(n, o) {
          n.persist(), n.stopPropagation(), this.props.setModelCurrentNode(o), n.detail === 2 && this.props.setModelActiveTab("Inspect");
        }
        handleRootChange(n) {
          this.props.setModelCurrentRootName(n.target.value);
        }
        render() {
          let n = this.props.editors.get(this.props.currentEditorName);
          return v.createElement(br, null, [v.createElement("div", { className: "ck-inspector-tree__config", key: "root-cfg" }, v.createElement(Wi, { id: "view-root-select", label: "Root", value: this.props.currentRootName, options: wl(n).map((o) => o.rootName), onChange: this.handleRootChange })), v.createElement("span", { className: "ck-inspector-separator", key: "separator" }), v.createElement("div", { className: "ck-inspector-tree__config", key: "text-cfg" }, v.createElement(qi, { label: "Compact text", id: "model-compact-text", isChecked: this.props.showCompactText, onChange: this.props.toggleModelShowCompactText }), v.createElement(qi, { label: "Show markers", id: "model-show-markers", isChecked: this.props.showMarkers, onChange: this.props.toggleModelShowMarkers }))], v.createElement(vo, { className: [this.props.showMarkers ? "" : "ck-inspector-model-tree__hide-markers"], definition: this.props.treeDefinition, textDirection: n.locale.contentLanguageDirection, onClick: this.handleTreeClick, showCompactText: this.props.showCompactText, activeNode: this.props.currentNode }));
        }
      }, Em = qe(({ editors: n, currentEditorName: o, model: { treeDefinition: a, currentRootName: l, currentNode: c, ui: { showMarkers: d, showCompactText: u } } }) => ({ treeDefinition: a, editors: n, currentEditorName: o, currentRootName: l, currentNode: c, showMarkers: d, showCompactText: u }), { toggleModelShowCompactText: sf, setModelCurrentRootName: rf, toggleModelShowMarkers: af, setModelCurrentNode: of, setModelActiveTab: rl })(wm), xm = 2e3, _m = class hp extends v.Component {
        render() {
          let o = this.props.presentation && this.props.presentation.expandCollapsibles, a = [];
          for (let l in this.props.itemDefinitions) {
            let c = this.props.itemDefinitions[l], { subProperties: d, presentation: u = {} } = c, y = d && Object.keys(d).length, b = vl(String(c.value), xm), g = [v.createElement(Cm, { key: `${this.props.name}-${l}-name`, name: l, listUid: this.props.name, canCollapse: y, colorBox: u.colorBox, expandCollapsibles: o, onClick: this.props.onPropertyTitleClick, title: c.title }), v.createElement("dd", { key: `${this.props.name}-${l}-value` }, v.createElement("input", { id: `${this.props.name}-${l}-value-input`, type: "text", value: b, readOnly: !0 }))];
            y && g.push(v.createElement(hp, { name: `${this.props.name}-${l}`, key: `${this.props.name}-${l}`, itemDefinitions: d, presentation: this.props.presentation })), a.push(g);
          }
          return v.createElement("dl", { className: "ck-inspector-property-list ck-inspector-code" }, a);
        }
        shouldComponentUpdate(o) {
          return !Qn(this.props, o);
        }
      }, Cm = class extends v.PureComponent {
        constructor(n) {
          super(n), this.state = { isCollapsed: !this.props.expandCollapsibles }, this.handleCollapsedChange = this.handleCollapsedChange.bind(this);
        }
        handleCollapsedChange() {
          this.setState({ isCollapsed: !this.state.isCollapsed });
        }
        render() {
          let n = ["ck-inspector-property-list__title"], o, a;
          return this.props.canCollapse && (n.push("ck-inspector-property-list__title_collapsible"), n.push("ck-inspector-property-list__title_" + (this.state.isCollapsed ? "collapsed" : "expanded")), o = v.createElement("button", { type: "button", onClick: this.handleCollapsedChange }, "Toggle")), this.props.colorBox && (a = v.createElement("span", { className: "ck-inspector-property-list__title__color-box", style: { background: this.props.colorBox } })), this.props.onClick && n.push("ck-inspector-property-list__title_clickable"), v.createElement("dt", { className: n.join(" ").trim() }, o, a, v.createElement("label", { htmlFor: `${this.props.listUid}-${this.props.name}-value-input`, onClick: this.props.onClick ? () => this.props.onClick(this.props.name) : null, title: this.props.title }, this.props.name), ":");
        }
      }, Sn = class extends v.PureComponent {
        render() {
          let n = [];
          for (let o of this.props.lists) Object.keys(o.itemDefinitions).length && n.push(v.createElement("hr", { key: `${o.name}-separator` }), v.createElement("h3", { key: `${o.name}-header` }, v.createElement("a", { href: o.url, target: "_blank", rel: "noopener noreferrer" }, o.name), o.buttons && o.buttons.map((a, l) => v.createElement(ot, { key: "button" + l, ...a }))), v.createElement(_m, { key: `${o.name}-list`, name: o.name, itemDefinitions: o.itemDefinitions, presentation: o.presentation, onPropertyTitleClick: o.onPropertyTitleClick }));
          return v.createElement("div", { className: "ck-inspector__object-inspector" }, v.createElement("h2", { className: "ck-inspector-code" }, this.props.header), n);
        }
      }, Sm = G(((n) => {
        var o = xt(), a = 60103;
        if (n.Fragment = 60107, typeof Symbol == "function" && Symbol.for) {
          var l = Symbol.for;
          a = l("react.element"), n.Fragment = l("react.fragment");
        }
        var c = o.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, d = Object.prototype.hasOwnProperty, u = { key: !0, ref: !0, __self: !0, __source: !0 };
        function y(b, g, E) {
          var _, N = {}, T = null, O = null;
          for (_ in E !== void 0 && (T = "" + E), g.key !== void 0 && (T = "" + g.key), g.ref !== void 0 && (O = g.ref), g) d.call(g, _) && !u.hasOwnProperty(_) && (N[_] = g[_]);
          if (b && b.defaultProps) for (_ in g = b.defaultProps, g) N[_] === void 0 && (N[_] = g[_]);
          return { $$typeof: a, type: b, key: T, ref: O, props: N, _owner: c.current };
        }
        n.jsx = y, n.jsxs = y;
      })), Ve = G(((n, o) => {
        o.exports = Sm();
      }))(), Mt = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "M17 15.75a.75.75 0 0 1 .102 1.493L17 17.25H9a.75.75 0 0 1-.102-1.493L9 15.75h8ZM2.156 2.947l.095.058 7.58 5.401a.75.75 0 0 1 .084 1.152l-.083.069-7.58 5.425a.75.75 0 0 1-.958-1.148l.086-.071 6.724-4.815-6.723-4.792a.75.75 0 0 1-.233-.95l.057-.096a.75.75 0 0 1 .951-.233Z" }) }), Tm = (n) => (0, Ve.jsx)("svg", { fill: "none", xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 19 19", ...n, children: (0, Ve.jsx)("path", { fillRule: "evenodd", clipRule: "evenodd", d: "M6 1a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-2v2h5a1 1 0 0 1 1 1v3h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1v-2.5a.5.5 0 0 0-.5-.5H10v3h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1v-3H4.5a.5.5 0 0 0-.5.5V13h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1v-3a1 1 0 0 1 1-1h5V7H7a1 1 0 0 1-1-1V1Zm1.5 4.5v-4h4v4h-4Zm-5 11v-2h2v2h-2Zm6-2v2h2v-2h-2Zm6 2v-2h2v2h-2Z", fill: "#000" }) }), Om = class extends v.Component {
        constructor(n) {
          super(n), this.handleNodeLogButtonClick = this.handleNodeLogButtonClick.bind(this), this.handleNodeSchemaButtonClick = this.handleNodeSchemaButtonClick.bind(this);
        }
        handleNodeLogButtonClick() {
          Xe.log(this.props.currentNodeDefinition.editorNode);
        }
        handleNodeSchemaButtonClick() {
          let n = this.props.editors.get(this.props.currentEditorName).model.schema.getDefinition(this.props.currentNodeDefinition.editorNode);
          this.props.setActiveTab("Schema"), this.props.setSchemaCurrentDefinitionName(n.name);
        }
        render() {
          let n = this.props.currentNodeDefinition;
          return n ? v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: n.url, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, n.type)), ":", n.type === "Text" ? v.createElement("em", null, n.name) : n.name), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: this.handleNodeLogButtonClick }), v.createElement(ot, { key: "schema", icon: v.createElement(Tm, null), text: "Show in schema", onClick: this.handleNodeSchemaButtonClick })], lists: [{ name: "Attributes", url: n.url, itemDefinitions: n.attributes }, { name: "Properties", url: n.url, itemDefinitions: n.properties }] }) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Select a node in the tree to inspect"));
        }
      }, Nm = qe(({ editors: n, currentEditorName: o, model: { currentNodeDefinition: a } }) => ({ editors: n, currentEditorName: o, currentNodeDefinition: a }), { setActiveTab: pl, setSchemaCurrentDefinitionName: Ui })(Om), fc = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "M9.5 4.5c1.85 0 3.667.561 5.199 1.519C16.363 7.059 17.5 8.4 17.5 9.5s-1.137 2.441-2.801 3.481c-1.532.958-3.35 1.519-5.199 1.519-1.85 0-3.667-.561-5.199-1.519C2.637 11.941 1.5 10.6 1.5 9.5s1.137-2.441 2.801-3.481C5.833 5.06 7.651 4.5 9.5 4.5Zm0 1a4 4 0 1 1-.2.005l.2-.005c-1.655 0-3.29.505-4.669 1.367C3.431 7.742 2.5 8.84 2.5 9.5c0 .66.931 1.758 2.331 2.633C6.21 12.995 7.845 13.5 9.5 13.5c1.655 0 3.29-.505 4.669-1.367 1.4-.875 2.331-1.974 2.331-2.633 0-.66-.931-1.758-2.331-2.633C12.79 6.005 11.155 5.5 9.5 5.5ZM8 6.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" }) }), Gn = "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_selection-Selection.html", Pm = (Gi = class extends v.Component {
        constructor(n) {
          super(n), this.handleSelectionLogButtonClick = this.handleSelectionLogButtonClick.bind(this), this.handleScrollToSelectionButtonClick = this.handleScrollToSelectionButtonClick.bind(this);
        }
        handleSelectionLogButtonClick() {
          let n = this.props.editor;
          Xe.log(n.model.document.selection);
        }
        handleScrollToSelectionButtonClick() {
          let n = this.context.document.querySelector(".ck-inspector-tree__position.ck-inspector-tree__position_selection");
          n && n.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        render() {
          let n = this.props.editor, o = this.props.info;
          return v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: Gn, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, "Selection"))), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: this.handleSelectionLogButtonClick }), v.createElement(ot, { key: "scroll", icon: v.createElement(fc, null), text: "Scroll to selection", onClick: this.handleScrollToSelectionButtonClick })], lists: [{ name: "Attributes", url: `${Gn}#function-getAttributes`, itemDefinitions: o.attributes }, { name: "Properties", url: `${Gn}`, itemDefinitions: o.properties }, { name: "Anchor", url: `${Gn}#member-anchor`, buttons: [{ icon: v.createElement(Mt, null), text: "Log in console", onClick: () => Xe.log(n.model.document.selection.anchor) }], itemDefinitions: o.anchor }, { name: "Focus", url: `${Gn}#member-focus`, buttons: [{ icon: v.createElement(Mt, null), text: "Log in console", onClick: () => Xe.log(n.model.document.selection.focus) }], itemDefinitions: o.focus }, { name: "Ranges", url: `${Gn}#function-getRanges`, buttons: [{ icon: v.createElement(Mt, null), text: "Log in console", onClick: () => Xe.log(...n.model.document.selection.getRanges()) }], itemDefinitions: o.ranges, presentation: { expandCollapsibles: !0 } }] });
        }
      }, kn(Gi, "contextType", en), Gi), Dm = qe(({ editors: n, currentEditorName: o, model: { ranges: a } }) => {
        let l = n.get(o);
        return { editor: l, currentEditorName: o, info: Im(l, a) };
      }, {})(Pm);
      function ko({ path: n, stickiness: o, index: a, isAtEnd: l, isAtStart: c, offset: d, textNode: u }) {
        return { path: { value: n }, stickiness: { value: o }, index: { value: a }, isAtEnd: { value: l }, isAtStart: { value: c }, offset: { value: d }, textNode: { value: u } };
      }
      function Im(n, o) {
        let a = n.model.document.selection, l = a.anchor, c = a.focus, d = { properties: { isCollapsed: { value: a.isCollapsed }, isBackward: { value: a.isBackward }, isGravityOverridden: { value: a.isGravityOverridden }, rangeCount: { value: a.rangeCount } }, attributes: {}, anchor: ko(qn(l)), focus: ko(qn(c)), ranges: {} };
        for (let [u, y] of a.getAttributes()) d.attributes[u] = { value: y };
        o.forEach((u, y) => {
          d.ranges[y] = { value: "", subProperties: { start: { value: "", subProperties: Ze(ko(u.start)) }, end: { value: "", subProperties: Ze(ko(u.end)) } } };
        });
        for (let u in d) u !== "ranges" && (d[u] = Ze(d[u]));
        return d;
      }
      var Rm = "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_model_markercollection-Marker.html", Mm = class extends v.Component {
        render() {
          let n = zm(this.props.markers), o = hc(n), a = this.props.editors.get(this.props.currentEditorName);
          return Object.keys(n).length ? v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: Rm, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, "Markers"))), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: () => Xe.log([...a.model.markers]) })], lists: [{ name: "Markers tree", itemDefinitions: o, presentation: { expandCollapsibles: !0 } }] }) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "No markers in the document."));
        }
      }, Am = qe(({ editors: n, currentEditorName: o, model: { markers: a } }) => ({ editors: n, currentEditorName: o, markers: a }), {})(Mm);
      function zm(n) {
        let o = {};
        for (let a of n) {
          let l = a.name.split(":"), c = o;
          for (let d of l) {
            let u = d === l[l.length - 1];
            c = c[d] ? c[d] : c[d] = u ? a : {};
          }
        }
        return o;
      }
      function hc(n) {
        let o = {};
        for (let a in n) {
          let l = n[a];
          if (l.name) {
            let c = Ze(Lm(l));
            o[a] = { value: "", presentation: { colorBox: l.presentation.color }, subProperties: c };
          } else {
            let c = Object.keys(l).length;
            o[a] = { value: c + " marker" + (c > 1 ? "s" : ""), subProperties: hc(l) };
          }
        }
        return o;
      }
      function Lm({ name: n, start: o, end: a, affectsData: l, managedUsingOperations: c }) {
        return { name: { value: n }, start: { value: o.path }, end: { value: a.path }, affectsData: { value: l }, managedUsingOperations: { value: c } };
      }
      var jm = class extends v.Component {
        render() {
          return this.props.currentEditorName ? v.createElement(yt, { splitVertically: "true" }, v.createElement(Em, null), v.createElement(bo, null, v.createElement(vr, { onTabChange: this.props.setModelActiveTab, activeTab: this.props.activeTab }, v.createElement(Nm, { label: "Inspect" }), v.createElement(Dm, { label: "Selection" }), v.createElement(Am, { label: "Markers" })))) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Nothing to show. Attach another editor instance to start inspecting."));
        }
      }, Vm = qe(({ currentEditorName: n, model: { ui: { activeTab: o } } }) => ({ currentEditorName: n, activeTab: o }), { setModelActiveTab: rl })(jm), Um = class extends v.Component {
        constructor(n) {
          super(n), this.handleTreeClick = this.handleTreeClick.bind(this), this.handleRootChange = this.handleRootChange.bind(this);
        }
        handleTreeClick(n, o) {
          n.persist(), n.stopPropagation(), this.props.setViewCurrentNode(o), n.detail === 2 && this.props.setViewActiveTab("Inspect");
        }
        handleRootChange(n) {
          this.props.setViewCurrentRootName(n.target.value);
        }
        render() {
          let n = this.props.editors.get(this.props.currentEditorName);
          return v.createElement(br, null, [v.createElement("div", { className: "ck-inspector-tree__config", key: "root-cfg" }, v.createElement(Wi, { id: "view-root-select", label: "Root", value: this.props.currentRootName, options: zl(n).map((o) => o.rootName), onChange: this.handleRootChange })), v.createElement("span", { className: "ck-inspector-separator", key: "separator" }), v.createElement("div", { className: "ck-inspector-tree__config", key: "types-cfg" }, v.createElement(qi, { label: "Show element types", id: "view-show-types", isChecked: this.props.showElementTypes, onChange: this.props.toggleViewShowElementTypes }))], v.createElement(vo, { definition: this.props.treeDefinition, textDirection: n.locale.contentLanguageDirection, onClick: this.handleTreeClick, showCompactText: "true", showElementTypes: this.props.showElementTypes, activeNode: this.props.currentNode }));
        }
      }, Fm = qe(({ editors: n, currentEditorName: o, view: { treeDefinition: a, currentRootName: l, currentNode: c, ui: { showElementTypes: d } } }) => ({ treeDefinition: a, editors: n, currentEditorName: o, currentRootName: l, currentNode: c, showElementTypes: d }), { setViewCurrentRootName: zf, toggleViewShowElementTypes: jf, setViewCurrentNode: Lf, setViewActiveTab: Al })(Um), $m = class extends v.Component {
        constructor(n) {
          super(n), this.handleNodeLogButtonClick = this.handleNodeLogButtonClick.bind(this);
        }
        handleNodeLogButtonClick() {
          Xe.log(this.props.currentNodeDefinition.editorNode);
        }
        render() {
          let n = this.props.currentNodeDefinition;
          return n ? v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: n.url, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, n.type), ":"), n.type === "Text" ? v.createElement("em", null, n.name) : n.name), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: this.handleNodeLogButtonClick })], lists: [{ name: "Attributes", url: n.url, itemDefinitions: n.attributes }, { name: "Properties", url: n.url, itemDefinitions: n.properties }, { name: "Custom Properties", url: `${Nt}_element-Element.html#function-getCustomProperty`, itemDefinitions: n.customProperties }] }) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Select a node in the tree to inspect"));
        }
      }, Hm = qe(({ view: { currentNodeDefinition: n } }) => ({ currentNodeDefinition: n }), {})($m), Er = "https://ckeditor.com/docs/ckeditor5/latest/api/module_engine_view_selection-Selection.html", Bm = (Xi = class extends v.Component {
        constructor(n) {
          super(n), this.handleSelectionLogButtonClick = this.handleSelectionLogButtonClick.bind(this), this.handleScrollToSelectionButtonClick = this.handleScrollToSelectionButtonClick.bind(this);
        }
        handleSelectionLogButtonClick() {
          let n = this.props.editor;
          Xe.log(n.editing.view.document.selection);
        }
        handleScrollToSelectionButtonClick() {
          let n = this.context.document.querySelector(".ck-inspector-tree__position.ck-inspector-tree__position_selection");
          n && n.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        render() {
          let n = this.props.editor, o = this.props.info;
          return v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: Er, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, "Selection"))), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: this.handleSelectionLogButtonClick }), v.createElement(ot, { key: "scroll", icon: v.createElement(fc, null), text: "Scroll to selection", onClick: this.handleScrollToSelectionButtonClick })], lists: [{ name: "Properties", url: `${Er}`, itemDefinitions: o.properties }, { name: "Anchor", url: `${Er}#member-anchor`, buttons: [{ type: "log", text: "Log in console", onClick: () => Xe.log(n.editing.view.document.selection.anchor) }], itemDefinitions: o.anchor }, { name: "Focus", url: `${Er}#member-focus`, buttons: [{ type: "log", text: "Log in console", onClick: () => Xe.log(n.editing.view.document.selection.focus) }], itemDefinitions: o.focus }, { name: "Ranges", url: `${Er}#function-getRanges`, buttons: [{ type: "log", text: "Log in console", onClick: () => Xe.log(...n.editing.view.document.selection.getRanges()) }], itemDefinitions: o.ranges, presentation: { expandCollapsibles: !0 } }] });
        }
      }, kn(Xi, "contextType", en), Xi), Wm = qe(({ editors: n, currentEditorName: o, view: { ranges: a } }) => {
        let l = n.get(o);
        return { editor: l, currentEditorName: o, info: qm(l, a) };
      }, {})(Bm);
      function wo({ offset: n, isAtEnd: o, isAtStart: a, parent: l }) {
        return { offset: { value: n }, isAtEnd: { value: o }, isAtStart: { value: a }, parent: { value: l } };
      }
      function qm(n, o) {
        let a = n.editing.view.document.selection, l = { properties: { isCollapsed: { value: a.isCollapsed }, isBackward: { value: a.isBackward }, isFake: { value: a.isFake }, rangeCount: { value: a.rangeCount } }, anchor: wo(po(a.anchor)), focus: wo(po(a.focus)), ranges: {} };
        o.forEach((c, d) => {
          l.ranges[d] = { value: "", subProperties: { start: { value: "", subProperties: Ze(wo(c.start)) }, end: { value: "", subProperties: Ze(wo(c.end)) } } };
        });
        for (let c in l) c !== "ranges" && (l[c] = Ze(l[c]));
        return l;
      }
      var Km = class extends v.Component {
        render() {
          return this.props.currentEditorName ? v.createElement(yt, { splitVertically: "true" }, v.createElement(Fm, null), v.createElement(bo, null, v.createElement(vr, { onTabChange: this.props.setViewActiveTab, activeTab: this.props.activeTab }, v.createElement(Hm, { label: "Inspect" }), v.createElement(Wm, { label: "Selection" })))) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Nothing to show. Attach another editor instance to start inspecting."));
        }
      }, Qm = qe(({ currentEditorName: n, view: { ui: { activeTab: o } } }) => ({ currentEditorName: n, activeTab: o }), { setViewActiveTab: Al, updateViewState: Ri })(Km), Ym = class extends v.Component {
        constructor(n) {
          super(n), this.handleTreeClick = this.handleTreeClick.bind(this);
        }
        handleTreeClick(n, o) {
          n.persist(), n.stopPropagation(), this.props.setCommandsCurrentCommandName(o);
        }
        render() {
          return v.createElement(br, null, v.createElement(vo, { definition: this.props.treeDefinition, onClick: this.handleTreeClick, activeNode: this.props.currentCommandName }));
        }
      }, Gm = qe(({ commands: { treeDefinition: n, currentCommandName: o } }) => ({ treeDefinition: n, currentCommandName: o }), { setCommandsCurrentCommandName: nh })(Ym), Xm = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "M9.25 1.25a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM7.344 6.485l4.98 2.765-4.98 3.018V6.485Z" }) }), Zm = class extends v.Component {
        constructor(n) {
          super(n), this.handleCommandLogButtonClick = this.handleCommandLogButtonClick.bind(this), this.handleCommandExecuteButtonClick = this.handleCommandExecuteButtonClick.bind(this);
        }
        handleCommandLogButtonClick() {
          Xe.log(this.props.currentCommandDefinition.command);
        }
        handleCommandExecuteButtonClick() {
          this.props.editors.get(this.props.currentEditorName).execute(this.props.currentCommandName);
        }
        render() {
          let n = this.props.currentCommandDefinition;
          return n ? v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: n.url, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, n.type)), ":", this.props.currentCommandName), v.createElement(ot, { key: "exec", icon: v.createElement(Xm, null), text: "Execute command", onClick: this.handleCommandExecuteButtonClick }), v.createElement(ot, { key: "log", icon: v.createElement(Mt, null), text: "Log in console", onClick: this.handleCommandLogButtonClick })], lists: [{ name: "Properties", url: n.url, itemDefinitions: n.properties }] }) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Select a command to inspect"));
        }
      }, Jm = qe(({ editors: n, currentEditorName: o, commands: { currentCommandName: a, currentCommandDefinition: l } }) => ({ editors: n, currentEditorName: o, currentCommandName: a, currentCommandDefinition: l }), {})(Zm), eg = class extends v.Component {
        render() {
          return this.props.currentEditorName ? v.createElement(yt, { splitVertically: "true" }, v.createElement(Gm, null), v.createElement(bo, null, v.createElement(vr, { activeTab: "Inspect" }, v.createElement(Jm, { label: "Inspect" })))) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Nothing to show. Attach another editor instance to start inspecting."));
        }
      }, tg = qe(({ currentEditorName: n }) => ({ currentEditorName: n }), { updateCommandsState: Vi })(eg), ng = class extends v.Component {
        constructor(n) {
          super(n), this.handleTreeClick = this.handleTreeClick.bind(this);
        }
        handleTreeClick(n, o) {
          n.persist(), n.stopPropagation(), this.props.setSchemaCurrentDefinitionName(o);
        }
        render() {
          return v.createElement(br, null, v.createElement(vo, { definition: this.props.treeDefinition, onClick: this.handleTreeClick, activeNode: this.props.currentSchemaDefinitionName }));
        }
      }, rg = qe(({ schema: { treeDefinition: n, currentSchemaDefinitionName: o } }) => ({ treeDefinition: n, currentSchemaDefinitionName: o }), { setSchemaCurrentDefinitionName: Ui })(ng), og = class extends v.Component {
        render() {
          let n = this.props.currentSchemaDefinition;
          return n ? v.createElement(Sn, { header: [v.createElement("span", { key: "link" }, v.createElement("a", { href: n.urls.general, target: "_blank", rel: "noopener noreferrer" }, v.createElement("b", null, n.type)), ":", this.props.currentSchemaDefinitionName)], lists: [{ name: "Properties", url: n.urls.general, itemDefinitions: n.properties }, { name: "Allowed attributes", url: n.urls.allowAttributes, itemDefinitions: n.allowAttributes }, { name: "Allowed children", url: n.urls.allowChildren, itemDefinitions: n.allowChildren, onPropertyTitleClick: (o) => {
            this.props.setSchemaCurrentDefinitionName(o);
          } }, { name: "Allowed in", url: n.urls.allowIn, itemDefinitions: n.allowIn, onPropertyTitleClick: (o) => {
            this.props.setSchemaCurrentDefinitionName(o);
          } }] }) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Select a schema definition to inspect"));
        }
      }, ig = qe(({ editors: n, currentEditorName: o, schema: { currentSchemaDefinitionName: a, currentSchemaDefinition: l } }) => ({ editors: n, currentEditorName: o, currentSchemaDefinitionName: a, currentSchemaDefinition: l }), { setSchemaCurrentDefinitionName: Ui })(og), ag = class extends v.Component {
        render() {
          return this.props.currentEditorName ? v.createElement(yt, { splitVertically: "true" }, v.createElement(rg, null), v.createElement(bo, null, v.createElement(vr, { activeTab: "Inspect" }, v.createElement(ig, { label: "Inspect" })))) : v.createElement(yt, { isEmpty: "true" }, v.createElement("p", null, "Nothing to show. Attach another editor instance to start inspecting."));
        }
      }, sg = qe(({ currentEditorName: n }) => ({ currentEditorName: n }))(ag), lg = G(((n, o) => {
        o.exports = function() {
          var a = document.getSelection();
          if (!a.rangeCount) return function() {
          };
          for (var l = document.activeElement, c = [], d = 0; d < a.rangeCount; d++) c.push(a.getRangeAt(d));
          switch (l.tagName.toUpperCase()) {
            case "INPUT":
            case "TEXTAREA":
              l.blur();
              break;
            default:
              l = null;
              break;
          }
          return a.removeAllRanges(), function() {
            a.type === "Caret" && a.removeAllRanges(), a.rangeCount || c.forEach(function(u) {
              a.addRange(u);
            }), l && l.focus();
          };
        };
      })), cg = G(((n, o) => {
        var a = lg(), l = { "text/plain": "Text", "text/html": "Url", default: "Text" }, c = "Copy to clipboard: #{key}, Enter";
        function d(y) {
          var b = (/mac os x/i.test(navigator.userAgent) ? "⌘" : "Ctrl") + "+C";
          return y.replace(/#{\s*key\s*}/g, b);
        }
        function u(y, b) {
          var g, E, _, N, T, O, M = !1;
          b || (b = {}), g = b.debug || !1;
          try {
            if (_ = a(), N = document.createRange(), T = document.getSelection(), O = document.createElement("span"), O.textContent = y, O.ariaHidden = "true", O.style.all = "unset", O.style.position = "fixed", O.style.top = 0, O.style.clip = "rect(0, 0, 0, 0)", O.style.whiteSpace = "pre", O.style.webkitUserSelect = "text", O.style.MozUserSelect = "text", O.style.msUserSelect = "text", O.style.userSelect = "text", O.addEventListener("copy", function(Y) {
              if (Y.stopPropagation(), b.format) if (Y.preventDefault(), Y.clipboardData === void 0) {
                g && console.warn("unable to use e.clipboardData"), g && console.warn("trying IE specific stuff"), window.clipboardData.clearData();
                var le = l[b.format] || l.default;
                window.clipboardData.setData(le, y);
              } else Y.clipboardData.clearData(), Y.clipboardData.setData(b.format, y);
              b.onCopy && (Y.preventDefault(), b.onCopy(Y.clipboardData));
            }), document.body.appendChild(O), N.selectNodeContents(O), T.addRange(N), !document.execCommand("copy")) throw Error("copy command was unsuccessful");
            M = !0;
          } catch (Y) {
            g && console.error("unable to copy using execCommand: ", Y), g && console.warn("trying IE specific stuff");
            try {
              window.clipboardData.setData(b.format || "text", y), b.onCopy && b.onCopy(window.clipboardData), M = !0;
            } catch (le) {
              g && console.error("unable to copy using clipboardData: ", le), g && console.error("falling back to prompt"), E = d("message" in b ? b.message : c), window.prompt(E, y);
            }
          } finally {
            T && (typeof T.removeRange == "function" ? T.removeRange(N) : T.removeAllRanges()), O && document.body.removeChild(O), _();
          }
          return M;
        }
        o.exports = u;
      })), mc = G(((n, o) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.default = E;
        var a = "none", l = "contents", c = /^(input|select|textarea|button|object|iframe)$/;
        function d(_, N) {
          return N.getPropertyValue("overflow") !== "visible" || _.scrollWidth <= 0 && _.scrollHeight <= 0;
        }
        function u(_) {
          var N = _.offsetWidth <= 0 && _.offsetHeight <= 0;
          if (N && !_.innerHTML) return !0;
          try {
            var T = window.getComputedStyle(_), O = T.getPropertyValue("display");
            return N ? O !== l && d(_, T) : O === a;
          } catch {
            return console.warn("Failed to inspect element style"), !1;
          }
        }
        function y(_) {
          for (var N = _, T = _.getRootNode && _.getRootNode(); N && N !== document.body; ) {
            if (T && N === T && (N = T.host.parentNode), u(N)) return !1;
            N = N.parentNode;
          }
          return !0;
        }
        function b(_, N) {
          var T = _.nodeName.toLowerCase();
          return (c.test(T) && !_.disabled || T === "a" && _.href || N) && y(_);
        }
        function g(_) {
          var N = _.getAttribute("tabindex");
          N === null && (N = void 0);
          var T = isNaN(N);
          return (T || N >= 0) && b(_, !T);
        }
        function E(_) {
          return [].slice.call(_.querySelectorAll("*"), 0).reduce(function(N, T) {
            return N.concat(T.shadowRoot ? E(T.shadowRoot) : [T]);
          }, []).filter(g);
        }
        o.exports = n.default;
      })), ug = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.resetState = u, n.log = y, n.handleBlur = b, n.handleFocus = g, n.markForFocusLater = E, n.returnFocus = _, n.popWithoutFocus = N, n.setupScopedFocus = T, n.teardownScopedFocus = O;
        var o = a(mc());
        function a(M) {
          return M && M.__esModule ? M : { default: M };
        }
        var l = [], c = null, d = !1;
        function u() {
          l = [];
        }
        function y() {
        }
        function b() {
          d = !0;
        }
        function g() {
          if (d) {
            if (d = !1, !c) return;
            setTimeout(function() {
              c.contains(document.activeElement) || ((0, o.default)(c)[0] || c).focus();
            }, 0);
          }
        }
        function E() {
          l.push(document.activeElement);
        }
        function _() {
          var M = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : !1, Y = null;
          try {
            l.length !== 0 && (Y = l.pop(), Y.focus({ preventScroll: M }));
            return;
          } catch {
            console.warn(["You tried to return focus to", Y, "but it is not in the DOM anymore"].join(" "));
          }
        }
        function N() {
          l.length > 0 && l.pop();
        }
        function T(M) {
          c = M, window.addEventListener ? (window.addEventListener("blur", b, !1), document.addEventListener("focus", g, !0)) : (window.attachEvent("onBlur", b), document.attachEvent("onFocus", g));
        }
        function O() {
          c = null, window.addEventListener ? (window.removeEventListener("blur", b), document.removeEventListener("focus", g)) : (window.detachEvent("onBlur", b), document.detachEvent("onFocus", g));
        }
      })), dg = G(((n, o) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.default = d;
        var a = l(mc());
        function l(u) {
          return u && u.__esModule ? u : { default: u };
        }
        function c() {
          var u = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : document;
          return u.activeElement.shadowRoot ? c(u.activeElement.shadowRoot) : u.activeElement;
        }
        function d(u, y) {
          var b = (0, a.default)(u);
          if (!b.length) {
            y.preventDefault();
            return;
          }
          var g = void 0, E = y.shiftKey, _ = b[0], N = b[b.length - 1], T = c();
          if (u === T) {
            if (!E) return;
            g = N;
          }
          if (N === T && !E && (g = _), _ === T && E && (g = N), g) {
            y.preventDefault(), g.focus();
            return;
          }
          var O = /(\bChrome\b|\bSafari\b)\//.exec(navigator.userAgent);
          if (O != null && O[1] != "Chrome" && /\biPod\b|\biPad\b/g.exec(navigator.userAgent) == null) {
            var M = b.indexOf(T);
            if (M > -1 && (M += E ? -1 : 1), g = b[M], g === void 0) {
              y.preventDefault(), g = E ? N : _, g.focus();
              return;
            }
            y.preventDefault(), g.focus();
          }
        }
        o.exports = n.default;
      })), pg = G(((n, o) => {
        var a = function() {
        };
        o.exports = a;
      })), fg = G(((n, o) => {
        (function() {
          var a = !!(typeof window < "u" && window.document && window.document.createElement), l = { canUseDOM: a, canUseWorkers: typeof Worker < "u", canUseEventListeners: a && !!(window.addEventListener || window.attachEvent), canUseViewport: a && !!window.screen };
          o !== void 0 && o.exports ? o.exports = l : window.ExecutionEnvironment = l;
        })();
      })), Ki = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.canUseDOM = n.SafeNodeList = n.SafeHTMLCollection = void 0;
        var o = a(fg());
        function a(d) {
          return d && d.__esModule ? d : { default: d };
        }
        var l = o.default, c = l.canUseDOM ? window.HTMLElement : {};
        n.SafeHTMLCollection = l.canUseDOM ? window.HTMLCollection : {}, n.SafeNodeList = l.canUseDOM ? window.NodeList : {}, n.canUseDOM = l.canUseDOM, n.default = c;
      })), gc = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.resetState = d, n.log = u, n.assertNodeList = y, n.setElement = b, n.validateElement = g, n.hide = E, n.show = _, n.documentNotReadyOrSSRTesting = N;
        var o = l(pg()), a = Ki();
        function l(T) {
          return T && T.__esModule ? T : { default: T };
        }
        var c = null;
        function d() {
          c && (c.removeAttribute ? c.removeAttribute("aria-hidden") : c.length == null ? document.querySelectorAll(c).forEach(function(T) {
            return T.removeAttribute("aria-hidden");
          }) : c.forEach(function(T) {
            return T.removeAttribute("aria-hidden");
          })), c = null;
        }
        function u() {
        }
        function y(T, O) {
          if (!T || !T.length) throw Error("react-modal: No elements were found for selector " + O + ".");
        }
        function b(T) {
          var O = T;
          if (typeof O == "string" && a.canUseDOM) {
            var M = document.querySelectorAll(O);
            y(M, O), O = M;
          }
          return c = O || c, c;
        }
        function g(T) {
          var O = T || c;
          return O ? Array.isArray(O) || O instanceof HTMLCollection || O instanceof NodeList ? O : [O] : ((0, o.default)(!1, ["react-modal: App element is not defined.", "Please use `Modal.setAppElement(el)` or set `appElement={el}`.", "This is needed so screen readers don't see main content", "when modal is opened. It is not recommended, but you can opt-out", "by setting `ariaHideApp={false}`."].join(" ")), []);
        }
        function E(T) {
          var O = !0, M = !1, Y = void 0;
          try {
            for (var le = g(T)[Symbol.iterator](), ae; !(O = (ae = le.next()).done); O = !0) ae.value.setAttribute("aria-hidden", "true");
          } catch (se) {
            M = !0, Y = se;
          } finally {
            try {
              !O && le.return && le.return();
            } finally {
              if (M) throw Y;
            }
          }
        }
        function _(T) {
          var O = !0, M = !1, Y = void 0;
          try {
            for (var le = g(T)[Symbol.iterator](), ae; !(O = (ae = le.next()).done); O = !0) ae.value.removeAttribute("aria-hidden");
          } catch (se) {
            M = !0, Y = se;
          } finally {
            try {
              !O && le.return && le.return();
            } finally {
              if (M) throw Y;
            }
          }
        }
        function N() {
          c = null;
        }
      })), hg = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.resetState = c, n.log = d;
        var o = {}, a = {};
        function l(E, _) {
          E.classList.remove(_);
        }
        function c() {
          var E = document.getElementsByTagName("html")[0];
          for (var _ in o) l(E, o[_]);
          var N = document.body;
          for (var T in a) l(N, a[T]);
          o = {}, a = {};
        }
        function d() {
        }
        var u = function(E, _) {
          return E[_] || (E[_] = 0), E[_] += 1, _;
        }, y = function(E, _) {
          return E[_] && --E[_], _;
        }, b = function(E, _, N) {
          N.forEach(function(T) {
            u(_, T), E.add(T);
          });
        }, g = function(E, _, N) {
          N.forEach(function(T) {
            y(_, T), _[T] === 0 && E.remove(T);
          });
        };
        n.add = function(E, _) {
          return b(E.classList, E.nodeName.toLowerCase() == "html" ? o : a, _.split(" "));
        }, n.remove = function(E, _) {
          return g(E.classList, E.nodeName.toLowerCase() == "html" ? o : a, _.split(" "));
        };
      })), yc = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.log = c, n.resetState = d;
        function o(u, y) {
          if (!(u instanceof y)) throw TypeError("Cannot call a class as a function");
        }
        var a = function u() {
          var y = this;
          o(this, u), this.register = function(b) {
            y.openInstances.indexOf(b) === -1 && (y.openInstances.push(b), y.emit("register"));
          }, this.deregister = function(b) {
            var g = y.openInstances.indexOf(b);
            g !== -1 && (y.openInstances.splice(g, 1), y.emit("deregister"));
          }, this.subscribe = function(b) {
            y.subscribers.push(b);
          }, this.emit = function(b) {
            y.subscribers.forEach(function(g) {
              return g(b, y.openInstances.slice());
            });
          }, this.openInstances = [], this.subscribers = [];
        }, l = new a();
        function c() {
          console.log("portalOpenInstances ----------"), console.log(l.openInstances.length), l.openInstances.forEach(function(u) {
            return console.log(u);
          }), console.log("end portalOpenInstances ----------");
        }
        function d() {
          l = new a();
        }
        n.default = l;
      })), mg = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.resetState = u, n.log = y;
        var o = a(yc());
        function a(E) {
          return E && E.__esModule ? E : { default: E };
        }
        var l = void 0, c = void 0, d = [];
        function u() {
          for (var E = [l, c], _ = 0; _ < E.length; _++) {
            var N = E[_];
            N && N.parentNode && N.parentNode.removeChild(N);
          }
          l = c = null, d = [];
        }
        function y() {
          console.log("bodyTrap ----------"), console.log(d.length);
          for (var E = [l, c], _ = 0; _ < E.length; _++) {
            var N = E[_] || {};
            console.log(N.nodeName, N.className, N.id);
          }
          console.log("edn bodyTrap ----------");
        }
        function b() {
          d.length !== 0 && d[d.length - 1].focusContent();
        }
        function g(E, _) {
          !l && !c && (l = document.createElement("div"), l.setAttribute("data-react-modal-body-trap", ""), l.style.position = "absolute", l.style.opacity = "0", l.setAttribute("tabindex", "0"), l.addEventListener("focus", b), c = l.cloneNode(), c.addEventListener("focus", b)), d = _, d.length > 0 ? (document.body.firstChild !== l && document.body.insertBefore(l, document.body.firstChild), document.body.lastChild !== c && document.body.appendChild(c)) : (l.parentElement && l.parentElement.removeChild(l), c.parentElement && c.parentElement.removeChild(c));
        }
        o.default.subscribe(g);
      })), gg = G(((n, o) => {
        Object.defineProperty(n, "__esModule", { value: !0 });
        var a = Object.assign || function(L) {
          for (var U = 1; U < arguments.length; U++) {
            var te = arguments[U];
            for (var D in te) Object.prototype.hasOwnProperty.call(te, D) && (L[D] = te[D]);
          }
          return L;
        }, l = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(L) {
          return typeof L;
        } : function(L) {
          return L && typeof Symbol == "function" && L.constructor === Symbol && L !== Symbol.prototype ? "symbol" : typeof L;
        }, c = /* @__PURE__ */ (function() {
          function L(U, te) {
            for (var D = 0; D < te.length; D++) {
              var w = te[D];
              w.enumerable = w.enumerable || !1, w.configurable = !0, "value" in w && (w.writable = !0), Object.defineProperty(U, w.key, w);
            }
          }
          return function(U, te, D) {
            return te && L(U.prototype, te), D && L(U, D), U;
          };
        })(), d = xt(), u = M(ao()), y = O(ug()), b = M(dg()), g = O(gc()), E = O(hg()), _ = Ki(), N = M(_), T = M(yc());
        mg();
        function O(L) {
          if (L && L.__esModule) return L;
          var U = {};
          if (L != null) for (var te in L) Object.prototype.hasOwnProperty.call(L, te) && (U[te] = L[te]);
          return U.default = L, U;
        }
        function M(L) {
          return L && L.__esModule ? L : { default: L };
        }
        function Y(L, U) {
          if (!(L instanceof U)) throw TypeError("Cannot call a class as a function");
        }
        function le(L, U) {
          if (!L) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
          return U && (typeof U == "object" || typeof U == "function") ? U : L;
        }
        function ae(L, U) {
          if (typeof U != "function" && U !== null) throw TypeError("Super expression must either be null or a function, not " + typeof U);
          L.prototype = Object.create(U && U.prototype, { constructor: { value: L, enumerable: !1, writable: !0, configurable: !0 } }), U && (Object.setPrototypeOf ? Object.setPrototypeOf(L, U) : L.__proto__ = U);
        }
        var se = { overlay: "ReactModal__Overlay", content: "ReactModal__Content" }, pe = function(L) {
          return L.code === "Tab" || L.keyCode === 9;
        }, be = function(L) {
          return L.code === "Escape" || L.keyCode === 27;
        }, J = 0, Ee = (function(L) {
          ae(U, L);
          function U(te) {
            Y(this, U);
            var D = le(this, (U.__proto__ || Object.getPrototypeOf(U)).call(this, te));
            return D.setOverlayRef = function(w) {
              D.overlay = w, D.props.overlayRef && D.props.overlayRef(w);
            }, D.setContentRef = function(w) {
              D.content = w, D.props.contentRef && D.props.contentRef(w);
            }, D.afterClose = function() {
              var w = D.props, A = w.appElement, X = w.ariaHideApp, ce = w.htmlOpenClassName, K = w.bodyOpenClassName, ee = w.parentSelector, ye = ee && ee().ownerDocument || document;
              K && E.remove(ye.body, K), ce && E.remove(ye.getElementsByTagName("html")[0], ce), X && J > 0 && (--J, J === 0 && g.show(A)), D.props.shouldFocusAfterRender && (D.props.shouldReturnFocusAfterClose ? (y.returnFocus(D.props.preventScroll), y.teardownScopedFocus()) : y.popWithoutFocus()), D.props.onAfterClose && D.props.onAfterClose(), T.default.deregister(D);
            }, D.open = function() {
              D.beforeOpen(), D.state.afterOpen && D.state.beforeClose ? (clearTimeout(D.closeTimer), D.setState({ beforeClose: !1 })) : (D.props.shouldFocusAfterRender && (y.setupScopedFocus(D.node), y.markForFocusLater()), D.setState({ isOpen: !0 }, function() {
                D.openAnimationFrame = requestAnimationFrame(function() {
                  D.setState({ afterOpen: !0 }), D.props.isOpen && D.props.onAfterOpen && D.props.onAfterOpen({ overlayEl: D.overlay, contentEl: D.content });
                });
              }));
            }, D.close = function() {
              D.props.closeTimeoutMS > 0 ? D.closeWithTimeout() : D.closeWithoutTimeout();
            }, D.focusContent = function() {
              return D.content && !D.contentHasFocus() && D.content.focus({ preventScroll: !0 });
            }, D.closeWithTimeout = function() {
              var w = Date.now() + D.props.closeTimeoutMS;
              D.setState({ beforeClose: !0, closesAt: w }, function() {
                D.closeTimer = setTimeout(D.closeWithoutTimeout, D.state.closesAt - Date.now());
              });
            }, D.closeWithoutTimeout = function() {
              D.setState({ beforeClose: !1, isOpen: !1, afterOpen: !1, closesAt: null }, D.afterClose);
            }, D.handleKeyDown = function(w) {
              pe(w) && (0, b.default)(D.content, w), D.props.shouldCloseOnEsc && be(w) && (w.stopPropagation(), D.requestClose(w));
            }, D.handleOverlayOnClick = function(w) {
              D.shouldClose === null && (D.shouldClose = !0), D.shouldClose && D.props.shouldCloseOnOverlayClick && (D.ownerHandlesClose() ? D.requestClose(w) : D.focusContent()), D.shouldClose = null;
            }, D.handleContentOnMouseUp = function() {
              D.shouldClose = !1;
            }, D.handleOverlayOnMouseDown = function(w) {
              !D.props.shouldCloseOnOverlayClick && w.target == D.overlay && w.preventDefault();
            }, D.handleContentOnClick = function() {
              D.shouldClose = !1;
            }, D.handleContentOnMouseDown = function() {
              D.shouldClose = !1;
            }, D.requestClose = function(w) {
              return D.ownerHandlesClose() && D.props.onRequestClose(w);
            }, D.ownerHandlesClose = function() {
              return D.props.onRequestClose;
            }, D.shouldBeClosed = function() {
              return !D.state.isOpen && !D.state.beforeClose;
            }, D.contentHasFocus = function() {
              return document.activeElement === D.content || D.content.contains(document.activeElement);
            }, D.buildClassName = function(w, A) {
              var X = (A === void 0 ? "undefined" : l(A)) === "object" ? A : { base: se[w], afterOpen: se[w] + "--after-open", beforeClose: se[w] + "--before-close" }, ce = X.base;
              return D.state.afterOpen && (ce = ce + " " + X.afterOpen), D.state.beforeClose && (ce = ce + " " + X.beforeClose), typeof A == "string" && A ? ce + " " + A : ce;
            }, D.attributesFromObject = function(w, A) {
              return Object.keys(A).reduce(function(X, ce) {
                return X[w + "-" + ce] = A[ce], X;
              }, {});
            }, D.state = { afterOpen: !1, beforeClose: !1 }, D.shouldClose = null, D.moveFromContentToOverlay = null, D;
          }
          return c(U, [{ key: "componentDidMount", value: function() {
            this.props.isOpen && this.open();
          } }, { key: "componentDidUpdate", value: function(te, D) {
            this.props.isOpen && !te.isOpen ? this.open() : !this.props.isOpen && te.isOpen && this.close(), this.props.shouldFocusAfterRender && this.state.isOpen && !D.isOpen && this.focusContent();
          } }, { key: "componentWillUnmount", value: function() {
            this.state.isOpen && this.afterClose(), clearTimeout(this.closeTimer), cancelAnimationFrame(this.openAnimationFrame);
          } }, { key: "beforeOpen", value: function() {
            var te = this.props, D = te.appElement, w = te.ariaHideApp, A = te.htmlOpenClassName, X = te.bodyOpenClassName, ce = te.parentSelector, K = ce && ce().ownerDocument || document;
            X && E.add(K.body, X), A && E.add(K.getElementsByTagName("html")[0], A), w && (J += 1, g.hide(D)), T.default.register(this);
          } }, { key: "render", value: function() {
            var te = this.props, D = te.id, w = te.className, A = te.overlayClassName, X = te.defaultStyles, ce = te.children, K = w ? {} : X.content, ee = A ? {} : X.overlay;
            if (this.shouldBeClosed()) return null;
            var ye = { ref: this.setOverlayRef, className: this.buildClassName("overlay", A), style: a({}, ee, this.props.style.overlay), onClick: this.handleOverlayOnClick, onMouseDown: this.handleOverlayOnMouseDown }, Z = a({ id: D, ref: this.setContentRef, style: a({}, K, this.props.style.content), className: this.buildClassName("content", w), tabIndex: "-1", onKeyDown: this.handleKeyDown, onMouseDown: this.handleContentOnMouseDown, onMouseUp: this.handleContentOnMouseUp, onClick: this.handleContentOnClick, role: this.props.role, "aria-label": this.props.contentLabel }, this.attributesFromObject("aria", a({ modal: !0 }, this.props.aria)), this.attributesFromObject("data", this.props.data || {}), { "data-testid": this.props.testId }), De = this.props.contentElement(Z, ce);
            return this.props.overlayElement(ye, De);
          } }]), U;
        })(d.Component);
        Ee.defaultProps = { style: { overlay: {}, content: {} }, defaultStyles: {} }, Ee.propTypes = { isOpen: u.default.bool.isRequired, defaultStyles: u.default.shape({ content: u.default.object, overlay: u.default.object }), style: u.default.shape({ content: u.default.object, overlay: u.default.object }), className: u.default.oneOfType([u.default.string, u.default.object]), overlayClassName: u.default.oneOfType([u.default.string, u.default.object]), parentSelector: u.default.func, bodyOpenClassName: u.default.string, htmlOpenClassName: u.default.string, ariaHideApp: u.default.bool, appElement: u.default.oneOfType([u.default.instanceOf(N.default), u.default.instanceOf(_.SafeHTMLCollection), u.default.instanceOf(_.SafeNodeList), u.default.arrayOf(u.default.instanceOf(N.default))]), onAfterOpen: u.default.func, onAfterClose: u.default.func, onRequestClose: u.default.func, closeTimeoutMS: u.default.number, shouldFocusAfterRender: u.default.bool, shouldCloseOnOverlayClick: u.default.bool, shouldReturnFocusAfterClose: u.default.bool, preventScroll: u.default.bool, role: u.default.string, contentLabel: u.default.string, aria: u.default.object, data: u.default.object, children: u.default.node, shouldCloseOnEsc: u.default.bool, overlayRef: u.default.func, contentRef: u.default.func, id: u.default.string, overlayElement: u.default.func, contentElement: u.default.func, testId: u.default.string }, n.default = Ee, o.exports = n.default;
      })), yg = we({ polyfill: () => bg });
      function bc() {
        var n = this.constructor.getDerivedStateFromProps(this.props, this.state);
        n != null && this.setState(n);
      }
      function vc(n) {
        function o(a) {
          return this.constructor.getDerivedStateFromProps(n, a) ?? null;
        }
        this.setState(o.bind(this));
      }
      function kc(n, o) {
        try {
          var a = this.props, l = this.state;
          this.props = n, this.state = o, this.__reactInternalSnapshotFlag = !0, this.__reactInternalSnapshot = this.getSnapshotBeforeUpdate(a, l);
        } finally {
          this.props = a, this.state = l;
        }
      }
      function bg(n) {
        var o = n.prototype;
        if (!o || !o.isReactComponent) throw Error("Can only polyfill class components");
        if (typeof n.getDerivedStateFromProps != "function" && typeof o.getSnapshotBeforeUpdate != "function") return n;
        var a = null, l = null, c = null;
        if (typeof o.componentWillMount == "function" ? a = "componentWillMount" : typeof o.UNSAFE_componentWillMount == "function" && (a = "UNSAFE_componentWillMount"), typeof o.componentWillReceiveProps == "function" ? l = "componentWillReceiveProps" : typeof o.UNSAFE_componentWillReceiveProps == "function" && (l = "UNSAFE_componentWillReceiveProps"), typeof o.componentWillUpdate == "function" ? c = "componentWillUpdate" : typeof o.UNSAFE_componentWillUpdate == "function" && (c = "UNSAFE_componentWillUpdate"), a !== null || l !== null || c !== null) {
          var d = n.displayName || n.name, u = typeof n.getDerivedStateFromProps == "function" ? "getDerivedStateFromProps()" : "getSnapshotBeforeUpdate()";
          throw Error(`Unsafe legacy lifecycles will not be called for components using new component APIs.

` + d + " uses " + u + " but also contains the following legacy lifecycles:" + (a === null ? "" : `
  ` + a) + (l === null ? "" : `
  ` + l) + (c === null ? "" : `
  ` + c) + `

The above lifecycles should be removed. Learn more about this warning here:
https://fb.me/react-async-component-lifecycle-hooks`);
        }
        if (typeof n.getDerivedStateFromProps == "function" && (o.componentWillMount = bc, o.componentWillReceiveProps = vc), typeof o.getSnapshotBeforeUpdate == "function") {
          if (typeof o.componentDidUpdate != "function") throw Error("Cannot polyfill getSnapshotBeforeUpdate() for components that do not define componentDidUpdate() on the prototype");
          o.componentWillUpdate = kc;
          var y = o.componentDidUpdate;
          o.componentDidUpdate = function(b, g, E) {
            var _ = this.__reactInternalSnapshotFlag ? this.__reactInternalSnapshot : E;
            y.call(this, b, g, _);
          };
        }
        return n;
      }
      var vg = ne((() => {
        bc.__suppressDeprecationWarning = !0, vc.__suppressDeprecationWarning = !0, kc.__suppressDeprecationWarning = !0;
      })), kg = G(((n) => {
        Object.defineProperty(n, "__esModule", { value: !0 }), n.bodyOpenClassName = n.portalClassName = void 0;
        var o = Object.assign || function(L) {
          for (var U = 1; U < arguments.length; U++) {
            var te = arguments[U];
            for (var D in te) Object.prototype.hasOwnProperty.call(te, D) && (L[D] = te[D]);
          }
          return L;
        }, a = /* @__PURE__ */ (function() {
          function L(U, te) {
            for (var D = 0; D < te.length; D++) {
              var w = te[D];
              w.enumerable = w.enumerable || !1, w.configurable = !0, "value" in w && (w.writable = !0), Object.defineProperty(U, w.key, w);
            }
          }
          return function(U, te, D) {
            return te && L(U.prototype, te), D && L(U, D), U;
          };
        })(), l = xt(), c = T(l), d = T(gt()), u = T(ao()), y = T(gg()), b = N(gc()), g = Ki(), E = T(g), _ = (vg(), Ae(yg));
        function N(L) {
          if (L && L.__esModule) return L;
          var U = {};
          if (L != null) for (var te in L) Object.prototype.hasOwnProperty.call(L, te) && (U[te] = L[te]);
          return U.default = L, U;
        }
        function T(L) {
          return L && L.__esModule ? L : { default: L };
        }
        function O(L, U) {
          if (!(L instanceof U)) throw TypeError("Cannot call a class as a function");
        }
        function M(L, U) {
          if (!L) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
          return U && (typeof U == "object" || typeof U == "function") ? U : L;
        }
        function Y(L, U) {
          if (typeof U != "function" && U !== null) throw TypeError("Super expression must either be null or a function, not " + typeof U);
          L.prototype = Object.create(U && U.prototype, { constructor: { value: L, enumerable: !1, writable: !0, configurable: !0 } }), U && (Object.setPrototypeOf ? Object.setPrototypeOf(L, U) : L.__proto__ = U);
        }
        var le = n.portalClassName = "ReactModalPortal", ae = n.bodyOpenClassName = "ReactModal__Body--open", se = g.canUseDOM && d.default.createPortal !== void 0, pe = function(L) {
          return document.createElement(L);
        }, be = function() {
          return se ? d.default.createPortal : d.default.unstable_renderSubtreeIntoContainer;
        };
        function J(L) {
          return L();
        }
        var Ee = (function(L) {
          Y(U, L);
          function U() {
            var te, D, w, A;
            O(this, U);
            for (var X = arguments.length, ce = Array(X), K = 0; K < X; K++) ce[K] = arguments[K];
            return A = (D = (w = M(this, (te = U.__proto__ || Object.getPrototypeOf(U)).call.apply(te, [this].concat(ce))), w), w.removePortal = function() {
              !se && d.default.unmountComponentAtNode(w.node);
              var ee = J(w.props.parentSelector);
              ee && ee.contains(w.node) ? ee.removeChild(w.node) : console.warn('React-Modal: "parentSelector" prop did not returned any DOM element. Make sure that the parent element is unmounted to avoid any memory leaks.');
            }, w.portalRef = function(ee) {
              w.portal = ee;
            }, w.renderPortal = function(ee) {
              var ye = be()(w, c.default.createElement(y.default, o({ defaultStyles: U.defaultStyles }, ee)), w.node);
              w.portalRef(ye);
            }, D), M(w, A);
          }
          return a(U, [{ key: "componentDidMount", value: function() {
            g.canUseDOM && (se || (this.node = pe("div")), this.node.className = this.props.portalClassName, J(this.props.parentSelector).appendChild(this.node), !se && this.renderPortal(this.props));
          } }, { key: "getSnapshotBeforeUpdate", value: function(te) {
            return { prevParent: J(te.parentSelector), nextParent: J(this.props.parentSelector) };
          } }, { key: "componentDidUpdate", value: function(te, D, w) {
            if (g.canUseDOM) {
              var A = this.props, X = A.isOpen, ce = A.portalClassName;
              te.portalClassName !== ce && (this.node.className = ce);
              var K = w.prevParent, ee = w.nextParent;
              ee !== K && (K.removeChild(this.node), ee.appendChild(this.node)), !(!te.isOpen && !X) && !se && this.renderPortal(this.props);
            }
          } }, { key: "componentWillUnmount", value: function() {
            if (!(!g.canUseDOM || !this.node || !this.portal)) {
              var te = this.portal.state, D = Date.now(), w = te.isOpen && this.props.closeTimeoutMS && (te.closesAt || D + this.props.closeTimeoutMS);
              w ? (te.beforeClose || this.portal.closeWithTimeout(), setTimeout(this.removePortal, w - D)) : this.removePortal();
            }
          } }, { key: "render", value: function() {
            return !g.canUseDOM || !se ? null : (!this.node && se && (this.node = pe("div")), be()(c.default.createElement(y.default, o({ ref: this.portalRef, defaultStyles: U.defaultStyles }, this.props)), this.node));
          } }], [{ key: "setAppElement", value: function(te) {
            b.setElement(te);
          } }]), U;
        })(l.Component);
        Ee.propTypes = { isOpen: u.default.bool.isRequired, style: u.default.shape({ content: u.default.object, overlay: u.default.object }), portalClassName: u.default.string, bodyOpenClassName: u.default.string, htmlOpenClassName: u.default.string, className: u.default.oneOfType([u.default.string, u.default.shape({ base: u.default.string.isRequired, afterOpen: u.default.string.isRequired, beforeClose: u.default.string.isRequired })]), overlayClassName: u.default.oneOfType([u.default.string, u.default.shape({ base: u.default.string.isRequired, afterOpen: u.default.string.isRequired, beforeClose: u.default.string.isRequired })]), appElement: u.default.oneOfType([u.default.instanceOf(E.default), u.default.instanceOf(g.SafeHTMLCollection), u.default.instanceOf(g.SafeNodeList), u.default.arrayOf(u.default.instanceOf(E.default))]), onAfterOpen: u.default.func, onRequestClose: u.default.func, closeTimeoutMS: u.default.number, ariaHideApp: u.default.bool, shouldFocusAfterRender: u.default.bool, shouldCloseOnOverlayClick: u.default.bool, shouldReturnFocusAfterClose: u.default.bool, preventScroll: u.default.bool, parentSelector: u.default.func, aria: u.default.object, data: u.default.object, role: u.default.string, contentLabel: u.default.string, shouldCloseOnEsc: u.default.bool, overlayRef: u.default.func, contentRef: u.default.func, id: u.default.string, overlayElement: u.default.func, contentElement: u.default.func }, Ee.defaultProps = { isOpen: !1, portalClassName: le, bodyOpenClassName: ae, role: "dialog", ariaHideApp: !0, closeTimeoutMS: 0, shouldFocusAfterRender: !0, shouldCloseOnEsc: !0, shouldCloseOnOverlayClick: !0, shouldReturnFocusAfterClose: !0, preventScroll: !1, parentSelector: function() {
          return document.body;
        }, overlayElement: function(L, U) {
          return c.default.createElement("div", L, U);
        }, contentElement: function(L, U) {
          return c.default.createElement("div", L, U);
        } }, Ee.defaultStyles = { overlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(255, 255, 255, 0.75)" }, content: { position: "absolute", top: "40px", left: "40px", right: "40px", bottom: "40px", border: "1px solid #ccc", background: "#fff", overflow: "auto", WebkitOverflowScrolling: "touch", borderRadius: "4px", outline: "none", padding: "20px" } }, (0, _.polyfill)(Ee), n.default = Ee;
      })), wg = G(((n, o) => {
        Object.defineProperty(n, "__esModule", { value: !0 });
        var a = l(kg());
        function l(c) {
          return c && c.__esModule ? c : { default: c };
        }
        n.default = a.default, o.exports = n.default;
      })), Eg = Ce(cg()), xg = Ce(wg()), _g = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsxs)("g", { children: [(0, Ve.jsx)("path", { d: "m12.936 0 5 4.5v12.502l-1.504-.001v.003h1.504v1.499h-5v-1.501l3.496-.001V5.208L12.21 1.516 3.436 1.5v15.504l3.5-.001v1.5h-5V0h11Z" }), (0, Ve.jsx)("path", { d: "m10.374 9.463.085.072.477.464L11 10v.06l3.545 3.453-1.047 1.075L11 12.155 11 19H9v-6.9l-2.424 2.476-1.072-1.05L9.4 9.547a.75.75 0 0 1 .974-.084ZM12.799 1.5l-.001 2.774h3.645v1.5h-5.144V1.5z" })] }) }), Cg = (Zi = class extends v.Component {
        constructor(n) {
          super(n), this.state = { isModalOpen: !1, editorDataValue: "" }, this.textarea = v.createRef();
        }
        render() {
          return [v.createElement(ot, { text: "Set editor data", icon: v.createElement(_g, null), isEnabled: !!this.props.editor, onClick: () => this.setState({ isModalOpen: !0 }), key: "button" }), v.createElement(xg.default, { isOpen: this.state.isModalOpen, appElement: this.context.document.querySelector(".ck-inspector-wrapper"), onAfterOpen: this._handleModalAfterOpen.bind(this), overlayClassName: "ck-inspector-modal ck-inspector-quick-actions__set-data-modal", className: "ck-inspector-quick-actions__set-data-modal__content", onRequestClose: this._closeModal.bind(this), portalClassName: "ck-inspector-portal", shouldCloseOnEsc: !0, shouldCloseOnOverlayClick: !0, key: "modal" }, v.createElement("h2", null, "Set editor data"), v.createElement("textarea", { autoFocus: !0, ref: this.textarea, value: this.state.editorDataValue, placeholder: "Paste HTML here...", onChange: this._handlDataChange.bind(this), onKeyPress: (n) => {
            n.key == "Enter" && n.shiftKey && this._setEditorDataAndCloseModal();
          } }), v.createElement("div", { className: "ck-inspector-quick-actions__set-data-modal__buttons" }, v.createElement("button", { type: "button", onClick: () => {
            this.setState({ editorDataValue: this.props.editor.getData() }), this.textarea.current.focus();
          } }, "Load data"), v.createElement("button", { type: "button", title: "Cancel (Esc)", onClick: this._closeModal.bind(this) }, "Cancel"), v.createElement("button", { type: "button", title: "Set editor data (⇧+Enter)", onClick: this._setEditorDataAndCloseModal.bind(this) }, "Set data")))];
        }
        _setEditorDataAndCloseModal() {
          this.props.editor.setData(this.state.editorDataValue), this._closeModal();
        }
        _closeModal() {
          this.setState({ isModalOpen: !1 });
        }
        _handlDataChange(n) {
          this.setState({ editorDataValue: n.target.value });
        }
        _handleModalAfterOpen() {
          this.setState({ editorDataValue: this.props.editor.getData() }), this.textarea.current.select();
        }
      }, kn(Zi, "contextType", en), Zi), Sg = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsxs)("g", { children: [(0, Ve.jsx)("path", { d: "m12.936 0 5 4.5v14.003h-4.503L14.936 17h-10l1.503 1.503H1.936V0h11Zm-9.5 1.5v15.504h12.996V5.208L12.21 1.516 3.436 1.5Z" }), (0, Ve.jsx)("path", { d: "m12.799 1.5-.001 2.774h3.645v1.5h-5.144V1.5zM9.675 18.859l-.085-.072-4.086-3.978 1.047-1.075L9 16.119 9 9h2v7.273l2.473-2.526 1.072 1.049-3.896 3.979a.75.75 0 0 1-.974.084Z" })] }) }), Tg = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "m3.144 15.748 2.002 1.402-1.976.516-.026-1.918ZM2.438 3.391l15.346 11.023-.875 1.218-5.202-3.736-2.877 4.286.006.005-3.055.797-2.646-1.852-.04-2.95-.006-.005.006-.008v-.025l.01.008L6.02 7.81l-4.457-3.2.876-1.22ZM7.25 8.695l-2.13 3.198 3.277 2.294 2.104-3.158-3.25-2.334ZM14.002 0l2.16 1.512-.856 1.222c.828.967 1.144 2.141.432 3.158l-2.416 3.599-1.214-.873 2.396-3.593.005.003c.317-.452-.16-1.332-1.064-1.966-.891-.624-1.865-.776-2.197-.349l-.006-.004-2.384 3.575-1.224-.879 2.376-3.539c.674-.932 1.706-1.155 3.096-.668l.046.018.85-1.216Z" }) }), Og = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "M11.28 1a1 1 0 0 1 .948.684l.333 1 .018.066H16a.75.75 0 0 1 .102 1.493L16 4.25h-.5V16a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V4.25H3a.75.75 0 0 1-.102-1.493L3 2.75h3.42a1 1 0 0 1 .019-.066l.333-1A1 1 0 0 1 7.721 1h3.558ZM14 4.5H5V16a.5.5 0 0 0 .41.492l.09.008h8a.5.5 0 0 0 .492-.41L14 16V4.5ZM7.527 6.06v8.951h-1V6.06h1Zm5 0v8.951h-1V6.06h1ZM10 6.06v8.951H9V6.06h1Z" }) }), Ng = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 20 20", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsxs)("g", { children: [(0, Ve.jsx)("path", { d: "M2.284 2.498c-.239.266-.184.617-.184 1.002V4H2a.5.5 0 0 0-.492.41L1.5 4.5V17a1 1 0 0 0 .883.993L2.5 18h10a1 1 0 0 0 .97-.752l-.081-.062c.438.368.976.54 1.507.526a2.5 2.5 0 0 1-2.232 1.783l-.164.005h-10a2.5 2.5 0 0 1-2.495-2.336L0 17V4.5a2 2 0 0 1 1.85-1.995L2 2.5l.284-.002zm10.532 0L13 2.5a2 2 0 0 1 1.995 1.85L15 4.5v2.28a2.243 2.243 0 0 0-1.5.404V4.5a.5.5 0 0 0-.41-.492L13 4v-.5l-.007-.144c-.031-.329.032-.626-.177-.858z" }), (0, Ve.jsx)("path", { d: "m6 .49-.144.006a1.75 1.75 0 0 0-1.41.94l-.029.058.083-.004c-.69 0-1.25.56-1.25 1.25v1c0 .69.56 1.25 1.25 1.25h6c.69 0 1.25-.56 1.25-1.25v-1l-.006-.128a1.25 1.25 0 0 0-1.116-1.116l-.046-.002-.027-.058A1.75 1.75 0 0 0 9 .49H6zm0 1.5h3a.25.25 0 0 1 .25.25l.007.102A.75.75 0 0 0 10 2.99h.25v.5h-5.5v-.5H5a.75.75 0 0 0 .743-.648l.007-.102A.25.25 0 0 1 6 1.99zM15.374 8.54a.75.75 0 0 1-.093 1.056l-2.33 1.954h6.127a.75.75 0 0 1 0 1.501h-5.949l2.19 1.837a.75.75 0 1 1-.966 1.15l-3.788-3.18a.747.747 0 0 1-.21-.285.75.75 0 0 1 .17-.945l3.792-3.182a.75.75 0 0 1 1.057.093z" })] }) }), Pg = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 20 20", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { fill: "#4fa800", d: "M6.972 16.615a.997.997 0 0 1-.744-.292l-4.596-4.596a1 1 0 1 1 1.414-1.414l3.926 3.926 9.937-9.937a1 1 0 0 1 1.414 1.415L7.717 16.323a.997.997 0 0 1-.745.292z" }) }), wc = "Lock from Inspector (@ckeditor/ckeditor5-inspector)", Dg = (Ji = class extends v.Component {
        constructor(n) {
          super(n), this.state = { isShiftKeyPressed: !1, wasEditorDataJustCopied: !1 }, this._keyDownHandler = this._handleKeyDown.bind(this), this._keyUpHandler = this._handleKeyUp.bind(this), this._readOnlyHandler = this._handleReadOnly.bind(this), this._editorDataJustCopiedTimeout = null;
        }
        render() {
          return v.createElement("div", { className: "ck-inspector-editor-quick-actions" }, v.createElement(ot, { text: "Log editor", icon: v.createElement(Mt, null), isEnabled: !!this.props.editor, onClick: () => console.log(this.props.editor) }), this._getLogButton(), v.createElement(Cg, { editor: this.props.editor }), v.createElement(ot, { text: "Toggle read only", icon: v.createElement(Tg, null), isOn: this.props.isReadOnly, isEnabled: !!this.props.editor, onClick: this._readOnlyHandler }), v.createElement(ot, { text: "Destroy editor", icon: v.createElement(Og, null), isEnabled: !!this.props.editor, onClick: () => {
            this.props.editor.destroy();
          } }));
        }
        componentDidMount() {
          this.context.document.addEventListener("keydown", this._keyDownHandler), this.context.document.addEventListener("keyup", this._keyUpHandler);
        }
        componentWillUnmount() {
          this.context.document.removeEventListener("keydown", this._keyDownHandler), this.context.document.removeEventListener("keyup", this._keyUpHandler), clearTimeout(this._editorDataJustCopiedTimeout);
        }
        _getLogButton() {
          let n, o;
          return this.state.wasEditorDataJustCopied ? (n = v.createElement(Pg, null), o = "Data copied to clipboard.") : (n = this.state.isShiftKeyPressed ? v.createElement(Ng, null) : v.createElement(Sg, null), o = "Log editor data (press with Shift to copy)"), v.createElement(ot, { text: o, icon: n, className: this.state.wasEditorDataJustCopied ? "ck-inspector-button_data-copied" : "", isEnabled: !!this.props.editor, onClick: this._handleLogEditorDataClick.bind(this) });
        }
        _handleLogEditorDataClick({ shiftKey: n }) {
          n ? ((0, Eg.default)(this.props.editor.getData()), this.setState({ wasEditorDataJustCopied: !0 }), clearTimeout(this._editorDataJustCopiedTimeout), this._editorDataJustCopiedTimeout = setTimeout(() => {
            this.setState({ wasEditorDataJustCopied: !1 });
          }, 3e3)) : console.log(this.props.editor.getData());
        }
        _handleKeyDown({ key: n }) {
          this.setState({ isShiftKeyPressed: n === "Shift" });
        }
        _handleKeyUp() {
          this.setState({ isShiftKeyPressed: !1 });
        }
        _handleReadOnly() {
          this.props.editor.isReadOnly ? this.props.editor.disableReadOnlyMode(wc) : this.props.editor.enableReadOnlyMode(wc);
        }
      }, kn(Ji, "contextType", en), Ji), Ig = qe(({ editors: n, currentEditorName: o, currentEditorGlobals: { isReadOnly: a } }) => ({ editor: n.get(o), isReadOnly: a }), {})(Dg), Rg = (n) => (0, Ve.jsx)("svg", { viewBox: "0 0 19 19", xmlns: "http://www.w3.org/2000/svg", ...n, children: (0, Ve.jsx)("path", { d: "M17.03 6.47a.75.75 0 0 1 .073.976l-.072.084-6.984 7a.75.75 0 0 1-.977.073l-.084-.072-7.016-7a.75.75 0 0 1 .976-1.134l.084.072 6.485 6.47 6.454-6.469a.75.75 0 0 1 .977-.073l.084.072Z" }) }), Mg = "100", Ec = 30, Ag = { position: "fixed", bottom: "0", left: "0", right: "0", top: "auto" }, zg = (ea = class extends v.Component {
        constructor(n) {
          super(n), this.handleInspectorResize = this.handleInspectorResize.bind(this);
        }
        componentDidMount() {
          xc(this.context.document, this.props.height), this.context.document.body.style.setProperty("--ck-inspector-collapsed-height", `${Ec}px`);
        }
        handleInspectorResize(n, o, a) {
          let l = a.style.height;
          this.props.setHeight(l), xc(this.context.document, l);
        }
        render() {
          let n = this.context.document.body;
          return this.props.isCollapsed ? (n.classList.remove("ck-inspector-body-expanded"), n.classList.add("ck-inspector-body-collapsed")) : (n.classList.remove("ck-inspector-body-collapsed"), n.classList.add("ck-inspector-body-expanded")), v.createElement(ac, { bounds: "window", enableResizing: { top: !this.props.isCollapsed }, disableDragging: !0, minHeight: Mg, maxHeight: "100%", style: Ag, className: ["ck-inspector", this.props.isCollapsed ? "ck-inspector_collapsed" : ""].join(" "), position: { x: 0, y: "100%" }, size: { width: "100%", height: this.props.isCollapsed ? Ec : this.props.height }, onResizeStop: this.handleInspectorResize }, v.createElement(vr, { onTabChange: this.props.setActiveTab, contentBefore: v.createElement(jg, { key: "docs" }), activeTab: this.props.activeTab, contentAfter: [v.createElement($g, { key: "selector" }), v.createElement("span", { className: "ck-inspector-separator", key: "separator-a" }), v.createElement(Ig, { key: "quick-actions" }), v.createElement("span", { className: "ck-inspector-separator", key: "separator-b" }), v.createElement(Ug, { key: "inspector-toggle" })] }, v.createElement(Vm, { label: "Model" }), v.createElement(Qm, { label: "View" }), v.createElement(tg, { label: "Commands" }), v.createElement(sg, { label: "Schema" })));
        }
        componentWillUnmount() {
          let n = this.context.document.body;
          n.classList.remove("ck-inspector-body-expanded"), n.classList.remove("ck-inspector-body-collapsed");
        }
      }, kn(ea, "contextType", en), ea), Lg = qe(({ editors: n, currentEditorName: o, ui: { isCollapsed: a, height: l, activeTab: c } }) => ({ isCollapsed: a, height: l, editors: n, currentEditorName: o, activeTab: c }), { toggleIsCollapsed: cl, setHeight: lf, setEditors: ul, setCurrentEditorName: dl, setActiveTab: pl })(zg), jg = class extends v.Component {
        render() {
          return v.createElement("a", { className: "ck-inspector-navbox__navigation__logo", title: "Go to the documentation", href: "https://ckeditor.com/docs/ckeditor5/latest/", target: "_blank", rel: "noopener noreferrer" }, "CKEditor documentation");
        }
      }, Vg = (ta = class extends v.Component {
        constructor(n) {
          super(n), this.handleShortcut = this.handleShortcut.bind(this);
        }
        render() {
          return v.createElement(ot, { text: "Toggle inspector", icon: v.createElement(Rg, null), onClick: this.props.toggleIsCollapsed, title: "Toggle inspector (Alt+F12)", className: ["ck-inspector-navbox__navigation__toggle", this.props.isCollapsed ? " ck-inspector-navbox__navigation__toggle_up" : ""].join(" ") });
        }
        componentDidMount() {
          this.context.window.addEventListener("keydown", this.handleShortcut);
        }
        componentWillUnmount() {
          this.context.window.removeEventListener("keydown", this.handleShortcut);
        }
        handleShortcut(n) {
          Hg(n) && this.props.toggleIsCollapsed();
        }
      }, kn(ta, "contextType", en), ta), Ug = qe(({ ui: { isCollapsed: n } }) => ({ isCollapsed: n }), { toggleIsCollapsed: cl })(Vg), Fg = class extends v.Component {
        render() {
          return v.createElement("div", { className: "ck-inspector-editor-selector", key: "editor-selector" }, this.props.currentEditorName ? v.createElement(Wi, { id: "inspector-editor-selector", label: "Instance", value: this.props.currentEditorName, options: [...this.props.editors].map(([n]) => n), onChange: (n) => this.props.setCurrentEditorName(n.target.value) }) : "");
        }
      }, $g = qe(({ currentEditorName: n, editors: o }) => ({ currentEditorName: n, editors: o }), { setCurrentEditorName: dl })(Fg);
      function xc(n, o) {
        n.body.style.setProperty("--ck-inspector-height", o);
      }
      function Hg(n) {
        return n.altKey && !n.shiftKey && !n.ctrlKey && n.key === "F12";
      }
      window.CKEDITOR_INSPECTOR_VERSION = "5.0.3";
      var Qi = class Pe {
        constructor() {
          Xe.warn("[CKEditorInspector] Whoops! Looks like you tried to create an instance of the CKEditorInspector class. To attach the inspector, use the static CKEditorInspector.attach( editor ) method instead. For the latest API, please refer to https://github.com/ckeditor/ckeditor5-inspector/blob/master/README.md. ");
        }
        static attach(...o) {
          let { CKEDITOR_VERSION: a } = window;
          if (a) {
            let [d] = a.split(".").map(Number);
            d < 34 && Xe.warn("[CKEditorInspector] The inspector requires using CKEditor 5 in version 34 or higher. If you cannot update CKEditor 5, consider downgrading the major version of the inspector to version 3.");
          } else Xe.warn("[CKEditorInspector] Could not determine a version of CKEditor 5. Some of the functionalities may not work as expected.");
          let { editors: l, options: c } = pf(o);
          for (let d in l) {
            let u = l[d];
            Xe.group("%cAttached the inspector to a CKEditor 5 instance. To learn more, visit https://ckeditor.com/docs/ckeditor5.", "font-weight: bold;"), Xe.log(`Editor instance "${d}"`, u), Xe.groupEnd(), Pe._editors.set(d, u), u.on("destroy", () => {
              Pe.detach(d);
            }), Pe._mount(c), Pe._updateEditorsState();
          }
          return Object.keys(l);
        }
        static attachToAll(o) {
          let a = document.querySelectorAll(".ck.ck-content.ck-editor__editable"), l = [];
          for (let c of a) {
            let d = c.ckeditorInstance;
            d && !Pe._isAttachedTo(d) && l.push(...Pe.attach(d, o));
          }
          return l;
        }
        static detach(o) {
          Pe._wrapper && (Pe._editors.delete(o), Pe._updateEditorsState());
        }
        static destroy() {
          var l;
          if (!Pe._wrapper) return;
          hr.unmountComponentAtNode(Pe._wrapper), Pe._editors.clear(), Pe._wrapper.remove();
          let o = Pe._store.getState(), a = o.editors.get(o.currentEditorName);
          a && Pe._editorListener.stopListening(a), Pe._editorListener = null, Pe._wrapper = null, Pe._store = null, (l = Pe._teardown) == null || l.call(Pe), Pe._teardown = null;
        }
        static _updateEditorsState() {
          Pe._store.dispatch(ul(Pe._editors));
        }
        static _mount(o) {
          if (Pe._wrapper) return;
          let a = o.container || document.body, l = a.ownerDocument, c = l.defaultView || window, d = Pe._wrapper = l.createElement("div"), u, y;
          d.className = "ck-inspector-wrapper", a.appendChild(d);
          let b = [];
          if (l !== document) {
            for (let g of document.querySelectorAll("style")) if (g.textContent && g.textContent.includes("ck-inspector")) {
              let E = g.cloneNode(!0);
              E.dataset.ckInspectorClone = "true", l.head.appendChild(E), b.push(E);
            }
          }
          Pe._teardown = () => {
            for (let g of b) g.remove();
          }, Pe._editorListener = new Tf({ onModelChange() {
            let g = Pe._store;
            g.getState().ui.isCollapsed || (g.dispatch(ol()), g.dispatch(Vi()));
          }, onViewRender() {
            let g = Pe._store;
            g.getState().ui.isCollapsed || g.dispatch(Ri());
          }, onReadOnlyChange() {
            Pe._store.dispatch(uf());
          } }), Pe._store = yr(ch, { editors: Pe._editors, currentEditorName: gl(Pe._editors), currentEditorGlobals: {}, ui: { isCollapsed: o.isCollapsed } }), Pe._store.subscribe(() => {
            let g = Pe._store.getState(), E = g.editors.get(g.currentEditorName);
            u !== E && (u && Pe._editorListener.stopListening(u), E && Pe._editorListener.startListening(E), u = E);
          }), Pe._store.subscribe(() => {
            let g = Pe._store, E = g.getState().ui.isCollapsed, _ = y && !E;
            y = E, _ && (g.dispatch(ol()), g.dispatch(Vi()), g.dispatch(Ri()));
          }), hr.render(v.createElement(en.Provider, { value: { document: l, window: c } }, v.createElement(wp, { store: Pe._store }, v.createElement(Lg, null))), d);
        }
        static _isAttachedTo(o) {
          return [...Pe._editors.values()].includes(o);
        }
      };
      return Qi._editors = /* @__PURE__ */ new Map(), Qi._wrapper = null, Qi;
    });
  })(Si)), Si.exports;
}
var bv = yv();
const vv = /* @__PURE__ */ mv(bv);
/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */
const kv = function(de) {
  const p = de.plugins.get(up), h = $(de.ui.view.element), k = $(de.sourceElement), S = `ckeditor${Math.floor(Math.random() * 1e9)}`, R = [
    "keypress",
    "keyup",
    "change",
    "focus",
    "blur",
    "click",
    "mousedown",
    "mouseup"
  ].map((z) => `${z}.${S}`).join(" ");
  p.on("change:isSourceEditingMode", () => {
    const z = h.find(
      ".ck-source-editing-area"
    );
    if (p.isSourceEditingMode) {
      let F = z.attr("data-value");
      z.on(R, () => {
        F !== (F = z.attr("data-value")) && k.val(F);
      });
    } else
      z.off(`.${S}`);
  });
}, wv = function(de, p) {
  if (p.heading !== void 0) {
    var h = p.heading.options;
    h.find((k) => k.view === "h1") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+1",
      () => de.execute("heading", { value: "heading1" })
    ), h.find((k) => k.view === "h2") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+2",
      () => de.execute("heading", { value: "heading2" })
    ), h.find((k) => k.view === "h3") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+3",
      () => de.execute("heading", { value: "heading3" })
    ), h.find((k) => k.view === "h4") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+4",
      () => de.execute("heading", { value: "heading4" })
    ), h.find((k) => k.view === "h5") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+5",
      () => de.execute("heading", { value: "heading5" })
    ), h.find((k) => k.view === "h6") !== void 0 && de.keystrokes.set(
      "Ctrl+Alt+6",
      () => de.execute("heading", { value: "heading6" })
    ), h.find((k) => k.model === "paragraph") !== void 0 && de.keystrokes.set("Ctrl+Alt+p", "paragraph");
  }
}, Ev = function(de) {
  const p = de.commands.get("toggleFullscreen");
  if (!p)
    return;
  const h = (R) => {
    R.keyCode === Garnish.ESC_KEY ? R.stopPropagation() : R.keyCode === Garnish.S_KEY && Garnish.isCtrlKeyPressed(R) && (R.preventDefault(), R.stopPropagation());
  };
  let k = null;
  const S = () => {
    k == null || k.abort(), k = null;
  };
  p.on("change:value", (R, z, F) => {
    if (S(), !!F) {
      k = new AbortController();
      for (const ne of [
        p.fullscreenHandler.getWrapper(),
        de.ui.view.body.bodyCollectionContainer
      ])
        ne.addEventListener("keydown", h, {
          signal: k.signal
        });
    }
  }), de.on("destroy", S);
}, xv = function(de, p) {
  let h = null;
  const k = de.editing.view.document, S = de.plugins.get("ClipboardPipeline");
  k.on("clipboardOutput", (R, z) => {
    h = de.id;
  }), k.on("clipboardInput", async (R, z) => {
    let F = z.dataTransfer.getData("text/html");
    if (F && F.includes("<craft-entry") && !(z.method == "drop" && h === de.id)) {
      if (z.method == "paste" || z.method == "drop" && h !== de.id) {
        let ne = F, G = !1;
        const we = Craft.siteId;
        let ge = null, Ce = null;
        const Ae = de.getData(), Ye = [
          ...F.matchAll(
            /data-entry-id="([0-9]+)[^>]*data-site-id="([0-9]+)/g
          )
        ];
        R.stop();
        const mt = $(de.ui.view.element);
        let Ht = mt.parents("form").data("elementEditor");
        await Ht.ensureIsDraftOrRevision();
        let wn = mt.parents(".input");
        if (wn.length > 0) {
          let Ge = $(wn[0]).find("div.ckeditor-container");
          Ge.length > 0 && (ge = $(Ge[0]).data("element-id"));
        }
        ge == null && (ge = Ht.settings.elementId), Ce = mt.parents(".field").data("layoutElement");
        for (let Ge = 0; Ge < Ye.length; Ge++) {
          let gt = null;
          Ye[Ge][1] && (gt = Ye[Ge][1]);
          let v = null;
          if (Ye[Ge][2] && (v = Ye[Ge][2]), gt !== null) {
            const hr = new RegExp('data-entry-id="' + gt + '"');
            if (!(h === de.id && !hr.test(Ae))) {
              let dt = null;
              h !== de.id && (p.includes(cv) ? dt = de.config.get("entryTypeOptions").map((at) => at.value) : (Craft.cp.displayError(
                Craft.t(
                  "ckeditor",
                  "This field doesn’t allow nested entries."
                )
              ), G = !0)), await Craft.sendActionRequest(
                "POST",
                "ckeditor/ckeditor/duplicate-nested-entry",
                {
                  data: {
                    entryId: gt,
                    targetSiteId: we,
                    sourceSiteId: v,
                    targetEntryTypeIds: dt,
                    targetOwnerId: ge,
                    targetLayoutElementUid: Ce
                  }
                }
              ).then((at) => {
                at.data.newEntryId && (ne = ne.replace(
                  'data-entry-id="' + gt + '"',
                  'data-entry-id="' + at.data.newEntryId + '"'
                )), at.data.newSiteId && (ne = ne.replace(
                  'data-site-id="' + v + '"',
                  'data-site-id="' + at.data.newSiteId + '"'
                ));
              }).catch((at) => {
                var mr, gr, io, yr;
                G = !0, Craft.cp.displayError((gr = (mr = at == null ? void 0 : at.response) == null ? void 0 : mr.data) == null ? void 0 : gr.message), console.error((yr = (io = at == null ? void 0 : at.response) == null ? void 0 : io.data) == null ? void 0 : yr.additionalMessage);
              });
            }
          }
        }
        G || (z.content = de.data.htmlProcessor.toView(ne), S.fire("inputTransformation", z));
      }
    }
  });
}, Dv = async function(de, p) {
  typeof de == "string" && (de = document.querySelector(`#${de}`)), p.licenseKey = p.licenseKey || "GPL", p.attachTo = de;
  const h = await Kb.create(p);
  Craft.showCkeditorInspector && Craft.userIsAdmin && vv.attach(h), h.editing.view.change((z) => {
    const F = h.editing.view.document.getRoot();
    if (typeof p.accessibleFieldName < "u" && p.accessibleFieldName.length) {
      let ne = F.getAttribute("aria-label");
      z.setAttribute(
        "aria-label",
        p.accessibleFieldName + ", " + ne,
        F
      );
    }
    typeof p.describedBy < "u" && p.describedBy.length && z.setAttribute(
      "aria-describedby",
      p.describedBy,
      F
    );
  });
  let R = $(h.ui.view.element).parents("form").data("elementEditor");
  if (!R)
    h.updateSourceElement();
  else {
    const z = h.sourceElement.name, F = $(h.sourceElement).val();
    R.pause(), h.updateSourceElement();
    const ne = $(h.sourceElement).val();
    if (F !== ne) {
      const G = R.$container.data(
        "initialSerializedValue"
      );
      typeof G == "string" && R.$container.data(
        "initialSerializedValue",
        G.replace(
          $.param({ [z]: F }),
          $.param({ [z]: ne })
        )
      );
    }
    R.resume();
  }
  return h.model.document.on("change:data", () => {
    h.updateSourceElement();
  }), p.plugins.includes(up) && kv(h), p.plugins.includes(Qb) && wv(h, p), xv(h, p.plugins), Ev(h), h;
};
export {
  cv as CraftEntries,
  Tv as CraftImageInsertUI,
  Sv as CraftImageTextAlternativeUI,
  Pv as CraftLink,
  Nv as ImageEditor,
  Ov as ImageTransform,
  Dv as create
};

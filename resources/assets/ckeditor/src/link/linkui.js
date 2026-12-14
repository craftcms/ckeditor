/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

/* global CKE_LOCALIZED_REF_HANDLES */
import {
  addLinkProtocolIfApplicable,
  addListToDropdown,
  Collection,
  ContextualBalloon,
  createDropdown,
  createLabeledInputText,
  LabeledFieldView,
  LinkUI,
  ModelRange,
  Plugin,
  SwitchButtonView,
  View,
  ViewModel,
} from 'ckeditor5';
import CraftLinkElementView from './linkelementview.js';
import CraftLinkSitesView from './linksitesview.js';
import CraftLinkAdvancedView from './linkadvancedview.js';
import {resolveAdvancedFieldAttributeValue} from './linkutils.js';
import * as Craft from '@craftcms/cp';

export default class CraftLinkUI extends Plugin {
  static get requires() {
    return [LinkUI];
  }

  static get pluginName() {
    return 'CraftLinkUI';
  }

  constructor() {
    super(...arguments);

    this.linkTypeWrapperView = null;
    this.advancedView = null;
    this.elementInputView = null;
    this.sitesView = null;
    this.urlSuffixInputView = null;
    this.previousLinkValue = null;

    this.linkTypeDropdownView = null;
    this.linkTypeDropdownItemModels = [];
    this.elementTypeRefHandleRE = null;

    // the selected text link option (e.g. Email), or null for URL and element links
    this.textLinkOption = null;
    // the prefix the link uses, for text link options with more than one (e.g. `sip:` or `sips:`)
    this.textLinkPrefix = null;

    this.urlWithRefHandleRE = null;

    this.conversionData = [];
    this.linkOptions = [];
    this.textLinkOptions = [];
    this.advancedLinkFields = [];

    this.editor.config.define('linkOptions', []);
    this.editor.config.define('advancedLinkFields', []);
    this.editor.config.define('disallowedLinkSchemes', {});

    // allow the text link types' protocols (e.g. tel), so CKEditor doesn't replace
    // their URLs with "#" in the editing view and link preview.
    // (this includes the types the field doesn't allow, which existing links may still use)
    // (this runs before LinkEditing reads the setting in its init())
    this.editor.config.set('link.allowedProtocols', [
      // CKEditor's defaults, which apply when the setting isn't set
      ...(this.editor.config.get('link.allowedProtocols') ?? [
        'https?',
        'ftps?',
        'mailto',
      ]),
      ...[
        ...this._textLinkOptions().flatMap((option) =>
          option.prefixes.map((prefix) => prefix.replace(/:.*$/, '')),
        ),
        ...Object.keys(this.editor.config.get('disallowedLinkSchemes')),
      ].map((scheme) =>
        // escaped, as CKEditor joins these into a regular expression
        scheme.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      ),
    ]);
  }

  init() {
    const editor = this.editor;
    this._linkUI = editor.plugins.get(LinkUI);
    this._balloon = editor.plugins.get(ContextualBalloon);
    this.linkOptions = editor.config
      .get('linkOptions')
      .filter((option) => option.kind === 'element');
    this.textLinkOptions = this._textLinkOptions();
    this.advancedLinkFields = editor.config.get('advancedLinkFields');

    this.conversionData = this.advancedLinkFields
      .map((field) => field.conversion ?? null)
      .filter((field) => field);

    const refHandlesPattern = CKE_LOCALIZED_REF_HANDLES.join('|');

    this.elementTypeRefHandleRE = new RegExp(
      `(#((?:${refHandlesPattern})):\\d+)`,
    );

    this.urlWithRefHandleRE = new RegExp(
      `(.+)(#((?:${refHandlesPattern})):(\\d+))(?:@(\\d+))?`,
    );

    this._modifyFormViewTemplate();

    this._balloon.on(
      'set:visibleView',
      (evt, propertyName, newValue, oldValue) => {
        const {formView, propertiesView, linkProviderItemsView} = this._linkUI;
        if (newValue === oldValue || newValue !== formView) {
          return;
        }

        // a new form session (not coming back from Link properties or a link provider list):
        // clear the URL, so setting it always triggers change:value, which resets the link type
        // (otherwise a new link could keep the last one, e.g. Email)
        if (oldValue !== propertiesView && oldValue !== linkProviderItemsView) {
          formView.urlInputView.fieldView.set('value', null);
        }

        this._alignFocus();
      },
    );
  }

  /**
   * Reset focus order of the extra fields we're adding to the link form view
   */
  _alignFocus() {
    const {formView} = this._linkUI;
    // get all the form view items in the right focus order
    let i = 0;
    if (this.linkTypeWrapperView) {
      // this takes care of the linkTypeDropdownView and the urlInputView or element selector/card
      this.linkTypeWrapperView._unboundChildren._items.forEach((item) => {
        if (formView._focusables.has(item)) {
          formView._focusables.remove(item);
        }
        formView.focusTracker.remove(item.element);

        formView._focusables.add(item, i);
        formView.focusTracker.add(item.element, i);
        i++;
      });

      if (this.advancedView !== null) {
        // this takes care of the advanced link field toggle ("Advanced")
        // the items inside the toggle are controlled from linkadvancedview.onToggle()
        if (formView._focusables.has(this.advancedView)) {
          formView._focusables.remove(this.advancedView);
        }
        formView.focusTracker.remove(this.advancedView);

        formView._focusables.add(this.advancedView, i);
        formView.focusTracker.add(this.advancedView.element, i);
      }
    }
  }

  /**
   * Add all our custom fields (for element linking and advanced fields) to the link form view.
   */
  _modifyFormViewTemplate() {
    // ensure the form view template has been defined
    if (!this._linkUI.formView) {
      this._linkUI._createViews();
    }

    const {formView} = this._linkUI;

    // ensure the form view is vertical
    formView.template.attributes.class.push(
      'ck-link-form_layout-vertical',
      'ck-vertical-form',
    );

    this._linkOptionsDropdown();

    if (this.advancedLinkFields && this.advancedLinkFields.length) {
      this._advancedLinkFields();
    }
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
  _urlInputRefMatch(regEx) {
    return this._urlInputValue().match(regEx);
  }

  ////////////////////// Link Options Dropdown (link types) //////////////////////

  /**
   * Create a link type dropdown.
   */
  _linkOptionsDropdown() {
    const {formView} = this._linkUI;
    const {urlInputView} = formView;
    const {fieldView} = urlInputView;

    // don't save links of the types the field doesn't allow, such as an email address
    // when Email isn't allowed (CKEditor would add `mailto:` to it)
    // (existing links are left as they are, so their other properties can still be edited)
    formView._validators.push((form) => {
      if (form.url === (this.editor.commands.get('link').value ?? '')) {
        return;
      }
      const url = addLinkProtocolIfApplicable(
        form.url ?? '',
        this.editor.config.get('link.defaultProtocol'),
      );
      const scheme = url.match(/^([a-z][a-z\d+.-]*):/i)?.[1].toLowerCase();
      const type = scheme
        ? this.editor.config.get('disallowedLinkSchemes')[scheme]
        : undefined;
      if (type) {
        return Craft.t(
          'Links of type “{type}” aren’t allowed in this field.',
          {type},
          'ckeditor',
        );
      }
    });

    // dropdown for link type (asset, category, entry, link & anything else that was registered, like commerce products)
    this.linkTypeDropdownView = createDropdown(formView.locale);

    this.linkTypeDropdownView.buttonView.set({
      label: '',
      withText: true,
      isVisible: true,
    });

    this.linkTypeDropdownItemModels = Object.fromEntries(
      this._getLinkListItemDefinitions().map((item) => [item.handle, item]),
    );

    addListToDropdown(
      this.linkTypeDropdownView,
      new Collection([
        ...this._getLinkListItemDefinitions().map((item) => ({
          type: 'button',
          model: this.linkTypeDropdownItemModels[item.handle],
        })),
      ]),
    );

    // if the default URL field is empty, initialise showing link type form,
    // so that the linkTypeWrapperView gets initialised, and we can control the focus order from the beginning
    if (fieldView.isEmpty) {
      this._showLinkTypeForm('default');
    }

    // once something from the list is selected:
    this.linkTypeDropdownView.on('execute', (evt) => {
      this._selectLinkType(evt.source);
    });

    // react when the default URL field value changes
    // (CKEditor sets it when the form opens, and resets it when it closes)
    this.listenTo(fieldView, 'change:value', () => {
      // cleared when the form opens - wait for the actual value
      if (fieldView.value === null) {
        return;
      }

      // if it's a text link option (e.g. mailto:), select it and show the value without the prefix
      const {option, prefix, address} = this._parseTextLink(
        this._urlInputValue(),
      );
      this.textLinkOption = option;
      this.textLinkPrefix = prefix;
      if (option) {
        fieldView.element.value = address;
      }

      this._toggleLinkTypeDropdownView();
      const elementRefHandle = this._getLinkElementRefHandle();
      if (elementRefHandle) {
        this._showLinkTypeForm(
          this.linkTypeDropdownItemModels[elementRefHandle].linkOption,
        );
      } else {
        // if we don't have elementRefHandle and the input value is actually empty
        // default to showing the first option from the link type menu (e.g. Entry)
        // (unless it's a text link without an address, e.g. `mailto:`)
        if (!option && this._urlInputValue().length == 0) {
          this._selectLinkType(
            Object.values(this.linkTypeDropdownItemModels)[0],
          );
        } else {
          this._showLinkTypeForm('default');
        }
      }
    });

    // react when the default URL field value changes
    this.listenTo(fieldView, 'input', () => {
      this._toggleLinkTypeDropdownView();
    });

    // add the text link option's prefix back before CKEditor reads the input on submit,
    // so CKEditor doesn't add its own (e.g. the link.defaultProtocol config setting)
    // (CKEditor clears the input when the form closes)
    formView.on(
      'submit',
      () => {
        const value = this._urlInputValue().trim();
        if (!this.textLinkOption) {
          return;
        }

        // an empty address is only kept for a link that already had one (e.g. `mailto:`)
        const oldHref = this.editor.commands.get('link').value ?? '';
        const oldLink = this._parseTextLink(oldHref);
        if (
          value === '' &&
          (oldLink.option !== this.textLinkOption || oldLink.address !== '')
        ) {
          return;
        }

        // keep a prefix the author typed, or the one the link had
        const {option, prefix, address} = this._parseTextLink(value);
        const unprefixedValue =
          option === this.textLinkOption ? address : value;
        fieldView.element.value =
          (option === this.textLinkOption ? prefix : this._textLinkPrefix()) +
          unprefixedValue;

        // if there's no displayed text, or it's the old address without its prefix,
        // link the new value without its prefix (e.g. an email address)
        const {displayedTextInputView} = formView;
        const displayedText = displayedTextInputView.fieldView.element.value;
        if (
          displayedTextInputView.isEnabled &&
          (displayedText === '' ||
            (oldLink.option && displayedText === oldLink.address))
        ) {
          displayedTextInputView.fieldView.element.value = unprefixedValue;
        }
      },
      {priority: 'high'},
    );
  }

  /**
   * Get the refHandle from the URL field value.
   */
  _getLinkElementRefHandle() {
    let elementRefHandle = null;

    const match = this._urlInputValue().match(this.elementTypeRefHandleRE);

    if (match) {
      elementRefHandle = match[2];
      if (
        elementRefHandle &&
        typeof this.linkTypeDropdownItemModels[elementRefHandle] === 'undefined'
      ) {
        elementRefHandle = null;
      }
    }

    return elementRefHandle;
  }

  /**
   * Get element ID from the URL field value.
   */
  _getLinkElementId() {
    let elementId = null;

    const match = this._urlInputRefMatch(this.urlWithRefHandleRE);
    if (match) {
      elementId = match[4] ? parseInt(match[4], 10) : null;
    }

    return elementId;
  }

  /**
   * Get site ID from the URL field value.
   */
  _getLinkSiteId() {
    let siteId = null;

    const match = this._urlInputRefMatch(this.urlWithRefHandleRE);
    if (match) {
      siteId = match[5] ? parseInt(match[5], 10) : null;
    }

    return siteId;
  }

  /**
   * Toggle between element link and default URL link fields.
   */
  _toggleLinkTypeDropdownView() {
    let elementRefHandle = this._getLinkElementRefHandle();

    if (elementRefHandle) {
      this.linkTypeDropdownView.buttonView.set('isVisible', true);
      this._selectLinkTypeDropdownItem(elementRefHandle);
    } else {
      // otherwise select the text link option (e.g. Email), or URL
      this._selectLinkTypeDropdownItem(
        this.textLinkOption
          ? this._textLinkTypeHandle(this.textLinkOption)
          : 'default',
      );
    }
  }

  /**
   * Select link type from the dropdown.
   */
  _selectLinkTypeDropdownItem(elementRefHandle) {
    const itemModel = this.linkTypeDropdownItemModels[elementRefHandle];

    // update the button label
    const label = elementRefHandle
      ? Craft.t('{name}', {name: itemModel.label})
      : itemModel.label;
    this.linkTypeDropdownView.buttonView.set('label', label);

    // update the item states
    Object.values(this.linkTypeDropdownItemModels).forEach((model) => {
      model.set('isOn', model.handle === itemModel.handle);
    });
  }

  /**
   * Select a link type from the menu, and show its form.
   */
  _selectLinkType({linkOption, textLinkOption, handle}) {
    if (linkOption) {
      // an element type - show the modal
      // (put a text link's prefix back in the URL input, so it isn't lost if the URL is used, e.g. by URL Suffix)
      // (unless the author typed it, e.g. `mailto:anna@example.com`)
      const value = this._urlInputValue().trim();
      if (this.textLinkOption && value !== '') {
        const {option} = this._parseTextLink(value);
        this._linkUI.formView.urlInputView.fieldView.element.value =
          option === this.textLinkOption
            ? value
            : this._textLinkPrefix() + value;
      }
      this.textLinkOption = null;
      this._selectLinkTypeDropdownItem(linkOption.refHandle);
      this._showLinkTypeForm(linkOption);
    } else {
      // URL or a text link option (e.g. Email) - hide sites dropdown and show the URL input
      // (the menu hands back a copy of the option, so use ours - they're compared by identity)
      const selectedOption =
        this.textLinkOptions.find(
          (option) => option.id === textLinkOption?.id,
        ) ?? null;
      if (this.textLinkOption !== selectedOption) {
        this.textLinkPrefix = null;
      }
      this.textLinkOption = selectedOption;
      // hide the prefix again if the URL has this type's (e.g. after switching back from an element type)
      const {option, prefix, address} = this._parseTextLink(
        this._urlInputValue(),
      );
      if (option && option === this.textLinkOption) {
        this._linkUI.formView.urlInputView.fieldView.element.value = address;
        this.textLinkPrefix = prefix;
      }
      this._selectLinkTypeDropdownItem(handle);
      this._showLinkTypeForm('default');
    }
  }

  /**
   * Get the text link options (e.g. Email) from the linkOptions config.
   */
  _textLinkOptions() {
    return this.editor.config
      .get('linkOptions')
      .filter((option) => option.kind === 'text');
  }

  /**
   * Returns the text link option whose prefix the value starts with (in any case), that prefix,
   * and the value without that prefix.
   */
  _parseTextLink(value) {
    for (const option of this.textLinkOptions) {
      const prefix = option.prefixes.find((prefix) =>
        value.toLowerCase().startsWith(prefix.toLowerCase()),
      );
      if (prefix) {
        return {option, prefix, address: value.slice(prefix.length)};
      }
    }
    return {option: null, prefix: null, address: value};
  }

  /**
   * Returns whether a link target has been set: a URL, or the selected text link type
   * of the link being edited, which may not have an address (e.g. `mailto:`).
   */
  _hasLinkTarget() {
    if (this._urlInputValue().trim() !== '') {
      return true;
    }
    const {option} = this._parseTextLink(
      this.editor.commands.get('link').value ?? '',
    );
    return this.textLinkOption !== null && option === this.textLinkOption;
  }

  /**
   * Returns the prefix to add to the selected text link option's value:
   * the one the link had, or the option's first one for a new link.
   */
  _textLinkPrefix() {
    if (!this.textLinkOption) {
      return '';
    }
    return this.textLinkPrefix ?? this.textLinkOption.prefixes[0];
  }

  /**
   * Get the link type dropdown handle for a text link option.
   * (Prefixed so it can't clash with an element type's ref handle.)
   */
  _textLinkTypeHandle(textLinkOption) {
    return `text:${textLinkOption.id}`;
  }

  /**
   * Get a list of all the options that should be shown in the link type dropdown.
   */
  _getLinkListItemDefinitions() {
    // the field's link types in its order, then URL
    const itemDefinitions = this.editor.config
      .get('linkOptions')
      .filter((option) => ['element', 'text'].includes(option.kind))
      .map((option) =>
        option.kind === 'element'
          ? new ViewModel({
              label: option.label,
              handle: option.refHandle,
              linkOption: option,
              withText: true,
            })
          : new ViewModel({
              label: option.label,
              handle: this._textLinkTypeHandle(option),
              textLinkOption: option,
              withText: true,
            }),
      );

    itemDefinitions.push(
      new ViewModel({
        label: Craft.t('URL'),
        handle: 'default',
        withText: true,
      }),
    );

    return itemDefinitions;
  }

  /**
   * Place the link type fields in the form.
   */
  _showLinkTypeForm(linkOption) {
    const {formView} = this._linkUI;
    const {children} = formView;
    const {urlInputView} = formView;
    const {displayedTextInputView} = formView;

    // set focus on the "displayed text" input
    displayedTextInputView.focus();

    // a selection was made in the link type dropdown
    if (this.linkTypeWrapperView !== null) {
      // so we have to remove the previous link type form
      children.remove(this.linkTypeWrapperView);
    }

    // if default URL was selected, we need to give it extra classes
    if (linkOption === 'default') {
      this.elementInputView = urlInputView;
      urlInputView.fieldView.inputMode =
        this.textLinkOption?.inputAttributes?.inputmode ?? 'url';
      if (this.sitesView !== null) {
        if (this.sitesView?.siteDropdownView?.buttonView) {
          this.sitesView.siteDropdownView.buttonView.set('isVisible', false);
        }
      }
    } else {
      // otherwise we need to create the Element view,
      // which will be either the button to choose an element or an element card
      this.elementInputView = new CraftLinkElementView(formView.locale, {
        linkUi: this,
        linkOption: linkOption,
        value: this._urlInputValue(),
      });

      // start with a hidden sites dropdown - we only want to show it if an element is selected
      if (this.sitesView !== null) {
        if (this.sitesView?.siteDropdownView?.buttonView) {
          this.sitesView.siteDropdownView.buttonView.set('isVisible', false);
        }
      }
    }

    let linkTypeWrapperViewChildren = [
      this.linkTypeDropdownView,
      this.elementInputView,
    ];

    // only add sites dropdown if this is a multisite install and we haven't done so already
    if (Craft.cpConfig().get('isMultiSite') && this.sitesView == null) {
      this.sitesView = new CraftLinkSitesView(formView.locale, {
        linkUi: this,
        linkOption: linkOption,
      });
    }

    // if we have sitesView, add it to the view's children, ensuring it's always on a new line
    if (this.sitesView != null) {
      // force the sitesView to always be on the new line
      let breakItem = new View();
      breakItem.setTemplate({
        tag: 'span',
        attributes: {
          class: ['break'],
        },
      });

      linkTypeWrapperViewChildren.push(breakItem, this.sitesView);
    }

    // and now we can construct the container that has the link type dropdown and the corresponding input field
    this.linkTypeWrapperView = new View();
    this.linkTypeWrapperView.setTemplate({
      tag: 'div',
      children: linkTypeWrapperViewChildren,
      attributes: {
        class: [
          'ck',
          'ck-form__row',
          'ck-form__row_large-top-padding',
          'link-type-group',
          'flex',
        ],
      },
    });

    children.add(this.linkTypeWrapperView, 2);
  }

  /**
   * Show element selector modal for given element type (link option).
   */
  _showElementSelectorModal(linkOption, displayText) {
    const editor = this.editor;
    const model = editor.model;
    const selection = model.document.selection;
    const isCollapsed = selection.isCollapsed;
    const range = selection.getFirstRange();
    const currentLinkElement = this._linkUI._getSelectedLinkElement();

    const onCancel = () => {
      editor.editing.view.focus();
      if (!isCollapsed && range) {
        // Restore the previous range
        model.change((writer) => {
          writer.setSelection(range);
        });
      }
      this._linkUI._hideFakeVisualSelection();
    };

    // When there's no link under the selection, go straight to the editing UI.
    if (!currentLinkElement) {
      // Show visual selection on a text without a link when the contextual balloon is displayed.
      // See https://github.com/ckeditor/ckeditor5/issues/4721.
      this._linkUI._showFakeVisualSelection();
    }

    void Craft.createElementSelectorModal(linkOption.elementType, {
      storageKey: `ckeditor:${this.pluginName}:${linkOption.elementType}`,
      sources: linkOption.sources,
      criteria: linkOption.criteria,
      condition: linkOption.condition,
      defaultSiteId: editor.config.get('elementSiteId'),
      onSelect: (elements) => {
        if (elements.length) {
          const element = elements[0];
          // include the URL suffix, in case it was provided before the element was selected
          const urlSuffix =
            this.urlSuffixInputView?.fieldView.element.value.trim() ?? '';
          const url = `${element.url}${urlSuffix}#${linkOption.refHandle}:${element.id}@${element.siteId}`;
          editor.editing.view.focus();

          if ((!isCollapsed || currentLinkElement) && range) {
            // this is the path when modifying an existing link or adding one to a selected text
            // Restore the previous range
            model.change((writer) => {
              writer.setSelection(range);
            });
            const linkCommand = editor.commands.get('link');

            // get all the advanced link fields and pass them to the link command.
            // note: these are passed as the 4th argument, not the 2nd, because the 2nd
            // argument is reserved by CKEditor5's LinkCommand for manual decorator
            // states (an unrelated built-in feature) - see
            // CraftLinkEditing._adjustLinkCommand(), and
            // https://github.com/craftcms/ckeditor/issues/612 for more info
            let values = this._getAdvancedFieldValues();
            linkCommand.execute(url, {}, undefined, values);
          } else {
            // this is the path when adding a link without anything being pre-selected;
            // e.g. you only have a cursor flashing
            model.change((writer) => {
              // get all the advanced link fields and merge them into the attributes of
              // the text node we're about to insert. We apply these directly (instead
              // of going through linkCommand.execute()) because writer.insertText()
              // doesn't have an "extra attribute values" argument to pass them through -
              // see https://github.com/craftcms/ckeditor/issues/612 for more info
              let values = this._getAdvancedFieldValues();
              let attributes = {linkHref: url};

              this.conversionData.forEach((item) => {
                const value = resolveAdvancedFieldAttributeValue(
                  item,
                  values[item.model],
                );
                if (value !== undefined) {
                  attributes[item.model] = value;
                }
              });

              const text = displayText || element.label;

              writer.insertText(text, attributes, selection.getFirstPosition());

              if (range instanceof ModelRange) {
                try {
                  const newRange = range.clone();
                  newRange.end.path[1] += text.length;
                  writer.setSelection(newRange);
                } catch (e) {}
              }
            });
          }

          setTimeout(() => {
            // once element has been selected, keep showing the balloon, so content authors can e.g. change the selected site
            // copied from https://github.com/ckeditor/ckeditor5/blob/v45.0.0/packages/ckeditor5-link/src/linkui.ts#L965-L976
            this._linkUI._showUI(true);
            // end copied
          }, 100);
        } else {
          onCancel();
        }
      },
      onCancel: () => {
        onCancel();
      },
    }).then((modal) => {
      modal.on('close', () => modal.destroy());
    });
  }

  ////////////////////// Advanced Link Fields //////////////////////

  /**
   * Set up advanced link field.
   */
  _advancedLinkFields() {
    this._addAdvancedLinkFieldInputs();
    this._handleAdvancedLinkFieldsFormSubmit();
    this._trackAdvancedLinkFieldsValueChange();
  }

  /**
   * Create advanced link field inputs and add them to the link form view.
   */
  _addAdvancedLinkFieldInputs() {
    const linkCommand = this.editor.commands.get('link');
    const {formView} = this._linkUI;
    const {children} = formView;

    this.advancedView = new CraftLinkAdvancedView(formView.locale, {
      linkUi: this,
    });

    children.add(this.advancedView, 3);

    for (const advancedField of this.advancedLinkFields) {
      let attributeModel = advancedField.conversion?.model;
      if (attributeModel && typeof formView[attributeModel] === 'undefined') {
        if (advancedField.conversion.type === 'bool') {
          const switchButtonView = new SwitchButtonView();

          switchButtonView.set({
            withText: true,
            label: advancedField.label,
            isToggleable: true,
          });

          if (advancedField.tooltip) {
            switchButtonView.tooltip = advancedField.tooltip;
          }

          this.advancedView.advancedChildren.add(switchButtonView);

          formView[attributeModel] = switchButtonView;

          formView[attributeModel]
            .bind('isOn')
            .to(linkCommand, attributeModel, (commandValue) => {
              if (commandValue === undefined) {
                // set the initial toggle value to "off" after the page reload
                formView[attributeModel].element.value = '';
                return false;
              } else {
                // set the initial toggle value to "on" after the page reload
                formView[attributeModel].element.value =
                  advancedField.conversion.value;
                return true;
              }
            });

          // this makes the switch toggle
          switchButtonView.on('execute', () => {
            if (!switchButtonView.isOn) {
              switchButtonView.isOn = true;
              formView[attributeModel].element.value =
                advancedField.conversion.value;
            } else {
              switchButtonView.isOn = false;
              formView[attributeModel].element.value = '';
            }
          });
        } else {
          let labeledInputView = this._addLabeledField(advancedField);

          formView[attributeModel] = labeledInputView;

          formView[attributeModel].fieldView
            .bind('value')
            .to(linkCommand, attributeModel);

          formView[attributeModel].fieldView.element.value =
            linkCommand[attributeModel] || '';
        }
      } else if (advancedField.value === 'urlSuffix') {
        this.urlSuffixInputView = this._addLabeledField(advancedField);

        // when you focus out of the urlSuffix field, update the main URL input field value with urlSuffix
        this.listenTo(
          this.urlSuffixInputView.fieldView,
          'change:isFocused',
          (evt, name, value, oldValue) => {
            if (value !== oldValue && !value) {
              // if no link target has been set yet, don't write the suffix into the main URL field;
              // it'll get applied once the target is chosen
              if (!this._hasLinkTarget()) {
                return;
              }

              this._applyUrlSuffix(evt.source.element.value);
            }
          },
        );

        // update the URL Suffix form field when main URL field is loaded
        this.listenTo(formView.urlInputView.fieldView, 'change:value', (ev) => {
          this._toggleUrlSuffixInputView(
            this.urlSuffixInputView,
            ev.source.isEmpty,
          );
        });

        let urlWasEmptyOnFocus = false;
        // update the URL Suffix form field when main URL field is focused into and out of
        this.listenTo(
          formView.urlInputView.fieldView,
          'change:isFocused',
          (ev, name, isFocused) => {
            const urlIsEmpty = !this._hasLinkTarget();
            if (isFocused) {
              urlWasEmptyOnFocus = urlIsEmpty;
            }

            // don't clear the URL Suffix if it was provided before the URL
            if (urlIsEmpty) {
              return;
            }

            // if the URL was provided after the URL Suffix, apply the suffix to it
            const urlSuffix =
              this.urlSuffixInputView?.fieldView.element.value.trim();
            if (
              !isFocused &&
              urlWasEmptyOnFocus &&
              urlSuffix !== '' &&
              this._getUrlSuffix() === ''
            ) {
              this._applyUrlSuffix(urlSuffix);
              return;
            }

            this._toggleUrlSuffixInputView(
              this.urlSuffixInputView,
              ev.source.isEmpty,
            );
          },
        );
      }
    }
  }

  /**
   * Create a labeled field for given advanced field.
   */
  _addLabeledField(advancedField) {
    const {formView} = this._linkUI;

    // create an input text field with the name of advancedField and matching label
    let labeledInputView = new LabeledFieldView(
      formView.locale,
      createLabeledInputText,
    );
    labeledInputView.label = advancedField.label;
    if (advancedField.tooltip) {
      labeledInputView.infoText = advancedField.tooltip;
    }

    this.advancedView.advancedChildren.add(labeledInputView);

    return labeledInputView;
  }

  /**
   * Populate URL suffix advanced field with content.
   * e.g. if a query string was added directly to the default URL input field,
   * ensure the value is also showing in the URL Suffix advanced field.
   */
  _toggleUrlSuffixInputView(labeledInputView, isEmpty) {
    labeledInputView.fieldView.set(
      'value',
      isEmpty ? '' : this._getUrlSuffix(),
    );
  }

  /**
   * Get the URL field value without the {refTag} portion.
   */
  _getUrlWithoutRefTag() {
    const match = this._urlInputRefMatch(this.urlWithRefHandleRE);

    // match[1] is the whole URL that shows before the {refTag};
    // if no match found then it's a "regular" link, e.g. https://craftcms.com or a relative one e.g. /my-page
    return match ? match[1] : this._urlInputValue();
  }

  /**
   * Get the query params and anchor from the URL field value.
   */
  _getUrlSuffix() {
    const inputValue = this._getUrlWithoutRefTag();

    // check if it's a "valid" absolute URL, if yes - proceed as with the matches,
    // if not still extract query params and anchor
    try {
      let url = new URL(inputValue);

      return url.search + url.hash;
    } catch (e) {
      // it might be a relative URL (or a text link without its prefix, e.g. an email address),
      // and we still need to proceed - get everything from the first ? or #
      // (so later ones, e.g. in an SMS body, are kept)
      const start = inputValue.search(/[?#]/);
      return start === -1 ? '' : inputValue.slice(start);
    }
  }

  /**
   * Replace the query params and anchor in the URL field value with given URL suffix.
   */
  _applyUrlSuffix(urlSuffix) {
    const {formView} = this._linkUI;
    const inputValue = this._getUrlWithoutRefTag();
    let baseUrl;

    // check if it's a "valid" absolute URL, if yes - proceed as with the matches,
    // if not still extract query params and anchor
    try {
      let url = new URL(inputValue);
      baseUrl = inputValue.replace(url.hash, '').replace(url.search, '');
    } catch (e) {
      // it might be a relative URL (or a text link without its prefix, e.g. an email address),
      // and we still need to proceed - get the path as our baseUrl
      baseUrl = inputValue.split('#')[0].split('?')[0];
    }

    // trim both, so no whitespace ends up inside the URL
    const newUrl = this._urlInputValue().replace(
      inputValue,
      baseUrl.trim() + urlSuffix.trim(),
    );
    // restore the text link option's prefix, so it stays selected
    // (the change:value listener strips it from the input again)
    formView.urlInputView.fieldView.set(
      'value',
      this._textLinkPrefix() + newUrl,
    );
  }

  /**
   * When link form is submitted, pass the advanced field values the link command.
   */
  _handleAdvancedLinkFieldsFormSubmit() {
    const editor = this.editor;
    const linkCommand = editor.commands.get('link');
    const {formView} = this._linkUI;

    formView.on(
      'submit',
      () => {
        // if the form isn't valid, CKEditor5's own submit handler (registered at
        // normal priority, so it runs after this one) won't call linkCommand.execute()
        // at all. Bail out here too, so we don't leave a stale listener behind that
        // could end up applying these values to some later, unrelated execute() call.
        // see https://github.com/craftcms/ckeditor/issues/612 for more info
        if (!formView.isValid()) {
          return;
        }

        let values = this._getAdvancedFieldValues();

        linkCommand.once(
          'execute',
          (evt, args) => {
            // extra Craft attribute values always live at a fixed index (the 4th
            // argument) - see CraftLinkEditing._adjustLinkCommand() - regardless of
            // whether CKEditor5's own manualDecoratorIds/displayedText arguments were
            // passed, so merge into that slot rather than relying on args.length.
            args[3] = args[3] ? Object.assign(args[3], values) : values;
          },
          {priority: 'highest'},
        );
      },
      {priority: 'high'},
    );
  }

  /**
   * Update the link command when the advanced field value changes.
   */
  _trackAdvancedLinkFieldsValueChange() {
    const editor = this.editor;
    const linkCommand = editor.commands.get('link');
    const selection = editor.model.document.selection;

    this.conversionData.forEach((item) => {
      linkCommand.set(item.model, null);

      editor.model.document.on('change', () => {
        linkCommand[item.model] = selection.getAttribute(item.model);
      });
    });
  }

  /**
   * Get the values of all the advanced fields.
   */
  _getAdvancedFieldValues() {
    const {formView} = this._linkUI;
    let values = {};

    this.conversionData.forEach((field) => {
      let value = [];
      if (field.type === 'bool') {
        value[field.model] = formView[field.model].element.value;
      } else {
        value[field.model] = formView[field.model].fieldView.element.value;
      }
      Object.assign(values, value);
    });

    return values;
  }
}

/**
 * @link https://craftcms.com/
 * @copyright Copyright (c) Pixel & Tonic, Inc.
 * @license GPL-3.0-or-later
 */

export {default as CraftImageTextAlternativeUI} from './image/imagealt/imagetextalternativeui';
export {default as CraftImageInsertUI} from './image/imageinsert/imageinsertui';
export {default as ImageTransform} from './image/imagetransform';
export {default as ImageEditor} from './image/imageeditor';

import 'ckeditor5/ckeditor5.css';
import './ckeditor5-craftcms.css';
import CraftEntries from './entries/entries';
import CraftLink from './link/link';
import CKEditorInspector from '@ckeditor/ckeditor5-inspector';
import {ClassicEditor, Heading, SourceEditing} from 'ckeditor5';
import * as Craft from '@craftcms/cp';
import * as Garnish from '@craftcms/garnish';

export {CraftEntries};
export {CraftLink};

const trackChangesInSourceMode = function (editor) {
  const sourceEditing = editor.plugins.get(SourceEditing);
  const events = [
    'keypress',
    'keyup',
    'change',
    'focus',
    'blur',
    'click',
    'mousedown',
    'mouseup',
  ];
  let listeners = null;

  sourceEditing.on('change:isSourceEditingMode', () => {
    listeners?.abort();
    listeners = null;

    if (!sourceEditing.isSourceEditingMode) {
      return;
    }

    const container = editor.ui.view.element.querySelector(
      '.ck-source-editing-area',
    );

    if (!container) {
      return;
    }

    listeners = new AbortController();
    let content = container.getAttribute('data-value');

    for (const type of events) {
      container.addEventListener(
        type,
        () => {
          const value = container.getAttribute('data-value');
          if (content !== value) {
            content = value;
            editor.sourceElement.value = content;
          }
        },
        // Captured, since focus and blur don’t bubble out of the textarea.
        {capture: true, signal: listeners.signal},
      );
    }
  });
};

const headingShortcuts = function (editor, config) {
  if (config.heading !== undefined) {
    var headingOptions = config.heading.options;

    if (headingOptions.find((x) => x.view === 'h1') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+1', () =>
        editor.execute('heading', {value: 'heading1'}),
      );
    }

    if (headingOptions.find((x) => x.view === 'h2') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+2', () =>
        editor.execute('heading', {value: 'heading2'}),
      );
    }

    if (headingOptions.find((x) => x.view === 'h3') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+3', () =>
        editor.execute('heading', {value: 'heading3'}),
      );
    }

    if (headingOptions.find((x) => x.view === 'h4') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+4', () =>
        editor.execute('heading', {value: 'heading4'}),
      );
    }

    if (headingOptions.find((x) => x.view === 'h5') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+5', () =>
        editor.execute('heading', {value: 'heading5'}),
      );
    }

    if (headingOptions.find((x) => x.view === 'h6') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+6', () =>
        editor.execute('heading', {value: 'heading6'}),
      );
    }

    if (headingOptions.find((x) => x.model === 'paragraph') !== undefined) {
      editor.keystrokes.set('Ctrl+Alt+p', 'paragraph');
    }
  }
};

// Fullscreen mode covers the Preview, slideouts and modals, so Esc and Ctrl/Cmd+S
// (which can save and close them) shouldn't reach Garnish's UI layer manager.
const handleFullscreen = function (editor) {
  const command = editor.commands.get('toggleFullscreen');
  if (!command) {
    return;
  }

  const onKeydown = (ev) => {
    if (ev.keyCode === Garnish.ESC_KEY) {
      ev.stopPropagation();
    } else if (ev.keyCode === Garnish.S_KEY && Garnish.isCtrlKeyPressed(ev)) {
      // Also stop the browser's own "Save page" dialog
      ev.preventDefault();
      ev.stopPropagation();
    }
  };

  let controller = null;
  const stopGuarding = () => {
    controller?.abort();
    controller = null;
  };

  command.on('change:value', (evt, name, isOn) => {
    stopGuarding();
    if (!isOn) {
      return;
    }
    controller = new AbortController();
    // Balloons and forms (like the link form) render in the editor's body
    // collection, which stays outside the fullscreen wrapper.
    for (const element of [
      command.fullscreenHandler.getWrapper(),
      editor.ui.view.body.bodyCollectionContainer,
    ]) {
      element.addEventListener('keydown', onKeydown, {
        signal: controller.signal,
      });
    }
  });

  editor.on('destroy', stopGuarding);
};

/**
 * Handle cut, copy, paste, drag
 * Prevents pasting/dragging nested entries to another editor instance.
 * Duplicates nested entries on copy+paste
 *
 * @param editor
 */
const handleClipboard = function (editor, plugins) {
  let copyFromEditorId = null;
  const documentView = editor.editing.view.document;
  const clipboardPipelinePlugin = editor.plugins.get('ClipboardPipeline');

  // on cut/copy/drag start - get editor id
  // https://ckeditor.com/docs/ckeditor5/latest/framework/deep-dive/clipboard.html
  documentView.on('clipboardOutput', (event, data) => {
    // get the editor ID so that we can compare it on paste/drag stop
    copyFromEditorId = editor.id;
  });

  // https://ckeditor.com/docs/ckeditor5/latest/api/module_clipboard_clipboardpipeline-ClipboardPipeline.html
  // handle pasting/dragging nested elements
  documentView.on('clipboardInput', async (event, data) => {
    let pasteContent = data.dataTransfer.getData('text/html');

    // if it's not html content, abort and let the clipboard feature handle the input
    if (!pasteContent) {
      return;
    }

    // if what we're pasting contains nested element(s)
    if (pasteContent.includes('<craft-entry')) {
      if (data.method == 'drop' && copyFromEditorId === editor.id) {
        // if we're dragging AND it's the same editor instance - carry on
      }
      // if we're pasting or dragging to a different editor instance - maybe duplicate
      else if (
        data.method == 'paste' ||
        (data.method == 'drop' && copyFromEditorId !== editor.id)
      ) {
        let duplicatedContent = pasteContent;
        let errors = false;
        const targetSiteId = Craft.cpConfig().get('siteId');
        let ownerId = null;
        let layoutElementUid = null;
        const editorData = editor.getData();
        const matches = [
          ...pasteContent.matchAll(
            /data-entry-id="([0-9]+)[^>]*data-site-id="([0-9]+)/g,
          ),
        ];

        // Stop the event emitter from calling further callbacks for this event interaction
        // we need to get duplicates and update the content snippet that's being pasted in
        // before we can call further events
        event.stop();

        const owner = editor.config.get('craftOwner');

        // get the target owner ID, in case we're pasting to a different element all together,
        // making sure the owner is a draft first
        if (owner?.ownerId()) {
          ownerId = await owner.prepare();
        }
        ownerId ??= editor.config.get('nestedElementAttributes')?.ownerId;

        // get the target field id, in case we're pasting to a different field all together (not different instance, different field)
        layoutElementUid =
          editor.config.get('layoutElementUid') ??
          editor.ui.view.element.closest('craft-field')?.dataset.layoutElement;

        // for each nested entry ID we found
        for (let i = 0; i < matches.length; i++) {
          let entryId = null;
          if (matches[i][1]) {
            entryId = matches[i][1];
          }
          let sourceSiteId = null;
          if (matches[i][2]) {
            sourceSiteId = matches[i][2];
          }

          if (entryId !== null) {
            // check if we're copying to a different field and if this entry ID is in the field already
            const regex = new RegExp('data-entry-id="' + entryId + '"');
            // if we're pasting to the same editor instance and that entryId isn't in use there (cut & paste) - carry on
            if (copyFromEditorId === editor.id && !regex.test(editorData)) {
              // if it's not - carry on
            } else {
              // if it's a different editor instance or the entryId is already is use (copy & paste)
              // duplicate it and replace the string's ID with the new one

              let targetEntryTypeIds = null;
              if (copyFromEditorId !== editor.id) {
                if (!plugins.includes(CraftEntries)) {
                  // if we're pasting to a different editor instance and that instance doesn't have CraftEntries plugins - bail straight away
                  Craft.showError(
                    Craft.t(
                      'This field doesn’t allow nested entries.',
                      {},
                      'ckeditor',
                    ),
                  );
                  errors = true;
                } else {
                  targetEntryTypeIds = editor.config
                    .get('entryTypeOptions')
                    .map((option) => option['value']);
                }
              }

              await Craft.actionClient
                .post('ckeditor/ckeditor/duplicate-nested-entry', {
                  entryId: entryId,
                  targetSiteId: targetSiteId,
                  sourceSiteId: sourceSiteId,
                  targetEntryTypeIds: targetEntryTypeIds,
                  targetOwnerId: ownerId,
                  targetLayoutElementUid: layoutElementUid,
                })
                .then((response) => {
                  if (response.data.newEntryId) {
                    // pass the duplicate’s card HTML along, so it doesn’t have to be requested separately
                    // (`Craft.escapeHtml()` leaves quotes alone, so escape them too, for the attribute value)
                    const cardHtmlAttr = response.data.cardHtml
                      ? ' data-card-html="' +
                        Craft.escapeHtml(response.data.cardHtml).replace(
                          /"/g,
                          '&quot;',
                        ) +
                        '"'
                      : '';
                    duplicatedContent = duplicatedContent.replace(
                      'data-entry-id="' + entryId + '"',
                      'data-entry-id="' +
                        response.data.newEntryId +
                        '"' +
                        cardHtmlAttr,
                    );
                  }
                  if (response.data.newSiteId) {
                    duplicatedContent = duplicatedContent.replace(
                      'data-site-id="' + sourceSiteId + '"',
                      'data-site-id="' + response.data.newSiteId + '"',
                    );
                  }
                })
                .catch((e) => {
                  errors = true;
                  Craft.showError(e?.response?.data?.message);
                  console.error(e?.response?.data?.additionalMessage);
                });
            }
          }
        }

        // only update the data.content and fire further callbacks if we didn't encounter errors;
        if (!errors) {
          // data.content is what's passed down the chain to be pasted in
          data.content = editor.data.htmlProcessor.toView(duplicatedContent);
          // and now we can fire further callbacks for this event interaction
          clipboardPipelinePlugin.fire('inputTransformation', data);
        }
      }
    }
  });
};

export const create = async function (element, config) {
  if (typeof element === 'string') {
    element = document.querySelector(`#${element}`);
  }

  config.licenseKey = config.licenseKey || 'GPL';

  config.attachTo = element;
  const editor = await ClassicEditor.create(config);

  if (window.CKE_SHOW_INSPECTOR && Craft.cpConfig().get('userIsAdmin')) {
    CKEditorInspector.attach(editor);
  }

  // accessibility: https://github.com/craftcms/ckeditor/issues/74
  editor.editing.view.change((writer) => {
    const viewEditableRoot = editor.editing.view.document.getRoot();

    // adjust aria-label
    if (
      typeof config.accessibleFieldName != 'undefined' &&
      config.accessibleFieldName.length
    ) {
      let ariaLabel = viewEditableRoot.getAttribute('aria-label');
      writer.setAttribute(
        'aria-label',
        config.accessibleFieldName + ', ' + ariaLabel,
        viewEditableRoot,
      );
    }

    // adjust aria-describedby
    if (typeof config.describedBy != 'undefined' && config.describedBy.length) {
      writer.setAttribute(
        'aria-describedby',
        config.describedBy,
        viewEditableRoot,
      );
    }
  });

  editor.updateSourceElement();

  // Keep the source element updated with changes
  editor.model.document.on('change:data', () => {
    editor.updateSourceElement();
  });

  // Track changes in the source mode
  if (config.plugins.includes(SourceEditing)) {
    trackChangesInSourceMode(editor, SourceEditing);
  }

  // shortcuts for headings & paragraph
  if (config.plugins.includes(Heading)) {
    headingShortcuts(editor, config);
  }

  handleClipboard(editor, config.plugins);
  handleFullscreen(editor);

  return editor;
};

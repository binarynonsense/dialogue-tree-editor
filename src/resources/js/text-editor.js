/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Menu from "./menu.js";
import * as Modals from "./modals/modals.js";
import * as Blackboard from "./blackboard.js";
import * as Log from "./logger.js";

export function open(initialText, onSave, onCancel = null) {
  let editorElement = document.getElementById("text-editor-overlay");

  if (!editorElement) {
    editorElement = document.createElement("div");
    editorElement.id = "text-editor-overlay";
    document.body.appendChild(editorElement);
  }

  editorElement.className = "bb-overlay";

  editorElement.innerHTML = `
    <div id="text-editor-panel" class="bb-panel">
      <div class="bb-header">
        <h2><i class="fa-solid fa-pen-to-square"></i><span>Text Editor</span></h2>
        <button class="bb-close-btn" id="te-btn-close-x"><i class="fa-solid fa-xmark"></i></button>
      </div>
      
      <div class="te-content">
        <div class="te-editor-container">
          <div class="te-toolbar">
            <button type="button" class="te-tool-btn" id="te-btn-undo" title="Undo (Ctrl+Z)"><i class="fa-solid fa-arrow-rotate-left"></i></button>
            <button type="button" class="te-tool-btn" id="te-btn-redo" title="Redo (Ctrl+Y)"><i class="fa-solid fa-arrow-rotate-right"></i></button>
            <div class="te-divider"></div>
            <button type="button" class="te-tool-btn" id="te-btn-bold" title="Bold"><i class="fa-solid fa-bold"></i></button>
            <button type="button" class="te-tool-btn" id="te-btn-italic" title="Italic)"><i class="fa-solid fa-italic"></i></button>
            <select class="te-select-color" id="te-select-color">
              <option value="" disabled selected>Color</option>
              <option value="red">Red</option>
              <option value="blue">Blue</option>
              <option value="green">Green</option>
              <option value="yellow">Yellow</option>
            </select>
            <button type="button" class="te-tool-btn" id="te-btn-bb-id" title="Blackboard ID">ID</button>
          </div>
          <textarea class="te-textarea" id="te-textarea" placeholder="Enter dialogue text here..." spellcheck="false"></textarea>
        </div>
      </div>

      <div class="te-footer">
        <button class="bb-btn bb-btn-apply" id="te-btn-save">Apply Changes</button>
        <button class="bb-btn" id="te-btn-cancel">Cancel</button>
      </div>
    </div>
  `;

  const textarea = editorElement.querySelector("#te-textarea");
  const saveBtn = editorElement.querySelector("#te-btn-save");
  const cancelBtn = editorElement.querySelector("#te-btn-cancel");
  const closeXBtn = editorElement.querySelector("#te-btn-close-x");

  const undoBtn = editorElement.querySelector("#te-btn-undo");
  const redoBtn = editorElement.querySelector("#te-btn-redo");
  const boldBtn = editorElement.querySelector("#te-btn-bold");
  const italicBtn = editorElement.querySelector("#te-btn-italic");
  const colorSelect = editorElement.querySelector("#te-select-color");
  const blackboardIdBtn = editorElement.querySelector("#te-btn-bb-id");

  textarea.value = initialText || "";
  editorElement.style.display = "block";
  textarea.focus();

  let historyStack = [textarea.value];
  let historyIndex = 0;
  const MAX_HISTORY = 100;

  function updateHistoryButtons() {
    undoBtn.disabled = historyIndex <= 0;
    redoBtn.disabled = historyIndex >= historyStack.length - 1;
  }

  function pushState(newValue) {
    if (newValue === historyStack[historyIndex]) return;
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push(newValue);

    if (historyStack.length > MAX_HISTORY) {
      historyStack.shift();
    } else {
      historyIndex++;
    }

    updateHistoryButtons();
  }

  function executeUndo() {
    if (historyIndex > 0) {
      historyIndex--;
      textarea.value = historyStack[historyIndex];
      updateHistoryButtons();
    }
  }

  function executeRedo() {
    if (historyIndex < historyStack.length - 1) {
      historyIndex++;
      textarea.value = historyStack[historyIndex];
      updateHistoryButtons();
    }
  }

  updateHistoryButtons();

  textarea.addEventListener("input", () => {
    pushState(textarea.value);
  });

  ////

  function insertBlock(openTag, closeTag, content) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    const replacement = openTag + (content ?? selectedText) + closeTag;
    textarea.value =
      text.substring(0, start) + replacement + text.substring(end);
    textarea.selectionStart = start;
    textarea.selectionEnd = start + replacement.length;
    textarea.focus();
    pushState(textarea.value);
  }

  function insertText(content) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    textarea.value = text.substring(0, start) + content + text.substring(end);
    textarea.selectionStart = start + content.length;
    textarea.selectionEnd = start + content.length;
    textarea.focus();
    pushState(textarea.value);
  }

  ////

  undoBtn.addEventListener("click", executeUndo);
  redoBtn.addEventListener("click", executeRedo);
  boldBtn.addEventListener("click", () => insertBlock("<b>", "</b>"));
  italicBtn.addEventListener("click", () => insertBlock("<i>", "</i>"));

  colorSelect.addEventListener("change", (e) => {
    const color = e.target.value;
    if (!color) return;
    insertBlock(`<color=${color}>`, "</color>");
    colorSelect.value = "";
  });

  blackboardIdBtn.addEventListener("click", () => {
    Blackboard.open(Blackboard.Mode.SELECT_ID_FOR_TEXT, undefined, (bbData) => {
      if (bbData && bbData.id) {
        insertBlock("${", "}", bbData.id);
      }
    });
  });

  ////////////

  textarea.addEventListener("keydown", (e) => {
    const isMod = e.ctrlKey || e.metaKey;

    if (e.key === "Tab") {
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value =
        textarea.value.substring(0, start) +
        "\t" +
        textarea.value.substring(end);
      textarea.selectionStart = textarea.selectionEnd = start + 1;
      pushState(textarea.value);
    }
    if (isMod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveBtn.click();
    }
    // if (isMod && e.key.toLowerCase() === "b") {
    //   e.preventDefault();
    //   wrapSelection("[b]", "[/b]");
    // }
    // if (isMod && e.key.toLowerCase() === "i") {
    //   e.preventDefault();
    //   wrapSelection("[i]", "[/i]");
    // }
    if (isMod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) {
        executeRedo();
      } else {
        executeUndo();
      }
    }
    if (isMod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      executeRedo();
    }
  });

  function closeEditor() {
    editorElement.style.display = "none";
    editorElement.innerHTML = "";
    Menu.updateMenu();
  }

  async function handleCancel() {
    const hasChanges = textarea.value !== (initialText || "");
    if (hasChanges) {
      const choice = await new Promise((resolve) => {
        Modals.showInfoModal(
          Modals.Level.BLACKBOARD,
          "Unsaved Changes",
          "There are unsaved changes, are you sure you want to exit the editor?",
          "Yes",
          () => resolve("Yes"),
          "No",
          () => resolve("No"),
        );
      });
      if (choice === "No") {
        return;
      }
      //////
    }
    closeEditor();
    if (onCancel) onCancel();
  }

  saveBtn.addEventListener("click", () => {
    const textValue = textarea.value;
    closeEditor();
    if (onSave) onSave(textValue);
  });

  cancelBtn.addEventListener("click", handleCancel);
  closeXBtn.addEventListener("click", handleCancel);

  Menu.updateMenu();
}

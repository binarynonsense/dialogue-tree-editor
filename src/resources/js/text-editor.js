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

export function open(savedText, onSave, onCancel = null) {
  let container = document.getElementById("text-editor-overlay");
  if (!container) {
    container = document.createElement("div");
    container.id = "text-editor-overlay";
    document.body.appendChild(container);
  }
  container.className = "bb-overlay";
  container.innerHTML = `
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

  const textarea = container.querySelector("#te-textarea");
  const saveBtn = container.querySelector("#te-btn-save");
  const cancelBtn = container.querySelector("#te-btn-cancel");
  const closeXBtn = container.querySelector("#te-btn-close-x");
  //
  const undoBtn = container.querySelector("#te-btn-undo");
  const redoBtn = container.querySelector("#te-btn-redo");
  const boldBtn = container.querySelector("#te-btn-bold");
  const italicBtn = container.querySelector("#te-btn-italic");
  const colorSelect = container.querySelector("#te-select-color");
  const blackboardIdBtn = container.querySelector("#te-btn-bb-id");

  textarea.value = savedText || "";
  container.style.display = "block";
  textarea.focus();

  ////////////////////////////////////////

  let historyStack = [textarea.value];
  let historyIndex = 0;
  const maxHistorySize = 100;

  function updateHistoryButtons() {
    undoBtn.disabled = historyIndex <= 0;
    redoBtn.disabled = historyIndex >= historyStack.length - 1;
  }

  function pushState(newValue) {
    if (newValue === historyStack[historyIndex]) return;
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push(newValue);
    if (historyStack.length > maxHistorySize) {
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
      checkValues();
    }
  }

  function executeRedo() {
    if (historyIndex < historyStack.length - 1) {
      historyIndex++;
      textarea.value = historyStack[historyIndex];
      updateHistoryButtons();
      checkValues();
    }
  }

  ////////////////////////////////////////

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
    checkValues();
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
    checkValues();
  }

  ////////////////////////////////////////

  undoBtn.addEventListener("click", executeUndo);
  redoBtn.addEventListener("click", executeRedo);
  boldBtn.addEventListener("click", () => insertBlock("[b]", "[/b]"));
  italicBtn.addEventListener("click", () => insertBlock("[i]", "[/i]"));

  colorSelect.addEventListener("change", (e) => {
    const color = e.target.value;
    if (!color) return;
    insertBlock(`[color=${color}]`, "[/color]");
    colorSelect.value = "";
  });

  blackboardIdBtn.addEventListener("click", () => {
    Blackboard.open(Blackboard.Mode.SELECT_ID_FOR_TEXT, undefined, (bbData) => {
      if (bbData && bbData.id) {
        insertText(`[id=${bbData.id}]`);
      }
    });
  });

  saveBtn.addEventListener("click", () => {
    if (hasChanges()) {
      const textValue = textarea.value;
      savedText = textValue;
      // closeEditor();
      if (onSave) onSave(textValue);
      checkValues();
    }
  });

  cancelBtn.addEventListener("click", handleCancel);
  closeXBtn.addEventListener("click", handleCancel);

  ////////////

  textarea.addEventListener("input", () => {
    pushState(textarea.value);
    checkValues();
  });

  textarea.addEventListener("keydown", (event) => {
    const isCtrlDown = event.ctrlKey;
    if (event.key === "Tab") {
      event.preventDefault();
      insertText("\t");
    }
    if (isCtrlDown && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveBtn.click();
    }
    if (isCtrlDown && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) {
        executeRedo();
      } else {
        executeUndo();
      }
    }
    if (isCtrlDown && event.key.toLowerCase() === "y") {
      event.preventDefault();
      executeRedo();
    }
  });

  ////////////////////////////////////////

  function closeEditor() {
    container.style.display = "none";
    container.innerHTML = "";
    Menu.updateMenu();
  }

  async function handleCancel() {
    if (hasChanges()) {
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
    }
    closeEditor();
    if (onCancel) onCancel();
  }

  function hasChanges() {
    return textarea.value !== (savedText || "");
  }

  function checkValues() {
    if (hasChanges()) {
      saveBtn.disabled = false;
    } else {
      saveBtn.disabled = true;
    }
  }

  ////////////////////////////////////////

  updateHistoryButtons();
  checkValues();
  Menu.updateMenu();
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal, Level } from "./modals.js";

export async function showExportProjectModal(
  startingPath,
  dialogueList,
  onClick,
  canCancel = true,
) {
  const level = Level.NODE_VIEW;
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.id = "export-project-modal";

  const window = document.createElement("div");
  window.className = "modal-container";
  window.innerHTML = `
        <div class="modal-title">Export Project</div>
        <div class="modal-subtitle">Configure the export settings and destination folder.</div>
        
        <div class="modal-field">
            <label>Output Folder</label>
            <div class="modal-row">
                <input type="text" id="output-path" readonly placeholder="No folder selected..." />
                <button type="button" id="btn-browse">Browse...</button>
            </div>
        </div>

        <div class="modal-field">
            <label>Add .json extension</label>
            <input type="checkbox" id="add-json-ext" checked style="cursor: pointer;" />
        </div>

        <div class="modal-field">
            <label>Export Project Blackboard</label>
            <input type="checkbox" id="export-blackboard" checked style="cursor: pointer;" />
        </div>

        <div class="modal-field">
            <label>Export Trees</label>
            <select id="export-dialogues">
                <option value="none">None</option>
                <option value="all" selected>All</option>
                <option value="current" selected>Current one</option>
                <option value="selected">Choose from list</option>
            </select>
            <div id="export-dialogues-list"></div>
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-export" class="modal-btn-primary" disabled>Export</button>
            ${canCancel ? `<button type="button" id="btn-cancel" class="modal-btn-cancel">Cancel</button>` : ""}
        </div>
    `;

  modal.appendChild(window);
  document.body.appendChild(modal);

  const pathInput = window.querySelector("#output-path");
  const browseBtn = window.querySelector("#btn-browse");
  const exportBtn = window.querySelector("#btn-export");
  const cancelBtn = window.querySelector("#btn-cancel");
  const jsonExtCheckbox = window.querySelector("#add-json-ext");
  const blackboardCheckbox = window.querySelector("#export-blackboard");
  const dialoguesSelect = window.querySelector("#export-dialogues");

  const dialoguesListDiv = document.querySelector("#export-dialogues-list");
  dialoguesListDiv.appendChild(buildDialoguesList(dialogueList));

  ////

  let selectedPath = "";

  if (startingPath) {
    setPath(startingPath);
  }

  browseBtn.addEventListener("click", async () => {
    try {
      let folderPath = await Neutralino.os.showFolderDialog(
        "Select Output Folder",
      );
      if (!folderPath) return;
      setPath(folderPath);
    } catch (error) {
      Log.error("[Modals] Failed to open folder dialog:", error);
    }
  });

  dialoguesSelect.addEventListener("change", async () => {
    checkValues();
  });

  exportBtn.addEventListener("click", () => {
    const result = {
      folderPath: selectedPath,
      addJsonExtension: jsonExtCheckbox.checked,
      exportBlackboard: blackboardCheckbox.checked,
      exportDialogues: dialoguesSelect.value,
      exportSelectedNames: Array.from(
        dialoguesListDiv.querySelectorAll(
          ".modal-dialogues-list-checkbox:checked",
        ),
        (checkbox) => dialogueList[Number(checkbox.dataset.index)],
      ),
    };
    closeModal(modal, level);
    onClick(result);
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      closeModal(modal, level);
    });
  }

  function setPath(folderPath) {
    selectedPath = folderPath;
    pathInput.value = folderPath;
    pathInput.title = folderPath;

    if (folderPath) {
      exportBtn.disabled = false;
    } else {
      exportBtn.disabled = true;
    }
  }

  function checkValues() {
    dialoguesListDiv.classList.toggle(
      "display-none",
      dialoguesSelect.value !== "selected",
    );
  }

  checkValues();
  openModal(modal, level);
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function buildDialoguesList(dialoguesList) {
  const listWrapper = document.createElement("div");
  listWrapper.className = "modal-dialogues-list";

  dialoguesList.forEach((name, index) => {
    const row = document.createElement("div");
    row.className = "modal-dialogues-list-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "modal-dialogues-list-checkbox";
    checkbox.dataset.index = index;

    const text = document.createElement("span");
    text.className = "modal-dialogues-list-name";
    text.textContent = name;

    row.append(checkbox, text);
    listWrapper.appendChild(row);
  });

  return listWrapper;
}

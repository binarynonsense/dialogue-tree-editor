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
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                <input type="checkbox" id="export-blackboard" checked style="cursor: pointer;" />
                Export Project Blackboard
            </label>
        </div>

        <div class="modal-field">
            <label for="export-dialogues">Export Dialogues</label>
            <select id="export-dialogues">
                <option value="none">None</option>
                <option value="all" selected>All</option>
                <option value="current">Only current one</option>
            </select>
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
  const blackboardCheckbox = window.querySelector("#export-blackboard");
  const dialoguesSelect = window.querySelector("#export-dialogues");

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

  exportBtn.addEventListener("click", () => {
    const result = {
      folderPath: selectedPath,
      exportBlackboard: blackboardCheckbox.checked,
      exportDialogues: dialoguesSelect.value,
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

  openModal(modal, level);
}

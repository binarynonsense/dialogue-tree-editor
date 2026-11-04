/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Path from "../path-utils.js";
import * as Log from "../logger.js";

import { closeModal, openModal, Level } from "./modals.js";

export async function showSelectProjectModal(
  startingPath,
  loadProjectConfig,
  onClick,
  canCancel,
) {
  const level = Level.NODE_VIEW;
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.id = "select-project-modal";
  const window = document.createElement("div");
  window.className = "modal-container";
  window.innerHTML = `
        <div class="modal-title">Select a Project</div>
        <div class="modal-subtitle">Select an existing project's folder to open it or a new one to create it.</div>
        
        <div class="modal-field">
            <label>Project Folder</label>
            <div class="modal-row">
                <input type="text" id="project-path" placeholder="No folder selected..." disabled />
                <button type="button" id="btn-browse">Browse...</button>
            </div>
        </div>

        <div class="modal-field modal-faded" id="name-field-container">
            <label>Project Name</label>
            <input type="text" id="project-name" placeholder="Choose a name..." disabled />
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-action" class="modal-btn-primary"></button>
            ${canCancel ? `<button type="button" id="btn-cancel" class="modal-btn-cancel">Cancel</button>` : ""}
        </div>
    `;
  modal.appendChild(window);
  document.body.appendChild(modal);

  const pathInput = window.querySelector("#project-path");
  const nameFieldContainer = window.querySelector("#name-field-container");
  const nameInput = window.querySelector("#project-name");
  const browseBtn = window.querySelector("#btn-browse");
  const actionBtn = window.querySelector("#btn-action");
  const cancelBtn = window.querySelector("#btn-cancel");

  let selectedPath = "";
  let projectConfig = null;
  actionBtn.textContent = "Create Project";
  actionBtn.disabled = true;

  if (startingPath) setPath(startingPath, !canCancel);

  browseBtn.addEventListener("click", async () => {
    try {
      let folderPath = await Neutralino.os.showFolderDialog(
        "Select Project Folder",
      );
      if (!folderPath) return;
      await setPath(folderPath);
    } catch (error) {
      Log.error("[Modals] Failed to open folder dialog:", error);
    }
  });

  actionBtn.addEventListener("click", () => {
    const folderPath = selectedPath;
    const projectName = nameInput.value.trim();
    const result = { folderPath, projectName };
    closeModal(modal, level);
    onClick(result);
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      closeModal(modal, level);
    });
  }

  async function setPath(folderPath, onlyAllowFolderWithData) {
    Log.test(folderPath);
    selectedPath = folderPath;
    pathInput.value = folderPath;
    pathInput.title = folderPath;
    nameFieldContainer.classList.remove("modal-faded");

    projectConfig = await loadProjectConfig(selectedPath);

    actionBtn.disabled = false;
    if (projectConfig) {
      nameInput.value = projectConfig.name ?? Path.basename(selectedPath);
      nameInput.disabled = true;
      actionBtn.textContent = "Open Project";
      actionBtn.className = "modal-btn-primary";
    } else {
      nameInput.value = "New Project";
      nameInput.disabled = false;
      actionBtn.textContent = "Create Project";
      actionBtn.className = "modal-btn-success";
      if (onlyAllowFolderWithData) {
        selectedPath = "";
        actionBtn.disabled = true;
        nameInput.value = "";
        nameInput.disabled = true;
      }
      pathInput.value = selectedPath;
      pathInput.title = selectedPath;
      Log.test(nameInput.disabled);
    }
  }

  openModal(modal, level);
}

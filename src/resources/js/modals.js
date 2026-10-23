/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Menu from "./menu.js";
import * as Path from "./path-utils.js";
import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function initModalCommon() {
  Menu.updateMenu();
}

function destroyModal(rootElement) {
  rootElement.remove();
  Menu.updateMenu();
}

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function showSelectProjectModal(
  startingPath,
  loadProjectConfig,
  onClick,
  canCancel,
) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "select-project-modal";
  const modal = document.createElement("div");
  modal.className = "modal-container";
  modal.innerHTML = `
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
            <label for="project-name">Project Name</label>
            <input type="text" id="project-name" placeholder="Choose a name..." disabled />
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-action" class="modal-btn-primary" style="display: none;"></button>
            ${canCancel ? `<button type="button" id="btn-cancel" class="modal-btn-cancel">Cancel</button>` : ""}
        </div>
    `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  initModalCommon();

  const pathInput = modal.querySelector("#project-path");
  const nameFieldContainer = modal.querySelector("#name-field-container");
  const nameInput = modal.querySelector("#project-name");
  const browseBtn = modal.querySelector("#btn-browse");
  const actionBtn = modal.querySelector("#btn-action");
  const cancelBtn = modal.querySelector("#btn-cancel");

  let selectedPath = "";
  let projectConfig = null;

  if (startingPath) setPath(startingPath);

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
    destroyModal(overlay);
    onClick(result);
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      destroyModal(overlay);
    });
  }

  async function setPath(folderPath) {
    selectedPath = folderPath;
    pathInput.value = folderPath;
    pathInput.title = folderPath;
    nameFieldContainer.classList.remove("modal-faded");

    projectConfig = await loadProjectConfig(selectedPath);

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
    }
    actionBtn.style.display = "block";
  }
}

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function showDialogueNameModal(dialogueInfo, onClick, canCancel) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "create-dialogue-modal";
  const modal = document.createElement("div");
  modal.className = "modal-container";
  modal.innerHTML = `
        <div class="modal-title">${dialogueInfo ? "Rename Dialogue" : "Create Dialogue"}</div>

        <div class="modal-field">
            <label for="dialogue-name">Dialogue Name</label>
            <input type="text" id="modal-dialogue-name-input" placeholder="Choose a name..." ${dialogueInfo?.name ? `value="` + dialogueInfo.name + `" ` : ``}/>
        </div>

        <div class="modal-field">
            <label>File Name</label>
            <div class="modal-row">
                <input type="text" id="modal-file-name-input" placeholder="Choose a file name..." ${dialogueInfo?.id ? `value="` + dialogueInfo.id + `" ` : ``}/>
                <span>.dia</span>
            </div>
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-action" class="modal-btn-primary">${dialogueInfo ? "Rename Dialogue" : "Create Dialogue"}</button>
            ${canCancel ? `<button type="button" id="btn-cancel" class="modal-btn-cancel">Cancel</button>` : ""}
        </div>
    `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  initModalCommon();

  const nameInput = modal.querySelector("#modal-dialogue-name-input");
  const fileNameInput = modal.querySelector("#modal-file-name-input");
  const actionBtn = modal.querySelector("#btn-action");
  const cancelBtn = modal.querySelector("#btn-cancel");

  function checkValid() {
    if (nameInput.value === "" || fileNameInput.value === "") {
      actionBtn.disabled = true;
    } else {
      actionBtn.disabled = false;
    }
  }

  checkValid();

  nameInput.addEventListener("input", (event) => {
    checkValid();
  });

  fileNameInput.addEventListener("input", (event) => {
    let sanitizedValue = event.target.value.replace(
      /[\\/:*?"<>|\x00-\x1F]/g,
      "",
    );
    // don't allow starting dot or space
    sanitizedValue = sanitizedValue.replace(/^[.\s]+/g, "");
    event.target.value = sanitizedValue;
    checkValid();
  });

  actionBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    const fileName = fileNameInput.value.trim();
    const result = { name, fileName };
    if (await onClick(result)) {
      destroyModal(overlay);
    } else {
      // TODO
    }
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      destroyModal(overlay);
    });
  }
}

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function showEditText(
  titleLabelText,
  inputLabelText,
  currentValue,
  onConfirm,
) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";

  const modal = document.createElement("div");
  modal.className = "modal-container";

  modal.innerHTML = `
        <div class="modal-title">${titleLabelText}</div>
        
        <div class="modal-field">
            <label for="edit-input-field">${inputLabelText}</label>
            <input type="text" id="edit-input-field" value="${currentValue}" autocomplete="off" />
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-edit-ok" class="modal-btn-primary">OK</button>
            <button type="button" id="btn-edit-cancel">Cancel</button>            
        </div>
    `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  initModalCommon();

  const inputField = modal.querySelector("#edit-input-field");
  const cancelBtn = modal.querySelector("#btn-edit-cancel");
  const okBtn = modal.querySelector("#btn-edit-ok");

  inputField.focus();
  inputField.select();

  const validateInput = () => {
    const isValid = inputField.value.trim().length > 0;
    okBtn.disabled = !isValid;
  };

  validateInput();

  inputField.addEventListener("input", validateInput);

  cancelBtn.addEventListener("click", () => {
    destroyModal(overlay);
  });

  okBtn.addEventListener("click", () => {
    if (okBtn.disabled) return;
    const finalValue = inputField.value.trim();
    if (typeof onConfirm === "function") {
      onConfirm(finalValue);
    }
    destroyModal(overlay);
  });
}

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function showExportProjectModal(
  startingPath,
  onClick,
  canCancel = true,
) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "export-project-modal";

  const modal = document.createElement("div");
  modal.className = "modal-container";
  modal.innerHTML = `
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

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  initModalCommon();

  const pathInput = modal.querySelector("#output-path");
  const browseBtn = modal.querySelector("#btn-browse");
  const exportBtn = modal.querySelector("#btn-export");
  const cancelBtn = modal.querySelector("#btn-cancel");
  const blackboardCheckbox = modal.querySelector("#export-blackboard");
  const dialoguesSelect = modal.querySelector("#export-dialogues");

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
    destroyModal(overlay);
    onClick(result);
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      destroyModal(overlay);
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
}

//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

// function showConfirmModal(title, message, onConfirm) {
//   const overlay = document.createElement("div");
//   overlay.className = "modal-overlay";

//   const modal = document.createElement("div");
//   modal.className = "modal-container";

//   modal.innerHTML = `
//         <div class="modal-title modal-text-danger">${title}</div>

//         <div class="modal-message">
//             <p>${message}</p>
//         </div>

//         <div class="modal-actions">
//             <button type="button" id="btn-confirm-cancel">Cancel</button>
//             <button type="button" id="btn-confirm-ok" class="modal-btn-danger">Confirm</button>
//         </div>
//     `;

//   overlay.appendChild(modal);
//   document.body.appendChild(overlay);

//   initModalCommon();

//   const cancelBtn = modal.querySelector("#btn-confirm-cancel");
//   const okBtn = modal.querySelector("#btn-confirm-ok");

//   okBtn.focus();

//   cancelBtn.addEventListener("click", destroyUI);

//   okBtn.addEventListener("click", () => {
//     if (typeof onConfirm === "function") {
//       onConfirm();
//     }
//     destroyModal(overlay);
//   });
// }

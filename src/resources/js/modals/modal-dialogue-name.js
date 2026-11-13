/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Workspace from "../workspace.js";
import * as Log from "../logger.js";

import { openModal, closeModal, Level, showInfoModal } from "./modals.js";

export async function showDialogueNameModal(
  projectPath,
  dialogueInfo,
  onClick,
  canCancel,
) {
  let titleText = "Create Dialogue";
  let actionButtonText = "Create";
  if (dialogueInfo) {
    if (dialogueInfo.isDuplicate) {
      titleText = "Duplicate Dialogue";
      actionButtonText = "Create";
    } else if (dialogueInfo.isSaveAs) {
      titleText = "Save Dialogue As";
      actionButtonText = "Save";
    } else {
      titleText = "Rename Dialogue";
      actionButtonText = "Rename";
    }
  }
  ////
  const level = Level.NODE_VIEW;
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.id = "create-dialogue-modal";
  const window = document.createElement("div");
  window.className = "modal-container";
  window.innerHTML = `
        <div class="modal-title">${titleText}</div>

        <div class="modal-field">
            <label>Dialogue Name</label>
            <input type="text" id="modal-dialogue-name-input" placeholder="Choose a name..." ${dialogueInfo?.name ? `value="` + dialogueInfo.name + `" ` : ``}/>
        </div>

        <div class="modal-field">
            <label>File Name</label>
            <div class="modal-row">
                <input type="text" id="modal-file-name-input" placeholder="Choose a file name..." ${dialogueInfo?.id ? `value="` + dialogueInfo.id + `" ` : ``}/>
                <span>.dia</span>
            </div>
        </div>

        <div class="modal-field">
            <label>Tree Template</label>
            <select id="modal-template-select">
              <option value="0">Default</option>
              <option value="1">Example 1</option>
            </select>
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-action" class="modal-btn-primary">${actionButtonText}</button>
            ${canCancel ? `<button type="button" id="btn-cancel" class="modal-btn-cancel">Cancel</button>` : ""}
        </div>
    `;
  modal.appendChild(window);
  document.body.appendChild(modal);

  const nameInput = window.querySelector("#modal-dialogue-name-input");
  const fileNameInput = window.querySelector("#modal-file-name-input");
  const templateSelect = window.querySelector("#modal-template-select");
  const actionBtn = window.querySelector("#btn-action");
  const cancelBtn = window.querySelector("#btn-cancel");

  if (dialogueInfo) templateSelect.parentElement.classList.add("display-none");

  async function checkValid() {
    if (nameInput.value === "" || fileNameInput.value === "") {
      actionBtn.disabled = true;
    } else {
      actionBtn.disabled = false;
      if (dialogueInfo && !dialogueInfo.isDuplicate) {
        // rename or saveas
        if (
          (!dialogueInfo.isSaveAs &&
            fileNameInput.value === dialogueInfo.id &&
            nameInput.value === dialogueInfo.name) ||
          (fileNameInput.value != dialogueInfo.id &&
            (await Workspace.dialogueFileExists(
              projectPath,
              fileNameInput.value,
            )))
        ) {
          actionBtn.disabled = true;
        }
      } else {
        if (
          await Workspace.dialogueFileExists(projectPath, fileNameInput.value)
        ) {
          actionBtn.disabled = true;
        }
      }
    }
  }

  await checkValid();

  nameInput.addEventListener("input", async (event) => {
    await checkValid();
  });

  fileNameInput.addEventListener("input", async (event) => {
    let sanitizedValue = event.target.value.replace(
      /[\\/:*?"<>|\x00-\x1F]/g,
      "",
    );
    // don't allow starting dot or space
    sanitizedValue = sanitizedValue.replace(/^[.\s]+/g, "");
    event.target.value = sanitizedValue;
    await checkValid();
  });

  actionBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    const fileName = fileNameInput.value.trim();
    const template = templateSelect.value;
    const result = { name, fileName, template };
    if (await onClick(result)) {
      closeModal(modal, level);
    } else {
      closeModal(modal, level);
      showInfoModal(
        level,
        "Error",
        "Couldn't rename the dialogue's file.",
        "OK",
      );
    }
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      closeModal(modal, level);
    });
  }

  openModal(modal, level);
}

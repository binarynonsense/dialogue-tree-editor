/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal, Level } from "./modals.js";

export function showEditText(
  titleLabelText,
  inputLabelText,
  currentValue,
  onConfirm,
) {
  const level = Level.NODE_VIEW;
  const modal = document.createElement("div");
  modal.className = "modal-overlay";

  const window = document.createElement("div");
  window.className = "modal-container";

  window.innerHTML = `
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

  modal.appendChild(window);
  document.body.appendChild(modal);

  const inputField = window.querySelector("#edit-input-field");
  const cancelBtn = window.querySelector("#btn-edit-cancel");
  const okBtn = window.querySelector("#btn-edit-ok");

  inputField.focus();
  inputField.select();

  const validateInput = () => {
    const isValid = inputField.value.trim().length > 0;
    okBtn.disabled = !isValid;
  };

  validateInput();

  inputField.addEventListener("input", validateInput);

  cancelBtn.addEventListener("click", () => {
    closeModal(modal, level);
  });

  okBtn.addEventListener("click", () => {
    if (okBtn.disabled) return;
    const finalValue = inputField.value.trim();
    if (typeof onConfirm === "function") {
      onConfirm(finalValue);
    }
    closeModal(modal, level);
  });

  openModal(modal, level);
}

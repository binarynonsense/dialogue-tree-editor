/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal } from "./modals.js";

export function showEditText(
  level,
  titleText,
  inputLabelText,
  currentValue,
  messageText,
  onConfirm,
  onValidateInput,
) {
  const modal = document.createElement("div");
  modal.className = "modal-overlay";

  const window = document.createElement("div");
  window.className = "modal-container";

  if (messageText) messageText = messageText.replace(/\n/g, "<br>");

  window.innerHTML = `
        <div class="modal-title">${titleText}</div>
        
        <div class="modal-field">
            <label>${inputLabelText}</label>
            <input type="text" id="edit-input-field" value="${currentValue}" autocomplete="off" />
        </div>

        ${
          messageText
            ? `
        <div class="modal-message">
            <p>${messageText}</p>
        </div>`
            : ""
        }        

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
    let isValid = true;
    if (typeof onValidateInput === "function") {
      isValid = onValidateInput(inputField);
    } else {
      isValid = inputField.value.trim().length > 0;
    }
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

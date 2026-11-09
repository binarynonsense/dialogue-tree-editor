/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal } from "./modals.js";

export function showMenuModal(level, titleText, subtitleText, buttons = []) {
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.id = "menu-modal";
  const window = document.createElement("div");
  window.className = "modal-container";
  window.innerHTML = `
        <div class="modal-title">${titleText}</div>
        ${
          subtitleText
            ? `<div class="modal-subtitle">
            <p>${subtitleText}</p>
        </div>`
            : ""
        }
        <div class="modal-menu-buttons">       
        </div>
    `;
  //${button3Text ? `<button type="button" id="btn-3">${button3Text}</button>` : ""}
  modal.appendChild(window);
  //
  const buttonsParent = modal.querySelector(".modal-menu-buttons");
  buttons.forEach((data) => {
    // TODO: check if array and has at least text?
    const button = document.createElement("button");
    button.textContent = data.text;
    button.addEventListener("click", () => {
      if (typeof data.callback === "function") {
        data.callback();
      }
      closeModal(modal, level);
    });
    if (data.disabled) {
      button.disabled = true;
    }
    buttonsParent.appendChild(button);
  });
  //
  document.body.appendChild(modal);

  openModal(modal, level);
}

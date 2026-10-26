/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal } from "./modals.js";

export function showInfoModal(
  level,
  titleText,
  messageText,
  button1Text,
  button1Callback,
  button2Text,
  button2Callback,
  button3Text,
  button3Callback,
) {
  const modal = document.createElement("div");
  modal.className = "modal-overlay";

  const window = document.createElement("div");
  window.className = "modal-container";

  if (messageText) messageText = messageText.replace(/\n/g, "<br>");

  window.innerHTML = `
        <div class="modal-title">${titleText}</div>

        <div class="modal-message">
            <p>${messageText}</p>
        </div>

        <div class="modal-actions">
            ${button1Text ? `<button type="button" id="btn-1">${button1Text}</button>` : ""}
            ${button2Text ? `<button type="button" id="btn-2">${button2Text}</button>` : ""}
            ${button3Text ? `<button type="button" id="btn-3">${button3Text}</button>` : ""}              
        </div>
    `;

  modal.appendChild(window);
  document.body.appendChild(modal);

  const button1 = window.querySelector("#btn-1");
  if (button1) {
    button1.addEventListener("click", () => {
      if (typeof button1Callback === "function") {
        button1Callback();
      }
      closeModal(modal, level);
    });
    button1.focus();
  }

  const button2 = window.querySelector("#btn-2");
  if (button2) {
    button2.addEventListener("click", () => {
      if (typeof button2Callback === "function") {
        button2Callback();
      }
      closeModal(modal, level);
    });
    button2.focus();
  }

  const button3 = window.querySelector("#btn-3");
  if (button3) {
    button3.addEventListener("click", () => {
      if (typeof button3Callback === "function") {
        button3Callback();
      }
      closeModal(modal, level);
    });
    button3.focus();
  }

  openModal(modal, level);
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "../logger.js";

import { openModal, closeModal, Level } from "./modals.js";

export function showLicensesModal(licenses) {
  const level = Level.APP;

  const modal = document.createElement("div");
  modal.className = "modal-overlay";

  const window = document.createElement("div");
  window.className = "modal-container";

  let content = "";
  licenses.forEach((license, index) => {
    content += `
    <div class="modal-licenses-section">
        <div class="modal-licenses-section-title">
        ${license.name}
        </div>
        <div class="modal-licenses-section-text">
        ${license.text}
        </div>        
    </div>
    ${
      index < licenses.length - 1
        ? `
    <div class="modal-licenses-section-separator"></div>`
        : ""
    }
    `;
  });

  window.innerHTML = `
        <div class="modal-title">Licenses</div>

        <div class="modal-licenses">
            ${content}
        </div>

        <div class="modal-actions">
            <button type="button" id="btn-1">OK</button>             
        </div>
    `;

  modal.appendChild(window);
  document.body.appendChild(modal);

  const button1 = window.querySelector("#btn-1");
  button1.addEventListener("click", () => {
    closeModal(modal, level);
  });

  openModal(modal, level);
}

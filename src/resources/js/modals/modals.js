/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Menu from "../menu.js";
import * as Log from "../logger.js";

// CUSTOM
export * from "./modal-select-project.js";
export * from "./modal-dialogue-name.js";
export * from "./modal-edit-text.js";
export * from "./modal-export-project.js";
export * from "./modal-licenses.js";
// GENERIC
export * from "./modal-info.js";
export * from "./modal-menu.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export const Level = {
  APP: "app",
  BLACKBOARD: "blackboard",
  NODE_VIEW: "node_view",
};

const g_activeModals = {};

export function init() {
  for (const key in Level) {
    g_activeModals[Level[key]] = undefined;
  }
}

// NOTE: for now I only allow one per level

export function openModal(modal, level, closeOthers = true) {
  if (g_activeModals[level]) removeModalElement(g_activeModals[level]);
  modal.style.zIndex = getLevelZIndex(level);
  g_activeModals[level] = modal;
  Menu.updateMenu();
}

export function closeModal(modal, level) {
  if (modal !== g_activeModals[level]) {
    removeModalElement(modal);
    Menu.updateMenu();
    Log.error("[Modals] closing a modal that isn't the level's active??");
    return;
  }
  closeActiveModal(level);
  Menu.updateMenu();
}

export function getActiveModal(level) {
  return g_activeModals[level];
}

export function closeActiveModal(level, matchesId) {
  if (matchesId) {
    if (g_activeModals[level] && g_activeModals[level].id === matchesId) {
      removeModalElement(g_activeModals[level]);
      g_activeModals[level] = undefined;
    }
  } else {
    if (g_activeModals[level]) removeModalElement(g_activeModals[level]);
    g_activeModals[level] = undefined;
  }
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function removeModalElement(modal) {
  if (modal) {
    modal.remove();
  }
}

export function getLevelZIndex(level) {
  switch (level) {
    case Level.APP:
      return 510;

    case Level.BLACKBOARD:
      return 505;

    case Level.NODE_VIEW:
    default:
      return 50;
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

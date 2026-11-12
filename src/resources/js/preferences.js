/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// NOTE: uses blackboard.css

import * as Menu from "./menu.js";

import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_appState = null;
let g_updateUI = null;
let g_container;

export function open(appState, updateUI) {
  g_appState = appState;
  g_updateUI = updateUI;

  g_container = document.getElementById("preferences-overlay");
  g_container.className = "bb-overlay";
  g_container.innerHTML = `
    <div id="preferences-panel" class="bb-panel">
      <div class="bb-header">
        <h2><i class="fa-solid fa-gear"></i><span>Preferences</span></h2>
        <button class="bb-close-btn" id="te-btn-close-x"><i class="fa-solid fa-xmark"></i></button>
      </div>
      
      <div class="preferences-content">
      </div>
    </div>
  `;

  const closeXBtn = g_container.querySelector("#te-btn-close-x");

  closeXBtn.addEventListener("click", closeEditor);

  g_container.style.display = "block";

  function closeEditor() {
    g_container.style.display = "none";
    g_container.innerHTML = "";
    Menu.updateMenu();
  }

  ////////////////////////////////////////

  Menu.updateMenu();
}

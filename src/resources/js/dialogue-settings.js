/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// NOTE: uses blackboard.css
// NOTE: reusing preferences overlay

import * as Menu from "./menu.js";
import * as Modals from "./modals/modals.js";
import * as NodeView from "./node-view.js";

import * as Log from "./logger.js";
import { LineType, Orientation, TreeType } from "./constants.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_appState = null;
let g_updateUI = null;
let g_container;
let g_tempSettings;

export function open(appState, updateUI) {
  g_appState = appState;
  g_updateUI = updateUI;

  g_container = document.getElementById("dialogue-settings-overlay");
  g_container.className = "bb-overlay";
  g_container.innerHTML = `
    <div id="dialogue-settings-panel" class="bb-panel">
      <div class="bb-header">
        <h2><i class="fa-solid fa-gear"></i><span>Tree Settings</span></h2>
        <button class="bb-close-btn" id="te-btn-close-x"><i class="fa-solid fa-xmark"></i></button>
      </div>
      
      <div class="preferences-content">
        <table class="bb-table">
          <thead>
            <tr id="preferences-table-header"></tr>
          </thead>
          <tbody id="preferences-options-list"></tbody>
        </table>
      </div>

      <div class="te-footer">
        <button class="bb-btn bb-btn-apply" id="te-btn-save">Apply Changes</button>
        <button class="bb-btn" id="te-btn-cancel">Close</button>
      </div>
    </div>
  `;

  const saveBtn = g_container.querySelector("#te-btn-save");
  const cancelBtn = g_container.querySelector("#te-btn-cancel");
  const closeXBtn = g_container.querySelector("#te-btn-close-x");

  saveBtn.addEventListener("click", () => {
    let updateOrientation = false;
    if (hasChanges()) {
      if (
        g_tempSettings.orientation !==
        g_appState.dialogue.data.settings.orientation
      ) {
        updateOrientation = true;
      }
      if (
        g_tempSettings.connectionLineType !==
        g_appState.dialogue.data.settings.connectionLineType
      ) {
        updateOrientation = true;
      }
    }
    g_appState.dialogue.data.settings = { ...g_tempSettings };
    if (updateOrientation) {
      NodeView.setOrientation(g_tempSettings.orientation, false);
    }
    g_appState.saveDialogueData(false);
    g_updateUI();
    checkValues();
  });

  cancelBtn.addEventListener("click", handleCancel);
  closeXBtn.addEventListener("click", handleCancel);

  g_container.style.display = "block";

  g_tempSettings = { ...g_appState.dialogue.data.settings };

  ////////////////////////////////////////

  function closeEditor() {
    g_container.style.display = "none";
    g_container.innerHTML = "";
    Menu.updateMenu();
  }

  async function handleCancel() {
    if (hasChanges()) {
      const choice = await new Promise((resolve) => {
        Modals.showInfoModal(
          Modals.Level.TOOLS,
          "Unsaved Changes",
          "There are unsaved changes, are you sure you want to exit the settings?",
          "Yes",
          () => resolve("Yes"),
          "No",
          () => resolve("No"),
        );
      });
      if (choice === "No") {
        return;
      }
    }
    closeEditor();
  }

  function hasChanges() {
    return (
      JSON.stringify(g_tempSettings) !==
      JSON.stringify(g_appState.dialogue.data.settings)
    );
  }

  function checkValues() {
    if (hasChanges()) {
      saveBtn.disabled = false;
    } else {
      saveBtn.disabled = true;
    }
  }

  ////////////////////////////////////////

  renderTableContent();
  checkValues();
  Menu.updateMenu();

  //////////////////////////////////////////////////////////////////////////////
  // PREFERENCES ///////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////

  function renderTableContent() {
    const tableHeader = document.getElementById("preferences-table-header");
    const tbody = document.getElementById("preferences-options-list");
    if (!tbody || !tableHeader) return;
    tableHeader.innerHTML = `
    <th><div class="bb-table-id">Option</div></th>
    <th>Value</th>
  `;
    tbody.innerHTML = "";
    //////////////
    let row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Tree type
      </td>
      <td>
        <select id="settings-tree-type">
          <option value="${TreeType.DIALOGUE}">Dialogue</option>
          <option value="${TreeType.CUSTOM}">Custom</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const treeTypeSelect = row.querySelector("#settings-tree-type");
    treeTypeSelect.value = g_appState.dialogue.data.settings.treeType;
    treeTypeSelect.addEventListener("change", (event) => {
      g_tempSettings.treeType = event.target.value;
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Tree orientation
      </td>
      <td>
        <select id="settings-orientation-select">
          <option value="${Orientation.HORIZONTAL}">Horizontal</option>
          <option value="${Orientation.VERTICAL}">Vertical</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const orientationSelect = row.querySelector("#settings-orientation-select");
    orientationSelect.value =
      g_appState.dialogue.data.settings.orientation || Orientation.HORIZONTAL;
    orientationSelect.addEventListener("change", (event) => {
      g_tempSettings.orientation = event.target.value;
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Connection style
      </td>
      <td>
        <select id="settings-line-type-select">
          <option value="default">Use global preference</option>
          <option value="bezier">Curved (Bézier)</option>
          <option value="stepped">Stepped (90°)</option>
          <option value="straight">Straight</option>
          <option value="hybrid">Smart straight</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const lineTypeSelect = row.querySelector("#settings-line-type-select");
    lineTypeSelect.value =
      g_appState.dialogue.data.settings.connectionLineType || LineType.DEFAULT;
    lineTypeSelect.addEventListener("change", (event) => {
      g_tempSettings.connectionLineType = event.target.value;
      checkValues();
    });
    //////////////
  }
}

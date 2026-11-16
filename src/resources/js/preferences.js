/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// NOTE: uses blackboard.css

import * as Menu from "./menu.js";
import * as Modals from "./modals/modals.js";
import * as NodeView from "./node-view.js";

import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_appState = null;
let g_updateUI = null;
let g_container;
let g_tempConfig;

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
        g_tempConfig.addConnectionArrows !==
        g_appState.globalConfig.addConnectionArrows
      ) {
        updateOrientation = true;
      }
      if (
        g_tempConfig.connectionLineType !==
        g_appState.globalConfig.connectionLineType
      ) {
        updateOrientation = true;
      }
    }
    g_appState.globalConfig = { ...g_tempConfig };
    if (updateOrientation) {
      NodeView.setOrientation(NodeView.getCurrentOrientation());
    }
    g_updateUI();
    checkValues();
  });

  cancelBtn.addEventListener("click", handleCancel);
  closeXBtn.addEventListener("click", handleCancel);

  g_container.style.display = "block";

  g_tempConfig = { ...g_appState.globalConfig };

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
          "There are unsaved changes, are you sure you want to exit the preferences?",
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
      JSON.stringify(g_tempConfig) !== JSON.stringify(g_appState.globalConfig)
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
        Default tree orientation
      </td>
      <td>
        <select id="preferences-orientation-select">
          <option value="horizontal">Horizontal</option>
          <option value="vertical">Vertical</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const orientationSelect = row.querySelector(
      "#preferences-orientation-select",
    );
    orientationSelect.value = g_appState.globalConfig.defaultOrientation;
    orientationSelect.addEventListener("change", (event) => {
      g_tempConfig.defaultOrientation = event.target.value;
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        On dialogue load, center on
      </td>
      <td>
        <select id="preferences-center-on-select">
          <option value="start">Start node</option>
          <option value="midpoint">Midpoint of nodes</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const centerOnSelect = row.querySelector("#preferences-center-on-select");
    centerOnSelect.value = g_appState.globalConfig.onDialogueLoadCenterOn;
    centerOnSelect.addEventListener("change", (event) => {
      g_tempConfig.onDialogueLoadCenterOn = event.target.value;
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Show connection arrows
      </td>
      <td>
        <select id="preferences-add-arrows-select">
          <option value="true">True</option>
          <option value="false">False</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const addArrowsSelect = row.querySelector("#preferences-add-arrows-select");
    addArrowsSelect.value = g_appState.globalConfig.addConnectionArrows;
    addArrowsSelect.addEventListener("change", (event) => {
      g_tempConfig.addConnectionArrows = event.target.value === "true";
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Connection style
      </td>
      <td>
        <select id="preferences-line-type-select">
          <option value="bezier">Curved (Bézier)</option>
          <option value="stepped">Stepped (90°)</option>
          <option value="straight">Straight</option>
          <option value="hybrid">Smart Straight</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const lineTypeSelect = row.querySelector("#preferences-line-type-select");
    lineTypeSelect.value = g_appState.globalConfig.connectionLineType;
    lineTypeSelect.addEventListener("change", (event) => {
      g_tempConfig.connectionLineType = event.target.value;
      checkValues();
    });
    //////////////
    row = document.createElement("tr");
    row.innerHTML = `
      <td>
        Show "Start Node" button in "Add Node" list
      </td>
      <td>
        <select id="preferences-show-add-start">
          <option value="true">True</option>
          <option value="false">False</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
    const showAddStartNodeButtonSelect = row.querySelector(
      "#preferences-show-add-start",
    );
    showAddStartNodeButtonSelect.value =
      g_appState.globalConfig.showAddStartNodeButton;
    showAddStartNodeButtonSelect.addEventListener("change", (event) => {
      g_tempConfig.showAddStartNodeButton = event.target.value === "true";
      checkValues();
    });
    //////////////
  }
}

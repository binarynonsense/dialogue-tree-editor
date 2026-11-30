/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Inspector from "./inspector.js";
import * as NodeView from "./node-view.js";
import * as Modals from "./modals/modals.js";
import { escapeHtml } from "./nodes/node.js";
import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
// BOARDS ////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_projectActions = [];
let g_dialogueActions = [];
let g_projectVariables = [];
let g_dialogueVariables = [];
let g_dialogueAnchors = [];
let g_projectCharacters = [];

let g_tempProjectActions = [];
let g_tempDialogueActions = [];
let g_tempProjectVariables = [];
let g_tempDialogueVariables = [];
let g_tempDialogueAnchors = [];
let g_tempProjectCharacters = [];

export function getProjectVariables() {
  return g_projectVariables;
}
export function setProjectVariables(variables) {
  g_projectVariables = variables ?? [];
}

export function getDialogueVariables() {
  return g_dialogueVariables;
}
export function setDialogueVariables(variables) {
  g_dialogueVariables = variables ?? [];
}

export function getCombinedVariables() {
  return [...g_projectVariables, ...g_dialogueVariables];
}
export function getCombinedVariablesMap() {
  const combinedMap = new Map();
  g_projectVariables.forEach((variable) =>
    combinedMap.set(variable.id, variable),
  );
  g_dialogueVariables.forEach((variable) =>
    combinedMap.set(variable.id, variable),
  );
  return combinedMap;
}

export function getProjectActions() {
  return g_projectActions;
}
export function setProjectActions(actions) {
  g_projectActions = actions ?? [];
}

export function getDialogueActions() {
  return g_dialogueActions;
}
export function setDialogueActions(actions) {
  g_dialogueActions = actions ?? [];
}

export function getCombinedActions() {
  return [...g_projectActions, ...g_dialogueActions];
}
export function getCombinedActionsMap() {
  const combinedMap = new Map();
  g_projectActions.forEach((action) => combinedMap.set(action.id, action));
  g_dialogueActions.forEach((action) => combinedMap.set(action.id, action));
  return combinedMap;
}

export function getDialogueAnchors() {
  return g_dialogueAnchors;
}
export function setDialogueAnchors(anchors) {
  g_dialogueAnchors = anchors ?? [];
}
export function getCombinedAnchorsMap() {
  const combinedMap = new Map();
  g_dialogueAnchors.forEach((anchor) => combinedMap.set(anchor.id, anchor));
  return combinedMap;
}

export function getProjectCharacters() {
  return g_projectCharacters;
}
export function setProjectCharacters(chars) {
  g_projectCharacters = chars ?? [];
}
export function getCombinedCharactersMap() {
  const combinedMap = new Map();
  g_projectCharacters.forEach((char) => combinedMap.set(char.id, char));
  return combinedMap;
}

///

export function getAllowedInText() {
  return [
    ...g_projectVariables,
    ...g_dialogueVariables,
    ...g_projectCharacters,
  ];
}

export function getAllowedInActionParam() {
  return [
    ...g_projectVariables,
    ...g_dialogueVariables,
    ...g_projectCharacters,
  ];
}

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export const Mode = {
  SHOW_ALL: "show_all",
  SELECT_ACTION: "select_action",
  SELECT_VARIABLE: "select_dialogue",
  SELECT_ANCHOR: "select_anchor",
  SELECT_CHARACTER: "select_character",
  //
  SELECT_ID_FOR_TEXT: "select_id_for_text",
  SELECT_ID_FOR_ACTION: "select_id_for_action",
};

export const Tab = {
  PROJECT_VARIABLES: "p_variables",
  DIALOGUE_VARIABLES: "d_variables",
  PROJECT_ACTIONS: "p_actions",
  DIALOGUE_ACTIONS: "d_actions",
  DIALOGUE_ANCHORS: "d_anchors",
  PROJECT_CHARACTERS: "p_characters",
};

let g_currentTab = Tab.PROJECT_VARIABLES;
let g_currentMode = Mode.SHOW_ALL;
let g_filterText = "";
let g_appState = null;
let g_updateUI = null;
let g_hasUnsavedChanges = false;
let g_selectCallback = null;
let g_container;

export function init(appState, updateUI) {
  g_appState = appState;
  g_updateUI = updateUI;
}

export function open(mode = Mode.SHOW_ALL, tab = null, selectCallback = null) {
  g_container = document.getElementById("blackboard-overlay");

  g_selectCallback = selectCallback;

  g_tempProjectVariables = structuredClone(g_projectVariables);
  g_tempDialogueVariables = structuredClone(g_dialogueVariables);
  g_tempProjectActions = structuredClone(g_projectActions);
  g_tempDialogueActions = structuredClone(g_dialogueActions);
  g_tempDialogueAnchors = structuredClone(g_dialogueAnchors);
  g_tempProjectCharacters = structuredClone(g_projectCharacters);
  g_hasUnsavedChanges = false;
  g_filterText = "";

  if (mode) g_currentMode = mode;
  else g_currentMode = Mode.SHOW_ALL;

  if (g_currentMode === Mode.SHOW_ALL) {
    if (tab) g_currentTab = tab;
  } else if (g_currentMode === Mode.SELECT_VARIABLE) {
    if (tab) g_currentTab = tab;
    else if (!g_currentTab.endsWith("variables"))
      g_currentTab = Tab.PROJECT_VARIABLES;
  } else if (g_currentMode === Mode.SELECT_ACTION) {
    if (tab) g_currentTab = tab;
    else if (!g_currentTab.endsWith("actions"))
      g_currentTab = Tab.PROJECT_ACTIONS;
  } else if (g_currentMode === Mode.SELECT_ANCHOR) {
    if (tab) g_currentTab = tab;
    else if (!g_currentTab.endsWith("anchors"))
      g_currentTab = Tab.DIALOGUE_ANCHORS;
  } else if (g_currentMode === Mode.SELECT_CHARACTER) {
    if (tab) g_currentTab = tab;
    else if (!g_currentTab.endsWith("characters"))
      g_currentTab = Tab.PROJECT_CHARACTERS;
  }
  ////
  else if (g_currentMode === Mode.SELECT_ID_FOR_TEXT) {
    if (tab) g_currentTab = tab;
    else if (
      !g_currentTab.endsWith("variables") &&
      !g_currentTab.endsWith("characters")
    )
      g_currentTab = Tab.PROJECT_VARIABLES;
  } else if (g_currentMode === Mode.SELECT_ID_FOR_ACTION) {
    if (tab) g_currentTab = tab;
    else if (
      !g_currentTab.endsWith("variables") &&
      !g_currentTab.endsWith("characters")
    )
      g_currentTab = Tab.PROJECT_VARIABLES;
  }
  g_container.innerHTML = `
    <div id="blackboard-panel" class="bb-panel">
      <div class="bb-header">
        <h2><i class="fa-solid fa-chalkboard"></i><span>${g_selectCallback ? "Blackboard :: Select ID" : "Blackboard"}</span></h2>
        <button class="bb-close-btn" id="bb-btn-close-panel"><i class="fa-solid fa-xmark"></i></button>
      </div>
      
      <div class="bb-toolbar">
        <div class="bb-actions">
          <button class="bb-btn bb-btn-apply" id="bb-btn-apply-changes" disabled>Apply Changes</button>
        </div>
        
        <div class="bb-filter-container">
          <span class="bb-search-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input type="text" class="bb-filter-input" id="bb-filter-input" placeholder="Filter by ID...">
        </div>
      </div>

      <div class="bb-tabs">
        <button class="bb-tab-btn" id="bb-tab-project-actions"${g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_ACTION ? "" : " disabled"}>Project Actions</button>
        <button class="bb-tab-btn" id="bb-tab-dialogue-actions"${g_appState.dialogue.id && (g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_ACTION) ? "" : " disabled"}>Dialogue Actions</button>
        <button class="bb-tab-btn" id="bb-tab-project-vars"${g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_VARIABLE || g_currentMode === Mode.SELECT_ID_FOR_TEXT || g_currentMode === Mode.SELECT_ID_FOR_ACTION ? "" : " disabled"}>Project Variables</button>
        <button class="bb-tab-btn" id="bb-tab-dialogue-vars"${g_appState.dialogue.id && (g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_VARIABLE || g_currentMode === Mode.SELECT_ID_FOR_TEXT || g_currentMode === Mode.SELECT_ID_FOR_ACTION) ? "" : " disabled"}>Dialogue Variables</button>
        <button class="bb-tab-btn" id="bb-tab-dialogue-anchors"${g_appState.dialogue.id && (g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_ANCHOR) ? "" : " disabled"}>Dialogue Anchors</button>
        <button class="bb-tab-btn" id="bb-tab-project-characters"${g_currentMode === Mode.SHOW_ALL || g_currentMode === Mode.SELECT_CHARACTER || g_currentMode === Mode.SELECT_ID_FOR_TEXT || g_currentMode === Mode.SELECT_ID_FOR_ACTION ? "" : " disabled"}>Project Characters</button>
      </div>

      <div class="bb-content">
        <table class="bb-table">
          <thead>
            <tr id="bb-table-header"></tr>
          </thead>
          <tbody id="bb-variable-list"></tbody>
        </table>
        <div class="bb-content-down-buttons">
          <button id="bb-btn-create-2">Create New</button>
        </div>
      </div>
    </div>
  `;

  document
    .getElementById("bb-btn-close-panel")
    .addEventListener("click", () => requestClose());

  document
    .getElementById("bb-btn-apply-changes")
    .addEventListener("click", () => askIfSaveChanges());

  document
    .querySelector("#bb-btn-create-2")
    .addEventListener("click", createNew);

  const filterInput = document.getElementById("bb-filter-input");
  filterInput.addEventListener("input", (e) => {
    g_filterText = e.target.value.toLowerCase().trim();
    renderCurrentTabContent();
  });

  const projectActionsTab = document.getElementById("bb-tab-project-actions");
  const dialogueActionsTab = document.getElementById("bb-tab-dialogue-actions");
  const projectVarsTab = document.getElementById("bb-tab-project-vars");
  const dialogueVarsTab = document.getElementById("bb-tab-dialogue-vars");
  const dialogueAnchorsTab = document.getElementById("bb-tab-dialogue-anchors");
  const projectCharactersTab = document.getElementById(
    "bb-tab-project-characters",
  );

  projectActionsTab.addEventListener("click", () => {
    switchTab(Tab.PROJECT_ACTIONS);
  });
  dialogueActionsTab.addEventListener("click", () => {
    switchTab(Tab.DIALOGUE_ACTIONS);
  });
  projectVarsTab.addEventListener("click", () => {
    switchTab(Tab.PROJECT_VARIABLES);
  });
  dialogueVarsTab.addEventListener("click", () => {
    switchTab(Tab.DIALOGUE_VARIABLES);
  });
  dialogueAnchorsTab.addEventListener("click", () => {
    switchTab(Tab.DIALOGUE_ANCHORS);
  });
  projectCharactersTab.addEventListener("click", () => {
    switchTab(Tab.PROJECT_CHARACTERS);
  });

  switchTab(g_currentTab); // calls renderBlackboardList
  updateApplyButtonState();
  g_container.style.display = "block";
  g_updateUI();
}

export async function requestClose() {
  if (g_hasUnsavedChanges) {
    const targets = getChanges();
    const listBreakdown = targets.join(" and ");
    const messageText = `You have unapplied changes in the blackboard: ${listBreakdown}. Save changes before leaving?`;
    const choice = await new Promise((resolve) => {
      Modals.showInfoModal(
        Modals.Level.TOOLS,
        "Unapplied Changes",
        messageText,
        "Yes",
        () => resolve("Yes"),
        "No",
        () => resolve("No"),
        "Cancel",
        () => resolve("Cancel"),
      );
    });
    if (choice === "Yes") {
      saveChanges();
      close();
      return true;
    } else if (choice === "No") {
      close();
      return true;
    } else if (choice === "Cancel") {
      return false;
    }
  } else {
    close();
    return true;
  }
}

function close() {
  g_container.style.display = "none";
  g_container.innerHTML = "";

  g_tempProjectActions = [];
  g_tempDialogueActions = [];
  g_tempProjectVariables = [];
  g_tempDialogueVariables = [];
  g_tempDialogueAnchors = [];
  g_tempProjectCharacters = [];
  g_filterText = "";
  g_hasUnsavedChanges = false;
  g_selectCallback = null;

  g_updateUI();
}

//////////////////////////////////////////////////////////////////////////////
// TABS ////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function switchTab(tabName) {
  const projectActionsTab = document.getElementById("bb-tab-project-actions");
  const dialogueActionsTab = document.getElementById("bb-tab-dialogue-actions");
  const projectVarsTab = document.getElementById("bb-tab-project-vars");
  const dialogueVarsTab = document.getElementById("bb-tab-dialogue-vars");
  const dialogueAnchorsTab = document.getElementById("bb-tab-dialogue-anchors");
  const projectCharactersTab = document.getElementById(
    "bb-tab-project-characters",
  );

  if (tabName === Tab.PROJECT_VARIABLES) {
    g_currentTab = Tab.PROJECT_VARIABLES;
    projectVarsTab.classList.add("active");
    dialogueVarsTab.classList.remove("active");
    projectActionsTab.classList.remove("active");
    dialogueActionsTab.classList.remove("active");
    dialogueAnchorsTab.classList.remove("active");
    projectCharactersTab.classList.remove("active");
    renderCurrentTabContent();
  } else if (tabName === Tab.DIALOGUE_VARIABLES) {
    g_currentTab = Tab.DIALOGUE_VARIABLES;
    dialogueVarsTab.classList.add("active");
    projectVarsTab.classList.remove("active");
    projectActionsTab.classList.remove("active");
    dialogueActionsTab.classList.remove("active");
    dialogueAnchorsTab.classList.remove("active");
    projectCharactersTab.classList.remove("active");
    renderCurrentTabContent();
  } else if (tabName === Tab.PROJECT_ACTIONS) {
    g_currentTab = Tab.PROJECT_ACTIONS;
    dialogueVarsTab.classList.remove("active");
    projectVarsTab.classList.remove("active");
    projectActionsTab.classList.add("active");
    dialogueActionsTab.classList.remove("active");
    dialogueAnchorsTab.classList.remove("active");
    projectCharactersTab.classList.remove("active");
    renderCurrentTabContent();
  } else if (tabName === Tab.DIALOGUE_ACTIONS) {
    g_currentTab = Tab.DIALOGUE_ACTIONS;
    dialogueVarsTab.classList.remove("active");
    projectVarsTab.classList.remove("active");
    projectActionsTab.classList.remove("active");
    dialogueActionsTab.classList.add("active");
    dialogueAnchorsTab.classList.remove("active");
    projectCharactersTab.classList.remove("active");
    renderCurrentTabContent();
  } else if (tabName === Tab.DIALOGUE_ANCHORS) {
    g_currentTab = Tab.DIALOGUE_ANCHORS;
    dialogueVarsTab.classList.remove("active");
    projectVarsTab.classList.remove("active");
    projectActionsTab.classList.remove("active");
    dialogueActionsTab.classList.remove("active");
    dialogueAnchorsTab.classList.add("active");
    projectCharactersTab.classList.remove("active");
    renderCurrentTabContent();
  } else if (tabName === Tab.PROJECT_CHARACTERS) {
    g_currentTab = Tab.PROJECT_CHARACTERS;
    dialogueVarsTab.classList.remove("active");
    projectVarsTab.classList.remove("active");
    projectActionsTab.classList.remove("active");
    dialogueActionsTab.classList.remove("active");
    dialogueAnchorsTab.classList.remove("active");
    projectCharactersTab.classList.add("active");
    renderCurrentTabContent();
  }
}

function renderCurrentTabContent() {
  if (
    g_currentTab === Tab.PROJECT_VARIABLES ||
    g_currentTab === Tab.DIALOGUE_VARIABLES
  ) {
    renderVariablesTabContent();
  } else if (
    g_currentTab === Tab.PROJECT_ACTIONS ||
    g_currentTab === Tab.DIALOGUE_ACTIONS
  ) {
    renderActionsTabContent();
  } else if (g_currentTab === Tab.DIALOGUE_ANCHORS) {
    renderAnchorsTabContent();
  } else if (g_currentTab === Tab.PROJECT_CHARACTERS) {
    renderCharactersTabContent();
  }
  const createNewButton = document.querySelector(".bb-btn-create");
  if (createNewButton) {
    createNewButton.addEventListener("click", createNew);
  }
}

//////////////////////////////////////////////////////////////////////////////
// VARIABLES TAB /////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const m_variableColumnsCount = 5;

function renderVariablesTabContent() {
  const tableHeader = document.getElementById("bb-table-header");
  const tbody = document.getElementById("bb-variable-list");
  if (!tbody || !tableHeader) return;

  const isDialogue = g_currentTab === Tab.DIALOGUE_VARIABLES;
  const totalColumns = isDialogue
    ? m_variableColumnsCount
    : m_variableColumnsCount - 1;
  const variables = isDialogue
    ? g_tempDialogueVariables
    : g_tempProjectVariables;
  const prefix = isDialogue ? "dv_" : "pv_";

  tableHeader.innerHTML = `
    <th><div class="bb-table-id">Variable ID <i class="fa-solid fa-circle-plus bb-btn-create" title="Create New"></i></div></th>
    <th>Type</th>
    ${isDialogue ? `<th>Internal / Default Value</th>` : ""}
    <th>Write</th>
    <th>Actions</th>
  `;

  tbody.innerHTML = "";

  const visibleVariables = variables
    .map((v, i) => ({ variable: v, index: i }))
    .filter((item) => item.variable.id.toLowerCase().includes(g_filterText));

  if (visibleVariables.length === 0) {
    const columnsSpan = isDialogue
      ? m_variableColumnsCount
      : m_variableColumnsCount - 1;
    tbody.innerHTML = `<tr><td colspan="${columnsSpan}">No variables matched the criteria.</td></tr>`;
    return;
  }

  visibleVariables.forEach(({ variable, index }) => {
    const mainRow = document.createElement("tr");
    const rawDisplayId = variable.id.substring(3);
    // sanitize
    if (variable.type === "choice") {
      if (!variable.choice_options || !Array.isArray(variable.choice_options)) {
        variable.choice_options = [];
      }
    }

    // main row ///////////////////////////////////////////////////////////////

    mainRow.innerHTML = `
      <td>
        <div class="bb-id-wrapper">
          <div class="bb-id-container">
            <span class="bb-prefix">${prefix}</span>
            <input type="text" class="bb-input-id-raw" value="${rawDisplayId}" data-index="${index}">
          </div>
          <button class="bb-extrarow-toggle-btn ${variable.description ? "has-content" : ""}" id="bb-toggle-desc-${index}" title="Toggle Description"><i class="fa-solid fa-bars"></i></button>
        </div>
      </td>
      <td>
        <div class="bb-id-wrapper">
          <select class="bb-select-type" data-index="${index}">
            <option value="text" ${variable.type === "text" ? "selected" : ""}>Text</option>
            <option value="number" ${variable.type === "number" ? "selected" : ""}>Number</option>
            <option value="bool" ${variable.type === "bool" ? "selected" : ""}>Bool (True/False)</option>
            <option value="choice" ${variable.type === "choice" ? "selected" : ""}>Choice</option>
          </select>
          <button class="bb-extrarow-toggle-btn ${variable.type !== "choice" ? "display-none" : ""}" id="bb-toggle-choice-options-${index}" title="Toggle Choice Options"><i class="fa-solid fa-bars"></i></button>
        </div>
      </td>
      ${isDialogue ? `<td><div class="bb-id-wrapper"><input type="checkbox" class="bb-check-internal" ${variable.isInternal ? "checked" : ""} data-index="${index}"><div id="bb-default-val-container-${index}"></div></div></td>` : ""}
      <td><input type="checkbox" class="bb-check-write" ${variable.canWrite ? "checked" : ""} data-index="${index}"></td>
            <td>
        <button class="bb-btn-used" data-index="${index}" title="Find references"><i class="fa-solid fa-magnifying-glass"></i></button>
        <button class="bb-btn-delete" data-index="${index}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
        ${g_selectCallback ? `<button class="bb-btn-select-choice" data-index="${index}">Select</button>` : ""}
      </td>

    `;
    tbody.appendChild(mainRow);

    // events ////

    if (g_selectCallback) {
      mainRow
        .querySelector(".bb-btn-select-choice")
        .addEventListener("click", (e) => {
          const index = parseInt(e.target.dataset.index);
          const targetedTempItem = variables[index];

          if (g_hasUnsavedChanges) {
            const targets = getChanges();
            const listBreakdown = targets.join(" and ");
            const msg = `You have unapplied changes in the blackboard: ${listBreakdown}. Apply changes before selecting this variable?`;
            Modals.showInfoModal(
              Modals.Level.TOOLS,
              "Unapplied Changes",
              msg,
              "Yes",
              () => {
                saveChanges();
                const freshDataset = isDialogue
                  ? g_dialogueVariables
                  : g_projectVariables;
                const freshItem = freshDataset.find(
                  (v) => v.uuid === targetedTempItem.uuid,
                );

                g_selectCallback(structuredClone(freshItem));
                close();
              },
              "No",
              () => {
                const trueDataset = isDialogue
                  ? g_dialogueVariables
                  : g_projectVariables;
                const trueItem = trueDataset.find(
                  (v) => v.uuid === targetedTempItem.uuid,
                );

                if (trueItem) {
                  g_selectCallback(structuredClone(trueItem));
                  close();
                } else {
                  Modals.showInfoModal(
                    Modals.Level.TOOLS,
                    `Alert`,
                    `"Cannot select a newly created variable without applying changes first."`,
                    "OK",
                  );
                }
              },
              "Cancel",
            );
          } else {
            const trueDataset = isDialogue
              ? g_dialogueVariables
              : g_projectVariables;
            const trueItem = trueDataset.find(
              (v) => v.uuid === targetedTempItem.uuid,
            );

            g_selectCallback(structuredClone(trueItem));
            close();
          }
        });
    }

    mainRow
      .querySelector(".bb-btn-used")
      .addEventListener("click", async (e) => {
        const index = parseInt(e.target.dataset.index);
        const variableId = variables[index].id;
        const nodes = NodeView.getNodesUsingId(variableId);
        if (g_appState.dialogue.id) {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `Number of nodes in dialogue "${g_appState?.dialogue?.data?.name}" using "${variableId}" (doesn't include action parameters or text contents):\n\n${nodes.length}`,
            "OK",
          );
        } else {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `There is no dialogue currently opened.`,
            "OK",
          );
        }
      });

    const inputIdRaw = mainRow.querySelector(".bb-input-id-raw");
    inputIdRaw.addEventListener("input", (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const oldVal = e.target.value;
      const cleanedVal = oldVal.replace(/[^a-zA-Z0-9_-]/g, "");

      if (oldVal !== cleanedVal) {
        e.target.value = cleanedVal;
        const offset = oldVal.length - cleanedVal.length;
        e.target.setSelectionRange(start - offset, end - offset);
      }
    });
    inputIdRaw.addEventListener("change", async (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldFullId = variables[idx].id;
      let rawInput = e.target.value.trim();

      if (!rawInput) {
        e.target.value = oldFullId.substring(3);
        return;
      }

      const newFullId = prefix + rawInput;

      const duplicate = variables.some(
        (v, i) => v.id === newFullId && i !== idx,
      );
      if (duplicate) {
        Modals.showInfoModal(
          Modals.Level.TOOLS,
          `Alert`,
          `Variable ID '${newFullId}' already exists.`,
          "OK",
        );
        e.target.value = oldFullId.substring(3);
        return;
      }

      if (variables[idx].id !== newFullId) {
        variables[idx].id = newFullId;
        markAsUnsaved();
        // onVariableChanged(idx, "id", newFullId, oldFullId);
      }
      e.target.value = rawInput;
    });

    mainRow.querySelector(".bb-select-type").addEventListener("change", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldValue = variables[idx].type;
      const newValue = e.target.value;
      variables[idx].type = newValue;
      if (isDialogue) {
        if (newValue === "number") variables[idx].default_value = 0;
        else if (newValue === "bool") variables[idx].default_value = false;
        else if (newValue === "choice") {
          variables[idx].default_value = "";
          variables[idx].choice_options = [];

          const toggleChoiceOptionsButton = mainRow.querySelector(
            `#bb-toggle-choice-options-${index}`,
          );
          if (toggleChoiceOptionsButton)
            toggleChoiceOptionsButton.classList.toggle(
              "display-none",
              variable.type !== "choice",
            );
        } else variables[idx].default_value = "";

        if (newValue !== "choice") variables[idx].choice_options = undefined;

        renderDefaultVariableValueInput(mainRow, variables[idx], idx);
      }
      updateChoices();
      markAsUnsaved();
      // onVariableChanged(idx, "type", newValue, oldValue);
    });

    if (isDialogue)
      mainRow
        .querySelector(".bb-check-internal")
        .addEventListener("change", (e) => {
          const idx = parseInt(e.target.dataset.index);
          const oldValue = variables[idx].isInternal;
          const newValue = e.target.checked;
          variables[idx].isInternal = newValue;
          renderDefaultVariableValueInput(mainRow, variables[idx], idx);
          markAsUnsaved();
          // onVariableChanged(idx, "canWrite", newValue, oldValue);
        });

    mainRow.querySelector(".bb-check-write").addEventListener("change", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldValue = variables[idx].canWrite;
      const newValue = e.target.checked;
      variables[idx].canWrite = newValue;
      markAsUnsaved();
      // onVariableChanged(idx, "canWrite", newValue, oldValue);
    });

    mainRow.querySelector(".bb-btn-delete").addEventListener("click", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const removedVariable = variables[idx];
      Modals.showInfoModal(
        Modals.Level.TOOLS,
        "Confirm",
        `Delete '${removedVariable.id}'?`,
        "Yes",
        () => {
          variables.splice(idx, 1);
          renderCurrentTabContent();
          markAsUnsaved();
          // onVariableDeleted(removedVariable);
        },
        "No",
      );
    });

    // extra rows //////////////////////////////////////////////////////////////

    const descriptionRow = document.createElement("tr");
    descriptionRow.className = "bb-extrarow collapsed";
    descriptionRow.id = `bb-extrarow-${index}`;
    descriptionRow.innerHTML = `
      <td colspan="${totalColumns}">
        <div class="bb-extrarow-container">
          <span class="bb-extrarow-label">Description</span>
          <textarea class="bb-extrarow-textarea" placeholder="(Optional) Add the variable's description here..." data-index="${index}">${escapeHtml(variable.description) || ""}</textarea>
        </div>
      </td>
    `;
    tbody.appendChild(descriptionRow);

    const descriptionText = descriptionRow.querySelector(
      ".bb-extrarow-textarea",
    );
    descriptionText.addEventListener("input", (e) => {
      const index = parseInt(e.target.dataset.index);
      const textVal = e.target.value;
      variables[index].description = textVal;
      const toggleBtn = mainRow.querySelector(`#bb-toggle-desc-${index}`);
      if (textVal.trim()) {
        toggleBtn.classList.add("has-content");
      } else {
        toggleBtn.classList.remove("has-content");
      }
      markAsUnsaved();
    });

    mainRow
      .querySelector(`#bb-toggle-desc-${index}`)
      .addEventListener("click", () => {
        descriptionRow.classList.toggle("collapsed");
      });

    ///////////

    const choiceOptionsRow = document.createElement("tr");
    choiceOptionsRow.className = "bb-extrarow collapsed";
    choiceOptionsRow.id = `bb-extrarow-${index}`;
    choiceOptionsRow.innerHTML = `
      <td colspan="${totalColumns}">
        <div class="bb-extrarow-container">
          <span class="bb-extrarow-label">Choice Options</span>
          <div class="bb-extrarow-options">
            <button class="bb-btn-add-option" title="Add Option"><i class="fa-solid fa-plus"></i></button>  
            <div class="bb-extrarow-options-list"></div>
          </div>
        </div>
      </td>
    `;
    tbody.appendChild(choiceOptionsRow);

    const optionsToggleButton = mainRow.querySelector(
      `#bb-toggle-choice-options-${index}`,
    );

    updateChoices();

    function updateChoices() {
      let html = "";
      if (variable.type === "choice") {
        // TODO: on load -> check valid? reorder alphabetically also here?
        if (variable.choice_options && Array.isArray(variable.choice_options)) {
          variable.choice_options.forEach((option, optionIndex) => {
            html += `
          <div class="bb-extrarow-option"><span>${option}</span><span class="bb-extrarow-option-remove-btn" data-option-index="${optionIndex}"><i class="fa-solid fa-xmark"></i></span></div>
          `;
          });
          optionsToggleButton.classList.toggle(
            "has-content",
            variable.choice_options.length > 0,
          );
        } else {
          optionsToggleButton.classList.toggle("has-content", false);
        }
        optionsToggleButton.classList.remove("display-none");
      } else {
        optionsToggleButton.classList.add("display-none");
        choiceOptionsRow.classList.add("collapsed");
      }
      choiceOptionsRow.querySelector(".bb-extrarow-options-list").innerHTML =
        html;
      const removeBtns = choiceOptionsRow.querySelectorAll(
        ".bb-extrarow-option-remove-btn",
      );
      removeBtns.forEach((button) => {
        button.addEventListener("click", async (e) => {
          const optionIndex = button.getAttribute("data-option-index");
          variable.choice_options.splice(optionIndex, 1);
          updateChoices();
          renderDefaultVariableValueInput(mainRow, variable, index);
          markAsUnsaved();
        });
      });
    }

    function isValidChoiceOption(name) {
      if (!name || name.trim() === "") return false;
      // enum style restrictions
      // ^[a-zA-Z_] = start with a letter or underscore
      // [a-zA-Z0-9_]*$ = followed by letters, numbers or underscores
      const regex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
      return regex.test(name);
    }

    choiceOptionsRow
      .querySelector(".bb-btn-add-option")
      .addEventListener("click", async (e) => {
        Modals.showEditText(
          Modals.Level.TOOLS,
          "Choose Option Name",
          "Name",
          "",
          `
          Rules:
          - Must start with a letter or underscore
          - Followed by letters, numbers or underscores
          - No duplicate names
          `,
          async (result) => {
            if (result) {
              // NOTE: already trimmed from the modal
              if (
                !variable.choice_options ||
                !Array.isArray(variable.choice_options)
              ) {
                variable.choice_options = [];
              }
              variable.choice_options.push(result);
              variable.choice_options.sort((a, b) => a.localeCompare(b));
              updateChoices();
              renderDefaultVariableValueInput(mainRow, variable, index);
              markAsUnsaved();
            }
          },
          (input) => {
            const value = input.value;
            if (
              isValidChoiceOption(value) &&
              (!variable.choice_options ||
                !variable.choice_options.includes(value))
            ) {
              return true;
            } else {
              return false;
            }
          },
        );
      });

    optionsToggleButton.addEventListener("click", () => {
      choiceOptionsRow.classList.toggle("collapsed");
    });

    ////////////////////////////////////////////////////////////////////////////

    if (isDialogue) {
      renderDefaultVariableValueInput(mainRow, variable, index);
    }
  });
}

function renderDefaultVariableValueInput(rowElement, variable, index) {
  const container = rowElement.querySelector(
    `#bb-default-val-container-${index}`,
  );
  if (!container) return;

  if (!variable.isInternal) {
    container.innerHTML = ``;
  } else if (variable.type === "bool") {
    container.innerHTML = `<input type="checkbox" class="bb-input-value-bool" ${variable.default_value ? "checked" : ""}>`;
    container
      .querySelector(".bb-input-value-bool")
      .addEventListener("change", (e) => {
        variable.default_value = e.target.checked;
        markAsUnsaved();
        // onVariableChanged(
        //   index,
        //   "default_value",
        //   e.target.checked,
        //   !e.target.checked,
        // );
      });
  } else if (variable.type === "number") {
    container.innerHTML = `<input type="number" class="bb-input-value" value="${variable.default_value ?? 0}">`;
    container
      .querySelector(".bb-input-value")
      .addEventListener("change", (e) => {
        const val = parseFloat(e.target.value) || 0;
        const old = variable.default_value;
        variable.default_value = val;
        markAsUnsaved();
        // onVariableChanged(index, "default_value", val, old);
      });
  } else if (variable.type === "choice") {
    const includesOption = variable.choice_options.includes(
      variable.default_value,
    );
    let html = `
    <select class="bb-select-value ${includesOption ? "" : "bb-select-value-error"}" data-index="${index}">
    `;
    if (!includesOption) {
      html += `
      <option value="${variable.default_value}" selected disabled>${variable.default_value}</option>
      `;
    }
    variable.choice_options.forEach((option) => {
      const isEqual = variable.default_value === option;
      html += `
      <option value="${option}" ${isEqual ? "selected" : ""}>${option}</option>
      `;
    });
    html += `
    </select>
    `;
    container.innerHTML = html;
    container
      .querySelector(".bb-select-value")
      .addEventListener("change", (e) => {
        const val = e.target.value;
        const old = variable.default_value;
        variable.default_value = val;
        renderDefaultVariableValueInput(rowElement, variable, index);
        markAsUnsaved();
        // onVariableChanged(index, "default_value", val, old);
      });
  } else {
    container.innerHTML = `<input type="text" class="bb-input-value" value="${variable.default_value ?? ""}">`;
    container
      .querySelector(".bb-input-value")
      .addEventListener("change", (e) => {
        const val = e.target.value;
        const old = variable.default_value;
        variable.default_value = val;
        markAsUnsaved();
        // onVariableChanged(index, "default_value", val, old);
      });
  }
}

//////////////////////////////////////////////////////////////////////////////
// ACTIONS TAB ///////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function renderActionsTabContent() {
  const tableHeader = document.getElementById("bb-table-header");
  const tbody = document.getElementById("bb-variable-list");
  if (!tbody || !tableHeader) return;

  const isDialogue = g_currentTab === Tab.DIALOGUE_ACTIONS;
  const actions = isDialogue ? g_tempDialogueActions : g_tempProjectActions;
  const prefix = isDialogue ? "da_" : "pa_";

  tableHeader.innerHTML = `
    <th><div class="bb-table-id">Action ID <i class="fa-solid fa-circle-plus bb-btn-create" title="Create New"></i></div></th>
    <th>Actions</th>
  `;

  tbody.innerHTML = "";

  const visibleActions = actions
    .map((a, i) => ({ action: a, index: i }))
    .filter((item) => item.action.id.toLowerCase().includes(g_filterText));

  if (visibleActions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="2">No actions matched the criteria.</td></tr>`;
    return;
  }

  visibleActions.forEach(({ action, index }) => {
    const mainRow = document.createElement("tr");
    const rawDisplayId = action.id.substring(3);

    mainRow.innerHTML = `
      <td>
        <div class="bb-id-wrapper">
          <div class="bb-id-container">
            <span class="bb-prefix">${prefix}</span>
            <input type="text" class="bb-input-id-raw" value="${rawDisplayId}" data-index="${index}">
          </div>
          <button class="bb-extrarow-toggle-btn ${action.description ? "has-content" : ""}" id="bb-toggle-desc-${index}" title="Edit Description"><i class="fa-solid fa-bars"></i></button>
        </div>
      </td>
      <td>
        <button class="bb-btn-used" data-index="${index}" title="Find references">🔎︎</button>
        <button class="bb-btn-delete" data-index="${index}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
        ${g_selectCallback ? `<button class="bb-btn-select-choice" data-index="${index}">Select</button>` : ""}
      </td>
    `;

    const descriptionRow = document.createElement("tr");
    descriptionRow.className = "bb-extrarow collapsed";
    descriptionRow.id = `bb-extrarow-${index}`;

    const totalColumns = 2;
    descriptionRow.innerHTML = `
      <td colspan="${totalColumns}">
        <div class="bb-extrarow-container">
          <span class="bb-extrarow-label">Description</span>
          <textarea class="bb-extrarow-textarea" placeholder="(Optional) Add the action's description here..." data-index="${index}">${escapeHtml(action.description) || ""}</textarea>
        </div>
      </td>
    `;

    mainRow
      .querySelector(`#bb-toggle-desc-${index}`)
      .addEventListener("click", () => {
        descriptionRow.classList.toggle("collapsed");
      });

    if (g_selectCallback) {
      mainRow
        .querySelector(".bb-btn-select-choice")
        .addEventListener("click", (e) => {
          const index = parseInt(e.target.dataset.index);
          const targetedTempItem = actions[index];

          if (g_hasUnsavedChanges) {
            const targets = getChanges();
            const listBreakdown = targets.join(" and ");
            const msg = `You have unapplied changes in the blackboard: ${listBreakdown}. Apply changes before selecting this variable?`;
            Modals.showInfoModal(
              Modals.Level.TOOLS,
              "Unapplied Changes",
              msg,
              "Yes",
              () => {
                saveChanges();
                const freshDataset = isDialogue
                  ? g_dialogueActions
                  : g_projectActions;
                const freshItem = freshDataset.find(
                  (action) => action.uuid === targetedTempItem.uuid,
                );

                g_selectCallback(structuredClone(freshItem));
                close();
              },
              "No",
              () => {
                const trueDataset = isDialogue
                  ? g_dialogueActions
                  : g_projectActions;
                const trueItem = trueDataset.find(
                  (action) => action.uuid === targetedTempItem.uuid,
                );

                if (trueItem) {
                  g_selectCallback(structuredClone(trueItem));
                  close();
                } else {
                  Modals.showInfoModal(
                    Modals.Level.TOOLS,
                    `Alert`,
                    `"Cannot select a newly created action without applying changes first."`,
                    "OK",
                  );
                }
              },
              "Cancel",
            );
          } else {
            const trueDataset = isDialogue
              ? g_dialogueActions
              : g_projectActions;
            const trueItem = trueDataset.find(
              (action) => action.uuid === targetedTempItem.uuid,
            );

            g_selectCallback(structuredClone(trueItem));
            close();
          }
        });
    }

    mainRow
      .querySelector(".bb-btn-used")
      .addEventListener("click", async (e) => {
        const index = parseInt(e.target.dataset.index);
        const actionId = actions[index].id;
        const nodes = NodeView.getNodesUsingId(actionId);
        if (g_appState.dialogue.id) {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `Number of nodes in dialogue "${g_appState?.dialogue?.data?.name}" using "${actionId}":\n\n${nodes.length}`,
            "OK",
          );
        } else {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `There is no dialogue currently opened.`,
            "OK",
          );
        }
      });

    const textareaDesc = descriptionRow.querySelector(".bb-extrarow-textarea");
    textareaDesc.addEventListener("input", (e) => {
      const index = parseInt(e.target.dataset.index);
      const textVal = e.target.value;
      actions[index].description = textVal;

      const toggleBtn = mainRow.querySelector(`#bb-toggle-desc-${index}`);
      if (textVal.trim()) {
        toggleBtn.classList.add("has-content");
      } else {
        toggleBtn.classList.remove("has-content");
      }
      markAsUnsaved();
    });

    const inputIdRaw = mainRow.querySelector(".bb-input-id-raw");
    inputIdRaw.addEventListener("input", (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const oldVal = e.target.value;
      const cleanedVal = oldVal.replace(/[^a-zA-Z0-9_-]/g, "");

      if (oldVal !== cleanedVal) {
        e.target.value = cleanedVal;
        const offset = oldVal.length - cleanedVal.length;
        e.target.setSelectionRange(start - offset, end - offset);
      }
    });
    inputIdRaw.addEventListener("change", async (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldFullId = actions[idx].id;
      let rawInput = e.target.value.trim();

      if (!rawInput) {
        e.target.value = oldFullId.substring(3);
        return;
      }

      const newFullId = prefix + rawInput;

      const duplicate = actions.some((v, i) => v.id === newFullId && i !== idx);
      if (duplicate) {
        Modals.showInfoModal(
          Modals.Level.TOOLS,
          `Alert`,
          `Action ID '${newFullId}' already exists.`,
          "OK",
        );
        e.target.value = oldFullId.substring(3);
        return;
      }

      if (actions[idx].id !== newFullId) {
        actions[idx].id = newFullId;
        markAsUnsaved();
        // onVariableChanged(idx, "id", newFullId, oldFullId);
      }
      e.target.value = rawInput;
    });

    mainRow.querySelector(".bb-btn-delete").addEventListener("click", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const removedAction = actions[idx];
      Modals.showInfoModal(
        Modals.Level.TOOLS,
        "Confirm",
        `Delete '${removedAction.id}'?`,
        "Yes",
        () => {
          actions.splice(idx, 1);
          renderCurrentTabContent();
          markAsUnsaved();
          // onActionDeleted(removedAction);
        },
        "No",
      );
    });

    tbody.appendChild(mainRow);
    tbody.appendChild(descriptionRow);
  });
}

//////////////////////////////////////////////////////////////////////////////
// ANCHORS TAB ///////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function renderAnchorsTabContent() {
  const tableHeader = document.getElementById("bb-table-header");
  const tbody = document.getElementById("bb-variable-list");
  if (!tbody || !tableHeader) return;

  const anchors = g_tempDialogueAnchors;
  const prefix = "an_";

  tableHeader.innerHTML = `
    <th><div class="bb-table-id">Anchor ID <i class="fa-solid fa-circle-plus bb-btn-create" title="Create New"></i></div></th>
    <th>Actions</th>
  `;

  tbody.innerHTML = "";

  const visibleAnchors = anchors
    .map((a, i) => ({ anchor: a, index: i }))
    .filter((item) => item.anchor.id.toLowerCase().includes(g_filterText));

  if (visibleAnchors.length === 0) {
    const columnsSpan = 2;
    tbody.innerHTML = `<tr><td colspan="${columnsSpan}">No anchors matched the criteria.</td></tr>`;
    return;
  }

  visibleAnchors.forEach(({ anchor, index }) => {
    const mainRow = document.createElement("tr");
    const rawDisplayId = anchor.id.substring(3);

    mainRow.innerHTML = `
      <td>
        <div class="bb-id-wrapper">
          <div class="bb-id-container">
            <span class="bb-prefix">${prefix}</span>
            <input type="text" class="bb-input-id-raw" value="${rawDisplayId}" data-index="${index}">
          </div>
        </div>
      </td>
      <td>
        <button class="bb-btn-used" data-index="${index}" title="Find references"><i class="fa-solid fa-magnifying-glass"></i></button>
        <button class="bb-btn-delete" data-index="${index}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
        ${g_selectCallback ? `<button class="bb-btn-select-choice" data-index="${index}">Select</button>` : ""}
      </td>
    `;

    if (g_selectCallback) {
      mainRow
        .querySelector(".bb-btn-select-choice")
        .addEventListener("click", (e) => {
          const index = parseInt(e.target.dataset.index);
          const targetedTempItem = anchors[index];

          if (g_hasUnsavedChanges) {
            const targets = getChanges();
            const listBreakdown = targets.join(" and ");
            const msg = `You have unapplied changes in the blackboard: ${listBreakdown}. Apply changes before selecting this anchor?`;
            Modals.showInfoModal(
              Modals.Level.TOOLS,
              "Unapplied Changes",
              msg,
              "Yes",
              () => {
                saveChanges();
                const freshDataset = g_dialogueAnchors;
                const freshItem = freshDataset.find(
                  (anchor) => anchor.uuid === targetedTempItem.uuid,
                );
                g_selectCallback(structuredClone(freshItem));
                close();
              },
              "No",
              () => {
                const trueDataset = g_dialogueAnchors;
                const trueItem = trueDataset.find(
                  (anchor) => anchor.uuid === targetedTempItem.uuid,
                );
                if (trueItem) {
                  g_selectCallback(structuredClone(trueItem));
                  close();
                } else {
                  Modals.showInfoModal(
                    Modals.Level.TOOLS,
                    `Alert`,
                    `"Cannot select a newly created anchor without applying changes first."`,
                    "OK",
                  );
                }
              },
              "Cancel",
            );
          } else {
            const trueDataset = g_dialogueAnchors;
            const trueItem = trueDataset.find(
              (anchor) => anchor.uuid === targetedTempItem.uuid,
            );
            g_selectCallback(structuredClone(trueItem));
            close();
          }
        });
    }

    mainRow
      .querySelector(".bb-btn-used")
      .addEventListener("click", async (e) => {
        const index = parseInt(e.target.dataset.index);
        const anchorId = anchors[index].id;
        const nodes = NodeView.getNodesUsingId(anchorId);
        if (g_appState.dialogue.id) {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `Number of nodes in dialogue "${g_appState?.dialogue?.data?.name}" using "${anchorId}":\n\n${nodes.length}`,
            "OK",
          );
        } else {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `There is no dialogue currently opened.`,
            "OK",
          );
        }
      });

    const inputIdRaw = mainRow.querySelector(".bb-input-id-raw");
    inputIdRaw.addEventListener("input", (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const oldVal = e.target.value;
      const cleanedVal = oldVal.replace(/[^a-zA-Z0-9_-]/g, "");

      if (oldVal !== cleanedVal) {
        e.target.value = cleanedVal;
        const offset = oldVal.length - cleanedVal.length;
        e.target.setSelectionRange(start - offset, end - offset);
      }
    });
    inputIdRaw.addEventListener("change", async (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldFullId = anchors[idx].id;
      let rawInput = e.target.value.trim();

      if (!rawInput) {
        e.target.value = oldFullId.substring(3);
        return;
      }

      const newFullId = prefix + rawInput;

      const duplicate = anchors.some((v, i) => v.id === newFullId && i !== idx);
      if (duplicate) {
        Modals.showInfoModal(
          Modals.Level.TOOLS,
          `Alert`,
          `Anchor ID '${newFullId}' already exists.`,
          "OK",
        );
        e.target.value = oldFullId.substring(3);
        return;
      }

      if (anchors[idx].id !== newFullId) {
        anchors[idx].id = newFullId;
        markAsUnsaved();
        // onVariableChanged(idx, "id", newFullId, oldFullId);
      }
      e.target.value = rawInput;
    });

    mainRow.querySelector(".bb-btn-delete").addEventListener("click", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const removedAnchor = anchors[idx];
      Modals.showInfoModal(
        Modals.Level.TOOLS,
        "Confirm",
        `Delete '${removedAnchor.id}'?`,
        "Yes",
        () => {
          anchors.splice(idx, 1);
          renderCurrentTabContent();
          markAsUnsaved();
          // onVariableDeleted(removedAnchor);
        },
        "No",
      );
    });

    tbody.appendChild(mainRow);
  });
}

//////////////////////////////////////////////////////////////////////////////
// CHARACTERS TAB ////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function renderCharactersTabContent() {
  const tableHeader = document.getElementById("bb-table-header");
  const tbody = document.getElementById("bb-variable-list");
  if (!tbody || !tableHeader) return;

  const chars = g_tempProjectCharacters;
  const prefix = "ch_";

  tableHeader.innerHTML = `
    <th><div class="bb-table-id">Character ID <i class="fa-solid fa-circle-plus bb-btn-create" title="Create New"></i></div></th>
    <th>Actions</th>
  `;

  tbody.innerHTML = "";

  const visibleChars = chars
    .map((a, i) => ({ char: a, index: i }))
    .filter((item) => item.char.id.toLowerCase().includes(g_filterText));

  if (visibleChars.length === 0) {
    const columnsSpan = 2;
    tbody.innerHTML = `<tr><td colspan="${columnsSpan}">No characters matched the criteria.</td></tr>`;
    return;
  }

  visibleChars.forEach(({ char: anchor, index }) => {
    const mainRow = document.createElement("tr");
    const rawDisplayId = anchor.id.substring(3);

    mainRow.innerHTML = `
      <td>
        <div class="bb-id-wrapper">
          <div class="bb-id-container">
            <span class="bb-prefix">${prefix}</span>
            <input type="text" class="bb-input-id-raw" value="${rawDisplayId}" data-index="${index}">
          </div>
        </div>
      </td>
      <td>
        <button class="bb-btn-used" data-index="${index}" title="Find references"><i class="fa-solid fa-magnifying-glass"></i></button>
        <button class="bb-btn-delete" data-index="${index}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
        ${g_selectCallback ? `<button class="bb-btn-select-choice" data-index="${index}">Select</button>` : ""}
      </td>
    `;

    if (g_selectCallback) {
      mainRow
        .querySelector(".bb-btn-select-choice")
        .addEventListener("click", (e) => {
          const index = parseInt(e.target.dataset.index);
          const targetedTempItem = chars[index];

          if (g_hasUnsavedChanges) {
            const targets = getChanges();
            const listBreakdown = targets.join(" and ");
            const msg = `You have unapplied changes in the blackboard: ${listBreakdown}. Apply changes before selecting this character?`;
            Modals.showInfoModal(
              Modals.Level.TOOLS,
              "Unapplied Changes",
              msg,
              "Yes",
              () => {
                saveChanges();
                const freshDataset = g_dialogueAnchors;
                const freshItem = freshDataset.find(
                  (anchor) => anchor.uuid === targetedTempItem.uuid,
                );
                g_selectCallback(structuredClone(freshItem));
                close();
              },
              "No",
              () => {
                const trueDataset = g_dialogueAnchors;
                const trueItem = trueDataset.find(
                  (anchor) => anchor.uuid === targetedTempItem.uuid,
                );
                if (trueItem) {
                  g_selectCallback(structuredClone(trueItem));
                  close();
                } else {
                  Modals.showInfoModal(
                    Modals.Level.TOOLS,
                    `Alert`,
                    `"Cannot select a newly created anchor without applying changes first."`,
                    "OK",
                  );
                }
              },
              "Cancel",
            );
          } else {
            const trueDataset = g_projectCharacters;
            const trueItem = trueDataset.find(
              (anchor) => anchor.uuid === targetedTempItem.uuid,
            );
            g_selectCallback(structuredClone(trueItem));
            close();
          }
        });
    }

    mainRow
      .querySelector(".bb-btn-used")
      .addEventListener("click", async (e) => {
        const index = parseInt(e.target.dataset.index);
        const characterId = chars[index].id;
        const nodes = NodeView.getNodesUsingId(characterId);
        if (g_appState.dialogue.id) {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `Number of nodes in dialogue "${g_appState?.dialogue?.data?.name}" using "${characterId}" (doesn't include action parameters or text contents):\n\n${nodes.length}`,
            "OK",
          );
        } else {
          Modals.showInfoModal(
            Modals.Level.TOOLS,
            `Search Nodes`,
            `There is no dialogue currently opened.`,
            "OK",
          );
        }
      });

    const inputIdRaw = mainRow.querySelector(".bb-input-id-raw");
    inputIdRaw.addEventListener("input", (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const oldVal = e.target.value;
      const cleanedVal = oldVal.replace(/[^a-zA-Z0-9_-]/g, "");

      if (oldVal !== cleanedVal) {
        e.target.value = cleanedVal;
        const offset = oldVal.length - cleanedVal.length;
        e.target.setSelectionRange(start - offset, end - offset);
      }
    });
    inputIdRaw.addEventListener("change", async (e) => {
      const idx = parseInt(e.target.dataset.index);
      const oldFullId = chars[idx].id;
      let rawInput = e.target.value.trim();

      if (!rawInput) {
        e.target.value = oldFullId.substring(3);
        return;
      }

      const newFullId = prefix + rawInput;

      const duplicate = chars.some((v, i) => v.id === newFullId && i !== idx);
      if (duplicate) {
        Modals.showInfoModal(
          Modals.Level.TOOLS,
          `Alert`,
          `Character ID '${newFullId}' already exists.`,
          "OK",
        );
        e.target.value = oldFullId.substring(3);
        return;
      }

      if (chars[idx].id !== newFullId) {
        chars[idx].id = newFullId;
        markAsUnsaved();
        // onVariableChanged(idx, "id", newFullId, oldFullId);
      }
      e.target.value = rawInput;
    });

    mainRow.querySelector(".bb-btn-delete").addEventListener("click", (e) => {
      const idx = parseInt(e.target.dataset.index);
      const removedAnchor = chars[idx];
      Modals.showInfoModal(
        Modals.Level.TOOLS,
        "Confirm",
        `Delete '${removedAnchor.id}'?`,
        "Yes",
        () => {
          chars.splice(idx, 1);
          renderCurrentTabContent();
          markAsUnsaved();
          // onVariableDeleted(removedAnchor);
        },
        "No",
      );
    });

    tbody.appendChild(mainRow);
  });
}

//////////////////////////////////////////////////////////////////////////////
// UI ////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function updateApplyButtonState() {
  const button = document.getElementById("bb-btn-apply-changes");
  if (!button) return;
  button.disabled = !g_hasUnsavedChanges;
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function createNew() {
  if (
    g_currentTab === Tab.PROJECT_VARIABLES ||
    g_currentTab === Tab.DIALOGUE_VARIABLES
  ) {
    createNewVariable();
  } else if (
    g_currentTab === Tab.PROJECT_ACTIONS ||
    g_currentTab === Tab.DIALOGUE_ACTIONS
  ) {
    createNewAction();
  } else if (g_currentTab === Tab.DIALOGUE_ANCHORS) {
    createNewAnchor();
  } else if (g_currentTab === Tab.PROJECT_CHARACTERS) {
    createNewCharacter();
  }
}

function createNewAction() {
  const isDialogue = g_currentTab === Tab.DIALOGUE_ACTIONS;
  const activeDataset = isDialogue
    ? g_tempDialogueActions
    : g_tempProjectActions;
  const prefix = isDialogue ? "da_" : "pa_";

  let baseName = "new_action";
  let uniqueId = prefix + baseName;
  let counter = 1;

  while (activeDataset.some((action) => action.id === uniqueId)) {
    uniqueId = `${prefix}${baseName}_${counter}`;
    counter++;
  }

  const newAction = {
    uuid: crypto.randomUUID(),
    id: uniqueId,
    description: "",
  };

  activeDataset.push(newAction);
  renderCurrentTabContent();
  markAsUnsaved();
  // onActionCreated(newAction);
}

function createNewVariable() {
  const isDialogue = g_currentTab === Tab.DIALOGUE_VARIABLES;
  const activeDataset = isDialogue
    ? g_tempDialogueVariables
    : g_tempProjectVariables;
  const prefix = isDialogue ? "dv_" : "pv_";

  let baseName = "new_variable";
  let uniqueId = prefix + baseName;
  let counter = 1;

  while (activeDataset.some((v) => v.id === uniqueId)) {
    uniqueId = `${prefix}${baseName}_${counter}`;
    counter++;
  }

  const newVar = {
    uuid: crypto.randomUUID(),
    id: uniqueId,
    type: "text",
    canWrite: true,
    isInternal: isDialogue ? true : false,
    description: "",
  };
  if (isDialogue) newVar.default_value = "";

  activeDataset.push(newVar);
  renderCurrentTabContent();
  markAsUnsaved();
  // onVariableCreated(newVar);
}

function createNewAnchor() {
  const activeDataset = g_tempDialogueAnchors;
  const prefix = "an_";

  let baseName = "new_anchor";
  let uniqueId = prefix + baseName;
  let counter = 1;

  while (activeDataset.some((anchor) => anchor.id === uniqueId)) {
    uniqueId = `${prefix}${baseName}_${counter}`;
    counter++;
  }

  const newAnchor = {
    uuid: crypto.randomUUID(),
    id: uniqueId,
    description: "",
  };

  activeDataset.push(newAnchor);
  renderCurrentTabContent();
  markAsUnsaved();
  // onActionCreated(newAnchor);
}

function createNewCharacter() {
  const activeDataset = g_tempProjectCharacters;
  const prefix = "ch_";

  let baseName = "new_character";
  let uniqueId = prefix + baseName;
  let counter = 1;

  while (activeDataset.some((char) => char.id === uniqueId)) {
    uniqueId = `${prefix}${baseName}_${counter}`;
    counter++;
  }

  const newChar = {
    uuid: crypto.randomUUID(),
    id: uniqueId,
    description: "",
  };

  activeDataset.push(newChar);
  renderCurrentTabContent();
  markAsUnsaved();
  // onActionCreated(newAnchor);
}

function markAsUnsaved() {
  g_hasUnsavedChanges = true;
  updateApplyButtonState();
}

export function askIfSaveChanges() {
  const targets = getChanges();
  const listBreakdown = targets.join(" and ");
  const messageText = `Are you sure you want to apply the changes to: ${listBreakdown}?`;
  Modals.showInfoModal(
    Modals.Level.TOOLS,
    "Confirm Apply Changes",
    messageText,
    "Yes",
    () => {
      saveChanges();
      g_updateUI();
    },
    "No",
  );
}

function saveChanges() {
  const changedIds = [];

  const originalProjectVarsMap = new Map(
    g_projectVariables.map((variable) => [variable.uuid, variable]),
  );
  g_tempProjectVariables.forEach((tempVar) => {
    const originalVar = originalProjectVarsMap.get(tempVar.uuid);
    if (originalVar && originalVar.id !== tempVar.id) {
      changedIds.push({ oldId: originalVar.id, newId: tempVar.id });
    }
  });

  const originalDialogueVarsMap = new Map(
    g_dialogueVariables.map((variable) => [variable.uuid, variable]),
  );
  g_tempDialogueVariables.forEach((tempVar) => {
    const originalVar = originalDialogueVarsMap.get(tempVar.uuid);
    if (originalVar && originalVar.id !== tempVar.id) {
      changedIds.push({ oldId: originalVar.id, newId: tempVar.id });
    }
  });

  const originalProjectActionsMap = new Map(
    g_projectActions.map((action) => [action.uuid, action]),
  );
  g_tempProjectActions.forEach((tempAction) => {
    const originalAction = originalProjectActionsMap.get(tempAction.uuid);
    if (originalAction && originalAction.id !== tempAction.id) {
      changedIds.push({ oldId: originalAction.id, newId: tempAction.id });
    }
  });

  const originalDialogueActionsMap = new Map(
    g_dialogueActions.map((action) => [action.uuid, action]),
  );
  g_tempDialogueActions.forEach((tempAction) => {
    const originalAction = originalDialogueActionsMap.get(tempAction.uuid);
    if (originalAction && originalAction.id !== tempAction.id) {
      changedIds.push({ oldId: originalAction.id, newId: tempAction.id });
    }
  });

  const originalDialogueAnchorsMap = new Map(
    g_dialogueAnchors.map((anchor) => [anchor.uuid, anchor]),
  );
  g_tempDialogueAnchors.forEach((tempAnchor) => {
    const originalAnchor = originalDialogueAnchorsMap.get(tempAnchor.uuid);
    if (originalAnchor && originalAnchor.id !== tempAnchor.id) {
      changedIds.push({ oldId: originalAnchor.id, newId: tempAnchor.id });
    }
  });

  const originalProjectCharactersMap = new Map(
    g_projectCharacters.map((char) => [char.uuid, char]),
  );
  g_tempProjectCharacters.forEach((tempChar) => {
    const originalChar = originalProjectCharactersMap.get(tempChar.uuid);
    if (originalChar && originalChar.id !== tempChar.id) {
      changedIds.push({ oldId: originalChar.id, newId: tempChar.id });
    }
  });

  const numNodesUpdated = NodeView.propagateIdChanges(changedIds);

  g_projectVariables = structuredClone(g_tempProjectVariables);
  g_dialogueVariables = structuredClone(g_tempDialogueVariables);
  g_projectActions = structuredClone(g_tempProjectActions);
  g_dialogueActions = structuredClone(g_tempDialogueActions);
  g_dialogueAnchors = structuredClone(g_tempDialogueAnchors);
  g_projectCharacters = structuredClone(g_tempProjectCharacters);

  NodeView.updateAllNodesHtml(false); // don't mark as unsaved
  Inspector.refreshView();

  // NOTE: changes to project and dialogue blackboards are immediately saved
  // to file

  g_appState.saveProjectData(true);
  g_appState.saveDialogueData(false);

  g_hasUnsavedChanges = false;
  updateApplyButtonState();
}

function getChanges() {
  const projectActionsChanged =
    JSON.stringify(g_projectActions) !== JSON.stringify(g_tempProjectActions);
  const dialogueActionsChanged =
    JSON.stringify(g_dialogueActions) !== JSON.stringify(g_tempDialogueActions);
  const projectVarsChanged =
    JSON.stringify(g_projectVariables) !==
    JSON.stringify(g_tempProjectVariables);
  const dialogueVarsChanged =
    JSON.stringify(g_dialogueVariables) !==
    JSON.stringify(g_tempDialogueVariables);
  const dialogueAnchorsChanged =
    JSON.stringify(g_dialogueAnchors) !== JSON.stringify(g_tempDialogueAnchors);
  const projectCharactersChanged =
    JSON.stringify(g_projectCharacters) !==
    JSON.stringify(g_tempProjectCharacters);

  let targets = [];
  if (projectActionsChanged) targets.push("Project Actions");
  if (dialogueActionsChanged) targets.push("Dialogue Actions");
  if (projectVarsChanged) targets.push("Project Variables");
  if (dialogueVarsChanged) targets.push("Dialogue Variables");
  if (dialogueAnchorsChanged) targets.push("Dialogue Anchors");
  if (projectCharactersChanged) targets.push("Project Characters");

  return targets;
}

//////////////////////////////////////////////////////////////////////////////
// EVENTS ////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function onVariableChanged(index, field, newValue, oldValue) {}

function onVariableCreated(variable) {}

function onVariableDeleted(variable) {}

function onActionCreated(action) {}

function onActionDeleted(action) {}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// NOTE: uses blackboard.css

import { Extension } from "./constants.js";
import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_filterText = "";
let g_appState = null;
let g_updateUI = null;
let g_dialogueFiles = [];
let g_onOpenDialogue = null;
let g_onCreateDialogue = null;
let g_onDeleteDialogue = null;
let g_dialogueListElement;

export function open(
  appState,
  updateUI,
  onOpenDialogue,
  onCreateDialogue,
  onDeleteDialogue,
) {
  g_dialogueListElement = document.getElementById("dialogue-list-overlay");

  g_appState = appState;
  g_updateUI = updateUI;
  g_dialogueFiles = [...g_appState.project.dialoguesList];
  g_onOpenDialogue = onOpenDialogue;
  g_onCreateDialogue = onCreateDialogue;
  g_onDeleteDialogue = onDeleteDialogue;
  g_filterText = "";

  g_dialogueListElement.innerHTML = `
    <div id="dialogue-list-panel" class="bb-panel">
      <div class="bb-header">
        <h2><i class="fa-solid fa-comments"></i><span>Dialogue Files</span></h2>
        <button class="bb-close-btn" id="dl-btn-close-panel"><i class="fa-solid fa-xmark"></i></button>
      </div>
      
      <div class="bb-toolbar">        
        <div class="bb-filter-container">
          <span class="bb-search-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input type="text" class="bb-filter-input" id="dl-filter-input" placeholder="Filter by file name...">
        </div>
      </div>

      <div class="bb-content">
        <table class="bb-table">
          <thead>
            <tr>
              <th><div class="bb-table-id">File Name <i class="fa-solid fa-circle-plus bb-btn-create" title="Create New"></i></div></th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="dl-dialogue-list"></tbody>
        </table>
        <div class="bb-content-down-buttons">
          <button id="dl-btn-create-2">Create New</button>
        </div>
      </div>       
    </div>
  `;

  document
    .getElementById("dl-btn-close-panel")
    .addEventListener("click", () => close());

  document.querySelector(".bb-btn-create").addEventListener("click", () => {
    g_onCreateDialogue();
    close();
  });
  document.querySelector("#dl-btn-create-2").addEventListener("click", () => {
    g_onCreateDialogue();
    close();
  });

  const filterInput = document.getElementById("dl-filter-input");
  filterInput.addEventListener("input", (e) => {
    g_filterText = e.target.value.toLowerCase().trim();
    renderDialogueList();
  });

  renderDialogueList();
  g_dialogueListElement.style.display = "block";
  g_updateUI();
}

export function close() {
  g_dialogueListElement.style.display = "none";
  g_dialogueListElement.innerHTML = "";

  g_appState = null;
  g_dialogueFiles = [];
  g_onOpenDialogue = null;
  g_onCreateDialogue = null;
  g_onDeleteDialogue = null;

  g_updateUI();
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function renderDialogueList() {
  const tbody = document.getElementById("dl-dialogue-list");
  if (!tbody) return;

  tbody.innerHTML = "";

  const visibleDialogues = g_dialogueFiles
    .map((filename, i) => ({ filename, index: i }))
    .filter((item) => item.filename.toLowerCase().includes(g_filterText));

  if (visibleDialogues.length === 0) {
    tbody.innerHTML = `<tr><td colspan="2">No file names matched the criteria.</td></tr>`;
    return;
  }

  visibleDialogues.forEach(({ filename, index }) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <div class="bb-id-wrapper">
          <div class="bb-filename-container">
            <input type="text" class="bb-input-filename" value="${filename}.${Extension.TOOL_DIALOGUE}" readonly>
          </div>
        </div>
      </td>
      <td>
        <button class="bb-btn-select-choice" data-index="${index}">Open</button>
        <button class="bb-btn-delete" data-index="${index}" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
      </td>
    `;

    row
      .querySelector(".bb-btn-select-choice")
      .addEventListener("click", (e) => {
        const idx = parseInt(e.target.dataset.index);
        g_onOpenDialogue(g_dialogueFiles[idx]);
        close();
      });

    row.querySelector(".bb-btn-delete").addEventListener("click", async (e) => {
      const index = parseInt(e.target.dataset.index);
      const targetFile = g_dialogueFiles[index];
      if (await g_onDeleteDialogue(targetFile)) {
        g_dialogueFiles = [...g_appState.project.dialoguesList];
        renderDialogueList();
      }
    });

    tbody.appendChild(row);
  });
}

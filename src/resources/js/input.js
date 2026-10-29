/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { saveCurrentDialogue } from "../main.js";
import * as NodeView from "./node-view.js";
import * as Log from "./logger.js";

let g_appState;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(appState) {
  g_appState = appState;

  window.addEventListener("keydown", (event) => {
    // const active = document.activeElement;
    // const isTyping =
    //   active.tagName === "INPUT" ||
    //   active.tagName === "TEXTAREA" ||
    //   active.isContentEditable;
    //////////////////
    const eventKey = event.key.toLowerCase();
    //////////////////
    if (event.ctrlKey && eventKey === "s") {
      event.preventDefault();
      saveCurrentDialogue();
    }
    //////////////////
    let checkShortcuts = true;
    if (document.querySelector(".modal-overlay")) {
      checkShortcuts = false;
    }
    if (document.querySelector("#blackboard-panel")) {
      checkShortcuts = false;
    }
    if (document.querySelector(".te-panel")) {
      checkShortcuts = false;
    }
    if (document.querySelector("#dialogue-list-panel")) {
      checkShortcuts = false;
    }
    if (!checkShortcuts) return;
    //////////////////
    if (event.ctrlKey && eventKey === "z") {
      event.preventDefault();
      g_appState.undo();
    } else if (event.ctrlKey && eventKey === "y") {
      event.preventDefault();
      g_appState.redo();
    } else if (event.ctrlKey && eventKey === "d") {
      event.preventDefault();
      NodeView.duplicateSelectedNodes();
    } else if (eventKey === "delete" || eventKey === "backspace") {
      event.preventDefault();
      NodeView.onDeleteKeyDown();
    }
  });
}

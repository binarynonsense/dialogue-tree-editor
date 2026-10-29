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

  // KEYS ////////////////////////////////////////////////////////////////////

  window.addEventListener("keydown", (event) => {
    const eventKey = event.key.toLowerCase();
    // global
    if (event.ctrlKey && eventKey === "s") {
      event.preventDefault();
      saveCurrentDialogue();
    }
    // node view only
    if (!NodeView.isActive()) return;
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

    // const active = document.activeElement;
    // const isTyping =
    //   active.tagName === "INPUT" ||
    //   active.tagName === "TEXTAREA" ||
    //   active.isContentEditable;
  });

  // POINTER / MOUSE ////////////////////////////////////////////////////////

  window.addEventListener(
    "pointerdown",
    (event) => {
      NodeView.onMouseDown(event);
    },
    true,
  );

  window.addEventListener(
    "pointermove",
    (event) => {
      NodeView.onMouseMove(event);
    },
    true,
  );

  window.addEventListener(
    "pointerup",
    (event) => {
      NodeView.onMouseUp(event);
    },
    true,
  );
}

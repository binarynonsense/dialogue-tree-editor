/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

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
    if (event.ctrlKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      g_appState.undo();
    } else if (event.ctrlKey && event.key.toLowerCase() === "y") {
      event.preventDefault();
      g_appState.redo();
    }
  });
}

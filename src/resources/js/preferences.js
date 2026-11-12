/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// NOTE: uses blackboard.css

import { Extension } from "./constants.js";
import * as Workspace from "./workspace.js";
import * as Modals from "./modals/modals.js";
import * as Path from "./path-utils.js";
import { rebuildDialoguesList, updateUI } from "../main.js";
import * as Log from "./logger.js";

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_appState = null;
let g_updateUI = null;
let g_container;

export function open(appState, updateUI) {
  g_container = document.getElementById("preferences-overlay");
  g_appState = appState;
  g_updateUI = updateUI;
}

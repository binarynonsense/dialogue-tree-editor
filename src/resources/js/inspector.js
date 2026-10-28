/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Nodes from "./nodes/nodes.js";
import * as Log from "./logger.js";

let g_appState;
let g_selectedNodeElement;
let g_selectedNodeData;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(appState, updateUI) {
  g_appState = appState;
}

export function reset() {
  canvasBackgroundClicked();
}

export function getSelectedNodeElement() {
  return g_selectedNodeElement;
}
export function getSelectedNodeData() {
  return g_selectedNodeData;
}

//////////////////////////////////////////////////////////////////////////////
// EVENTS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function canvasBackgroundClicked() {
  g_selectedNodeElement = undefined;
  g_selectedNodeData = undefined;

  const badge = document.getElementById("ins-node-badge");
  badge.textContent = "No Node Selected";

  const container = document.querySelector("#inspector-body");
  container.innerHTML = "";
}

export function nodeElementRemoved(nodeElement, nodeId) {
  if (g_selectedNodeElement === nodeElement) {
    canvasBackgroundClicked();
  }
}

export function nodeElementUnselected(nodeElement) {
  if (g_appState.selection.selectedNodes.size == 1) {
    const [id, nodeElement] = g_appState.selection.selectedNodes
      .entries()
      .next().value;
    const nodeInfo = g_appState.editor.getNodeFromId(id);
    nodeElementSelected(nodeElement, nodeInfo);
  } else {
    canvasBackgroundClicked();
  }
}

export function nodeElementSelected(nodeElement, nodeInfo) {
  g_selectedNodeElement = nodeElement;
  g_selectedNodeData = nodeInfo;

  if (!nodeInfo) {
    canvasBackgroundClicked();
    return;
  }

  const badge = document.getElementById("ins-node-badge");
  const container = document.querySelector("#inspector-body");

  if (g_appState.selection.selectedNodes.size > 1) {
    badge.textContent = "Multiple nodes selected";
    container.innerHTML = `
    <div id="ins-group-multiselection" class="inspector-empty-wrapper">
      <p class="inspector-notice-text">
        Can't edit multiple nodes at once.
      </p>
    </div>
        `;
    return;
  }

  Nodes.showInInspector(badge, container, nodeElement, nodeInfo);
  return;
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function refreshView() {
  if (g_selectedNodeElement && g_selectedNodeData) {
    const freshData = g_appState.editor.getNodeFromId(g_selectedNodeData.id);
    if (freshData) {
      g_selectedNodeData = freshData;
    }
    nodeElementSelected(g_selectedNodeElement, g_selectedNodeData);
  }
}

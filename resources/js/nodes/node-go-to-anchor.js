/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeGoToAnchor extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.GO_TO_ANCHOR;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title cyan-bg">Go to Anchor</div>
  <div class="node-body">
    <div class="readonly-input-view field-anchor_id"></div>
    <input type="text" df-anchor_id style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { anchor_id: "" }, 1, 0);
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  //   _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbVariablesMap, bbActionsMap) {
  //     // this._nvUpdateNodeHtmlVariables(nodeElement, nodeInfo, bbVariablesMap);
  //     return true;
  //   }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  //   _insAddAll(container, nodeElement, nodeInfo) {
  //     container.innerHTML = "";
  //     // this._insAddId(0, container, nodeElement, nodeInfo);
  //     // this._insAddValue(0, container, nodeElement, nodeInfo);
  //   }
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeSetVar extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.SET_VAR;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title pink-bg">Set Variable</div>
  <div class="node-body">
    <div class="readonly-input-view field-var_id" data-index="0"></div>
    <div class="readonly-input-view field-var_val" data-index="0"></div>
    <input type="text" df-var_id_0 style="display: none;">
    <input type="text" df-var_val_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(
      this._type,
      { var_id_0: "", var_val_0: "" },
      1,
      1,
    );
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(
    nodeElement,
    nodeInfo,
    bbVariablesMap,
    bbActionsMap,
    bbAnchorsMap,
  ) {
    this._nvUpdateNodeHtmlVariables(nodeElement, nodeInfo, bbVariablesMap);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
    this._insAddBlackboardValue(0, container, nodeElement, nodeInfo);
  }
}

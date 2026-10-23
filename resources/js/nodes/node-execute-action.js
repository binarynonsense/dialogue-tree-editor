/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeExecuteAction extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.EXECUTE_ACTION;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title pink-bg">Execute Action</div>
  <div class="node-body">
    <div class="readonly-input-view field-action_id" data-index="0"></div>
    <div class="readonly-input-view field-params" data-index="0"></div>
    <input type="text" df-action_id_0 style="display: none;">
    <input type="text" df-params_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(
      this._type,
      { action_id_0: "", params_0: "" },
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
    this._nvUpdateNodeHtmlActions(nodeElement, nodeInfo, bbActionsMap);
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

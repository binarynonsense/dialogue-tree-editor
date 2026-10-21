/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./node-types.js";
import * as Log from "../logger.js";

export class NodeCheckVar extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.CHECK_VAR;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title purple-bg">Check Variable</div>
  <div class="node-body">
    <div class="readonly-input-view field-var_id" data-index="0"></div>
    <div class="readonly-select-view field-condition" data-index="0"></div>
    <div class="readonly-input-view field-var_val" data-index="0"></div>
    <input type="text" df-var_id_0 style="display: none;">
    <select df-condition_0 style="display: none;">
      <option value="equal">=</option>
      <option value="greater">&gt;</option>
      <option value="greaterOrEqual">&gt;=</option>
      <option value="less">&lt;</option>
      <option value="lessOrEqual">&lt;=</option>
    </select>
    <input type="text" df-var_val_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    const nodeId = this._nvAddNewNode(
      this._type,
      { var_id_0: "", var_val_0: "", condition_0: "equal" },
      1,
      2,
    );

    if (!nodeId) return undefined;

    const nodeEl = document.getElementById(`node-${nodeId}`);
    if (nodeEl) {
      this._addPinTitles(nodeEl);
    }
    return nodeId;
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbVariablesMap, bbActionsMap) {
    // check pins
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, 2);
    this._addPinTitles(nodeElement);
    //
    this._nvUpdateNodeHtmlVariables(nodeElement, nodeInfo, bbVariablesMap);
    return true;
  }

  _addPinTitles(nodeElement) {
    const pinTrue = nodeElement.querySelector(".outputs .output_1");
    const pinFalse = nodeElement.querySelector(".outputs .output_2");
    if (pinTrue) pinTrue.setAttribute("title", "Condition True");
    if (pinFalse) pinFalse.setAttribute("title", "Condition False");
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddId(0, container, nodeElement, nodeInfo);
    this._insAddCondition(0, container, nodeElement, nodeInfo);
    this._insAddValue(0, container, nodeElement, nodeInfo);
  }
}

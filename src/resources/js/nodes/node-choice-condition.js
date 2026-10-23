/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeChoiceCondition extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.CHOICE_CONDITION;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title orange-bg">Choice Condition</div>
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
    return this._nvAddNewNode(
      this._type,
      { var_id_0: "", var_val_0: "", condition_0: "equal" },
      1,
      1,
    );
  }

  nvIsNewConnectionValid(connection, sourceNodeInfo, targetNodeInfo) {
    const errorMessage = super.nvIsNewConnectionValid(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );
    if (errorMessage) return errorMessage;

    if (sourceNodeInfo.name === this._type) {
      // const { output_id, input_id, output_class, input_class } = connection;
      // TODO: allow chained choice conditions??
      if (
        targetNodeInfo.name !== Type.CHOICE_TEXT &&
        targetNodeInfo.name !== Type.CHOICE_CONDITION
      ) {
        return "A Choice Condition node's output can only be connected to a Choice Text node or to another Choice Condition Node.";
      }
    }

    if (targetNodeInfo.name === this._type) {
      if (
        sourceNodeInfo.name !== Type.SHOW_CHOICES &&
        sourceNodeInfo.name !== Type.CHOICE_CONDITION
      ) {
        return "A Choice Condition node's input can only be connected to a Show Choices node or to another Choice Condition Node.";
      }
    }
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
    this._insAddCondition(0, container, nodeElement, nodeInfo);
    this._insAddBlackboardValue(0, container, nodeElement, nodeInfo);
  }
}

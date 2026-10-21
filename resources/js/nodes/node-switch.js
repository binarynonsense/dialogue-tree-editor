/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./node-types.js";
import * as Log from "../logger.js";

// the output values are stored all in one only input as, at least
// right now, that feels easier thatn having dynamic inputs to add / remove

export class NodeSwitch extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.SWITCH;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title yellow-bg">Switch</div>
  <div class="node-body">
    <div class="readonly-input-view field-var_id" data-index="0"></div>    
    <input type="text" df-var_id_0 style="display: none;">
    <input type="text" df-var_val_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    const nodeId = this._nvAddNewNode(
      this._type,
      { var_id_0: "", var_val_0: "" },
      1,
      1,
    );
    if (!nodeId) return undefined;
    const nodeEl = document.getElementById(`node-${nodeId}`);
    if (nodeEl) {
      this._addPinTitles(nodeEl);
    }
    return nodeId;
  }

  nvOnConnectionCreated(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo.name === this._type) {
    }
  }

  nvOnConnectionRemoved(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo && sourceNodeInfo.name === this._type) {
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbVariablesMap, bbActionsMap) {
    const result = nodeInfo.data.var_val_0
      ? nodeInfo.data.var_val_0
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean) // remove "", undefined or null
      : [];
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, result.length + 1);
    Log.test(result.length);
    this._addPinTitles(nodeElement, nodeInfo, result);
    //
    this._nvUpdateNodeHtmlVariables(nodeElement, nodeInfo, bbVariablesMap);
    return true;
  }

  _addPinTitles(nodeElement, nodeInfo, result) {
    if (!nodeElement) return;
    const outputs = nodeElement.querySelectorAll(".outputs .output");
    outputs.forEach((output, index) => {
      if (index < result.length) {
        output.setAttribute("title", result[index]);
      } else {
        output.setAttribute("title", "default");
      }
    });
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddId(0, container, nodeElement, nodeInfo);
    this._insAddValue(0, container, nodeElement, nodeInfo);
  }

  _insUpdateNodeInfo(nodeInfo, updatedData) {
    const result = updatedData.var_val_0
      ? updatedData.var_val_0
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean) // remove "", undefined or null
      : [];
    const nodeElement = document.getElementById(`node-${nodeInfo.id}`);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, result.length + 1);
    ////
    this._addPinTitles(nodeElement, nodeInfo, result);
    /////
    nodeInfo.data = updatedData;
    this._editor.updateNodeDataFromId(nodeInfo.id, updatedData);
    this._editor.dispatch("nodeInfoChanged", nodeInfo.id);
  }
}

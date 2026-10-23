/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node, separateValues } from "./node.js";
import { Type } from "./nodes.js";
import * as Blackboard from "../blackboard.js";
import * as Log from "../logger.js";

// NOTE: the output values are stored all in only one input (var_val_0) as, at
// least right now, that feels easier than having dynamic inputs to add / remove

export class NodeSwitch extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.BRANCH_VALUES;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title purple-bg">Branch (Values)</div>
  <div class="node-body">
    <div class="readonly-input-view field-var_id" data-index="0"></div>
    <div class="readonly-select-view field-condition" data-index="0">=</div>    
    <div class="readonly-input-view field-var_val" data-index="0"></div>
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
    const result = separateValues(nodeInfo.data.var_val_0);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, result.length + 1);
    this._addPinTitles(nodeElement, nodeInfo, result);
    //
    this._nvUpdateNodeHtml(nodeElement, nodeInfo, bbVariablesMap);
    return true;
  }

  _addPinTitles(nodeElement, nodeInfo, result) {
    if (!nodeElement) return;
    const outputs = nodeElement.querySelectorAll(".outputs .output");
    outputs.forEach((output, index) => {
      if (result && index < result.length) {
        output.setAttribute("title", result[index]);
      } else {
        output.setAttribute("title", "default");
      }
    });
  }

  _nvUpdateNodeHtml(nodeElement, nodeInfo, bbVariablesMap) {
    const nodeInfoData = nodeInfo.data;
    const varIdDivs = nodeElement.querySelectorAll(".field-var_id");

    const result = separateValues(nodeInfoData.var_val_0);

    varIdDivs.forEach((varIdDiv) => {
      // id
      const index = varIdDiv.dataset.index;
      let activeVarType = "text";
      if (!bbVariablesMap)
        bbVariablesMap = Blackboard.getCombinedVariablesMap();
      if (nodeInfoData["var_id_" + index]) {
        const variableDef = bbVariablesMap.get(nodeInfoData["var_id_" + index]);
        if (variableDef) {
          activeVarType = variableDef.type;
          varIdDiv.textContent = nodeInfoData["var_id_" + 0];
          varIdDiv.classList.remove("ins-node-error");
          varIdDiv.classList.remove("is-placeholder");
        } else {
          varIdDiv.textContent = `⚠️ ${nodeInfoData["var_id_" + index]}`;
          varIdDiv.classList.add("ins-node-error");
          varIdDiv.classList.remove("is-placeholder");
        }
      } else {
        varIdDiv.textContent = "(No variable chosen)";
        varIdDiv.classList.add("is-placeholder");
        varIdDiv.classList.remove("ins-node-error");
      }
      // value
      const varValDiv = nodeElement.querySelector(
        `.field-var_val[data-index="${index}"]`,
      );
      if (varValDiv) {
        const rawVal = nodeInfoData["var_val_" + index];
        if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
          let areAllValid = true;
          if (activeVarType === "bool") {
            for (let index = 0; index < result.length; index++) {
              const value = result[index];
              const trimmed = String(value).trim();
              if (trimmed !== "true" && trimmed !== "false") {
                areAllValid = false;
                break;
              }
            }
          } else if (activeVarType === "number") {
            for (let index = 0; index < result.length; index++) {
              const value = result[index];
              const trimmed = String(value).trim();
              if (
                !/^-?\d*\.?\d*$/.test(trimmed) &&
                trimmed !== "" &&
                trimmed !== "-"
              ) {
                areAllValid = false;
                break;
              }
            }
          } else {
            // TODO: check all had double quotes or just admit anything?
          }
          if (result.length === 0 || !areAllValid) {
            varValDiv.textContent = `⚠️ ${rawVal}`;
            varValDiv.classList.add("ins-node-error");
            varValDiv.classList.remove("is-placeholder");
          } else {
            varValDiv.textContent = result.join(" | ");
            varValDiv.classList.remove("ins-node-error");
            varValDiv.classList.remove("is-placeholder");
          }
        } else {
          varValDiv.textContent = "(No value entered)";
          varValDiv.classList.add("is-placeholder");
          varValDiv.classList.remove("ins-node-error");
        }
      }
    });
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
    this._insAddBlackboardValue(0, container, nodeElement, nodeInfo);
  }

  _insUpdateNodeInfo(nodeInfo, updatedData) {
    const result = separateValues(updatedData.var_val_0);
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

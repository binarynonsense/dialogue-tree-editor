/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node, getOrderedDataValues } from "./node.js";
import { Type } from "./nodes.js";
import * as Blackboard from "../blackboard.js";
import * as Log from "../logger.js";

export class NodeBranchValues extends Node {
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
  </div>`;
    return html;
  }

  nvAddNewNode() {
    const nodeId = this._nvAddNewNode(this._type, { var_id_0: "" }, 1, 1);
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

  _nvUpdateNodeHtmlAll(
    nodeElement,
    nodeInfo,
    bbVariablesMap,
    bbActionsMap,
    bbAnchorsMap,
  ) {
    const values = getOrderedDataValues(nodeInfo.data);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, values.length + 1);
    this._addPinTitles(nodeElement, nodeInfo);
    this._nvUpdateNodeHtml(nodeElement, nodeInfo, bbVariablesMap);
    return true;
  }

  _addPinTitles(nodeElement, nodeInfo) {
    if (!nodeElement) return;
    const values = getOrderedDataValues(nodeInfo.data);
    const outputs = nodeElement.querySelectorAll(".outputs .output");
    outputs.forEach((output, index) => {
      if (values && index < values.length) {
        output.setAttribute("title", values[index] || "{empty}");
      } else {
        output.setAttribute("title", "{other}");
      }
    });
  }

  _nvUpdateNodeHtml(nodeElement, nodeInfo, bbVariablesMap) {
    const nodeInfoData = nodeInfo.data;
    const varIdDiv = nodeElement.querySelector(".field-var_id");
    // id
    const index = varIdDiv.dataset.index; // 0
    const varId = "var_id_" + index;
    let activeVarType = "text";
    if (!bbVariablesMap) bbVariablesMap = Blackboard.getCombinedVariablesMap();
    if (nodeInfoData[varId]) {
      const varDef = bbVariablesMap.get(nodeInfoData[varId]);
      if (varDef) {
        activeVarType = varDef.type;
        varIdDiv.textContent = nodeInfoData[varId];
        varIdDiv.classList.remove("field-error");
        varIdDiv.classList.remove("field-placeholder");
      } else {
        varIdDiv.textContent = `${nodeInfoData[varId]}`;
        varIdDiv.classList.add("field-error");
        varIdDiv.classList.remove("field-placeholder");
      }
    } else {
      varIdDiv.textContent = "(No variable chosen)";
      varIdDiv.classList.add("field-placeholder");
      varIdDiv.classList.remove("field-error");
    }
    // values
    const varValDiv = nodeElement.querySelector(
      `.field-var_val[data-index="${index}"]`,
    );
    if (varValDiv) {
      const values = getOrderedDataValues(nodeInfo.data);
      let rawVal = "";
      let areAllValid = true;
      values.forEach((value, index) => {
        if (index > 0) rawVal += `<span style="opacity: 0.5;"> | </span>`;
        rawVal += value;
        if (value && value !== "") {
          const isValid = this._isValueValid(value, activeVarType);
          if (!isValid) {
            areAllValid = false;
          }
        }
      });
      //
      if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
        if (!areAllValid) {
          varValDiv.innerHTML = `${rawVal}`;
          varValDiv.classList.add("field-error");
          varValDiv.classList.remove("field-placeholder");
        } else {
          varValDiv.innerHTML = `${rawVal}`;
          varValDiv.classList.remove("field-error");
          varValDiv.classList.remove("field-placeholder");
        }
      } else {
        varValDiv.innerHTML = "(No values entered)";
        varValDiv.classList.add("field-placeholder");
        varValDiv.classList.remove("field-error");
      }
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
    this._insAddValues(0, container, nodeElement, nodeInfo);
  }

  _insAddValues(index, container, nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data || {};
    const valueDataKey = "var_val_" + index;

    const getInputHtml = (index, value) => {
      return `
      <input
        type="text"
        id="${"ins-value-input-0-" + index}"
        class="inspector-input"
        placeholder="Add value here..."
        ${value ? `value= "${value}"` : ""}
      />
      `;
    };
    const addInputHandler = (nodeInfo, input, valueDataKey) => {
      input.addEventListener("input", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData[valueDataKey] = input.value || null;
        this._insUpdateNodeInfo(nodeInfo, updatedData);
        checkValues();
      });
    };

    ///
    const values = getOrderedDataValues(nodeInfo.data);
    let inputs = `<div id="ins-values-inputs" class="inspector-inputs-group"> `;
    values.forEach((value, index) => {
      inputs += getInputHtml(index, value);
    });
    inputs += `</div> `;
    ///
    const html = `
      <label
        class="inspector-label"
        >Values</label
      >
      <div class="inspector-buttons-group">
        <button
        type="button"
        id="ins-btn-values-add"
        class="inspector-btn"
        >
          <i class="fa-solid fa-plus"></i>
        </button>
        <button
        type="button"
        id="ins-btn-values-remove"
        class="inspector-btn"
        >
          <i class="fa-solid fa-minus"></i>
        </button>
      </div>
      ${inputs}
      <small class="inspector-help-text"
        >Each value corresponds to an output connection.\nAn extra connection is always added for the 'other' path used when no value matches the condition.</small
      >
      `;
    container.insertAdjacentHTML("beforeend", html);

    ////
    const idInput = container.querySelector("#ins-id-input-" + index);
    const addValueButton = container.querySelector("#ins-btn-values-add");
    const removeValueButton = container.querySelector("#ins-btn-values-remove");
    const inputsDiv = container.querySelector("#ins-values-inputs");
    ///
    values.forEach((value, index) => {
      addInputHandler(
        nodeInfo,
        container.querySelector("#ins-value-input-0-" + index),
        "var_val_0_" + index,
      );
    });

    ///

    const datasetId = idInput.dataset[`id-${index}`];
    const bb = Blackboard.getCombinedVariables();
    const bbData = bb.find((entry) => entry.id === datasetId);
    const bbDataType = bbData ? bbData.type : "text";

    addValueButton.addEventListener("click", () => {
      // const count = Object.keys(nodeInfoData).filter((key) =>
      //   key.startsWith("var_val_0_"),
      // ).length;
      const count = inputsDiv.childElementCount;
      const html = getInputHtml(count);
      inputsDiv.insertAdjacentHTML("beforeend", html);
      const updatedData = { ...nodeInfo.data };
      updatedData["var_val_0_" + count] = "";
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      checkValues();
      addInputHandler(
        nodeInfo,
        container.querySelector("#ins-value-input-0-" + count),
        "var_val_0_" + count,
      );
      // TODO: check data to see if correct?
    });

    removeValueButton.addEventListener("click", () => {
      const count = inputsDiv.childElementCount;
      if (count <= 0) return;
      inputsDiv.lastElementChild.remove();
      //
      const updatedData = { ...nodeInfo.data };
      delete updatedData["var_val_0_" + (count - 1)];
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      checkValues();
      // TODO: check data to see if correct?
    });

    const checkValues = () => {
      const values = getOrderedDataValues(nodeInfo.data);
      values.forEach((value, index) => {
        const input = container.querySelector("#ins-value-input-0-" + index);
        if (input) {
          if (value && value !== "") {
            const isValid = this._isValueValid(value, bbDataType);
            if (!isValid) {
              input.style.borderColor = "#dc3545";
            } else {
              input.style.borderColor = "";
            }
          } else {
            input.style.borderColor = "";
          }
        } else {
          Log.error("[Inspector] value with no input: " + index);
        }
      });
      //
      Log.test(values.length);
      if (values.length <= 0) {
        removeValueButton.disabled = true;
      } else {
        removeValueButton.disabled = false;
      }
    };

    checkValues();
  }

  _insUpdateNodeInfo(nodeInfo, updatedData) {
    if (!updatedData) updatedData = { ...nodeInfo.data };
    const values = getOrderedDataValues(updatedData);
    const nodeElement = document.getElementById(`node-${nodeInfo.id}`);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, values.length + 1);
    ////
    this._addPinTitles(nodeElement, nodeInfo);
    /////
    nodeInfo.data = updatedData;
    this._editor.updateNodeDataFromId(nodeInfo.id, updatedData);
    this._editor.dispatch("nodeInfoChanged", nodeInfo.id);
  }

  ////////////////////////////////////////////////////////////////////////////
  // HELPERS /////////////////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _isValueValid(value, type) {
    let isValid = true;
    if (type === "bool") {
      const trimmed = String(value).trim();
      if (trimmed !== "true" && trimmed !== "false") {
        isValid = false;
      }
    } else if (type === "number") {
      const trimmed = String(value).trim();
      if (!/^-?\d*\.?\d*$/.test(trimmed) && trimmed !== "" && trimmed !== "-") {
        isValid = false;
      }
    } else {
      // TODO: just admit anything?
    }
    return isValid;
  }
}

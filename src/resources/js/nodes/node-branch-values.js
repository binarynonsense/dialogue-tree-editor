/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node, getOrderedDataValues, escapeHtml } from "./node.js";
import { Type } from "./nodes.js";
import * as Blackboard from "../blackboard.js";
import * as Modals from "../modals/modals.js";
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

  nvAddNewNode(position) {
    const nodeId = this._nvAddNewNode(
      this._type,
      { var_id_0: "" },
      1,
      1,
      position,
    );
    if (!nodeId) return undefined;
    const nodeEl = document.getElementById(`node-${nodeId}`);
    if (nodeEl) {
      this._addPinTitles(nodeEl);
    }
    return nodeId;
  }

  customizeInfoForExport(nodeInfo) {
    nodeInfo.data.var_val_0 = getOrderedDataValues(nodeInfo.data);
    Object.keys(nodeInfo.data).forEach((key) => {
      if (key.startsWith("var_val_0_")) {
        delete nodeInfo.data[key];
      }
    });
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps) {
    const values = getOrderedDataValues(nodeInfo.data);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, values.length + 1);
    this._addPinTitles(nodeElement, nodeInfo);
    this._nvUpdateNodeHtml(nodeElement, nodeInfo, bbMaps?.variables);
    return true;
  }

  _addPinTitles(nodeElement, nodeInfo) {
    if (!nodeElement) return;
    const values = nodeInfo ? getOrderedDataValues(nodeInfo.data) : [];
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
    const idDiv = nodeElement.querySelector(".field-var_id");
    // id
    const index = idDiv.dataset.index; // 0
    const id = "var_id_" + index;
    let type = "text";
    let bbData;
    if (!bbVariablesMap) bbVariablesMap = Blackboard.getCombinedVariablesMap();
    if (nodeInfoData[id]) {
      bbData = bbVariablesMap.get(nodeInfoData[id]);
      idDiv.textContent = nodeInfoData[id];
      if (bbData) {
        type = bbData.type;
        idDiv.classList.remove("field-error");
        idDiv.classList.remove("field-warning");
      } else {
        idDiv.classList.add("field-error");
        idDiv.classList.remove("field-warning");
      }
    } else {
      idDiv.classList.remove("field-warning");
      idDiv.classList.add("field-error");
    }
    // values
    const valsDiv = nodeElement.querySelector(
      `.field-var_val[data-index="${index}"]`,
    );
    if (valsDiv) {
      const values = getOrderedDataValues(nodeInfo.data);
      let mixedVal = "";
      let noErrors = true;
      values.forEach((value, index) => {
        if (index > 0) mixedVal += ` `;
        mixedVal += `<span style="opacity: 0.5;">[</span>${escapeHtml(value)}<span style="opacity: 0.5;">]</span>`;
        const isValid = this._isValueValid(value, type, bbData);
        if (!isValid) {
          noErrors = false;
        }
      });
      const hasDuplicates = new Set(values).size !== values.length;
      //
      if (mixedVal !== undefined && mixedVal !== null) {
        valsDiv.innerHTML = `${mixedVal}`;
        valsDiv.classList.toggle("field-warning", hasDuplicates);
        valsDiv.classList.toggle("field-error", !noErrors);
      } else {
        // valsDiv.textContent = "(No values entered)";
        valsDiv.classList.add("field-warning");
        valsDiv.classList.remove("field-error");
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
    const idInput = container.querySelector("#ins-id-input-" + index);
    const datasetId = idInput.dataset[`id-${index}`];
    const bb = Blackboard.getCombinedVariables();
    const bbData = bb.find((entry) => entry.id === datasetId);
    const bbDataType = bbData ? bbData.type : "text";
    ///
    const getInputHtml = (index, value) => {
      return `
      <div class="inspector-buttons-subgroup">
        <input
          type="text"
          id="${"ins-value-input-0-" + index}"
          class="inspector-input"
          ${value ? `value="${escapeHtml(value)}"` : ""}
        />
        <button
          type="button"
          id="${"ins-value-input-optionsbutton-0-" + index}"
          class="inspector-btn"
          title="Options"
          >
            <i class="fa-solid fa-ellipsis-vertical"></i>
        </button>
      </div>
      `;
    };
    const addInputHandlers = (nodeInfo, input, button, dataKey, index) => {
      input.addEventListener("input", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData[dataKey] = input.value;
        this._insUpdateNodeInfo(nodeInfo, updatedData);
        checkValues();
      });
      button.addEventListener("click", () => {
        showModalValueOptions(nodeInfo, dataKey, index);
      });
    };
    ///
    const getSelectHtml = (index, value = "") => {
      let html = `
      <div class="inspector-buttons-subgroup">
        <select
        id="${"ins-value-select-0-" + index}"
        class="inspector-select">
      `;
      ///
      const includesOption = bbData.choice_options.includes(value);
      if (!includesOption) {
        html += `
            <option value="${escapeHtml(value)}" selected disabled>${escapeHtml(value)}</option>
          `;
      }
      bbData.choice_options.forEach((option) => {
        const isEqual = value === option;
        html += `
            <option value="${escapeHtml(option)}" ${isEqual ? "selected" : ""}>${escapeHtml(option)}</option>
          `;
      });
      ///
      html += `
        </select>
        <button
          type="button"
          id="${"ins-value-select-optionsbutton-0-" + index}"
          class="inspector-btn"
          title="Options"
          >
            <i class="fa-solid fa-ellipsis-vertical"></i>
        </button>
      </div>
      `;
      return html;
    };
    const addSelectHandlers = (nodeInfo, select, button, dataKey, index) => {
      select.addEventListener("input", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData[dataKey] = select.value;
        this._insUpdateNodeInfo(nodeInfo, updatedData);
        checkValues();
      });
      button.addEventListener("click", () => {
        showModalValueOptions(nodeInfo, dataKey, index);
      });
    };
    ///
    const values = getOrderedDataValues(nodeInfo.data);
    let inputs = `<div id="ins-values-inputs" class="inspector-inputs-group"> `;
    if (bbDataType === "choice") {
      values.forEach((value, index) => {
        inputs += getSelectHtml(index, value);
      });
    } else {
      values.forEach((value, index) => {
        inputs += getInputHtml(index, value);
      });
    }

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
    const addNewValueButton = container.querySelector("#ins-btn-values-add");
    const removeLastValueButton = container.querySelector(
      "#ins-btn-values-remove",
    );
    const inputsDiv = container.querySelector("#ins-values-inputs");
    ///
    if (bbDataType === "choice") {
      values.forEach((value, index) => {
        addSelectHandlers(
          nodeInfo,
          container.querySelector("#ins-value-select-0-" + index),
          container.querySelector("#ins-value-select-optionsbutton-0-" + index),
          "var_val_0_" + index,
          index,
        );
      });
    } else {
      values.forEach((value, index) => {
        addInputHandlers(
          nodeInfo,
          container.querySelector("#ins-value-input-0-" + index),
          container.querySelector("#ins-value-input-optionsbutton-0-" + index),
          "var_val_0_" + index,
          index,
        );
      });
    }

    ///

    addNewValueButton.addEventListener("click", () => {
      // const count = Object.keys(nodeInfoData).filter((key) =>
      //   key.startsWith("var_val_0_"),
      // ).length;
      this._nvSyncNodeInfo(nodeInfo);
      const count = inputsDiv.childElementCount;
      inputsDiv.insertAdjacentHTML(
        "beforeend",
        bbDataType === "choice" ? getSelectHtml(count) : getInputHtml(count),
      );
      if (bbDataType === "choice") {
        addSelectHandlers(
          nodeInfo,
          container.querySelector("#ins-value-select-0-" + count),
          container.querySelector("#ins-value-select-optionsbutton-0-" + count),
          "var_val_0_" + count,
          count,
        );
      } else {
        addInputHandlers(
          nodeInfo,
          container.querySelector("#ins-value-input-0-" + count),
          container.querySelector("#ins-value-input-optionsbutton-0-" + count),
          "var_val_0_" + count,
          count,
        );
      }
      //
      const updatedData = { ...nodeInfo.data };
      updatedData["var_val_0_" + count] = "";
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      checkValues();
      // brute force, rebuild all
      this._insAddAll(container, nodeElement, nodeInfo);
    });

    removeLastValueButton.addEventListener("click", () => {
      // this._nvSyncNodeInfo(nodeInfo);
      // const count = inputsDiv.childElementCount;
      // if (count <= 0) return;
      // inputsDiv.lastElementChild.remove();
      // this._nvDeleteNodeOutput(nodeElement, nodeInfo, count + 1);
      // //
      // const updatedData = { ...nodeInfo.data };
      // delete updatedData["var_val_0_" + (count - 1)];
      // this._insUpdateNodeInfo(nodeInfo, updatedData);
      // checkValues();
      const count = inputsDiv.childElementCount;
      if (count <= 0) return;
      inputsDiv.lastElementChild.remove();
      //
      const valueIndex = count - 1;
      this._insRemoveValue(nodeInfo, nodeElement, valueIndex);
      checkValues();
      // brute force, rebuild all
      this._insAddAll(container, nodeElement, nodeInfo);
    });

    const checkValues = () => {
      const values = getOrderedDataValues(nodeInfo.data);
      values.forEach((value, index) => {
        const input =
          bbDataType === "choice"
            ? container.querySelector("#ins-value-select-0-" + index)
            : container.querySelector("#ins-value-input-0-" + index);
        if (input) {
          const isValid = this._isValueValid(value, bbDataType, bbData);
          input.classList.toggle("inspector-field-error", !isValid);
          const isDuplicated =
            values.indexOf(input.value) !== -1 &&
            values.indexOf(input.value) !== values.lastIndexOf(input.value);
          input.classList.toggle("inspector-field-warning", isDuplicated);
        } else {
          Log.error("[Inspector] value with no input: " + index);
        }
      });
      //
      if (values.length <= 0) {
        removeLastValueButton.disabled = true;
      } else {
        removeLastValueButton.disabled = false;
      }
    };

    checkValues();

    /////////
    const showModalValueOptions = (nodeInfo, dataKey, valueIndex) => {
      Modals.showMenuModal(Modals.Level.NODE_VIEW, "Options", undefined, [
        {
          text: "Remove",
          callback: () => {
            this._insRemoveValue(nodeInfo, nodeElement, valueIndex);
            checkValues();
            // brute force, rebuild all
            this._insAddAll(container, nodeElement, nodeInfo);
          },
        },
        {
          text: "Move Up",
          callback: () => {
            this._insMoveValue(nodeInfo, nodeElement, valueIndex, true);
            checkValues();
            // brute force, rebuild all
            this._insAddAll(container, nodeElement, nodeInfo);
          },
          disabled: valueIndex <= 0,
        },
        {
          text: "Move Down",
          callback: () => {
            this._insMoveValue(nodeInfo, nodeElement, valueIndex, false);
            checkValues();
            // brute force, rebuild all
            this._insAddAll(container, nodeElement, nodeInfo);
          },
          disabled: valueIndex >= inputsDiv.childElementCount - 1,
        },
        {
          text: "Cancel",
          callback: () => {},
        },
      ]);
    };
  }

  _insUpdateNodeInfo(nodeInfo, updatedData) {
    if (!updatedData) {
      this._nvSyncNodeInfo(nodeInfo);
      updatedData = { ...nodeInfo.data };
    }
    const values = getOrderedDataValues(updatedData);
    const nodeElement = document.getElementById(`node-${nodeInfo.id}`);
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, values.length + 1);
    ////
    this._addPinTitles(nodeElement, nodeInfo);
    /////
    // nodeInfo.data = updatedData;
    this._editor.updateNodeDataFromId(nodeInfo.id, updatedData);
    this._editor.dispatch("nodeInfoChanged", nodeInfo.id);
    // update the info copy
    this._nvSyncNodeInfo(nodeInfo);
  }

  _insRemoveValue(nodeInfo, nodeElement, valueIndex) {
    this._nvSyncNodeInfo(nodeInfo);
    this._nvDeleteNodeOutput(nodeElement, nodeInfo, valueIndex + 1);
    const updatedData = { ...nodeInfo.data };
    const values = [];
    let i = 0;
    while (`var_val_0_${i}` in updatedData) {
      values.push(updatedData[`var_val_0_${i}`]);
      delete updatedData[`var_val_0_${i}`];
      i++;
    }
    values.splice(valueIndex, 1);
    values.forEach((val, idx) => {
      updatedData[`var_val_0_${idx}`] = val;
    });
    this._insUpdateNodeInfo(nodeInfo, updatedData);
  }

  _insMoveValue(nodeInfo, nodeElement, valueIndex, moveUp) {
    function moveConnectionData(data, valueIndex, moveUp) {
      const values = [];
      let i = 0;
      while (`var_val_0_${i}` in data) {
        values.push(data[`var_val_0_${i}`]);
        i++;
      }
      const targetIndex = moveUp ? valueIndex - 1 : valueIndex + 1;
      if (
        targetIndex < 0 ||
        targetIndex >= values.length ||
        valueIndex < 0 ||
        valueIndex >= values.length
      ) {
        return false;
      }
      let j = 0;
      while (`var_val_0_${j}` in data) {
        delete data[`var_val_0_${j}`];
        j++;
      }
      const temp = values[valueIndex];
      values[valueIndex] = values[targetIndex];
      values[targetIndex] = temp;
      values.forEach((value, index) => {
        data[`var_val_0_${index}`] = value;
      });
      return true;
    }
    this._nvSyncNodeInfo(nodeInfo);
    const updatedData = { ...nodeInfo.data };
    const result = moveConnectionData(updatedData, valueIndex, moveUp);
    if (result) {
      // this._editor.updateNodeDataFromId(nodeInfo.id, updatedData); // needed?
      // this._nvSyncNodeInfo(nodeInfo); // needed?
      this._nvMoveNodeOutput(nodeElement, nodeInfo, valueIndex + 1, moveUp);
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // HELPERS /////////////////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _isValueValid(value, type, bbData) {
    let isValid = true;
    if (type === "bool") {
      const trimmed = String(value).trim();
      if (trimmed !== "true" && trimmed !== "false") {
        isValid = false;
      }
    } else if (type === "number") {
      const trimmed = String(value).trim();
      if (!/^-?\d*\.?\d*$/.test(trimmed) && trimmed !== "-") {
        isValid = false;
      }
    } else if (type === "choice") {
      const options = bbData.choice_options;
      if (!options || !options.includes(value)) {
        isValid = false;
      }
    } else {
      // TODO: just admit anything?
    }
    return isValid;
  }
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node, getOrderedDataParams, escapeHtml } from "./node.js";
import { Type } from "./nodes.js";
import * as Blackboard from "../blackboard.js";
import * as Log from "../logger.js";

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
    <div class="readonly-input-view field-action_params" data-index="0"></div>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(this._type, { action_id_0: "" }, 1, 1, position);
  }

  customizeInfoForExport(nodeInfo) {
    nodeInfo.data.action_params_0 = getOrderedDataParams(nodeInfo.data);
    Object.keys(nodeInfo.data).forEach((key) => {
      if (key.startsWith("action_param_0_")) {
        delete nodeInfo.data[key];
      }
    });
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps) {
    this._nvUpdateNodeHtml(nodeElement, nodeInfo, bbMaps?.actions);
    return true;
  }

  _nvUpdateNodeHtml(nodeElement, nodeInfo, bbActionsMap) {
    const nodeInfoData = nodeInfo.data;
    const idDiv = nodeElement.querySelector(".field-action_id");
    // id
    const index = idDiv.dataset.index; // 0
    const id = "action_id_" + index;
    let type = "text";
    if (!bbActionsMap) bbActionsMap = Blackboard.getCombinedActionsMap();
    if (nodeInfoData[id]) {
      const bbData = bbActionsMap.get(nodeInfoData[id]);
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
    // params
    const paramsDiv = nodeElement.querySelector(
      `.field-action_params[data-index="${index}"]`,
    );
    if (paramsDiv) {
      const params = getOrderedDataParams(nodeInfo.data);
      let mixedVal = "";
      let areAllValid = true;
      let bb = Blackboard.getAllowedInActionParam();
      params.forEach((param, index) => {
        if (index > 0) mixedVal += ` `;
        mixedVal += `<span style="opacity: 0.5;">[</span>${escapeHtml(param) ?? ""}<span style="opacity: 0.5;">]</span>`;
        ////
        // TODO: should allow multiple?
        if (param) {
          let hasWrongIds = false;
          // const regex = /\$\{([^}]+)\}/g;
          const regex = /\[id=([a-zA-Z0-9_-]+)\]/g;
          const ids = [...param.matchAll(regex)].map((match) => match[1]);
          for (const id of ids) {
            const bbData = bb.find((entry) => entry.id === id);
            if (!bbData) {
              hasWrongIds = true;
              break;
            }
          }
          if (hasWrongIds) areAllValid = false;
        }
        ////
      });
      paramsDiv.innerHTML = `${mixedVal}`;
      paramsDiv.classList.remove("field-warning");
      paramsDiv.classList.toggle("field-error", !areAllValid);
      this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
      if (mixedVal) {
        if (paramsDiv.classList.contains("display-none")) {
          paramsDiv.classList.remove("display-none");
          this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
        }
      } else {
        if (!paramsDiv.classList.contains("display-none")) {
          paramsDiv.classList.add("display-none");
          this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
        }
      }
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
    this._insAddParams(0, container, nodeElement, nodeInfo);
  }

  _insAddParams(index, container, nodeElement, nodeInfo) {
    const getInputHtml = (index, value) => {
      return `
          <div class="inspector-buttons-subgroup">
            <input
              type="text"
              id="${"ins-param-input-0-" + index}"
              class="inspector-input"
              ${value ? `value= "${value}"` : ""}
            />
            <button
              type="button"
              id="${"ins-param-idbutton-0-" + index}"
              class="inspector-btn"
              title="Blackboard ID"
              >
                ID
            </button>
          </div>
          `;
    };
    const addInputHandler = (nodeInfo, index) => {
      const input = container.querySelector("#ins-param-input-0-" + index);
      const dataKey = "action_param_0_" + index;
      input.addEventListener("input", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData[dataKey] = input.value || null;
        this._insUpdateNodeInfo(nodeInfo, updatedData);
        checkValues();
      });
      //
      const button = container.querySelector("#ins-param-idbutton-0-" + index);
      button.addEventListener("click", () => {
        Blackboard.open(
          Blackboard.Mode.SELECT_ID_FOR_ACTION,
          undefined,
          (bbData) => {
            if (bbData && bbData.id) {
              const updatedData = { ...nodeInfo.data };
              updatedData[dataKey] = "[id=" + bbData.id + "]";
              input.value = "[id=" + bbData.id + "]";
              this._insUpdateNodeInfo(nodeInfo, updatedData);
              checkValues();
            }
          },
        );
      });
    };

    ///
    const params = getOrderedDataParams(nodeInfo.data);
    let inputs = `<div id="ins-params-inputs" class="inspector-inputs-group"> `;
    params.forEach((value, index) => {
      inputs += getInputHtml(index, value);
    });
    inputs += `</div> `;
    ///
    const html = `
          <label
            class="inspector-label"
            >Parameters</label
          >
          <div class="inspector-buttons-group">
            <button
            type="button"
            id="ins-btn-params-add"
            class="inspector-btn"
            >
              <i class="fa-solid fa-plus"></i>
            </button>
            <button
            type="button"
            id="ins-btn-params-remove"
            class="inspector-btn"
            >
              <i class="fa-solid fa-minus"></i>
            </button>
          </div>
          ${inputs}
          <small class="inspector-help-text"
            >Add parameters if the action needs them.</small
          >
          `;
    container.insertAdjacentHTML("beforeend", html);

    ////
    const idInput = container.querySelector("#ins-id-input-" + index);
    const addButton = container.querySelector("#ins-btn-params-add");
    const removeButton = container.querySelector("#ins-btn-params-remove");
    const inputsDiv = container.querySelector("#ins-params-inputs");
    ///
    params.forEach((value, index) => {
      addInputHandler(nodeInfo, index);
    });

    ///

    const datasetId = idInput.dataset[`id-${index}`];
    const bb = Blackboard.getCombinedActions();
    const bbData = bb.find((entry) => entry.id === datasetId);
    const bbDataType = bbData ? bbData.type : "text";

    addButton.addEventListener("click", () => {
      const count = inputsDiv.childElementCount;
      const html = getInputHtml(count);
      inputsDiv.insertAdjacentHTML("beforeend", html);
      const updatedData = { ...nodeInfo.data };
      updatedData["action_param_0_" + count] = "";
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      checkValues();
      addInputHandler(nodeInfo, index);
      // TODO: check data to see if correct?
    });

    removeButton.addEventListener("click", () => {
      const count = inputsDiv.childElementCount;
      if (count <= 0) return;
      inputsDiv.lastElementChild.remove();
      //
      const updatedData = { ...nodeInfo.data };
      delete updatedData["action_param_0_" + (count - 1)];
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      checkValues();
      // TODO: check data to see if correct?
    });

    const checkValues = () => {
      const params = getOrderedDataParams(nodeInfo.data);
      let bb = Blackboard.getAllowedInActionParam();
      params.forEach((param, index) => {
        const input = container.querySelector("#ins-param-input-0-" + index);
        if (input) {
          // TODO: should allow multiple?
          let hasWrongIds = false;
          if (param) {
            // const regex = /\$\{([^}]+)\}/g;
            const regex = /\[id=([a-zA-Z0-9_-]+)\]/g;
            const ids = [...param.matchAll(regex)].map((match) => match[1]);
            for (const id of ids) {
              const bbData = bb.find((entry) => entry.id === id);
              if (!bbData) {
                hasWrongIds = true;
                break;
              }
            }
          }
          input.classList.toggle("inspector-field-error", hasWrongIds);
          input.title = hasWrongIds ? `Contains invalid ID references` : "";
        } else {
          Log.error("[Inspector] param with no input: " + index);
        }
      });
      //
      if (params.length <= 0) {
        removeButton.disabled = true;
      } else {
        removeButton.disabled = false;
      }
    };

    checkValues();
  }
}

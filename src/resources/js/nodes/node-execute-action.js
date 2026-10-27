/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node, getOrderedDataParams } from "./node.js";
import { Type } from "./nodes.js";
import * as Blackboard from "../blackboard.js";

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

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { action_id_0: "" }, 1, 1);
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
    this._nvUpdateNodeHtml(nodeElement, nodeInfo, bbActionsMap);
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
        idDiv.classList.remove("field-placeholder");
      } else {
        idDiv.classList.add("field-error");
        idDiv.classList.remove("field-placeholder");
      }
    } else {
      idDiv.textContent = "(No variable chosen)";
      idDiv.classList.add("field-placeholder");
      idDiv.classList.remove("field-error");
    }
    // params
    const paramsDiv = nodeElement.querySelector(
      `.field-action_params[data-index="${index}"]`,
    );
    if (paramsDiv) {
      const params = getOrderedDataParams(nodeInfo.data);
      let mixedVal = "";
      let areAllValid = true;
      params.forEach((param, index) => {
        if (index > 0) mixedVal += `<span style="opacity: 0.5;"> | </span>`;
        mixedVal += param;
      });
      //
      if (mixedVal !== undefined && mixedVal !== null && mixedVal !== "") {
        if (!areAllValid) {
          paramsDiv.innerHTML = `${mixedVal}`;
          paramsDiv.classList.add("field-error");
          paramsDiv.classList.remove("field-placeholder");
        } else {
          paramsDiv.innerHTML = `${mixedVal}`;
          paramsDiv.classList.remove("field-error");
          paramsDiv.classList.remove("field-placeholder");
        }
      } else {
        paramsDiv.innerHTML = "(No params entered)";
        paramsDiv.classList.add("field-placeholder");
        paramsDiv.classList.remove("field-error");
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
          <input
            type="text"
            id="${"ins-param-input-0-" + index}"
            class="inspector-input"
            placeholder="Add parameter here..."
            ${value ? `value= "${value}"` : ""}
          />
          `;
    };
    const addInputHandler = (nodeInfo, input, dataKey) => {
      input.addEventListener("input", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData[dataKey] = input.value || null;
        this._insUpdateNodeInfo(nodeInfo, updatedData);
        checkValues();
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
            >Values</label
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
      addInputHandler(
        nodeInfo,
        container.querySelector("#ins-param-input-0-" + index),
        "action_param_0_" + index,
      );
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
      addInputHandler(
        nodeInfo,
        container.querySelector("#ins-param-input-0-" + count),
        "action_param_0_" + count,
      );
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
      params.forEach((param, index) => {
        const input = container.querySelector("#ins-param-input-0-" + index);
        if (input) {
          input.style.borderColor = "";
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

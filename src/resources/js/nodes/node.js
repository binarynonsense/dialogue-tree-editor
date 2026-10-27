/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */
import { Type } from "./nodes.js";
import * as TextEditor from "../text-editor.js";
import * as Blackboard from "../blackboard.js";
import * as NodeView from "../node-view.js";
import { DialogueState } from "../constants.js";
import * as Log from "../logger.js";

export class Node {
  constructor(appState) {
    this._appState = appState;
    this._editor = appState.editor;
    this._type = Type.INVALID;
  }

  ////////////////////////////////////////////////////////////////////////////
  // PUBLIC METHODS //////////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  getHtml(nodeInfo) {
    // NOTE: added nodeInfo to be able to expand this in the future
    // if i need a node with a dynamic number of variables for
    // example, by checking nodeInfo.data for the saved data, I'd
    // check which start with var_id_, for example, extract the indexes,
    // generate the custom html for each...
    return;
  }

  showInInspector(badge, container, nodeElement, nodeInfo) {
    // TODO: add full/long name to class properties to use in badge
    badge.textContent = nodeInfo.name.toUpperCase().replace("-", " ");
    this._insAddAll(container, nodeElement, nodeInfo);
  }

  nvAddNewNode() {
    return false;
  }

  nvUpdateNodeHtml(
    nodeElement,
    nodeInfo,
    bbVariablesMap,
    bbActionsMap,
    bbAnchorsMap,
  ) {
    const result = this._nvUpdateNodeHtmlAll(
      nodeElement,
      nodeInfo,
      bbVariablesMap,
      bbActionsMap,
      bbAnchorsMap,
    );
    //
    const title = nodeElement.querySelector(".title");
    if (title) {
      const check = nodeElement.querySelectorAll(
        ".field-error, .field-placeholder",
      );
      if (check.length > 0) {
        title.classList.add("title-icon-errors");
      } else {
        title.classList.remove("title-icon-errors");
      }
    }
    //
    return result;
  }

  nvIsNewConnectionValid(connection, sourceNodeInfo, targetNodeInfo) {
    const { output_id, input_id, output_class, input_class } = connection;
    const existingConnections =
      sourceNodeInfo.outputs[output_class].connections;
    if (existingConnections.length > 1) {
      return "Output sockets accept exactly 1 connection.";
    }
  }

  nvOnConnectionCreated(connection, sourceNodeInfo, targetNodeInfo) {}

  nvOnConnectionRemoved(connection, sourceNodeInfo, targetNodeInfo) {}

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvAddNewNode(name, data, numInputs, numOutputs) {
    const pos = this._nvGetNewNodePosition();
    return this._editor.addNode(
      name,
      numInputs,
      numOutputs,
      pos.x,
      pos.y,
      "node-" + name,
      data,
      this.getHtml(),
    );
  }

  _nvGetNewNodePosition() {
    const editor = this._editor;
    const container = editor.container;
    const rect = container.getBoundingClientRect();
    const screenCenterX = rect.left + rect.width / 2;
    const screenCenterY = rect.top + rect.height / 2;
    const canvasContentElement = container.querySelector(".drawflow");
    if (!canvasContentElement) {
      return {
        x: (rect.width / 2 - editor.pos_x) / editor.zoom,
        y: (rect.height / 2 - editor.pos_y) / editor.zoom,
      };
    }
    const transformRect = canvasContentElement.getBoundingClientRect();
    let targetX = (screenCenterX - transformRect.left) / editor.zoom;
    let targetY = (screenCenterY - transformRect.top) / editor.zoom;
    // NOTE: hardcoded 50, looks good
    // TODO: maybe get the real size and move to the center?
    return { x: targetX - 50, y: targetY - 50 };
  }

  // old faulty code
  // TODO: delete when I'm sure the new one works better
  // _nvAdjustNodeOutputs(nodeElement, nodeInfo, desiredCount) {
  //   if (!nodeElement || !nodeInfo) return;
  //   const outputsContainer = nodeElement.querySelector(".outputs");
  //   if (!outputsContainer) return;
  //   const nodeId = nodeInfo.id;
  //   let currentCount = outputsContainer.children.length;
  //   if (currentCount !== desiredCount) {
  //     // add outputs
  //     while (currentCount < desiredCount) {
  //       currentCount++;
  //       const outputName = `output_${currentCount}`;
  //       const newOutput = document.createElement("div");
  //       newOutput.classList.add("output", outputName);
  //       outputsContainer.appendChild(newOutput);
  //       if (
  //         !this._editor.drawflow.drawflow[this._editor.module].data[nodeId]
  //           .outputs[outputName]
  //       ) {
  //         this._editor.drawflow.drawflow[this._editor.module].data[
  //           nodeId
  //         ].outputs[outputName] = { connections: [] };
  //       }
  //     }
  //     // remove outputs
  //     while (currentCount > desiredCount) {
  //       const outputName = `output_${currentCount}`;
  //       this._editor.removeNodeOutput(nodeId, outputName);
  //       outputsContainer.removeChild(outputsContainer.lastChild);
  //       delete this._editor.drawflow.drawflow[this._editor.module].data[nodeId]
  //         .outputs[outputName];
  //       currentCount--;
  //     }
  //     // update node view and state
  //     this._editor.updateConnectionNodes(`node-${nodeId}`);
  //     this._appState.setDialogueState(DialogueState.UNSAVED);
  //   }
  // }
  _nvAdjustNodeOutputs(nodeElement, nodeInfo, desiredCount) {
    if (!nodeElement || !nodeInfo) return;
    const outputsContainer = nodeElement.querySelector(".outputs");
    if (!outputsContainer) return;
    const nodeId = nodeInfo.id;
    let currentCount = outputsContainer.children.length;
    if (currentCount !== desiredCount) {
      // add outputs
      while (currentCount < desiredCount) {
        currentCount++;
        this._editor.addNodeOutput(nodeId);
      }
      // remove outputs
      while (currentCount > desiredCount) {
        const outputName = `output_${currentCount}`;
        this._editor.removeNodeOutput(nodeId, outputName);
        currentCount--;
      }
      // update node view and state
      this._editor.updateConnectionNodes(`node-${nodeId}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
    }
  }

  // TODO: untested / unused, made it for the future
  _nvDeleteUnconnectedExtraOutputs(nodeElement, nodeInfo, minimumCount) {
    if (!nodeElement || !nodeInfo) return;
    const outputsContainer = nodeElement.querySelector(".outputs");
    if (!outputsContainer) return;
    const nodeId = nodeInfo.id;
    let currentCount = outputsContainer.children.length;
    if (currentCount > minimumCount) {
      // remove outputs
      while (currentCount > minimumCount) {
        const outputName = `output_${currentCount}`;
        const internalOutput =
          this._editor.drawflow.drawflow[this._editor.module].data[nodeId]
            .outputs[outputName];
        // only delete if it has no active connections
        if (
          internalOutput &&
          (!internalOutput.connections ||
            internalOutput.connections.length === 0)
        ) {
          this._editor.removeNodeOutput(nodeId, outputName);
          outputsContainer.removeChild(outputsContainer.lastChild);
          delete this._editor.drawflow.drawflow[this._editor.module].data[
            nodeId
          ].outputs[outputName];
          currentCount--;
        } else {
          break;
        }
      }
      // update node view and state
      this._editor.updateConnectionNodes(`node-${nodeId}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
    }
  }

  _nvUpdateNodeHtmlAll(
    nodeElement,
    nodeInfo,
    bbVariablesMap,
    bbActionsMap,
    bbAnchorsMap,
  ) {
    return true;
  }

  _nvUpdateNodeHtmlTexts(nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data;
    const textDivs = nodeElement.querySelectorAll(".readonly-ellipsis-view");
    textDivs.forEach((textDiv) => {
      const index = textDiv.dataset.index;
      textDiv.textContent = nodeInfoData["text_" + index] || "(No text added)";
      textDiv.classList.toggle(
        "field-placeholder",
        !nodeInfoData["text_" + index],
      );
    });
  }

  _nvUpdateNodeHtmlVariables(nodeElement, nodeInfo, bbVariablesMap) {
    const nodeInfoData = nodeInfo.data;
    const varIdDivs = nodeElement.querySelectorAll(".field-var_id");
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
          varIdDiv.classList.remove("field-error");
          varIdDiv.classList.remove("field-placeholder");
        } else {
          varIdDiv.textContent = `${nodeInfoData["var_id_" + index]}`;
          varIdDiv.classList.add("field-error");
          varIdDiv.classList.remove("field-placeholder");
        }
      } else {
        varIdDiv.textContent = "(No variable chosen)";
        varIdDiv.classList.add("field-placeholder");
        varIdDiv.classList.remove("field-error");
      }
      // value
      const varValDiv = nodeElement.querySelector(
        `.field-var_val[data-index="${index}"]`,
      );
      if (varValDiv) {
        const rawVal = nodeInfoData["var_val_" + index];
        if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
          if (activeVarType === "bool") {
            varValDiv.textContent =
              rawVal === true || rawVal === "true" ? "TRUE" : "FALSE";
            varValDiv.classList.remove("field-error");
            varValDiv.classList.remove("field-placeholder");
          } else if (activeVarType === "number") {
            const trimmed = String(rawVal).trim();
            const isNumberValid =
              /^-?\d*\.?\d*$/.test(trimmed) &&
              trimmed !== "" &&
              trimmed !== "-";
            if (!isNumberValid) {
              varValDiv.textContent = `${rawVal}`;
              varValDiv.classList.add("field-error");
              varValDiv.classList.remove("field-placeholder");
            } else {
              varValDiv.textContent = rawVal;
              varValDiv.classList.remove("field-error");
              varValDiv.classList.remove("field-placeholder");
            }
          } else {
            varValDiv.textContent = rawVal;
            varValDiv.classList.remove("field-error");
            varValDiv.classList.remove("field-placeholder");
          }
        } else {
          varValDiv.textContent = "(No value entered)";
          varValDiv.classList.add("field-placeholder");
          varValDiv.classList.remove("field-error");
        }
      }
      // condition
      const conditionDiv = nodeElement.querySelector(
        `.field-condition[data-index="${index}"]`,
      );
      if (conditionDiv) {
        const symbols = {
          equal: "=",
          greater: ">",
          greaterOrEqual: ">=",
          less: "<",
          lessOrEqual: "<=",
        };
        conditionDiv.textContent =
          symbols[nodeInfoData["condition_" + index]] || "=";
      }
    });
  }

  // _nvUpdateNodeHtmlActions(nodeElement, nodeInfo, bbActionsMap) {
  //   const nodeInfoData = nodeInfo.data;
  //   const actionIdDivs = nodeElement.querySelectorAll(".field-action_id");
  //   actionIdDivs.forEach((actionIdDiv) => {
  //     // id
  //     const index = actionIdDiv.dataset.index;
  //     if (!bbActionsMap) bbActionsMap = Blackboard.getCombinedActionsMap();
  //     if (nodeInfoData["action_id_" + index]) {
  //       const actionDef = bbActionsMap.get(nodeInfoData["action_id_" + index]);
  //       if (actionDef) {
  //         actionIdDiv.textContent = nodeInfoData["action_id_" + index];
  //         actionIdDiv.classList.remove("field-error");
  //         actionIdDiv.classList.remove("field-placeholder");
  //       } else {
  //         actionIdDiv.textContent = `${nodeInfoData["action_id_" + index]}`;
  //         actionIdDiv.classList.add("field-error");
  //         actionIdDiv.classList.remove("field-placeholder");
  //       }
  //     } else {
  //       actionIdDiv.textContent = "(No action chosen)";
  //       actionIdDiv.classList.add("field-placeholder");
  //       actionIdDiv.classList.remove("field-error");
  //     }
  //     // value
  //     const paramsDiv = nodeElement.querySelector(
  //       `.field-params[data-index="${index}"]`,
  //     );
  //     if (paramsDiv) {
  //       const rawVal = nodeInfoData["params_" + index];
  //       if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
  //         paramsDiv.textContent = rawVal;
  //         paramsDiv.classList.remove("field-error");
  //         paramsDiv.classList.remove("field-placeholder");
  //       } else {
  //         paramsDiv.textContent = "(No value entered)";
  //         paramsDiv.classList.add("field-placeholder");
  //         paramsDiv.classList.remove("field-error");
  //       }
  //     }
  //   });
  // }

  _nvUpdateNodeHtmlAnchors(nodeElement, nodeInfo, bbAnchorsMap) {
    const nodeInfoData = nodeInfo.data;
    const anchorIdDiv = nodeElement.querySelector(".field-anchor_id");
    // id
    const index = anchorIdDiv.dataset.index;
    if (!bbAnchorsMap) bbAnchorsMap = Blackboard.getCombinedAnchorsMap();
    if (nodeInfoData["anchor_id_" + index]) {
      const anchorDef = bbAnchorsMap.get(nodeInfoData["anchor_id_" + index]);
      if (anchorDef) {
        let valid = true;
        if (nodeInfo.name === Type.GO_TO_ANCHOR) {
          const matches = NodeView.getTypeNodesUsingId(
            Type.ANCHOR,
            anchorDef.id,
          );
          if (matches.length === 0) {
            valid = false;
          }
        }
        if (valid) {
          anchorIdDiv.textContent = nodeInfoData["anchor_id_" + index];
          anchorIdDiv.classList.remove("field-error");
          anchorIdDiv.classList.remove("field-placeholder");
        } else {
          anchorIdDiv.textContent = `${nodeInfoData["anchor_id_" + index]}`;
          anchorIdDiv.classList.add("field-error");
          anchorIdDiv.classList.remove("field-placeholder");
        }
      } else {
        anchorIdDiv.textContent = `${nodeInfoData["anchor_id_" + index]}`;
        anchorIdDiv.classList.add("field-error");
        anchorIdDiv.classList.remove("field-placeholder");
      }
    } else {
      anchorIdDiv.textContent = "(No anchor chosen)";
      anchorIdDiv.classList.add("field-placeholder");
      anchorIdDiv.classList.remove("field-error");
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    const html = `
    <div id="ins-group-empty" class="inspector-empty-wrapper">
      <p class="inspector-notice-text">
        This type of node has no configurable data.
      </p>
    </div>
    `;
    container.innerHTML = html;
  }

  _insUpdateNodeInfo(nodeInfo, updatedData) {
    nodeInfo.data = updatedData;
    this._editor.updateNodeDataFromId(nodeInfo.id, updatedData);
    this._editor.dispatch("nodeInfoChanged", nodeInfo.id);
  }

  // TEXT ////////////////////////////////////////////////////////////////////

  _insAddText(index, container, nodeElement, nodeInfo) {
    const html = `
    <label class="inspector-label"
                >${"Dialogue Text"}</label
              >
    <textarea
      id="${"ins-text-area-" + index}"
      class="inspector-textarea"
      rows="10"
      placeholder="${"Enter dialogue text here..."}"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
    ></textarea>
    <button
      type="button"
      id="ins-btn-text-edit"
      class="inspector-btn"
      style="width: 100%; height: 38px"
    >
      EDIT
    </button>
    `;
    container.insertAdjacentHTML("beforeend", html);
    ////
    const nodeInfoData = nodeInfo.data || {};
    const input = container.querySelector("#ins-text-area-" + index);
    const button = document.getElementById("ins-btn-text-edit");

    input.value = nodeInfoData["text_" + index] || "";

    input.addEventListener("input", () => {
      const updatedData = { ...nodeInfo.data };
      updatedData["text_" + index] = input.value;
      //
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    });

    button.addEventListener("click", () => {
      TextEditor.open(input.value, (result) => {
        input.value = result;
        const updatedData = { ...nodeInfo.data };
        updatedData["text_" + index] = input.value;
        //
        this._insUpdateNodeInfo(nodeInfo, updatedData);
      });
    });
  }

  // BB ID ////////////////////////////////////////////////////////////////////

  _insAddBlackboardId(index, container, nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data || {};

    let idDataKey = "var_id_" + index;
    let idLabel = "Variable ID";
    let idPlaceHolder = "-- No Variable Selected --";
    let idHelpText = "Variable IDs can be managed in the blackboard.";
    let bb = Blackboard.getCombinedVariables();
    let bbMode = Blackboard.Mode.SELECT_VARIABLE;
    let updateTypeBadge = true;

    if (nodeInfo.name === Type.EXECUTE_ACTION) {
      idDataKey = "action_id_" + index;
      idLabel = "Action ID";
      idPlaceHolder = "-- No Action Selected --";
      idHelpText = "Action IDs can be managed in the blackboard.";
      bb = Blackboard.getCombinedActions();
      bbMode = Blackboard.Mode.SELECT_ACTION;
      updateTypeBadge = false;
    } else if (
      nodeInfo.name === Type.ANCHOR ||
      nodeInfo.name === Type.GO_TO_ANCHOR
    ) {
      idDataKey = "anchor_id_" + index;
      idLabel = "Anchor ID";
      idPlaceHolder = "-- No Anchor Selected --";
      idHelpText = "Anchor IDs can be managed in the blackboard.";
      bb = Blackboard.getDialogueAnchors();
      bbMode = Blackboard.Mode.SELECT_ANCHOR;
      updateTypeBadge = false;
    }
    ////
    const html = `
    <div
      class="inspector-label-row"
      style="
        display: flex;
        justify-content: space-between;
        align-items: center;
      "
    >
      <label class="inspector-label"
        >${idLabel}</label
      >
      <span
        id="${"ins-id-type-badge-" + index}"
        class="inspector-type-badge ins-hidden"
      ></span>
    </div>
    <div style="display: flex; flex-direction: column; gap: 8px">
      <input
        type="text"
        id=${"ins-id-input-" + index}
        class="inspector-input"
        disabled
        data-id-${index}=""
        placeholder="${idPlaceHolder}"
      />
      <button
        type="button"
        id="${"ins-id-select-button-" + index}"
        class="inspector-btn"
        style="width: 100%; height: 38px"
      >
        SELECT
      </button>
    </div>
    <small class="inspector-help-text"
      >${idHelpText}</small
    >
    `;
    container.insertAdjacentHTML("beforeend", html);

    ////
    const idInput = container.querySelector("#ins-id-input-" + index);
    const typeBadge = container.querySelector("#ins-id-type-badge-" + index);
    const selectButton = container.querySelector(
      "#ins-id-select-button-" + index,
    );

    function updateIdInput(newId) {
      idInput.classList.remove("inspector-field-error");
      if (!newId) {
        idInput.value = "";
        idInput.dataset[`id-${index}`] = "";
        idInput.title = "";
        if (typeBadge) typeBadge.classList.add("ins-hidden");
      } else {
        const bbData = bb.find((entry) => entry.id === newId);
        if (bbData) {
          ///
          let valid = true;
          if (nodeInfo.name === Type.GO_TO_ANCHOR) {
            const matches = NodeView.getTypeNodesUsingId(
              Type.ANCHOR,
              bbData.id,
            );
            if (matches.length === 0) {
              valid = false;
            }
          }
          idInput.value = bbData.id;
          idInput.dataset[`id-${index}`] = bbData.id;
          if (valid) {
            idInput.title = bbData.id;
          } else {
            idInput.title = `No anchor using: ${newId}`;
            idInput.classList.add("inspector-field-error");
          }
          if (updateTypeBadge) {
            typeBadge.textContent = bbData.type;
            typeBadge.classList.remove("ins-hidden", "is-missing");
          }
        } else {
          idInput.value = `${newId}`;
          idInput.dataset[`id-${index}`] = newId;
          idInput.title = `Missing Reference: ${newId}`;
          idInput.classList.add("inspector-field-error");
          if (updateTypeBadge) {
            typeBadge.textContent = "MISSING";
            typeBadge.classList.remove("ins-hidden");
            typeBadge.classList.add("is-missing");
          }
        }
      }
    }

    updateIdInput(nodeInfoData[idDataKey]);

    ////

    selectButton.addEventListener("click", () => {
      Blackboard.open(bbMode, undefined, (bbData) => {
        if (bbData && bbData.id) {
          const newId = bbData.id || "";
          updateIdInput(newId);
          const updatedData = { ...nodeInfo.data };
          updatedData[idDataKey] = newId;
          this._insUpdateNodeInfo(nodeInfo, updatedData);
          // brute force, rebuild all
          this._insAddAll(container, nodeElement, nodeInfo);
        }
      });
    });
  }

  // CONDITION ///////////////////////////////////////////////////////////////

  _insAddCondition(index, container, nodeElement, nodeInfo) {
    // TOOD: show only equals option for not numbers?
    const html = `
    <label class="inspector-label"
      >Condition</label
    >
    <select id="${"ins-condition-select-" + index}" class="inspector-select">
      <option value="equal">equals (=)</option>
      <option value="greater">greater than (&gt;)</option>
      <option value="greaterOrEqual">greater or equal (&gt;=)</option>
      <option value="less">less than (&lt;)</option>
      <option value="lessOrEqual">less or equal (&lt;=)</option>
    </select>
    `;
    container.insertAdjacentHTML("beforeend", html);
    ////

    const idInput = container.querySelector("#ins-id-input-" + index);
    const conditionSelect = container.querySelector(
      "#ins-condition-select-" + index,
    );

    const datasetId = idInput.dataset[`id-${index}`];
    const blackboardVariables = Blackboard.getCombinedVariables();
    const bbData = blackboardVariables.find((v) => v.id === datasetId);
    const bbDataType = bbData ? bbData.type : "text";

    const nodeVars = nodeInfo.data || {};
    conditionSelect.value = nodeVars["condition_" + index] || "equal";

    const isNumber = bbDataType === "number";
    if (!isNumber && conditionSelect.value !== "equal") {
      conditionSelect.value = "equal";
      Array.from(conditionSelect.options).forEach((option) => {
        if (option.value !== "equal") option.disabled = !isNumber;
      });
      const updatedData = { ...nodeInfo.data };
      updatedData["condition_" + index] = conditionSelect.value;
      //
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    }

    ////

    conditionSelect.addEventListener("change", () => {
      const updatedData = { ...nodeInfo.data };
      updatedData["condition_" + index] = conditionSelect.value;
      //
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    });
  }

  // VALUE ///////////////////////////////////////////////////////////////////

  _insAddBlackboardValue(index, container, nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data || {};
    const isAction = nodeInfo.name === Type.EXECUTE_ACTION;
    const valueDataKey = isAction ? "params_" + index : "var_val_" + index;

    ////
    const html = `
    <label
      class="inspector-label"
      >${isAction ? "Parameters" : "Value"}</label
    >
    <!-- text input type -->
    <input
      type="text"
      id="${"ins-value-input-" + index}"
      class="inspector-input"
      placeholder="${isAction ? "Add parameters here..." : "Add value here..."}"
    />
    <!-- checkbox input type -->
    <div
      id="${"ins-value-checkbox-wrapper-" + index}"
      class="inspector-checkbox-row ins-hidden"
    >
      <input
        type="checkbox"
        id="${"ins-value-checkbox-" + index}"
        class="inspector-checkbox"
      />
      <label
        id="${"ins-value-checkbox-label-" + index}"
        class="inspector-checkbox-label"
      ></label>
    </div>
    <small class="inspector-help-text"
      >${isAction ? "List of comma-separated parameters." : "Value must match the variable type (number, text, boolean)."}</small
    >
    `;
    container.insertAdjacentHTML("beforeend", html);

    ////
    const idInput = container.querySelector("#ins-id-input-" + index);
    const valueInput = container.querySelector("#ins-value-input-" + index);
    const valueCheckboxWrapper = container.querySelector(
      "#ins-value-checkbox-wrapper-" + index,
    );
    const valueCheckbox = container.querySelector(
      "#ins-value-checkbox-" + index,
    );
    const valueCheckboxLabel = container.querySelector(
      "#ins-value-checkbox-label-" + index,
    );

    const datasetId = idInput.dataset[`id-${index}`];
    const bb = isAction
      ? Blackboard.getCombinedActions()
      : Blackboard.getCombinedVariables();
    const bbData = bb.find((entry) => entry.id === datasetId);
    const bbDataType = bbData ? (isAction ? "text" : bbData.type) : "text";

    const updateValueElements = (newValue) => {
      if (bbDataType === "bool") {
        if (valueInput) valueInput.classList.add("ins-hidden");
        if (valueCheckboxWrapper)
          valueCheckboxWrapper.classList.remove("ins-hidden");
        if (newValue !== null && valueCheckbox) {
          valueCheckbox.checked = newValue === true || newValue === "true";
        }
        if (valueCheckbox.checked) {
          valueCheckboxLabel.textContent = "TRUE";
        } else {
          valueCheckboxLabel.textContent = "FALSE";
        }

        const updatedData = { ...nodeInfo.data };
        if (
          updatedData[valueDataKey] !== true &&
          updatedData[valueDataKey] !== false
        ) {
          // if saved value is not true or false, fix it and save it
          updatedData[valueDataKey] = valueCheckbox.checked;
          this._insUpdateNodeInfo(nodeInfo, updatedData);
        }
      } else {
        if (valueCheckboxWrapper)
          valueCheckboxWrapper.classList.add("ins-hidden");
        if (valueInput) {
          valueInput.classList.remove("ins-hidden");
          if (newValue !== null) {
            valueInput.value = newValue;
          }
          const trimmed = valueInput.value.trim();
          const isNumberValid =
            /^-?\d*\.?\d*$/.test(trimmed) && trimmed !== "" && trimmed !== "-";

          if (bbDataType === "number" && !isNumberValid && trimmed !== "") {
            valueInput.classList.add("inspector-field-error");
          } else {
            valueInput.classList.remove("inspector-field-error");
          }
        }
      }
    };

    updateValueElements(nodeInfoData[valueDataKey]);

    ////

    valueInput.addEventListener("input", () => {
      const updatedData = { ...nodeInfo.data };
      updatedData[valueDataKey] = valueInput.value;
      updateValueElements(valueInput.value);
      //
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    });

    valueCheckbox.addEventListener("change", () => {
      updateValueElements(valueCheckbox.checked);
      const updatedData = { ...nodeInfo.data };
      updatedData[valueDataKey] = valueCheckbox.checked;
      //
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    });
  }
}

////////////////////////////////////////////////////////////////////////////
// HELPERS /////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////

export function getOrderedDataValues(data) {
  const validEntries = Object.entries(data)
    .filter(([key]) => key.startsWith("var_val_0_"))
    .map(([key, value]) => ({
      index: parseInt(key.split("_").pop(), 10),
      value: value,
    }));
  if (validEntries.length === 0) return [];
  const maxIndex = Math.max(...validEntries.map((item) => item.index));
  const result = Array(maxIndex + 1).fill("");
  validEntries.forEach((item) => {
    result[item.index] = item.value;
  });
  return result;
}

export function getOrderedDataParams(data) {
  const validEntries = Object.entries(data)
    .filter(([key]) => key.startsWith("action_param_0_"))
    .map(([key, value]) => ({
      index: parseInt(key.split("_").pop(), 10),
      value: value,
    }));
  if (validEntries.length === 0) return [];
  const maxIndex = Math.max(...validEntries.map((item) => item.index));
  const result = Array(maxIndex + 1).fill("");
  validEntries.forEach((item) => {
    result[item.index] = item.value;
  });
  return result;
}

export function separateValues(input) {
  // text must be inside double quotes, double quotes can be escaped \"
  // text is not trimmed, the rest are
  const result = input
    ? (input.match(/("(?:[^"\\]|\\.)*"|[^,\s]+)/g) || [])
        .map((item) => {
          if (item.startsWith('"') && item.endsWith('"')) {
            return item.slice(1, -1).replace(/\\"/g, '"');
          }
          return item.trim();
        })
        .filter(Boolean)
    : [];
  return result;
}
// TODO: old code reference, delete at some point
// const result = updatedData.var_val_0
//   ? updatedData.var_val_0
//       .split(",")
//       .map((item) => item.trim())
//       .filter(Boolean) // remove "", undefined or null
//   : [];
// const result = updatedData.var_val_0
//   ? (updatedData.var_val_0.match(/(".*?"|[^,\s]+)/g) || [])
//       .map((item) => item.replace(/^"|"$/g, "").trim())
//       .filter(Boolean)
//   : [];

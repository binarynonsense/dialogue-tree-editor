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
    return;
  }

  showInInspector(badge, container, nodeElement, nodeInfo) {
    // TODO: add full/long name to class properties to use in badge
    badge.textContent = nodeInfo.name.toUpperCase().replace("-", " ");
    this._insAddAll(container, nodeElement, nodeInfo);
  }

  nvAddNewNode(position) {
    return undefined;
  }

  nvUpdateNodeHtml(nodeElement, nodeInfo, bbMaps) {
    const result = this._nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps);
    //
    const title = nodeElement.querySelector(".title");
    if (title) {
      const check = nodeElement.querySelectorAll(
        ".field-warning, .field-error",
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
  // NODEVIEW NODE HELPERS ///////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvAddNewNode(name, data, numInputs, numOutputs, position) {
    const pos = this._nvGetNewNodePosition(position);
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

  _nvGetNewNodePosition(position) {
    const editor = this._editor;
    const container = editor.container;
    const rect = container.getBoundingClientRect();
    const canvasContentElement = container.querySelector(".drawflow");
    const transformRect = canvasContentElement.getBoundingClientRect();
    const hasCoordinates =
      position && position.x !== undefined && position.y !== undefined;
    const referenceX = hasCoordinates ? position.x : rect.left + rect.width / 2;
    const referenceY = hasCoordinates ? position.y : rect.top + rect.height / 2;
    let targetX = (referenceX - transformRect.left) / editor.zoom;
    let targetY = (referenceY - transformRect.top) / editor.zoom;
    return { x: targetX - 220 / 2, y: targetY - 0 };
  }

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps) {
    return true;
  }

  _nvUpdateNodeHtmlTexts(nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data;
    const textDivs = nodeElement.querySelectorAll(".field-text");
    textDivs.forEach((textDiv) => {
      const index = textDiv.dataset.index;
      textDiv.textContent = nodeInfoData["text_" + index] || "";
      if (nodeInfo.name === Type.TREE_LABEL) {
        textDiv.setAttribute(
          "data-text-size",
          nodeInfoData["text_size_" + index] || "big",
        );
      } else if (nodeInfo.name === Type.CUSTOM_NODE) {
        textDiv.classList.toggle("display-none", !textDiv.textContent);
        // need to do it only once, so when index 0 for example
        if (index === "0") {
          // title
          const titleText = nodeInfoData["text_" + 2];
          const titleElement =
            textDiv.parentElement.parentElement.querySelector(".title");
          titleElement.classList.toggle("display-none", !titleText);
          titleElement.textContent = titleText ?? "";
          const titleBgColor = nodeInfoData["text_" + 3];
          function isValidColor(value) {
            const s = new Option().style;
            s.color = value;
            return s.color !== "";
          }
          if (isValidColor(titleBgColor)) {
            titleElement.style.backgroundColor = titleBgColor;
          } else {
            titleElement.style.backgroundColor = "";
          }
          // size
          const nodeElement = titleElement.parentElement.parentElement;
          const width = Number(nodeInfoData["text_" + 4]);
          if (
            !isNaN(width) &&
            isFinite(width) &&
            nodeInfoData["text_" + 4] !== null &&
            nodeInfoData["text_" + 4] !== ""
          ) {
            nodeElement.style["width"] = `${width}px`;
          } else {
            nodeElement.style["width"] = ``;
          }
          //
          const height = Number(nodeInfoData["text_" + 5]);
          if (
            !isNaN(height) &&
            isFinite(height) &&
            nodeInfoData["text_" + 5] !== null &&
            nodeInfoData["text_" + 5] !== ""
          ) {
            nodeElement.style["height"] = `${height}px`;
          } else {
            nodeElement.style["height"] = ``;
          }
        }
      } else {
        const value = nodeInfoData["text_" + index];
        textDiv.classList.toggle("field-warning", !value);
        //
        if (
          nodeInfo.name === Type.SHOW_TEXT ||
          nodeInfo.name === Type.CHOICE_TEXT
        ) {
          let hasWrongIds = false;
          let bb = Blackboard.getAllowedInText();
          // const regex = /\$\{([^}]+)\}/g;
          const regex = /\[id=([a-zA-Z0-9_-]+)\]/g;
          const ids = [...value.matchAll(regex)].map((match) => match[1]);
          for (const id of ids) {
            const bbData = bb.find((entry) => entry.id === id);
            if (!bbData) {
              hasWrongIds = true;
              break;
            }
          }
          textDiv.classList.toggle("field-error", hasWrongIds);
        }
      }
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
      let variableDef;
      varIdDiv.textContent = `${nodeInfoData["var_id_" + index]}` ?? "";
      if (nodeInfoData["var_id_" + index]) {
        variableDef = bbVariablesMap.get(nodeInfoData["var_id_" + index]);
        if (variableDef) {
          activeVarType = variableDef.type;
          varIdDiv.classList.remove("field-error");
          varIdDiv.classList.remove("field-warning");
        } else {
          varIdDiv.classList.add("field-error");
          varIdDiv.classList.remove("field-warning");
        }
      } else {
        varIdDiv.classList.remove("field-warning");
        varIdDiv.classList.add("field-error");
      }
      // value
      const varValDiv = nodeElement.querySelector(
        `.field-var_val[data-index="${index}"]`,
      );
      if (varValDiv) {
        const rawVal = nodeInfoData["var_val_" + index];
        if (rawVal !== undefined && rawVal !== null) {
          if (activeVarType === "bool") {
            varValDiv.textContent =
              rawVal === true || rawVal === "true" ? "TRUE" : "FALSE";
            varValDiv.classList.remove("field-error");
            varValDiv.classList.remove("field-warning");
          } else if (activeVarType === "number") {
            const trimmed = String(rawVal).trim();
            const isNumberValid =
              /^-?\d*\.?\d*$/.test(trimmed) &&
              trimmed !== "" &&
              trimmed !== "-";
            if (!isNumberValid) {
              varValDiv.textContent = `${rawVal}`;
              varValDiv.classList.add("field-error");
              varValDiv.classList.remove("field-warning");
            } else {
              varValDiv.textContent = rawVal;
              varValDiv.classList.remove("field-error");
              varValDiv.classList.remove("field-warning");
            }
          } else if (activeVarType === "choice") {
            varValDiv.textContent = rawVal;
            if (variableDef.choice_options.includes(rawVal)) {
              varValDiv.classList.remove("field-error");
              varValDiv.classList.remove("field-warning");
            } else {
              varValDiv.classList.add("field-error");
              varValDiv.classList.remove("field-warning");
            }
          } else {
            varValDiv.textContent = rawVal;
            varValDiv.classList.remove("field-error");
            varValDiv.classList.remove("field-warning");
          }
        } else {
          // varValDiv.textContent = "(No value entered)";
          varValDiv.classList.remove("field-warning");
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
          anchorIdDiv.classList.remove("field-warning");
          anchorIdDiv.classList.remove("field-error");
        } else {
          anchorIdDiv.textContent = `${nodeInfoData["anchor_id_" + index]}`;
          anchorIdDiv.classList.add("field-warning");
          anchorIdDiv.classList.remove("field-error");
        }
      } else {
        anchorIdDiv.textContent = `${nodeInfoData["anchor_id_" + index]}`;
        anchorIdDiv.classList.remove("field-warning");
        anchorIdDiv.classList.add("field-error");
      }
    } else {
      anchorIdDiv.classList.remove("field-warning");
      anchorIdDiv.classList.add("field-error");
    }
  }

  _nvUpdateNodeHtmlCharacters(nodeElement, nodeInfo, bbCharactersMap) {
    const nodeInfoData = nodeInfo.data;
    const charIdDiv = nodeElement.querySelector(".field-character_id");
    // id
    const index = charIdDiv.dataset.index;
    if (!bbCharactersMap)
      bbCharactersMap = Blackboard.getCombinedCharactersMap();
    if (nodeInfoData["character_id_" + index]) {
      if (charIdDiv.classList.contains("display-none")) {
        charIdDiv.classList.remove("display-none");
        this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
      }
      const charDef = bbCharactersMap.get(
        nodeInfoData["character_id_" + index],
      );
      if (charDef) {
        charIdDiv.textContent = nodeInfoData["character_id_" + index];
        charIdDiv.classList.remove("field-warning");
        charIdDiv.classList.remove("field-error");
      } else {
        charIdDiv.textContent = `${nodeInfoData["character_id_" + index]}`;
        charIdDiv.classList.remove("field-warning");
        charIdDiv.classList.add("field-error");
      }
    } else {
      if (!charIdDiv.classList.contains("display-none")) {
        charIdDiv.classList.add("display-none");
        this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
      }
    }
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODEVIEW NODE OUTPUTS HELPERS ///////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvSyncNodeInfo(nodeInfo) {
    // NOTE: getNodeFromId returns a serialized version (a copy) of the info,
    // so everytime I do something that would result in changes to it I should
    // call this or I risk nodeInfo being unsynced
    if (!nodeInfo || !nodeInfo.id) return;
    Object.assign(nodeInfo, this._editor.getNodeFromId(nodeInfo.id));
    //Log.test(JSON.parse(JSON.stringify(nodeInfo)));
  }

  _nvAdjustNodeOutputs(nodeElement, nodeInfo, desiredCount) {
    if (!nodeElement || !nodeInfo) return;
    const outputsContainer = nodeElement.querySelector(".outputs");
    if (!outputsContainer) return;
    const nodeId = nodeInfo.id;
    let currentCount = outputsContainer.children.length;
    if (currentCount !== desiredCount) {
      Log.test(nodeElement);
      Log.test(currentCount);
      Log.test(desiredCount);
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
      this._nvSyncNodeInfo(nodeInfo);
      // update node view and state
      this._editor.updateConnectionNodes(`node-${nodeId}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
    }
  }

  _nvDeleteNodeOutput(nodeElement, nodeInfo, outputIndex, updateState = true) {
    if (!nodeElement || !nodeInfo) return;
    const nodeId = nodeInfo.id;
    const outputName = `output_${outputIndex}`;
    const totalOutputs = Object.keys(nodeInfo.outputs).length;
    if (outputIndex < 1 || outputIndex > totalOutputs) return;
    // connections for that output must be removed before the output so the
    // svg is updated correctly
    // this isn't needed when removing the last one
    if (
      outputIndex < totalOutputs &&
      nodeInfo.outputs &&
      nodeInfo.outputs[outputName]
    ) {
      const connections = [...nodeInfo.outputs[outputName].connections];
      connections.forEach((connection) => {
        this._editor.removeSingleConnection(
          nodeId,
          connection.node,
          outputName,
          connection.output,
        );
      });
    }
    // remove output
    this._editor.removeNodeOutput(nodeId, outputName);
    // removeNodeOutput makes drawflow create a new data object, making
    // current nodeInfo stale
    this._nvSyncNodeInfo(nodeInfo);
    // update node view and state
    if (updateState) {
      this._editor.updateConnectionNodes(`node-${nodeId}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
    }
  }

  // TODO: untested
  _nvInsertNodeOutput(nodeElement, nodeInfo, insertIndex) {
    if (!nodeElement || !nodeInfo) return;
    const nodeId = nodeInfo.id;
    if (!nodeInfo?.outputs) return;
    const oldOutputsCount = Object.keys(nodeInfo.outputs).length;
    if (insertIndex < 1 || insertIndex > oldOutputsCount + 1) return;
    // save current outputs data
    const savedConnections = {};
    for (let i = 1; i <= oldOutputsCount; i++) {
      savedConnections[`output_${i}`] = [
        ...(nodeInfo.outputs[`output_${i}`]?.connections || []),
      ];
    }
    // add new output at the end
    this._editor.addNodeOutput(nodeId);
    this._nvSyncNodeInfo(nodeInfo);
    // move the connections to the next one
    // connections must be removed first so the svg is updated correctly
    // by reconnecting them after the changes
    for (let i = oldOutputsCount; i >= insertIndex; i--) {
      const currentKey = `output_${i + 1}`;
      const previousKey = `output_${i}`;
      savedConnections[previousKey].forEach((connection) => {
        this._editor.removeSingleConnection(
          nodeId,
          connection.node,
          previousKey,
          connection.output,
        );
      });
      nodeInfo.outputs[currentKey].connections = savedConnections[previousKey];
    }
    // clear the new output
    const insertedKey = `output_${insertIndex}`;
    nodeInfo.outputs[insertedKey].connections = [];
    // reconnect the lines to their new outputs
    const newOutputsCount = Object.keys(nodeInfo.outputs).length;
    for (let i = insertIndex + 1; i <= newOutputsCount; i++) {
      const currentKey = `output_${i}`;
      nodeInfo.outputs[currentKey].connections.forEach((connection) => {
        this._editor.addConnection(
          nodeId,
          connection.node,
          currentKey,
          connection.output,
        );
      });
    }
    // update node view and state
    this._editor.updateConnectionNodes(`node-${nodeId}`);
    this._appState.setDialogueState(DialogueState.UNSAVED);
  }

  _nvMoveNodeOutput(nodeElement, nodeInfo, outputIndex, moveUp) {
    if (!nodeElement || !nodeInfo) return;
    const nodeId = nodeInfo.id;
    const targetIndex = moveUp ? outputIndex - 1 : outputIndex + 1;
    if (
      outputIndex < 1 ||
      targetIndex < 1 ||
      targetIndex > Object.keys(nodeInfo.outputs).length
    )
      return;
    const sourceKey = `output_${outputIndex}`;
    const targetKey = `output_${targetIndex}`;
    if (!nodeInfo?.outputs?.[sourceKey] || !nodeInfo?.outputs?.[targetKey])
      return;
    // swap them
    const sourceConnections = [...nodeInfo.outputs[sourceKey].connections];
    const targetConnections = [...nodeInfo.outputs[targetKey].connections];
    sourceConnections.forEach((connection) =>
      this._editor.removeSingleConnection(
        nodeId,
        connection.node,
        sourceKey,
        connection.output,
      ),
    );
    targetConnections.forEach((connection) =>
      this._editor.removeSingleConnection(
        nodeId,
        connection.node,
        targetKey,
        connection.output,
      ),
    );
    nodeInfo.outputs[sourceKey].connections = targetConnections;
    nodeInfo.outputs[targetKey].connections = sourceConnections;
    // reconnect the lines
    nodeInfo.outputs[sourceKey].connections.forEach((connection) => {
      this._editor.addConnection(
        nodeId,
        connection.node,
        sourceKey,
        connection.output,
      );
    });
    nodeInfo.outputs[targetKey].connections.forEach((connection) => {
      this._editor.addConnection(
        nodeId,
        connection.node,
        targetKey,
        connection.output,
      );
    });
    // update node view and state
    this._editor.updateConnectionNodes(`node-${nodeId}`);
    this._appState.setDialogueState(DialogueState.UNSAVED);
  }

  // TODO: untested / don't know if I'll need it
  _nvRemoveEmptyNodeOutputs(nodeElement, nodeInfo, minimumOutputsCount = 1) {
    if (!nodeElement || !nodeInfo) return;
    if (!nodeInfo?.outputs) return;
    const totalOutputs = Object.keys(nodeInfo.outputs).length;
    let connectedCount = 0;
    for (let i = 1; i <= totalOutputs; i++) {
      if (nodeInfo.outputs[`output_${i}`]?.connections?.length > 0)
        connectedCount++;
    }
    const maxAllowedDeletions =
      totalOutputs - Math.max(minimumOutputsCount, connectedCount);
    let deletionsCount = 0;
    // delete only as many as allowed to keep the minimum number of outputs
    for (let i = totalOutputs; i >= 1; i--) {
      if (deletionsCount >= maxAllowedDeletions) break;
      const outputName = `output_${i}`;
      const internalOutput = nodeInfo.outputs[outputName];
      if (
        !internalOutput ||
        !internalOutput.connections ||
        internalOutput.connections.length === 0
      ) {
        this._nvDeleteNodeOutput(nodeElement, nodeInfo, i, false);
        deletionsCount++;
      }
    }
    if (deletionsCount > 0) {
      this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
    }
  }

  // TODO: untested / don't know if I'll need it
  _nvRemoveEmptyNodeOutputsAtTheEnd(
    nodeElement,
    nodeInfo,
    minimumOutputsCount,
  ) {
    if (!nodeElement || !nodeInfo) return;
    if (!nodeInfo?.outputs) return;
    let currentCount = Object.keys(nodeInfo.outputs).length;
    let deletionsCount = 0;
    while (currentCount > minimumOutputsCount) {
      const outputName = `output_${currentCount}`;
      const internalOutput = nodeInfo.outputs[outputName];
      // remove outputs from the end if they are empty
      if (
        !internalOutput ||
        !internalOutput.connections ||
        internalOutput.connections.length === 0
      ) {
        this._nvDeleteNodeOutput(nodeElement, nodeInfo, currentCount, false);
        deletionsCount++;
        currentCount--;
      } else {
        break;
      }
    }
    if (deletionsCount > 0) {
      this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
      this._appState.setDialogueState(DialogueState.UNSAVED);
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
    function getTexts() {
      // TODO: probably better if these came as params
      switch (nodeInfo.name) {
        case Type.SHOW_TEXT:
          return [true, "Dialogue Text", "Enter dialogue text here..."];
        case Type.TREE_LABEL:
          return [true, "Label Text", "Enter label text here..."];
        case Type.CHOICE_TEXT:
          return [true, "Choice Text", "Enter choice text here..."];
        case Type.CUSTOM_NODE:
          if (index === 0)
            return [false, "Label Text", "Enter label text here..."];
          else if (index === 1)
            return [true, "Content Text", "Enter content text here..."];
          else if (index === 2)
            return [false, "Title Text", "Enter title text here..."];
          else if (index === 3)
            return [false, "Title Background Color", "Enter hex color here..."];
          else if (index === 4)
            return [false, "Width (px)", "Enter node width here..."];
          else if (index === 5)
            return [false, "Height (px)", "Enter node height here..."];
          else if (index === 6)
            return [false, "Num. Outputs", "Enter number of outputs here..."];
        default:
          return [true, "", ""];
      }
    }
    const [useTextarea, labelText, placeholderText] = getTexts();
    ////
    let html = `
    <label class="inspector-label"
                >${labelText}</label
              >
    ${
      useTextarea
        ? `
    <textarea
      id="${"ins-text-area-" + index}"
      class="inspector-textarea"
      rows="10"
      placeholder="${placeholderText}"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
    ></textarea>`
        : `
    <input
      type="text"
      id="${"ins-text-area-" + index}"
      class="inspector-input"
    />
    `
    }
     ${
       useTextarea
         ? `
    <button
      type="button"
      id="ins-btn-text-edit"
      class="inspector-btn"
      style="width: 100%; height: 38px"
    >
      EDIT
    </button>
    `
         : ""
     }
    `;
    if (nodeInfo.name === Type.TREE_LABEL) {
      html += `
      <label class="inspector-label"
                >Font Size</label
              >
      <select class="inspector-textarea" id="${"ins-select-text-size-" + index}">
          <option value="bigger">Bigger</option>
          <option value="big">Big</option>
          <option value="medium">Medium</option>
          <option value="small">Small</option>
        </select>
      `;
    }
    container.insertAdjacentHTML("beforeend", html);

    ////

    const nodeInfoData = nodeInfo.data || {};
    const input = container.querySelector("#ins-text-area-" + index);
    const editButton = document.getElementById("ins-btn-text-edit");

    input.value = nodeInfoData["text_" + index] || "";

    input.addEventListener("input", () => {
      updateInput(true); //updateInput(false);
      const updatedData = { ...nodeInfo.data };
      updatedData["text_" + index] = input.value;
      this._insUpdateNodeInfo(nodeInfo, updatedData);
    });
    // TODO: if performance gets hit do it only on change
    // input.addEventListener("change", () => {
    //   updateInput(true);
    // const updatedData = { ...nodeInfo.data };
    // updatedData["text_" + index] = input.value;
    // this._insUpdateNodeInfo(nodeInfo, updatedData);
    // });

    const updateInput = (checkIds) => {
      input.classList.remove("inspector-field-error");
      input.classList.remove("inspector-field-warning");
      if (
        nodeInfo.name === Type.SHOW_TEXT ||
        nodeInfo.name === Type.CHOICE_TEXT
      ) {
        input.classList.toggle("inspector-field-warning", !input.value);
        //
        if (checkIds) {
          let hasWrongIds = false;
          let bb = Blackboard.getAllowedInText();
          // const regex = /\$\{([^}]+)\}/g;
          const regex = /\[id=([a-zA-Z0-9_-]+)\]/g;
          const ids = [...input.value.matchAll(regex)].map((match) => match[1]);
          for (const id of ids) {
            const bbData = bb.find((entry) => entry.id === id);
            if (!bbData) {
              hasWrongIds = true;
              break;
            }
          }
          input.classList.toggle("inspector-field-error", hasWrongIds);
          input.title = hasWrongIds ? `Contains invalid ID references` : "";
        }
      }
    };

    if (editButton) {
      editButton.addEventListener("click", () => {
        TextEditor.open(input.value, (result) => {
          input.value = result;
          updateInput(true);
          const updatedData = { ...nodeInfo.data };
          updatedData["text_" + index] = input.value;
          //
          this._insUpdateNodeInfo(nodeInfo, updatedData);
        });
      });
    }

    ////

    if (nodeInfo.name === Type.TREE_LABEL) {
      const select = container.querySelector("#ins-select-text-size-" + index);
      select.value = nodeInfoData["text_size_" + index] || "big";
      select.addEventListener("change", () => {
        const updatedData = { ...nodeInfo.data };
        updatedData["text_size_" + index] = select.value;
        //
        this._insUpdateNodeInfo(nodeInfo, updatedData);
      });
    }

    updateInput(true);
  }

  // BB ID ////////////////////////////////////////////////////////////////////

  _insAddBlackboardId(index, container, nodeElement, nodeInfo) {
    const nodeInfoData = nodeInfo.data || {};

    let idDataKey = "var_id_" + index;
    let idLabel = "Variable ID";
    let idPlaceHolder = "-- No Variable Selected --";
    let idHelpText = "Variable IDs can be managed in the blackboard.";
    let bbMode = Blackboard.Mode.SELECT_VARIABLE;
    let updateTypeBadge = true;
    let noIdAllowed = false;

    if (nodeInfo.name === Type.EXECUTE_ACTION) {
      idDataKey = "action_id_" + index;
      idLabel = "Action ID";
      idPlaceHolder = "-- No Action Selected --";
      idHelpText = "Action IDs can be managed in the blackboard.";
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
      bbMode = Blackboard.Mode.SELECT_ANCHOR;
      updateTypeBadge = false;
    } else if (nodeInfo.name === Type.SHOW_TEXT) {
      idDataKey = "character_id_" + index;
      idLabel = "Character ID";
      idPlaceHolder = "-- No Character Selected --";
      idHelpText =
        "Setting a character ID is not required. Character IDs can be managed in the blackboard.";
      bbMode = Blackboard.Mode.SELECT_CHARACTER;
      updateTypeBadge = false;
      noIdAllowed = true;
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
      <div class="inspector-buttons-group">
        <button
          type="button"
          id="${"ins-id-select-button-" + index}"
          class="inspector-btn"
        >
          SELECT
        </button>
        <button
          type="button"
          id="${"ins-id-empty-button-" + index}"
          class="inspector-btn"
        >
          EMPTY
        </button>
      </div>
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
    const emptyButton = container.querySelector(
      "#ins-id-empty-button-" + index,
    );

    function updateIdInput(newId) {
      let bb;
      if (nodeInfo.name === Type.EXECUTE_ACTION) {
        bb = Blackboard.getCombinedActions();
      } else if (
        nodeInfo.name === Type.ANCHOR ||
        nodeInfo.name === Type.GO_TO_ANCHOR
      ) {
        bb = Blackboard.getDialogueAnchors();
      } else if (nodeInfo.name === Type.SHOW_TEXT) {
        bb = Blackboard.getProjectCharacters();
      } else {
        bb = Blackboard.getCombinedVariables();
      }
      ////////////////////
      idInput.classList.remove("inspector-field-error");
      idInput.classList.remove("inspector-field-warning");
      if (!newId) {
        idInput.value = "";
        idInput.dataset[`id-${index}`] = "";
        idInput.title = "";
        if (!noIdAllowed) {
          if (typeBadge) typeBadge.classList.add("ins-hidden");
          idInput.classList.add("inspector-field-error");
        }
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
            idInput.classList.add("inspector-field-warning");
            //
            typeBadge.textContent = "NOT FOUND";
            typeBadge.classList.remove("ins-hidden");
            typeBadge.classList.add("is-warning");
          }
          if (updateTypeBadge) {
            typeBadge.textContent = bbData.type;
            typeBadge.classList.remove(
              "ins-hidden",
              "is-missing",
              "is-warning",
            );
          }
        } else {
          idInput.value = `${newId}`;
          idInput.dataset[`id-${index}`] = newId;
          idInput.title = `ID not in blackboard: ${newId}`;
          idInput.classList.add("inspector-field-error");
          if (updateTypeBadge || nodeInfo.name === Type.GO_TO_ANCHOR) {
            typeBadge.textContent = "INVALID";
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

    emptyButton.addEventListener("click", () => {
      const newId = "";
      updateIdInput(newId);
      const updatedData = { ...nodeInfo.data };
      updatedData[idDataKey] = newId;
      this._insUpdateNodeInfo(nodeInfo, updatedData);
      // brute force, rebuild all
      this._insAddAll(container, nodeElement, nodeInfo);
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

    const isNotNumber = bbDataType !== "number";
    if (isNotNumber) {
      if (conditionSelect.value !== "equal") {
        conditionSelect.value = "equal";
        const updatedData = { ...nodeInfo.data };
        updatedData["condition_" + index] = conditionSelect.value;
        //
        this._insUpdateNodeInfo(nodeInfo, updatedData);
      }
      Array.from(conditionSelect.options).forEach((option) => {
        if (option.value !== "equal") option.disabled = true;
      });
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
    <!-- select input type -->
    <select
      id="${"ins-value-select-" + index}"
      class="inspector-select">
    </select>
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
    const valueSelect = container.querySelector("#ins-value-select-" + index);

    const datasetId = idInput.dataset[`id-${index}`];
    const bb = isAction
      ? Blackboard.getCombinedActions()
      : Blackboard.getCombinedVariables();
    const bbData = bb.find((entry) => entry.id === datasetId);
    const bbDataType = bbData ? (isAction ? "text" : bbData.type) : "text";

    const updateValueElements = (newValue) => {
      if (bbDataType === "bool") {
        valueInput.classList.add("ins-hidden");
        valueSelect.classList.add("ins-hidden");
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
      } else if (bbDataType === "choice") {
        valueCheckboxWrapper.classList.add("ins-hidden");
        valueInput.classList.add("ins-hidden");
        valueSelect.classList.remove("ins-hidden");
        ////
        const includesOption = bbData.choice_options.includes(newValue);
        let html = ``;
        if (!includesOption) {
          html += `
          <option value="${escapeHtml(newValue)}" selected disabled>${escapeHtml(newValue)}</option>
          `;
        }
        bbData.choice_options.forEach((option) => {
          const isEqual = newValue === option;
          html += `
          <option value="${escapeHtml(option)}" ${isEqual ? "selected" : ""}>${escapeHtml(option)}</option>
          `;
        });
        valueSelect.innerHTML = html;
        ////
        if (newValue !== null) {
          valueSelect.value = newValue;
        }
        if (
          !bbData.choice_options ||
          !bbData.choice_options.includes(newValue)
        ) {
          valueSelect.classList.add("inspector-field-error");
        } else {
          valueSelect.classList.remove("inspector-field-error");
        }
      } else {
        // number or text
        valueCheckboxWrapper.classList.add("ins-hidden");
        valueSelect.classList.add("ins-hidden");
        valueInput.classList.remove("ins-hidden");
        if (newValue !== null) {
          valueInput.value = newValue;
        }
        const trimmed = valueInput.value.trim();
        const isNumberValid =
          /^-?\d*\.?\d*$/.test(trimmed) && trimmed !== "" && trimmed !== "-";

        if (bbDataType === "number" && !isNumberValid) {
          valueInput.classList.add("inspector-field-error");
        } else {
          valueInput.classList.remove("inspector-field-error");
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

    valueSelect.addEventListener("change", () => {
      updateValueElements(valueSelect.value);
      const updatedData = { ...nodeInfo.data };
      updatedData[valueDataKey] = valueSelect.value;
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

export function escapeHtml(value) {
  if (!value) return "";
  return String(value).replace(/[&<>"']/g, (match) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[match];
  });
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

export class NodeShowChoices extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.SHOW_CHOICES;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title orange-bg">Show Choices</div>
  <div class="node-body">
    <small>Dialogue Choices.</small>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(this._type, {}, 1, 1, position);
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
      if (
        targetNodeInfo.name !== Type.CHOICE_TEXT &&
        targetNodeInfo.name !== Type.CHOICE_CONDITION
      ) {
        return "A Show Choices node's output can only be connected to Choice Text node or a Choice Condition node.";
      }
    }
  }

  nvOnConnectionCreated(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo.name === this._type) {
      const { output_id, input_id, output_class, input_class } = connection;
      const totalOutputs = Object.keys(sourceNodeInfo.outputs).length;
      const currentPinIndex = parseInt(output_class.replace("output_", ""));
      if (currentPinIndex === totalOutputs) {
        this._editor.addNodeOutput(output_id);
      }
    }
  }

  nvOnConnectionRemoved(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo && sourceNodeInfo.name === this._type) {
      const { output_id, input_id, output_class, input_class } = connection;
      const outputs = sourceNodeInfo.outputs;
      const totalOutputs = Object.keys(outputs).length;
      for (let i = totalOutputs; i > 1; i--) {
        const currentPin = outputs[`output_${i}`];
        const previousPin = outputs[`output_${i - 1}`];
        if (
          currentPin.connections.length === 0 &&
          previousPin.connections.length === 0
        ) {
          this._editor.removeNodeOutput(output_id, `output_${i}`);
        } else {
          break;
        }
      }
    }
  }

  nvOnCreatedAsDuplicate(nodeInfo) {
    if (nodeInfo && nodeInfo.name === this._type) {
      const nodeElement = document.getElementById(`node-${nodeInfo.id}`);
      this._nvRemoveEmptyNodeOutputs(nodeElement, nodeInfo, 1, true);
    }
  }
}

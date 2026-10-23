/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeChoiceText extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.CHOICE_TEXT;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title orange-bg">Choice Text</div>
  <div class="node-body">
    <div class="readonly-ellipsis-view ins-min-height" data-index="0"></div>
    <textarea df-text_0 style="display: none;"></textarea>
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { text_0: "" }, 1, 1);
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
        targetNodeInfo.name === Type.CHOICE_CONDITION ||
        targetNodeInfo.name === Type.SHOW_CHOICES
      ) {
        return "A Choice Text node's output can't be connected to a Show Choices node or a Choice Condition node.";
      }
    }

    if (targetNodeInfo.name === this._type) {
      if (
        sourceNodeInfo.name !== Type.SHOW_CHOICES &&
        sourceNodeInfo.name !== Type.CHOICE_CONDITION
      ) {
        return "A Choice Text node's input can only be connected to a Show Choices node or a Choice Condition Node.";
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
    this._nvUpdateNodeHtmlTexts(nodeElement, nodeInfo);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddText(0, container, nodeElement, nodeInfo);
  }
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeShowText extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.SHOW_TEXT;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title blue-bg">Show Text</div>
  <div class="node-body">
    <div class="readonly-ellipsis-view ins-min-height" data-index="0"></div>
    <textarea df-text_0 style="display: none;"></textarea>
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { text_0: "" }, 1, 1);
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

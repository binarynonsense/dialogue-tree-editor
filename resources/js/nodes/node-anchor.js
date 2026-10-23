/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

export class NodeAnchor extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.ANCHOR;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title cyan-bg">Anchor</div>
  <div class="node-body">
    <div class="readonly-input-view field-anchor_id" data-index="0"></div>
    <input type="text" df-anchor_id_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { anchor_id_0: "" }, 0, 1);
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
    this._nvUpdateNodeHtmlAnchors(nodeElement, nodeInfo, bbAnchorsMap);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
  }
}

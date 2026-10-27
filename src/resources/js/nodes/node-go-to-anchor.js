/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

export class NodeGoToAnchor extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.GO_TO_ANCHOR;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title cyan-bg">Go to Anchor</div>
  <div class="node-body">
    <div class="readonly-input-view field-anchor_id" data-index="0"></div>
    <input type="text" df-anchor_id_0 style="display: none;">
  </div>`;
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { anchor_id_0: "" }, 1, 0);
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
    ///
    // const title = nodeElement.querySelector(".title");
    // if (!title) return;
    // const check = nodeElement.querySelectorAll(
    //   ".field-error, .field-placeholder",
    // );
    // if (check.length > 0) {
    //   title.classList.add("title-icon-unlinked");
    // } else {
    //   title.classList.remove("title-icon-unlinked");
    // }
    ///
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

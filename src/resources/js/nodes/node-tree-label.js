/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

export class NodeTreeLabel extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.TREE_LABEL;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="node-body tree-label">    
    <div class="field-text" data-index="0"></div>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(
      this._type,
      { text_0: "New Label" },
      0,
      0,
      position,
    );
  }

  customizeInfoForExport(nodeInfo) {
    // don't export
    return false;
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps) {
    this._nvUpdateNodeHtmlTexts(nodeElement, nodeInfo);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddText(0, container, nodeElement, nodeInfo, {
      labelText: "Label Text",
      placeholderText: "Enter label text here...",
    });
  }
}

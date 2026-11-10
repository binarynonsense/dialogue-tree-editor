/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

// TODO:
// title settings: text, color and disabled?
// num outputs setting
// width, height?
// custom content options?
// label + text div? don't show if empty?

export class NodeCustom extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.CUSTOM_NODE;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title grey-bg"></div>
  <div class="node-body custom-node">
  <div class="field-text" data-index="0"></div>
    <div class="readonly-ellipsis-view field-text" data-index="1"></div>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(
      this._type,
      { text_0: "Custom Text" },
      1,
      1,
      position,
    );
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
    this._insAddText(0, container, nodeElement, nodeInfo);
    this._insAddText(1, container, nodeElement, nodeInfo);
  }
}

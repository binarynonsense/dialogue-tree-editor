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
    <div class="readonly-ellipsis-view field-text" data-index="0"></div>
    <div class="readonly-input-view field-character_id display-none" data-index="0"></div>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(
      this._type,
      { text_0: "", character_id_0: "" },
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
    this._nvUpdateNodeHtmlCharacters(nodeElement, nodeInfo, bbMaps?.characters);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddText(0, container, nodeElement, nodeInfo, {
      labelText: "Dialogue Text",
      placeholderText: "Enter dialogue text here...",
    });
    this._insAddBlackboardId(0, container, nodeElement, nodeInfo);
  }
}

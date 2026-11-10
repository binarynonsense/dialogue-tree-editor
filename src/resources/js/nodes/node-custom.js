/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";
import * as Log from "../logger.js";

export class NodeCustom extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.CUSTOM_NODE;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title"></div>
  <div class="node-body custom-node">
    <div class="field-text" data-index="0"></div>
    <div class="readonly-ellipsis-view field-text" data-index="1"></div>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(
      this._type,
      // 0 = label, 1 = content, 2 = title,
      // 3 = title color, 4/5 = width/height
      // 6 = num outputs
      {
        text_0: "",
        text_1: "",
        text_2: "",
        text_3: "",
        text_4: "",
        text_5: "",
        text_6: "",
      },
      1,
      0,
      position,
    );
  }

  ////////////////////////////////////////////////////////////////////////////
  // NODE VIEW HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _nvUpdateNodeHtmlAll(nodeElement, nodeInfo, bbMaps) {
    const numOuptutsData = nodeInfo.data["text_" + 6];
    const numOutputsNumber = Number(numOuptutsData);
    const numOutputs =
      numOuptutsData === "" ||
      numOuptutsData === null ||
      Number.isNaN(numOutputsNumber)
        ? 0
        : numOutputsNumber;
    this._nvAdjustNodeOutputs(nodeElement, nodeInfo, numOutputs);
    this._nvUpdateNodeHtmlTexts(nodeElement, nodeInfo);
    this._editor.updateConnectionNodes(`node-${nodeInfo.id}`);
    return true;
  }

  ////////////////////////////////////////////////////////////////////////////
  // INSPECTOR HELPERS ///////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////

  _insAddAll(container, nodeElement, nodeInfo) {
    container.innerHTML = "";
    this._insAddText(2, container, nodeElement, nodeInfo);
    this._insAddText(3, container, nodeElement, nodeInfo);
    this._insAddText(0, container, nodeElement, nodeInfo);
    this._insAddText(1, container, nodeElement, nodeInfo);
    this._insAddText(4, container, nodeElement, nodeInfo);
    this._insAddText(5, container, nodeElement, nodeInfo);
    this._insAddText(6, container, nodeElement, nodeInfo);
  }
}

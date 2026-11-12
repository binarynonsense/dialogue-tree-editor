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
      {
        text_0: "", // label
        text_1: "", // content
        text_2: "", // title
        text_3: "", // title bg color
        text_4: "", // width
        text_5: "", // height
        text_6: "", // num. outputs
      },
      1,
      0,
      position,
    );
  }

  customizeInfoForExport(nodeInfo) {
    // save only the label and text
    for (const key of Object.keys(nodeInfo.data)) {
      if (key.startsWith("text_") && key !== "text_0" && key !== "text_1") {
        delete nodeInfo.data[key];
      }
    }
    return true;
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
    this._insAddText(2, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Title Text",
    });
    this._insAddText(3, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Title Background Color",
      placeholderText: "Example: #3a5c78",
    });
    this._insAddText(0, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Label Text",
    });
    this._insAddText(1, container, nodeElement, nodeInfo, {
      labelText: "Content Text",
      placeholderText: "Enter content text here...",
    });
    this._insAddText(4, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Width (px)",
      placeholderText: "Example: 200",
    });
    this._insAddText(5, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Height (px)",
      placeholderText: "Example: 150",
    });
    this._insAddText(6, container, nodeElement, nodeInfo, {
      useTextarea: false,
      labelText: "Num. Outputs",
      placeholderText: "Example: 0",
    });
  }
}

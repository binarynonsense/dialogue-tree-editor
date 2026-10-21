/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./node-types.js";
import * as Log from "../logger.js";

// TODO:
// var id
// = (implicit)
// multiple values, each corresponds to an output, plus a default/other output

export class NodeSwitch extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.SWITCH;
  }

  getHtml(nodeInfo) {
    // TODO: get num of values/outputs from nodeInfo?
    // output value is shown in socket title?
    const html = `
  <div class="title yellow-bg">Switch</div>
  <div class="node-body">
    <div class="readonly-input-view field-var_id" data-index="0"></div>    
    <input type="text" df-var_id_0 style="display: none;">    
  </div>`;
    //<input type="text" df-var_val_0 style="display: none;">
    return html;
  }

  nvAddNewNode() {
    return this._nvAddNewNode(this._type, { var_id_0: "" }, 1, 1);
  }

  nvOnConnectionCreated(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo.name === this._type) {
    }
  }

  nvOnConnectionRemoved(connection, sourceNodeInfo, targetNodeInfo) {
    if (sourceNodeInfo && sourceNodeInfo.name === this._type) {
    }
  }
}

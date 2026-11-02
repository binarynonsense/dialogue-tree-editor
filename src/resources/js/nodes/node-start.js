/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { Node } from "./node.js";
import { Type } from "./nodes.js";

export class NodeStart extends Node {
  constructor(appState) {
    super(appState);
    this._type = Type.START;
  }

  getHtml(nodeInfo) {
    const html = `
  <div class="title green-bg">Start</div>
  <div class="node-body">
    <small>Dialogue entry point.</small>
  </div>`;
    return html;
  }

  nvAddNewNode(position) {
    return this._nvAddNewNode(this._type, {}, 0, 1, position);
  }
}

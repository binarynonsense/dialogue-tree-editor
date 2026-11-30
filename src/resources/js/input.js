/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { saveCurrentDialogue, isDev } from "../main.js";
import * as NodeView from "./node-view.js";
import * as ContextMenu from "./context-menu.js";
import * as MenuBar from "./menu-bar.js";
import * as Log from "./logger.js";

let g_appState;
let g_isSpaceDown = false;

export function isSpacebarDown() {
  return g_isSpaceDown;
}

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(appState) {
  g_appState = appState;

  // KEYS ////////////////////////////////////////////////////////////////////

  window.addEventListener("keydown", async (event) => {
    const eventKey = event.key.toLowerCase();
    const active = document.activeElement;
    const isTyping =
      active.tagName === "INPUT" ||
      active.tagName === "TEXTAREA" ||
      active.isContentEditable;
    // global
    if (event.ctrlKey && eventKey === "s") {
      event.preventDefault();
      saveCurrentDialogue();
      return;
    }
    if (eventKey === " ") {
      g_isSpaceDown = true;
      document.body.setAttribute("data-spacebar", "true");
    } else if (event.ctrlKey && eventKey === "a") {
      if (isTyping) return;
      event.preventDefault();
    }
    if (eventKey === "f11" && isDev()) {
      try {
        const now = new Date();
        // YYYY-MM-DD_HH-mm-ss
        const timestamp = now
          .toISOString()
          .replace("T", "_")
          .replace(/:/g, "-")
          .slice(0, 19);
        const desktopPath = await Neutralino.os.getPath("desktop");
        // const filePath = `${NL_PATH}/screenshot_${timestamp}.png`;
        const filePath = `${desktopPath}/ADTE_Screenshot_${timestamp}.png`;
        await Neutralino.window.snapshot(filePath);
        Log.debug(`Screenshot taken: ${filePath}`);
      } catch (error) {
        Log.error(`Failed to take screenshot: ${filePath}`);
        Log.error(error);
      }
    }
    // node view only
    if (!NodeView.isActive()) return;
    ///
    if (event.ctrlKey && eventKey === "z") {
      event.preventDefault();
      g_appState.undo();
    } else if (event.ctrlKey && eventKey === "y") {
      event.preventDefault();
      g_appState.redo();
    }
    ///
    else if (event.ctrlKey && eventKey === "+") {
      event.preventDefault();
      NodeView.ZoomIn();
    } else if (event.ctrlKey && eventKey === "-") {
      event.preventDefault();
      NodeView.ZoomOut();
    } else if (event.ctrlKey && eventKey === "0") {
      event.preventDefault();
      NodeView.ZoomReset();
    }
    ///
    else if (event.ctrlKey && eventKey === "a") {
      // handled also avobe for global
      NodeView.selectAllNodes();
    }
    ///
    else if (event.ctrlKey && eventKey === "d") {
      if (isTyping) return;
      if (g_appState.selection?.selectedNodes?.size > 0) {
        event.preventDefault();
        NodeView.duplicateSelectedNodes();
      }
    } else if (event.ctrlKey && eventKey === "c") {
      if (isTyping) return;
      if (g_appState.selection?.selectedNodes?.size > 0) {
        event.preventDefault();
        NodeView.copySelectedNodesToClipboard();
      }
    } else if (event.ctrlKey && eventKey === "v") {
      if (isTyping) return;
      if (await NodeView.hasValidClipboardNodes()) {
        event.preventDefault();
        NodeView.pasteNodesFromClipboard();
      }
    }
    // else if (event.ctrlKey && eventKey === "o") {
    //   if (isTyping) return;
    //   event.preventDefault();
    //   NodeView.toggleOrientation();
    // }
    ///
    else if (eventKey === "delete" || eventKey === "backspace") {
      if (isTyping) return;
      event.preventDefault();
      NodeView.onDeleteKeyDown();
    }
    ///
    else if (event.ctrlKey && eventKey === "1") {
      event.preventDefault();
      NodeView.centerViewOnNodes(false);
    } else if (event.ctrlKey && eventKey === "2") {
      event.preventDefault();
      NodeView.centerViewOnSelectedNode();
    } else if (event.ctrlKey && eventKey === "3") {
      event.preventDefault();
      NodeView.centerViewOnNodes(true);
    } else if (event.ctrlKey && eventKey === "p") {
      event.preventDefault();
      NodeView.saveDialogueAsImage();
    }
  });

  window.addEventListener("keyup", (event) => {
    const eventKey = event.key.toLowerCase();
    if (eventKey === " ") {
      g_isSpaceDown = false;
      document.body.removeAttribute("data-spacebar");
    }
  });

  // POINTER / MOUSE ////////////////////////////////////////////////////////

  window.addEventListener(
    "pointerdown",
    (event) => {
      if (MenuBar.closeIfActive(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.target.closest("#menu-bar")) return;

      if (ContextMenu.closeIfActive(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (event.button === 2) {
        // right click
        event.stopImmediatePropagation();
        event.preventDefault();
        ContextMenu.create(event);
        return;
      }
      if (!NodeView.isActive()) return;
      NodeView.onMouseDown(event);
    },
    { capture: true },
  );

  window.addEventListener(
    "pointermove",
    (event) => {
      if (!NodeView.isActive()) return;
      NodeView.onMouseMove(event);
    },
    { capture: true },
  );

  window.addEventListener(
    "pointerup",
    (event) => {
      document.body.removeAttribute("data-panning");

      if (!NodeView.isActive()) return;
      NodeView.onMouseUp(event);
    },
    { capture: true },
  );
}

//event.stopImmediatePropagation();

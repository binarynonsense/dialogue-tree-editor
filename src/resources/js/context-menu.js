/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { searchAndModify } from "./menu.js";
import { Type } from "./nodes/nodes.js";
import * as NodeView from "./node-view.js";

import * as Log from "./logger.js";

let g_contextMenu = null;
let g_clickCallback;
let g_mouseCoords;
let g_appState;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(appState, clickCallback) {
  g_appState = appState;
  g_clickCallback = clickCallback;
}

export function getCoords() {
  return g_mouseCoords;
}

export async function create(inputEvent) {
  if (g_contextMenu) {
    g_contextMenu.remove();
    g_contextMenu = undefined;
    g_mouseCoords = undefined;
  }

  if (!NodeView.isActive()) return;

  g_mouseCoords = { x: inputEvent.clientX, y: inputEvent.clientY };

  ///////////////

  let menu = g_basicMenu;

  // TODO: different menu depending on element clicked?
  const clickedElement = inputEvent.target;
  const nodeElement = clickedElement.closest(".drawflow-node");
  if (nodeElement) {
    // const nodeId = nodeElement.id.substring(5);
    NodeView.selectNodeElement(nodeElement);
  } else {
    // const isInsideCanvas = clickedElement.closest(".parent-drawflow");
    // if (isInsideCanvas) {
    // }
  }

  await searchAndModify(menu);
  buildMenu(menu, inputEvent);

  const menuWidth = g_contextMenu.offsetWidth;
  const menuHeight = g_contextMenu.offsetHeight;
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let leftPos = inputEvent.pageX;
  let topPos = inputEvent.pageY;
  if (inputEvent.clientX + menuWidth > windowWidth) {
    leftPos = inputEvent.pageX - menuWidth;
  }
  if (inputEvent.clientY + menuHeight > windowHeight) {
    topPos = inputEvent.pageY - menuHeight;
  }
  g_contextMenu.style.left = `${leftPos}px`;
  g_contextMenu.style.top = `${topPos}px`;
}

export function closeIfActive(event) {
  if (event.button === 2) {
    return false;
  }
  if (g_contextMenu && !g_contextMenu.contains(event.target)) {
    g_contextMenu.remove();
    g_contextMenu = undefined;
    g_mouseCoords = undefined;
    return true;
  }
  return false;
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function buildMenu(menu, inputEvent) {
  g_contextMenu = document.createElement("div");
  g_contextMenu.id = "ctx-menu";
  g_contextMenu.className = "ctx-menu";
  g_contextMenu.style.display = "block";
  buildMenuStructure(menu, g_contextMenu, inputEvent);
  document.body.appendChild(g_contextMenu);
}

function buildMenuStructure(
  template,
  parentContainer,
  inputEvent,
  isSubmenu = false,
) {
  template.forEach((item) => {
    if (item.type === "separator") {
      const separator = document.createElement("hr");
      separator.className = "ctx-menu-separator";
      parentContainer.appendChild(separator);
      return;
    }
    if (
      item.id === `addNodeFromCtx_${Type.START}` &&
      !g_appState.globalConfig.showAddStartNodeButton
    ) {
      return;
    }

    const menuItem = document.createElement("div");
    menuItem.className = "ctx-menu-item";
    menuItem.id = item.id;

    const labelSpan = document.createElement("span");
    labelSpan.className = "ctx-menu-label";
    labelSpan.textContent = item.label;
    menuItem.appendChild(labelSpan);

    if (item.shortcut) {
      const shortcutSpan = document.createElement("span");
      shortcutSpan.className = "ctx-menu-shortcut";
      shortcutSpan.textContent = item.shortcut;
      menuItem.appendChild(shortcutSpan);
    }

    if (item.isDisabled) {
      menuItem.classList.add("ctx-item-disabled");
      if (item.submenu) {
        menuItem.classList.add("ctx-has-submenu");
      }
    } else if (item.submenu) {
      menuItem.classList.add("ctx-has-submenu");

      const submenuContainer = document.createElement("div");
      submenuContainer.className = "ctx-menu ctx-submenu";
      submenuContainer.style.display = "none";

      buildMenuStructure(item.submenu, submenuContainer, inputEvent, true);
      menuItem.appendChild(submenuContainer);

      menuItem.addEventListener("pointerenter", (e) => {
        submenuContainer.style.display = "block";
        submenuContainer.style.top = "0px";
        submenuContainer.style.left = "100%";
        submenuContainer.style.right = "auto";

        const subRect = submenuContainer.getBoundingClientRect();
        if (subRect.right > window.innerWidth) {
          submenuContainer.style.left = "auto";
          submenuContainer.style.right = "100%";
        }
        if (subRect.bottom > window.innerHeight) {
          submenuContainer.style.top = `-${subRect.height - menuItem.offsetHeight}px`;
        }
      });

      menuItem.addEventListener("pointerleave", () => {
        submenuContainer.style.display = "none";
      });
    } else {
      menuItem.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
      });

      menuItem.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        g_clickCallback(item.id);
        g_contextMenu.remove();
        g_contextMenu = null;
      });
    }

    parentContainer.appendChild(menuItem);
  });
}

//////////////////////////////////////////////////////////////////////////////
// MENUS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

// NOTE: the structure is more electron-like than neutralino as I may want to
// reuse it in an electron project, but may decide to change it to neutralino-style
// at some point (label -> text, submenu -> menuItems)

const g_basicMenu = [
  {
    id: "addNodeMenu",
    label: "Add Node",
    submenu: [
      {
        id: `addNodeFromCtx_${Type.SHOW_TEXT}`,
        label: "Show Text",
      },
      { type: "separator" },
      {
        id: `addNodeFromCtx_${Type.BRANCH_CONDITION}`,
        label: "Branch (Values)",
      },
      {
        id: `addNodeFromCtx_${Type.BRANCH_VALUES}`,
        label: "Branch (Values)",
      },
      { type: "separator" },
      {
        id: `addNodeFromCtx_${Type.SHOW_CHOICES}`,
        label: "Show Choices",
      },
      {
        id: `addNodeFromCtx_${Type.CHOICE_CONDITION}`,
        label: "Choice Condition",
      },
      {
        id: `addNodeFromCtx_${Type.CHOICE_TEXT}`,
        label: "Choice Text",
      },
      { type: "separator" },
      {
        id: `addNodeFromCtx_${Type.SET_VARIABLE}`,
        label: "Set Variable",
      },
      {
        id: `addNodeFromCtx_${Type.EXECUTE_ACTION}`,
        label: "Execute Action",
      },
      { type: "separator" },
      {
        id: `addNodeFromCtx_${Type.ANCHOR}`,
        label: "Anchor",
      },
      {
        id: `addNodeFromCtx_${Type.GO_TO_ANCHOR}`,
        label: "Go to Anchor",
      },
      {
        id: `addNodeFromCtx_${Type.START}`,
        label: "Start",
      },
      { type: "separator" },
      {
        id: `addNodeFromCtx_${Type.TREE_LABEL}`,
        label: "Tree Label",
      },
      {
        id: `addNodeFromCtx_${Type.CUSTOM_NODE}`,
        label: "Custom Node",
      },
    ],
    customData: "needsProject needsDialogue",
  },
  { type: "separator" },
  {
    id: "dialogueMenu",
    label: "Tree",
    submenu: [
      {
        id: "createDialogue",
        label: "Create New...",
      },
      {
        id: "selectDialogue",
        label: "Select...",
      },
      {
        id: "saveDialogue",
        label: "Save",
        shortcut: "Ctrl+S",
        customData: "needsDialogue needsUnsaved",
      },
      {
        id: "deleteDialogue",
        label: "Delete",
        customData: "needsDialogue",
      },
      {
        id: "renameDialogue",
        label: "Rename...",
        customData: "needsDialogue",
      },
      { type: "separator" },
      {
        id: "dialogueSettings",
        label: "Settings...",
        customData: "needsDialogue",
      },
      { type: "separator" },
      {
        id: "openProjectInExplorer",
        label: "Show in Explorer",
        customData: "needsDialogue",
      },
      {
        id: "saveDialogueAsImage",
        label: "Save as Image...",
        shortcut: "Ctrl+P",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject",
  },
  { type: "separator" },
  {
    id: "edit",
    label: "Edit",
    submenu: [
      {
        id: "editUndo",
        label: "Undo",
        shortcut: "Ctrl+Z",
        customData: "needsDialogue canUndo",
      },
      {
        id: "editRedo",
        label: "Redo",
        shortcut: "Ctrl+Y",
        customData: "needsDialogue canRedo",
      },
      { type: "separator" },
      {
        id: "editDuplicate",
        label: "Duplicate Node/s",
        shortcut: "Ctrl+D",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editCopy",
        label: "Copy Node/s",
        shortcut: "Ctrl+C",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editPaste_ctx",
        label: "Paste Node/s",
        shortcut: "Ctrl+P",
        customData: "needsDialogue hasClipboardNodes",
      },
      {
        id: "editDelete",
        label: "Delete Node/s",
        shortcut: "Delete",
        customData: "needsDialogue canDelete",
      },
      {
        id: "editSelectAll",
        label: "Select All Node/s",
        shortcut: "Ctrl+A",
        customData: "needsDialogue",
      },
    ],
  },
  { type: "separator" },
  {
    id: "viewMenu",
    label: "View",
    submenu: [
      {
        id: "viewCenter",
        label: "Center",
        shortcut: "Ctrl+1",
        customData: "needsDialogue",
      },
      {
        id: "viewCenterSelectedNode",
        label: "Center (Selected Node)",
        shortcut: "Ctrl+2",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "viewCenterMidpointNode",
        label: "Center (Midpoint Node)",
        shortcut: "Ctrl+3",
        customData: "needsDialogue",
      },
      { type: "separator" },
      {
        id: "viewZoomIn",
        label: "Zoom In",
        shortcut: "Ctrl++",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomOut",
        label: "Zoom Out",
        shortcut: "Ctrl+-",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomReset",
        label: "Reset Zoom",
        shortcut: "Ctrl+0",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject",
  },
  { type: "separator" },
  { id: "openBlackboard", label: "Blackboard...", customData: "noBlackboard" },
  { type: "separator" },
  { id: "quitApp", label: "Quit" },
];

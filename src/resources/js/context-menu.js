/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { searchAndModify } from "./menu.js";
import * as NodeView from "./node-view.js";

import * as Log from "./logger.js";

let g_contextMenu = null;
let g_clickCallback;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(clickCallback) {
  g_clickCallback = clickCallback;
}

export function create(event) {
  if (g_contextMenu) {
    g_contextMenu.remove();
    g_contextMenu = null;
  }

  if (!NodeView.isActive()) return;

  ///////////////

  let menu = g_basicMenu;

  // TODO: different menu depending on element clicked?
  const clickedElement = event.target;
  const nodeElement = clickedElement.closest(".drawflow-node");
  if (nodeElement) {
    // const nodeId = nodeElement.id.substring(5);
    NodeView.selectNodeElement(nodeElement);
  } else {
    // const isInsideCanvas = clickedElement.closest(".parent-drawflow");
    // if (isInsideCanvas) {
    //   Log.test("empty canvas");
    // } else {
    //   Log.test("external element");
    // }
  }

  searchAndModify(menu);
  buildMenu(menu);

  const menuWidth = g_contextMenu.offsetWidth;
  const menuHeight = g_contextMenu.offsetHeight;
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let leftPos = event.pageX;
  let topPos = event.pageY;
  if (event.clientX + menuWidth > windowWidth) {
    leftPos = event.pageX - menuWidth;
  }
  if (event.clientY + menuHeight > windowHeight) {
    topPos = event.pageY - menuHeight;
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
    g_contextMenu = null;
    return true;
  }
  return false;
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function buildMenu(menu) {
  g_contextMenu = document.createElement("div");
  g_contextMenu.id = "ctx-menu";
  g_contextMenu.className = "ctx-menu";
  g_contextMenu.style.display = "block";
  buildMenuStructure(menu, g_contextMenu);
  document.body.appendChild(g_contextMenu);
}

function buildMenuStructure(template, parentContainer, isSubmenu = false) {
  template.forEach((item) => {
    if (item.type === "separator") {
      const separator = document.createElement("hr");
      separator.className = "ctx-menu-separator";
      parentContainer.appendChild(separator);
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

      buildMenuStructure(item.submenu, submenuContainer, true);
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
    id: "dialogueMenu",
    label: "Dialogue",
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
        id: "editDelete",
        label: "Delete Node/s",
        shortcut: "Delete",
        customData: "needsDialogue canDelete",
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
      { id: "viewZoomIn", label: "Zoom In", customData: "needsDialogue" },
      {
        id: "viewZoomOut",
        label: "Zoom Out",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomReset",
        label: "Reset Zoom",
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

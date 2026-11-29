/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { DialogueState, Extension } from "./constants.js";
import { canDelete } from "./node-view.js";
import * as NodeView from "./node-view.js";
import * as Log from "./logger.js";

let g_appState;

export const Type = {
  Base: "base",
};

let g_currentMenu;

export function setMenu(menuType, appState) {
  if (NL_OS === "Linux") return;
  g_appState = appState;
  switch (menuType) {
    default:
    case Type.Base:
      g_currentMenu = structuredClone(g_baseMenu);
      break;
  }
  setMainMenu(g_currentMenu);
  updateMenu();
}

export async function updateMenu() {
  if (NL_OS === "Linux") return;
  await searchAndModify(g_currentMenu);
  updateRecentProjects();
  updateRecentDialogues();
  setMainMenu(g_currentMenu);
}

let g_currentMenuJson = "";
let g_menuTimer = null;
function setMainMenu(menu) {
  const menuJson = JSON.stringify(menu);
  if (menuJson === g_currentMenuJson) return;
  g_currentMenuJson = menuJson;
  clearTimeout(g_menuTimer);
  g_menuTimer = setTimeout(async () => {
    await Neutralino.window.setMainMenu(menu);
  }, 200);
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function searchAndModify(items) {
  if (!items) return;
  for (let item of items) {
    if (item.customData) {
      const disable = await checkTags(item.customData);
      item.isDisabled = disable;
    }
    if (item.menuItems) {
      await searchAndModify(item.menuItems);
    }
    if (item.submenu) {
      await searchAndModify(item.submenu);
    }
  }
}

async function checkTags(tagsText) {
  let disable = false;
  if (!tagsText || !tagsText.trim()) return disable;
  const tags = tagsText.trim().split(/\s+/);
  for (const tag of tags) {
    if (tag === "canUndo") {
      if (!g_appState || !g_appState.canUndo()) {
        disable = true;
        continue;
      }
    } else if (tag === "canRedo") {
      if (!g_appState || !g_appState.canRedo()) {
        disable = true;
        continue;
      }
    } else if (tag === "hasSelectedNodes") {
      if (g_appState.selection.selectedNodes.size === 0) {
        disable = true;
        continue;
      }
    } else if (tag === "hasClipboardNodes") {
      if (!(await NodeView.hasValidClipboardNodes())) {
        disable = true;
        continue;
      }
    } else if (tag === "canDelete") {
      if (!canDelete()) {
        disable = true;
        continue;
      }
    }
    //
    else if (tag === "needsProject") {
      if (!g_appState.project.folderPath) {
        disable = true;
        break;
      }
    } else if (tag === "needsDialogue") {
      if (
        !g_appState.project.folderPath ||
        g_appState.dialogue.state === DialogueState.INVALID
      ) {
        disable = true;
        break;
      }
    } else if (tag === "needsBlackboard") {
      if (!document.querySelector("#blackboard-panel")) {
        disable = true;
        break;
      }
    } else if (tag === "needsUnsaved") {
      if (g_appState.dialogue.state !== DialogueState.UNSAVED) {
        disable = true;
        break;
      }
    } else if (tag === "noBlackboard") {
      if (document.querySelector("#blackboard-panel")) {
        disable = true;
        break;
      }
    } else if (tag === "noToolButBlackboard") {
      if (
        document.querySelector("#dialogue-list-panel") ||
        document.querySelector("#text-editor-panel") ||
        document.querySelector("#preferences-panel") ||
        document.querySelector("#dialogue-settings-panel")
      ) {
        disable = true;
        break;
      }
    } else if (tag === "noTool") {
      if (
        document.querySelector("#dialogue-list-panel") ||
        document.querySelector("#text-editor-panel") ||
        document.querySelector("#blackboard-panel") ||
        document.querySelector("#preferences-panel") ||
        document.querySelector("#dialogue-settings-panel")
      ) {
        disable = true;
        break;
      }
    } else if (tag === "noModal") {
      if (document.querySelector(".modal-overlay")) {
        disable = true;
        break;
      }
    } else if (tag === "noModalButStartSelectProject") {
      const overlay = document.querySelector(".modal-overlay");
      if (
        overlay &&
        (g_appState.project.folderPath || overlay.id !== "select-project-modal")
      ) {
        disable = true;
        break;
      }
    }
  }
  return disable;
}

function updateRecentProjects() {
  const recentEntry = getItemWithId("recentProjects");
  let items = [];
  for (
    let index = g_appState.globalConfig.recentProjectPaths.length - 1;
    index >= 0;
    index--
  ) {
    const path = g_appState.globalConfig.recentProjectPaths[index];
    items.push({
      id: "recentProject_" + path,
      text: path,
    });
  }
  recentEntry.menuItems = items;
}

function updateRecentDialogues() {
  if (g_appState.project?.data?.recentDialogueIds) {
    const recentEntry = getItemWithId("recentDialogues");
    let items = [];
    for (
      let index = g_appState.project.data.recentDialogueIds.length - 1;
      index >= 0;
      index--
    ) {
      const id = g_appState.project.data.recentDialogueIds[index];
      items.push({
        id: "recentDialogue_" + id,
        text: id + "." + Extension.TOOL_DIALOGUE,
      });
    }
    recentEntry.menuItems = items;
  }
}

///////////////////////////////

// function fillItemMenuItems(itemId, menuItems) {
//   const item = getItemWithId(itemId);
//   if (item) {
//     item.menuItems = menuItems;
//     Neutralino.window.setMainMenu(g_currentMenu);
//   } else {
//     Log.warning(`[Menu] Menu item with ID "${itemId}" not found.`);
//   }
// }

function getItemWithId(itemId) {
  function search(items) {
    if (!items) return;
    for (let item of items) {
      if (item.id === itemId) {
        return item;
      }
      if (item.menuItems) {
        const returnedItem = search(item.menuItems);
        if (returnedItem) return returnedItem;
      }
    }
    return;
  }
  return search(g_currentMenu);
}

//////////////////////////////////////////////////////////////////////////////
// MENUS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const g_baseMenu = [
  {
    id: "fileMenu",
    text: "File",
    menuItems: [
      {
        id: "projectMenu",
        text: "Project",
        menuItems: [
          { id: "recentProjects", text: "Recent", menuItems: [] },
          { text: "-" }, // separator line
          { id: "projectOpenSelectModal", text: "Open/Create..." },
          {
            id: "renameProject",
            text: "Rename...",
            customData: "needsProject",
          },
          { id: "deleteProject", text: "Delete", customData: "needsProject" },
          { text: "-" }, // separator line
          {
            id: "openProjectInExplorer",
            text: "Show in Explorer",
            customData: "needsProject",
          },
          { text: "-" }, // separator line
          { id: "export", text: "Export...", customData: "needsProject" },
        ],
        customData: "noModalButStartSelectProject noTool",
      },
      {
        id: "dialogueMenu",
        text: "Tree",
        menuItems: [
          { id: "recentDialogues", text: "Recent", menuItems: [] },
          { text: "-" }, // separator line
          {
            id: "createDialogue",
            text: "Create New...",
          },
          {
            id: "selectDialogue",
            text: "Select...",
          },
          {
            id: "saveDialogue",
            text: "Save",
            shortcut: "Ctrl+S",
            customData: "needsDialogue needsUnsaved",
          },
          {
            id: "saveDialogueAs",
            text: "Save As...",
            customData: "needsDialogue needsUnsaved",
          },
          {
            id: "deleteDialogue",
            text: "Delete",
            customData: "needsDialogue",
          },
          {
            id: "renameDialogue",
            text: "Rename...",
            customData: "needsDialogue",
          },
          { text: "-" }, // separator line
          {
            id: "dialogueSettings",
            text: "Settings...",
            customData: "needsDialogue",
          },
          { text: "-" }, // separator line
          {
            id: "saveDialogueAsImage",
            text: "Save as Image...",
            shortcut: "Ctrl+P",
            customData: "needsDialogue",
          },
        ],
        customData: "needsProject noModal noTool",
      },
      { text: "-" }, // separator line
      {
        id: "preferences",
        text: "Preferences",
        customData: "noModal noTool",
      },
      { text: "-" }, // separator line
      { id: "quitApp", text: "Quit" },
    ],
    customData: "noModalButStartSelectProject noTool",
  },
  {
    id: "editMenu",
    text: "Edit",
    menuItems: [
      {
        id: "editUndo",
        text: "Undo",
        shortcut: "Ctrl+Z",
        customData: "needsDialogue canUndo",
      },
      {
        id: "editRedo",
        text: "Redo",
        shortcut: "Ctrl+Y",
        customData: "needsDialogue canRedo",
      },
      { text: "-" }, // separator line
      {
        id: "editDuplicate",
        text: "Duplicate Node/s",
        shortcut: "Ctrl+D",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editCopy",
        text: "Copy Node/s",
        shortcut: "Ctrl+C",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editPaste",
        text: "Paste Node/s",
        shortcut: "Ctrl+P",
        customData: "needsDialogue hasClipboardNodes",
      },
      {
        id: "editDelete",
        text: "Delete Node/s",
        shortcut: "Delete",
        customData: "needsDialogue canDelete",
      },
      {
        id: "editSelectAll",
        text: "Select All Node/s",
        shortcut: "Ctrl+A",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject noModal noTool",
  },
  {
    id: "viewMenu",
    text: "View",
    menuItems: [
      {
        id: "viewCenter",
        text: "Center",
        shortcut: "Ctrl+1",
        customData: "needsDialogue",
      },
      {
        id: "viewCenterSelectedNode",
        text: "Center (Selected Node)",
        shortcut: "Ctrl+2",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "viewCenterMidpointNode",
        text: "Center (Midpoint Node)",
        shortcut: "Ctrl+3",
        customData: "needsDialogue",
      },
      { text: "-" }, // separator line
      {
        id: "viewZoomIn",
        text: "Zoom In",
        shortcut: "Ctrl++",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomOut",
        text: "Zoom Out",
        shortcut: "Ctrl+-",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomReset",
        text: "Reset Zoom",
        shortcut: "Ctrl+0",
        customData: "needsDialogue",
      },
      { text: "-" }, // separator line
      {
        id: "toggleLeftPanel",
        text: "Toggle Left Panel",
        customData: "needsDialogue",
      },
      {
        id: "toggleBottomBar",
        text: "Toggle Bottom Bar",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject noModal noTool",
  },
  {
    id: "blackboardMenu",
    text: "Blackboard",
    menuItems: [
      { id: "openBlackboard", text: "Open...", customData: "noBlackboard" },
      {
        id: "closeBlackboard",
        text: "Close",
        customData: "needsBlackboard",
      },
    ],
    customData: "needsProject noModal noToolButBlackboard",
  },
  {
    id: "helpMenu",
    text: "Help",
    menuItems: [{ id: "showAbout", text: "About" }],
  },
];

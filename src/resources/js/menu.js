/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { DialogueState } from "./constants.js";
import { canDelete } from "./node-view.js";
import * as Log from "./logger.js";

let g_appState;

export const Type = {
  Base: "base",
};

const baseMenu = [
  {
    id: "fileMenu",
    text: "File",
    menuItems: [
      {
        id: "projectMenu",
        text: "Project",
        menuItems: [
          { id: "projectOpenSelectModal", text: "Open/Create..." },
          {
            id: "renameProject",
            text: "Rename...",
            customData: "needsProject",
          },
          { id: "deleteProject", text: "Delete", customData: "needsProject" },
          { text: "-" }, // separator line
          { id: "export", text: "Export...", customData: "needsProject" },
        ],
        customData: "noModal noBlackboard noTextEditor noDialogueList",
      },
      {
        id: "dialogueMenu",
        text: "Dialogue",
        menuItems: [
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
            id: "deleteDialogue",
            text: "Delete",
            customData: "needsDialogue",
          },
          {
            id: "renameDialogue",
            text: "Rename...",
            customData: "needsDialogue",
          },
        ],
        customData:
          "needsProject noModal noBlackboard noTextEditor noDialogueList",
      },
      { text: "-" }, // separator line
      { id: "quitApp", text: "Quit" },
    ],
    customData: "noModal noBlackboard noTextEditor noDialogueList",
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
        id: "editDelete",
        text: "Delete Node/s",
        shortcut: "Delete",
        customData: "needsDialogue canDelete",
      },
    ],
    customData: "needsProject noModal noBlackboard noTextEditor noDialogueList",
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
      { id: "viewZoomIn", text: "Zoom In", customData: "needsDialogue" },
      {
        id: "viewZoomOut",
        text: "Zoom Out",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomReset",
        text: "Reset Zoom",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject noModal noBlackboard noTextEditor noDialogueList",
  },
  {
    id: "blackboardMenu",
    text: "Blackboard",
    menuItems: [
      { id: "openBlackboard", text: "Open", customData: "noBlackboard" },
      {
        id: "closeBlackboard",
        text: "Close",
        customData: "needsBlackboard",
      },
    ],
    customData: "needsProject noModal noTextEditor noDialogueList",
  },
  {
    id: "helpMenu",
    text: "Help",
    menuItems: [{ id: "showAbout", text: "About" }],
  },
];

let g_currentMenu;

export function setMenu(menuType, appState) {
  g_appState = appState;
  switch (menuType) {
    default:
    case Type.Base:
      g_currentMenu = structuredClone(baseMenu);
      break;
  }
  Neutralino.window.setMainMenu(g_currentMenu);
  updateMenu();
}

export function updateMenu() {
  let itemFound = false;
  function searchAndModify(items) {
    if (!items || itemFound) return;
    for (let item of items) {
      if (item.menuItems) {
        searchAndModify(item.menuItems);
      }
      if (item.customData) {
        const disable = checkTags(item.customData);
        item.isDisabled = disable;
      }
    }
  }
  function checkTags(tagsText) {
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
      } else if (tag === "noTextEditor") {
        if (document.querySelector(".te-panel")) {
          disable = true;
          break;
        }
      } else if (tag === "noDialogueList") {
        if (document.querySelector("#dialogue-list-panel")) {
          disable = true;
          break;
        }
      } else if (tag === "noModal") {
        if (document.querySelector(".modal-overlay")) {
          disable = true;
          break;
        }
      }
    }
    return disable;
  }

  searchAndModify(g_currentMenu);
  Neutralino.window.setMainMenu(g_currentMenu);
}

// export function updateDialoguesList(dialogues) {
//   let menuItems = [];
//   dialogues.forEach((dialogueId) => {
//     menuItems.push({ id: `open-dia-${dialogueId}`, text: `${dialogueId}.dia` });
//   });
//   fillItemMenuItems("openDialogue", menuItems);
//   Neutralino.window.setMainMenu(g_currentMenu);
//   updateMenu();
// }

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function fillItemMenuItems(itemId, menuItems) {
  const item = getItemWithId(itemId);
  if (item) {
    item.menuItems = menuItems;
    Neutralino.window.setMainMenu(g_currentMenu);
  } else {
    Log.warning(`[Menu] Menu item with ID "${itemId}" not found.`);
  }
}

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

// function disableMenuItem(itemId, shouldDisable) {
//   let itemFound = false;
//   function searchAndModify(items) {
//     if (!items || itemFound) return;
//     for (let item of items) {
//       if (item.id === itemId) {
//         item.isDisabled = shouldDisable;
//         itemFound = true;
//         return;
//       }
//       if (item.menuItems) {
//         searchAndModify(item.menuItems);
//       }
//       if (item.submenu) {
//         searchAndModify(item.submenu);
//       }
//       if (itemFound) return;
//     }
//   }
//   searchAndModify(g_currentMenu);
//   if (itemFound) {
//     Neutralino.window.setMainMenu(g_currentMenu);
//   } else {
//     Log.warning(`[Menu] Menu item with ID "${itemId}" not found.`);
//   }
// }

// function disableMenuItemsWithTag(targetTag, shouldDisable) {
//   let matchCount = 0;
//   function searchAndModifyByTag(items) {
//     if (!items) return;
//     for (let item of items) {
//       if (item.customData && typeof item.customData === "string") {
//         const tags = item.customData.split(/\s+/);
//         if (tags.includes(targetTag)) {
//           item.isDisabled = shouldDisable;
//           matchCount++;
//         }
//       }
//       if (item.menuItems) {
//         searchAndModifyByTag(item.menuItems);
//       }
//       if (item.submenu) {
//         searchAndModifyByTag(item.submenu);
//       }
//     }
//   }
//   searchAndModifyByTag(g_currentMenu);
//   if (matchCount > 0) {
//     Neutralino.window.setMainMenu(g_currentMenu);
//   } else {
//     Log.warning(`[Menu] No menu items found containing tag "${targetTag}".`);
//   }
// }

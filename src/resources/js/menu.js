/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { DialogueState, Extension } from "./constants.js";
import { canDelete } from "./node-view.js";
import * as NodeView from "./node-view.js";
import * as MenuBar from "./menu-bar.js";
import * as Log from "./logger.js";

let g_appState;

export const Type = {
  Base: "base",
};

let g_currentMenu;

export function setMenu(menuType, appState) {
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
  await searchAndModify(g_currentMenu);
  updateRecentProjects();
  updateRecentDialogues();
  setMainMenu(g_currentMenu);
}

let g_currentMenuJson = "";
let g_menuTimer = null;
// function setMainMenu(menu) {
//   const menuJson = JSON.stringify(menu);
//   if (menuJson === g_currentMenuJson) return;
//   g_currentMenuJson = menuJson;
//   clearTimeout(g_menuTimer);
//   g_menuTimer = setTimeout(async () => {
//     await Neutralino.window.setMainMenu(menu);
//   }, 200);
// }
function setMainMenu(menu) {
  menu = MenuBar.sanitizeMenu(menu);
  const menuJson = JSON.stringify(menu);
  if (menuJson === g_currentMenuJson) return;
  g_currentMenuJson = menuJson;
  clearTimeout(g_menuTimer);
  g_menuTimer = setTimeout(() => {
    MenuBar.setMainMenu(menu);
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
      item.enabled = !disable;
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
      label: path,
    });
  }
  recentEntry.submenu = items;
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
        label: id + "." + Extension.TOOL_DIALOGUE,
      });
    }
    recentEntry.submenu = items;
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
      const sub = item.submenu;
      if (sub) {
        const returnedItem = search(sub);
        if (returnedItem) return returnedItem;
      }
    }
    return;
  }
  return search(g_currentMenu);
}

export function onItemClicked(itemId) {
  const item = getItemWithId(itemId);
  if (!item) return;

  if (item.type === "checkbox") {
    item.checked = !item.checked;
    setMainMenu(g_currentMenu);
  } else if (item.type === "radio") {
    setRadioChecked(g_currentMenu, itemId);
    setMainMenu(g_currentMenu);
  }
}

function setRadioChecked(items, targetId) {
  if (!items) return;
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === targetId) {
      let start = i;
      while (start > 0 && items[start - 1].type === "radio") start--;
      let end = i;
      while (end < items.length - 1 && items[end + 1].type === "radio") end++;
      for (let j = start; j <= end; j++) {
        items[j].checked = j === i;
      }
      return true;
    }
    const sub = items[i].submenu || items[i].menuItems;
    if (sub && setRadioChecked(sub, targetId)) return true;
  }
  return false;
}

//////////////////////////////////////////////////////////////////////////////
// MENUS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

// NOTE: the structure is more electron-like than neutralino as I may want to
// reuse it in an electron project

const g_baseMenu = [
  {
    id: "fileMenu",
    label: "File",
    submenu: [
      {
        id: "projectMenu",
        label: "Project",
        submenu: [
          { id: "recentProjects", label: "Recent", submenu: [] },
          { type: "separator" },
          { id: "projectOpenSelectModal", label: "Open/Create..." },
          {
            id: "renameProject",
            label: "Rename...",
            customData: "needsProject",
          },
          { id: "deleteProject", label: "Delete", customData: "needsProject" },
          { type: "separator" },
          {
            id: "openProjectInExplorer",
            label: "Show in Explorer",
            customData: "needsProject",
          },
          { type: "separator" },
          { id: "export", label: "Export...", customData: "needsProject" },
        ],
        customData: "noModalButStartSelectProject noTool",
      },
      {
        id: "dialogueMenu",
        label: "Tree",
        submenu: [
          { id: "recentDialogues", label: "Recent", submenu: [] },
          { type: "separator" },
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
            accelerator: "Ctrl+S",
            customData: "needsDialogue needsUnsaved",
          },
          {
            id: "saveDialogueAs",
            label: "Save As...",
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
            id: "saveDialogueAsImage",
            label: "Save as Image...",
            accelerator: "Ctrl+P",
            customData: "needsDialogue",
          },
        ],
        customData: "needsProject noModal noTool",
      },
      { type: "separator" },
      {
        id: "preferences",
        label: "Preferences",
        customData: "noModal noTool",
      },
      { type: "separator" },
      { id: "quitApp", label: "Quit" },
    ],
    customData: "noModalButStartSelectProject noTool",
  },
  {
    id: "editMenu",
    label: "Edit",
    submenu: [
      {
        id: "editUndo",
        label: "Undo",
        accelerator: "Ctrl+Z",
        customData: "needsDialogue canUndo",
      },
      {
        id: "editRedo",
        label: "Redo",
        accelerator: "Ctrl+Y",
        customData: "needsDialogue canRedo",
      },
      { type: "separator" },
      {
        id: "editDuplicate",
        label: "Duplicate Node/s",
        accelerator: "Ctrl+D",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editCopy",
        label: "Copy Node/s",
        accelerator: "Ctrl+C",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "editPaste",
        label: "Paste Node/s",
        accelerator: "Ctrl+V",
        customData: "needsDialogue hasClipboardNodes",
      },
      {
        id: "editDelete",
        label: "Delete Node/s",
        accelerator: "Delete",
        customData: "needsDialogue canDelete",
      },
      {
        id: "editSelectAll",
        label: "Select All Node/s",
        accelerator: "Ctrl+A",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject noModal noTool",
  },
  {
    id: "viewMenu",
    label: "View",
    submenu: [
      {
        id: "viewCenter",
        label: "Center",
        accelerator: "Ctrl+1",
        customData: "needsDialogue",
      },
      {
        id: "viewCenterSelectedNode",
        label: "Center (Selected Node)",
        accelerator: "Ctrl+2",
        customData: "needsDialogue hasSelectedNodes",
      },
      {
        id: "viewCenterMidpointNode",
        label: "Center (Midpoint Node)",
        accelerator: "Ctrl+3",
        customData: "needsDialogue",
      },
      { type: "separator" },
      {
        id: "viewZoomIn",
        label: "Zoom In",
        accelerator: "Ctrl++",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomOut",
        label: "Zoom Out",
        accelerator: "Ctrl+-",
        customData: "needsDialogue",
      },
      {
        id: "viewZoomReset",
        label: "Reset Zoom",
        accelerator: "Ctrl+0",
        customData: "needsDialogue",
      },
      { type: "separator" },
      {
        id: "toggleLeftPanel",
        label: "Toggle Left Panel",
        customData: "needsDialogue",
      },
      {
        id: "toggleBottomBar",
        label: "Toggle Bottom Bar",
        customData: "needsDialogue",
      },
    ],
    customData: "needsProject noModal noTool",
  },
  {
    id: "blackboardMenu",
    label: "Blackboard",
    submenu: [
      { id: "openBlackboard", label: "Open...", customData: "noBlackboard" },
      {
        id: "closeBlackboard",
        label: "Close",
        customData: "needsBlackboard",
      },
    ],
    customData: "needsProject noModal noToolButBlackboard",
  },
  {
    id: "helpMenu",
    label: "Help",
    submenu: [{ id: "showAbout", label: "About" }],
  },
  // {
  //   id: "testMenu",
  //   label: "Test",
  //   submenu: [
  //     {
  //       id: "testCheck1",
  //       label: "Check 1",
  //       type: "checkbox",
  //       checked: true,
  //       accelerator: "Ctrl+M",
  //     },
  //     {
  //       id: "testCheck2",
  //       label: "Check 2",
  //       type: "checkbox",
  //       checked: false,
  //     },
  //     { type: "separator" },
  //     {
  //       id: "testRadioSmall",
  //       label: "Radio option 1",
  //       type: "radio",
  //       checked: false,
  //     },
  //     {
  //       id: "testRadioMedium",
  //       label: "Radio option 2",
  //       type: "radio",
  //       checked: true,
  //     },
  //     {
  //       id: "testRadioLarge",
  //       label: "Radio option 3",
  //       type: "radio",
  //       checked: false,
  //     },
  //     { type: "separator" },
  //     {
  //       id: "testNested",
  //       label: "Nested Submenu",
  //       submenu: [
  //         {
  //           id: "testSubCheck",
  //           label: "Nested Checkbox",
  //           type: "checkbox",
  //           checked: true,
  //         },
  //         { type: "separator" },
  //         {
  //           id: "testDeepSub",
  //           label: "Level 2 Submenu",
  //           submenu: [
  //             { id: "testDeepItem1", label: "Action 1" },
  //             { id: "testDeepItem2", label: "Disabled", enabled: false },
  //           ],
  //         },
  //       ],
  //     },
  //     { type: "separator" },
  //     {
  //       id: "testDisabled",
  //       label: "Disabled Item",
  //       accelerator: "Ctrl+Shift+X",
  //       enabled: false,
  //     },
  //     { type: "separator" },
  //     {
  //       id: "testLongList",
  //       label: "Long Scrollable List",
  //       submenu: Array.from({ length: 30 }, (_, i) => ({
  //         id: `testLongItem_${i + 1}`,
  //         label: `Scroll List Item ${i + 1}`,
  //         accelerator: i === 0 ? "Ctrl+Shift+1" : undefined,
  //       })),
  //     },
  //   ],
  // },
];

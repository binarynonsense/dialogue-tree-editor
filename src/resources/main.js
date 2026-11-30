/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as AppUtils from "./js/app-utils.js";
import * as Workspace from "./js/workspace.js";
import * as Modals from "./js/modals/modals.js";
import * as Toasts from "./js/toasts.js";
import * as Path from "./js/path-utils.js";
import * as Menu from "./js/menu.js";
import * as MenuBar from "./js/menu-bar.js";
import * as ContextMenu from "./js/context-menu.js";
import * as Input from "./js/input.js";
import * as NodeView from "./js/node-view.js";
import * as Inspector from "./js/inspector.js";
import * as Blackboard from "./js/blackboard.js";
import * as DialogueList from "./js/dialogue-list.js";
import * as Preferences from "./js/preferences.js";
import * as DialogueSettings from "./js/dialogue-settings.js";
import * as Nodes from "./js/nodes/nodes.js";
import {
  DialogueState,
  Extension,
  LineType,
  Orientation,
  TreeType,
  Zoom,
} from "./js/constants.js";
import * as Log from "./js/logger.js";

const g_appName = "ADTE - Dialogue Tree Editor";
const g_bottomBarHeight = "30px";
const g_leftPanelWidth = "190px";
const g_rightPanelWidth = "300px";

//////////////////////////////////////////////////////////////////////////////
// STATE /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const g_appState = {
  globalConfig: null,
  async saveGlobalConfig() {
    this.globalConfig.lastProjectPath =
      this.project.folderPath ?? this.globalConfig.lastProjectPath;
    // avoid zoom value underflows/overflows and limit to 2 decimals
    let safeZoom = Math.round(NodeView.getZoomValue() * 1000) / 1000;
    safeZoom = Math.round(safeZoom * 100) / 100;
    this.globalConfig.lastZoomValue = safeZoom;
    //
    this.globalConfig.panelStates.left = {
      hidden: document
        .querySelector("#sidebar-left")
        .classList.contains("sidebar-hidden"),
    };
    this.globalConfig.panelStates.bottom = {
      hidden: document
        .querySelector("#bottombar")
        .classList.contains("sidebar-hidden"),
    };
    //
    await AppUtils.saveGlobalConfig(structuredClone(this.globalConfig));
  },

  //////////////////////////

  project: {
    folderPath: null,
    data: null,
    dialoguesList: [],
  },

  async saveProjectData(updateBlackboard = false) {
    if (this.project.folderPath && this.project.data) {
      if (updateBlackboard) {
        this.project.data.blackboard.variables =
          Blackboard.getProjectVariables();
        this.project.data.blackboard.actions = Blackboard.getProjectActions();
        this.project.data.blackboard.characters =
          Blackboard.getProjectCharacters();
      }
      await Workspace.saveDataInProjectFile(
        this.project.folderPath,
        this.project.data,
      );
    }
  },

  setActiveProject(folderPath, data = null) {
    this.project.folderPath = folderPath;
    this.project.data = data;
    this.globalConfig.lastProjectPath =
      folderPath ?? this.globalConfig.lastProjectPath;
    if (data) {
      Blackboard.setProjectVariables(this.project.data.blackboard.variables);
      Blackboard.setProjectActions(this.project.data.blackboard.actions);
      Blackboard.setProjectCharacters(this.project.data.blackboard.characters);
    } else {
      Blackboard.setProjectVariables(null);
      Blackboard.setProjectActions(null);
      Blackboard.setProjectCharacters(null);
    }
  },

  addCurrentDialogueToRecent() {
    if (
      !this.project.data ||
      !this.project.data.recentDialogueIds ||
      !this.dialogue.id
    )
      return;
    const recent = this.project.data.recentDialogueIds;
    const id = this.dialogue.id;
    let foundIndex;
    for (let index = 0; index < recent.length; index++) {
      if (recent[index] === id) {
        foundIndex = index;
        break;
      }
    }
    if (foundIndex !== undefined) {
      // remove, to update and put last
      recent.splice(foundIndex, 1);
    }
    let newEntry = id;
    recent.push(newEntry);
    if (recent.length > 30) {
      recent.splice(0, recent.length - 30);
    }
  },

  //////////////////////////

  dialogue: {
    id: null,
    state: DialogueState.INVALID,
    data: null,
  },

  async saveDialogueData(setAsSaved = true) {
    this.dialogue.data.blackboard.variables = Blackboard.getDialogueVariables();
    this.dialogue.data.blackboard.actions = Blackboard.getDialogueActions();
    this.dialogue.data.blackboard.anchors = Blackboard.getDialogueAnchors();
    const result = await Workspace.saveDataInDialogueFile(
      this.project.folderPath,
      this.dialogue.id,
      this.dialogue.data,
    );
    if (setAsSaved) this.setDialogueState(DialogueState.SAVED);
    if (result) {
      Log.debug(`[Main] Dialogue data saved: ${this.dialogue.id}`);
    }
    return true;
  },

  setDialogueState(newState, takeSnapshot = true) {
    const currentState = this.dialogue.state;
    this.dialogue.state = newState;
    updateBottombar();
    if (currentState !== newState) {
      updateUI();
      Log.debug(`[Main] Dialogue state changed to: ${newState}`);
    }
    // undo/redo snapshot
    if (takeSnapshot && newState === DialogueState.UNSAVED) {
      this.takeSnapshot();
    }
  },

  getDialogueState() {
    return this.dialogue.state;
  },

  async setActiveDialogue(dialogueId, data = null) {
    this.project.data.activeDialogueId = dialogueId;
    this.dialogue.id = dialogueId;
    this.dialogue.data = data;
    //
    if (!dialogueId) {
      this.setDialogueState(DialogueState.INVALID); // calls updateUI();
      document
        .querySelector("#sidebar-node-buttons")
        .classList.add("display-none");
      // document
      //   .querySelector("#sidebar-bottom-buttons")
      //   .classList.add("display-none");
    } else {
      updateUI();
    }
    await rebuildDialoguesList();
    this.addCurrentDialogueToRecent();
    if (this.dialogue.data) {
      Blackboard.setDialogueVariables(
        this.dialogue.data.blackboard.variables ?? [],
      );
      Blackboard.setDialogueActions(
        this.dialogue.data.blackboard.actions ?? [],
      );
      Blackboard.setDialogueAnchors(
        this.dialogue.data.blackboard.anchors ?? [],
      );
    } else {
      Blackboard.setDialogueVariables([]);
      Blackboard.setDialogueActions([]);
      Blackboard.setDialogueAnchors([]);
    }
    this.clearSnapshots();
    this.takeSnapshot();
    await this.saveProjectData();
    Log.debug(`[Main] Active dialogue changed to: ${dialogueId}`);
  },

  getDialogueLineStyle() {
    if (
      this.dialogue?.data?.settings &&
      this.dialogue.data.settings.connectionLineType !== LineType.DEFAULT &&
      Object.values(LineType).includes(
        this.dialogue.data.settings.connectionLineType,
      )
    ) {
      return this.dialogue.data.settings.connectionLineType;
    } else {
      return g_appState.globalConfig.connectionLineType || LineType.HYBRID;
    }
  },

  //////////////////////////

  editor: null,

  //////////////////////////

  selection: {
    isSelecting: false,
    startX: 0,
    startY: 0,
    isDraggingNodes: false,
    draggedNodeId: null,
    dragStartX: 0,
    dragStartY: 0,
    lastPositions: {},
    boxElement: null,
    selectedNodes: new Map(),
  },

  //////////////////////////

  snapshots: {
    undo: [],
    redo: [],
  },

  clearSnapshots() {
    this.snapshots.undo = [];
    this.snapshots.redo = [];
  },

  takeSnapshot: (() => {
    return function (cancelOnly = false) {
      clearTimeout(this._snapshotTimeout);
      if (cancelOnly) return;
      this._snapshotTimeout = setTimeout(() => {
        const snapshot = JSON.stringify(this.editor.export());
        if (
          this.snapshots.undo.length > 0 &&
          this.snapshots.undo.at(-1) === snapshot
        ) {
          Log.debug("[UndoRedo] snapshot is the same as last one");
          return;
        }
        this.snapshots.undo.push(snapshot);
        if (this.snapshots.undo.length > 30) {
          this.snapshots.undo.shift();
        }
        this.snapshots.redo = [];
        // Log.debug("[UndoRedo] snapshot taken");
      }, 300);
    };
  })(),

  reestablishSelection(selectedIds) {
    if (selectedIds.length > 0) {
      selectedIds.forEach((id) => {
        const element = document.querySelector(`#node-${id}`);
        if (element) {
          NodeView.selectNodeElement(element);
        }
      });
    }
  },

  canUndo() {
    if (this.snapshots.undo.length === 0) {
      return false;
    }
    const currentTree = JSON.stringify(this.editor.export());
    let targetIndex = this.snapshots.undo.length - 1;
    if (
      this.snapshots.undo[targetIndex] === currentTree &&
      this.snapshots.undo.length > 1
    ) {
      targetIndex--;
    }
    const targetState = this.snapshots.undo[targetIndex];
    if (targetState === currentTree) {
      return false;
    }
    return true;
  },

  async undo() {
    this.takeSnapshot(true);
    if (!this.canUndo()) {
      Log.debug("[UndoRedo] can't undo");
      return false;
    }
    const currentTree = JSON.stringify(this.editor.export());
    if (
      this.snapshots.redo.length === 0 ||
      this.snapshots.redo.at(-1) !== currentTree
    ) {
      this.snapshots.redo.push(currentTree);
      if (this.snapshots.redo.length > 30) {
        this.snapshots.redo.shift();
      }
    }
    if (
      this.snapshots.undo.at(-1) === currentTree &&
      this.snapshots.undo.length > 1
    ) {
      this.snapshots.undo.pop();
    }
    const targetState =
      this.snapshots.undo.length > 1
        ? this.snapshots.undo.pop()
        : this.snapshots.undo[0];
    const selectedIds = [...this.selection.selectedNodes.keys()];
    const savedTree = JSON.parse(targetState);
    //
    const isSameTree = NodeView.isSameTreeData(
      this.dialogue.data.treeData,
      savedTree,
    );
    //
    if (await NodeView.loadDialogueTree(savedTree)) {
      isSameTree
        ? this.setDialogueState(DialogueState.SAVED, false)
        : this.setDialogueState(DialogueState.UNSAVED, false);
      NodeView.updateAllNodesHtml(false);
      Inspector.reset();
      this.reestablishSelection(selectedIds);
      return true;
    }
    return false;
  },

  canRedo() {
    if (this.snapshots.redo.length === 0) {
      return false;
    }
    const currentTree = JSON.stringify(this.editor.export());
    let targetIndex = this.snapshots.redo.length - 1;
    if (
      this.snapshots.redo[targetIndex] === currentTree &&
      this.snapshots.redo.length > 1
    ) {
      targetIndex--;
    }
    const targetState = this.snapshots.redo[targetIndex];
    if (targetState === currentTree) {
      return false;
    }
    return true;
  },

  async redo() {
    this.takeSnapshot(true);
    if (!this.canRedo()) {
      Log.debug("[UndoRedo] can'tt redo");
      return false;
    }
    const currentTree = JSON.stringify(this.editor.export());
    if (
      this.snapshots.undo.length === 0 ||
      this.snapshots.undo.at(-1) !== currentTree
    ) {
      this.snapshots.undo.push(currentTree);
      if (this.snapshots.undo.length > 30) {
        this.snapshots.undo.shift();
      }
    }
    if (
      this.snapshots.redo.at(-1) === currentTree &&
      this.snapshots.redo.length > 1
    ) {
      this.snapshots.redo.pop();
    }
    const targetState = this.snapshots.redo.pop();
    const selectedIds = [...this.selection.selectedNodes.keys()];
    const savedTree = JSON.parse(targetState);
    //
    const isSameTree = NodeView.isSameTreeData(
      this.dialogue.data.treeData,
      savedTree,
    );
    //
    if (await NodeView.loadDialogueTree(savedTree)) {
      isSameTree
        ? this.setDialogueState(DialogueState.SAVED, false)
        : this.setDialogueState(DialogueState.UNSAVED, false);
      NodeView.updateAllNodesHtml(false);
      Inspector.reset();
      this.reestablishSelection(selectedIds);
      return true;
    }
    return false;
  },
};

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

document.addEventListener("DOMContentLoaded", async () => {
  init();
});

async function init() {
  Log.init(isDev());
  Modals.init();
  initNeutralino();
  g_appState.globalConfig = await AppUtils.loadGlobalConfig();
  Blackboard.init(g_appState, updateUI);
  MenuBar.init({
    titleBar: false,
    showTitle: window.NL_OS === "Linux",
    title: "",
    enableAccelerators: true,
    onClick: onMenuEntryClicked,
  });

  Menu.setMenu(Menu.Type.Base, g_appState);
  ContextMenu.init(g_appState, onMenuEntryClicked);
  NodeView.init(g_appState, g_appState.globalConfig.lastZoomValue);
  Nodes.init(g_appState);
  Input.init(g_appState);

  // NOTE: I use this for screenshots
  // await Neutralino.window.setSize({
  //   width: 1280,
  //   height: 700,
  // });

  ///////////////////

  if (
    g_appState.globalConfig.lastProjectPath &&
    !(await Path.exists(g_appState.globalConfig.lastProjectPath))
  ) {
    Log.debug(
      "[Main] The last project's path in the config doesn't exist: " +
        g_appState.globalConfig.lastProjectPath,
    );
    g_appState.setActiveProject(null);
  }

  ///////////////////

  if (g_appState.globalConfig.panelStates.left.hidden) {
    disableLeftPanel();
  } else {
    enableLeftPanel();
  }
  if (g_appState.globalConfig.panelStates.bottom.hidden) {
    disableBottombar();
  } else enableBottombar();
  document.documentElement.style.setProperty(
    "--sidebar-right-width",
    g_rightPanelWidth,
  );
  //

  const sidebarLeftToggle = document.querySelector("#sidebar-left-toggle");
  sidebarLeftToggle.addEventListener("click", () => {
    toggleLeftPanel();
  });
  const bottombarToggle = document.querySelector("#bottombar-toggle");
  bottombarToggle.addEventListener("click", () => {
    toggleBottombar();
  });

  const preferencesButton = document.querySelector("#btn-preferences");
  preferencesButton.addEventListener("click", () => {
    Preferences.open(g_appState, updateUI);
  });

  const exportButton = document.querySelector("#btn-export-project");
  exportButton.addEventListener("click", () => {
    exportProject();
  });

  const blackboardButton = document.querySelector("#btn-blackboard");
  blackboardButton.addEventListener("click", () => {
    Blackboard.open();
  });

  const saveDialogueButton = document.querySelector("#btn-save-dialogue");
  saveDialogueButton.addEventListener("click", () => {
    saveCurrentDialogue();
  });

  const toggleOrientationButton = document.querySelector(
    "#btn-tree-orientation",
  );
  toggleOrientationButton.addEventListener("click", () => {
    NodeView.toggleOrientation();
  });

  const dialogueSettingsButton = document.querySelector(
    "#btn-dialogue-settings",
  );
  dialogueSettingsButton.addEventListener("click", () => {
    DialogueSettings.open(g_appState, updateUI);
  });

  const selectDialogueButton = document.querySelector("#btn-load-dialogue");
  selectDialogueButton.addEventListener("click", () => {
    selectDialogue();
  });

  const createDialogueButton = document.querySelector("#btn-create-dialogue");
  createDialogueButton.addEventListener("click", () => {
    showCreateDialogueModal(true);
  });

  const noDialogueButtons = document.querySelectorAll(
    "#no-dialogue-open-overlay button",
  );
  const noDialogueCreateButton = noDialogueButtons[0];
  noDialogueCreateButton.addEventListener("click", () => {
    showCreateDialogueModal(true);
  });
  const noDialogueSelectButton = noDialogueButtons[1];
  noDialogueSelectButton.addEventListener("click", () => {
    selectDialogue();
  });

  const ZoomInButton = document.querySelector("#btn-zoom-in");
  ZoomInButton.addEventListener("click", () => {
    NodeView.ZoomIn();
  });
  const ZoomOutButton = document.querySelector("#btn-zoom-out");
  ZoomOutButton.addEventListener("click", () => {
    NodeView.ZoomOut();
  });

  const versionSpan = document.querySelector("#bottombar-version");
  versionSpan.textContent = `v${NL_APPVERSION}`;

  // block the default context menu
  window.addEventListener(
    "contextmenu",
    (e) => {
      e.preventDefault();
    },
    true,
  );

  ///

  Inspector.init(g_appState, updateUI);
  // initDialoguesSelect();
  updateUI();
  showSelectProjectModal(g_appState.globalConfig.lastProjectPath, false);
}

//////////////////////////////////////////////////////////////////////////////
// ARGS /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function getCliArg(flagName) {
  const arg = NL_ARGS.find((arg) => arg.startsWith(`--${flagName}=`));
  return arg ? arg.split("=")[1] : undefined;
}

function hasCliFlag(flagName) {
  return NL_ARGS.includes(`--${flagName}`);
}

export function isDev() {
  return hasCliFlag("dev");
}

//////////////////////////////////////////////////////////////////////////////
// UI ////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_currentTitle = "";
let g_titleTimer = null;

function updateTitle() {
  let title = g_appName;
  if (g_appState.project.folderPath && g_appState.project.data) {
    title =
      (g_appState.project.data.name ?? "Unnamed Project") + " :: " + title;
    if (g_appState.dialogue.id) {
      let dialogueName = `${g_appState.dialogue.data.name}`;
      if (g_appState.dialogue.state === DialogueState.UNSAVED) {
        dialogueName = "*" + dialogueName;
      }
      title = dialogueName + " :: " + title;
    }
  }
  if (title === g_currentTitle) return;
  g_currentTitle = title;
  clearTimeout(g_titleTimer);
  g_titleTimer = setTimeout(() => {
    if (window.NL_OS !== "Linux") Neutralino.window.setTitle(title);
    MenuBar.setTitle(title);
  }, 150);
}

function setRtl(isRtl) {
  document.body.dir = isRtl ? "rtl" : "ltr";
  MenuBar.closeAllMenus();
}

export function updateUI() {
  updateTitle();
  Menu.updateMenu();
  ////
  const sidebarLeft = document.querySelector("#sidebar-left");
  const sidebarLeftToggle = document.querySelector("#sidebar-left-toggle");
  const sidebarRight = document.querySelector("#sidebar-right");
  const bottomBar = document.querySelector("#bottombar");
  const bottombarToggle = document.querySelector("#bottombar-toggle");
  if (g_appState.project.folderPath) {
    sidebarLeft.classList.remove("display-none");
    sidebarLeftToggle.classList.remove("display-none");
    sidebarRight.classList.remove("display-none");
    bottomBar.classList.remove("display-none");
    bottombarToggle.classList.remove("display-none");
  } else {
    sidebarLeft.classList.add("display-none");
    sidebarLeftToggle.classList.add("display-none");
    sidebarRight.classList.add("display-none");
    bottomBar.classList.add("display-none");
    bottombarToggle.classList.add("display-none");
  }
  ////
  document
    .querySelector("#add-start-node-button")
    .classList.toggle(
      "display-none",
      !g_appState.globalConfig.showAddStartNodeButton,
    );
  ////
  updateBottombar();
}

let g_bottombarTimer = null;
export function updateBottombar(isZoomUpdate) {
  if (g_bottombarTimer !== null) return;
  g_bottombarTimer = setTimeout(() => {
    if (!isZoomUpdate) {
      const saveDialogueButton = document.querySelector("#btn-save-dialogue");
      if (g_appState.dialogue.state === DialogueState.UNSAVED) {
        saveDialogueButton.classList.remove("disabled");
      } else {
        saveDialogueButton.classList.add("disabled");
      }
      const dialogueSettingsButton = document.querySelector(
        "#btn-dialogue-settings",
      );
      if (g_appState.dialogue.data) {
        dialogueSettingsButton.classList.remove("disabled");
      } else {
        dialogueSettingsButton.classList.add("disabled");
      }
    }
    ///
    const zoomValue = Math.round(NodeView.getZoomValue() * 100) / 100;
    const ZoomInButton = document.querySelector("#btn-zoom-in");
    const ZoomOutButton = document.querySelector("#btn-zoom-out");
    ZoomInButton.classList.toggle(
      "disabled",
      !g_appState.dialogue.data || zoomValue <= Zoom.MIN,
    );
    ZoomOutButton.classList.toggle(
      "disabled",
      !g_appState.dialogue.data || zoomValue >= Zoom.MAX,
    );
    ////
    const extraSectionDiv = document.querySelector("#bottombar-extra-section");
    //
    const numNodes = NodeView.getNumberOfNodes();
    const nodeContainer = document.querySelector(".drawflow");
    // const errors = nodeContainer.querySelectorAll(".field-error").length;
    const errorNodes = nodeContainer.querySelectorAll(
      ".node-body:has(.field-error)",
    ).length;
    const warningNodes = nodeContainer.querySelectorAll(
      ".node-body:has(.field-warning)",
    ).length;
    const selectedNodes = g_appState.selection.selectedNodes.size;
    //

    extraSectionDiv.innerHTML = `<span>zoom: ${zoomValue.toFixed(2)}</span><span>nodes: ${numNodes}</span><span>selected: ${selectedNodes}</span><span ${errorNodes > 0 ? `class="error"` : ""}>errors: ${errorNodes}</span><span ${warningNodes > 0 ? `class="warning"` : ""}>warnings: ${warningNodes}</span>`;
    g_bottombarTimer = null;
  }, 150);
}

async function onMenuEntryClicked(id) {
  Menu.onItemClicked(id);
  if (id === "projectOpenSelectModal") {
    // don't if already doing it?
    if (document.querySelector("#select-project-modal")) {
      Log.debug("[Main] Already showing the select modal");
      return;
    }
    showSelectProjectModal(g_appState.project.folderPath, true);
  } else if (id === "renameProject") {
    await renameCurrentProject();
  } else if (id === "deleteProject") {
    await deleteCurrentProject();
  } else if (id === "openProjectInExplorer") {
    if (!g_appState.project.data || !g_appState.project.folderPath) return;
    try {
      await Neutralino.os.open(g_appState.project.folderPath);
    } catch (error) {}
  } else if (id === "export") {
    await exportProject();
  } else if (id.startsWith("recentProject_")) {
    const folderPath = id.substring("recentProject_".length);
    const data = await Workspace.getDataInProjectFile(folderPath);
    if (data) {
      await openProject(folderPath, data);
    } else {
      Log.warning(
        "[Main] Tried to open a folder path that doesn't exist or contain a project: " +
          folderPath,
      );
      Modals.showInfoModal(
        Modals.Level.APP,
        "Error",
        `Couldn't open the project. The folder doesn't exist or it doesn't contain an ADTE project.`,
        "OK",
      );
    }
  } else if (id.startsWith("recentDialogue_")) {
    const dialogueId = id.substring("recentDialogue_".length);
    if (dialogueId === g_appState.dialogue.id) {
      Modals.showInfoModal(
        Modals.Level.APP,
        `Error`,
        `The dialogue file is already open.`,
        "OK",
      );
      return;
    }
    if (
      await Workspace.dialogueFileExists(
        g_appState.project.folderPath,
        dialogueId,
      )
    ) {
      const goOn = await checkUnsavedDialogue();
      if (!goOn) return;
      loadDialogue(dialogueId);
    } else {
      Modals.showInfoModal(
        Modals.Level.APP,
        `Error`,
        `The dialogue file no longer exists.`,
        "OK",
      );
    }
  }
  ///////////////////
  else if (id === "editUndo") {
    g_appState.undo();
  } else if (id === "editRedo") {
    g_appState.redo();
  } else if (id === "editDuplicate") {
    NodeView.duplicateSelectedNodes();
  } else if (id === "editCopy") {
    NodeView.copySelectedNodesToClipboard();
  } else if (id === "editPaste") {
    NodeView.pasteNodesFromClipboard();
  } else if (id === "editPaste_ctx") {
    NodeView.pasteNodesFromClipboard(ContextMenu.getCoords());
  } else if (id === "editDelete") {
    NodeView.onDeleteKeyDown();
  } else if (id === "editSelectAll") {
    NodeView.selectAllNodes();
  }
  //   else if (id.startsWith("addNodeFromCtx_")) {
  //   const nodeType = id.substring("addNodeFromCtx_".length);
  //   Nodes.addNewNodeInNodeView(nodeType, ContextMenu.getCoords());
  // }
  ///////////////////
  else if (id === "viewCenter") {
    NodeView.centerViewOnNodes(false);
  } else if (id === "viewCenterMidpointNode") {
    NodeView.centerViewOnNodes(true);
  } else if (id === "viewCenterSelectedNode") {
    NodeView.centerViewOnSelectedNode();
  } else if (id === "viewZoomIn") {
    NodeView.ZoomIn();
  } else if (id === "viewZoomOut") {
    NodeView.ZoomOut();
  } else if (id === "viewZoomReset") {
    NodeView.ZoomReset();
  } else if (id === "toggleLeftPanel") {
    toggleLeftPanel();
  } else if (id === "toggleBottomBar") {
    toggleBottombar();
  }
  ///////////////////
  else if (id === "openBlackboard") {
    Blackboard.open();
  } else if (id === "closeBlackboard") {
    Blackboard.requestClose();
  }
  ///////////////////
  else if (id === "createDialogue") {
    await showCreateDialogueModal(true);
  } else if (id === "selectDialogue") {
    selectDialogue();
  } else if (id === "saveDialogue") {
    await saveCurrentDialogue();
  } else if (id === "saveDialogueAs") {
    await saveCurrentDialogueAs();
  } else if (id === "deleteDialogue") {
    await deleteCurrentDialogue();
  } else if (id === "renameDialogue") {
    await renameCurrentDialogue();
  } else if (id === "saveDialogueAsImage") {
    await NodeView.saveDialogueAsImage();
  } else if (id === "dialogueSettings") {
    DialogueSettings.open(g_appState, updateUI);
  }
  ///////////////////
  else if (id.startsWith("addNodeFromCtx_")) {
    const nodeType = id.substring("addNodeFromCtx_".length);
    Nodes.addNewNodeInNodeView(nodeType, ContextMenu.getCoords());
  }
  ///////////////////
  else if (id === "showAbout") {
    Modals.showInfoModal(
      Modals.Level.APP,
      g_appName,
      `
Made by: Álvaro García
<a href="https://www.binarynonsense.com">www.binarynonsense.com</a>

Version: ${NL_APPVERSION}          
        `,
      "Licenses",
      async () => {
        Modals.showLicensesModal(await Workspace.getLicensesTexts());
      },
      "OK",
    );
    const modal = Modals.getActiveModal(Modals.Level.APP);
    modal.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (link && link.href.startsWith("http")) {
        Neutralino.os.open(link.href);
      }
    });
  }
  ///////////////////
  else if (id === "preferences") {
    Preferences.open(g_appState, updateUI);
  }
  ///////////////////
  else if (id === "quitApp") {
    await requestClose();
  }
}

async function requestClose() {
  if (document.querySelector("#blackboard-panel")) {
    // blackboard open, check if needs saving
    await Blackboard.requestClose();
  }
  const goOn = await checkUnsavedDialogue();
  if (!goOn) return;
  ////
  if (g_appState.project.folderPath && g_appState.project.data) {
    await g_appState.saveProjectData(true);
  }
  await g_appState.saveGlobalConfig();
  // TODO: clean up more here if needed
  Neutralino.app.exit();
}

async function checkUnsavedDialogue(canCancel = true) {
  if (
    g_appState.dialogue &&
    g_appState.dialogue.id &&
    g_appState.dialogue.state === DialogueState.UNSAVED
  ) {
    const choice = await new Promise((resolve) => {
      const options = [
        // TODO: is this the right level?
        Modals.Level.APP,
        "Unsaved Changes",
        "You have unsaved changes. Do you want to save before continuing?",
        "Yes",
        () => resolve("Yes"),
        "No",
        () => resolve("No"),
      ];
      if (canCancel) {
        options.push("Cancel");
        options.push(() => resolve("Cancel"));
      }
      Modals.showInfoModal(...options);
    });
    if (choice === "Yes") {
      await saveCurrentDialogue();
    } else if (choice === "Cancel") {
      return false;
    }
  }
  return true;
}

//////////////////////////////////////////////////////////////////////////////
// PROJECTS //////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function showSelectProjectModal(startingFolder, canCancel) {
  Modals.showSelectProjectModal(
    startingFolder,
    Workspace.getDataInProjectFile, // function pointer
    async (result) => {
      const data = await Workspace.getOrCreateProjectData(
        result.folderPath,
        result.projectName,
      );
      await openProject(result.folderPath, data);
    },
    canCancel,
  );
}

async function openProject(folderPath, data) {
  Modals.closeActiveModal(Modals.Level.NODE_VIEW, "select-project-modal");
  if (
    g_appState.project.data &&
    g_appState.project.folderPath &&
    g_appState.project.folderPath === folderPath
  ) {
    // it's already open
    Toasts.show("The project is already open.", 3000);
    return;
  }
  const goOn = await checkUnsavedDialogue();
  if (!goOn) return;
  g_appState.setActiveProject(folderPath, data);
  NodeView.clearView();
  if (await loadDialogue(g_appState.project.data.activeDialogueId)) {
  } else {
    g_appState.setActiveDialogue(null);
  }
  //
  await rebuildDialoguesList();
  //
  addPathToRecentProjects(folderPath);
  //
  updateUI();
}

async function deleteCurrentProject() {
  if (!g_appState.project.data) return;
  Modals.showInfoModal(
    Modals.Level.APP,
    `Delete Project`,
    `
Are you sure you want to delete the project folder and all its contents? 

Project Name:
${g_appState.project.data.name}

Project Folder:
${g_appState.project.folderPath}`,
    "Yes",
    async () => {
      await Workspace.deleteProjectFolder(g_appState.project.folderPath);
      NodeView.clearView();
      await showSelectProjectModal(undefined, false);
    },
    "No",
  );
}

async function renameCurrentProject() {
  Log.debug("[Main] Request current project rename.");
  if (!g_appState.project.data) return;

  Modals.showEditText(
    Modals.Level.NODE_VIEW,
    "Rename Project",
    "Name",
    g_appState.project.data.name,
    undefined,
    async (result) => {
      if (result !== g_appState.project.data.name) {
        g_appState.project.data.name = result;
        await g_appState.saveProjectData();
        updateUI();
      }
    },
  );
}

function selectDialogue() {
  DialogueList.open(
    g_appState,
    updateUI,
    async (result) => {
      if (result) {
        const goOn = await checkUnsavedDialogue();
        if (!goOn) return;
        loadDialogue(result);
      }
    },
    async (result) => {
      showCreateDialogueModal(true);
    },
    deleteDialogue,
  );
}

async function exportProject() {
  const projectPath = g_appState.project.folderPath;
  if (!projectPath) return;
  if (
    g_appState.dialogue.id &&
    g_appState.dialogue.state === DialogueState.UNSAVED
  ) {
    // check for unsaved changes
    const choice = await new Promise((resolve) => {
      Modals.showInfoModal(
        // TODO: is this the right level?
        Modals.Level.APP,
        "Unsaved Changes",
        "You have unsaved changes. Do you want to save before exporting?",
        "Yes",
        () => resolve("Yes"),
        "No",
        () => resolve("No"),
        "Cancel",
        () => resolve("Cancel"),
      );
    });
    if (choice === "Yes") {
      await saveCurrentDialogue();
    } else if (choice === "Cancel") {
      return;
    }
  }
  //////
  const lastUsedExportPath =
    g_appState.globalConfig.lastExportPaths.get(projectPath);
  Modals.showExportProjectModal(
    lastUsedExportPath,
    g_appState.project.dialoguesList,
    async (result) => {
      // update last used path
      const lastExportPaths = g_appState.globalConfig.lastExportPaths;
      if (lastExportPaths.has(projectPath)) {
        lastExportPaths.delete(projectPath);
      }
      lastExportPaths.set(projectPath, result.folderPath);
      if (lastExportPaths.size > 50) {
        const oldestKey = lastExportPaths.keys().next().value;
        lastExportPaths.delete(oldestKey);
      }
      // export project
      let didExportProject = false;
      if (result.exportBlackboard && g_appState.project.data.blackboard) {
        const outData = {
          type: "project",
          createdAt: new Date().toISOString(),
          version: NL_APPVERSION,
          data: g_appState.project.data.blackboard,
        };
        const filePath = Path.join(
          result.folderPath,
          "project." +
            Extension.EXPORTED_BLACKBOARD +
            (result.addJsonExtension ? ".json" : ""),
        );
        const json = JSON.stringify(outData, null, 2);
        await Neutralino.filesystem.writeFile(filePath, json);
        didExportProject = true;
        Log.debug(`[Main] Project exported to "${filePath}".`);
      }
      // export all dialogues or current
      let dialogueList;
      if (result.exportDialogues === "all") {
        dialogueList = g_appState.project.dialoguesList;
      } else if (result.exportDialogues === "current") {
        if (g_appState.dialogue.id) {
          dialogueList = [g_appState.dialogue.id];
        }
      } else if (result.exportDialogues === "selected") {
        dialogueList = result.exportSelectedNames;
      }
      if (dialogueList.length <= 0) {
        if (didExportProject) {
          Modals.showInfoModal(
            Modals.Level.APP,
            `Warning`,
            `Project blackboard correctly exported to <i>${result.folderPath}</i> but the list of dialogues to export was empty.`,
            "OK",
          );
        } else {
          Modals.showInfoModal(
            Modals.Level.APP,
            `Error`,
            `The list of dialogues to export was empty.`,
            "OK",
          );
        }
        return;
      }
      let failed = 0;
      for (const dialogueId of dialogueList) {
        if (
          !(await exportDialogue(
            result.folderPath,
            dialogueId,
            result.addJsonExtension,
          ))
        ) {
          failed++;
        }
      }
      if (failed > 0) {
        Modals.showInfoModal(
          Modals.Level.APP,
          `Failure`,
          `${failed} files couldn't be exported to <i>${result.folderPath}</i>.`,
          "OK",
        );
      } else {
        Modals.showInfoModal(
          Modals.Level.APP,
          `Success`,
          `Files correctly exported to <i>${result.folderPath}</i>.`,
          "Open Folder",
          () => {
            Neutralino.os.open(result.folderPath);
          },
          "OK",
        );
      }
    },
  );

  async function exportDialogue(destFolderPath, dialogueId, addJsonExtension) {
    try {
      const { data } =
        (await Workspace.getDataInDialogueFile(
          g_appState.project.folderPath,
          dialogueId,
        )) ?? {};
      if (data && data.treeData) {
        const treeData = data.treeData;
        let localization = {};
        // localization first pass
        const nodes = treeData.drawflow.Home.data;
        for (const nodeId in nodes) {
          const node = nodes[nodeId];
          if (
            (node.name === Nodes.Type.SHOW_TEXT ||
              node.name === Nodes.Type.CHOICE_TEXT) &&
            node.data.text_0
          ) {
            const textValue = node.data.text_0.trim();
            const textHashId = await generateTextIdFromTextHash(textValue);
            localization[textHashId] = textValue;
            node.data.localization_key = textHashId;
            // delete node.data.text;
          }
        }
        // extract nodes data
        const simplifiedData = {};
        for (const nodeId in nodes) {
          const nodeInfo = nodes[nodeId];
          // customize node data if needed or skip if told to
          if (!Nodes.customizeInfoForExport(nodeInfo)) continue;
          // localization second pass
          if (
            (nodeInfo.name === Nodes.Type.SHOW_TEXT ||
              nodeInfo.name === Nodes.Type.CHOICE_TEXT) &&
            nodeInfo.data.text_0 &&
            nodeInfo.data.localization_key
          ) {
            nodeInfo.data.text_0 = nodeInfo.data.localization_key;
            delete nodeInfo.data.localization_key;
          }
          // get and sort outputs
          const outputKeys = Object.keys(nodeInfo.outputs).sort((a, b) => {
            const numA = parseInt(a.replace("output_", "")) || 0;
            const numB = parseInt(b.replace("output_", "")) || 0;
            return numA - numB;
          });
          // add to array
          const outputs = outputKeys.map((key) => {
            const connections = nodeInfo.outputs[key].connections;
            return connections && connections.length > 0
              ? connections[0].node
              : null;
          });
          // cleaned structure
          simplifiedData[nodeId] = {
            type: nodeInfo.name,
            vars: { ...nodeInfo.data },
            outputs,
          };
        }
        // extract nodes data
        const anchorIdToNode = {};
        const goToJumps = {};
        for (const nodeId in nodes) {
          const nodeInfo = nodes[nodeId];
          if (
            nodeInfo.name === Nodes.Type.ANCHOR &&
            nodeInfo.data.anchor_id_0
          ) {
            if (anchorIdToNode[nodeInfo.data.anchor_id_0]) {
              Log.warning(
                `[Export] More than one anchor with the same id: ` +
                  nodeInfo.data.anchor_id_0,
              );
            }
            anchorIdToNode[nodeInfo.data.anchor_id_0] = nodeId;
          }
        }
        for (const nodeId in nodes) {
          const nodeInfo = nodes[nodeId];
          if (
            nodeInfo.name === Nodes.Type.GO_TO_ANCHOR &&
            nodeInfo.data.anchor_id_0
          ) {
            if (anchorIdToNode[nodeInfo.data.anchor_id_0]) {
              goToJumps[nodeId] = anchorIdToNode[nodeInfo.data.anchor_id_0];
            }
          }
        }
        ////
        const outData = {
          version: NL_APPVERSION,
          type: "dialogue",
          treeData: simplifiedData,
          blackboard: data.blackboard,
          goToJumps: goToJumps,
        };
        let json = JSON.stringify(outData, null, 2);
        let filePath = Path.join(
          destFolderPath,
          dialogueId +
            "." +
            Extension.EXPORTED_DIALOGUE +
            (addJsonExtension ? ".json" : ""),
        );
        await Neutralino.filesystem.writeFile(filePath, json);
        Log.debug(`[Main] Dialogue tree exported to "${filePath}".`);
        ////
        // TODO: make a .po file instead of json, or as well as???
        json = JSON.stringify(localization, null, 2);
        filePath = Path.join(
          destFolderPath,
          dialogueId +
            "." +
            Extension.EXPORTED_LOCALIZATION +
            (addJsonExtension ? ".json" : ""),
        );
        await Neutralino.filesystem.writeFile(filePath, json);
        Log.debug(`[Main] Dialogue text exported to "${filePath}".`);
        /////////////
      } else {
        Log.error(
          `[Main] Couldn't export "${dialogueId}.${Extension.TOOL_DIALOGUE}", it has no valid data.`,
        );
        return false;
      }
      return true;
    } catch (error) {
      Log.error("[Main] Error exporting dialogue: " + error.message);
      return false;
    }
  }

  async function generateTextIdFromTextHash(text) {
    const textBuffer = new TextEncoder().encode(text.trim());
    const hashBuffer = await crypto.subtle.digest("SHA-256", textBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    // 20 chars (80 bits) should provide enough safety against collsions
    // and be visually more pleasant than the whole thing.
    return `loc_${hashHex.substring(0, 20)}`;
    // return `text_${hashHex}`;
  }
}

function addPathToRecentProjects(folderPath) {
  if (!folderPath) return;
  const recent = g_appState.globalConfig.recentProjectPaths;
  let foundIndex;
  for (let index = 0; index < recent.length; index++) {
    if (recent[index] === folderPath) {
      foundIndex = index;
      break;
    }
  }
  if (foundIndex !== undefined) {
    // remove, to update and put last
    recent.splice(foundIndex, 1);
  }
  let newEntry = folderPath;
  recent.push(newEntry);
  if (recent.length > 30) {
    recent.splice(0, recent.length - 30);
  }
}

//////////////////////////////////////////////////////////////////////////////
// DIALOGUES /////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

async function showCreateDialogueModal(canCancel) {
  const goOn = await checkUnsavedDialogue();
  if (!goOn) return;
  await Modals.showDialogueNameModal(
    g_appState.project.folderPath,
    undefined,
    async (result) => {
      const filePath = Path.join(
        g_appState.project.folderPath,
        result.fileName + "." + Extension.TOOL_DIALOGUE,
      );
      if (await Path.exists(filePath)) {
        return false;
      }
      try {
        let data = {};
        data.name = result.name;
        data.id = result.fileName;
        data.settings = {
          orientation: g_appState.globalConfig.defaultOrientation,
        };
        const templateData = await Workspace.getNewDialogueTreeData(
          result.template,
        );
        data.treeData = templateData.treeData;
        data.blackboard = templateData.blackboard;
        await Neutralino.filesystem.writeFile(
          filePath,
          JSON.stringify(data, null, 2),
        );
        await loadDialogue(data.id);
        await rebuildDialoguesList();
        Log.debug("[Main] Dialogue created " + g_appState.dialogue.id);
        return true;
      } catch (error) {
        Log.error("[Main] Failed to create new file:", error.message);
        return false;
      }
    },
    canCancel,
  );
}

async function loadDialogue(dialogueId) {
  Log.debug("[Main] Load dialogue: " + dialogueId);
  const { data, didModify } =
    (await Workspace.getDataInDialogueFile(
      g_appState.project.folderPath,
      dialogueId,
      true,
    )) ?? {};
  if (!data) return false;

  const prevState = g_appState.getDialogueState();
  if (await NodeView.loadDialogueTree(data.treeData, true)) {
    g_appState.setDialogueState(DialogueState.SAVED);
    await g_appState.setActiveDialogue(dialogueId, data);
    NodeView.setOrientation(data.settings.orientation);
    NodeView.updateAllNodesHtml(false);
    Inspector.reset();
    document
      .querySelector("#sidebar-node-buttons")
      .classList.remove("display-none");
    // document
    //   .querySelector("#sidebar-bottom-buttons")
    //   .classList.remove("display-none");
    let startNode = NodeView.getStartNodeElement();
    if (
      !startNode &&
      g_appState.dialogue.data.settings.treeType === TreeType.DIALOGUE
    ) {
      Log.warning("The dialogue didn't have a Start node, adding it.");
      Toasts.show("The dialogue didn't have a Start node, adding it.", 3000);
      Nodes.addNewNodeInNodeView(Nodes.Type.START);
      g_appState.setDialogueState(DialogueState.UNSAVED, false);
    }
    if (g_appState.globalConfig.onDialogueLoadCenterOn === "start") {
      startNode = NodeView.getStartNodeElement();
      if (startNode) {
        NodeView.selectNodeElement(startNode);
        NodeView.centerViewOnSelectedNode();
      } else {
        // coming from custom tree type?
        NodeView.centerViewOnNodes(false);
      }
    } else {
      NodeView.centerViewOnNodes(false);
    }
    if (didModify) {
      Toasts.show("The dialogue tree was modified to fix some errors.", 3000);
      g_appState.setDialogueState(DialogueState.UNSAVED, false);
    }
    return true;
  } else {
    Log.warning(`Failed loading the tree for ${dialogueId}.`);
    g_appState.setDialogueState(prevState, false);
    updateUI();
    Modals.showInfoModal(
      Modals.Level.APP,
      "Error",
      `Couldn't load the dialogue file for ${dialogueId}.`,
      "OK",
    );
    return false;
  }
}

export async function saveCurrentDialogue() {
  if (!g_appState.project.data || !g_appState.dialogue.id) return;
  const drawflowExport = NodeView.getDialogueTreeData();
  g_appState.dialogue.data.treeData = drawflowExport;
  if (await g_appState.saveDialogueData()) {
    await g_appState.saveProjectData(true); // save blackboard changes if any
    g_appState.setDialogueState(DialogueState.SAVED);
    return true;
  } else {
    //TODO: ??
  }
}

export async function saveCurrentDialogueAs() {
  if (!g_appState.project.data || !g_appState.dialogue.id) return;
  ////
  await Modals.showDialogueNameModal(
    g_appState.project.folderPath,
    {
      name: g_appState.dialogue.data.name,
      id: g_appState.dialogue.id,
      isSaveAs: true,
    },
    async (result) => {
      g_appState.dialogue.data.name = result.name;
      g_appState.dialogue.id = result.fileName;
      g_appState.project.data.activeDialogueId = result.fileName;
      const success = await saveCurrentDialogue();
      g_appState.addCurrentDialogueToRecent();
      await rebuildDialoguesList();
      updateUI();
      return success;
    },
    true,
  );
}

async function deleteDialogue(dialogueId) {
  if (!dialogueId) return false;

  const confirmed = await new Promise((resolve) => {
    Modals.showInfoModal(
      Modals.Level.APP,
      "Delete " + dialogueId,
      `Are you sure you want to delete the dialogue?

    Dialogue File:
    ${dialogueId}.dia`,
      "Yes",
      () => resolve(true),
      "No",
      () => resolve(false),
    );
  });

  if (confirmed) {
    await Workspace.deleteDialogueFile(
      g_appState.project.folderPath,
      dialogueId,
    );
    if (g_appState.dialogue.id && dialogueId === g_appState.dialogue.id) {
      NodeView.clearView();
      g_appState.setActiveDialogue(null);
    }
    await rebuildDialoguesList();
    return true;
  }
  return false;
}

async function deleteCurrentDialogue() {
  if (!g_appState.project.data || !g_appState.dialogue.id) return;
  deleteDialogue(g_appState.dialogue.id);
}

async function renameCurrentDialogue() {
  Log.debug("[Main] Request current dialogue rename.");
  if (
    !g_appState.project.data ||
    !g_appState.dialogue.id ||
    !g_appState.dialogue.data
  )
    return;

  await Modals.showDialogueNameModal(
    g_appState.project.folderPath,
    { name: g_appState.dialogue.data.name, id: g_appState.dialogue.id },
    async (result) => {
      let fileName = g_appState.dialogue.id;
      if (result.fileName !== fileName) {
        const renameResult = await Workspace.renameFile(
          Path.join(
            g_appState.project.folderPath,
            fileName + "." + Extension.TOOL_DIALOGUE,
          ),
          Path.join(
            g_appState.project.folderPath,
            result.fileName + "." + Extension.TOOL_DIALOGUE,
          ),
        );
        if (renameResult < 0) {
          return false;
        } else {
          g_appState.project.data.activeDialogueId = result.fileName;
          g_appState.dialogue.id = result.fileName;
          await g_appState.saveProjectData();
        }
      }
      //
      if (result.name !== g_appState.dialogue.data.name) {
        g_appState.dialogue.data.name = result.name;
        if (await g_appState.saveDialogueData()) {
        } else {
          // NOTE: if this fails I don't recover
        }
      }
      await rebuildDialoguesList();
      updateUI();
      return true;
    },
    true,
  );
}

export async function rebuildDialoguesList() {
  g_appState.project.dialoguesList = await Workspace.getDialoguesInProjectList(
    g_appState.project.folderPath,
  );
  const activeDialogueId = g_appState.dialogue.id;

  // const input = document.querySelector("#bottombar-dialogue-input");
  // if (activeDialogueId) {
  //   input.value = `${activeDialogueId}.dia`;
  //   input.title = `${activeDialogueId}.dia`;
  // } else {
  //   input.value = "";
  //   input.title = "";
  // }
  let bottomBarName = "";
  if (g_appState.dialogue?.data?.name) {
    bottomBarName = `<span>${g_appState.dialogue.data.name}</span> <span>(${activeDialogueId}.dia)</span>`;
  }
  document.querySelector("#bottombar-dialogue-name").innerHTML = bottomBarName;

  const noDialogue = document.getElementById("no-dialogue-open-overlay");
  if (!activeDialogueId) {
    noDialogue.classList.remove("display-none");
  } else {
    noDialogue.classList.add("display-none");
  }
}

//////////////////////////////////////////////////////////////////////////////
// PANELS ////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function toggleLeftPanel() {
  const sidebarLeft = document.querySelector("#sidebar-left");
  if (!sidebarLeft.classList.contains("sidebar-hidden")) {
    disableLeftPanel();
  } else {
    enableLeftPanel();
  }
}

function enableLeftPanel() {
  const sidebarLeft = document.querySelector("#sidebar-left");
  const sidebarLeftToggle = document.querySelector("#sidebar-left-toggle");
  sidebarLeft.classList.remove("sidebar-hidden");
  document.documentElement.style.setProperty(
    "--sidebar-left-width",
    g_leftPanelWidth,
  );
  sidebarLeftToggle.classList.remove("panel-toggle-rotate-180");
}

function disableLeftPanel() {
  const sidebarLeft = document.querySelector("#sidebar-left");
  const sidebarLeftToggle = document.querySelector("#sidebar-left-toggle");
  sidebarLeft.classList.add("sidebar-hidden");
  document.documentElement.style.setProperty("--sidebar-left-width", "0px");
  sidebarLeftToggle.classList.add("panel-toggle-rotate-180");
}

function toggleBottombar() {
  const bottombar = document.querySelector("#bottombar");
  if (!bottombar.classList.contains("sidebar-hidden")) {
    disableBottombar();
  } else {
    enableBottombar();
  }
}

function enableBottombar() {
  const bottombar = document.querySelector("#bottombar");
  const bottombarToggle = document.querySelector("#bottombar-toggle");
  bottombar.classList.remove("sidebar-hidden");
  document.documentElement.style.setProperty(
    "--bottombar-height",
    g_bottomBarHeight,
  );
  bottombarToggle.classList.remove("panel-toggle-rotate-180");
}

function disableBottombar() {
  const bottombar = document.querySelector("#bottombar");
  const bottombarToggle = document.querySelector("#bottombar-toggle");
  bottombar.classList.add("sidebar-hidden");
  document.documentElement.style.setProperty("--bottombar-height", "0px");
  bottombarToggle.classList.add("panel-toggle-rotate-180");
}

//////////////////////////////////////////////////////////////////////////////
// NEUTRALINO ////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function initNeutralino() {
  Neutralino.init();

  Neutralino.events.on("windowClose", async () => {
    requestClose();
  });

  Neutralino.events.on("mainMenuItemClicked", async (event) => {
    onMenuEntryClicked(event.detail.id);
  });

  const blockLinks = (event) => {
    const link = event.target.closest("a");
    if (link) {
      event.preventDefault();
    }
  };
  document.addEventListener("click", blockLinks, { capture: true });
  // auxclick = all other clicks not left click
  document.addEventListener("auxclick", blockLinks, { capture: true });

  Log.debug(`[Main] ADTE: v${NL_APPVERSION}.`);
  Log.debug(`[Main] OS: ${NL_OS} (${NL_ARCH}).`);
  Log.debug(
    `[Main] Neutralino: client v${NL_CVERSION}, framework v${NL_VERSION}.`,
  );
  Log.debug(`[Main] App path: ${NL_PATH}`);
  Log.debug(`[Main] App data path: ${NL_DATAPATH}`);
}

//////////////////////////////////////////////////////////////////////////////
// REFERENCES ////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

/*

Drawflow:
- https://github.com/jerosoler/Drawflow

Neutralino:
- binaries: https://github.com/neutralinojs/neutralinojs/releases
- neutralino.js: https://github.com/neutralinojs/neutralino.js/releases

html-to-image:
- https://github.com/bubkoo/html-to-image
- https://www.jsdelivr.com/package/npm/html-to-image

DOMPurify:
- https://github.com/cure53/DOMPurify

Toastify
- https://github.com/apvarun/toastify-js

*/

//////////////////////////////////////////////////////////////////////////////
// TODO //////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

/*

----- SOON -----

- export anchors: dictionary anchor to node id? 
- choice condition type: available (false = don't add to list), selectable
 (false = can see but not click)...
- "Copy Variable" node: from bb var to bb var, another for action to var?

- preferences:
  - choice nodes don't check connection requirements
  - titlebar mode

- add left icon to menu bar in titlebar mode

----- BUGS ------

- 

----- MAYBE -----

- clean up recent dialogues list on load to remove files that don't exist anymore.
- "Subtree" node: it just points to a subtree to make big trees more compact.
  when reached it enters the subtree's start node and when that reaches an end
  goes to the output of the "Subtree" node.
  - data: label (purely visual) and subtree id?
  - limit to depth 1?
  - save them as part of the .dia data as they should share dialogue blackboard?
    or in independent .subdia files pointing to a parent for the blackboard data?
  - what about num. of outputs? only one? if not, could add a "Subtree Exit" node
    with an output input to map to a number, if not present default to first output).
- preferences: zoom limits and delta, or leave them hardcoded as they seem fine.
- blackboard actions (execute action): add fixed num params and types. not for now.
- log some important events to terminal.
  
*/

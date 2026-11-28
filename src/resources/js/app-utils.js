/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Path from "./path-utils.js";
import { Zoom, Orientation, LineType } from "./constants.js";
import * as Log from "./logger.js";

function getConfigPath() {
  const appDataDir = window.NL_DATAPATH;
  return Path.join(appDataDir, "app.cfg");
}

export async function saveGlobalConfig(configData) {
  try {
    const appDataDir = window.NL_DATAPATH;
    if (!appDataDir) {
      Log.error("[AppUtils] appDataDir is not defined.");
      return;
    }
    const configPath = getConfigPath();
    ////
    // JSON.stringify doesn't support maps, so I convert to object
    configData.lastExportPaths = Object.fromEntries(configData.lastExportPaths);
    ////
    const dataString = JSON.stringify(configData, null, 2);
    try {
      await Neutralino.filesystem.readDirectory(appDataDir);
    } catch (error) {
      // NOTE: this happens on the first run
      await Neutralino.filesystem.createDirectory(appDataDir);
      Log.debug(`[AppUtils] Created ${appDataDir} as it didn't exist yet.`);
    }
    await Neutralino.filesystem.writeFile(configPath, dataString);
    Log.debug(`[AppUtils] Saved global config to ${configPath}`);
  } catch (error) {
    Log.error("[AppUtils] Failed to save global app config: " + error);
  }
}

export async function loadGlobalConfig() {
  try {
    let config = {};
    const configPath = getConfigPath();
    try {
      if (await Path.exists(configPath)) {
        const text = await Neutralino.filesystem.readFile(configPath);
        Log.debug(`[AppUtils] Read global config from ${configPath}`);
        config = JSON.parse(text);
      } else {
        Log.debug(`[AppUtils] Didn't find a global config at ${configPath}`);
      }
    } catch (error) {
      Log.error(
        `[AppUtils] Error reading global config from ${configPath}: ${error}`,
      );
    }
    // SANITIZE ////
    // zoom
    if (!config.lastZoomValue || !Number.isFinite(config.lastZoomValue)) {
      config.lastZoomValue = Zoom.DEFAULT;
    } else {
      // avoid underflows/overflows and limit to 1 decimal
      let safeZoom = Math.round(config.lastZoomValue * 1000) / 1000;
      safeZoom = Math.round(safeZoom * 100) / 100;
      config.lastZoomValue = safeZoom;
      // clamp
      config.lastZoomValue = Math.max(
        Zoom.MIN,
        Math.min(config.lastZoomValue, Zoom.MAX),
      );
    }
    // lastExportPaths
    if (config.lastExportPaths && typeof config.lastExportPaths === "object") {
      // convert back to a Map
      const cleanMap = new Map();
      for (const [key, value] of Object.entries(config.lastExportPaths)) {
        if (typeof key === "string" && typeof value === "string") {
          cleanMap.set(key, value);
        }
      }
      config.lastExportPaths = cleanMap;
    } else {
      config.lastExportPaths = new Map();
    }
    // recentProjectPaths
    if (config.recentProjectPaths && Array.isArray(config.recentProjectPaths)) {
      const cleanArray = [];
      for (let index = 0; index < config.recentProjectPaths.length; index++) {
        const path = config.recentProjectPaths[index];
        // NOTE: commented as for now I don't delete non existent ones here
        // as maybe they are in an external unplugged drive right now? and the user
        // still wants them in the list for the future
        // try {
        //   await Neutralino.filesystem.readDirectory(path);
        //   cleanArray.push(path);
        // } catch (error) {
        //   Log.debug("project path in history doesn't exist");
        // }
        if (typeof path === "string") {
          cleanArray.push(path);
        }
      }
      config.recentProjectPaths = cleanArray;
    } else {
      config.recentProjectPaths = [];
    }
    // panelStates
    if (!config.panelStates || !typeof config.lastExportPaths === "object") {
      config.panelStates = {};
    }
    if (!config.panelStates.left) {
      config.panelStates.left = { hidden: false };
    }
    if (!config.panelStates.bottom) {
      config.panelStates.bottom = { hidden: false };
    }
    // preferences
    if (
      config.defaultOrientation != Orientation.HORIZONTAL &&
      config.defaultOrientation != Orientation.VERTICAL
    ) {
      config.defaultOrientation = Orientation.HORIZONTAL;
    }
    //
    if (
      config.onDialogueLoadCenterOn !== "start" &&
      config.onDialogueLoadCenterOn !== "midpoint"
    ) {
      config.onDialogueLoadCenterOn = "start";
    }
    //
    if (typeof config.addConnectionArrows !== "boolean") {
      config.addConnectionArrows = true;
    }
    //
    if (
      config.connectionLineType != LineType.BEZIER &&
      config.connectionLineType != LineType.HYBRID &&
      config.connectionLineType != LineType.STEPPED &&
      config.connectionLineType != LineType.STRAIGHT
    ) {
      config.connectionLineType = LineType.BEZIER;
    }
    //
    if (typeof config.showAddStartNodeButton !== "boolean") {
      config.showAddStartNodeButton = false;
    }
    ///////////////////////////////
    config.version = NL_APPVERSION;
    return config;
  } catch (error) {
    Log.error("[AppUtils] Fatal error getting config: " + error);
  }
}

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
    // TODO: do in a better way, starting with a default state
    const configPath = getConfigPath();
    if (await Path.exists(configPath)) {
      //////
      const text = await Neutralino.filesystem.readFile(configPath);
      Log.debug(`[AppUtils] Read global config from ${configPath}`);
      const result = JSON.parse(text);
      // zoom
      if (!result.lastZoomValue || !Number.isFinite(result.lastZoomValue)) {
        result.lastZoomValue = Zoom.DEFAULT;
      } else {
        // avoid underflows/overflows and limit to 1 decimal
        let safeZoom = Math.round(result.lastZoomValue * 1000) / 1000;
        safeZoom = Math.round(safeZoom * 100) / 100;
        result.lastZoomValue = safeZoom;
        // clamp
        result.lastZoomValue = Math.max(
          Zoom.MIN,
          Math.min(result.lastZoomValue, Zoom.MAX),
        );
      }
      // lastExportPaths
      if (
        result.lastExportPaths &&
        typeof result.lastExportPaths === "object"
      ) {
        // convert back to a Map
        const cleanMap = new Map();
        for (const [key, value] of Object.entries(result.lastExportPaths)) {
          if (typeof key === "string" && typeof value === "string") {
            cleanMap.set(key, value);
          }
        }
        result.lastExportPaths = cleanMap;
      } else {
        result.lastExportPaths = new Map();
      }
      // recentProjectPaths
      if (
        result.recentProjectPaths &&
        Array.isArray(result.recentProjectPaths)
      ) {
        const cleanArray = [];
        for (let index = 0; index < result.recentProjectPaths.length; index++) {
          const path = result.recentProjectPaths[index];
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
        result.recentProjectPaths = cleanArray;
      } else {
        result.recentProjectPaths = [];
      }
      // panelStates
      if (!result.panelStates || !typeof result.lastExportPaths === "object") {
        result.panelStates = {};
      }
      // preferences////////////////
      if (
        result.defaultOrientation != Orientation.HORIZONTAL &&
        result.defaultOrientation != Orientation.VERTICAL
      ) {
        result.defaultOrientation = Orientation.HORIZONTAL;
      }
      //
      if (
        result.onDialogueLoadCenterOn !== "start" &&
        result.onDialogueLoadCenterOn !== "midpoint"
      ) {
        result.onDialogueLoadCenterOn = "start";
      }
      //
      if (typeof result.addConnectionArrows !== "boolean") {
        result.addConnectionArrows = true;
      }
      //
      if (
        result.connectionLineType != LineType.BEZIER &&
        result.connectionLineType != LineType.HYBRID &&
        result.connectionLineType != LineType.STEPPED &&
        result.connectionLineType != LineType.STRAIGHT
      ) {
        result.connectionLineType = LineType.BEZIER;
      }
      //
      if (typeof result.showAddStartNodeButton !== "boolean") {
        result.showAddStartNodeButton = false;
      }
      ///////////////////////////////
      result.version = NL_APPVERSION;
      return result;
    }
  } catch (error) {
    Log.debug("[AppUtils] No global config found or read error: " + error);
  }
  // default state
  return {
    version: NL_APPVERSION,
    lastProjectPath: null,
    lastZoomValue: 0.7,
    lastExportPaths: new Map(),
    recentProjectPaths: [],
    //
    defaultOrientation: Orientation.HORIZONTAL,
    onDialogueLoadCenterOn: "start",
    addConnectionArrows: true,
    connectionLineType: LineType.BEZIER,
  };
}

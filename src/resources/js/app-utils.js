/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Path from "./path-utils.js";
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
    const configPath = getConfigPath();
    if (await Path.exists(configPath)) {
      //////
      const text = await Neutralino.filesystem.readFile(configPath);
      Log.debug(`[AppUtils] Read global config from ${configPath}`);
      const result = JSON.parse(text);
      // zoom
      if (!result.lastZoomValue || !Number.isFinite(result.lastZoomValue)) {
        result.lastZoomValue = 0.7;
      } else {
        // avoid underflows/overflows and limit to 1 decimal
        let safeZoom = Math.round(result.lastZoomValue * 100) / 100;
        safeZoom = Math.round(safeZoom * 10) / 10;
        result.lastZoomValue = safeZoom;
        // clamp
        result.lastZoomValue = Math.max(
          0.5,
          Math.min(result.lastZoomValue, 1.5),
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
      //////
      return result;
    }
  } catch (error) {
    Log.debug("[AppUtils] No global config found or read error: " + error);
  }
  return { lastProjectPath: null }; // default state
}

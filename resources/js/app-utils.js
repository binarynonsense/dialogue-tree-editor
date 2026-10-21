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
    const configPath = getConfigPath();
    const dataString = JSON.stringify(configData, null, 2);
    await Neutralino.filesystem.writeFile(configPath, dataString);
    Log.debug(`[AppUtils] Saved global config to ${configPath}`);
  } catch (error) {
    Log.error("[AppUtils] Failed to save global app config:", error);
  }
}

export async function loadGlobalConfig() {
  try {
    const configPath = getConfigPath();
    if (await Path.exists(configPath)) {
      const text = await Neutralino.filesystem.readFile(configPath);
      Log.debug(`[AppUtils] Read global config from ${configPath}`);
      return JSON.parse(text);
    }
  } catch (error) {
    Log.debug("[AppUtils] No global config found or read error:", error);
  }
  return { lastProjectPath: null }; // default state
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Path from "./path-utils.js";
import { Extension } from "./constants.js";
import * as Log from "./logger.js";

function isValidObject(text) {
  try {
    const obj = JSON.parse(text);
    return obj !== null && typeof obj === "object" && !Array.isArray(obj);
  } catch {
    return false;
  }
}

//////////////////////////////////////////////////////////////////////////////
// PROJECT ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const g_projectDataVersion = NL_APPVERSION;

export async function getOrCreateProjectData(projectPath, newProjectName) {
  if (await Path.exists(projectPath)) {
    let data = await getDataInProjectFile(projectPath);
    if (!data || !data.name) {
      const folderName = Path.basename(projectPath);
      data = {
        name: newProjectName || folderName,
        createdAt: new Date().toISOString(),
      };
    }
    data.updatedAt = new Date().toISOString();
    if (!data.blackboard) {
      // TODO: delete defaults? same for dialogues
      data.blackboard = {
        variables: [
          {
            uuid: "p-uuid-gold-001",
            id: "pv_player_gold",
            type: "number",
            canRead: true,
            canWrite: true,
            description: "The money the player has right now.",
          },
          {
            uuid: "p-uuid-king-002",
            id: "pv_met_king",
            type: "bool",
            canRead: true,
            canWrite: true,
            description: "",
          },
        ],
      };
    } else {
      if (!data.blackboard.variables) {
        // TODO ?
      }
      if (!data.blackboard.actions) {
        // TODO ?
      }
    }
    await saveDataInProjectFile(projectPath, data);
    return data;
  }
  return null;
}

export async function saveDataInProjectFile(projectPath, data) {
  try {
    data.version = g_projectDataVersion;
    data.updatedAt = new Date().toISOString();
    const filePath = Path.join(projectPath, "project.cfg");
    const json = JSON.stringify(data, null, 2);
    await Neutralino.filesystem.writeFile(filePath, json);
    Log.debug("[Workspace] Saved project config: " + filePath);
  } catch (error) {
    // TODO
  }
}

export async function getDataInProjectFile(projectPath) {
  try {
    const configPath = Path.join(projectPath, "project.cfg");
    const text = await Neutralino.filesystem.readFile(configPath);
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

export async function deleteProjectFolder(projectPath) {
  if (!projectPath) return false;
  try {
    await Neutralino.filesystem.remove(projectPath);
    return true;
  } catch (error) {
    Log.error("[Workspace] Delete project folder failed:", error.message);
    return false;
  }
}

//////////////////////////////////////////////////////////////////////////////
// DIALOGUES LIST ////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function getDialoguesInProjectList(projectPath) {
  if (!projectPath) return [];
  try {
    const entries = await Neutralino.filesystem.readDirectory(projectPath);
    const validDialogues = [];
    for (const entry of entries) {
      if (entry.type === "FILE") {
        const filePath = Path.join(projectPath, entry.entry);
        if (
          Path.extname(filePath) === "." + Extension.TOOL_DIALOGUE &&
          !filePath.startsWith(".")
        ) {
          validDialogues.push(
            Path.basename(entry.entry, "." + Extension.TOOL_DIALOGUE),
          );
        }
      }
    }
    return validDialogues;
  } catch (error) {
    Log.error("[Workspace] Failed to parse directory structure:", error);
    return [];
  }
}

//////////////////////////////////////////////////////////////////////////////
// TREE DATA /////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function getNewDialogueTreeData() {
  try {
    let text = await readResourcesFile("/data/new.tree");
    Log.test(text);
    return JSON.parse(text).treeData;
  } catch (error) {
    Log.error("[Workspace] Read new tree data failed:", error.message);
    return null;
  }
}

//////////////////////////////////////////////////////////////////////////////
// DIALOGUE //////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const g_dialogueDataVersion = NL_APPVERSION;

export async function getDataInDialogueFile(projectPath, dialogueId) {
  if (!projectPath || !dialogueId) return null;
  try {
    const filePath = Path.join(
      projectPath,
      dialogueId + "." + Extension.TOOL_DIALOGUE,
    );
    const text = await Neutralino.filesystem.readFile(filePath);
    if (isValidObject(text)) {
      const data = JSON.parse(text);
      if (!data.blackboard || !data.blackboard.variables) {
        data.blackboard = {
          variables: [
            {
              uuid: "d-uuid-name-001",
              id: "dv_player_name",
              type: "text",
              canRead: true,
              canWrite: true,
              default_value: "Hero",
              description: "The name of the player.",
            },
          ],
        };
      }
      // TODO: mark as unsaved if I fixed some entries? (like the blackboard)
      // TODO: check all keys and add defaults if not found
      return data;
    } else {
      Log.error("[Workspace] Invalid file content.");
    }
  } catch (error) {
    Log.error("[Workspace] Read failed: " + error.message);
  }
  return null;
}

export async function saveDataInDialogueFile(projectPath, dialogueId, data) {
  try {
    if (!data) return false;
    const filePath = Path.join(
      projectPath,
      dialogueId + "." + Extension.TOOL_DIALOGUE,
    );
    data.version = g_dialogueDataVersion;
    data.updatedAt = new Date().toISOString();
    const json = JSON.stringify(data, null, 2);
    await Neutralino.filesystem.writeFile(filePath, json);
  } catch (error) {
    Log.error("[Workspace] Write failed:", error.message);
  }
  return true;
}

export async function deleteDialogueFile(projectPath, dialogueId) {
  if (!projectPath || !dialogueId) return false;
  try {
    const filePath = Path.join(
      projectPath,
      dialogueId + "." + Extension.TOOL_DIALOGUE,
    );
    await Neutralino.filesystem.remove(filePath);
    return true;
  } catch (error) {
    Log.error("[Workspace] Remove failed:", error.message);
    return false;
  }
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

async function readResourcesFile(relativePath) {
  const cleanPath = relativePath.startsWith("/")
    ? relativePath.substring(1)
    : relativePath;
  if (window.NL_RESMODE === "directory") {
    return await Neutralino.filesystem.readFile(
      NL_PATH + "/resources/" + cleanPath,
    );
  } else {
    const pathInNeu = "/resources/" + cleanPath;
    return await Neutralino.resources.readFile(pathInNeu);
  }
}

export async function renameFile(oldFilePath, newFilePath) {
  try {
    if (!(await Path.exists(oldFilePath))) {
      return -1;
    }
    if (await Path.exists(newFilePath)) {
      return -2;
    }
    await Neutralino.filesystem.move(oldFilePath, newFilePath);
    Log.debug(`[Workspace] File successfully renamed to: ${newFilePath}`);
    return 0;
  } catch (error) {
    Log.error("[Workspace] Failed to rename file:", error);
    return -3;
  }
}

export async function getLicensesTexts() {
  let licenses = [];
  async function addLicense(name, fileName) {
    try {
      let text = await readResourcesFile("/licenses/" + fileName);
      licenses.push({ name, text });
    } catch (error) {
      Log.error(error);
    }
  }
  await addLicense("ADTE - Dialogue Tree Editor", "adte.txt");
  await addLicense("DrawFlow", "drawflow.txt");
  await addLicense("Fontawesome", "fontawesome.txt");
  await addLicense("Neutralino", "neutralino.txt");
  return licenses;
}

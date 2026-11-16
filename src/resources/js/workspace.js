/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Path from "./path-utils.js";
import { Extension, Orientation, TreeType } from "./constants.js";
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
    let data = await getDataInProjectFile(projectPath, true, newProjectName);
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

export async function getDataInProjectFile(
  projectPath,
  createNew,
  newProjectName,
) {
  let data;
  try {
    const configPath = Path.join(projectPath, "project.cfg");
    const text = await Neutralino.filesystem.readFile(configPath);
    data = JSON.parse(text);
  } catch (error) {
    if (!createNew) return null;
  }
  ///
  if (!data || !data.name) {
    const folderName = Path.basename(projectPath);
    data = {
      name: newProjectName || folderName,
      createdAt: new Date().toISOString(),
    };
  }
  data.updatedAt = new Date().toISOString();
  if (!data.blackboard) {
    data.blackboard = {};
  }
  if (data.recentDialogueIds && Array.isArray(data.recentDialogueIds)) {
    const cleanArray = [];
    for (let index = 0; index < data.recentDialogueIds.length; index++) {
      const id = data.recentDialogueIds[index];
      // TODO: commented as for now I don't delete non existent ones
      // try {
      //   const filePath = id +
      //   await Neutralino.filesystem.readDirectory(filePath);
      //   cleanArray.push(id);
      // } catch (error) {
      //   Log.debug("dialogue id in history doesn't exist");
      // }
      if (typeof id === "string") {
        cleanArray.push(id);
      }
    }
    data.recentDialogueIds = cleanArray;
  } else {
    data.recentDialogueIds = [];
  }
  //
  return data;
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

export async function getNewDialogueTreeData(templateId) {
  try {
    let fileName = "";
    switch (templateId) {
      case "0":
      default:
        fileName = "/data/new.tree";
        break;
      case "1":
        fileName = "/data/example_1.tree";
        break;
    }
    let text = await readResourcesFile(fileName);
    return JSON.parse(text);
  } catch (error) {
    Log.error("[Workspace] Read new tree data failed:", error.message);
    return null;
  }
}

//////////////////////////////////////////////////////////////////////////////
// DIALOGUE //////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

const g_dialogueDataVersion = NL_APPVERSION;

export async function getDataInDialogueFile(
  projectPath,
  dialogueId,
  sanitizeTree = false,
) {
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
        data.blackboard = {};
      }
      // settings
      if (!data.settings || typeof data.settings !== "object") {
        data.settings = {};
      }
      if (
        data.settings.orientation != Orientation.HORIZONTAL &&
        data.settings.orientation != Orientation.VERTICAL
      ) {
        data.settings.orientation = Orientation.HORIZONTAL;
      }
      if (
        data.settings.treeType !== TreeType.DIALOGUE &&
        data.settings.treeType !== TreeType.CUSTOM
      ) {
        data.settings.treeType = TreeType.DIALOGUE;
      }
      //
      let didModify = false;
      // TODO: mark as didModify if I fix the blackboard?
      // TODO: check all keys and add defaults if not found or wrong type?
      // TODO: sanitize everything?
      // sanitize tree
      if (sanitizeTree) {
        if (sanitizeTreeData(data.treeData)) {
          didModify = true;
        }
      }
      return { data, didModify };
    } else {
      Log.error("[Workspace] Invalid file content.");
    }
  } catch (error) {
    Log.error("[Workspace] Read failed: " + error.message);
  }
  return null;
}

export async function dialogueFileExists(projectPath, dialogueId) {
  const filePath = Path.join(
    projectPath,
    dialogueId + "." + Extension.TOOL_DIALOGUE,
  );
  return await Path.exists(filePath);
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
// SANITIZE //////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function sanitizeTreeData(treeData) {
  let didModify = false;
  if (treeData && treeData.drawflow) {
    const modules = treeData.drawflow;
    for (const moduleName in modules) {
      const nodes = modules[moduleName].data;
      for (const nodeId in nodes) {
        const nodeData = nodes[nodeId].data;
        for (const key in nodeData) {
          if (typeof nodeData[key] === "string") {
            const sanitizedValue = sanitizeValue(nodeData[key]);
            if (sanitizedValue !== nodeData[key]) {
              didModify = true;
              Log.debug(`Sanitized ${nodeData[key]}`);
            }
            nodeData[key] = sanitizedValue;
          }
        }
      }
    }
  }
  return didModify;
}

function sanitizeValue(value) {
  if (!value) return "";
  // no html tags allowed at all
  // my bbCode-style tags and "normal" text should be left untouched
  const sanitized = DOMPurify.sanitize(value, {
    ALLOWED_TAGS: [],
  });
  // restore some browser-safe symbols back to originals
  return sanitized
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}
// function sanitizeValue(value) {
//   if (!value) return "";
//   return DOMPurify.sanitize(value, {
//     ALLOWED_TAGS: ["b", "i", "strong", "em", "a", "p", "br", "span"],
//     // ALLOWED_ATTR: ["href", "target", "style"],
//     // VALIDATE_DOM_URIS: true,
//   });
// }
//  return value
//     .replace(/<color=([^>]+)>/g, "[color=$1]")
//     .replace(/<\/color>/g, "[/color]");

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
  await addLicense("html-to-image", "html-to-image.txt");
  await addLicense("DOMPurify", "dompurify.txt");
  await addLicense("Toastify", "toastify.txt");
  await addLicense("Neutralino", "neutralino.txt");

  return licenses;
}

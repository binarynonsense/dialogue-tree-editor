/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "./logger.js";

export const separator = "/"; //"Windows" ? "\\" : "/";

export function join(...parts) {
  return parts.join(separator);
}

export async function exists(path) {
  try {
    await Neutralino.filesystem.access(path, 0);
    return true;
  } catch (error) {
    return false;
  }
}

// emulate node path utils

export function dirname(path) {
  if (!path) return ".";
  const cleanPath = path.endsWith(separator) ? path.slice(0, -1) : path;
  const lastIndex = cleanPath.lastIndexOf(separator);
  if (lastIndex === -1) return ".";
  return cleanPath.slice(0, lastIndex) || separator;
}

// export function basename(path) {
//   if (!path) return "";
//   const cleanPath = path.endsWith(separator) ? path.slice(0, -1) : path;
//   const lastIndex = cleanPath.lastIndexOf(separator);
//   if (lastIndex === -1) return cleanPath;
//   return cleanPath.slice(lastIndex + 1);
// }
export function basename(path, suffix) {
  if (!path) return "";
  const cleanPath = path.endsWith(separator) ? path.slice(0, -1) : path;
  const lastIndex = cleanPath.lastIndexOf(separator);
  let filename = lastIndex === -1 ? cleanPath : cleanPath.slice(lastIndex + 1);
  if (suffix && filename.endsWith(suffix) && filename !== suffix) {
    filename = filename.slice(0, -suffix.length);
  }
  return filename;
}

export function extname(path) {
  if (!path) return "";
  const file = basename(path);
  const dotIndex = file.lastIndexOf(".");
  if (dotIndex <= 0) return "";
  return file.slice(dotIndex);
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

export const DialogueState = {
  INVALID: "invalid",
  SAVED: "saved",
  UNSAVED: "unsaved",
  IMPORTING: "importing",
};

export const Extension = {
  TOOL_DIALOGUE: "dia",
  EXPORTED_DIALOGUE: "dialogue",
  EXPORTED_LOCALIZATION: "loc",
  EXPORTED_BLACKBOARD: "board",
};

export const Zoom = {
  DEFAULT: 0.7,
  MIN: 0.2,
  MAX: 1.8,
  //
  DELTA: 0.05,
};

export const Orientation = {
  HORIZONTAL: "horizontal",
  VERTICAL: "vertical",
};

export const LineType = {
  DEFAULT: "default",
  BEZIER: "bezier",
  STEPPED: "stepped",
  STRAIGHT: "straight",
  HYBRID: "hybrid",
};

export const TreeType = {
  DIALOGUE: "dialogue",
  CUSTOM: "custom",
};

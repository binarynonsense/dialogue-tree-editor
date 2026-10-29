/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

// ref: ACBR logger

let g_isDebug = false;

const g_noticeTag = "[\x1b[33mNOTICE\x1b[0m]";
const g_warningTag = "[\x1b[93mWARNING\x1b[0m]";
const g_errorTag = "[\x1b[31mERROR\x1b[0m]";
const g_stackTag = "[\x1b[31mSTACK\x1b[0m]";
const g_debugTag = "[\x1b[36mDEBUG\x1b[0m]";

const g_testTag = "[\x1b[95mTEST\x1b[0m]";
const g_editorTag = "[\x1b[34mEDITOR\x1b[0m]";
const g_editorErrorTag = "[\x1b[31mEDITOR ERROR\x1b[0m]";

export function init(isDebug) {
  g_isDebug = isDebug;
}

export async function stdout(message) {
  await Neutralino.app.writeProcessOutput(`${message}`);
}

export function debug(message) {
  if (g_isDebug) {
    console.log(`${getTime()} ${g_debugTag}`, message);
    // console.trace();
  }
}

export function notice(message) {
  console.log(`${getTime()} ${g_noticeTag}`, message);
}

export function warning(message, alwaysShow = false) {
  console.log(`${getTime()} ${g_warningTag}`, message);
}

export function info(message) {
  console.log(getTime() + " " + message);
}

export function error(message, simple = false) {
  if (simple) {
    console.log(`${getTime()} ${g_errorTag}`, message);
    return;
  }
  if (message?.message) {
    console.log(
      `${getTime()} ${g_errorTag}`,
      `${message.message}\n${getCallerData()}`,
    );
  } else {
    console.log(`${getTime()} ${g_errorTag}`, `${message}\n${getCallerData()}`);
  }
  if (g_isDebug && message?.stack) {
    console.log(`${getTime()} ${g_stackTag}`, ` ${message.stack}`);
  }
  console.trace();
}

export function test(message) {
  if (g_isDebug) {
    console.log(`${getTime()} ${g_testTag}`, message);
    // console.trace();
  }
}

export function trace() {
  if (g_isDebug) {
    console.trace();
  }
}

//////////////////////////////////////////////////////////////////////

function getTime() {
  const date = new Date();
  let hour = date.getHours();
  let minutes = date.getMinutes();
  let seconds = date.getSeconds();

  return (
    "[" +
    (hour < 10 ? "0" + hour : hour) +
    ":" +
    (minutes < 10 ? "0" + minutes : minutes) +
    ":" +
    (seconds < 10 ? "0" + seconds : seconds) +
    "]"
  );
}

function getCallerData() {
  return new Error().stack.split("\n")[3];
}

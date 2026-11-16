import { NodeStart } from "./node-start.js";
import { NodeShowText } from "./node-show-text.js";
import { NodeSetVariable } from "./node-set-variable.js";
import { NodeBranchCondition } from "./node-branch-condition.js";
import { NodeBranchValues } from "./node-branch-values.js";
import { NodeExecuteAction } from "./node-execute-action.js";
import { NodeShowChoices } from "./node-show-choices.js";
import { NodeChoiceCondition } from "./node-choice-condition.js";
import { NodeChoiceText } from "./node-choice-text.js";
import { NodeAnchor } from "./node-anchor.js";
import { NodeGoToAnchor } from "./node-go-to-anchor.js";
import { NodeTreeLabel } from "./node-tree-label.js";
import { NodeCustom } from "./node-custom.js";

import { isDev } from "../../main.js";
import * as NodeView from "../node-view.js";
import * as Log from "../logger.js";

export const Type = {
  INVALID: undefined,
  START: "start",
  SHOW_TEXT: "show_text",
  SET_VARIABLE: "set_variable",
  BRANCH_CONDITION: "branch_condition",
  BRANCH_VALUES: "branch_values",
  EXECUTE_ACTION: "execute_action",
  SHOW_CHOICES: "show_choices",
  CHOICE_CONDITION: "choice_condition",
  CHOICE_TEXT: "choice_text",
  ANCHOR: "anchor",
  GO_TO_ANCHOR: "go_to_anchor",
  //
  TREE_LABEL: "tree_label",
  CUSTOM_NODE: "custom_node",
};

const g_nodes = new Map();
let g_appState;

export function init(appState) {
  g_appState = appState;
  g_nodes.set(Type.START, new NodeStart(g_appState));
  g_nodes.set(Type.SHOW_TEXT, new NodeShowText(g_appState));
  g_nodes.set(Type.SET_VARIABLE, new NodeSetVariable(g_appState));
  g_nodes.set(Type.BRANCH_CONDITION, new NodeBranchCondition(g_appState));
  g_nodes.set(Type.BRANCH_VALUES, new NodeBranchValues(g_appState));
  g_nodes.set(Type.EXECUTE_ACTION, new NodeExecuteAction(g_appState));
  g_nodes.set(Type.SHOW_CHOICES, new NodeShowChoices(g_appState));
  g_nodes.set(Type.CHOICE_CONDITION, new NodeChoiceCondition(g_appState));
  g_nodes.set(Type.CHOICE_TEXT, new NodeChoiceText(g_appState));
  g_nodes.set(Type.ANCHOR, new NodeAnchor(g_appState));
  g_nodes.set(Type.GO_TO_ANCHOR, new NodeGoToAnchor(g_appState));
  g_nodes.set(Type.TREE_LABEL, new NodeTreeLabel(g_appState));
  g_nodes.set(Type.CUSTOM_NODE, new NodeCustom(g_appState));

  // sidebar html
  const html = `
  <h3>Add Node</h3>
  <button data-node-type="${Type.SHOW_TEXT}" class="blue-border-left">Show Text</button>
  <button data-node-type="${Type.BRANCH_CONDITION}" class="purple-border-left">Branch (Condition)</button>
  <button data-node-type="${Type.BRANCH_VALUES}" class="purple-border-left">Branch (Values)</button>
  <button data-node-type="${Type.SHOW_CHOICES}" class="orange-border-left">Show Choices</button>
  <button data-node-type="${Type.CHOICE_CONDITION}" class="orange-border-left">Choice Condition</button>
  <button data-node-type="${Type.CHOICE_TEXT}" class="orange-border-left">Choice Text</button>
  <button data-node-type="${Type.SET_VARIABLE}" class="pink-border-left">Set Variable</button>
  <button data-node-type="${Type.EXECUTE_ACTION}" class="pink-border-left">Execute Action</button>
  <button data-node-type="${Type.ANCHOR}" class="cyan-border-left">Anchor</button>
  <button data-node-type="${Type.GO_TO_ANCHOR}" class="cyan-border-left">Go to Anchor</button>
  <button data-node-type="${Type.START}" class="green-border-left display-none" id="add-start-node-button">Start</button>
  <hr>
  <button data-node-type="${Type.TREE_LABEL}" class="grey-border-left">Tree Label</button>
  <hr>
  <button data-node-type="${Type.CUSTOM_NODE}" class="grey-border-left">Custom Node</button>`;
  const root = document.querySelector("#sidebar-node-buttons");
  root.innerHTML = html;
  const buttons = root.querySelectorAll("[data-node-type]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      addNewNodeInNodeView(button.getAttribute("data-node-type"));
    });
  }
}

export function getType(nodeType) {
  return g_nodes.get(nodeType);
}

export function getHtml(nodeType, nodeInfo) {
  return g_nodes.get(nodeType)?.getHtml(nodeInfo);
}

export function addNewNodeInNodeView(nodeType, position) {
  const nodeId = g_nodes.get(nodeType)?.nvAddNewNode(position);
  if (!nodeId) {
    Log.warning(`No add node function for: "${nodeType}"`);
  } else {
    const nodeEl = document.getElementById(`node-${nodeId}`);
    NodeView.selectNodeElement(nodeEl, true, true);
  }
}

export function updateNodeHtmlInNodeView(nodeElement, nodeInfo, bbMaps) {
  g_nodes.get(nodeInfo.name)?.nvUpdateNodeHtml(nodeElement, nodeInfo, bbMaps);
}

export function showInInspector(badge, container, nodeElement, nodeInfo) {
  g_nodes
    .get(nodeInfo.name)
    ?.showInInspector(badge, container, nodeElement, nodeInfo);
}

export function customizeInfoForExport(nodeInfo) {
  return g_nodes.get(nodeInfo.name)?.customizeInfoForExport(nodeInfo);
}

/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import { DialogueState } from "./constants.js";
import * as Nodes from "./nodes/nodes.js";
import * as Inspector from "./inspector.js";
import * as Blackboard from "./blackboard.js";
import * as Modals from "./modals/modals.js";
import * as Menu from "./menu.js";
import * as Input from "./input.js";
import { Zoom, Orientation, LineType } from "./constants.js";
import * as Toasts from "./toasts.js";
import * as Log from "./logger.js";

let g_appState;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(appState, zoomValue) {
  g_appState = appState;

  const container = document.getElementById("drawflow-container");
  g_appState.editor = new Drawflow(container);
  g_appState.editor.zoom_max = Zoom.MAX;
  g_appState.editor.zoom_min = Zoom.MIN;
  g_appState.editor.zoom_value = Zoom.DELTA;
  g_appState.editor.draggable_inputs = false;
  g_appState.editor.useuuid = true;
  g_appState.editor.reroute = true;
  g_appState.editor.reroute_width = 8;
  g_appState.editor.createCurvature = createCurvature;
  setOrientation(Orientation.HORIZONTAL);
  g_appState.editor.start();
  setZoomValue(zoomValue);

  initCustomSelectionHandling();
  initEvents();
  initMutationObservers();

  document.getElementById("drawflow-container").addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();

      if (e.deltaY < 0) {
        g_appState.editor.zoom_in();
      } else {
        g_appState.editor.zoom_out();
      }
    },
    { passive: false },
  );
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function clearView() {
  resetSelectionState();
  g_appState.editor.clear();
}

const markAsUnsavedIfNotImporting = () => {
  if (g_appState.dialogue.state === DialogueState.IMPORTING) {
    return;
  }
  g_appState.setDialogueState(DialogueState.UNSAVED);
};

export function isActive() {
  if (
    document.querySelector(".modal-overlay") ||
    document.querySelector("#blackboard-panel") ||
    document.querySelector("#text-editor-panel") ||
    document.querySelector("#dialogue-list-panel") ||
    document.querySelector("#preferences-panel")
  ) {
    return false;
  }
  return true;
}

//////////////////////////////////////////////////////////////////////////////
// ZOOM //////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function getZoomValue() {
  return g_appState.editor.zoom;
}

function setZoomValue(value) {
  const editor = g_appState.editor;
  editor.zoom_last_value = editor.zoom;
  editor.zoom = value;
  editor.zoom_refresh();
}

//////////////////////////////////////////////////////////////////////////////
// EVENTS ////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

// NOTE: drawflow doesn't allow multi-node selections or selecting "drawing"
// a rectangle, so I do a custom implementation

function initCustomSelectionHandling() {
  const drawflowContainer = g_appState.editor.container;
  if (!document.getElementById("drawflow-selection-style")) {
    const style = document.createElement("style");
    style.id = "drawflow-selection-style";
    style.innerHTML = `
      .drawflow-selection-box {
        position: absolute;
        border: 1px dashed #007bff;
        background: rgba(0, 123, 255, 0.15);
        pointer-events: none;
        z-index: 100;
        display: none;
      }
    `;
    document.head.appendChild(style);
  }
  g_appState.selection.boxElement = document.createElement("div");
  g_appState.selection.boxElement.className = "drawflow-selection-box";
  drawflowContainer.appendChild(g_appState.selection.boxElement);
}

function initEvents() {
  // g_appState.editor.on("import", () => {
  //   setTimeout(() => {
  //     if (g_appState.getDialogueState() === DialogueState.IMPORTING)
  //       g_appState.setDialogueState(DialogueState.SAVED);
  //   }, 0);
  // });

  g_appState.editor.on("connectionCreated", async function (connection) {
    const { output_id, input_id, output_class, input_class } = connection;
    const sourceNodeInfo = g_appState.editor.getNodeFromId(output_id);
    const targetNodeInfo = g_appState.editor.getNodeFromId(input_id);

    let errorMessage = Nodes.getType(
      sourceNodeInfo.name,
    ).nvIsNewConnectionValid(connection, sourceNodeInfo, targetNodeInfo);

    if (errorMessage) {
      Modals.showInfoModal(Modals.Level.NODE_VIEW, `Alert`, errorMessage, "OK");
      g_appState.editor.removeSingleConnection(
        output_id,
        input_id,
        output_class,
        input_class,
      );
      return;
    }

    errorMessage = Nodes.getType(targetNodeInfo.name).nvIsNewConnectionValid(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );

    if (errorMessage) {
      Modals.showInfoModal(Modals.Level.NODE_VIEW, `Alert`, errorMessage, "OK");
      g_appState.editor.removeSingleConnection(
        output_id,
        input_id,
        output_class,
        input_class,
      );
      return;
    }

    // it is valid

    Nodes.getType(sourceNodeInfo.name).nvOnConnectionCreated(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );

    Nodes.getType(targetNodeInfo.name).nvOnConnectionCreated(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );

    markAsUnsavedIfNotImporting();
  });

  g_appState.editor.on("connectionRemoved", function (connection) {
    const { output_id, input_id } = connection;
    const sourceNodeInfo = g_appState.editor.getNodeFromId(output_id);
    const targetNodeInfo = g_appState.editor.getNodeFromId(input_id);
    Nodes.getType(sourceNodeInfo.name).nvOnConnectionRemoved(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );
    Nodes.getType(targetNodeInfo.name).nvOnConnectionRemoved(
      connection,
      sourceNodeInfo,
      targetNodeInfo,
    );
    markAsUnsavedIfNotImporting();
  });

  g_appState.editor.on("nodeCreated", function (id) {
    updateNodeHtml(id); // calls markAsUnsavedIfNotImporting();
  });

  g_appState.editor.on("nodeRemoved", function (id) {
    markAsUnsavedIfNotImporting();
  });

  g_appState.editor.on("nodeInfoChanged", function (id) {
    // custom event?
    // NOTE: this isn't called when using updateNodeDataFromId, so
    // after using updateNodeDataFromId a call to
    // g_appState.editor.dispatch("nodeInfoChanged", nodeId);
    // is needed
    updateNodeHtml(id); // calls markAsUnsavedIfNotImporting();
  });

  // g_appState.editor.on("nodeMoved", function (id) {
  //   Log.debug("Node moved: " + id);
  // });

  g_appState.editor.on("import", function () {
    updateAllNodesHtml();
  });

  let drawflowElement = document.getElementById("drawflow-container");
  let oldWidth = drawflowElement.offsetWidth;
  let oldHeight = drawflowElement.offsetHeight;
  window.addEventListener("resize", () => {
    // Doesn't keep things centered as I wanted but didn't manage to do
    // it right amd doesn't feel bad, so is good enough for now
    // TODO: try to make right

    const editor = g_appState.editor;
    if (!editor) return;

    const newWidth = drawflowElement.offsetWidth;
    const newHeight = drawflowElement.offsetHeight;
    const deltaX = (newWidth - oldWidth) / 2;
    const deltaY = (newHeight - oldHeight) / 2;
    oldWidth = newWidth;
    oldHeight = newHeight;
    const activeZoom = editor.zoom;

    editor.canvas_x += deltaX;
    editor.canvas_y += deltaY;
    editor.pos_x += deltaX;
    editor.pos_y += deltaY;

    editor.precanvas.style.transform = `translate(${editor.canvas_x}px, ${editor.canvas_y}px) scale(${activeZoom})`;
  });

  // fix drawflow adding points, rerouting, to connections adding them always at
  // the end of the points list (in the last segment) so instead, hopefully, they
  // are rearranged so the new one is in the position in the list corresponding to
  // the segment in the mouse's position
  g_appState.editor.on("addReroute", function (nodeId) {
    setTimeout(() => {
      const editor = g_appState.editor;
      const nodes = editor.drawflow.drawflow[editor.module].data;
      const node = nodes[nodeId];
      if (!node || !node.outputs) return;
      ///
      Object.keys(node.outputs).forEach((outputKey) => {
        node.outputs[outputKey].connections.forEach((connection) => {
          if (connection.points && connection.points.length > 1) {
            const outSocketElement = editor.container.querySelector(
              `#node-${nodeId} .outputs .${outputKey}`,
            );
            if (outSocketElement) {
              const newPointIndex = connection.points.length - 1;
              const newPointCoords = connection.points[newPointIndex];
              const existingPoints = connection.points.slice(0, newPointIndex);
              const inSocketElement = editor.container.querySelector(
                `#node-${connection.node} .inputs .${connection.output}`,
              );

              const startX =
                node.pos_x +
                outSocketElement.offsetLeft +
                outSocketElement.offsetWidth / 2;
              const startY =
                node.pos_y +
                outSocketElement.offsetTop +
                outSocketElement.offsetHeight / 2;

              const targetNode = nodes[connection.node];
              const endX =
                (targetNode ? targetNode.pos_x : 0) +
                (inSocketElement
                  ? inSocketElement.offsetLeft + inSocketElement.offsetWidth / 2
                  : 0);
              const endY =
                (targetNode ? targetNode.pos_y : 0) +
                (inSocketElement
                  ? inSocketElement.offsetTop + inSocketElement.offsetHeight / 2
                  : 0);

              //////////////

              // get sequential segments from point to point
              // project mouse position onto each bounded segment
              // measure direct pixel distance from mouse to projected point
              // select closest segment index to insert the new waypoint
              const segmentsCoords = [
                { pos_x: startX, pos_y: startY },
                ...existingPoints,
                { pos_x: endX, pos_y: endY },
              ];
              let bestIndex = 0;
              let minDistance = Infinity;
              for (
                let segmentIndex = 0;
                segmentIndex < segmentsCoords.length - 1;
                segmentIndex++
              ) {
                const startPoint = segmentsCoords[segmentIndex];
                const endPoint = segmentsCoords[segmentIndex + 1];

                const deltaX =
                  Number(endPoint.pos_x) - Number(startPoint.pos_x);
                const deltaY =
                  Number(endPoint.pos_y) - Number(startPoint.pos_y);
                const lengthSquared = deltaX * deltaX + deltaY * deltaY;

                let projectionFactor = 0;
                if (lengthSquared !== 0) {
                  const mouseDeltaX =
                    Number(newPointCoords.pos_x) - Number(startPoint.pos_x);
                  const mouseDeltaY =
                    Number(newPointCoords.pos_y) - Number(startPoint.pos_y);
                  // dot product projection clamped between 0 and 1
                  // to stay on the segment bounds
                  projectionFactor =
                    (mouseDeltaX * deltaX + mouseDeltaY * deltaY) /
                    lengthSquared;
                  projectionFactor = Math.max(0, Math.min(1, projectionFactor));
                }

                const closestX =
                  Number(startPoint.pos_x) + projectionFactor * deltaX;
                const closestY =
                  Number(startPoint.pos_y) + projectionFactor * deltaY;

                const distanceX = Number(newPointCoords.pos_x) - closestX;
                const distanceY = Number(newPointCoords.pos_y) - closestY;
                const shortestDistanceToSegment = Math.sqrt(
                  distanceX * distanceX + distanceY * distanceY,
                );

                if (shortestDistanceToSegment < minDistance) {
                  minDistance = shortestDistanceToSegment;
                  bestIndex = segmentIndex;
                }
              }

              /////////////////

              const sortedPointsArray = [...existingPoints];
              sortedPointsArray.splice(bestIndex, 0, newPointCoords);
              const connectionElement = editor.container.querySelector(
                `.connection.node_in_node-${connection.node}.node_out_node-${nodeId}.${outputKey}.${connection.output}`,
              );
              if (connectionElement) {
                // move the svg circles so updateConnectionNodes updates
                // the lines correctly as they are what drives the redraw
                const pointCircles = Array.from(
                  connectionElement.querySelectorAll(".point"),
                );
                connection.points = sortedPointsArray;
                connection.points.forEach((pointDataReference) => {
                  const matchingCircleElement = pointCircles.find(
                    (pointCircle) =>
                      Number(pointCircle.getAttribute("cx")) ===
                        Number(pointDataReference.pos_x) &&
                      Number(pointCircle.getAttribute("cy")) ===
                        Number(pointDataReference.pos_y),
                  );
                  if (matchingCircleElement) {
                    connectionElement.appendChild(matchingCircleElement);
                  }
                });
              }
            }
          }
        });
      });

      g_appState.editor.updateConnectionNodes(`node-${nodeId}`);
      g_appState.setDialogueState(DialogueState.UNSAVED);
    }, 10);
  });

  // override drawflow's pointerdown to allow custom panning controls
  // by default it uses left click dragging
  g_appState.editor.container.addEventListener(
    "pointerdown",
    (event) => {
      const isLeftClick = event.button === 0;
      const isMiddleClick = event.button === 1;
      const isCanvasBackground =
        event.target.matches(".parent-drawflow, .parent-drawflow *") &&
        !event.target.closest(".drawflow-node") &&
        !event.target.closest(".drawflow_content_node");
      if (
        isCanvasBackground &&
        !event.target.closest(".connection") &&
        (isMiddleClick || (isLeftClick && Input.isSpacebarDown()))
      ) {
        // trick it into reading left click
        Object.defineProperty(event, "button", { get: () => 0 });
        // trick it into reading left click mask
        Object.defineProperty(event, "buttons", { get: () => 1 });
        // not calling stopPropagation or preventDefault so it goes now to
        // the default handler from drawflow
        document.body.setAttribute("data-panning", "true");
      } else {
        if (isMiddleClick) {
          // don't let it pass to drawflow's handler
          event.stopImmediatePropagation();
          event.preventDefault();
          return;
        }
        const node = event.target.closest(".drawflow-node");
        if (node && !event.target.closest(".inputs, .outputs")) {
          // only let through left click in nodes if on sockets
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      }
    },
    { capture: true },
  );

  /////

  const orientationSelect = document.querySelector(
    "#sidebar-orientation-select",
  );
  orientationSelect.addEventListener("change", () => {
    setOrientation(orientationSelect.value);
  });
}

/////////////////////////////////////////////////////////////////////////////

export function canDelete() {
  const activeEl = document.activeElement;
  const editor = g_appState.editor;
  if (
    activeEl &&
    (activeEl.tagName === "INPUT" ||
      activeEl.tagName === "TEXTAREA" ||
      activeEl.contentEditable === "true")
  ) {
    return false;
  }
  if (
    editor.connection_selected ||
    g_appState.selection.selectedNodes.size > 0
  ) {
    return true;
  }
  return false;
}

export function onDeleteKeyDown() {
  if (!canDelete()) {
    return;
  }

  const activeEl = document.activeElement;
  if (activeEl && activeEl.tagName === "BUTTON") activeEl.blur();

  const editor = g_appState.editor;
  if (!editor || !editor.drawflow) return;

  if (editor.connection_selected) {
    editor.removeConnection();
    g_appState.setDialogueState(DialogueState.UNSAVED);
    return;
  }

  const nodes = editor.drawflow.drawflow[editor.module].data;

  let triedToDeleteStart = false;
  const selectedNodes = g_appState.selection.selectedNodes;
  for (const id of selectedNodes.keys()) {
    const nodeElement = selectedNodes.get(id);
    if (nodeElement) {
      if (
        nodes[id].name !== "start" ||
        editor.getNodesFromName("start").length > 1
      ) {
        removeNode(nodeElement, id);
      } else {
        triedToDeleteStart = true;
      }
    }
  }
  // TODO:  old way, delete
  // Object.keys(nodes).forEach((nodeId) => {
  //   const nodeElement = document.getElementById(`node-${nodeId}`);
  //   if (nodeElement && isNodeElementSelected(nodeElement)) {
  //     if (nodes[nodeId].name !== "start") {
  //       removeNode(nodeElement, nodeId);
  //     } else {
  //       triedToDeleteStart = true;
  //     }
  //   }
  // });
  if (triedToDeleteStart) {
    Modals.showInfoModal(
      Modals.Level.NODE_VIEW,
      `Info`,
      `You are not allowed to delete the Start node of a dialogue.`,
      "OK",
    );
  }

  g_appState.selection.lastPositions = {};
}

export function onMouseDown(event) {
  const drawflowContainer = g_appState.editor.container;
  const target = event.target;
  const isLeftClick = event.button === 0;
  const isMiddleClick = event.button === 1;
  const isRightClick = event.button === 2;
  if (isLeftClick && Input.isSpacebarDown()) {
    return;
  }
  const isCanvasBackground =
    target &&
    (target.classList.contains("drawflow") ||
      target.classList.contains("parent-drawflow") ||
      target.classList.contains("drawflow-wrapper"));
  if (isCanvasBackground) {
    if (isLeftClick && !Input.isSpacebarDown()) {
      event.stopImmediatePropagation();
      event.preventDefault();

      if (event.shiftKey) return;

      canvasBackgroundClicked();

      if (g_appState.editor.connection_selected) {
        g_appState.editor.connection_selected.classList.remove("selected");
        g_appState.editor.connection_selected = null;
      } // so connections are also deselected

      g_appState.selection.isSelecting = true;

      const rect = drawflowContainer.getBoundingClientRect();
      g_appState.selection.startX = event.clientX - rect.left;
      g_appState.selection.startY = event.clientY - rect.top;

      g_appState.selection.boxElement.style.left = `${g_appState.selection.startX}px`;
      g_appState.selection.boxElement.style.top = `${g_appState.selection.startY}px`;
      g_appState.selection.boxElement.style.width = "0px";
      g_appState.selection.boxElement.style.height = "0px";
      g_appState.selection.boxElement.style.display = "block";
    } else if (isMiddleClick) {
      // to allow my custom panning controls I must let it propagate to the
      // pointerdown handler I set on initEvents for the drawflow container
      return;
    } else {
      // stop right click propagating
      event.stopImmediatePropagation();
      event.preventDefault();
      return;
    }
  }
  /////////////////////////////////////////////////////////////////
  if (isLeftClick && !Input.isSpacebarDown()) {
    const editor = g_appState.editor;
    if (
      event.target.closest(".connection") ||
      event.target.tagName === "path" ||
      event.target.tagName === "svg"
    ) {
      if (editor && editor.drawflow) {
        const nodes = editor.drawflow.drawflow[editor.module].data;
        Object.keys(nodes).forEach((nodeId) => {
          const el = document.getElementById(`node-${nodeId}`);
          if (el) unselectNodeElement(el);
        });
      }
      g_appState.selection.lastPositions = {};
      return;
    }

    if (
      event.target.closest(".input") ||
      event.target.closest(".output") ||
      event.target.closest(".connection") ||
      event.target.tagName === "INPUT" ||
      event.target.tagName === "TEXTAREA" ||
      event.target.tagName === "SELECT"
    ) {
      return;
    }

    const nodeElement = event.target.closest(".drawflow-node");
    if (!nodeElement) return;

    event.stopImmediatePropagation();
    event.preventDefault();

    const activeId = nodeElement.id.replace("node-", "");
    const nodes = editor.drawflow.drawflow[editor.module].data;

    if (event.shiftKey) {
      if (isNodeElementSelected(nodeElement)) {
        unselectNodeElement(nodeElement);
        g_appState.selection.isDraggingNodes = false;
        g_appState.selection.draggedNodeId = null;
      } else {
        selectNodeElement(nodeElement);
        g_appState.selection.isDraggingNodes = true;
        g_appState.selection.draggedNodeId = activeId;
      }
    } else {
      if (!isNodeElementSelected(nodeElement)) {
        Object.keys(nodes).forEach((nodeId) => {
          const el = document.getElementById(`node-${nodeId}`);
          if (el) unselectNodeElement(el);
        });
      }
      selectNodeElement(nodeElement);
      g_appState.selection.isDraggingNodes = true;
      g_appState.selection.draggedNodeId = activeId;
    }

    g_appState.selection.dragStartX = event.clientX;
    g_appState.selection.dragStartY = event.clientY;

    g_appState.selection.lastPositions = {};
    Object.keys(nodes).forEach((nodeId) => {
      const el = document.getElementById(`node-${nodeId}`);
      if (el && isNodeElementSelected(el)) {
        g_appState.selection.lastPositions[nodeId] = {
          x: nodes[nodeId].pos_x,
          y: nodes[nodeId].pos_y,
        };

        const currentNode = nodes[nodeId];

        if (currentNode.outputs) {
          Object.keys(currentNode.outputs).forEach((outputKey) => {
            currentNode.outputs[outputKey].connections.forEach((conn) => {
              const targetEl = document.getElementById(`node-${conn.node}`);
              if (targetEl && isNodeElementSelected(targetEl) && conn.points) {
                conn.points.forEach((p, idx) => {
                  const pointKey = `point-${nodeId}-${outputKey}-${idx}`;
                  g_appState.selection.lastPositions[pointKey] = {
                    x: Number(p.pos_x),
                    y: Number(p.pos_y),
                  };
                });
              }
            });
          });
        }
      }
    });
  }
}

export function onMouseMove(event) {
  const drawflowContainer = g_appState.editor.container;
  if (event.movementX === 0 && event.movementY === 0) {
    return;
  }
  if (g_appState.selection.isSelecting) {
    const rect = drawflowContainer.getBoundingClientRect();
    const currentX = event.clientX - rect.left;
    const currentY = event.clientY - rect.top;

    const boxX = Math.min(g_appState.selection.startX, currentX);
    const boxY = Math.min(g_appState.selection.startY, currentY);
    const boxWidth = Math.abs(g_appState.selection.startX - currentX);
    const boxHeight = Math.abs(g_appState.selection.startY - currentY);

    g_appState.selection.boxElement.style.left = `${boxX}px`;
    g_appState.selection.boxElement.style.top = `${boxY}px`;
    g_appState.selection.boxElement.style.width = `${boxWidth}px`;
    g_appState.selection.boxElement.style.height = `${boxHeight}px`;
    return;
  }

  if (
    g_appState.selection.isDraggingNodes &&
    g_appState.selection.draggedNodeId &&
    Object.keys(g_appState.selection.lastPositions).length > 0
  ) {
    event.stopImmediatePropagation();
    event.preventDefault();

    const editor = g_appState.editor;
    const zoom = editor.zoom;
    const nodes = editor.drawflow.drawflow[editor.module].data;

    const deltaX = (event.clientX - g_appState.selection.dragStartX) / zoom;
    const deltaY = (event.clientY - g_appState.selection.dragStartY) / zoom;

    const movingNodeIds = Object.keys(g_appState.selection.lastPositions);

    Object.keys(g_appState.selection.lastPositions).forEach((nodeId) => {
      if (nodeId.startsWith("point-")) return;
      const newX = g_appState.selection.lastPositions[nodeId].x + deltaX;
      const newY = g_appState.selection.lastPositions[nodeId].y + deltaY;
      // move nodes
      nodes[nodeId].pos_x = newX;
      nodes[nodeId].pos_y = newY;
      const nodeElement = document.getElementById(`node-${nodeId}`);
      if (nodeElement) {
        nodeElement.style.left = `${newX}px`;
        nodeElement.style.top = `${newY}px`;
      }
      // move connections' reroute points
      const currentNode = nodes[nodeId];
      if (currentNode.outputs) {
        Object.keys(currentNode.outputs).forEach((outputKey) => {
          currentNode.outputs[outputKey].connections.forEach((connection) => {
            if (movingNodeIds.includes(connection.node) && connection.points) {
              const connectionElement = editor.container.querySelector(
                `.connection.node_in_node-${connection.node}.node_out_node-${nodeId}.${outputKey}.${connection.output}`,
              );
              const pointCircles = connectionElement
                ? connectionElement.querySelectorAll(".point")
                : null;
              connection.points.forEach((point, index) => {
                const pointKey = `point-${nodeId}-${outputKey}-${index}`;
                const lastPosition =
                  g_appState.selection.lastPositions[pointKey];
                if (
                  lastPosition &&
                  pointCircles &&
                  pointCircles.length > index
                ) {
                  // move the svg circles so updateConnectionNodes updates
                  // the lines correctly as they are what drives the redraw
                  const finalX = lastPosition.x + deltaX;
                  const finalY = lastPosition.y + deltaY;
                  point.pos_x = finalX;
                  point.pos_y = finalY;
                  const pointCircle = pointCircles[index];
                  if (pointCircle) {
                    pointCircle.setAttribute("cx", finalX);
                    pointCircle.setAttribute("cy", finalY);
                  }
                }
              });
            }
          });
        });
      }
      ///
      editor.updateConnectionNodes(`node-${nodeId}`);
      g_appState.setDialogueState(DialogueState.UNSAVED);
    });
  }
  /////////////////////////////////////////////////////////////////
  if (g_appState.editor && g_appState.editor.editor_selected) {
    // prevent panning behaving weirdly after hitting UI elements not on the
    // node view area, like the sidebar
    const isOverCanvas =
      event.target.closest(".drawflow") ||
      event.target.closest(".parent-drawflow");

    if (!isOverCanvas) {
      const editor = g_appState.editor;

      editor.dragEnd(event);
      editor.editor_selected = false;

      editor.mouse_x = event.clientX;
      editor.mouse_y = event.clientY;
      editor.pos_x = event.clientX;
      editor.pos_y = event.clientY;
      editor.drag_x = editor.canvas_x;
      editor.drag_y = editor.canvas_y;
    }
  }
}

export function onMouseUp(event) {
  const editor = g_appState.editor;
  if (!editor || !editor.drawflow) return;

  const nodes = editor.drawflow.drawflow[editor.module].data;

  // selection
  if (g_appState.selection.isSelecting) {
    g_appState.selection.isSelecting = false;
    const sBoxRect = g_appState.selection.boxElement.getBoundingClientRect();
    g_appState.selection.boxElement.style.display = "none";

    const boxWidth = sBoxRect.right - sBoxRect.left;
    const boxHeight = sBoxRect.bottom - sBoxRect.top;
    const isJustAClick = boxWidth < 5 && boxHeight < 5;

    Object.keys(nodes).forEach((nodeId) => {
      const nodeElement = document.getElementById(`node-${nodeId}`);
      if (!nodeElement) return;

      if (isJustAClick) {
        unselectNodeElement(nodeElement);
      } else {
        const nodeRect = nodeElement.getBoundingClientRect();
        const isOverlapping =
          nodeRect.left < sBoxRect.right &&
          nodeRect.right > sBoxRect.left &&
          nodeRect.top < sBoxRect.bottom &&
          nodeRect.bottom > sBoxRect.top;

        if (isOverlapping) {
          selectNodeElement(nodeElement);
        } else {
          if (!event.shiftKey) unselectNodeElement(nodeElement);
        }
      }
    });
  }

  g_appState.selection.isDraggingNodes = false;
  g_appState.selection.draggedNodeId = null;
}

//////////////////////////////////////////////////////////////////////////////
// OBSERVERS /////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function initMutationObservers() {
  const container = document.querySelector(".drawflow");
  const checkConnectionSvg = (svg) => {
    if (!svg || svg.nodeName !== "svg" || !svg.classList.contains("connection"))
      return;
    const updatePortClass = (nodePrefix, portPrefix, portSelector) => {
      const nodeClass = [...svg.classList].find((className) =>
        className.startsWith(nodePrefix),
      );
      const portClass = [...svg.classList].find((className) =>
        className.startsWith(portPrefix),
      );
      if (!nodeClass || !portClass) return;
      const port = container.querySelector(
        `#${nodeClass.replace(nodePrefix, "")} ${portSelector}.${portClass}`,
      );
      if (port) {
        port.classList.toggle(
          "connected",
          Boolean(
            container.querySelector(`svg.connection.${nodeClass}.${portClass}`),
          ),
        );
      }
    };
    updatePortClass("node_out_", "output_", ".output");
    updatePortClass("node_in_", "input_", ".input");
  };

  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "attributes") {
        checkConnectionSvg(mutation.target);
      } else {
        mutation.addedNodes.forEach(checkConnectionSvg);
        mutation.removedNodes.forEach(checkConnectionSvg);
      }
    });
  }).observe(container, {
    // the node info is added to the class list of the connection svg when
    // the connection is set after drag, not on the svg creation, so I need to
    // also observe attribute changes of the class attribute
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}

//////////////////////////////////////////////////////////////////////////////
// LOAD / SAVE DATA //////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function loadDialogueTree(treeData, doErrorRecovery) {
  try {
    const prevTreeData =
      doErrorRecovery && g_appState.dialogue.id
        ? g_appState.editor.export()
        : undefined;
    clearView();
    g_appState.setDialogueState(DialogueState.IMPORTING);
    ////////////////
    const nodes = treeData.drawflow.Home.data;
    for (const nodeId in nodes) {
      const node = nodes[nodeId];
      const templateHtml = Nodes.getHtml(node.name, node);
      if (templateHtml) {
        node.html = templateHtml;
        // TODO: example migration step, if a new version introduces a new variable, I need to ensure
        // it has a safe default value, example idea:
        // if (
        //   node.name === "task_node" &&
        //   node.data.new_var === undefined
        // ) {
        //   node.data.new_var = false;
        // }
      } else {
        Log.warning(`Unknown node type found in file: ${node.name}`);
      }
    }
    ///////////////////
    try {
      g_appState.editor.import(treeData);
    } catch (error) {
      Log.error(`[NodeView] Failed to load dialogue tree: ` + error);
      clearView();
      if (prevTreeData) {
        Log.debug("Trying to recover and reload previous tree");
        g_appState.editor.import(prevTreeData);
      }
      return false;
    }
    Log.debug("[NodeView] Dialogue file loaded successfully.");
    return true;
  } catch (error) {
    Log.error(`[NodeView] Failed to load dialogue file: ` + error);
    return false;
  }
}

export function getDialogueTreeData() {
  const treeData = g_appState.editor.export();
  if (treeData && treeData.drawflow) {
    Object.values(treeData.drawflow).forEach((module) => {
      if (module.data) {
        Object.values(module.data).forEach((node) => {
          node.html = "";
        });
      }
    });
  }
  return treeData;
}

//////////////////////////////////////////////////////////////////////////////
// NODE HELPERS //////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function propagateIdChanges(changedIds) {
  const drawflowData = g_appState.editor.drawflow.drawflow;
  let totalPropagations = 0;

  Object.keys(drawflowData).forEach((moduleName) => {
    const nodes = drawflowData[moduleName].data;
    Object.keys(nodes).forEach((nodeId) => {
      const node = nodes[nodeId];
      if (!node.data) return;
      let nodeNeedsRefresh = false;
      Object.keys(node.data).forEach((dataKey) => {
        const currentValue = node.data[dataKey];
        const match = changedIds.find((pair) => pair.oldId === currentValue);
        if (match) {
          node.data[dataKey] = match.newId;
          nodeNeedsRefresh = true;
          totalPropagations++;
        }
      });
      if (nodeNeedsRefresh) {
        g_appState.editor.updateConnectionNodes(`node-${nodeId}`);
      }
    });
  });

  if (totalPropagations > 0) {
    Log.debug(
      `[NodeView] Successfully propagated ${totalPropagations} changed ids.`,
    );
  }
  return totalPropagations;
}

export function updateAllNodesHtml(doUnsaveCheck = true) {
  const data =
    g_appState.editor.drawflow.drawflow[g_appState.editor.module].data;
  Object.keys(data).forEach((nodeId) => {
    updateNodeHtml(nodeId, doUnsaveCheck, {
      variables: Blackboard.getCombinedVariablesMap(),
      actions: Blackboard.getCombinedActionsMap(),
      anchors: Blackboard.getCombinedAnchorsMap(),
      characters: Blackboard.getCombinedCharactersMap(),
    });
  });
}

export function updateNodeHtml(
  nodeId,
  doUnsaveCheck = true,
  bbMaps = undefined,
) {
  if (doUnsaveCheck) markAsUnsavedIfNotImporting();

  const editor = g_appState.editor;

  requestAnimationFrame(() => {
    const nodeInfo = editor.getNodeFromId(nodeId);
    const nodeElement = document.getElementById(`node-${nodeId}`);

    if (!nodeElement || !nodeInfo || !nodeInfo.data) return;

    Nodes.updateNodeHtmlInNodeView(nodeElement, nodeInfo, bbMaps);
    return;
  });
}

export function getNodesUsingId(variableId) {
  const drawflowData = g_appState.editor.drawflow.drawflow;
  let matches = [];
  Object.keys(drawflowData).forEach((moduleName) => {
    const nodes = drawflowData[moduleName].data;
    Object.keys(nodes).forEach((nodeId) => {
      const node = nodes[nodeId];
      if (!node.data) return;
      Object.keys(node.data).forEach((dataKey) => {
        if (node.data[dataKey] === variableId) {
          matches.push(node.data);
        }
      });
    });
  });
  return matches;
}

export function getTypeNodesUsingId(type, variableId) {
  const drawflowData = g_appState.editor.drawflow.drawflow;
  let matches = [];
  Object.keys(drawflowData).forEach((moduleName) => {
    const nodes = drawflowData[moduleName].data;
    Object.keys(nodes).forEach((nodeId) => {
      const node = nodes[nodeId];
      if (!node.data) return;
      Object.keys(node.data).forEach((dataKey) => {
        if (node.name === type && node.data[dataKey] === variableId) {
          matches.push(node.data);
        }
      });
    });
  });
  return matches;
}

function removeNode(nodeElement, nodeId) {
  Inspector.nodeElementRemoved(nodeElement, nodeId);
  g_appState.selection.selectedNodes.delete(nodeId);
  g_appState.editor.removeNodeId(`node-${nodeId}`);
  g_appState.setDialogueState(DialogueState.UNSAVED);
}

function canvasBackgroundClicked() {
  resetSelectionState();
  Inspector.canvasBackgroundClicked();
}

export function getStartNodeElement() {
  const data =
    g_appState.editor.drawflow.drawflow[g_appState.editor.module].data;
  const ids = Object.keys(data);
  for (let index = 0; index < ids.length; index++) {
    const nodeId = ids[index];
    if (data[nodeId].name === "start") {
      return document.getElementById(`node-${nodeId}`);
    }
  }
}

//////////////////////////////////////////////////////////////////////////////
// SELECTION /////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function isNodeElementSelected(nodeElement) {
  return nodeElement.classList.contains("selected");
}

export function selectNodeElement(
  nodeElement,
  updateMenu = true,
  deselectCurrent = false,
) {
  if (deselectCurrent) {
    canvasBackgroundClicked();
  }
  nodeElement.classList.add("selected");
  const id = nodeElement.id.replace("node-", "");
  const nodeInfo = g_appState.editor.getNodeFromId(id);
  g_appState.selection.selectedNodes.set(id, nodeElement);
  Inspector.nodeElementSelected(nodeElement, nodeInfo);
  if (updateMenu) Menu.updateMenu();
}

function unselectNodeElement(nodeElement) {
  try {
    const hasSelectedClass = nodeElement.classList.contains("selected");
    nodeElement.classList.remove("selected");
    const id = nodeElement.id.replace("node-", "");
    const wasInList = g_appState.selection.selectedNodes.has(id);
    if (g_appState.selection.selectedNodes.has(id)) {
      g_appState.selection.selectedNodes.delete(id);
    }
    // else if (hasSelectedClass) {
    //   Log.warning(
    //     `[NodeView] Unselected a node that wasn't in the selected list. ${id}`,
    //   );
    // }
    if (wasInList) Inspector.nodeElementUnselected(nodeElement);
  } catch (error) {
    Log.error(error);
  }
  Menu.updateMenu();
}

function resetSelectionState() {
  g_appState.selection.isSelecting = false;
  g_appState.selection.isDraggingNodes = false;
  g_appState.selection.draggedNodeId = null;
  g_appState.selection.dragStartX = 0;
  g_appState.selection.dragStartY = 0;
  g_appState.selection.startX = 0;
  g_appState.selection.startY = 0;
  g_appState.selection.lastPositions = {};
  g_appState.selection.selectedNodes = new Map();

  // hide the rectangle
  if (g_appState.selection.boxElement) {
    g_appState.selection.boxElement.style.display = "none";
    g_appState.selection.boxElement.style.width = "0px";
    g_appState.selection.boxElement.style.height = "0px";
  }

  // remove selected class from all
  const editor = g_appState.editor;
  if (editor && editor.drawflow) {
    const nodes = editor.drawflow.drawflow[editor.module]?.data || {};
    Object.keys(nodes).forEach((nodeId) => {
      const nodeElement = document.getElementById(`node-${nodeId}`);
      if (nodeElement) {
        unselectNodeElement(nodeElement);
      }
    });
  }
}

export function selectAllNodes() {
  const editor = g_appState.editor;
  if (!editor || !editor.drawflow) return;
  const nodes = editor.drawflow.drawflow[editor.module]?.data || {};
  const nodeIds = Object.keys(nodes);
  if (nodeIds.length === 0) return;
  nodeIds.forEach((nodeId) => {
    const nodeElement = document.getElementById(`node-${nodeId}`);
    if (nodeElement) {
      selectNodeElement(nodeElement);
    }
  });
  Menu.updateMenu();
}

//////////////////////////////////////////////////////////////////////////////
// CENTER VIEW ///////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function centerViewOnNodes(useClosestNode = true) {
  const editor = g_appState.editor;
  if (!editor || !editor.drawflow) return;

  const nodes = editor.drawflow.drawflow[editor.module].data;
  const nodeIds = Object.keys(nodes);
  if (nodeIds.length === 0) return;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  nodeIds.forEach((nodeId) => {
    const node = nodes[nodeId];
    const nodeElement = document.getElementById(`node-${nodeId}`);
    const width = nodeElement.offsetWidth || 0;
    const height = nodeElement.offsetHeight || 0;
    if (node.pos_x < minX) minX = node.pos_x;
    if (node.pos_y < minY) minY = node.pos_y;
    if (node.pos_x + width > maxX) maxX = node.pos_x + width;
    if (node.pos_y + height > maxY) maxY = node.pos_y + height;
  });
  const groupCenterX = (minX + maxX) / 2;
  const groupCenterY = (minY + maxY) / 2;

  let targetX = groupCenterX;
  let targetY = groupCenterY;
  if (useClosestNode) {
    let closestNodeId = null;
    let shortestDistance = Infinity;
    nodeIds.forEach((nodeId) => {
      const node = nodes[nodeId];
      const nodeElement = document.getElementById(`node-${nodeId}`);
      const nodeWidth = nodeElement ? nodeElement.offsetWidth : 0;
      const nodeHeight = nodeElement ? nodeElement.offsetHeight : 0;
      const nodeCenterX = node.pos_x + nodeWidth / 2;
      const nodeCenterY = node.pos_y + nodeHeight / 2;
      const dx = nodeCenterX - groupCenterX;
      const dy = nodeCenterY - groupCenterY;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < shortestDistance) {
        closestNodeId = nodeId;
        shortestDistance = distanceSquared;
        targetX = nodeCenterX;
        targetY = nodeCenterY;
      }
    });
    if (closestNodeId) {
      Log.debug(`[NodeView] Centering view on node with ID: ${closestNodeId}`);
    }
  } else {
    Log.debug(
      `[NodeView] Centering view on center: (${groupCenterX}, ${groupCenterY})`,
    );
  }

  const container = editor.container;
  const viewCenterX = container.clientWidth / 2;
  const viewCenterY = container.clientHeight / 2;
  const basePanX = viewCenterX - targetX;
  const basePanY = viewCenterY - targetY;
  const activeZoom = editor.zoom;

  editor.canvas_x = basePanX;
  editor.canvas_y = basePanY;
  editor.pos_x = basePanX;
  editor.pos_y = basePanY;
  editor.zoom = 1;

  editor.precanvas.style.transform = `translate(${basePanX}px, ${basePanY}px) scale(1)`;
  editor.zoom = activeZoom;
  editor.zoom_last_value = 1;
  editor.zoom_refresh();
}

export function centerViewOnSelectedNode() {
  if (g_appState.selection.selectedNodes.size > 0) {
    centerViewOnNode(g_appState.selection.selectedNodes.keys().next().value);
  }
}

function centerViewOnNode(nodeId) {
  const editor = g_appState.editor;
  const node = editor.getNodeFromId(nodeId);
  if (!node) {
    console.error(`Node with ID ${nodeId} not found.`);
    return;
  }
  const nodeElement = document.getElementById(`node-${nodeId}`);
  const nodeWidth = nodeElement ? nodeElement.offsetWidth : 0;
  const nodeHeight = nodeElement ? nodeElement.offsetHeight : 0;
  const targetX = node.pos_x + nodeWidth / 2;
  const targetY = node.pos_y + nodeHeight / 2;
  const container = editor.container;
  const viewCenterX = container.clientWidth / 2;
  const viewCenterY = container.clientHeight / 2;
  const basePanX = viewCenterX - targetX;
  const basePanY = viewCenterY - targetY;
  const activeZoom = editor.zoom;

  editor.canvas_x = basePanX;
  editor.canvas_y = basePanY;
  editor.pos_x = basePanX;
  editor.pos_y = basePanY;
  editor.zoom = 1;

  editor.precanvas.style.transform = `translate(${basePanX}px, ${basePanY}px) scale(1)`;
  editor.zoom = activeZoom;
  editor.zoom_last_value = 1;
  editor.zoom_refresh();
}

//////////////////////////////////////////////////////////////////////////////
// COPY / PASTE //////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function duplicateSelectedNodes(mouseCoords) {
  const editor = g_appState.editor;
  const selectedNodes = g_appState.selection.selectedNodes;
  if (selectedNodes.size === 0) return;
  const oldToNewIdsMap = new Map();
  const selectedIds = Array.from(selectedNodes.keys());
  const nodesList = [];
  const excludedNodeNames = ["start"];
  selectedIds.forEach((oldId) => {
    const originalNode = editor.getNodeFromId(oldId);
    if (!originalNode) return;
    if (excludedNodeNames.includes(originalNode.name)) return;
    const nodeElement = document.getElementById(`node-${oldId}`);
    const rect = nodeElement
      ? nodeElement.getBoundingClientRect()
      : { width: 0, height: 0 };
    nodesList.push({
      ...originalNode,
      visualWidth: rect.width / editor.zoom,
      visualHeight: rect.height / editor.zoom,
    });
  });
  const { posXOffset, posYOffset } = calculateCanvasOffsets(
    editor,
    nodesList,
    mouseCoords,
    true,
  );
  // duplicate the nodes
  nodesList.forEach((originalNode) => {
    const nodeData = JSON.parse(JSON.stringify(originalNode.data));
    // name, inputs, outputs, pos_x, pos_y, class, data, html, typenode
    const newId = editor.addNode(
      originalNode.name,
      originalNode.inputs ? Object.keys(originalNode.inputs).length : 0,
      originalNode.outputs ? Object.keys(originalNode.outputs).length : 0,
      originalNode.pos_x + posXOffset,
      originalNode.pos_y + posYOffset,
      originalNode.class,
      nodeData,
      originalNode.html,
      originalNode.typenode,
    );
    oldToNewIdsMap.set(originalNode.id, newId);
  });
  // recreate connections between them
  nodesList.forEach((originalNode) => {
    Object.keys(originalNode.outputs).forEach((outputKey) => {
      const connections = originalNode.outputs[outputKey].connections;
      connections.forEach((connection) => {
        const oldTargetId = connection.node;
        if (oldToNewIdsMap.has(oldTargetId)) {
          const newSourceId = oldToNewIdsMap.get(originalNode.id);
          const newTargetId = oldToNewIdsMap.get(oldTargetId);
          editor.addConnection(
            newSourceId,
            newTargetId,
            outputKey,
            connection.output,
          );
        }
      });
    });
  });
  // just in case, make sure there's no connection selected
  // not sure if needed
  if (editor.connection_selected) {
    editor.connection_selected.classList.remove("selected");
    editor.connection_selected = null;
  }
  // replace selected list with the new ones
  selectedNodes.forEach((element) => {
    if (element) element.classList.remove("selected");
  });
  selectedNodes.clear();
  oldToNewIdsMap.forEach((newId) => {
    const newElement = document.getElementById(`node-${newId}`);
    if (newElement) {
      newElement.classList.add("selected");
      selectedNodes.set(newId, newElement);
    }
  });
  Menu.updateMenu();
}

export async function copySelectedNodesToClipboard() {
  const editor = g_appState.editor;
  const selectedNodes = g_appState.selection.selectedNodes;
  if (!selectedNodes || selectedNodes.size === 0) return;
  const selectedIds = Array.from(selectedNodes.keys());
  const clipboardData = {
    nodes: [],
    connections: [],
  };
  const excludedNodeNames = ["start"];
  selectedIds.forEach((id) => {
    const node = editor.getNodeFromId(id);
    if (!node) return;
    if (excludedNodeNames.includes(node.name)) return;
    const nodeElement = document.getElementById(`node-${id}`);
    const rect = nodeElement
      ? nodeElement.getBoundingClientRect()
      : { width: 0, height: 0 };
    clipboardData.nodes.push({
      id: node.id,
      name: node.name,
      inputs: node.inputs ? Object.keys(node.inputs).length : 0,
      outputs: node.outputs ? Object.keys(node.outputs).length : 0,
      pos_x: node.pos_x,
      pos_y: node.pos_y,
      visualWidth: rect.width / editor.zoom,
      visualHeight: rect.height / editor.zoom,
      class: node.class,
      data: node.data,
      typenode: node.typenode,
    });
    if (!node.outputs) return;
    Object.keys(node.outputs).forEach((outputKey) => {
      const connections = node.outputs[outputKey].connections;
      connections.forEach((connection) => {
        const targetId = connection.node;
        const targetNode = editor.getNodeFromId(targetId);
        if (
          selectedNodes.has(targetId) &&
          targetNode &&
          !excludedNodeNames.includes(targetNode.name)
        ) {
          clipboardData.connections.push({
            outputNodeId: id,
            inputNodeId: targetId,
            outputKey: outputKey,
            inputKey: connection.output,
          });
        }
      });
    });
  });
  try {
    const jsonString = JSON.stringify(clipboardData);
    // await Neutralino.clipboard.writeText(jsonString);
    // js string to utf-8 byte array
    const utf8Bytes = new TextEncoder().encode(jsonString);
    // convert back to a string btoa can use (all chars are 8-bit)
    let byteString = "";
    utf8Bytes.forEach((byte) => {
      byteString += String.fromCharCode(byte);
    });
    // create base64 string
    const base64String = btoa(byteString);
    // TODO: when it's more widely supported:
    // const secureString = utf8Bytes.toBase64();
    const encodedData = {
      type: "ADTE_nodes",
      version: NL_APPVERSION,
      time: Date.now(),
      data: base64String,
    };
    await Neutralino.clipboard.writeText(JSON.stringify(encodedData));
  } catch (error) {
    Log.error(error);
  }
  Menu.updateMenu();
}

export async function pasteNodesFromClipboard(mouseCoords) {
  const editor = g_appState.editor;
  const selectedNodes = g_appState.selection.selectedNodes;
  try {
    const clipboardText = await Neutralino.clipboard.readText();
    if (!clipboardText) return;
    let clipboardData = null;
    try {
      // clipboardData = JSON.parse(clipboardText);
      // if (!clipboardData.nodes || !clipboardData.connections) return;
      let encodedData = JSON.parse(clipboardText);
      if (
        !encodedData ||
        encodedData.type !== "ADTE_nodes" ||
        !encodedData.data
      )
        return;
      const byteString = atob(encodedData.data);
      const utf8Bytes = new Uint8Array(byteString.length);
      for (let i = 0; i < byteString.length; i++) {
        utf8Bytes[i] = byteString.charCodeAt(i);
      }
      const decodedJson = new TextDecoder().decode(utf8Bytes);
      // TODO: when it's more widely supported:
      // const utf8Bytes = Uint8Array.fromBase64(encodedData.data);
      // const decodedJson = new TextDecoder().decode(utf8Bytes);
      clipboardData = JSON.parse(decodedJson);
      if (
        !clipboardData ||
        !Array.isArray(clipboardData.nodes) ||
        !Array.isArray(clipboardData.connections)
      ) {
        return;
      }
    } catch (error) {
      Log.error(error);
      return;
    }
    const { posXOffset, posYOffset } = calculateCanvasOffsets(
      editor,
      clipboardData.nodes,
      mouseCoords,
      true,
    );
    const oldToNewIdsMap = new Map();
    clipboardData.nodes.forEach((node) => {
      // NOTE: parse-stringify in this case serves as a security pass/sanitization,
      // not to make a copy like in the duplicate one. don't delete it!
      const nodeData = JSON.parse(JSON.stringify(node.data));
      //
      const templateHtml = Nodes.getHtml(node.name, node);
      const newId = editor.addNode(
        node.name,
        node.inputs,
        node.outputs,
        node.pos_x + posXOffset,
        node.pos_y + posYOffset,
        node.class,
        nodeData,
        templateHtml,
        node.typenode,
      );
      oldToNewIdsMap.set(node.id, newId);
    });
    //
    clipboardData.connections.forEach((connection) => {
      if (
        oldToNewIdsMap.has(connection.outputNodeId) &&
        oldToNewIdsMap.has(connection.inputNodeId)
      ) {
        const newSourceId = oldToNewIdsMap.get(connection.outputNodeId);
        const newTargetId = oldToNewIdsMap.get(connection.inputNodeId);
        editor.addConnection(
          newSourceId,
          newTargetId,
          connection.outputKey,
          connection.inputKey,
        );
      }
    });
    // just in case, make sure there's no connection selected
    // not sure if needed
    if (editor.connection_selected) {
      editor.connection_selected.classList.remove("selected");
      editor.connection_selected = null;
    }
    // replace selected list with the new ones
    selectedNodes.forEach((element) => {
      if (element) element.classList.remove("selected");
    });
    selectedNodes.clear();
    oldToNewIdsMap.forEach((newId) => {
      const newElement = document.getElementById(`node-${newId}`);
      if (newElement) {
        newElement.classList.add("selected");
        selectedNodes.set(newId, newElement);
      }
    });
    Menu.updateMenu();
  } catch (error) {
    Log.error(error);
  }
}

export async function hasValidClipboardNodes() {
  try {
    const clipboardText = await Neutralino.clipboard.readText();
    if (!clipboardText) return false;
    // const data = JSON.parse(clipboardText);
    // if (data && Array.isArray(data.nodes) && data.nodes.length > 0) {
    //   return true;
    // }
    const encodedData = JSON.parse(clipboardText);
    if (encodedData && encodedData.type === "ADTE_nodes" && encodedData.data) {
      return true;
    }
  } catch (error) {
    return false;
  }
  return false;
}

export function calculateCanvasOffsets(
  editor,
  nodesList,
  mouseCoords,
  centerOnNode = false,
) {
  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  if (
    mouseCoords &&
    typeof mouseCoords.x === "number" &&
    typeof mouseCoords.y === "number"
  ) {
    targetX = mouseCoords.x;
    targetY = mouseCoords.y;
  }
  // precanvas is the transformed canvas layer, its bounding box
  // has the panning and zoom already applied
  const precanvasRect = editor.precanvas.getBoundingClientRect();
  // get the position of the top-left most node
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  nodesList.forEach((node) => {
    const width = node.visualWidth || 0;
    const height = node.visualHeight || 0;
    if (node.pos_x < minX) minX = node.pos_x;
    if (node.pos_y < minY) minY = node.pos_y;
    if (node.pos_x + width > maxX) maxX = node.pos_x + width;
    if (node.pos_y + height > maxY) maxY = node.pos_y + height;
  });
  let anchorX = minX;
  let anchorY = minY;
  if (nodesList.length > 0) {
    const middleX = minX + (maxX - minX) / 2;
    const middleY = minY + (maxY - minY) / 2;
    if (centerOnNode) {
      // find the one closest to the center of the nodes group
      let closestNode = nodesList[0];
      let minDistanceSq = Infinity;
      nodesList.forEach((node) => {
        const width = node.visualWidth || 0;
        const height = node.visualHeight || 0;
        const nodeMiddleX = node.pos_x + width / 2;
        const nodeMiddleY = node.pos_y + height / 2;
        const deltaX = nodeMiddleX - middleX;
        const deltaY = nodeMiddleY - middleY;
        const distanceSq = deltaX * deltaX + deltaY * deltaY;
        if (distanceSq < minDistanceSq) {
          minDistanceSq = distanceSq;
          closestNode = node;
        }
      });
      const nodeWidth = closestNode.visualWidth || 0;
      const nodeHeight = closestNode.visualHeight || 0;
      anchorX = closestNode.pos_x + nodeWidth / 2;
      anchorY = closestNode.pos_y + nodeHeight / 2;
    } else {
      // use the mathematical center of the nodes group
      anchorX = middleX;
      anchorY = middleY;
    }
  }
  // getting the offset based on target screen coords
  const posXOffset = (targetX - precanvasRect.left) / editor.zoom - anchorX;
  const posYOffset = (targetY - precanvasRect.top) / editor.zoom - anchorY;
  return { posXOffset, posYOffset };
}

//////////////////////////////////////////////////////////////////////////////
// ORIENTATION ///////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

let g_currentOrientation = Orientation.HORIZONTAL;

export function getCurrentOrientation() {
  return g_currentOrientation;
}

export function setOrientation(orientation) {
  g_currentOrientation =
    orientation === Orientation.VERTICAL
      ? Orientation.VERTICAL
      : Orientation.HORIZONTAL;
  const container = document.getElementById("drawflow-container");
  container.classList.toggle(
    "vertical",
    g_currentOrientation === Orientation.VERTICAL,
  );
  const nodes =
    g_appState.editor.drawflow.drawflow[g_appState.editor.module].data;
  Object.keys(nodes).forEach((id) => {
    g_appState.editor.updateConnectionNodes(`node-${id}`);
  });
  document.querySelector("#sidebar-orientation-select").value =
    g_currentOrientation;
  ////
  if (g_appState.dialogue.data) {
    if (g_appState.dialogue.data.orientation !== g_currentOrientation) {
      g_appState.setDialogueState(DialogueState.UNSAVED, false);
    }
    g_appState.dialogue.data.orientation = g_currentOrientation;
  }
}

export function toggleOrientation() {
  if (g_currentOrientation === Orientation.VERTICAL)
    setOrientation(Orientation.HORIZONTAL);
  else setOrientation(Orientation.VERTICAL);
}

// function createCurvature(
//   startPosX,
//   startPosY,
//   endPosX,
//   endPosY,
//   curvatureValue,
//   type,
// ) {
//   /*
//     - ref: https://github.com
//     - ref: https://github.com
//     - M x y: moves to x, y without drawing.
//     - C cx1 cy1, cx2 cy2, endX endY: draws a cubic bezier curve from the current point.
//       to endX, endY using the handles cx1, cy1 and cx2, cy2.
//     - L x y: draws a line from the current position to x, y.
//     - Z: closes the path, drawing a straight line back to the last M point.
//     */
//   let orientation = g_currentOrientation || Orientation.HORIZONTAL;
//   let addArrows = g_appState.globalConfig.addConnectionArrows || false;
//   //
//   const lineX = startPosX;
//   const lineY = startPosY;
//   const x = endPosX;
//   const y = endPosY;
//   const curvature = curvatureValue;
//   const isFinalSegment = type !== "open" && type !== "other";
//   const shouldDrawArrow = addArrows && isFinalSegment;
//   //
//   const { arrow: arrowPath, lineOffset } = shouldDrawArrow
//     ? createArrow({ x, y, orientation })
//     : { arrow: "", lineOffset: 0 };
//   //
//   if (orientation === Orientation.VERTICAL) {
//     const targetY = y - lineOffset;
//     const arrow = arrowPath;
//     let startHandleY, endHandleY;
//     const isReversed = startPosY >= endPosY;
//     // type:
//     // openclose = port to port
//     // open = port to reroute
//     // close = reroute to port
//     // other = reroute to reroute
//     switch (type) {
//       case "open":
//         startHandleY = lineY + Math.abs(targetY - lineY) * curvature;
//         endHandleY =
//           targetY -
//           Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
//         break;
//       case "close":
//         startHandleY =
//           lineY +
//           Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
//         endHandleY = targetY - Math.abs(targetY - lineY) * curvature;
//         break;
//       case "other":
//         startHandleY =
//           lineY +
//           Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
//         endHandleY =
//           targetY -
//           Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
//         break;
//       default:
//         // startHandleY = lineY + Math.abs(targetY - lineY) * curvature;
//         // endHandleY = targetY - Math.abs(targetY - lineY) * curvature;
//         const crossOffset = Math.abs(x - lineX);
//         const maxPull = shouldDrawArrow ? 80 : 60;
//         const minPull = Math.min(crossOffset * 0.5, maxPull);
//         const deltaY = Math.max(Math.abs(targetY - lineY) * curvature, minPull);
//         startHandleY = lineY + deltaY;
//         endHandleY = targetY - deltaY;
//         break;
//     }
//     return (
//       " M " +
//       lineX +
//       " " +
//       lineY +
//       " C " +
//       lineX +
//       " " +
//       startHandleY +
//       " " +
//       x +
//       " " +
//       endHandleY +
//       " " +
//       x +
//       " " +
//       targetY +
//       arrow
//     );
//   } else {
//     const targetX = x - lineOffset;
//     const arrow = arrowPath;
//     let startHandleX, endHandleX;
//     const isReversed = startPosX >= endPosX;
//     switch (type) {
//       case "open":
//         startHandleX = lineX + Math.abs(targetX - lineX) * curvature;
//         endHandleX =
//           targetX -
//           Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
//         break;
//       case "close":
//         startHandleX =
//           lineX +
//           Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
//         endHandleX = targetX - Math.abs(targetX - lineX) * curvature;
//         break;
//       case "other":
//         startHandleX =
//           lineX +
//           Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
//         endHandleX =
//           targetX -
//           Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
//         break;
//       default:
//         // startHandleX = lineX + Math.abs(targetX - lineX) * curvature;
//         // endHandleX = targetX - Math.abs(targetX - lineX) * curvature;
//         const crossOffset = Math.abs(y - lineY);
//         const maxPull = shouldDrawArrow ? 80 : 60;
//         const minPull = Math.min(crossOffset * 0.5, maxPull);
//         const deltaX = Math.max(Math.abs(targetX - lineX) * curvature, minPull);
//         startHandleX = lineX + deltaX;
//         endHandleX = targetX - deltaX;
//         break;
//     }
//     return (
//       " M " +
//       lineX +
//       " " +
//       lineY +
//       " C " +
//       startHandleX +
//       " " +
//       lineY +
//       " " +
//       endHandleX +
//       " " +
//       y +
//       " " +
//       targetX +
//       " " +
//       y +
//       arrow
//     );
//   }
// }

function createArrow({
  x,
  y,
  orientation = Orientation.HORIZONTAL,
  portOffset = 13,
  length = 9,
  width = 10,
  notchDepth = 0,
}) {
  const halfWidth = width / 2;
  const baseOffset = portOffset + length;
  const lineOffset = baseOffset - notchDepth;
  if (orientation === Orientation.VERTICAL) {
    const tipY = y - portOffset;
    const baseY = y - baseOffset;
    const notchPoint = notchDepth > 0 ? ` L ${x} ${y - lineOffset}` : "";
    return {
      arrow: ` M ${x} ${tipY} L ${x - halfWidth} ${baseY}${notchPoint} L ${x + halfWidth} ${baseY} Z`,
      lineOffset,
    };
  } else {
    const tipX = x - portOffset;
    const baseX = x - baseOffset;
    const notchPoint = notchDepth > 0 ? ` L ${x - lineOffset} ${y}` : "";
    return {
      arrow: ` M ${tipX} ${y} L ${baseX} ${y - halfWidth}${notchPoint} L ${baseX} ${y + halfWidth} Z`,
      lineOffset,
    };
  }
}

function createCurvature(
  startPosX,
  startPosY,
  endPosX,
  endPosY,
  curvatureValue,
  type,
) {
  /*
    - ref: https://github.com
    - ref: https://github.com
    - M x y: moves to x, y without drawing.
    - C cx1 cy1, cx2 cy2, endX endY: draws a cubic bezier curve from the current point.
      to endX, endY using the handles cx1, cy1 and cx2, cy2.
    - L x y: draws a line from the current position to x, y.
    - Z: closes the path, drawing a straight line back to the last M point.
    */
  let orientation = g_currentOrientation || Orientation.HORIZONTAL;
  let addArrows = g_appState.globalConfig.addConnectionArrows || false;
  let lineType = g_appState.globalConfig.connectionLineType || LineType.HYBRID;
  // port-aligned segment before the arrow for straight lines with arrows
  const segmentLengthBeforeArrow = 10;
  // min forward distance between ports to switch to a wraparound
  const wrapAroundThreshold = 20;
  // min straight distance out of a port in a wraparound
  const wrapAroundMinLength = 20;
  // to make bezier curves look better
  const maxPullWithArrow = 80;
  const maxPullWithoutArrow = 60;
  // for bezier curves
  const crossPullFactor = 0.5;
  //
  const lineX = startPosX;
  const lineY = startPosY;
  const x = endPosX;
  const y = endPosY;
  const curvature = curvatureValue;
  const isFinalSegment = type !== "open" && type !== "other";
  const shouldDrawArrow = addArrows && isFinalSegment;
  //
  const { arrow: arrowPath, lineOffset } = shouldDrawArrow
    ? createArrow({ x, y, orientation })
    : { arrow: "", lineOffset: 0 };
  //
  if (orientation === Orientation.VERTICAL) {
    const targetY = y - lineOffset;
    const arrow = arrowPath;
    const straightPath =
      shouldDrawArrow && targetY >= lineY + segmentLengthBeforeArrow
        ? ` M ${lineX} ${lineY} L ${x} ${targetY - segmentLengthBeforeArrow} L ${x} ${targetY}${arrow}`
        : ` M ${lineX} ${lineY} L ${x} ${targetY}${arrow}`;
    //
    if (lineType === LineType.STRAIGHT) {
      return straightPath;
    }
    if (lineType === LineType.STEPPED || lineType === LineType.HYBRID) {
      if (targetY >= lineY + wrapAroundThreshold) {
        if (lineType === LineType.HYBRID) {
          return straightPath;
        }
        const centerY = (targetY - lineY) / 2 + lineY;
        return ` M ${lineX} ${lineY} L ${lineX} ${centerY} L ${x} ${centerY} L ${x} ${targetY}${arrow}`;
      } else {
        const outY = lineY + wrapAroundMinLength;
        const inY = targetY - wrapAroundMinLength;
        const centerX = (x - lineX) / 2 + lineX;
        return ` M ${lineX} ${lineY} L ${lineX} ${outY} L ${centerX} ${outY} L ${centerX} ${inY} L ${x} ${inY} L ${x} ${targetY}${arrow}`;
      }
    }
    //
    let startHandleY, endHandleY;
    const isReversed = startPosY >= endPosY;
    // type:
    // openclose = port to port
    // open = port to reroute
    // close = reroute to port
    // other = reroute to reroute
    switch (type) {
      case "open":
        startHandleY = lineY + Math.abs(targetY - lineY) * curvature;
        endHandleY =
          targetY -
          Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
        break;
      case "close":
        startHandleY =
          lineY +
          Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
        endHandleY = targetY - Math.abs(targetY - lineY) * curvature;
        break;
      case "other":
        startHandleY =
          lineY +
          Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
        endHandleY =
          targetY -
          Math.abs(targetY - lineY) * (isReversed ? -curvature : curvature);
        break;
      default:
        // startHandleY = lineY + Math.abs(targetY - lineY) * curvature;
        // endHandleY = targetY - Math.abs(targetY - lineY) * curvature;
        const crossOffset = Math.abs(x - lineX);
        const maxPull = shouldDrawArrow
          ? maxPullWithArrow
          : maxPullWithoutArrow;
        const minPull = Math.min(crossOffset * crossPullFactor, maxPull);
        const deltaY = Math.max(Math.abs(targetY - lineY) * curvature, minPull);
        startHandleY = lineY + deltaY;
        endHandleY = targetY - deltaY;
        break;
    }
    return (
      " M " +
      lineX +
      " " +
      lineY +
      " C " +
      lineX +
      " " +
      startHandleY +
      " " +
      x +
      " " +
      endHandleY +
      " " +
      x +
      " " +
      targetY +
      arrow
    );
  } else {
    const targetX = x - lineOffset;
    const arrow = arrowPath;
    const straightPath =
      shouldDrawArrow && targetX >= lineX + segmentLengthBeforeArrow
        ? ` M ${lineX} ${lineY} L ${targetX - segmentLengthBeforeArrow} ${y} L ${targetX} ${y}${arrow}`
        : ` M ${lineX} ${lineY} L ${targetX} ${y}${arrow}`;
    //
    if (lineType === LineType.STRAIGHT) {
      return straightPath;
    }
    if (lineType === LineType.STEPPED || lineType === LineType.HYBRID) {
      if (targetX >= lineX + wrapAroundThreshold) {
        if (lineType === LineType.HYBRID) {
          return straightPath;
        }
        const centerX = (targetX - lineX) / 2 + lineX;
        return ` M ${lineX} ${lineY} L ${centerX} ${lineY} L ${centerX} ${y} L ${targetX} ${y}${arrow}`;
      } else {
        const outX = lineX + wrapAroundMinLength;
        const inX = targetX - wrapAroundMinLength;
        const centerY = (y - lineY) / 2 + lineY;
        return ` M ${lineX} ${lineY} L ${outX} ${lineY} L ${outX} ${centerY} L ${inX} ${centerY} L ${inX} ${y} L ${targetX} ${y}${arrow}`;
      }
    }
    //
    let startHandleX, endHandleX;
    const isReversed = startPosX >= endPosX;
    switch (type) {
      case "open":
        startHandleX = lineX + Math.abs(targetX - lineX) * curvature;
        endHandleX =
          targetX -
          Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
        break;
      case "close":
        startHandleX =
          lineX +
          Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
        endHandleX = targetX - Math.abs(targetX - lineX) * curvature;
        break;
      case "other":
        startHandleX =
          lineX +
          Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
        endHandleX =
          targetX -
          Math.abs(targetX - lineX) * (isReversed ? -curvature : curvature);
        break;
      default:
        // startHandleX = lineX + Math.abs(targetX - lineX) * curvature;
        // endHandleX = targetX - Math.abs(targetX - lineX) * curvature;
        const crossOffset = Math.abs(y - lineY);
        const maxPull = shouldDrawArrow
          ? maxPullWithArrow
          : maxPullWithoutArrow;
        const minPull = Math.min(crossOffset * crossPullFactor, maxPull);
        const deltaX = Math.max(Math.abs(targetX - lineX) * curvature, minPull);
        startHandleX = lineX + deltaX;
        endHandleX = targetX - deltaX;
        break;
    }
    return (
      " M " +
      lineX +
      " " +
      lineY +
      " C " +
      startHandleX +
      " " +
      lineY +
      " " +
      endHandleX +
      " " +
      y +
      " " +
      targetX +
      " " +
      y +
      arrow
    );
  }
}

//////////////////////////////////////////////////////////////////////////////
// SAVE TO IMAGE /////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export async function saveDialogueAsImage() {
  const container = document.querySelector(".drawflow");
  const originalPathStyles = [];
  const originalSvgStyles = [];

  ////////////////////////

  // save original zoom and panning
  const originalTransform = container.style.transform;
  container.style.transform = "translate(0px, 0px) scale(1)";

  // get the bounds of the tree
  const nodes = container.querySelectorAll(".drawflow-node");
  if (nodes.length === 0) {
    // TODO: info modal for no nodes?
    // there should always be at least a start node
    return;
  }

  let minX = Infinity,
    minY = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity;
  nodes.forEach((node) => {
    const x = parseFloat(node.style.left);
    const y = parseFloat(node.style.top);
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + node.offsetWidth > maxX) maxX = x + node.offsetWidth;
    if (y + node.offsetHeight > maxY) maxY = y + node.offsetHeight;
  });

  const padding = 50;
  const totalWidth = Math.ceil(maxX - minX + padding * 2);
  const totalHeight = Math.ceil(maxY - minY + padding * 2);

  ////////////////////////

  try {
    // ask the user for the file path
    const savePath = await Neutralino.os.showSaveDialog(
      "Save Dialogue Tree to Image",
      {
        defaultPath: `${g_appState.project?.data?.activeDialogueId ?? "dialogue"}.png`,
        filters: [{ name: "PNG Image", extensions: ["png"] }],
      },
    );
    if (!savePath) return;

    // tweak the connections' svg so html-to-image knows how to render them
    // drawflow gives the svg containing the connections no dimensions but
    // the library needs them
    const connectionsSvg = container.querySelector("svg.connection");
    if (connectionsSvg) {
      originalSvgStyles.push({
        element: connectionsSvg,
        width: connectionsSvg.getAttribute("width"),
        height: connectionsSvg.getAttribute("height"),
        cssWidth: connectionsSvg.style.width,
        cssHeight: connectionsSvg.style.height,
      });
      // span the full tree arena
      connectionsSvg.setAttribute("width", totalWidth);
      connectionsSvg.setAttribute("height", totalHeight);
      connectionsSvg.style.width = `${totalWidth}px`;
      connectionsSvg.style.height = `${totalHeight}px`;
    }

    // remove black fills on the paths to avoid weird results I had
    const paths = container.querySelectorAll("path");
    paths.forEach((path) => {
      const computed = window.getComputedStyle(path);
      originalPathStyles.push({
        element: path,
        fillAttr: path.getAttribute("fill"),
        fillStyle: path.style.fill,
        strokeAttr: path.getAttribute("stroke"),
        strokeWidth: path.getAttribute("stroke-width"),
      });
      // hardcode style as it doesn't render connections correctly if not
      path.setAttribute("fill", "none");
      path.style.fill = "none";
      path.setAttribute("stroke", computed.stroke || "#bbb");
      path.setAttribute("stroke-width", computed.strokeWidth || "5");
    });

    // // generate the image
    // const dataUrl = await htmlToImage.toPng(container, {
    //   width: totalWidth,
    //   height: totalHeight,
    //   style: {
    //     transform: `translate(${-minX + padding}px, ${-minY + padding}px) scale(1)`,
    //     width: `${totalWidth}px`,
    //     height: `${totalHeight}px`,
    //   },
    // });
    // const base64Data = dataUrl.replace(/^data:image\/png;base64,/, "");
    // const binaryString = atob(base64Data);
    // const bytes = new Uint8Array(binaryString.length);
    // for (let i = 0; i < binaryString.length; i++) {
    //   bytes[i] = binaryString.charCodeAt(i);
    // }
    // await Neutralino.filesystem.writeBinaryFile(savePath, bytes);

    // generate the image
    const blob = await htmlToImage.toBlob(container, {
      width: totalWidth,
      height: totalHeight,
      // type: "image/png",
      style: {
        transform: `translate(${-minX + padding}px, ${-minY + padding}px) scale(1)`,
        width: `${totalWidth}px`,
        height: `${totalHeight}px`,
      },
    });
    const arrayBuffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    await Neutralino.filesystem.writeBinaryFile(savePath, bytes);
    Toasts.show("Dialogue tree saved to image file.", 3000, () => {
      Neutralino.os.open(savePath);
    });
    Log.debug("Dialogue tree saved to image file.");
  } catch (error) {
    Toasts.show("Couldn't save the image, an error occurred.", 3000);
    Log.error(error);
  } finally {
    // revert all back to the original state
    originalPathStyles.forEach((item) => {
      if (item.fillAttr !== null)
        item.element.setAttribute("fill", item.fillAttr);
      else item.element.removeAttribute("fill");

      if (item.strokeAttr !== null)
        item.element.setAttribute("stroke", item.strokeAttr);
      else item.element.removeAttribute("stroke");

      if (item.strokeWidth !== null)
        item.element.setAttribute("stroke-width", item.strokeWidth);
      else item.element.removeAttribute("stroke-width");

      item.element.style.fill = item.fillStyle;
    });

    originalSvgStyles.forEach((item) => {
      if (item.width !== null) item.element.setAttribute("width", item.width);
      else item.element.removeAttribute("width");

      if (item.height !== null)
        item.element.setAttribute("height", item.height);
      else item.element.removeAttribute("height");

      item.element.style.width = item.cssWidth;
      item.element.style.height = item.cssHeight;
    });

    container.style.transform = originalTransform;
  }
}

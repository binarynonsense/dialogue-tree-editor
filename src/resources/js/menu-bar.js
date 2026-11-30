/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

import * as Log from "./logger.js";

let g_bar = null;
let g_topMenus = null;
let g_titleSpan = null;
let g_maximizeButtonIcon = null;

let g_currentMenu = [];
let g_openTopIndex = -1;
let g_options = {
  container: null,
  onClick: null,
  titleBar: false,
  showTitle: false,
  title: "",
};

let g_initialized = false;

// just in case
let g_defaultBarHeight =
  parseInt(
    getComputedStyle(document.documentElement).getPropertyValue("--mb-height"),
  ) || 30;

//////////////////////////////////////////////////////////////////////////////
// SETUP /////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

export function init(options = {}) {
  g_options = { ...g_options, ...options };

  if (g_bar) {
    g_bar.remove();
  }

  g_bar = document.createElement("div");
  g_bar.id = "menu-bar";
  g_bar.className = "mb-bar";

  g_topMenus = document.createElement("div");
  g_topMenus.className = "mb-topmenu-items";
  g_bar.appendChild(g_topMenus);

  const target = g_options.container || document.body;
  if (g_options.container) {
    target.appendChild(g_bar);
  } else {
    target.prepend(g_bar);
  }

  setTitleBarMode(g_options.titleBar);

  if (!g_initialized) {
    window.addEventListener("blur", closeAllMenus);
    window.addEventListener("resize", () => {
      closeAllMenus();
      updateMaximizeIcon();
    });
    g_initialized = true;
  }

  if (g_currentMenu.length > 0) {
    buildTopMenus();
  }
}

export async function setTitleBarMode(enabled) {
  g_options.titleBar = enabled;
  if (!g_bar) return;

  buildRightSection();

  if (g_options.titleBar) {
    try {
      await Neutralino.window.setBorderless(true);
      // NOTE: nudgeWindowSize is needed to avoid ending up with some white blocks
      // at the right and bottom when changing borderless state
      await tweakWindowSize();
      await Neutralino.window.setDraggableRegion("mb-drag-region");
      await updateMaximizeIcon();
    } catch (error) {}
  } else {
    try {
      await Neutralino.window.unsetDraggableRegion("mb-drag-region");
    } catch (error) {}
    try {
      await Neutralino.window.setBorderless(false);
      await tweakWindowSize();
    } catch (error) {}
  }
}

export function setShowTitle(enabled) {
  g_options.showTitle = enabled;
  if (!g_bar) return;
  buildRightSection();
}

export function setMainMenu(menu) {
  g_currentMenu = sanitizeMenu(menu);
  if (!g_bar) return;
  buildTopMenus();
}

export function setTitle(title) {
  g_options.title = title;
  if (g_titleSpan) {
    g_titleSpan.textContent = title;
  }
}

export function closeAllMenus() {
  g_openTopIndex = -1;
  if (!g_topMenus) return;
  g_topMenus.querySelectorAll(".mb-topmenu-item").forEach((menu) => {
    menu.classList.remove("mb-active");
    // ":scope >": target only the direct child dropdown
    const dropdown = menu.querySelector(":scope > .mb-submenu");
    if (dropdown) dropdown.remove();
  });
}

export function closeIfActive(event) {
  if (g_openTopIndex !== -1 && g_bar && !g_bar.contains(event.target)) {
    closeAllMenus();
    return true;
  }
  return false;
}

//////////////////////////////////////////////////////////////////////////////
// TITLE BAR /////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

function buildRightSection() {
  const currentSection = g_bar.querySelector(".mb-titlebar-right");
  if (currentSection) {
    currentSection.remove();
    g_titleSpan = null;
    g_maximizeButtonIcon = null;
  }
  const showTitle = g_options.titleBar || g_options.showTitle;
  const showButtons = g_options.titleBar;
  if (!showTitle && !showButtons) return;

  const section = document.createElement("div");
  section.className = "mb-titlebar-right";

  const dragRegion = document.createElement("div");
  dragRegion.id = "mb-drag-region";
  dragRegion.className = showButtons
    ? "mb-drag-region mb-draggable"
    : "mb-drag-region";

  g_titleSpan = document.createElement("span");
  g_titleSpan.className = "mb-title-text";
  g_titleSpan.textContent = g_options.title || document.title || "";
  dragRegion.appendChild(g_titleSpan);

  section.appendChild(dragRegion);

  if (showButtons) {
    dragRegion.addEventListener("dblclick", toggleMaximize);

    const buttons = document.createElement("div");
    buttons.className = "mb-action-buttons";
    const minimizeButton = buildActionButton(
      "Minimize",
      "fa-solid fa-window-minimize",
      () => {
        Neutralino.window.minimize();
      },
    );
    const maximizeButton = buildActionButton(
      "Maximize",
      "fa-regular fa-square",
      toggleMaximize,
    );
    g_maximizeButtonIcon = maximizeButton.querySelector("i");
    const closeButton = buildActionButton(
      "Close",
      "fa-solid fa-xmark",
      () => {
        closeAllMenus();
        if (typeof g_options.onClick === "function") {
          g_options.onClick("quitApp");
        } else {
          // just in case, shouldn't reach this
          Neutralino.app.exit();
        }
      },
      "mb-win-close",
    );

    buttons.append(minimizeButton, maximizeButton, closeButton);
    section.appendChild(buttons);
  }

  g_bar.appendChild(section);
}

function buildActionButton(title, iconClass, onClick, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `mb-action-button ${extraClass}`.trim();
  button.title = title;
  const icon = document.createElement("i");
  icon.className = iconClass;
  button.appendChild(icon);
  button.addEventListener("pointerdown", (e) => e.stopPropagation());
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return button;
}

async function toggleMaximize() {
  try {
    const isMaximized = await Neutralino.window.isMaximized();
    if (isMaximized) {
      await Neutralino.window.unmaximize();
    } else {
      await Neutralino.window.maximize();
    }
    await updateMaximizeIcon();
  } catch (error) {}
}

async function updateMaximizeIcon() {
  if (!g_maximizeButtonIcon) return;
  try {
    const isMaximized = await Neutralino.window.isMaximized();
    g_maximizeButtonIcon.className = isMaximized
      ? "fa-regular fa-window-restore"
      : "fa-regular fa-square";
  } catch (error) {}
}

//////////////////////////////////////////////////////////////////////////////
// HELPERS ///////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////

async function tweakWindowSize() {
  const isMaximized = await Neutralino.window.isMaximized();
  if (isMaximized) return;

  const size = await Neutralino.window.getSize();
  if (size) {
    await Neutralino.window.setSize({
      width: size.width,
      height: size.height + 1,
    });
    await Neutralino.window.setSize({
      width: size.width,
      height: size.height,
    });
  }
}

export function sanitizeMenu(items) {
  return items.map((item) => {
    if (item.type === "separator") {
      return { type: "separator" };
    }

    return {
      ...item,
      type: item.type || (item.submenu ? "submenu" : "normal"),
      label: item.label ?? "",
      accelerator: item.accelerator ?? "",
      enabled: item.enabled !== undefined ? item.enabled : true,
      checked: Boolean(item.checked),
      submenu: item.submenu ? sanitizeMenu(item.submenu) : undefined,
    };
  });
}

function isRtl() {
  if (!g_bar) return document.documentElement.dir === "rtl";
  return getComputedStyle(g_bar).direction === "rtl";
}

function buildTopMenus() {
  const previouslyOpen = g_openTopIndex;
  g_topMenus.innerHTML = "";

  g_currentMenu.forEach((item, index) => {
    if (item.type === "separator" || item.visible === false) return;

    const itemDiv = document.createElement("div");
    itemDiv.className = "mb-topmenu-item";
    if (item.id) itemDiv.id = item.id;
    itemDiv.textContent = item.label;
    itemDiv.dataset.index = index;

    if (!item.enabled) {
      itemDiv.classList.add("mb-disabled");
    } else {
      itemDiv.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (g_openTopIndex === index) {
          closeAllMenus();
        } else {
          openTopMenu(index);
        }
      });
      itemDiv.addEventListener("pointerenter", () => {
        if (g_openTopIndex !== -1 && g_openTopIndex !== index) {
          openTopMenu(index);
        }
      });
    }

    g_topMenus.appendChild(itemDiv);
  });

  // restore previously open top menu if I rebuilt the menu while it was open
  if (previouslyOpen >= 0 && previouslyOpen < g_currentMenu.length) {
    const item = g_currentMenu[previouslyOpen];
    if (item && item.enabled && item.submenu?.length) {
      openTopMenu(previouslyOpen);
    } else {
      g_openTopIndex = -1;
    }
  }
}

function openTopMenu(index) {
  closeAllMenus();
  const topMenu = g_currentMenu[index];
  if (!topMenu || !topMenu.enabled) return;

  // const itemElements = g_topMenus.querySelectorAll(":scope > .mb-topmenu-item");
  // const itemElement = itemElements[index];
  // in case there are some items with visible = false:
  const itemElement = g_topMenus.querySelector(
    `:scope > .mb-topmenu-item[data-index="${index}"]`,
  );

  if (!itemElement) return;

  g_openTopIndex = index;
  itemElement.classList.add("mb-active");

  if (!topMenu.submenu || topMenu.submenu.length === 0) return;

  const dropdown = buildDropdownSubmenu(topMenu.submenu, false);
  itemElement.appendChild(dropdown);

  const rect = dropdown.getBoundingClientRect();
  const parentRect = itemElement.getBoundingClientRect();
  const rtl = isRtl();
  const margin = 4;

  if (!rtl && rect.right > window.innerWidth - margin) {
    dropdown.style.left = "auto";
    dropdown.style.right = "0";
    const flippedRect = dropdown.getBoundingClientRect();
    if (flippedRect.left < margin) {
      dropdown.style.right = "auto";
      dropdown.style.left = `${margin - parentRect.left}px`;
    }
  } else if (rtl && rect.left < margin) {
    dropdown.style.right = "auto";
    dropdown.style.left = "0";
    const flippedRect = dropdown.getBoundingClientRect();
    if (flippedRect.right > window.innerWidth - margin) {
      dropdown.style.left = "auto";
      dropdown.style.right = `${parentRect.right - (window.innerWidth - margin)}px`;
    }
  }

  const minTop = (g_bar ? g_bar.offsetHeight : g_defaultBarHeight) + margin;
  const maxHeight = Math.max(80, window.innerHeight - minTop - margin);
  dropdown.style.maxHeight = `${maxHeight}px`;
  if (dropdown.scrollHeight > maxHeight) {
    dropdown.style.overflowY = "auto";
  }
}

function buildDropdownSubmenu(items, isNested) {
  const submenuDiv = document.createElement("div");
  submenuDiv.className = isNested
    ? "mb-submenu mb-nested-submenu"
    : "mb-submenu";
  submenuDiv.addEventListener("pointerdown", (e) => e.stopPropagation());

  let closeTimer = null;
  let activeItem = null;

  function hideActiveSubmenu() {
    if (!activeItem) return;
    activeItem.classList.remove("mb-nested-submenu-open");
    const sub = activeItem.querySelector(":scope > .mb-nested-submenu");
    if (sub) sub.style.display = "none";
    activeItem = null;
  }

  const hasLeftColumn = items.some(
    (i) => i.visible !== false && (i.type === "checkbox" || i.type === "radio"),
  );

  items.forEach((item, index) => {
    if (item.visible === false) return;

    if (item.type === "separator") {
      const hr = document.createElement("hr");
      hr.className = "mb-separator";
      submenuDiv.appendChild(hr);
      return;
    }

    const itemDiv = document.createElement("div");
    itemDiv.className = "mb-item";
    if (item.id) itemDiv.id = item.id;

    const itemContentDiv = document.createElement("div");
    itemContentDiv.className = "mb-item-main";

    if (hasLeftColumn) {
      const leftSpan = document.createElement("span");
      leftSpan.className = "mb-item-check";

      if (item.type === "checkbox" && item.checked) {
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-check";
        leftSpan.appendChild(icon);
      } else if (item.type === "radio") {
        const icon = document.createElement("i");
        icon.className = item.checked
          ? "fa-solid fa-circle-dot"
          : "fa-regular fa-circle";
        leftSpan.appendChild(icon);
      }
      itemContentDiv.appendChild(leftSpan);
    }

    const labelSpan = document.createElement("span");
    labelSpan.className = "mb-item-label";
    labelSpan.textContent = item.label;
    itemContentDiv.appendChild(labelSpan);

    itemDiv.appendChild(itemContentDiv);

    if (item.accelerator) {
      const shortcutSpan = document.createElement("span");
      shortcutSpan.className = "mb-item-shortcut";
      shortcutSpan.textContent = item.accelerator;
      itemDiv.appendChild(shortcutSpan);
    }

    const hasSubmenu = Array.isArray(item.submenu);

    // added some timers so going out and in of open submenus feels more OS-like
    if (!item.enabled) {
      itemDiv.classList.add("mb-disabled");
      if (hasSubmenu) itemDiv.classList.add("mb-has-nested-submenu");
      itemDiv.addEventListener("pointerenter", () => {
        if (activeItem && !closeTimer) {
          closeTimer = setTimeout(() => {
            hideActiveSubmenu();
            closeTimer = null;
          }, 200);
        }
      });
    } else if (hasSubmenu) {
      itemDiv.classList.add("mb-has-nested-submenu");
      const itemSubmenuDiv = buildDropdownSubmenu(item.submenu, true);
      itemSubmenuDiv.style.display = "none";
      itemDiv.appendChild(itemSubmenuDiv);

      itemDiv.addEventListener("pointerenter", () => {
        clearTimeout(closeTimer);
        closeTimer = null;
        if (activeItem && activeItem !== itemDiv) {
          hideActiveSubmenu();
        }
        activeItem = itemDiv;
        itemDiv.classList.add("mb-nested-submenu-open");
        itemSubmenuDiv.style.display = "block";
        positionSubmenu(itemDiv, itemSubmenuDiv);
      });

      itemDiv.addEventListener("pointerleave", () => {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
          if (activeItem === itemDiv) {
            hideActiveSubmenu();
          }
          closeTimer = null;
        }, 200);
      });
    } else {
      itemDiv.addEventListener("pointerenter", () => {
        if (activeItem && !closeTimer) {
          closeTimer = setTimeout(() => {
            hideActiveSubmenu();
            closeTimer = null;
          }, 200);
        }
      });

      itemDiv.addEventListener("pointerdown", (e) => e.stopPropagation());
      itemDiv.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        onMenuItemPointerUp(item, items, index, e);
      });
    }

    submenuDiv.appendChild(itemDiv);
  });

  return submenuDiv;
}

function positionSubmenu(parentItemDiv, submenuDiv) {
  const rtl = isRtl();
  const margin = 4;
  const minTop = (g_bar ? g_bar.offsetHeight : g_defaultBarHeight) + margin;
  const maxHeight = Math.max(80, window.innerHeight - minTop - margin);
  const parentRect = parentItemDiv.getBoundingClientRect();

  submenuDiv.style.top = "-1px";
  submenuDiv.style.maxHeight = `${maxHeight}px`;
  submenuDiv.style.overflowY = "visible";

  if (rtl) {
    submenuDiv.style.left = "auto";
    submenuDiv.style.right = "100%";
  } else {
    submenuDiv.style.left = "100%";
    submenuDiv.style.right = "auto";
  }

  let rect = submenuDiv.getBoundingClientRect();

  if (!rtl && rect.right > window.innerWidth - margin) {
    submenuDiv.style.left = "auto";
    submenuDiv.style.right = "100%";
    rect = submenuDiv.getBoundingClientRect();
    if (rect.left < margin) {
      submenuDiv.style.right = "auto";
      submenuDiv.style.left = `${margin - parentRect.left}px`;
    }
  } else if (rtl && rect.left < margin) {
    submenuDiv.style.right = "auto";
    submenuDiv.style.left = "100%";
    rect = submenuDiv.getBoundingClientRect();
    if (rect.right > window.innerWidth - margin) {
      submenuDiv.style.left = "auto";
      submenuDiv.style.right = `${parentRect.right - (window.innerWidth - margin)}px`;
    }
  }

  if (rect.bottom > window.innerHeight - margin) {
    const overflow = rect.bottom - (window.innerHeight - margin);
    const desiredTop = -1 - overflow;
    const minAllowedTop = minTop - parentRect.top;
    submenuDiv.style.top = `${Math.max(desiredTop, minAllowedTop)}px`;
  }

  if (submenuDiv.scrollHeight > maxHeight) {
    // add scrollbar
    submenuDiv.style.overflowY = "auto";
  }
}

function onMenuItemPointerUp(item, siblingItems, itemIndex, event) {
  if (item.type === "checkbox") {
    item.checked = !item.checked;
  } else if (item.type === "radio") {
    updateRadioGroup(siblingItems, itemIndex);
  }
  closeAllMenus();
  if (typeof item.click === "function") {
    item.click(item, null, event);
  }
  if (typeof g_options.onClick === "function") {
    g_options.onClick(item.id, item, event);
  }
}

function updateRadioGroup(items, selectedIndex) {
  let start = selectedIndex;
  while (start > 0 && items[start - 1].type === "radio") {
    start--;
  }
  let end = selectedIndex;
  while (end < items.length - 1 && items[end + 1].type === "radio") {
    end++;
  }
  for (let i = start; i <= end; i++) {
    items[i].checked = i === selectedIndex;
  }
}

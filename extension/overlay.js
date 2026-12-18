(() => {
  "use strict";

  const list = document.getElementById("List");
  if (!list || list.dataset.rtcReady) return;

  function connect() {
    const ui = window.theWebUI;
    const table = ui?.getTable?.("trt");
    const body = table?.created && table.tBody[0];
    const header = table?.created && table.tHeadRow[0];
    if (!body || !header || !list.contains(body)) return false;
    install(ui, table, body, header);
    return true;
  }

  function install(ui, table, body, header) {
    list.dataset.rtcReady = "true";
    let anchor = null;
    let menu = null;
    let menuTrigger = null;
    const boxes = new WeakMap();
    const allBox = makeBox("Select all torrents in the current view");
    const options = document.createElement("button");
    options.className = "rtc-options";
    options.type = "button";
    options.textContent = "⋯";
    options.setAttribute("aria-haspopup", "menu");
    options.setAttribute("aria-expanded", "false");

    function makeBox(label) {
      const box = document.createElement("input");
      box.type = "checkbox";
      box.className = "rtc-checkbox";
      box.title = label;
      box.setAttribute("aria-label", label);
      return box;
    }

    function visibleIds() {
      // ruTorrent renders only a window of rows. Include the whole filtered list.
      return table.rowIDs.filter(id => table.rowdata[id]?.enabled && Object.hasOwn(ui.torrents, id));
    }

    function selectedIds(ids = visibleIds()) {
      return ids.filter(id => table.rowSel[id]);
    }

    function setSelection(ids) {
      const selection = new Set(ids);
      for (const id of Object.keys(table.rowSel)) {
        table.rowSel[id] = selection.has(id);
      }
      table.stSel = [...selection];
      table.selCount = selection.size;
      table.markSelectionDirty();
      table.onselect?.({ which: 1 }, table.stSel[0]);
      refresh();
    }

    function rowAt(target) {
      const row = target.closest?.("tr");
      return row?.parentElement === body && table.rowdata[row.id]?.enabled &&
        Object.hasOwn(ui.torrents, row.id) ? row : null;
    }

    function refresh() {
      const index = table.colsdata.findIndex(column => column.enabled);
      if (index < 0 || !header.cells[index]) return;

      const headCell = header.cells[index];
      if (allBox.parentElement !== headCell) headCell.prepend(allBox, options);

      const ids = visibleIds();
      const count = selectedIds(ids).length;
      allBox.checked = ids.length > 0 && count === ids.length;
      allBox.indeterminate = count > 0 && count < ids.length;
      allBox.disabled = !ids.length;
      options.disabled = !count;
      options.title = `Actions for selected torrents (${count})`;
      options.setAttribute("aria-label", options.title);

      for (const row of body.rows) {
        if (!rowAt(row) || !row.cells[index]) continue;
        const label = `Select: ${row.title || row.id}`;
        let box = boxes.get(row);
        if (!box) {
          box = makeBox(label);
          boxes.set(row, box);
        } else if (box.title !== label) {
          box.title = label;
          box.setAttribute("aria-label", label);
        }
        if (box.parentElement !== row.cells[index]) row.cells[index].prepend(box);
        box.checked = Boolean(table.rowSel[row.id]);
      }
    }

    function closeMenu(returnFocus = false) {
      if (!menu) return;
      menu.remove();
      menu = null;
      options.setAttribute("aria-expanded", "false");
      if (returnFocus && menuTrigger?.isConnected) menuTrigger.focus({ preventScroll: true });
      menuTrigger = null;
    }

    function showMenu(x, y, trigger) {
      closeMenu();
      const selection = selectedIds();
      if (!selection.length) return;
      window.theContextMenu?.hide();
      menuTrigger = trigger;
      menu = document.createElement("div");
      menu.className = "rtc-menu";
      menu.setAttribute("role", "menu");
      const title = document.createElement("div");
      title.className = "rtc-menu-title";
      title.textContent = `Selected torrents: ${selection.length}`;
      menu.setAttribute("aria-label", title.textContent);
      menu.append(title);

      const can = (command, ids) => ids.some(id => ui.isTorrentCommandEnabled(command, id));
      const add = (label, allowed, action, style) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.setAttribute("role", "menuitem");
        button.disabled = !allowed(selection);
        if (style) button.classList.add(style);
        button.addEventListener("click", () => {
          const current = selectedIds();
          closeMenu(true);
          // A plugin, filter, or server refresh may have changed the selection.
          if (current.length === selection.length &&
              selection.every(id => table.rowSel[id]) && allowed(current)) {
            action(current);
          }
        });
        menu.append(button);
      };

      add("Start or resume", ids => can("start", ids), () => ui.start());
      add("Pause", ids => can("pause", ids), () => {
        const hashes = ui.getHashes("pause");
        if (hashes) ui.getTorrents(`pause${hashes}&list=1`);
      });
      add("Stop", ids => can("stop", ids), () => ui.stop());
      add("Force recheck", ids => can("recheck", ids), () => ui.recheck());
      add("Properties", ids => ids.length === 1 && can("setprops", ids),
        ([id]) => ui.showProperties(id));
      add("Clear selection", () => true, () => {
        anchor = null;
        setSelection([]);
      }, "rtc-menu-separator");
      add("Remove from list (keep files)", ids => can("remove", ids), ids => {
        if (window.confirm(`Remove selected torrents from the list (${ids.length})? Downloaded files will stay on the server.`)) {
          ui.remove();
        }
      }, "rtc-menu-danger");
      if (window.theContextMenu?.obj && typeof ui.createMenu === "function") {
        add("Full ruTorrent menu", () => true, ([id]) => {
          ui.createMenu({ clientX: x, clientY: y, which: 3 }, id);
          window.theContextMenu.show(x, y);
        }, "rtc-menu-separator");
      }

      document.body.append(menu);
      menu.style.left = `${Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4))}px`;
      menu.style.top = `${Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4))}px`;
      if (trigger === options) options.setAttribute("aria-expanded", "true");
      menu.querySelector("button:enabled")?.focus({ preventScroll: true });

      menu.addEventListener("keydown", event => {
        if (event.key === "Escape" || event.key === "Tab") {
          event.stopPropagation();
          if (event.key === "Escape") event.preventDefault();
          closeMenu(true);
          return;
        }
        const buttons = [...menu.querySelectorAll("button:enabled")];
        const at = buttons.indexOf(document.activeElement);
        const last = buttons.length - 1;
        const to = { ArrowDown: (at + 1) % buttons.length,
          ArrowUp: at <= 0 ? last : at - 1, Home: 0, End: last }[event.key];
        if (typeof to === "number") {
          event.preventDefault();
          event.stopPropagation();
          buttons[to]?.focus();
        }
      });
    }

    function openRowMenu(row, event) {
      if (!table.rowSel[row.id]) {
        anchor = row.id;
        setSelection([row.id]);
      }
      const box = boxes.get(row);
      const rect = (box ?? row).getBoundingClientRect();
      showMenu(event.clientX || rect.left, event.clientY || rect.bottom, box);
    }

    // The native table selects rows on mousedown. Let the input handle its own click.
    for (const type of ["pointerdown", "mousedown", "dblclick"]) {
      list.addEventListener(type, event => {
        if (event.target.matches?.(".rtc-checkbox, .rtc-options")) event.stopPropagation();
      }, true);
    }

    list.addEventListener("click", event => {
      const box = event.target;
      if (box === options) {
        event.stopPropagation();
        const rect = options.getBoundingClientRect();
        showMenu(rect.left, rect.bottom, options);
        return;
      }
      if (!box.matches?.(".rtc-checkbox")) return;
      event.stopPropagation();
      closeMenu();
      const ids = visibleIds();
      if (box === allBox) {
        anchor = null;
        setSelection(box.checked ? ids : []);
        return;
      }
      const row = rowAt(box);
      if (!row || boxes.get(row) !== box) return;
      const current = new Set(selectedIds(ids));
      const from = ids.indexOf(anchor);
      const to = ids.indexOf(row.id);
      const range = event.shiftKey && from >= 0
        ? ids.slice(Math.min(from, to), Math.max(from, to) + 1) : [row.id];
      for (const id of range) {
        if (box.checked) current.add(id);
        else current.delete(id);
      }
      anchor = row.id;
      setSelection(current);
    }, true);

    list.addEventListener("contextmenu", event => {
      const row = rowAt(event.target);
      if (!row) return;
      event.preventDefault();
      event.stopPropagation();
      openRowMenu(row, event);
    }, true);

    list.addEventListener("keydown", event => {
      const row = rowAt(event.target);
      if (!row || (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10"))) return;
      event.preventDefault();
      event.stopPropagation();
      openRowMenu(row, event);
    }, true);

    document.addEventListener("pointerdown", event => {
      if (menu && !menu.contains(event.target) && event.target !== options) closeMenu();
    }, true);
    list.addEventListener("scroll", () => closeMenu(), true);
    window.addEventListener("resize", () => closeMenu());

    // Refresh on selection updates, native column changes, and virtual row replacement.
    const nativeRefresh = table.refreshSelection;
    table.refreshSelection = function (...args) {
      const result = nativeRefresh.apply(this, args);
      refresh();
      return result;
    };
    const observer = new MutationObserver(refresh);
    observer.observe(header, { childList: true });
    observer.observe(header, { subtree: true, attributes: true, attributeFilter: ["style"] });
    observer.observe(body, { childList: true });
    refresh();
  }

  if (!connect()) {
    const observer = new MutationObserver(() => {
      if (connect()) observer.disconnect();
    });
    observer.observe(list, { childList: true, subtree: true });
    window.setTimeout(() => observer.disconnect(), 60000);
  }
})();

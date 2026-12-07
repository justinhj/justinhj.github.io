(function (root, factory) {
  if (typeof exports === "object" && typeof module !== "undefined") {
    factory(exports);
  } else if (typeof define === "function" && define.amd) {
    define(["exports"], factory);
  } else {
    root = typeof globalThis !== "undefined" ? globalThis : root || self;
    factory((root.ArrayToy = {}));
  }
})(this, function (exports) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function normalizeSearchType(type) {
    if (type === "sentinel") return "sentinel";
    if (type === "binary") return "binary";
    if (type === "linear" || type === "basic" || type === "default" || !type) {
      return "linear";
    }
    throw new Error(`Unsupported search type: ${type}`);
  }

  function validateArray(arr) {
    if (!Array.isArray(arr)) {
      throw new Error("Input to ArrayToy must be an array of numbers.");
    }
    for (const item of arr) {
      if (typeof item !== "number" || Number.isNaN(item)) {
        throw new Error(`Invalid item in array: ${item}. Expected a number.`);
      }
    }
    return arr.slice();
  }

  function isSortedAscending(arr) {
    for (let i = 1; i < arr.length; i++) {
      if (arr[i] < arr[i - 1]) return false;
    }
    return true;
  }

  function search_linear(values, key) {
    const arr = validateArray(values);
    const n = arr.length;
    const steps = [];
    let boundsChecks = 0;
    let keyComparisons = 0;

    steps.push({
      stepIndex: 0,
      type: "init",
      mode: "linear",
      values: arr.slice(),
      index: n > 0 ? 0 : null,
      visited: [],
      atEnd: false,
      boundsChecks,
      keyComparisons,
      status: "running",
      message: `Starting basic linear search for key ${key} (n = ${n}).`,
      details: "Each loop iteration performs two checks: bounds (i < n) and equality (arr[i] === key)."
    });

    const visited = [];
    for (let i = 0; i < n; i++) {
      boundsChecks++;
      keyComparisons++;
      steps.push({
        stepIndex: steps.length,
        type: "inspect",
        mode: "linear",
        values: arr.slice(),
        index: i,
        visited: visited.slice(),
        atEnd: false,
        boundsChecks,
        keyComparisons,
        status: "running",
        message: `i = ${i}: bounds check (${i} < ${n}) ok; comparing arr[${i}] (${arr[i]}) with ${key}.`,
        details: `Checks so far: ${boundsChecks} bounds, ${keyComparisons} key.`
      });

      if (arr[i] === key) {
        steps.push({
          stepIndex: steps.length,
          type: "found",
          mode: "linear",
          values: arr.slice(),
          index: i,
          visited: visited.slice(),
          atEnd: false,
          boundsChecks,
          keyComparisons,
          status: "success",
          message: `Found ${key} at index ${i}! (${keyComparisons} key checks, ${boundsChecks} bounds checks)`,
          details: "Search succeeded."
        });
        return steps;
      }

      visited.push(i);
      steps.push({
        stepIndex: steps.length,
        type: "advance",
        mode: "linear",
        values: arr.slice(),
        index: i + 1,
        visited: visited.slice(),
        atEnd: i + 1 === n,
        boundsChecks,
        keyComparisons,
        status: "running",
        message: `arr[${i}] (${arr[i]}) !== ${key}: incrementing i to ${i + 1}.`,
        details: `Advancing index pointer to ${i + 1}.`
      });
    }

    boundsChecks++;
    steps.push({
      stepIndex: steps.length,
      type: "not_found",
      mode: "linear",
      values: arr.slice(),
      index: n,
      visited: visited.slice(),
      atEnd: true,
      boundsChecks,
      keyComparisons,
      status: "failed",
      message: `i = ${n}: bounds check (${n} < ${n}) failed. Key ${key} not found! (${keyComparisons} key checks, ${boundsChecks} bounds checks)`,
      details: "Reached end of array without finding key."
    });

    return steps;
  }

  function search_sentinel(values, key) {
    const arr = validateArray(values);
    const n = arr.length;
    const steps = [];
    let boundsChecks = 0;
    let keyComparisons = 0;

    steps.push({
      stepIndex: 0,
      type: "init",
      mode: "sentinel",
      values: arr.slice(),
      sentinelArmed: true,
      sentinelValue: key,
      index: 0,
      visited: [],
      boundsChecks,
      keyComparisons,
      status: "running",
      message: `Placed sentinel ${key} at arr[${n}]. Loop only tests arr[i] !== ${key} (no bounds check).`,
      details: "Sentinel guarantees the loop terminates without checking i < n on each iteration."
    });

    const visited = [];
    let i = 0;
    while (true) {
      keyComparisons++;
      if (i < n) {
        steps.push({
          stepIndex: steps.length,
          type: "inspect",
          mode: "sentinel",
          values: arr.slice(),
          sentinelArmed: true,
          sentinelValue: key,
          index: i,
          visited: visited.slice(),
          boundsChecks,
          keyComparisons,
          status: "running",
          message: `i = ${i}: comparing arr[${i}] (${arr[i]}) with ${key} (no bounds check).`,
          details: `Key comparisons: ${keyComparisons}, bounds checks: ${boundsChecks}.`
        });

        if (arr[i] === key) {
          boundsChecks++;
          steps.push({
            stepIndex: steps.length,
            type: "found",
            mode: "sentinel",
            values: arr.slice(),
            sentinelArmed: true,
            sentinelValue: key,
            index: i,
            visited: visited.slice(),
            boundsChecks,
            keyComparisons,
            status: "success",
            message: `Match at i = ${i}. Single post-loop check (${i} < ${n}) confirms ${key} is in the array! (${keyComparisons} key checks, ${boundsChecks} bounds check)`,
            details: "Stopped before the sentinel slot."
          });
          return steps;
        }

        visited.push(i);
        steps.push({
          stepIndex: steps.length,
          type: "advance",
          mode: "sentinel",
          values: arr.slice(),
          sentinelArmed: true,
          sentinelValue: key,
          index: i + 1,
          visited: visited.slice(),
          boundsChecks,
          keyComparisons,
          status: "running",
          message: `arr[${i}] (${arr[i]}) !== ${key}: advancing to index ${i + 1}.`,
          details: i + 1 === n ? "Next element is the sentinel slot." : `Moving to arr[${i + 1}].`
        });
        i++;
      } else {
        steps.push({
          stepIndex: steps.length,
          type: "inspect",
          mode: "sentinel",
          values: arr.slice(),
          sentinelArmed: true,
          sentinelValue: key,
          index: n,
          visited: visited.slice(),
          boundsChecks,
          keyComparisons,
          status: "running",
          message: `i = ${n}: arr[${n}] === ${key} (hit sentinel). Loop terminates.`,
          details: "Now checking once whether i < n."
        });

        boundsChecks++;
        steps.push({
          stepIndex: steps.length,
          type: "not_found",
          mode: "sentinel",
          values: arr.slice(),
          sentinelArmed: true,
          sentinelValue: key,
          index: n,
          visited: visited.slice(),
          boundsChecks,
          keyComparisons,
          status: "failed",
          message: `Single post-loop check (${n} < ${n}) failed — stopped at sentinel. Key ${key} not found! (${keyComparisons} key checks, ${boundsChecks} bounds check)`,
          details: "Key was only present in the sentinel slot."
        });
        return steps;
      }
    }
  }

  function search_binary(values, key) {
    const orig = validateArray(values);
    const n = orig.length;
    const steps = [];
    let keyComparisons = 0;

    if (n === 0) {
      steps.push({
        stepIndex: 0,
        type: "init",
        mode: "binary",
        values: [],
        low: null,
        high: null,
        mid: null,
        isSorted: true,
        keyComparisons: 0,
        boundsChecks: 0,
        status: "running",
        message: `Starting binary search for key ${key} on an empty array.`,
        details: "Array has 0 elements."
      });
      steps.push({
        stepIndex: 1,
        type: "not_found",
        mode: "binary",
        values: [],
        low: null,
        high: null,
        mid: null,
        isSorted: true,
        keyComparisons: 0,
        boundsChecks: 0,
        status: "failed",
        message: `Array is empty. Key ${key} not found.`,
        details: "Nothing to search."
      });
      return steps;
    }

    const alreadySorted = isSortedAscending(orig);
    const sorted = alreadySorted ? orig.slice() : orig.slice().sort((a, b) => a - b);

    if (!alreadySorted) {
      steps.push({
        stepIndex: 0,
        type: "init",
        mode: "binary",
        values: orig.slice(),
        low: null,
        high: null,
        mid: null,
        isSorted: false,
        keyComparisons: 0,
        boundsChecks: 0,
        status: "running",
        message: `Input array is unsorted. Sorting ascending before binary search for ${key}.`,
        details: "Binary search requires a sorted array."
      });

      steps.push({
        stepIndex: 1,
        type: "sort",
        mode: "binary",
        values: sorted.slice(),
        low: 0,
        high: n - 1,
        mid: null,
        isSorted: true,
        keyComparisons: 0,
        boundsChecks: 0,
        status: "running",
        message: `Sorted array: [${sorted.join(", ")}]. Search range initialized to [0..${n - 1}].`,
        details: "Ready to halve the search space at each step."
      });
    } else {
      steps.push({
        stepIndex: 0,
        type: "init",
        mode: "binary",
        values: sorted.slice(),
        low: 0,
        high: n - 1,
        mid: null,
        isSorted: true,
        keyComparisons: 0,
        boundsChecks: 0,
        status: "running",
        message: `Array is sorted. Starting binary search for ${key} in [0..${n - 1}].`,
        details: "low = 0, high = " + (n - 1)
      });
    }

    let low = 0;
    let high = n - 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      keyComparisons++;

      steps.push({
        stepIndex: steps.length,
        type: "inspect",
        mode: "binary",
        values: sorted.slice(),
        low,
        high,
        mid,
        index: mid,
        isSorted: true,
        keyComparisons,
        boundsChecks: 0,
        status: "running",
        message: `low = ${low}, high = ${high}, mid = ${mid}: comparing arr[${mid}] (${sorted[mid]}) with ${key}.`,
        details: `Midpoint is floor((${low} + ${high}) / 2) = ${mid}.`
      });

      if (sorted[mid] === key) {
        steps.push({
          stepIndex: steps.length,
          type: "found",
          mode: "binary",
          values: sorted.slice(),
          low,
          high,
          mid,
          index: mid,
          isSorted: true,
          keyComparisons,
          boundsChecks: 0,
          status: "success",
          message: `Found ${key} at sorted index ${mid}! (${keyComparisons} comparison${keyComparisons === 1 ? "" : "s"})`,
          details: "Binary search succeeded."
        });
        return steps;
      }

      if (sorted[mid] < key) {
        const nextLow = mid + 1;
        steps.push({
          stepIndex: steps.length,
          type: "narrow",
          mode: "binary",
          values: sorted.slice(),
          low: nextLow,
          high,
          mid: null,
          isSorted: true,
          keyComparisons,
          boundsChecks: 0,
          status: "running",
          message: `${sorted[mid]} < ${key}: discarding left half [0..${mid}], setting low = ${nextLow}.`,
          details: nextLow <= high ? `New search range: [${nextLow}..${high}].` : `low (${nextLow}) > high (${high}).`
        });
        low = nextLow;
      } else {
        const nextHigh = mid - 1;
        steps.push({
          stepIndex: steps.length,
          type: "narrow",
          mode: "binary",
          values: sorted.slice(),
          low,
          high: nextHigh,
          mid: null,
          isSorted: true,
          keyComparisons,
          boundsChecks: 0,
          status: "running",
          message: `${sorted[mid]} > ${key}: discarding right half [${mid}..${n - 1}], setting high = ${nextHigh}.`,
          details: low <= nextHigh ? `New search range: [${low}..${nextHigh}].` : `low (${low}) > high (${nextHigh}).`
        });
        high = nextHigh;
      }
    }

    steps.push({
      stepIndex: steps.length,
      type: "not_found",
      mode: "binary",
      values: sorted.slice(),
      low,
      high,
      mid: null,
      isSorted: true,
      keyComparisons,
      boundsChecks: 0,
      status: "failed",
      message: `low (${low}) > high (${high}): search range is empty. Key ${key} not found! (${keyComparisons} comparison${keyComparisons === 1 ? "" : "s"})`,
      details: "Target key is not present in the array."
    });

    return steps;
  }

  class ArraySVGRenderer {
    constructor(container, config) {
      this.container = container;
      this.values = config.values || [];
      this.mode = config.mode || "linear";
      this.cellWidth = 54;
      this.cellHeight = 46;
      this.cellGap = 8;
      this.paddingX = 32;
      this.topY = 38;
      this.height = 148;
      this.cells = [];
      this.sentinelCell = null;
      this.endMarker = null;
      this.pointerLayer = null;
      this.render();
    }

    getCellX(index) {
      return this.paddingX + index * (this.cellWidth + this.cellGap);
    }

    getCellCenterX(index) {
      return this.getCellX(index) + this.cellWidth / 2;
    }

    render() {
      this.container.innerHTML = "";
      this.cells = [];
      this.sentinelCell = null;
      this.endMarker = null;

      const n = this.values.length;
      const hasSentinel = this.mode === "sentinel";
      const hasEndMarker = this.mode === "linear";
      const totalSlots = hasSentinel ? n + 1 : Math.max(n, 1);
      const extraEndSpace = hasEndMarker ? 52 : 0;
      const width = Math.max(
        this.paddingX * 2 + totalSlots * this.cellWidth + Math.max(0, totalSlots - 1) * this.cellGap + extraEndSpace,
        280
      );

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "arraytoy-svg");
      svg.setAttribute("width", width);
      svg.setAttribute("height", this.height);
      svg.setAttribute("viewBox", `0 0 ${width} ${this.height}`);

      const cellsGroup = document.createElementNS(SVG_NS, "g");
      cellsGroup.setAttribute("class", "arraytoy-cells-group");

      for (let i = 0; i < n; i++) {
        const cell = this.createCell(i, this.values[i], false);
        this.cells.push(cell);
        cellsGroup.appendChild(cell.g);
      }

      if (hasSentinel) {
        const sentinel = this.createCell(n, "S", true);
        this.sentinelCell = sentinel;
        cellsGroup.appendChild(sentinel.g);
      }

      if (hasEndMarker) {
        const endX = this.getCellX(n) + 12;
        const g = document.createElementNS(SVG_NS, "g");
        const line = document.createElementNS(SVG_NS, "line");
        line.setAttribute("x1", endX);
        line.setAttribute("y1", this.topY - 4);
        line.setAttribute("x2", endX);
        line.setAttribute("y2", this.topY + this.cellHeight + 4);
        line.setAttribute("class", "arraytoy-end-line");

        const label = document.createElementNS(SVG_NS, "text");
        label.setAttribute("x", endX);
        label.setAttribute("y", this.topY - 12);
        label.setAttribute("class", "arraytoy-end-label");
        label.textContent = `end (${n})`;

        g.appendChild(line);
        g.appendChild(label);
        cellsGroup.appendChild(g);
        this.endMarker = { g, line, label, x: endX };
      }

      this.pointerLayer = document.createElementNS(SVG_NS, "g");
      this.pointerLayer.setAttribute("class", "arraytoy-pointers-layer");

      svg.appendChild(cellsGroup);
      svg.appendChild(this.pointerLayer);
      this.container.appendChild(svg);
      this.svgElement = svg;
    }

    createCell(index, value, isSentinel) {
      const x = this.getCellX(index);
      const y = this.topY;

      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", isSentinel ? "arraytoy-cell arraytoy-cell-sentinel" : "arraytoy-cell");

      const indexLabel = document.createElementNS(SVG_NS, "text");
      indexLabel.setAttribute("x", x + this.cellWidth / 2);
      indexLabel.setAttribute("y", y - 12);
      indexLabel.setAttribute("class", "arraytoy-index-text");
      indexLabel.textContent = isSentinel ? `${index} (S)` : String(index);

      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", y);
      rect.setAttribute("width", this.cellWidth);
      rect.setAttribute("height", this.cellHeight);
      rect.setAttribute("rx", 8);
      rect.setAttribute("ry", 8);
      rect.setAttribute("class", "arraytoy-cell-rect");

      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", x + this.cellWidth / 2);
      text.setAttribute("y", y + this.cellHeight / 2);
      text.setAttribute("class", "arraytoy-cell-text");
      text.textContent = String(value);

      g.appendChild(indexLabel);
      g.appendChild(rect);
      g.appendChild(text);

      return { g, rect, text, indexLabel, index };
    }

    drawPointer(centerX, label, extraClass) {
      const baseY = this.topY + this.cellHeight + 10;
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", `arraytoy-pointer-group ${extraClass || ""}`.trim());
      g.setAttribute("transform", `translate(${centerX}, ${baseY})`);

      const arrow = document.createElementNS(SVG_NS, "polygon");
      arrow.setAttribute("points", "0,0 -6,10 6,10");
      arrow.setAttribute("class", "arraytoy-pointer-arrow");

      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", 0);
      text.setAttribute("y", 25);
      text.setAttribute("class", "arraytoy-pointer-label");
      text.textContent = label;

      g.appendChild(arrow);
      g.appendChild(text);
      this.pointerLayer.appendChild(g);
    }

    resetVisualState(baseValues) {
      const vals = baseValues || this.values;
      for (let i = 0; i < this.cells.length; i++) {
        const cell = this.cells[i];
        cell.g.classList.remove("is-active", "is-visited", "is-eliminated", "is-sorted", "is-success", "is-failed");
        if (i < vals.length) {
          cell.text.textContent = String(vals[i]);
        }
      }
      if (this.sentinelCell) {
        this.sentinelCell.g.classList.remove("is-active", "is-visited", "is-success", "is-failed", "is-sentinel-armed");
        this.sentinelCell.text.textContent = "S";
      }
      if (this.endMarker) {
        this.endMarker.line.classList.remove("is-failed");
        this.endMarker.label.classList.remove("is-failed");
      }
      if (this.pointerLayer) {
        this.pointerLayer.innerHTML = "";
      }
    }

    applyStep(step, baseValues) {
      this.resetVisualState(baseValues);
      if (!step) return;

      if (Array.isArray(step.values)) {
        for (let i = 0; i < this.cells.length && i < step.values.length; i++) {
          this.cells[i].text.textContent = String(step.values[i]);
        }
      }

      if (step.mode === "linear") {
        const visited = step.visited || [];
        for (const idx of visited) {
          if (this.cells[idx]) this.cells[idx].g.classList.add("is-visited");
        }

        if (step.atEnd && this.endMarker) {
          if (step.type === "not_found") {
            this.endMarker.line.classList.add("is-failed");
            this.endMarker.label.classList.add("is-failed");
            this.drawPointer(this.endMarker.x, `i = ${step.index}`, "is-failed");
          } else {
            this.drawPointer(this.endMarker.x, `i = ${step.index}`, "");
          }
        } else if (step.index !== null && step.index !== undefined && this.cells[step.index]) {
          const cell = this.cells[step.index];
          let ptrClass = "";
          if (step.type === "found") {
            cell.g.classList.add("is-success");
            ptrClass = "is-success";
          } else if (step.type === "not_found") {
            cell.g.classList.add("is-failed");
            ptrClass = "is-failed";
          } else {
            cell.g.classList.add("is-active");
          }
          this.drawPointer(this.getCellCenterX(step.index), `i = ${step.index}`, ptrClass);
        }
      } else if (step.mode === "sentinel") {
        if (this.sentinelCell && step.sentinelArmed) {
          this.sentinelCell.g.classList.add("is-sentinel-armed");
          this.sentinelCell.text.textContent = String(step.sentinelValue);
        }

        const visited = step.visited || [];
        for (const idx of visited) {
          if (this.cells[idx]) this.cells[idx].g.classList.add("is-visited");
        }

        const n = this.cells.length;
        if (step.index !== null && step.index !== undefined) {
          const targetCell = step.index === n ? this.sentinelCell : this.cells[step.index];
          if (targetCell) {
            let ptrClass = "";
            if (step.type === "found") {
              targetCell.g.classList.add("is-success");
              ptrClass = "is-success";
            } else if (step.type === "not_found") {
              targetCell.g.classList.add("is-failed");
              ptrClass = "is-failed";
            } else {
              targetCell.g.classList.add("is-active");
            }
            this.drawPointer(this.getCellCenterX(step.index), `i = ${step.index}`, ptrClass);
          }
        }
      } else if (step.mode === "binary") {
        const n = this.cells.length;
        if (step.type === "sort") {
          for (const cell of this.cells) {
            cell.g.classList.add("is-sorted");
          }
        }

        if (step.low !== null && step.high !== null) {
          for (let i = 0; i < n; i++) {
            if (i < step.low || i > step.high) {
              this.cells[i].g.classList.add("is-eliminated");
            }
          }
        }

        if (step.mid !== null && step.mid !== undefined && this.cells[step.mid]) {
          if (step.type === "found") {
            this.cells[step.mid].g.classList.add("is-success");
          } else {
            this.cells[step.mid].g.classList.add("is-active");
          }
        }

        // Group pointers that land on the same index so labels never collide
        const pointerMap = new Map();
        const addPtr = (idx, label, priorityClass) => {
          if (idx === null || idx === undefined || idx < 0 || idx >= n) return;
          if (!pointerMap.has(idx)) {
            pointerMap.set(idx, { labels: [], cls: priorityClass });
          }
          const entry = pointerMap.get(idx);
          entry.labels.push(label);
          if (priorityClass === "is-success" || priorityClass === "is-mid") {
            entry.cls = priorityClass;
          }
        };

        if (step.type !== "not_found") {
          addPtr(step.low, "L", "is-low");
          addPtr(step.mid, "M", step.type === "found" ? "is-success" : "is-mid");
          addPtr(step.high, "H", "is-high");
        }

        for (const [idx, info] of pointerMap.entries()) {
          this.drawPointer(this.getCellCenterX(idx), info.labels.join(", "), info.cls);
        }
      }
    }

    update(values, mode) {
      this.values = values.slice();
      this.mode = mode;
      this.render();
    }
  }

  class ActionLogView {
    constructor(container, options = {}) {
      this.container = container;
      this.collapsible = options.collapsible !== false;
      this.initiallyVisible = options.visible !== false;
      this.onSelectStep = options.onSelectStep || null;
      this.steps = [];
      this.currentStepIndex = -1;
      this.isCollapsed = !this.initiallyVisible;
      this.render();
    }

    render() {
      this.container.innerHTML = "";
      const section = document.createElement("div");
      section.className = "arraytoy-log-section";

      const header = document.createElement("div");
      header.className = "arraytoy-log-header";

      this.titleSpan = document.createElement("span");
      this.titleSpan.textContent = "Action Log (0 steps)";

      this.toggleSpan = document.createElement("span");
      this.toggleSpan.textContent = this.isCollapsed ? "▶ Show Log" : "▼ Hide Log";

      header.appendChild(this.titleSpan);
      if (this.collapsible) {
        header.appendChild(this.toggleSpan);
        header.addEventListener("click", () => this.toggle());
      }

      const body = document.createElement("div");
      body.className = "arraytoy-log-body";
      body.style.display = this.isCollapsed ? "none" : "block";
      this.bodyElement = body;

      const list = document.createElement("ul");
      list.className = "arraytoy-log-list";
      this.listElement = list;

      body.appendChild(list);
      section.appendChild(header);
      section.appendChild(body);
      this.container.appendChild(section);
    }

    toggle() {
      this.isCollapsed = !this.isCollapsed;
      this.bodyElement.style.display = this.isCollapsed ? "none" : "block";
      this.toggleSpan.textContent = this.isCollapsed ? "▶ Show Log" : "▼ Hide Log";
    }

    setVisible(visible) {
      this.isCollapsed = !visible;
      this.bodyElement.style.display = this.isCollapsed ? "none" : "block";
      this.toggleSpan.textContent = this.isCollapsed ? "▶ Show Log" : "▼ Hide Log";
    }

    setSteps(steps) {
      this.steps = steps || [];
      this.titleSpan.textContent = `Action Log (${this.steps.length} steps)`;
      this.listElement.innerHTML = "";
      this.steps.forEach((step, idx) => {
        const li = document.createElement("li");
        li.className = "arraytoy-log-item";
        li.innerHTML = `<strong>Step ${idx}:</strong> ${step.message}`;
        li.style.cursor = "pointer";
        li.title = step.details || "";
        li.addEventListener("click", () => {
          if (typeof this.onSelectStep === "function") {
            this.onSelectStep(idx);
          }
        });
        this.listElement.appendChild(li);
      });
    }

    setCurrentStep(index) {
      this.currentStepIndex = index;
      this.listElement.querySelectorAll(".arraytoy-log-item").forEach((li, idx) => {
        li.classList.remove("is-current", "is-success", "is-failed");
        if (idx === index) {
          li.classList.add("is-current");
          const step = this.steps[idx];
          if (step) {
            if (step.type === "found") li.classList.add("is-success");
            if (step.type === "not_found") li.classList.add("is-failed");
          }
          if (!this.isCollapsed) {
            li.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
        }
      });
    }
  }

  class StepPlayer {
    constructor(options = {}) {
      this.steps = options.steps || [];
      this.speed = options.speed || 700;
      this.onStepChange = options.onStepChange || (() => {});
      this.onStateChange = options.onStateChange || (() => {});
      this.currentIndex = -1;
      this.isPlaying = false;
      this.timer = null;
    }

    setSteps(steps) {
      this.pause();
      this.steps = steps || [];
      this.currentIndex = -1;
      this.notifyState();
    }

    setSpeed(ms) {
      this.speed = Math.max(100, ms);
      if (this.isPlaying) {
        this.pause();
        this.play();
      }
    }

    play() {
      if (this.isPlaying || this.steps.length === 0) return;
      if (this.currentIndex >= this.steps.length - 1) {
        this.currentIndex = -1;
      }
      this.isPlaying = true;
      this.notifyState();
      this.scheduleNextTick();
    }

    pause() {
      if (!this.isPlaying) return;
      this.isPlaying = false;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this.notifyState();
    }

    scheduleNextTick() {
      if (!this.isPlaying) return;
      this.timer = setTimeout(() => {
        if (!this.isPlaying) return;
        if (this.currentIndex < this.steps.length - 1) {
          this.stepForward();
          this.scheduleNextTick();
        } else {
          this.pause();
        }
      }, this.speed);
    }

    stepForward() {
      if (this.currentIndex < this.steps.length - 1) {
        this.currentIndex++;
        this.notifyStep();
        this.notifyState();
        return true;
      }
      return false;
    }

    stepBackward() {
      if (this.currentIndex > 0) {
        this.currentIndex--;
        this.notifyStep();
        this.notifyState();
        return true;
      }
      if (this.currentIndex === 0) {
        this.reset();
        return true;
      }
      return false;
    }

    seek(index) {
      const clamped = Math.max(-1, Math.min(index, this.steps.length - 1));
      this.currentIndex = clamped;
      this.notifyStep();
      this.notifyState();
    }

    reset() {
      this.pause();
      this.currentIndex = -1;
      this.notifyStep();
      this.notifyState();
    }

    notifyStep() {
      const step = this.currentIndex >= 0 ? this.steps[this.currentIndex] : null;
      this.onStepChange(this.currentIndex, step);
    }

    notifyState() {
      this.onStateChange({
        isPlaying: this.isPlaying,
        currentIndex: this.currentIndex,
        totalSteps: this.steps.length,
        hasPrev: this.currentIndex > -1,
        hasNext: this.currentIndex < this.steps.length - 1
      });
    }
  }

  class ArrayToyInstance {
    constructor(target, options = {}) {
      this.container = typeof target === "string" ? document.querySelector(target) : target;
      if (!this.container) {
        throw new Error(`Target container not found: ${target}`);
      }

      this.options = {
        initialValues: [12, 4, 15, 2, 8, 10, 6, 14, 1, 9],
        searchType: "linear",
        searchKey: null,
        showControls: true,
        showLog: true,
        logCollapsible: true,
        title: null,
        speed: 700,
        autoPlay: false,
        ...options
      };

      this.searchType = normalizeSearchType(this.options.searchType);
      this.searchKey = this.options.searchKey;
      this.values = validateArray(this.options.initialValues);
      this.steps = [];

      this.initDOM();
      this.refreshVisualization();
      this.updateStats(null);

      if (this.searchKey !== null && this.searchKey !== undefined) {
        this.search(this.searchKey, this.options.autoPlay);
      }
    }

    initDOM() {
      this.container.innerHTML = "";

      this.wrapper = document.createElement("div");
      this.wrapper.className = "arraytoy-wrapper";

      this.header = document.createElement("div");
      this.header.className = "arraytoy-header";

      const titleGroup = document.createElement("div");
      titleGroup.className = "arraytoy-title";

      this.titleText = document.createElement("span");
      this.titleText.textContent = this.options.title || this.defaultTitle();

      this.badge = document.createElement("span");
      this.updateBadge();

      titleGroup.appendChild(this.titleText);
      titleGroup.appendChild(this.badge);

      this.statsContainer = document.createElement("div");
      this.statsContainer.className = "arraytoy-stats";

      this.header.appendChild(titleGroup);
      this.header.appendChild(this.statsContainer);
      this.wrapper.appendChild(this.header);

      this.canvasContainer = document.createElement("div");
      this.canvasContainer.className = "arraytoy-canvas-container";
      this.wrapper.appendChild(this.canvasContainer);

      if (this.options.showControls) {
        this.controlsBar = document.createElement("div");
        this.controlsBar.className = "arraytoy-controls";

        const btnGroup = document.createElement("div");
        btnGroup.className = "arraytoy-btn-group";

        this.btnPlay = document.createElement("button");
        this.btnPlay.className = "arraytoy-btn arraytoy-btn-primary";
        this.btnPlay.textContent = "▶ Play";
        this.btnPlay.addEventListener("click", () => {
          if (this.player.isPlaying) {
            this.pause();
          } else {
            this.play();
          }
        });

        this.btnPrev = document.createElement("button");
        this.btnPrev.className = "arraytoy-btn";
        this.btnPrev.textContent = "⏮ Step";
        this.btnPrev.title = "Step Backward";
        this.btnPrev.addEventListener("click", () => this.stepBackward());

        this.btnNext = document.createElement("button");
        this.btnNext.className = "arraytoy-btn";
        this.btnNext.textContent = "Step ⏭";
        this.btnNext.title = "Step Forward";
        this.btnNext.addEventListener("click", () => this.stepForward());

        this.btnReset = document.createElement("button");
        this.btnReset.className = "arraytoy-btn";
        this.btnReset.textContent = "↺ Reset";
        this.btnReset.addEventListener("click", () => this.reset());

        this.stepCounter = document.createElement("span");
        this.stepCounter.className = "arraytoy-step-counter";
        this.stepCounter.textContent = "Step 0 / 0";

        btnGroup.appendChild(this.btnPlay);
        btnGroup.appendChild(this.btnPrev);
        btnGroup.appendChild(this.btnNext);
        btnGroup.appendChild(this.btnReset);
        btnGroup.appendChild(this.stepCounter);

        const speedGroup = document.createElement("div");
        speedGroup.className = "arraytoy-btn-group";

        const speedLabel = document.createElement("label");
        speedLabel.textContent = "Speed: ";
        speedLabel.style.fontSize = "0.8rem";
        speedLabel.style.color = "var(--at-text-muted)";

        this.speedSelect = document.createElement("select");
        this.speedSelect.className = "arraytoy-speed-select";
        [
          { label: "0.5x", ms: 1400 },
          { label: "1x", ms: 700 },
          { label: "1.5x", ms: 450 },
          { label: "2x", ms: 250 }
        ].forEach((opt) => {
          const option = document.createElement("option");
          option.value = opt.ms;
          option.textContent = opt.label;
          if (opt.ms === this.options.speed) option.selected = true;
          this.speedSelect.appendChild(option);
        });
        this.speedSelect.addEventListener("change", (e) => {
          this.player.setSpeed(parseInt(e.target.value, 10));
        });

        speedGroup.appendChild(speedLabel);
        speedGroup.appendChild(this.speedSelect);

        this.controlsBar.appendChild(btnGroup);
        this.controlsBar.appendChild(speedGroup);
        this.wrapper.appendChild(this.controlsBar);
      }

      this.logContainer = document.createElement("div");
      this.wrapper.appendChild(this.logContainer);
      this.container.appendChild(this.wrapper);

      this.logView = new ActionLogView(this.logContainer, {
        visible: this.options.showLog,
        collapsible: this.options.logCollapsible,
        onSelectStep: (idx) => this.player.seek(idx)
      });

      this.player = new StepPlayer({
        speed: this.options.speed,
        onStepChange: (idx, step) => {
          if (this.svgRenderer) {
            this.svgRenderer.applyStep(step, this.values);
          }
          if (this.logView) {
            this.logView.setCurrentStep(idx);
          }
          this.updateStepCounter(idx);
          this.updateStats(step);
        },
        onStateChange: (state) => {
          if (this.btnPlay) {
            this.btnPlay.textContent = state.isPlaying ? "⏸ Pause" : "▶ Play";
          }
          if (this.btnPrev) this.btnPrev.disabled = !state.hasPrev;
          if (this.btnNext) this.btnNext.disabled = !state.hasNext;
        }
      });
    }

    defaultTitle() {
      if (this.searchType === "sentinel") return "Sentinel Linear Search";
      if (this.searchType === "binary") return "Binary Search";
      return "Basic Linear Search";
    }

    updateBadge() {
      this.badge.className = "arraytoy-badge";
      if (this.searchType === "sentinel") {
        this.badge.classList.add("arraytoy-badge-sentinel");
        this.badge.textContent = "Sentinel Search";
      } else if (this.searchType === "binary") {
        this.badge.classList.add("arraytoy-badge-binary");
        this.badge.textContent = "Binary Search";
      } else {
        this.badge.textContent = "Basic Linear";
      }
    }

    updateStats(step) {
      if (!this.statsContainer) return;
      const keyCmp = step ? step.keyComparisons : 0;
      const boundsCmp = step ? step.boundsChecks : 0;
      const targetHtml =
        this.searchKey !== null && this.searchKey !== undefined
          ? `<span class="arraytoy-stat-pill is-target">Target: <strong>${this.searchKey}</strong></span>`
          : "";

      if (this.searchType === "binary") {
        this.statsContainer.innerHTML = `${targetHtml}<span class="arraytoy-stat-pill">Comparisons: <strong>${keyCmp}</strong></span>`;
      } else {
        this.statsContainer.innerHTML = `${targetHtml}<span class="arraytoy-stat-pill">Key checks: <strong>${keyCmp}</strong></span><span class="arraytoy-stat-pill">Bounds checks: <strong>${boundsCmp}</strong></span>`;
      }
    }

    updateStepCounter(index) {
      if (!this.stepCounter) return;
      const display = index >= 0 ? index + 1 : 0;
      this.stepCounter.textContent = `Step ${display} / ${this.steps.length}`;
    }

    refreshVisualization() {
      if (this.svgRenderer) {
        this.svgRenderer.update(this.values, this.searchType);
      } else {
        this.svgRenderer = new ArraySVGRenderer(this.canvasContainer, {
          values: this.values,
          mode: this.searchType
        });
      }
    }

    setArrayValues(values) {
      this.player.reset();
      this.values = validateArray(values);
      this.refreshVisualization();
      if (this.searchKey !== null && this.searchKey !== undefined) {
        this.search(this.searchKey, false);
      }
    }

    setSearchType(type) {
      this.searchType = normalizeSearchType(type);
      this.updateBadge();
      this.refreshVisualization();
      if (this.searchKey !== null && this.searchKey !== undefined) {
        this.search(this.searchKey, false);
      } else {
        this.updateStats(null);
      }
    }

    search(key, autoPlay = false) {
      this.searchKey = key;
      this.player.reset();
      this.refreshVisualization();

      if (this.searchType === "sentinel") {
        this.steps = search_sentinel(this.values, key);
      } else if (this.searchType === "binary") {
        this.steps = search_binary(this.values, key);
      } else {
        this.steps = search_linear(this.values, key);
      }

      this.logView.setSteps(this.steps);
      this.player.setSteps(this.steps);
      this.updateStepCounter(-1);
      this.updateStats(null);

      if (autoPlay) {
        this.play();
      }
    }

    play() {
      this.player.play();
    }

    pause() {
      this.player.pause();
    }

    stepForward() {
      return this.player.stepForward();
    }

    stepBackward() {
      return this.player.stepBackward();
    }

    reset() {
      this.player.reset();
    }

    toggleLog(visible) {
      if (typeof visible === "boolean") {
        this.logView.setVisible(visible);
      } else {
        this.logView.toggle();
      }
    }
  }

  const ArrayToy = {
    create(target, options) {
      return new ArrayToyInstance(target, options);
    },
    search_linear,
    search_sentinel,
    search_binary
  };

  exports.ArrayToy = ArrayToy;
  exports.ArrayToyInstance = ArrayToyInstance;
  exports.create = ArrayToy.create;
  exports.default = ArrayToy;
  exports.search_linear = search_linear;
  exports.search_sentinel = search_sentinel;
  exports.search_binary = search_binary;

  Object.defineProperties(exports, {
    __esModule: { value: true },
    [Symbol.toStringTag]: { value: "Module" }
  });
});

(function () {
  var table = document.getElementById("tasks-table");
  if (!table) return;

  var tbody = table.querySelector("tbody");
  var allRows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
  var perPageSel = document.getElementById("tasks-per-page");
  var prevBtn = document.getElementById("tasks-prev");
  var nextBtn = document.getElementById("tasks-next");
  var info = document.getElementById("tasks-page-info");
  var count = document.getElementById("tasks-count");
  var rangeBtns = Array.prototype.slice.call(document.querySelectorAll(".range-btn"));
  var headers = Array.prototype.slice.call(table.querySelectorAll("thead th"));

  var RANGE_LABELS = {
    today: "Today",
    yesterday: "Yesterday",
    month: "This month",
    last10: "Last 10 min",
    all: "All time",
  };

  var state = {
    key: "num",
    dir: "asc",
    page: 1,
    range: "all",
    perPage: parseInt(perPageSel ? perPageSel.value : "10", 10) || 10,
  };

  function headerFor(key) {
    return headers.find(function (th) {
      var btn = th.querySelector("button[data-key]");
      return btn && btn.getAttribute("data-key") === key;
    });
  }

  function cellFor(row, key) {
    var th = headerFor(key);
    if (!th) return null;
    return row.cells[th.cellIndex] || null;
  }

  function sortValue(row, key) {
    var th = headerFor(key);
    if (!th) return "";
    var cell = row.cells[th.cellIndex];
    if (!cell) return "";
    var btn = th.querySelector("button[data-key]");
    var type = btn ? btn.getAttribute("data-type") : "text";
    var raw = cell.getAttribute("data-sort");
    if (raw === null) raw = cell.textContent.trim();
    if (type === "number") {
      var n = parseFloat(String(raw).replace(/[^0-9.\-]/g, ""));
      return isNaN(n) ? 0 : n;
    }
    return String(raw).toLowerCase();
  }

  function num(row, key) {
    var cell = cellFor(row, key);
    if (!cell) return 0;
    var raw = cell.getAttribute("data-sort");
    if (raw === null) raw = cell.textContent.trim();
    var n = parseFloat(String(raw).replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function utcISO(d) {
    return d.toISOString().slice(0, 10);
  }

  function inRange(row, range) {
    if (range === "all") return true;
    var iso = row.getAttribute("data-date") || "";
    var now = new Date();
    if (range === "last10") {
      var ts = Date.parse(iso);
      if (isNaN(ts)) return false;
      return ts >= now.getTime() - 10 * 60 * 1000;
    }
    if (range === "today") return iso.slice(0, 10) === utcISO(now);
    if (range === "yesterday") {
      var y = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      return iso.slice(0, 10) === utcISO(y);
    }
    if (range === "month") return iso.slice(0, 7) === utcISO(now).slice(0, 7);
    return true;
  }

  function fmtTime(seconds) {
    seconds = Math.round(seconds || 0);
    if (seconds < 60) return seconds + "s";
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    if (m < 60) return m + "m " + pad(s) + "s";
    var h = Math.floor(m / 60);
    return h + "h " + pad(m % 60) + "m";
  }

  function setTotal(name, text) {
    document.querySelectorAll('[data-total="' + name + '"]').forEach(function (el) {
      el.textContent = text;
    });
  }

  function updateTotals(rows) {
    var t = { time: 0, input: 0, output: 0, reasoning: 0, cache: 0, cost: 0 };
    rows.forEach(function (row) {
      t.time += num(row, "time");
      t.input += num(row, "input");
      t.output += num(row, "output");
      t.reasoning += num(row, "reasoning");
      t.cache += num(row, "cache");
      t.cost += num(row, "cost");
    });
    var generated = t.output + t.reasoning;
    var processed = t.input + t.output + t.reasoning + t.cache;
    setTotal("time", fmtTime(t.time) + " active");
    setTotal("input", t.input.toLocaleString("en-US"));
    setTotal("output", t.output.toLocaleString("en-US"));
    setTotal("reasoning", t.reasoning.toLocaleString("en-US"));
    setTotal("cache", t.cache.toLocaleString("en-US"));
    setTotal("generated", generated.toLocaleString("en-US"));
    setTotal("processed", processed.toLocaleString("en-US"));
    setTotal("cost", "$" + t.cost.toFixed(4));
    setTotal("total", "~" + (processed / 1e6).toFixed(1) + "M tokens");

    var label = RANGE_LABELS[state.range] || "All time";
    var statsLabel = document.getElementById("stats-range-label");
    if (statsLabel) statsLabel.textContent = label;
    var totalsLabel = document.getElementById("totals-range-label");
    if (totalsLabel) totalsLabel.textContent = label;
  }

  function compareRows(a, b) {
    var av = sortValue(a, state.key);
    var bv = sortValue(b, state.key);
    var cmp;
    if (typeof av === "number" && typeof bv === "number") {
      cmp = av - bv;
    } else {
      cmp = String(av).localeCompare(String(bv));
    }
    if (cmp === 0) {
      cmp = num(a, "num") - num(b, "num");
    }
    return state.dir === "desc" ? -cmp : cmp;
  }

  function render() {
    var filtered = allRows.filter(function (row) {
      return inRange(row, state.range);
    });
    var sorted = filtered.slice().sort(compareRows);
    var total = sorted.length;
    var pages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > pages) state.page = pages;
    if (state.page < 1) state.page = 1;

    var start = (state.page - 1) * state.perPage;
    var pageRows = sorted.slice(start, start + state.perPage);

    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    if (!pageRows.length) {
      var empty = document.createElement("tr");
      empty.className = "empty-row";
      var td = document.createElement("td");
      td.colSpan = headers.length;
      td.textContent = "🔍 No tasks in this date range (" + (RANGE_LABELS[state.range] || state.range) + ").";
      empty.appendChild(td);
      tbody.appendChild(empty);
    } else {
      pageRows.forEach(function (row) {
        tbody.appendChild(row);
      });
    }

    headers.forEach(function (th) {
      var btn = th.querySelector("button[data-key]");
      if (!btn) return;
      if (btn.getAttribute("data-key") === state.key) {
        th.setAttribute("aria-sort", state.dir === "asc" ? "ascending" : "descending");
      } else {
        th.removeAttribute("aria-sort");
      }
    });

    rangeBtns.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-range") === state.range ? "true" : "false");
    });

    if (info) info.textContent = "Page " + state.page + " of " + pages;
    if (count) {
      count.textContent =
        total + " task" + (total === 1 ? "" : "s") + " · showing " + (total ? start + 1 : 0) + "–" + (start + pageRows.length) + " of " + total;
    }
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= pages;

    updateTotals(filtered);
  }

  table.querySelectorAll("thead button.sort-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-key");
      if (state.key === key) {
        state.dir = state.dir === "asc" ? "desc" : "asc";
      } else {
        state.key = key;
        state.dir = btn.getAttribute("data-type") === "number" ? "desc" : "asc";
      }
      state.page = 1;
      render();
    });
  });

  rangeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.range = btn.getAttribute("data-range") || "all";
      state.page = 1;
      render();
    });
  });

  if (perPageSel) {
    perPageSel.addEventListener("change", function () {
      state.perPage = parseInt(perPageSel.value, 10) || 10;
      state.page = 1;
      render();
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      if (state.page > 1) {
        state.page--;
        render();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      state.page++;
      render();
    });
  }

  render();
})();

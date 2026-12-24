(function () {
  var table = document.getElementById("tasks-table");
  if (!table) return;

  var tbody = table.querySelector("tbody");
  var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
  var perPageSel = document.getElementById("tasks-per-page");
  var prevBtn = document.getElementById("tasks-prev");
  var nextBtn = document.getElementById("tasks-next");
  var info = document.getElementById("tasks-page-info");
  var count = document.getElementById("tasks-count");
  var headers = Array.prototype.slice.call(table.querySelectorAll("thead th"));

  var state = {
    key: "num",
    dir: "asc",
    page: 1,
    perPage: parseInt(perPageSel ? perPageSel.value : "10", 10) || 10,
  };

  function headerFor(key) {
    return headers.find(function (th) {
      var btn = th.querySelector("button[data-key]");
      return btn && btn.getAttribute("data-key") === key;
    });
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
      cmp = sortValue(a, "num") - sortValue(b, "num");
    }
    return state.dir === "desc" ? -cmp : cmp;
  }

  function render() {
    var sorted = rows.slice().sort(compareRows);
    var total = sorted.length;
    var pages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > pages) state.page = pages;
    if (state.page < 1) state.page = 1;

    var start = (state.page - 1) * state.perPage;
    var pageRows = sorted.slice(start, start + state.perPage);

    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    pageRows.forEach(function (row) {
      tbody.appendChild(row);
    });

    headers.forEach(function (th) {
      var btn = th.querySelector("button[data-key]");
      if (!btn) return;
      if (btn.getAttribute("data-key") === state.key) {
        th.setAttribute("aria-sort", state.dir === "asc" ? "ascending" : "descending");
      } else {
        th.removeAttribute("aria-sort");
      }
    });

    if (info) info.textContent = "Page " + state.page + " of " + pages;
    if (count) {
      count.textContent =
        total + " tasks · showing " + (total ? start + 1 : 0) + "–" + (start + pageRows.length) + " of " + total;
    }
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= pages;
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

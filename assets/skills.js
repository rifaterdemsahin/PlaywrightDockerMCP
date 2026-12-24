(function () {
  var modal = document.getElementById("skill-modal");
  if (!modal) return;
  var body = document.getElementById("skill-modal-body");
  var titleEl = document.getElementById("skill-modal-title");
  var downloadEl = document.getElementById("skill-modal-download");
  var closeEls = modal.querySelectorAll("[data-skill-close]");
  var lastFocus = null;

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (m, c) {
      codes.push(c);
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    s = escapeHtml(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/\u0000(\d+)\u0000/g, function (m, i) {
      return "<code>" + escapeHtml(codes[+i]) + "</code>";
    });
    return s;
  }

  function isTableSep(line) {
    return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
  }

  function splitRow(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) {
      return c.trim();
    });
  }

  function mdToHtml(md) {
    var lines = md.replace(/\r\n/g, "\n").split("\n");
    if (lines[0] && lines[0].trim() === "---") {
      for (var fm = 1; fm < lines.length; fm++) {
        if (lines[fm].trim() === "---") {
          lines = lines.slice(fm + 1);
          break;
        }
      }
    }
    var out = [];
    var i = 0;

    function listItemHtml(item) {
      var indent = item.indent || 0;
      var cls = indent > 0 ? ' class="nested"' : "";
      return "<li" + cls + ">" + inline(item.text) + "</li>";
    }

    while (i < lines.length) {
      var line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      var fence = line.match(/^(\s*)(`{3,}|~{3,})(.*)$/);
      if (fence) {
        var ticks = fence[2][0];
        var len = fence[2].length;
        var lang = fence[3].trim().replace(/^\w*$/, function (m) {
          return m;
        });
        var code = [];
        i++;
        while (i < lines.length) {
          var close = lines[i].match(/^\s*(`{3,}|~{3,})\s*$/);
          if (close && close[1][0] === ticks && close[1].length >= len) {
            i++;
            break;
          }
          code.push(lines[i]);
          i++;
        }
        var clsLang = lang ? ' class="language-' + escapeHtml(lang) + '"' : "";
        out.push("<pre><code" + clsLang + ">" + escapeHtml(code.join("\n")) + "</code></pre>");
        continue;
      }

      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var lvl = h[1].length;
        out.push("<h" + lvl + ">" + inline(h[2]) + "</h" + lvl + ">");
        i++;
        continue;
      }

      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        out.push("<hr>");
        i++;
        continue;
      }

      if (/^\s*>/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          q.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        out.push("<blockquote><p>" + q.map(inline).join("<br>") + "</p></blockquote>");
        continue;
      }

      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          var m1 = lines[i].match(/^(\s*)[-*+]\s+(.*)$/);
          ul.push({ indent: m1[1].length, text: m1[2] });
          i++;
        }
        out.push("<ul>" + ul.map(listItemHtml).join("") + "</ul>");
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          var m2 = lines[i].match(/^(\s*)\d+\.\s+(.*)$/);
          ol.push({ indent: m2[1].length, text: m2[2] });
          i++;
        }
        out.push("<ol>" + ol.map(listItemHtml).join("") + "</ol>");
        continue;
      }

      if (/\|/.test(line) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var head = splitRow(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /\|/.test(lines[i]) && lines[i].trim()) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var table = "<table><thead><tr>" +
          head.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") +
          "</tr></thead><tbody>" +
          rows.map(function (r) {
            return "<tr>" + r.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>";
          }).join("") +
          "</tbody></table>";
        out.push('<div class="table-wrap">' + table + "</div>");
        continue;
      }

      var para = [line.trim()];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,6})\s+/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^\s*>/.test(lines[i]) &&
        !/^(\s*)(`{3,}|~{3,})/.test(lines[i]) &&
        !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
      ) {
        if (/\|/.test(lines[i]) && i + 1 < lines.length && isTableSep(lines[i + 1])) break;
        para.push(lines[i].trim());
        i++;
      }
      out.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  function openModal() {
    modal.hidden = false;
    document.body.classList.add("modal-open");
    var closeBtn = modal.querySelector("[data-skill-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (location.hash && /^#skill-/.test(location.hash)) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function openSkill(id, title) {
    if (!id) return;
    var rawUrl = "skills/" + encodeURIComponent(id) + "/SKILL.md";
    var niceTitle = title || id;
    titleEl.textContent = "📄 " + niceTitle;
    body.innerHTML = '<p class="muted">⏳ Loading skill…</p>';
    downloadEl.href = rawUrl;
    downloadEl.setAttribute("download", id + "-SKILL.md");
    openModal();

    fetch(rawUrl, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (md) {
        body.innerHTML = mdToHtml(md);
        body.scrollTop = 0;
      })
      .catch(function (err) {
        body.innerHTML = '<p class="muted">⚠️ Could not load skill: ' + escapeHtml(String(err.message || err)) + "</p>";
      });
  }

  document.querySelectorAll("[data-skill]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      lastFocus = el;
      var id = el.getAttribute("data-skill");
      openSkill(id, el.getAttribute("data-skill-title") || id);
    });
  });

  closeEls.forEach(function (el) {
    el.addEventListener("click", closeModal);
  });

  modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  var hash = location.hash;
  if (hash && /^#skill-/.test(hash)) {
    var id = decodeURIComponent(hash.replace(/^#skill-/, ""));
    var trigger = document.querySelector('[data-skill="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    openSkill(id, trigger ? trigger.getAttribute("data-skill-title") : id);
  }
})();

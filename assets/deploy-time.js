(function () {
  var els = document.querySelectorAll("[data-deploy-time]");
  if (!els.length) return;

  function rel(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    if (s < 60) return s + "s";
    var m = Math.floor(s / 60);
    if (m < 60) return m + " minute" + (m === 1 ? "" : "s");
    var h = Math.floor(m / 60);
    if (h < 24) return h + " hour" + (h === 1 ? "" : "s");
    var d = Math.floor(h / 24);
    if (d < 30) return d + " day" + (d === 1 ? "" : "s");
    var mo = Math.floor(d / 30);
    return mo + " month" + (mo === 1 ? "" : "s");
  }

  var deployedAt = null;

  function render() {
    if (!deployedAt) return;
    var ago = rel(Date.now() - deployedAt.getTime());
    els.forEach(function (el) {
      el.textContent = "🚀 Deployed " + ago + " ago";
    });
  }

  fetch("deploy-info.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (info) {
      deployedAt = new Date(info.deployedAt);
      if (isNaN(deployedAt.getTime())) throw new Error("bad date");
      var when = deployedAt.toUTCString();
      els.forEach(function (el) {
        el.title = "Last deployed: " + when;
        el.setAttribute("data-deployed-at", deployedAt.toISOString());
      });
      render();
      setInterval(render, 30000);
    })
    .catch(function () {
      els.forEach(function (el) {
        el.textContent = "🚀 Local preview (not deployed)";
      });
    });
})();

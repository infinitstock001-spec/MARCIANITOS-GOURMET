(function () {
  "use strict";

  var PIN_KEY = "marcianitos-admin-pin";
  var $ = function (s) { return document.querySelector(s); };
  var loginView = $("#loginView");
  var dashView = $("#dashView");
  var loginError = $("#loginError");
  var playersBody = $("#playersBody");
  var searchInput = $("#searchInput");
  var sortSelect = $("#sortSelect");
  var lastUpdate = $("#lastUpdate");
  var pin = "";
  var data = { players: {}, updatedAt: null };
  var loading = false;

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getPin() { try { return sessionStorage.getItem(PIN_KEY) || ""; } catch (e) { return ""; } }
  function setPin(value) { try { sessionStorage.setItem(PIN_KEY, value); } catch (e) { /* ignore */ } }
  function clearPin() { try { sessionStorage.removeItem(PIN_KEY); } catch (e) { /* ignore */ } }

  function niceDate(value) {
    if (!value) return "—";
    var d = new Date(value);
    if (isNaN(d.getTime())) return "—";
    try { return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" }).format(d); }
    catch (e) { return d.toLocaleString(); }
  }

  function levelFor(points) {
    var cfg = window.STORE_CONFIG || {};
    var levels = (cfg.game && cfg.game.levels) || [];
    var current = levels[0] || { name: "Cadete cósmico" };
    levels.forEach(function (l) { if (points >= l.points) current = l; });
    return (current.emoji ? current.emoji + " " : "") + current.name;
  }

  function showError(message) {
    if (!loginError) return;
    loginError.textContent = message;
    loginError.hidden = false;
  }

  function showDash() {
    if (loginView) loginView.hidden = true;
    if (dashView) dashView.hidden = false;
  }

  function showLogin() {
    if (dashView) dashView.hidden = true;
    if (loginView) loginView.hidden = false;
  }

  function fetchAdmin(url) {
    return fetch(url, { headers: { "x-admin-pin": pin }, cache: "no-store" })
      .then(function (r) {
        if (r.status === 401) throw new Error("PIN incorrecto");
        if (!r.ok) throw new Error("No se pudo conectar con el servidor");
        return r;
      });
  }

  function load() {
    if (loading || !pin) return;
    loading = true;
    fetchAdmin("/api/admin/players").then(function (r) { return r.json(); })
      .then(function (payload) {
        data = payload && payload.players ? payload : { players: {}, updatedAt: null };
        showDash();
        render();
        if (lastUpdate) lastUpdate.textContent = "Actualizado: " + niceDate(new Date().toISOString()) + " · " + Object.keys(data.players).length + " jugadores";
      })
      .catch(function (err) {
        if (/PIN/.test(err.message)) {
          clearPin(); pin = ""; showLogin(); showError("PIN incorrecto. Probá de nuevo.");
        } else {
          showError("No se pudo conectar. Iniciá el servidor con INICIAR.bat y abrí http://localhost:3000/admin.html");
          showLogin();
        }
      })
      .then(function () { loading = false; });
  }

  function renderKpis(players) {
    var totalPoints = players.reduce(function (s, p) { return s + (Number(p.points) || 0); }, 0);
    var purchases = players.reduce(function (s, p) { return s + ((p.purchases || []).length); }, 0);
    var active = players.filter(function (p) { return (Number(p.points) || 0) > 0; }).length;
    var box = $("#kpis");
    if (!box) return;
    box.innerHTML = [
      ["Jugadores", players.length],
      ["Puntos totales", totalPoints],
      ["Compras registradas", purchases],
      ["Con puntos", active]
    ].map(function (k) {
      return '<article class="kpi"><small>' + k[0] + '</small><strong>' + k[1] + '</strong></article>';
    }).join("");
  }

  function purchasesHtml(p) {
    var list = p.purchases || [];
    if (!list.length) return '<span class="muted">Sin compras registradas</span>';
    return '<details><summary>Ver ' + list.length + (list.length === 1 ? " compra" : " compras") + '</summary>' +
      list.slice(0, 12).map(function (b) {
        return '<div class="purchase"><code>' + escapeHtml(b.code) + '</code><span>+' + escapeHtml(b.points) + ' pt</span>' +
          '<span>' + escapeHtml(niceDate(b.date)) + '</span><span>' + escapeHtml(b.items) + '</span></div>';
      }).join("") +
      (list.length > 12 ? '<small class="muted">Y ' + (list.length - 12) + ' compras más…</small>' : "") +
      '</details>';
  }

  function render() {
    var term = ((searchInput && searchInput.value) || "").trim().toLowerCase();
    var order = (sortSelect && sortSelect.value) || "points";
    var players = Object.keys(data.players || {}).map(function (id) { return data.players[id]; });

    players = players.filter(function (p) {
      if (!term) return true;
      var codes = (p.purchases || []).map(function (b) { return b.code; }).join(" ");
      return (p.name + " " + p.id + " " + codes).toLowerCase().indexOf(term) >= 0;
    });

    players.sort(function (a, b) {
      if (order === "name") return String(a.name || "").localeCompare(String(b.name || ""), "es");
      if (order === "recent") return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
      return (Number(b.points) || 0) - (Number(a.points) || 0);
    });

    renderKpis(Object.keys(data.players || {}).map(function (id) { return data.players[id]; }));

    if (!playersBody) return;
    if (!players.length) {
      playersBody.innerHTML = "";
      var empty = $("#adminEmpty");
      if (empty) empty.hidden = false;
      return;
    }
    var emptyEl = $("#adminEmpty");
    if (emptyEl) emptyEl.hidden = true;

    playersBody.innerHTML = players.map(function (p) {
      var points = Number(p.points) || 0;
      var last = (p.purchases || [])[0];
      return '<tr>' +
        '<td><strong>' + escapeHtml(p.name || "Sin nombre") + '</strong></td>' +
        '<td><code>' + escapeHtml(p.id) + '</code></td>' +
        '<td class="points-cell">' + points + '</td>' +
        '<td class="level-cell">' + escapeHtml(levelFor(points)) + '</td>' +
        '<td>' + (p.purchases || []).length + purchasesHtml(p) + '</td>' +
        '<td>' + escapeHtml(last ? niceDate(last.date) : "—") + '</td>' +
        '</tr>';
    }).join("");
  }

  var loginForm = $("#loginForm");
  if (loginForm) loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = $("#pinInput");
    pin = (input && input.value || "").trim();
    if (!pin) { showError("Ingresá el PIN."); return; }
    if (loginError) loginError.hidden = true;
    setPin(pin);
    load();
  });

  if (searchInput) searchInput.addEventListener("input", render);
  if (sortSelect) sortSelect.addEventListener("change", render);

  var refresh = $("#refreshBtn");
  if (refresh) refresh.addEventListener("click", load);

  var logout = $("#logoutBtn");
  if (logout) logout.addEventListener("click", function () {
    clearPin(); pin = ""; data = { players: {}, updatedAt: null };
    showLogin();
    var input = $("#pinInput");
    if (input) { input.value = ""; input.focus(); }
  });

  var exportBtn = $("#exportBtn");
  if (exportBtn) exportBtn.addEventListener("click", function () {
    fetchAdmin("/api/admin/export.csv").then(function (r) { return r.blob(); })
      .then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = "puntos-marcianitos.csv";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      })
      .catch(function (err) { showError(err.message); });
  });

  pin = getPin();
  if (pin) load(); else showLogin();
  setInterval(function () { if (pin && !dashView.hidden) load(); }, 20000);
})();

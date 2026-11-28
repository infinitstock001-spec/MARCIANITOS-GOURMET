/* ============================================================
   Servidor opcional y ligero (sin dependencias)
   - Sirve la tienda y el panel /admin.html
   - Guarda los puntos de TODOS los usuarios en data/points.json
   - Arrancá con: node server.js   (o doble clic en INICIAR.bat)
   ============================================================ */
"use strict";

var http = require("http");
var fs = require("fs");
var path = require("path");

var ROOT = __dirname;
var PORT = Number(process.env.PORT) || 3000;
var HOST = process.env.HOST || "0.0.0.0";
// Cambiá este PIN (o exportá ADMIN_PIN) antes de usar el panel en serio.
var ADMIN_PIN = process.env.ADMIN_PIN || "marcianitos";
var DATA_DIR = path.join(ROOT, "data");
var DATA_FILE = path.join(DATA_DIR, "points.json");

var MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json"
};

function emptyData() { return { version: 1, updatedAt: null, players: {} }; }

function loadData() {
  try {
    var parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.players) return emptyData();
    parsed.players = parsed.players && typeof parsed.players === "object" ? parsed.players : {};
    return parsed;
  } catch (e) { return emptyData(); }
}

function saveData(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  var tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

function clean(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max || 80);
}

function validPin(req, res) {
  var supplied = String(req.headers["x-admin-pin"] || "");
  var query = String((req.url.split("?")[1] || "").match(/(?:^|&)pin=([^&]+)/) || [])[1] || "";
  supplied = supplied || decodeURIComponent(query);
  return supplied === ADMIN_PIN;
}

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    var size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > 32768) { reject(new Error("Payload demasiado grande")); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", function () {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

function recordPlayer(payload) {
  var id = clean(payload.id, 40);
  if (!/^MARC-[A-Z0-9]{4,12}$/i.test(id)) throw new Error("ID de jugador inválido");

  var now = new Date().toISOString();
  var data = loadData();
  var player = data.players[id] || {
    id: id,
    name: "",
    points: 0,
    purchases: [],
    createdAt: now,
    updatedAt: now
  };

  var name = clean(payload.name, 24);
  if (name) player.name = name;

  var incomingPoints = Number(payload.points);
  if (isFinite(incomingPoints) && incomingPoints > player.points) player.points = Math.floor(incomingPoints);

  var code = clean(payload.code, 20).toUpperCase();
  if (code && !player.purchases.some(function (p) { return p.code === code; })) {
    player.purchases.unshift({
      code: code,
      date: clean(payload.date, 30) || now,
      items: clean(payload.items, 200) || "Pedido marciano",
      points: Math.max(1, Number(payload.gain) || 1)
    });
    player.purchases = player.purchases.slice(0, 100);
  }

  player.updatedAt = now;
  data.players[id] = player;
  data.updatedAt = now;
  saveData(data);
  return player;
}

function csvCell(value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; }

function exportCsv(data) {
  var rows = [["Jugador", "ID", "Puntos", "Compras", "Ultima compra", "Codigos"]];
  Object.keys(data.players).forEach(function (id) {
    var p = data.players[id];
    rows.push([
      p.name || "Sin nombre",
      p.id,
      p.points || 0,
      (p.purchases || []).length,
      p.updatedAt || "",
      (p.purchases || []).map(function (b) { return b.code; }).join(" / ")
    ]);
  });
  return "\uFEFF" + rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
}

function serveStatic(req, res, pathname) {
  var relative = decodeURIComponent(pathname === "/" ? "/index.html" : pathname).replace(/^\/+/, "");
  if (pathname === "/admin") relative = "admin.html";
  if (/^data(\/|$)/i.test(relative) || /(^|\/)server\.js$/i.test(relative)) {
    send(res, 403, { error: "Acceso denegado" });
    return;
  }

  var file = path.resolve(ROOT, relative);
  if (file !== ROOT && file.indexOf(ROOT + path.sep) !== 0) {
    send(res, 403, { error: "Acceso denegado" });
    return;
  }

  fs.readFile(file, function (err, content) {
    if (err) { send(res, 404, { error: "No encontrado" }); return; }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(content);
  });
}

var server = http.createServer(function (req, res) {
  var parsed = new URL(req.url, "http://localhost");
  var pathname = parsed.pathname;
  var method = req.method || "GET";

  if (pathname === "/api/health") { send(res, 200, { ok: true, time: new Date().toISOString() }); return; }

  if (pathname === "/api/players" && method === "POST") {
    readBody(req).then(function (payload) {
      send(res, 200, { ok: true, player: recordPlayer(payload) });
    }).catch(function (err) { send(res, 400, { error: err.message || "Datos inválidos" }); });
    return;
  }

  if (pathname.indexOf("/api/admin/") === 0) {
    if (!validPin(req, res)) { send(res, 401, { error: "PIN incorrecto" }); return; }
    var data = loadData();
    if (pathname === "/api/admin/players") { send(res, 200, data); return; }
    if (pathname === "/api/admin/export.csv") {
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="puntos-marcianitos.csv"',
        "Cache-Control": "no-store"
      });
      res.end(exportCsv(data));
      return;
    }
    send(res, 404, { error: "No encontrado" });
    return;
  }

  if (pathname.indexOf("/api/") === 0) { send(res, 404, { error: "No encontrado" }); return; }
  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, function () {
  console.log("Marcianitos Gourmet corriendo en http://localhost:" + PORT);
  console.log("Panel admin: http://localhost:" + PORT + "/admin.html");
  console.log("PIN por defecto: " + ADMIN_PIN + " (cambialo con ADMIN_PIN=... o en server.js)");
  console.log("Datos: " + DATA_FILE);
});

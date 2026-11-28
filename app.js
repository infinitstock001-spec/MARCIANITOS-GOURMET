(function () {
  "use strict";

  var cfg = window.STORE_CONFIG || {};
  var gameCfg = cfg.game || {};
  var products = Array.isArray(cfg.products) ? cfg.products : [];
  var byId = {};
  products.forEach(function (p) { if (p && p.id) byId[p.id] = p; });

  var CART_KEY = "marcianitos-gourmet-cart-v1";
  var GAME_KEY = "marcianitos-gourmet-game-v1";
  var CUSTOMER_KEY = "marcianitos-gourmet-customer-v1";

  var cart = loadCart();
  var game = loadGame();
  var customer = loadCustomer();
  var waMessages = {};
  var lastCheckout = 0;

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function digits(value) { return String(value || "").replace(/\D/g, ""); }

  function money(value) {
    if (value === null || value === undefined || value === "") return "A consultar";
    var number = Number(value);
    if (!isFinite(number)) return "A consultar";
    try {
      return new Intl.NumberFormat("es-AR", {
        style: "currency", currency: cfg.currency || "ARS", maximumFractionDigits: 0
      }).format(number);
    } catch (e) { return "$ " + number.toFixed(0); }
  }

  function dateKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function todayKey() { return dateKey(new Date()); }

  function randomCode(length) {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "";
    for (var i = 0; i < (length || 4); i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  /* ---------- Persistencia ---------- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      var parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
    } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  function loadCart() { return readJSON(CART_KEY, {}); }
  function saveCart() { writeJSON(CART_KEY, cart); }

  function defaultGame() {
    return { name: "", id: "", points: 0, history: [], rewarded: [], pending: null };
  }

  function loadGame() {
    var base = defaultGame();
    var parsed = readJSON(GAME_KEY, null);
    if (parsed) {
      base.name = String(parsed.name || "");
      base.id = String(parsed.id || "");
      base.points = Math.max(0, Number(parsed.points) || 0);
      base.history = Array.isArray(parsed.history) ? parsed.history : [];
      base.rewarded = Array.isArray(parsed.rewarded) ? parsed.rewarded : [];
      base.pending = parsed.pending && typeof parsed.pending === "object" ? parsed.pending : null;
    }
    return base;
  }

  function saveGame() { writeJSON(GAME_KEY, game); }

  function loadCustomer() {
    var parsed = readJSON(CUSTOMER_KEY, {});
    return {
      name: String(parsed.name || ""),
      address: String(parsed.address || ""),
      phone: String(parsed.phone || "")
    };
  }

  function saveCustomer() { writeJSON(CUSTOMER_KEY, customer); }

  /* ---------- Carrito y totales ---------- */
  function entries() {
    return Object.keys(cart).filter(function (id) {
      return byId[id] && Number(cart[id]) > 0;
    }).map(function (id) {
      return { product: byId[id], qty: Number(cart[id]) };
    });
  }

  function itemCount() {
    return entries().reduce(function (sum, e) { return sum + e.qty; }, 0);
  }

  function subtotal() {
    return entries().reduce(function (sum, e) {
      return sum + (typeof e.product.price === "number" ? e.product.price * e.qty : 0);
    }, 0);
  }

  function hasFee() { return typeof cfg.deliveryFee === "number" && isFinite(cfg.deliveryFee); }
  function finalTotal() { return subtotal() + (hasFee() ? cfg.deliveryFee : 0); }
  function deliveryLabel() { return hasFee() ? money(cfg.deliveryFee) : "A coordinar"; }
  function finalTotalLabel() { return money(finalTotal()); }

  function itemSummary() {
    return entries().map(function (e) { return e.qty + "x " + e.product.name; }).join(", ");
  }

  function accentFor(name) {
    var map = { lime: "var(--lime)", pink: "var(--pink)", sky: "var(--sky)", violet: "var(--violet)" };
    return map[name] || "var(--lime)";
  }

  /* ---------- Datos, links e imágenes ---------- */
  function waLink(text) {
    return "https://wa.me/" + digits(cfg.whatsapp) + "?text=" + encodeURIComponent(text);
  }

  function fillData() {
    var zone = (cfg.zones || []).join(", ") || "Fray Luis Beltrán, Mendoza";
    var hours = cfg.hours || "todo el día";
    var owner = cfg.owner || "equipo";
    var team = cfg.team || "el equipo Marcianitos";
    var madeWith = cfg.madeWith || "hechos con amor";
    var alias = cfg.paymentAlias || "";

    if (cfg.storeName) document.title = cfg.storeName + " | Frappés, marcianitos y 1 punto por compra";

    $$("[data-zone]").forEach(function (el) { el.textContent = zone; });
    $$("[data-hours]").forEach(function (el) { el.textContent = hours; });
    $$("[data-owner]").forEach(function (el) { el.textContent = team; });
    $$("[data-team]").forEach(function (el) { el.textContent = team; });
    $$("[data-made]").forEach(function (el) { el.textContent = madeWith; });
    $$("[data-alias]").forEach(function (el) { el.textContent = alias; });
    $$("[data-whatsapp-display]").forEach(function (el) { el.textContent = cfg.whatsappDisplay || digits(cfg.whatsapp); });

    var firstBy = function (fn) { return products.filter(fn)[0]; };
    var licuado = firstBy(function (p) { return p.category === "licuados"; });
    var crema = firstBy(function (p) { return /crema/i.test(p.name || ""); });
    var agua = firstBy(function (p) { return /agua/i.test(p.name || ""); });
    $$('[data-price="licuado"]').forEach(function (el) { el.textContent = licuado ? money(licuado.price) : "—"; });
    $$('[data-price="crema"]').forEach(function (el) { el.textContent = crema ? money(crema.price) : "—"; });
    $$('[data-price="agua"]').forEach(function (el) { el.textContent = agua ? money(agua.price) : "—"; });

    var year = $("#year");
    if (year) year.textContent = new Date().getFullYear();

    var payBtn = $("#payBtn");
    if (payBtn && cfg.paymentLink && /^https?:\/\//i.test(cfg.paymentLink)) {
      payBtn.textContent = "Ir a pagar con MercadoPago";
    }

    if (cfg.images) {
      $$("[data-image]").forEach(function (el) {
        var key = el.getAttribute("data-image");
        if (cfg.images[key]) el.src = cfg.images[key];
      });
      $$("[data-image-link]").forEach(function (el) {
        var key = el.getAttribute("data-image-link");
        if (cfg.images[key]) el.href = cfg.images[key];
      });
      var og = $('meta[property="og:image"]');
      if (og && cfg.images.menu) og.setAttribute("content", cfg.images.menu);
    }

    waMessages = {
      hola: "Hola " + owner + "! 👽 Quiero saber más sobre sus licuados y marcianitos gourmet.",
      sabores: "Hola " + owner + "! ¿Cuáles son los sabores disponibles hoy? 🍓",
      delivery: "Hola " + owner + "! ¿Hacen delivery en mi dirección dentro de " + zone + "?",
      pago: "Hola " + owner + "! ¿Me pasás el link de pago de MercadoPago? 🙌",
      puntos: "Hola " + owner + "! Quiero consultar mis puntos del juego."
    };
    $$("[data-wa]").forEach(function (link) {
      var key = link.getAttribute("data-wa");
      link.href = waLink(waMessages[key] || waMessages.hola);
    });
  }

  function fillCustomer() {
    var name = $("#customerName");
    var address = $("#customerAddress");
    var phone = $("#customerPhone");
    if (name) name.value = customer.name;
    if (address) address.value = customer.address;
    if (phone) phone.value = customer.phone;
  }

  /* ---------- Productos ---------- */
  function renderProducts() {
    var groups = [
      { selector: "#licuadosGrid", test: function (p) { return p.category === "licuados"; } },
      { selector: "#cremaGrid", test: function (p) { return p.category === "marcianitos" && p.line === "crema"; } },
      { selector: "#aguaGrid", test: function (p) { return p.category === "marcianitos" && p.line === "agua"; } },
      { selector: "#marcianitosGrid", test: function (p) { return p.category === "marcianitos"; } }
    ];

    groups.forEach(function (group) {
      var grid = $(group.selector);
      if (!grid) return;
      var list = products.filter(function (p) { return p && p.active !== false && group.test(p); });

      if (!list.length) {
        grid.innerHTML = '<p class="muted">Próximamente en la carta.</p>';
        return;
      }

      grid.innerHTML = list.map(function (p) {
        var featured = p.featured ? " is-featured" : "";
        var badgeText = p.badge || (p.category === "licuados" ? "Sabor" : "Gourmet");
        var badgeTone = p.badgeTone ? " badge-" + escapeHtml(p.badgeTone) : "";
        var media = p.image
          ? '<div class="product-media' + featured + '"><img src="' + escapeHtml(p.image) + '" alt="Frappé ' + escapeHtml(p.name) + '" width="600" height="600" loading="lazy"><span class="badge' + badgeTone + '">' + escapeHtml(badgeText) + '</span></div>'
          : '<div class="product-media product-media-emoji' + featured + '"><span class="product-emoji" aria-hidden="true">' + escapeHtml(p.emoji || "🛸") + '</span><span class="badge' + badgeTone + '">' + escapeHtml(badgeText) + '</span></div>';

        return '' +
          '<article class="product-card' + featured + '" style="--accent:' + accentFor(p.accent) + '">' +
            media +
            '<h3>' + escapeHtml(p.name) + '</h3>' +
            '<p>' + escapeHtml(p.description) + '</p>' +
            '<div class="product-bottom">' +
              '<span class="price">' + money(p.price) + '</span>' +
              '<button class="btn btn-add" type="button" data-add="' + escapeHtml(p.id) + '">Sumar <span aria-hidden="true">＋</span></button>' +
            '</div>' +
          '</article>';
      }).join("");
    });
  }

  /* ---------- Carrito (UI) ---------- */
  function renderCart() {
    var list = entries();
    var container = $("#cartItems");
    if (!container) return;

    if (!list.length) {
      container.innerHTML = '<div class="empty"><span aria-hidden="true">🛸</span>Tu carrito está vacío.<br>Sumá algo rico y armamos tu pedido.</div>';
    } else {
      container.innerHTML = list.map(function (e) {
        var p = e.product;
        var lineTotal = typeof p.price === "number" ? money(p.price * e.qty) : "A consultar";
        return '' +
          '<div class="cart-item">' +
            '<div>' +
              '<h4>' + escapeHtml(p.name) + '</h4>' +
              '<small>' + escapeHtml(lineTotal) + '</small>' +
              '<div class="qty">' +
                '<button type="button" data-dec="' + escapeHtml(p.id) + '" aria-label="Quitar uno de ' + escapeHtml(p.name) + '">−</button>' +
                '<strong>' + e.qty + '</strong>' +
                '<button type="button" data-inc="' + escapeHtml(p.id) + '" aria-label="Agregar uno de ' + escapeHtml(p.name) + '">＋</button>' +
              '</div>' +
            '</div>' +
            '<button class="remove-btn" type="button" data-remove="' + escapeHtml(p.id) + '">Quitar</button>' +
          '</div>';
      }).join("");
    }

    var count = itemCount();
    var finalLabel = finalTotalLabel();
    function setText(id, value) { var el = $("#" + id); if (el) el.textContent = value; }

    setText("cartCount", count);
    setText("mobileCartCount", count);
    setText("cartSubtotal", money(subtotal()));
    setText("cartDelivery", deliveryLabel());
    setText("cartTotal", finalLabel);
    setText("mobileCartTotal", finalLabel);

    var checkout = $("#checkoutBtn");
    if (checkout) checkout.disabled = list.length === 0;

    setText("cartNote", "Completá nombre y dirección para que podamos ubicarte. Te confirmamos pago y disponibilidad por WhatsApp.");
    setText("pointPreview", game.name
      ? "🎮 Este pedido suma " + (gameCfg.pointsPerPurchase || 1) + " punto para " + game.name + " cuando lo confirmes."
      : "🎮 Poné tu nombre en Juego para sumar " + (gameCfg.pointsPerPurchase || 1) + " punto con este pedido.");

    renderSuggestion();
  }

  function renderSuggestion() {
    var box = $("#cartSuggest");
    if (!box) return;
    var list = entries();
    if (!list.length) { box.hidden = true; return; }

    var hasLicuado = list.some(function (e) { return e.product.category === "licuados"; });
    var hasMarcianito = list.some(function (e) { return e.product.category === "marcianitos"; });
    var pick = null;
    if (!hasLicuado) {
      pick = products.filter(function (p) { return p.category === "licuados" && p.featured; })[0] ||
             products.filter(function (p) { return p.category === "licuados"; })[0];
    } else if (!hasMarcianito) {
      pick = products.filter(function (p) { return p.category === "marcianitos" && p.name === "Mantecol"; })[0] ||
             products.filter(function (p) { return p.category === "marcianitos"; })[0];
    }

    if (!pick) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<span>💡 ¿Lo probás con un <strong>' + escapeHtml(pick.name) + '</strong>?</span>' +
      '<button type="button" data-add="' + escapeHtml(pick.id) + '">Sumar ' + escapeHtml(money(pick.price)) + '</button>';
  }

  function changeQty(id, delta) {
    if (!byId[id]) return;
    var next = (Number(cart[id]) || 0) + delta;
    if (next <= 0) delete cart[id];
    else cart[id] = Math.min(next, 99);
    saveCart();
    renderCart();
    renderMission();
  }

  /* ---------- Juego ---------- */
  function currentLevel() {
    var levels = gameCfg.levels || [{ points: 0, name: "Cadete cósmico", emoji: "👽" }];
    var current = levels[0];
    levels.forEach(function (l) { if (game.points >= l.points) current = l; });
    return current;
  }

  function nextLevel() {
    return (gameCfg.levels || []).filter(function (l) { return l.points > game.points; })[0] || null;
  }

  function streakDays() {
    var seen = {};
    game.history.forEach(function (h) {
      var d = new Date(h.date);
      if (!isNaN(d.getTime())) seen[dateKey(d)] = true;
    });
    var cursor = new Date();
    if (!seen[dateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    var streak = 0;
    while (seen[dateKey(cursor)]) { streak++; cursor.setDate(cursor.getDate() - 1); }
    return streak;
  }

  function currentMission() {
    var missions = gameCfg.missions || [];
    if (!missions.length) return null;
    var key = todayKey();
    var hash = 0;
    for (var i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) % 100000;
    return missions[hash % missions.length];
  }

  function missionIsDone(mission) {
    if (!mission) return false;
    if (mission.productId) return (Number(cart[mission.productId]) || 0) >= (mission.minQty || 1);
    return itemCount() >= (mission.minQtyTotal || 1);
  }

  function renderMission() {
    var mission = currentMission();
    var text = $("#missionText");
    var hint = $("#missionHint");
    var status = $("#missionStatus");
    if (!mission) return;
    if (text) text.textContent = mission.text;
    if (hint) hint.textContent = mission.productId
      ? "Sumá ese producto a tu carrito y la misión se marca sola."
      : "Llegá a la cantidad indicada en tu carrito.";
    if (status) {
      var done = missionIsDone(mission);
      status.textContent = done ? "¡Misión cumplida! ✅" : "Pendiente";
      status.classList.toggle("is-done", done);
    }
  }

  function renderCollection() {
    var grid = $("#collectionGrid");
    if (!grid) return;
    var items = gameCfg.collection || [];
    grid.innerHTML = items.length ? items.map(function (item) {
      var unlocked = game.points >= item.points;
      return '' +
        '<div class="collectible' + (unlocked ? ' is-unlocked' : '') + '">' +
          '<span class="collectible-emoji">' + (unlocked ? escapeHtml(item.emoji) : "🔒") + '</span>' +
          '<span class="collectible-name">' + escapeHtml(item.name) + '</span>' +
          '<small>' + (unlocked ? "Desbloqueado" : item.points + " pts") + '</small>' +
        '</div>';
    }).join("") : '<p class="muted">Próximamente.</p>';
  }

  function renderHistory() {
    var list = $("#historyList");
    if (!list) return;
    if (!game.history.length) {
      list.innerHTML = '<p class="muted">Todavía no hay pedidos con puntos. ¡Hacé el primero! 🚀</p>';
      return;
    }
    list.innerHTML = game.history.slice(0, 6).map(function (h) {
      var d = new Date(h.date);
      var label = isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
      return '' +
        '<div class="history-item">' +
          '<span class="history-points">+' + escapeHtml(h.points || 1) + '</span>' +
          '<div><strong>' + escapeHtml(label) + ' · ' + escapeHtml(h.code || "PEDIDO") + '</strong>' +
          '<small>' + escapeHtml(h.items || "Pedido marciano") + '</small></div>' +
        '</div>';
    }).join("");
  }

  function renderAwardStrip() {
    var strip = $("#awardStrip");
    if (!strip) return;

    if (game.pending && game.pending.createdAt) {
      var age = Date.now() - new Date(game.pending.createdAt).getTime();
      if (!isFinite(age) || age > 7 * 24 * 60 * 60 * 1000) {
        game.pending = null;
        saveGame();
      }
    }

    if (!game.pending) { strip.hidden = true; return; }
    strip.hidden = false;
    var code = $("#awardCode");
    var hint = $("#awardHint");
    var btn = $("#awardBtn");
    if (code) code.textContent = "Pedido " + game.pending.code;
    if (hint) hint.textContent = game.name
      ? "Abrimos WhatsApp con tu pedido. Cuando lo envíes, confirmá para sumar tu punto."
      : "Registrate en Juego con tu nombre para poder acumular este punto.";
    if (btn) btn.textContent = game.name ? "Ya lo envié, sumar punto 👽" : "Registrarme para sumar";
  }

  function renderGame() {
    var card = $("#playerCard");
    var signup = $("#signupCard");
    var active = !!game.name;
    if (card) card.hidden = !active;
    if (signup) signup.hidden = active;

    if (active) {
      var level = currentLevel();
      var next = nextLevel();
      var points = game.points;

      function setText(id, value) { var el = $("#" + id); if (el) el.textContent = value; }
      setText("playerAvatar", level.emoji || "👽");
      setText("playerLevel", level.name || "Cadete cósmico");
      setText("playerName", game.name);
      setText("playerId", "Tu ID: " + game.id);
      setText("playerPoints", points);

      var streak = streakDays();
      setText("playerStreak", streak + (streak === 1 ? " día seguido" : " días seguidos"));

      var pct = 100;
      if (next) {
        var span = Math.max(1, next.points - level.points);
        pct = Math.max(0, Math.min(100, Math.round((points - level.points) / span * 100)));
        setText("progressText", "Te faltan " + (next.points - points) + " puntos para " + next.name);
      } else {
        setText("progressText", "¡Nivel máximo alcanzado!");
      }
      setText("progressPct", pct + "%");
      var bar = $("#progressBar");
      if (bar) bar.style.width = pct + "%";

      var reward = (gameCfg.rewards || []).filter(function (r) { return r.points > points; })[0];
      setText("nextReward", reward
        ? "🎁 " + reward.reward + " a los " + reward.points + " puntos (te faltan " + (reward.points - points) + ")"
        : "🎁 ¡Todos los premios desbloqueados! Consultanos por WhatsApp.");

      var pointsLink = $('[data-wa="puntos"]');
      if (pointsLink) {
        pointsLink.href = waLink("Hola! Soy " + game.name + " (ID " + game.id + "). Quiero consultar mis " + points + " puntos del juego 🎮");
      }

      renderCollection();
      renderHistory();
    }

    renderMission();
    renderAwardStrip();
  }

  function syncPlayer(payload) {
    if (!/^https?:$/.test(window.location.protocol) || typeof fetch !== "function") return;
    var status = $("#syncStatus");
    if (status) status.textContent = "Sincronizando puntos…";
    fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) throw new Error("No se pudo sincronizar");
      return response.json();
    }).then(function () {
      if (status) status.textContent = "Puntos sincronizados con el panel ✅";
    }).catch(function () {
      if (status) status.textContent = "Guardado acá · sin conexión con el panel";
    });
  }

  function startPlayer(name) {
    var clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 24);
    if (!clean) return;
    game.name = clean;
    game.id = "MARC-" + randomCode(4);
    saveGame();
    syncPlayer({ id: game.id, name: game.name, points: game.points, gain: 0 });
    renderGame();
    renderCart();
    toast("¡Bienvenido al equipo, " + clean + "! 🚀");
    var input = $("#playerNameInput");
    if (input) input.value = "";
  }

  function resetPlayer() {
    if (!window.confirm("¿Cambiar de jugador? Se borran tus puntos guardados en este dispositivo.")) return;
    game = defaultGame();
    saveGame();
    renderGame();
    renderCart();
    var input = $("#playerNameInput");
    if (input) input.focus();
    toast("Listo, poné tu nombre para volver a jugar 👽");
  }

  function launchConfetti() {
    var box = $("#confetti");
    if (!box) return;
    var colors = ["#c9ff4d", "#ff4d9d", "#54d7ff", "#b18cff", "#fff3d6"];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 36; i++) {
      var bit = document.createElement("span");
      bit.style.left = Math.random() * 100 + "vw";
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.4).toFixed(2) + "s";
      bit.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      frag.appendChild(bit);
    }
    box.appendChild(frag);
    setTimeout(function () { box.innerHTML = ""; }, 2600);
  }

  function awardPoint() {
    if (!game.name || !game.pending) return;
    var pending = game.pending;
    if (game.history.some(function (h) { return h.code === pending.code; })) {
      game.pending = null;
      saveGame();
      renderAwardStrip();
      toast("Ese pedido ya había sumado su punto.");
      return;
    }
    var gain = Math.max(1, Number(gameCfg.pointsPerPurchase) || 1);
    var awardedAt = new Date().toISOString();
    game.points += gain;
    game.history.unshift({
      code: pending.code,
      date: awardedAt,
      items: pending.items || "Pedido marciano",
      points: gain
    });
    game.history = game.history.slice(0, 12);
    game.pending = null;
    saveGame();
    syncPlayer({
      id: game.id,
      name: game.name,
      points: game.points,
      code: pending.code,
      date: awardedAt,
      items: pending.items || "Pedido marciano",
      gain: gain
    });
    renderGame();
    renderCart();
    launchConfetti();
    toast("¡+" + gain + " punto! Ahora sos " + currentLevel().name + " " + currentLevel().emoji);
  }

  /* ---------- Pedido ---------- */
  function buildMessage(code, playerLine) {
    var owner = cfg.owner || "equipo";
    var zone = (cfg.zones || []).join(", ") || "Fray Luis Beltrán, Mendoza";
    var lines = ["Hola " + owner + "! 👽 Quiero hacer este pedido:", ""];

    entries().forEach(function (e) {
      var p = e.product;
      lines.push("• " + e.qty + " x " + p.name + " — " + money(p.price) + " c/u");
    });

    lines.push("");
    lines.push("Nombre: " + customer.name);
    lines.push("Dirección: " + customer.address);
    if (customer.phone) lines.push("Teléfono: " + customer.phone);
    lines.push("Código de pedido: " + code);
    lines.push(playerLine);
    lines.push("Zona: " + zone);
    lines.push("Pedidos: " + (cfg.hours || "todo el día"));
    lines.push("");
    lines.push("Productos: " + money(subtotal()));
    lines.push("Delivery: " + deliveryLabel());
    lines.push("Total final estimado: " + finalTotalLabel() + (hasFee() ? "" : " (delivery a coordinar)"));
    lines.push("");
    lines.push("¿Me confirmás disponibilidad y la forma de pago?");
    return lines.join("\n");
  }

  function checkout() {
    if (!entries().length) return;
    var now = Date.now();
    if (now - lastCheckout < 1200) return;
    lastCheckout = now;

    var nameInput = $("#customerName");
    var addressInput = $("#customerAddress");
    var phoneInput = $("#customerPhone");
    customer.name = nameInput ? String(nameInput.value || "").trim().slice(0, 30) : "";
    customer.address = addressInput ? String(addressInput.value || "").trim().slice(0, 80) : "";
    customer.phone = phoneInput ? String(phoneInput.value || "").trim().slice(0, 24) : "";

    if (!customer.name) {
      toast("Poné tu nombre para identificar el pedido");
      if (nameInput) nameInput.focus();
      return;
    }
    if (!customer.address) {
      toast("Poné la dirección o una referencia para entregar");
      if (addressInput) addressInput.focus();
      return;
    }
    saveCustomer();

    var code = "FACU-" + randomCode(4);
    var gain = Math.max(1, Number(gameCfg.pointsPerPurchase) || 1);
    var playerLine = game.name
      ? "Jugador: " + game.name + " (ID " + game.id + ") · Puntos: " + game.points + " → " + (game.points + gain)
      : "Jugador: sin registrar (poné tu nombre en la sección Juego para sumar puntos)";

    game.pending = { code: code, items: itemSummary(), createdAt: new Date().toISOString() };
    saveGame();
    renderAwardStrip();
    openExternal(waLink(buildMessage(code, playerLine)));
    toast(game.name
      ? "Abrimos WhatsApp. Confirmá cuando envíes el pedido para sumar tu punto 🎮"
      : "Pedido listo. Registrate en Juego para acumular puntos.");
  }

  /* ---------- UI general ---------- */
  var drawer = $("#cartDrawer");
  var overlay = $(".cart-overlay");
  var lastFocus = null;

  function openCart() {
    if (!drawer || !overlay) return;
    lastFocus = document.activeElement;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    drawer.setAttribute("aria-modal", "true");
    overlay.classList.add("is-open");
    document.body.classList.add("no-scroll");
    setTimeout(function () {
      var first = $("#customerName");
      if (first) first.focus();
    }, 120);
  }

  function closeCart() {
    if (!drawer || !overlay) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    drawer.removeAttribute("aria-modal");
    overlay.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  var toastTimer;
  function toast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 3200);
  }

  function openExternal(url) {
    var win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error("No se pudo copiar"));
      } catch (e) { reject(e); }
    });
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("submit", function (event) {
    if (!event.target.closest || !event.target.closest("#playerForm")) return;
    event.preventDefault();
    startPlayer($("#playerNameInput") ? $("#playerNameInput").value : "");
  });

  document.addEventListener("input", function (event) {
    var t = event.target;
    if (!t || !t.id) return;
    if (t.id === "customerName") customer.name = t.value;
    if (t.id === "customerAddress") customer.address = t.value;
    if (t.id === "customerPhone") customer.phone = t.value;
    if (/^customer/.test(t.id)) saveCustomer();
  });

  document.addEventListener("click", function (event) {
    var target = event.target;

    var add = target.closest("[data-add]");
    if (add) {
      var product = byId[add.getAttribute("data-add")];
      changeQty(add.getAttribute("data-add"), 1);
      toast(product ? product.name + " sumado al pedido 🛸" : "Sumado al pedido");
      openCart();
      return;
    }

    var inc = target.closest("[data-inc]");
    if (inc) { changeQty(inc.getAttribute("data-inc"), 1); return; }
    var dec = target.closest("[data-dec]");
    if (dec) { changeQty(dec.getAttribute("data-dec"), -1); return; }

    var remove = target.closest("[data-remove]");
    if (remove) {
      delete cart[remove.getAttribute("data-remove")];
      saveCart();
      renderCart();
      renderMission();
      return;
    }

    if (target.closest("[data-open-cart]")) { openCart(); return; }
    if (target.closest("[data-close-cart]")) { closeCart(); return; }
    if (target.closest("#checkoutBtn")) { checkout(); return; }
    if (target.closest("#awardBtn")) {
      if (!game.name) {
        var input = $("#playerNameInput");
        if (input) input.focus();
        toast("Poné tu nombre en Juego para sumar el punto 👽");
      } else {
        awardPoint();
      }
      return;
    }
    if (target.closest("#copyId")) {
      copyText(game.id).then(function () { toast("ID copiado: " + game.id); })
        .catch(function () { toast("Tu ID es " + game.id); });
      return;
    }
    if (target.closest("#resetPlayer")) { resetPlayer(); return; }

    if (target.closest("#clearCart")) {
      if (window.confirm("¿Vaciar el carrito?")) {
        cart = {};
        saveCart();
        renderCart();
        renderMission();
        toast("Carrito vaciado");
      }
      return;
    }

    if (target.closest("#copyAlias")) {
      var alias = cfg.paymentAlias || "";
      copyText(alias).then(function () { toast("Alias copiado: " + alias); })
        .catch(function () { toast("Copiá el alias manualmente: " + alias); });
      return;
    }

    if (target.closest("#payBtn")) {
      if (cfg.paymentLink && /^https?:\/\//i.test(cfg.paymentLink)) openExternal(cfg.paymentLink);
      else openExternal(waLink(waMessages.pago || "Hola! ¿Me pasás el link de pago?"));
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeCart();
  });

  /* ---------- Init ---------- */
  function init() {
    fillData();
    fillCustomer();
    renderProducts();
    renderCart();
    renderGame();

    var backTop = $("#backTop");
    function updateBackTop() {
      if (backTop) backTop.classList.toggle("is-visible", window.scrollY > 500);
    }
    if (backTop) {
      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      window.addEventListener("scroll", updateBackTop, { passive: true });
      updateBackTop();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

(function () {
  "use strict";

  if (window.__SAGER_ETIQUETAS_DEBUG_SIMILARES__) return;
  window.__SAGER_ETIQUETAS_DEBUG_SIMILARES__ = true;

  var API = "https://sager-etiquetas.santy25820.workers.dev";
  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var BASE = scriptUrl.indexOf("/diagnosticos/") !== -1 ? scriptUrl.slice(0, scriptUrl.indexOf("/diagnosticos/") + 1) : "";
  var products = Object.create(null);
  var agotados = Object.create(null);
  var catalogReady = false;
  var skuFallbackPromises = Object.create(null);
  var skuFallbackMonths = Object.create(null);
  var skuFallbackQueue = [];
  var activeSkuFallbackRequests = 0;
  var MAX_SKU_FALLBACK_REQUESTS = 4;
  var MONTHS = [
    "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
    "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"
  ];

  function normalizePath(value) {
    try {
      var url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin) return null;
      return url.pathname.replace(/\/+$/, "") + "/";
    } catch (error) {
      return null;
    }
  }

  function currentMonthIndex() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());
    var year = Number(parts.find(function (part) { return part.type === "year"; }).value);
    var month = Number(parts.find(function (part) { return part.type === "month"; }).value);
    return year * 12 + month - 1;
  }

  function labelForMonth(value) {
    var match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
    if (!match) return null;
    var monthIndex = Number(match[1]) * 12 + Number(match[2]) - 1;
    var difference = currentMonthIndex() - monthIndex;
    if (difference < 0) return "PREVENTA · " + MONTHS[Number(match[2]) - 1] + " " + match[1];
    return difference <= 1 ? "NOVEDAD" : null;
  }

  function labelForProduct(product, fallbackMonth, path) {
    if (agotados[path]) return { text: "AGOTADO TEMPORALMENTE", type: "agotado" };
    if (product && product.needsReview) return null;
    if (product && product.retirement && product.retirement.detected) {
      return { text: "PRÓXIMA RETIRADA", type: "retirada" };
    }
    var month = product && product.launchMonth ? product.launchMonth : fallbackMonth;
    var text = labelForMonth(month);
    if (!text) return null;
    return { text: text, type: text.indexOf("PREVENTA") === 0 ? "preventa" : "novedad" };
  }

  function skuFallbackMonth() {
    var sku = document.querySelector(".js-product-sku");
    var value = sku ? sku.textContent.trim() : "";
    var match = /^SAGER-LANZAMIENTO:(\d{4}-(?:0[1-9]|1[0-2]))$/.exec(value);
    return match ? match[1] : null;
  }

  function paint(container, label, placement) {
    if (placement === "card") { var debugCard = container && container.closest(".js-item-product"); var debugLink = debugCard && debugCard.querySelector('a[href*="/productos/"]'); if (debugLink && debugLink.href.indexOf("21605") !== -1) console.log("[SAGER SIMILARES DIAG]", { etapa: "paint", label: label, containerEncontrado: !!container }); return; }
    if (!container) return;
    var old = container.querySelector(":scope > .sager-product-label");
    if (!label) {
      if (old) old.remove();
      return;
    }
    if (!old) {
      old = document.createElement("span");
      container.appendChild(old);
    }
    var className = "sager-product-label sager-product-label--" + placement +
      " sager-product-label--" + label.type;
    if (old.className !== className) old.className = className;
    if (old.textContent !== label.text) old.textContent = label.text;
    if (old.getAttribute("aria-label") !== label.text) {
      old.setAttribute("aria-label", label.text);
    }
  }

  function applyProductPage() {
    if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
    var path = normalizePath(window.location.pathname);
    if (!path) return;
    var product = products[path] || null;
    var fallback = product && product.needsReview ? null : skuFallbackMonth();
    var label = labelForProduct(product, fallback, path);
    var price = document.querySelector(".js-price-container.mb-4.mb-md-3");
    paint(price, label, "price");
    var sku = document.querySelector(".js-product-sku");
    if (sku) {
      // Ocultar también el renglón completo para que no quede visible el texto "SKU:".
      var skuRow = sku.closest(".font-smallest.opacity-60.mb-3.text-center.text-md-left");
      if (skuRow && skuRow.hidden !== !!label) skuRow.hidden = !!label;
      if (sku.hidden !== !!label) sku.hidden = !!label;
    }
  }

  function applyCard(card) {
    if (!card || !card.matches || !card.matches(".js-item-product")) return;
    var link = card.querySelector('a.js-product-item-image-link-private[href*="/productos/"], a[href*="/productos/"]');
    if (!link) return;
    var path = normalizePath(link.href);
    if (!path || path.indexOf("21605") === -1) return;
    var image = link.querySelector("img");
    var container = image && image.closest(
      ".js-product-item-image-container-private, .product-item-image-container, .item-image, .item-image-slider"
    );
    if (!container || !card.contains(container)) return;
    var product = products[path] || null;
    var hasSkuFallback = Object.prototype.hasOwnProperty.call(skuFallbackMonths, path);
    var fallbackMonth = hasSkuFallback ? skuFallbackMonths[path] : null;
    var label = labelForProduct(product, fallbackMonth, path);
    if (path.indexOf("21605") !== -1) console.log("[SAGER SIMILARES DIAG]", { etapa: "applyCard", path: path, product: product, catalogReady: catalogReady, agotado: !!agotados[path], fallbackMonth: fallbackMonth, label: label, container: container });
    if (getComputedStyle(container).position === "static") container.style.position = "relative";
    paint(container, label, "card");

    // Respaldo manual: si el Worker no aporta etiqueta ni conflicto, leer el SKU especial
    // de la ficha pública para que la misma etiqueta aparezca también en las tarjetas.
    var hasWorkerDecision = product && (
      product.needsReview ||
      product.launchMonth ||
      (product.retirement && product.retirement.detected)
    );
    if (!catalogReady || agotados[path] || label || hasWorkerDecision || hasSkuFallback) return;
    fetchSkuFallbackMonth(path).then(function (fallbackMonth) {
      if (!card.isConnected || !container.isConnected) return;
      var currentProduct = products[path] || null;
      var currentLabel = labelForProduct(currentProduct, fallbackMonth, path);
      paint(container, currentLabel, "card");
    });
  }

  function fetchSkuFallbackMonth(path) {
    if (Object.prototype.hasOwnProperty.call(skuFallbackMonths, path)) {
      return Promise.resolve(skuFallbackMonths[path]);
    }
    if (skuFallbackPromises[path]) return skuFallbackPromises[path];

    skuFallbackPromises[path] = new Promise(function (resolve) {
      skuFallbackQueue.push({
        path: path,
        resolve: function (value) {
          skuFallbackMonths[path] = value;
          resolve(value);
        }
      });
      drainSkuFallbackQueue();
    });
    return skuFallbackPromises[path];
  }

  function drainSkuFallbackQueue() {
    while (activeSkuFallbackRequests < MAX_SKU_FALLBACK_REQUESTS && skuFallbackQueue.length) {
      (function (task) {
        activeSkuFallbackRequests += 1;
        fetch(task.path, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-cache"
        }).then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.text();
        }).then(function (html) {
          var page = new DOMParser().parseFromString(html, "text/html");
          var sku = page.querySelector(".js-product-sku");
          var value = sku ? sku.textContent.trim() : "";
          var match = /^SAGER-LANZAMIENTO:(\d{4}-(?:0[1-9]|1[0-2]))$/.exec(value);
          task.resolve(match ? match[1] : null);
        }).catch(function (error) {
          console.warn("SAGER | No se pudo leer el SKU de respaldo de " + task.path, error);
          task.resolve(null);
        }).finally(function () {
          delete skuFallbackPromises[task.path];
          activeSkuFallbackRequests -= 1;
          drainSkuFallbackQueue();
        });
      })(skuFallbackQueue.shift());
    }
  }

  function applyWithin(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches(".js-item-product")) applyCard(root);
    if (root.closest && root.closest(".js-item-product")) applyCard(root.closest(".js-item-product"));
    root.querySelectorAll(".js-item-product").forEach(applyCard);
    applyProductPage();
  }

  function loadCatalog() {
    return fetch(API + "/catalog.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (catalog) {
      products = catalog && catalog.products && typeof catalog.products === "object"
        ? catalog.products
        : Object.create(null);
    });
  }

  function loadAgotados() {
    if (!BASE) return Promise.resolve();
    return fetch(BASE + "productos/agotados.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      (data && Array.isArray(data.urls) ? data.urls : []).forEach(function (url) {
        var path = normalizePath(url);
        if (path) agotados[path] = true;
      });
    });
  }

  function start() {
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) applyWithin(node);
        });
      });
    });
    if (document.body) observer.observe(document.body, { childList: true, subtree: true });

    Promise.allSettled([loadCatalog(), loadAgotados()]).then(function (results) {
      if (results[0].status === "rejected") {
        console.warn("SAGER | No se pudo consultar el catálogo de etiquetas.", results[0].reason);
      }
      if (results[1].status === "rejected") {
        console.warn("SAGER | No se pudo consultar la lista de agotados.", results[1].reason);
      }
      catalogReady = true;
      console.log("[SAGER SIMILARES DIAG]", { etapa: "catalogoListo", catalogReady: catalogReady, productos: Object.keys(products).length, agotados: Object.keys(agotados).length });
      applyWithin(document);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
(function () {
  "use strict";

  if (window.__SAGER_PRODUCTOS_MODULE__) return;
  window.__SAGER_PRODUCTOS_MODULE__ = true;

  var API = window.SAGER_CATALOGO_API || "";
  var CACHE = null;
  var CACHE_PROMISE = null;
  var MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];

  function currentMonthKey() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());
    var year = parts.find(function (p) { return p.type === "year"; }).value;
    var month = parts.find(function (p) { return p.type === "month"; }).value;
    return Number(year) * 12 + Number(month) - 1;
  }

  function monthKey(value) {
    var match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
    return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
  }

  function labelFor(launchMonth) {
    var launch = monthKey(launchMonth);
    if (launch === null) return null;

    var now = currentMonthKey();
    var diff = now - launch;

    if (diff < 0) {
      var year = Math.floor(launch / 12);
      var month = launch % 12;
      return "PREVENTA · " + MONTHS[month].toUpperCase() + " " + year;
    }

    if (diff <= 1) return "NOVEDAD";
    return null;
  }

  function getPathKey(url) {
    try {
      var parsed = new URL(url, window.location.origin);
      if (parsed.origin !== window.location.origin) return null;
      return parsed.pathname.replace(/\/+$/, "") + "/";
    } catch (e) {
      return null;
    }
  }

  function productCode(path) {
    if (!path) return null;
    var segment = String(path).split("/").filter(Boolean).pop() || "";
    var matches = segment.match(/\d{4,8}/g);
    return matches && matches.length ? matches[matches.length - 1] : null;
  }

  function findCatalogProduct(products, path, codeIndex) {
    if (!products || !path) return null;
    if (products[path]) return products[path];

    var code = productCode(path);
    return code && codeIndex[code] ? codeIndex[code] : null;
  }

  function buildProductCodeIndex(products) {
    var index = Object.create(null);
    Object.keys(products || {}).forEach(function (path) {
      var code = productCode(path);
      if (code && products[path] && products[path].launchMonth) {
        index[code] = products[path];
      }
    });
    return index;
  }

  function fetchCatalog() {
    if (!API) return Promise.resolve(null);
    if (CACHE) return Promise.resolve(CACHE);
    if (CACHE_PROMISE) return CACHE_PROMISE;

    CACHE_PROMISE = fetch(API.replace(/\/$/, "") + "/catalog.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      CACHE = data && data.products && typeof data.products === "object"
        ? data.products
        : {};
      return CACHE;
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar el catálogo de etiquetas.", error);
      return null;
    }).finally(function () {
      CACHE_PROMISE = null;
    });

    return CACHE_PROMISE;
  }

  function launchMonthFromCurrentProduct() {
    var html = document.documentElement ? document.documentElement.innerHTML : "";
    var match = /<!--\s*SAGER_LANZAMIENTO:(\d{4}-\d{2})\s*-->/.exec(html);
    return match ? match[1] : null;
  }

  function applyLabel(container, launchMonth, placement) {
    if (!container) return;
    var label = labelFor(launchMonth);
    var old = container.querySelector(":scope > .sager-product-label");
    if (!label) {
      if (old) old.remove();
      return;
    }
    if (!old) {
      old = document.createElement("span");
      old.className = "sager-product-label sager-product-label--" + placement;
      old.setAttribute("aria-label", label);
      container.appendChild(old);
    }
    if (old.textContent !== label) old.textContent = label;
    var className = "sager-product-label sager-product-label--" + placement;
    if (old.className !== className) old.className = className;
    if (old.getAttribute("aria-label") !== label) old.setAttribute("aria-label", label);
  }

  function applyAvailabilityNotice() {
    var stock = document.querySelector(
      ".js-product-quantity-container .font-smallest.py-2.text-center"
    );
    if (!stock) return;
    if (stock.dataset.sagerImportNotice === "true") return;

    stock.textContent = "ENVÍO DE 7 A 15 DÍAS";
    stock.classList.add("sager-import-notice");
    stock.dataset.sagerImportNotice = "true";
  }

  function applyProductPage(products) {
    if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;

    applyAvailabilityNotice();

    var path = getPathKey(window.location.pathname);
    var product = products && path ? products[path] : null;
    var launchMonth = product && product.launchMonth
      ? product.launchMonth
      : launchMonthFromCurrentProduct();

    var price = document.querySelector(".js-price-container.mb-4.mb-md-3");
    if (price && launchMonth) {
      applyLabel(price, launchMonth, "price");
    }
  }

  function applyCategoryCards(products) {
    if (!products) return;

    var codeIndex = buildProductCodeIndex(products);

    document.querySelectorAll(".js-item-product[data-product-id]").forEach(function (card) {
      var link = card.querySelector("a.js-product-item-image-link-private[href*='/productos/'], a.item-link[href*='/productos/'], a[href*='/productos/']");
      if (!link) return;

      var path = getPathKey(link.href);
      var product = findCatalogProduct(products, path, codeIndex);
      if (!product || !product.launchMonth) {
        var existing = card.querySelector(".sager-product-label");
        if (existing) existing.remove();
        return;
      }

      var slot = card.querySelector('[data-nubesdk-slot="product_grid_item_image_top_left"]');
      if (!slot) return;

      var label = labelFor(product.launchMonth);
      var existingLabel = slot.querySelector(":scope > .sager-product-label");

      if (!label) {
        if (existingLabel) existingLabel.remove();
        return;
      }

      if (!existingLabel) {
        existingLabel = document.createElement("span");
        existingLabel.className = "sager-product-label sager-product-label--card";
        slot.appendChild(existingLabel);
      }

      if (existingLabel.textContent !== label) {
        existingLabel.textContent = label;
      }
      if (existingLabel.getAttribute("aria-label") !== label) {
        existingLabel.setAttribute("aria-label", label);
      }
    });
  }

  function render() {
    applyAvailabilityNotice();
    fetchCatalog().then(function (products) {
      applyProductPage(products);
      applyCategoryCards(products);
    });
  }

  function start() {
    render();
    var observer = new MutationObserver(function () {
      applyAvailabilityNotice();
      if (CACHE) {
        applyProductPage(CACHE);
        applyCategoryCards(CACHE);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

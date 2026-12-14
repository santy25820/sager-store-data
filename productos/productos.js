(function () {
  "use strict";

  if (window.__SAGER_PRODUCTOS_MODULE__) return;
  window.__SAGER_PRODUCTOS_MODULE__ = true;

  var isProductPage = /^\/productos\/[^/]+\/?$/.test(window.location.pathname);
  var CACHE = null;
  var CACHE_PROMISE = null;
  var CODE_INDEX = null;
  var MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];

  function hasProductLinks(root) {
    if (!root || !root.querySelector) return false;
    return !!root.querySelector('a[href*="/productos/"]');
  }

  // No iniciar el catálogo en páginas que no contienen productos.
  if (!isProductPage && !hasProductLinks(document)) return;

  var API = window.SAGER_CATALOGO_API || "";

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

    var diff = currentMonthKey() - launch;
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

  function findCatalogProduct(products, path) {
    if (!products || !path) return null;
    if (products[path]) return products[path];
    var code = productCode(path);
    return code && CODE_INDEX && CODE_INDEX[code] ? CODE_INDEX[code] : null;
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
      CODE_INDEX = buildProductCodeIndex(CACHE);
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
      container.appendChild(old);
    }

    if (old.textContent !== label) old.textContent = label;
    var className = "sager-product-label sager-product-label--" + placement;
    if (old.className !== className) old.className = className;
    if (old.getAttribute("aria-label") !== label) {
      old.setAttribute("aria-label", label);
    }
  }

  function applyAvailabilityNotice() {
    var stock = document.querySelector(
      ".js-product-quantity-container .font-smallest.py-2.text-center"
    );
    if (!stock || stock.dataset.sagerImportNotice === "true") return;

    stock.textContent = "ENVÍO DE 7 A 15 DÍAS";
    stock.classList.add("sager-import-notice");
    stock.dataset.sagerImportNotice = "true";
  }

  function applyProductPage(products) {
    if (!isProductPage) return;

    applyAvailabilityNotice();

    var path = getPathKey(window.location.pathname);
    var product = products && path ? products[path] : null;
    var launchMonth = product && product.launchMonth
      ? product.launchMonth
      : launchMonthFromCurrentProduct();

    var price = document.querySelector(".js-price-container.mb-4.mb-md-3");
    if (price && launchMonth) applyLabel(price, launchMonth, "price");
  }

  function applyCard(card, products) {
    if (!card || !card.matches || !card.matches('a[href*="/productos/"]')) return;
    if (card.closest(".js-cart, .cart, #cart-drawer, .cart-drawer, .js-cart-widget")) return;

    var path = getPathKey(card.href);
    var product = findCatalogProduct(products, path);
    if (!product || !product.launchMonth) return;

    var image = card.querySelector("img");
    if (!image) return;

    // En Morelia, el enlace de la imagen está dentro del carrusel,
    // pero el contenedor visual de la imagen es hermano/ancestro del enlace.
    // Validar contra la tarjeta completa, no contra el <a>, para no terminar
    // insertando el <span> dentro del elemento <img> (elemento void).
    var productItem = card.closest(
      ".js-product-item-private, .product-item, .js-product-container, .js-item-product"
    ) || card;

    // Buscar únicamente contenedores reales. "product-item-image" es una
    // clase que Morelia aplica al propio IMG, por lo que no debe incluirse aquí.
    var container = image.closest(
      ".js-product-item-image-container-private, .product-item-image-container, .item-image, .item-image-slider"
    );

    if (
      !container ||
      container.tagName === "IMG" ||
      !container.contains(image) ||
      !productItem.contains(container)
    ) {
      return;
    }

    // Retirar etiquetas antiguas que una versión anterior haya insertado
    // dentro del IMG o en otro nodo incorrecto, para no dejar duplicados.
    productItem.querySelectorAll(".sager-product-label--card").forEach(function (existing) {
      if (existing.parentElement !== container) existing.remove();
    });

    if (getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }
    applyLabel(container, product.launchMonth, "card");
  }

  function applyCardsIn(root, products) {
    if (!root || !products || !root.querySelectorAll) return;

    if (root.matches && root.matches('a[href*="/productos/"]')) {
      applyCard(root, products);
    }

    root.querySelectorAll('a[href*="/productos/"]').forEach(function (card) {
      applyCard(card, products);
    });
  }

  function start() {
    applyAvailabilityNotice();

    // Observar solo nodos añadidos: no volver a recorrer todas las tarjetas
    // ante cambios de texto, atributos o elementos ajenos al catálogo.
    var observer = new MutationObserver(function (mutations) {
      if (!CACHE) return;

      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) applyCardsIn(node, CACHE);
        });
      });

      if (isProductPage) applyAvailabilityNotice();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    fetchCatalog().then(function (products) {
      if (!products) {
        applyProductPage(null);
        return;
      }
      applyProductPage(products);
      applyCardsIn(document, products);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

(function () {
  "use strict";

  if (window.__SAGER_PRODUCTOS_MODULE__) return;
  window.__SAGER_PRODUCTOS_MODULE__ = true;

  var isProductPage = /^\/productos\/[^/]+\/?$/.test(window.location.pathname);
  var CACHE = null;
  var CACHE_PROMISE = null;
  var CODE_INDEX = null;
  var AGOTADOS = Object.create(null);
  var AGOTADOS_READY = false;
  var moduleScriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var ASSET_BASE = moduleScriptUrl.slice(0, moduleScriptUrl.lastIndexOf("productos/"));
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

  function normalizeProductPath(value) {
    try {
      return new URL(value, window.location.origin).pathname.replace(/\/+$/, "") + "/";
    } catch (e) {
      return null;
    }
  }

  function fetchAgotados() {
    if (!ASSET_BASE) return Promise.resolve();
    return fetch(ASSET_BASE + "productos/agotados.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-store"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      var urls = data && Array.isArray(data.urls) ? data.urls : [];
      AGOTADOS = Object.create(null);
      urls.forEach(function (url) {
        var path = normalizeProductPath(url);
        if (path) AGOTADOS[path] = true;
      });
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar la lista de productos agotados.", error);
    }).finally(function () {
      AGOTADOS_READY = true;
    });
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

  function applyLabel(container, launchMonth, placement, temporarilyOut) {
    if (!container) return;
    var label = temporarilyOut ? "AGOTADO TEMPORALMENTE" : labelFor(launchMonth);
    var statusClass = temporarilyOut
      ? "sager-product-label--agotado"
      : (label && label.indexOf("PREVENTA") === 0
        ? "sager-product-label--preventa"
        : "sager-product-label--novedad");
    var old = container.querySelector(":scope > .sager-product-label");

    if (!label) {
      if (old) old.remove();
      return;
    }

    if (!old) {
      old = document.createElement("span");
      old.className = "sager-product-label sager-product-label--" + placement + " " + statusClass;
    }

    // En Ipanema, la etiqueta de la ficha va junto al precio y antes
    // del indicador de descuento, si está presente.
    if (placement === "price") {
      var offerLabel = container.querySelector(":scope > .js-offer-label");
      if (offerLabel) {
        if (old.parentElement !== container || old.nextElementSibling !== offerLabel) {
          container.insertBefore(old, offerLabel);
        }
      } else if (old.parentElement !== container) {
        container.appendChild(old);
      }
    } else if (old.parentElement !== container) {
      container.appendChild(old);
    }

    if (old.textContent !== label) old.textContent = label;
    var className = "sager-product-label sager-product-label--" + placement + " " + statusClass;
    if (old.className !== className) old.className = className;
    if (old.getAttribute("aria-label") !== label) {
      old.setAttribute("aria-label", label);
    }
  }

  function applyAvailabilityNotice() {
    var quantityContainer = document.querySelector(".form-quantity-container");
    if (!quantityContainer) return;

    var stock = quantityContainer.querySelector(".product-quantity-stock");
    if (!stock) return;

    var notice = quantityContainer.querySelector(":scope > .sager-product-import-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "sager-import-notice sager-product-import-notice";
      notice.textContent = "ENVÍO DE 7 A 15 DÍAS";
      stock.insertAdjacentElement("afterend", notice);
    }
  }

  function applyProductPage(products) {
    if (!isProductPage) return;

    applyAvailabilityNotice();

    var path = getPathKey(window.location.pathname);
    var product = products && path ? products[path] : null;
    var launchMonth = product && product.launchMonth
      ? product.launchMonth
      : launchMonthFromCurrentProduct();

    var price = document.querySelector(".product-price-row");
    var temporarilyOut = !!(path && AGOTADOS[path]);
    if (price) applyLabel(price, launchMonth, "price", temporarilyOut);
  }

  function applyCard(productItem, products) {
    if (!productItem || !productItem.querySelector) return;
    if (productItem.closest(".js-cart, .cart, #cart-drawer, .cart-drawer, .js-cart-widget")) return;

    var cardLink = productItem.matches && productItem.matches('a[href*="/productos/"]')
      ? productItem
      : productItem.querySelector('a[href*="/productos/"]');
    if (!cardLink) return;

    var path = getPathKey(cardLink.href);
    var product = findCatalogProduct(products, path);
    var temporarilyOut = !!(path && AGOTADOS[path]);

    // El aviso vive en el contenedor de acciones, inmediatamente antes
    // del botón nativo. No se modifica el formulario ni su comportamiento.
    var submitContainer = productItem.querySelector(".js-item-submit-container.item-submit-container");
    var buyButton = submitContainer && submitContainer.querySelector(
      'input[data-component="product-list-item.add-to-cart"], button[data-component="product-list-item.add-to-cart"]'
    );
    if (submitContainer && buyButton) {
      var notice = submitContainer.querySelector(":scope > .sager-card-import-notice");
      if (!notice) {
        notice = document.createElement("div");
        notice.className = "sager-import-notice sager-card-import-notice";
        notice.textContent = "ENVÍO DE 7 A 15 DÍAS";
        buyButton.insertAdjacentElement("beforebegin", notice);
      }
    }

    // La etiqueta se ancla al contenedor estable de imagen, no al enlace
    // ni a una diapositiva del carrusel, por lo que no se mueve al deslizar.
    var imageContainer = productItem.querySelector(".js-product-item-image-container-private");
    if (!imageContainer) return;

    if (getComputedStyle(imageContainer).position === "static") {
      imageContainer.style.position = "relative";
    }

    if (product && product.launchMonth) {
      applyLabel(imageContainer, product.launchMonth, "card", temporarilyOut);
    } else {
      applyLabel(imageContainer, null, "card", temporarilyOut);
    }
  }

  function applyCardsIn(root, products) {
    if (!root || !root.querySelectorAll) return;

    if (root.matches && root.matches(".js-product-item-private")) {
      applyCard(root, products);
    }

    root.querySelectorAll(".js-product-item-private").forEach(function (item) {
      applyCard(item, products);
    });

    // Compatibilidad con tarjetas de otros diseños ya soportados.
    if (root.matches && root.matches('a[href*="/productos/"]')) {
      var parentItem = root.closest(".product-item, .js-product-container, .js-item-product");
      if (!parentItem) applyCard(root, products);
    }

    root.querySelectorAll('a[href*="/productos/"]').forEach(function (link) {
      if (link.closest(".js-product-item-private")) return;
      var parentItem = link.closest(".product-item, .js-product-container, .js-item-product");
      if (parentItem) applyCard(parentItem, products);
      else applyCard(link, products);
    });
  }

  function start() {
    applyAvailabilityNotice();

    // Observar solo nodos añadidos: no volver a recorrer todas las tarjetas
    // ante cambios de texto, atributos o elementos ajenos al catálogo.
    var observer = new MutationObserver(function (mutations) {
      if (!CACHE && !AGOTADOS_READY) return;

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

    Promise.all([fetchCatalog(), fetchAgotados()]).then(function (results) {
      var products = results[0];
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

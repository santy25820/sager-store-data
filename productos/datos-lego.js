(function () {
  "use strict";

  if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
  if (window.__SAGER_PRODUCT_SPECS__) return;
  window.__SAGER_PRODUCT_SPECS__ = true;

  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var assetBase = scriptUrl.slice(0, scriptUrl.lastIndexOf("productos/"));
  var catalogUrl = assetBase + "productos/datos-lego.json";
  var panel = null;
  var observer = null;
  var catalogPromise = null;

  function currentPath() {
    return window.location.pathname.replace(/\/+$/, "") + "/";
  }

  function setNumberFromPath() {
    var slug = window.location.pathname.split("/").filter(Boolean).pop() || "";
    // El identificador del set es el prefijo del slug; los números posteriores
    // pueden formar parte del nombre del producto y no deben usarse como SKU.
    var match = slug.match(/^(\d{3,8})(?:-|$)/);
    return match ? match[1] : null;
  }

  function loadProductFromWorker(number) {
    var apiBase = window.SAGER_CATALOGO_API;
    if (!number || !apiBase) return Promise.resolve(null);

    return fetch(apiBase.replace(/\\/+$/, "") + "/v1/sets/" + encodeURIComponent(number), {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (payload) {
      return payload && payload.product ? payload.product : null;
    }).catch(function (error) {
      console.warn("SAGER | Worker de catálogo no disponible; se usará el respaldo estático.", error);
      return null;
    });
  }

  function loadCatalog() {
    if (catalogPromise) return catalogPromise;
    catalogPromise = fetch(catalogUrl, {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar la información técnica LEGO.", error);
      return null;
    });
    return catalogPromise;
  }

  function findProduct(catalog) {
    if (!catalog || !catalog.products) return null;
    var number = setNumberFromPath();
    if (number && catalog.products[number]) return catalog.products[number];

    var path = currentPath();
    var keys = Object.keys(catalog.products);
    for (var i = 0; i < keys.length; i++) {
      var item = catalog.products[keys[i]];
      if (!item || !item.productUrl) continue;
      try {
        var productPath = new URL(item.productUrl, window.location.origin).pathname.replace(/\/+$/, "") + "/";
        if (productPath === path) return item;
      } catch (error) { /* Ignorar URL de catálogo inválida. */ }
    }
    return null;
  }

  function safePdfUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === "https:" && /(^|\.)lego\.com$/i.test(url.hostname) ? url.href : null;
    } catch (error) {
      return null;
    }
  }

  function addMetric(container, label, value) {
    if (value === null || value === undefined || value === "") return;
    var metric = document.createElement("div");
    metric.className = "sager-product-specs__metric";

    var caption = document.createElement("span");
    caption.className = "sager-product-specs__label";
    caption.textContent = label;

    var strong = document.createElement("strong");
    strong.className = "sager-product-specs__value";
    strong.textContent = String(value);

    metric.appendChild(caption);
    metric.appendChild(strong);
    container.appendChild(metric);
  }

  function createPanel(product) {
    var section = document.createElement("section");
    section.className = "sager-product-specs";
    section.setAttribute("aria-label", "Datos técnicos del set LEGO");

    var heading = document.createElement("h3");
    heading.className = "sager-product-specs__heading";
    heading.textContent = "DATOS DEL SET";
    section.appendChild(heading);

    var metrics = document.createElement("div");
    metrics.className = "sager-product-specs__metrics";

    var pieces = Number(product.pieces);
    if (Number.isFinite(pieces) && pieces > 0) {
      addMetric(metrics, "Piezas", pieces.toLocaleString("es-EC"));
    }
    if (product.age) addMetric(metrics, "Edad recomendada", product.age);
    if (metrics.children.length) section.appendChild(metrics);

    var instructions = Array.isArray(product.instructions) ? product.instructions : [];
    var links = instructions.map(function (item, index) {
      var href = safePdfUrl(item && item.pdfUrl);
      return href ? { href: href, sequence: Number(item.sequence) || index + 1, total: Number(item.total) || instructions.length } : null;
    }).filter(Boolean);

    if (links.length) {
      var linkGroup = document.createElement("div");
      linkGroup.className = "sager-product-specs__instructions";

      var label = document.createElement("span");
      label.className = "sager-product-specs__label";
      label.textContent = "Instrucciones oficiales LEGO";
      linkGroup.appendChild(label);

      links.forEach(function (item) {
        var link = document.createElement("a");
        link.className = "sager-product-specs__link";
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = links.length > 1
          ? "Descargar manual " + item.sequence + " de " + item.total + " (PDF)"
          : "Descargar instrucciones (PDF)";
        linkGroup.appendChild(link);
      });
      section.appendChild(linkGroup);
    }

    if (!metrics.children.length && !links.length) return null;
    return section;
  }

  function mount(product) {
    if (panel && panel.isConnected) return true;
    var price = document.querySelector(".js-price-container.mb-4.mb-md-3");
    if (!price) return false;

    panel = createPanel(product);
    if (!panel) return true;
    price.insertAdjacentElement("afterend", panel);
    return true;
  }

  function start() {
    var number = setNumberFromPath();
    loadProductFromWorker(number).then(function (product) {
      if (product) return product;
      return loadCatalog().then(function (catalog) {
        return findProduct(catalog);
      });
    }).then(function (product) {
      if (!product) return;
      if (mount(product)) return;

      observer = new MutationObserver(function () {
        if (mount(product) && observer) {
          observer.disconnect();
          observer = null;
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

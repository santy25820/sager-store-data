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
    var match = slug.match(/^(\d{3,8})(?:-|$)/);
    return match ? match[1] : null;
  }
  function loadProductFromWorker(number) {
    var apiBase = window.SAGER_CATALOGO_API;
    if (!number || !apiBase) return Promise.resolve(null);
    return fetch(apiBase.replace(/\/+$/, "") + "/v1/sets/" + encodeURIComponent(number), {
      method: "GET", credentials: "omit", cache: "no-cache"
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
      method: "GET", credentials: "omit", cache: "no-cache"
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
  function makeIcon(type) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("sager-product-specs__icon");

    function add(tag, attrs) {
      var node = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
      svg.appendChild(node);
    }
    if (type === "brick") {
      add("rect", { x: "3", y: "9", width: "18", height: "12", rx: "2", fill: "currentColor" });
      add("rect", { x: "5", y: "5", width: "4", height: "5", rx: "1", fill: "currentColor" });
      add("rect", { x: "10", y: "5", width: "4", height: "5", rx: "1", fill: "currentColor" });
      add("rect", { x: "15", y: "5", width: "4", height: "5", rx: "1", fill: "currentColor" });
      add("path", { d: "M4 14h16", fill: "none", stroke: "#111", "stroke-opacity": ".28", "stroke-width": "1" });
    } else {
      var path = document.createElementNS(ns, "path");
      path.setAttribute("d", type);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.7");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.appendChild(path);
    }
    return svg;
  }
  function makeCard(kind, label, value, iconType) {
    var card = document.createElement("div");
    card.className = "sager-product-specs__item sager-product-specs__item--" + kind;
    var top = document.createElement("div");
    top.className = "sager-product-specs__item-top";
    top.appendChild(makeIcon(iconType));
    var caption = document.createElement("span");
    caption.className = "sager-product-specs__label";
    caption.textContent = label;
    top.appendChild(caption);
    if (value !== null && value !== undefined && value !== "") {
      var strong = document.createElement("strong");
      strong.className = "sager-product-specs__value";
      strong.textContent = String(value);
      top.appendChild(strong);
    }
    card.appendChild(top);
    return card;
  }
  function createPanel(product) {
    var section = document.createElement("section");
    section.className = "sager-product-specs";
    section.setAttribute("aria-label", "Datos técnicos del set LEGO");
    var heading = document.createElement("h3");
    heading.className = "sager-product-specs__heading";
    heading.textContent = "DATOS DEL SET";
    section.appendChild(heading);

    var grid = document.createElement("div");
    grid.className = "sager-product-specs__grid";
    var pieces = Number(product.pieces);
    grid.appendChild(makeCard("pieces", "Piezas",
      Number.isFinite(pieces) && pieces > 0 ? pieces.toLocaleString("es-EC") : "—",
      "brick"));
    grid.appendChild(makeCard("age", "Edad", product.age || "—",
      "M8 21h8M12 17v4M7 17h10l-1-6H8l-1 6zM10 11V5m4 6V5M10 5c-1.2-1.2-1.2-2.4 0-3M14 5c1.2-1.2 1.2-2.4 0-3"));

    var instructions = Array.isArray(product.instructions) ? product.instructions : [];
    var links = instructions.map(function (item, index) {
      var href = safePdfUrl(item && item.pdfUrl);
      return href ? {
        href: href,
        sequence: Number(item.sequence) || index + 1,
        total: Number(item.total) || instructions.length
      } : null;
    }).filter(Boolean);

    var instructionCard = makeCard("instructions", "Instrucciones", null,
      "M6 3h8l4 4v14H6z M14 3v5h5 M9 12h6 M9 16h6");
    var instructionTop = instructionCard.querySelector(".sager-product-specs__item-top");
    if (links.length) {
      var details = document.createElement("details");
      details.className = "sager-product-specs__details";
      var summary = document.createElement("summary");
      summary.className = "sager-product-specs__summary";
      summary.textContent = links.length > 1 ? "Ver " + links.length + " manuales" : "Ver manual PDF";
      details.appendChild(summary);
      instructionTop.appendChild(details);
      var linkList = document.createElement("div");
      linkList.className = "sager-product-specs__links";
      links.forEach(function (item) {
        var link = document.createElement("a");
        link.className = "sager-product-specs__link";
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = links.length > 1
          ? "Manual " + item.sequence + " de " + item.total + " (PDF)"
          : "Abrir instrucciones (PDF)";
        linkList.appendChild(link);
      });
      details.appendChild(linkList);
    } else {
      var unavailable = document.createElement("span");
      unavailable.className = "sager-product-specs__unavailable";
      unavailable.textContent = "No disponibles";
      instructionTop.appendChild(unavailable);
    }
    grid.appendChild(instructionCard);
    section.appendChild(grid);
    return section;
  }
  function mount(product) {
    if (panel && panel.isConnected) return true;
    var form = document.querySelector("#product_form.js-product-form");
    if (!form) return false;
    var quantityContainer = form.querySelector(".js-product-quantity-container");
    var buyRow = quantityContainer && quantityContainer.closest(".row");
    if (!buyRow || !form.contains(buyRow)) return false;
    panel = createPanel(product);
    buyRow.insertAdjacentElement("afterend", panel);
    return true;
  }
  function start() {
    var number = setNumberFromPath();
    loadProductFromWorker(number).then(function (product) {
      if (product) return product;
      return loadCatalog().then(function (catalog) { return findProduct(catalog); });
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
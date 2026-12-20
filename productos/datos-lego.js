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
    var iconUrls = {
      pieces: "https://assets.lego.com/icons/v8.6.0/brick-one-by-one-iso.svg",
      age: "https://assets.lego.com/icons/v8.6.0/birthday-cake.svg",
      instructions: "https://assets.lego.com/icons/v8.6.0/brick-two-by-two-instructions.svg"
    };
    var icon = document.createElement("span");
    icon.className = "sager-product-specs__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.style.setProperty("--sager-icon-url", "url('" + iconUrls[type] + "')");
    return icon;
  }
  function makeCard(kind, label, value, iconType) {
    var card = document.createElement("div");
    card.className = "sager-product-specs__item sager-product-specs__item--" + kind;

    card.appendChild(makeIcon(iconType));

    var content = document.createElement("div");
    content.className = "sager-product-specs__content";

    var caption = document.createElement("span");
    caption.className = "sager-product-specs__label";
    caption.textContent = label;
    content.appendChild(caption);

    if (value !== null && value !== undefined && value !== "") {
      var strong = document.createElement("strong");
      strong.className = "sager-product-specs__value";
      strong.textContent = String(value);
      content.appendChild(strong);
    }

    card.appendChild(content);
    return card;
  }
  function createPanel(product) {
    var cards = [];
    var pieces = Number(product.pieces);
    if (Number.isFinite(pieces) && pieces > 0) {
      cards.push(makeCard("pieces", "Piezas", pieces.toLocaleString("es-EC"), "pieces"));
    }

    var age = product.age === null || product.age === undefined ? "" : String(product.age).trim();
    if (age) {
      cards.push(makeCard("age", "Edad", age, "age"));
    }

    var instructions = Array.isArray(product.instructions) ? product.instructions : [];
    var links = instructions.map(function (item, index) {
      var href = safePdfUrl(item && item.pdfUrl);
      return href ? {
        href: href,
        sequence: Number(item.sequence) || index + 1,
        total: Number(item.total) || instructions.length
      } : null;
    }).filter(Boolean);

    if (links.length) {
      var instructionCard = makeCard("instructions", "Instrucciones", null, "instructions");
      var instructionContent = instructionCard.querySelector(".sager-product-specs__content");
      var details = document.createElement("details");
      details.className = "sager-product-specs__details";
      var summary = document.createElement("summary");
      summary.className = "sager-product-specs__summary";
      summary.textContent = links.length > 1 ? "Ver " + links.length + " manuales" : "Ver manual PDF";
      details.appendChild(summary);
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
      instructionContent.appendChild(details);
      cards.push(instructionCard);
    }

    if (!cards.length) return null;

    var section = document.createElement("section");
    section.className = "sager-product-specs";
    section.setAttribute("aria-label", "Datos técnicos del set LEGO");
    var heading = document.createElement("h3");
    heading.className = "sager-product-specs__heading";
    heading.textContent = "DATOS DEL SET";
    section.appendChild(heading);

    var grid = document.createElement("div");
    grid.className = "sager-product-specs__grid";
    cards.forEach(function (card) { grid.appendChild(card); });
    section.appendChild(grid);
    return section;
  }
  function mount(product) {
    if (panel && panel.isConnected) return true;
    var form = document.querySelector("#product_form.js-product-form");
    if (!form) return false;
    var quantityContainer = form.querySelector(".js-product-quantity-container");
    var buyButtonContainer = form.querySelector(".js-buy-button-container");
    var buyRow = quantityContainer && quantityContainer.closest(".row");
    if (!buyRow && buyButtonContainer) buyRow = buyButtonContainer.closest(".row");
    if (!buyRow || !form.contains(buyRow)) return false;
    panel = createPanel(product);
    if (!panel) return true;
    buyRow.insertAdjacentElement("afterend", panel);

    // Mantener 3 px entre la tarjeta de costo de envío y DATOS DEL SET.
    function alignPanelToShippingNotice() {
      if (!panel || !panel.isConnected) return;
      var shippingNotice = document.querySelector(
        "#sager-shipping-cost-column .sager-shipping-cost-notice"
      );
      if (!shippingNotice) return;

      var desiredGap = 3;
      var actualGap = panel.getBoundingClientRect().top -
        shippingNotice.getBoundingClientRect().bottom;
      var currentTop = parseFloat(panel.style.top) || 0;
      panel.style.position = "relative";
      panel.style.top = (currentTop + desiredGap - actualGap) + "px";
    }

    function schedulePanelAlignment() {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(alignPanelToShippingNotice);
      });
    }

    schedulePanelAlignment();
    window.addEventListener("resize", schedulePanelAlignment, { passive: true });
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
(function () {
  "use strict";

  // Este módulo solo complementa tarjetas de listados; las fichas individuales
  // siguen utilizando productos/datos-lego.js sin modificaciones.
  if (/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
  if (window.__SAGER_CATEGORY_SPECS__) return;
  window.__SAGER_CATEGORY_SPECS__ = true;

  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var assetBase = scriptUrl.slice(0, scriptUrl.lastIndexOf("productos/"));
  var catalogUrl = assetBase + "productos/datos-lego.json";
  var apiBase = window.SAGER_CATALOGO_API || "";
  var products = Object.create(null);
  var pending = Object.create(null);
  var requested = Object.create(null);
  var catalogReady = false;

  function productNumber(card) {
    var link = card.querySelector('a.js-product-item-image-link-private[href*="/productos/"], a[href*="/productos/"]');
    if (!link) return null;
    try {
      var slug = new URL(link.href, window.location.origin).pathname.split("/").filter(Boolean).pop() || "";
      // Los slugs de Tienda Nube no siguen un formato único:
      // algunos empiezan por el número y otros lo llevan al final.
      var matches = slug.match(/\d{3,8}/g);
      return matches && matches.length ? matches[matches.length - 1] : null;
    } catch (error) {
      return null;
    }
  }

  function formatPieces(value) {
    var number = Number(value);
    return Number.isFinite(number) && number > 0
      ? number.toLocaleString("es-EC")
      : "";
  }

  function makeItem(kind, value) {
    var item = document.createElement("span");
    item.className = "sager-category-specs__item sager-category-specs__item--" + kind;

    var icon = document.createElement("span");
    icon.className = "sager-category-specs__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = kind === "pieces"
      ? '<svg viewBox="0 0 24 24" focusable="false"><path d="M4 8.2 12 4l8 4.2v7.6L12 20l-8-4.2V8.2Z M4.3 8.3 12 12.5l7.7-4.2 M12 12.5V20 M8 6.1l8 4.2" /></svg>'
      : '<svg viewBox="0 0 24 24" focusable="false"><path d="M12 3.2 14.3 8l5.2.8-3.8 3.7.9 5.3-4.6-2.5-4.6 2.5.9-5.3-3.8-3.7L9.7 8 12 3.2Z" /></svg>';
    item.appendChild(icon);

    var text = document.createElement("span");
    text.className = "sager-category-specs__value";
    text.textContent = value;
    item.appendChild(text);
    return item;
  }

  function renderCard(card, product) {
    if (!card || !product) return;
    var description = card.querySelector(".item-description");
    var name = description && description.querySelector(".js-item-name");
    if (!description || !name) return;

    var pieces = formatPieces(product.pieces);
    var age = product.age === null || product.age === undefined ? "" : String(product.age).trim();
    var existing = description.querySelector(".sager-category-specs");

    if (!pieces && !age) {
      if (existing) existing.remove();
      return;
    }

    var row = existing || document.createElement("div");
    var expected = [];
    if (pieces) expected.push({ kind: "pieces", value: pieces });
    if (age) expected.push({ kind: "age", value: age });

    // El módulo observa cambios del DOM. Si la fila ya contiene exactamente
    // los datos correctos y está en su sitio, no debe tocarla: así evitamos
    // que el observador reaccione indefinidamente a sus propias inserciones.
    var unchanged = !!existing &&
      existing.children.length === expected.length &&
      expected.every(function (item, index) {
        var child = existing.children[index];
        var value = child.querySelector(".sager-category-specs__value");
        return child.classList.contains("sager-category-specs__item--" + item.kind) &&
          value && value.textContent === item.value;
      }) &&
      existing.nextElementSibling === name;

    if (unchanged) return;

    row.className = "sager-category-specs";
    row.setAttribute("aria-label", "Edad recomendada y cantidad de piezas");

    while (row.firstChild) row.removeChild(row.firstChild);
    expected.forEach(function (item) {
      row.appendChild(makeItem(item.kind, item.value));
    });

    if (existing) {
      if (existing.nextElementSibling !== name) name.parentNode.insertBefore(existing, name);
    } else {
      name.parentNode.insertBefore(row, name);
    }
  }

  function loadWorkerProduct(number) {
    if (!number || !apiBase) return Promise.resolve(null);
    if (pending[number]) return pending[number];
    if (requested[number]) return Promise.resolve(null);
    requested[number] = true;

    pending[number] = fetch(apiBase.replace(/\/+$/, "") + "/v1/sets/" + encodeURIComponent(number), {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (payload) {
      return payload && payload.product ? payload.product : null;
    }).catch(function (error) {
      console.warn("SAGER | No se pudieron completar los datos LEGO de la tarjeta " + number + ".", error);
      return null;
    }).then(function (product) {
      delete pending[number];
      return product;
    });

    return pending[number];
  }

  function applyCard(card) {
    if (!card || !card.matches || !card.matches(".js-item-product")) return;
    var number = productNumber(card);
    if (!number) return;

    if (!catalogReady) return;
    var catalogProduct = products[number] || null;
    var hasPieces = catalogProduct && Number(catalogProduct.pieces) > 0;
    var hasAge = catalogProduct && String(catalogProduct.age || "").trim();

    // Si el catálogo estático ya tiene ambos datos, no hace falta consultar el Worker.
    if (hasPieces && hasAge) {
      renderCard(card, catalogProduct);
      return;
    }

    // Completar registros parciales o productos recién incorporados usando el Worker.
    loadWorkerProduct(number).then(function (workerProduct) {
      var merged = Object.assign({}, workerProduct || {}, catalogProduct || {});
      if (!(Number(merged.pieces) > 0) && workerProduct && Number(workerProduct.pieces) > 0) {
        merged.pieces = workerProduct.pieces;
      }
      if (!String(merged.age || "").trim() && workerProduct && String(workerProduct.age || "").trim()) {
        merged.age = workerProduct.age;
      }

      if (Number(merged.pieces) > 0 || String(merged.age || "").trim()) {
        products[number] = merged;
        renderCard(card, merged);
      }
    });
  }

  function applyWithin(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches(".js-item-product")) applyCard(root);
    if (root.closest && root.closest(".js-item-product")) applyCard(root.closest(".js-item-product"));
    root.querySelectorAll(".js-item-product").forEach(applyCard);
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

    fetch(catalogUrl, {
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
      catalogReady = true;
      applyWithin(document);
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar el catálogo técnico de LEGO para las tarjetas.", error);
      catalogReady = true;
      applyWithin(document);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
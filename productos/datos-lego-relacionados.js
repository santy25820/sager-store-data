(function () {
  "use strict";

  // Complementa exclusivamente las tarjetas del carrusel de productos similares.
  if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
  if (window.__SAGER_RELATED_SPECS__) return;
  window.__SAGER_RELATED_SPECS__ = true;

  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var assetBase = scriptUrl.slice(0, scriptUrl.lastIndexOf("productos/"));
  var catalogUrl = assetBase + "productos/datos-lego.json";
  var apiBase = window.SAGER_CATALOGO_API || "";
  var products = Object.create(null);
  var pending = Object.create(null);
  var requested = Object.create(null);
  var catalogReady = false;

  function relatedRoots() {
    var roots = new Set();
    document.querySelectorAll(".js-swiper-related-prev, .js-swiper-related-next").forEach(function (control) {
      var node = control.parentElement;
      for (var depth = 0; node && depth < 9; depth++, node = node.parentElement) {
        var candidates = node.querySelectorAll(".swiper, .swiper-container");
        for (var i = 0; i < candidates.length; i++) {
          var candidate = candidates[i];
          if (candidate.querySelector(".swiper-slide")) {
            roots.add(candidate);
            return;
          }
        }
      }
    });
    return Array.from(roots);
  }

  function productNumber(card) {
    var link = card.querySelector('a.js-product-item-image-link-private[href*="/productos/"], a[href*="/productos/"]');
    if (!link) return null;
    try {
      var slug = new URL(link.href, window.location.origin).pathname.split("/").filter(Boolean).pop() || "";
      var match = /^(\d{3,8})(?:-|$)/.exec(slug);
      return match ? match[1] : null;
    } catch (error) {
      return null;
    }
  }

  function normalizeProductPath(value) {
    try {
      var url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin) return null;
      return url.pathname.replace(/\/+$/, "") + "/";
    } catch (error) {
      return null;
    }
  }

  function findNumberByUrl(card) {
    var link = card.querySelector('a.js-product-item-image-link-private[href*="/productos/"], a[href*="/productos/"]');
    var path = link && normalizeProductPath(link.href);
    if (!path) return null;
    var keys = Object.keys(products);
    for (var i = 0; i < keys.length; i++) {
      if (normalizeProductPath(products[keys[i]] && products[keys[i]].productUrl) === path) return keys[i];
    }
    return null;
  }

  function formatPieces(value) {
    var number = Number(value);
    return Number.isFinite(number) && number > 0 ? number.toLocaleString("es-EC") : "";
  }

  function makeItem(kind, value) {
    var item = document.createElement("span");
    item.className = "sager-category-specs__item sager-category-specs__item--" + kind;

    var icon = document.createElement("span");
    icon.className = "sager-category-specs__icon";
    icon.setAttribute("aria-hidden", "true");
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

    var expected = [];
    if (pieces) expected.push({ kind: "pieces", value: pieces });
    if (age) expected.push({ kind: "age", value: age });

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

    var row = existing || document.createElement("div");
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
      console.warn("SAGER | No se pudieron completar los datos LEGO del producto similar " + number + ".", error);
      return null;
    }).then(function (product) {
      delete pending[number];
      return product;
    });

    return pending[number];
  }


  function renderConsultPrice(card) {
    if (!card || !card.getAttribute) return;
    var productId = (card.getAttribute("data-component-value") || "").trim();
    if (!/^\\d+$/.test(productId)) return;

    var description = card.querySelector(".item-description");
    if (!description) return;

    var price = card.querySelector(".item-price-container, .js-price-container, .js-price-display");
    var priceText = price ? price.textContent.replace(/\\s+/g, " ").trim() : "";
    var hasPrice = !!priceText && !/consultar precio/i.test(priceText) && /\\d/.test(priceText);
    var existing = description.querySelector(":scope > .sager-card-consult-price");

    if (hasPrice) {
      if (existing) existing.remove();
      return;
    }

    if (!existing) {
      existing = document.createElement("a");
      existing.className = "sager-card-consult-price";
      existing.textContent = "Consultar precio";
      existing.setAttribute("aria-label", "Consultar precio de este producto");
      var contactUrl = new URL("/contacto/", window.location.origin);
      contactUrl.searchParams.set("product", productId);
      contactUrl.searchParams.set("type", "contact");
      existing.href = contactUrl.toString();
      if (price && price.parentNode === description) {
        price.insertAdjacentElement("afterend", existing);
      } else {
        description.appendChild(existing);
      }
    } else {
      var expectedUrl = new URL("/contacto/", window.location.origin);
      expectedUrl.searchParams.set("product", productId);
      expectedUrl.searchParams.set("type", "contact");
      if (existing.getAttribute("href") !== expectedUrl.toString()) {
        existing.href = expectedUrl.toString();
      }
    }
  }

  function applyCard(card) {
    if (!card || !card.matches || !card.matches(".js-item-product")) return;
    renderConsultPrice(card);
    var number = productNumber(card);
    if (!number && catalogReady) number = findNumberByUrl(card);
    if (!number || !catalogReady) return;

    var saved = products[number];
    var hasPieces = saved && Number(saved.pieces) > 0;
    var hasAge = saved && String(saved.age || "").trim();
    if (hasPieces && hasAge) {
      renderCard(card, saved);
      return;
    }

    loadWorkerProduct(number).then(function (workerProduct) {
      if (!card.isConnected) return;
      var merged = Object.assign({}, saved || {}, workerProduct || {});
      if (workerProduct) products[number] = merged;
      renderCard(card, merged);
    });
    if (saved) renderCard(card, saved);
  }

  function applyWithinRelated(root) {
    if (!root || !root.querySelectorAll) return;
    var roots = relatedRoots();
    roots.forEach(function (slider) {
      if (root !== document && root !== slider && !root.contains(slider) && !slider.contains(root)) return;
      if (slider.matches(".js-item-product")) applyCard(slider);
      slider.querySelectorAll(".js-item-product").forEach(applyCard);
    });
  }

  function start() {
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) applyWithinRelated(node);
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
      applyWithinRelated(document);
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar el catálogo LEGO para productos similares.", error);
      catalogReady = true;
      applyWithinRelated(document);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

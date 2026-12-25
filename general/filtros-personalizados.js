(function () {
  "use strict";

  if (window.__SAGER_CUSTOM_FILTERS_V1__) return;
  window.__SAGER_CUSTOM_FILTERS_V1__ = true;

  var API = "https://sager-etiquetas.santy25820.workers.dev";
  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var BASE = scriptUrl.slice(0, scriptUrl.lastIndexOf("general/"));
  var products = Object.create(null);
  var agotados = Object.create(null);
  var catalogReady = false;
  var agotadosReady = false;
  var selected = "";
  var selectedPriceRanges = [];
  var selectedProductTypes = [];
  var PRODUCT_TYPES = [
    { id: "llaveros", label: "Llaveros" },
    { id: "etiquetas", label: "Etiquetas" },
    { id: "bolsas", label: "Bolsas" },
    { id: "mochilas", label: "Mochilas" },
    { id: "exhibidores", label: "Exhibidores" },
    { id: "sets", label: "Sets" }
  ];
  var PRICE_RANGES = [
    { id: "under-25", label: "Menos de $25", min: 0, max: 25 },
    { id: "25-50", label: "$25 – $50", min: 25, max: 50 },
    { id: "50-75", label: "$50 – $75", min: 50, max: 75 },
    { id: "75-100", label: "$75 – $100", min: 75, max: 100 },
    { id: "100-plus", label: "$100+", min: 100, max: Infinity }
  ];
  var panel = null;
  var cardsRoot = null;
  var MONTHS_TZ = "America/Guayaquil";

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
      timeZone: MONTHS_TZ, year: "numeric", month: "2-digit"
    }).formatToParts(new Date());
    var year = Number(parts.find(function (part) { return part.type === "year"; }).value);
    var month = Number(parts.find(function (part) { return part.type === "month"; }).value);
    return year * 12 + month - 1;
  }

  function launchLabel(month) {
    var match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month || "");
    if (!match) return null;
    var index = Number(match[1]) * 12 + Number(match[2]) - 1;
    var difference = currentMonthIndex() - index;
    if (difference < 0) return "preventa";
    return difference <= 1 ? "novedad" : null;
  }

  function priceExists(card) {
    var node = card.querySelector(".item-price-container .js-price-display[data-product-price]");
    if (!node) return false;
    var raw = Number(node.getAttribute("data-product-price"));
    return Number.isFinite(raw) && raw > 0;
  }

  function priceValue(card) {
    var node = card.querySelector(".item-price-container .js-price-display[data-product-price]");
    if (!node) return null;
    var raw = Number(node.getAttribute("data-product-price"));
    return Number.isFinite(raw) && raw > 0 ? raw / 100 : null;
  }

  function productPath(card) {
    var link = card.querySelector('a[href*="/productos/"]');
    return link ? normalizePath(link.href) : null;
  }

  function classify(card) {
    var path = productPath(card);
    if (!path) return null;

    var product = products[path] || null;
    var domLabel = card.querySelector(".sager-product-label");
    var domPreventa = !!(domLabel && domLabel.classList.contains("sager-product-label--preventa"));
    var domNovedad = !!(domLabel && domLabel.classList.contains("sager-product-label--novedad"));
    var domAgotado = !!(domLabel && domLabel.classList.contains("sager-product-label--agotado"));
    var domRetirada = !!(domLabel && domLabel.classList.contains("sager-product-label--retirada"));
    var agotado = !!agotados[path] || domAgotado;
    var needsReview = !!(product && product.needsReview);
    var retirada = !agotado && (!!(product && product.retirement && product.retirement.detected) || domRetirada);
    var preventa = !agotado && !needsReview && !retirada &&
      (launchLabel(product && product.launchMonth) === "preventa" || domPreventa);
    var novedad = !agotado && !needsReview && !retirada &&
      (launchLabel(product && product.launchMonth) === "novedad" || domNovedad);
    var disponible = priceExists(card) && !preventa && !agotado;

    return {
      preventa: preventa,
      novedad: novedad,
      disponible: disponible,
      agotado: agotado,
      retirada: retirada,
      ready: catalogReady && agotadosReady
    };
  }

  function getProductType(card) {
    var path = productPath(card);
    if (!path) return null;

    var slug = path.split("/").filter(Boolean).pop() || "";
    try { slug = decodeURIComponent(slug); } catch (error) {}
    slug = slug.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (/(^|-)llavero(s)?(-|$)/.test(slug)) return "llaveros";
    if (/(^|-)etiqueta(s)?(-|$)/.test(slug)) return "etiquetas";
    if (/(^|-)bolsa(s)?(-|$)/.test(slug)) return "bolsas";
    if (/(^|-)mochila(s)?(-|$)/.test(slug)) return "mochilas";
    if (/(^|-)expositor(es)?(-|$)/.test(slug)) return "exhibidores";
    if (/(^|-)\d{5}(-|$)/.test(slug)) return "sets";

    return null;
  }

  function getCards() {
    return Array.prototype.slice.call(document.querySelectorAll(".js-item-product"));
  }

  function updateProductTypeOptions(cards) {
    if (!panel) return;

    var available = PRODUCT_TYPES.filter(function (type) {
      return cards.some(function (card) {
        return getProductType(card) === type.id;
      });
    });
    var availableIds = available.map(function (type) { return type.id; });
    selectedProductTypes = selectedProductTypes.filter(function (id) {
      return availableIds.indexOf(id) !== -1;
    });

    var section = panel.querySelector(".sager-product-type-filter");
    var options = panel.querySelector(".sager-product-type-options");
    if (!section || !options) return;

    section.hidden = available.length === 0;
    var existingInputs = Array.prototype.slice.call(
      options.querySelectorAll('input[name="sager-product-type"]')
    );
    var sameOptions = existingInputs.length === available.length &&
      existingInputs.every(function (input, index) {
        return input.value === available[index].id;
      });

    if (!sameOptions) {
      options.innerHTML = available.map(function (type) {
        return '<label><input type="checkbox" name="sager-product-type" value="' +
          type.id + '"> ' + type.label + '</label>';
      }).join("");
    }

    options.querySelectorAll('input[name="sager-product-type"]').forEach(function (input) {
      input.checked = selectedProductTypes.indexOf(input.value) !== -1;
    });
  }

  var originalCardOrder = new WeakMap();
  var nextCardOrder = 0;

  function rememberCardOrder(cards) {
    cards.forEach(function (card) {
      if (!originalCardOrder.has(card)) {
        originalCardOrder.set(card, nextCardOrder++);
      }
    });
  }

  function reorderCards(cards) {
    rememberCardOrder(cards);
    var groups = new Map();
    cards.forEach(function (card) {
      var parent = card.parentElement;
      if (!parent) return;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(card);
    });

    groups.forEach(function (group) {
      var ordered = group.slice();
      if (selectedPriceRanges.length) {
        ordered.sort(function (a, b) {
          var priceA = priceValue(a);
          var priceB = priceValue(b);
          if (priceA === null && priceB === null) {
            return originalCardOrder.get(a) - originalCardOrder.get(b);
          }
          if (priceA === null) return 1;
          if (priceB === null) return -1;
          return priceA - priceB || originalCardOrder.get(a) - originalCardOrder.get(b);
        });
      } else {
        ordered.sort(function (a, b) {
          return originalCardOrder.get(a) - originalCardOrder.get(b);
        });
      }

      // Evita mutaciones innecesarias y ciclos del MutationObserver.
      var current = group;
      var changed = ordered.some(function (card, index) {
        return current[index] !== card;
      });
      if (changed) {
        ordered.forEach(function (card) {
          group[0].parentElement.appendChild(card);
        });
      }
    });
  }

  function applyFilter() {
    var cards = getCards();
    reorderCards(cards);
    updateProductTypeOptions(cards);
    cards.forEach(function (card) {
      var data = classify(card);
      var visible = !selected || !!(data && data[selected]);
      if (selected === "disponible" && data && !data.ready) visible = false;

      if (visible && selectedProductTypes.length) {
        visible = selectedProductTypes.indexOf(getProductType(card)) !== -1;
      }

      if (visible && selectedPriceRanges.length) {
        var price = priceValue(card);
        visible = price !== null && selectedPriceRanges.some(function (rangeId) {
          var range = PRICE_RANGES.find(function (item) { return item.id === rangeId; });
          return !!range && price >= range.min && price < range.max;
        });
      }
      card.classList.toggle("sager-filter-hidden", !visible);
    });
    updateCount(cards);
  }

  function updateCount(cards) {
    var count = panel && panel.querySelector(".sager-filter-count");
    if (!count) return;
    var visible = cards.filter(function (card) { return !card.classList.contains("sager-filter-hidden"); }).length;
    var nextText = selected || selectedPriceRanges.length || selectedProductTypes.length
      ? visible + " productos" : "";
    if (count.textContent !== nextText) count.textContent = nextText;
  }

  function setSelected(value) {
    selected = value;
    if (panel) {
      panel.querySelectorAll('input[name="sager-availability"]').forEach(function (input) {
        input.checked = input.value === value;
      });
      var status = panel.querySelector(".sager-filter-status");
      if (status) {
        status.textContent = value === "disponible" && (!catalogReady || !agotadosReady)
          ? "Cargando datos de disponibilidad…"
          : "";
      }
    }
    applyFilter();
  }

  function closePanel() {
    if (!panel) return;
    panel.hidden = true;
    document.documentElement.classList.remove("sager-filter-panel-open");
  }

  function openPanel() {
    if (!panel) return;
    panel.hidden = false;
    document.documentElement.classList.add("sager-filter-panel-open");
    var close = panel.querySelector(".sager-filter-close");
    if (close) close.focus();
  }

  function makePanel() {
    if (panel) return panel;
    panel = document.createElement("div");
    panel.className = "sager-filter-backdrop";
    panel.id = "sager-custom-filter-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="sager-filter-dialog" role="dialog" aria-modal="true" aria-label="Filtros">' +
        '<header class="sager-filter-header">' +
          '<button type="button" class="sager-filter-close" aria-label="Cerrar filtros">×</button>' +
        '</header>' +
        '<div class="sager-filter-content">' +
          '<h3>Disponibilidad</h3>' +
          '<div class="sager-filter-options">' +
            '<label><input type="radio" name="sager-availability" value=""> Todos los productos</label>' +
            '<label><input type="radio" name="sager-availability" value="preventa"> Preventa</label>' +
            '<label><input type="radio" name="sager-availability" value="novedad"> Novedad</label>' +
            '<label><input type="radio" name="sager-availability" value="disponible"> Disponible para importación</label>' +
            '<label><input type="radio" name="sager-availability" value="agotado"> Agotado</label>' +
            '<label><input type="radio" name="sager-availability" value="retirada"> Próxima retirada</label>' +
          '</div>' +
          '<section class="sager-product-type-filter" aria-label="Tipo de producto" hidden>' +
            '<h3>Tipo de producto</h3>' +
            '<div class="sager-product-type-options"></div>' +
          '</section>' +
          '<section class="sager-price-filter" aria-label="Precio">' +
            '<h3>Precio</h3>' +
            '<div class="sager-price-options">' +
              PRICE_RANGES.map(function (range) {
                return '<label><input type="checkbox" name="sager-price-range" value="' +
                  range.id + '"> ' + range.label + '</label>';
              }).join("") +
            '</div>' +
          '</section>' +
          '<p class="sager-filter-status" role="status"></p>' +
          '<p class="sager-filter-count" aria-live="polite"></p>' +
          '<button type="button" class="sager-filter-reset">Limpiar filtros</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(panel);

    panel.addEventListener("click", function (event) {
      if (event.target === panel || event.target.closest(".sager-filter-close")) closePanel();

      if (event.target.closest(".sager-filter-reset")) {
        selected = "";
        selectedPriceRanges = [];
        selectedProductTypes = [];
        panel.querySelectorAll('input[name="sager-availability"]').forEach(function (input) {
          input.checked = input.value === "";
        });
        panel.querySelectorAll('input[name="sager-price-range"]').forEach(function (input) {
          input.checked = false;
        });
        panel.querySelectorAll('input[name="sager-product-type"]').forEach(function (input) {
          input.checked = false;
        });
        applyFilter();
      }

      var priceInput = event.target.closest('input[name="sager-price-range"]');
      if (priceInput) {
        selectedPriceRanges = Array.prototype.slice.call(
          panel.querySelectorAll('input[name="sager-price-range"]:checked')
        ).map(function (input) { return input.value; });
        applyFilter();
      }

      var typeInput = event.target.closest('input[name="sager-product-type"]');
      if (typeInput) {
        selectedProductTypes = Array.prototype.slice.call(
          panel.querySelectorAll('input[name="sager-product-type"]:checked')
        ).map(function (input) { return input.value; });
        applyFilter();
      }

      var input = event.target.closest('input[name="sager-availability"]');
      if (input) setSelected(input.value);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) closePanel();
    });
    return panel;
  }

  function renameNativeControls() {
    var nativeButton = document.querySelector('.js-category-controls a[data-component="filter-button"]');
    if (nativeButton && nativeButton.textContent.trim() !== "Ordenar") {
      nativeButton.textContent = "Ordenar";
    }

    var nativeHeader = document.querySelector(
      '#nav-filters .modal-header .row > .col:not(.col-auto)'
    );
    if (nativeHeader && nativeHeader.textContent.trim() !== "Ordenar") {
      nativeHeader.textContent = "Ordenar";
    }

    var lowerSortTitle = Array.prototype.find.call(
      document.querySelectorAll('#nav-filters .font-small.font-weight-bold.mb-4'),
      function (node) { return node.textContent.trim() === "Ordenar"; }
    );
    if (lowerSortTitle) lowerSortTitle.remove();
  }

  function installButtons() {
    var container = document.querySelector(".js-category-controls .category-controls-container");
    var nativeButton = container && container.querySelector('a[data-component="filter-button"]');
    if (!container || !nativeButton) return false;

    renameNativeControls();
    container.classList.add("sager-filter-actions");
    if (!container.querySelector(".sager-custom-filter-button")) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sager-custom-filter-button";
      button.textContent = "Filtrar";
      button.addEventListener("click", openPanel);
      nativeButton.insertAdjacentElement("afterend", button);
    }
    makePanel();
    return true;
  }

  function loadCatalog() {
    return fetch(API + "/catalog.json", { credentials: "omit", cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (catalog) {
        products = catalog && catalog.products && typeof catalog.products === "object"
          ? catalog.products : Object.create(null);
        catalogReady = true;
      });
  }

  function loadAgotados() {
    return fetch(BASE + "productos/agotados.json", { credentials: "omit", cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        (data && Array.isArray(data.urls) ? data.urls : []).forEach(function (url) {
          var path = normalizePath(url);
          if (path) agotados[path] = true;
        });
        agotadosReady = true;
      });
  }

  function start() {
    if (!document.querySelector(".js-category-controls") ||
        !document.querySelector(".js-item-product")) return;

    installButtons();
    function nodeHasProductCard(node) {
      if (!node || node.nodeType !== 1) return false;
      return node.matches(".js-item-product") || !!node.querySelector(".js-item-product");
    }

    function isRelevantCardUpdate(mutation) {
      var target = mutation.target && mutation.target.nodeType === 1
        ? mutation.target
        : mutation.target && mutation.target.parentElement;
      var card = target && target.closest ? target.closest(".js-item-product") : null;
      if (!card) return false;

      return Array.prototype.some.call(mutation.addedNodes, function (node) {
        return node.nodeType === 1 && (
          (node.matches && node.matches(".sager-product-label, .item-price-container")) ||
          (node.querySelector && node.querySelector(".sager-product-label, .item-price-container"))
        );
      });
    }

    var observer = new MutationObserver(function (mutations) {
      var productsChanged = mutations.some(function (mutation) {
        if (mutation.type !== "childList") return false;
        if (Array.prototype.some.call(mutation.addedNodes, nodeHasProductCard) ||
            Array.prototype.some.call(mutation.removedNodes, nodeHasProductCard)) return true;
        return isRelevantCardUpdate(mutation);
      });
      if (productsChanged) applyFilter();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    Promise.allSettled([loadCatalog(), loadAgotados()]).then(function (results) {
      if (results[0].status === "rejected") console.warn("SAGER | No se pudo cargar el catálogo para filtros.", results[0].reason);
      if (results[1].status === "rejected") console.warn("SAGER | No se pudo cargar agotados para filtros.", results[1].reason);
      applyFilter();
      var status = panel && panel.querySelector(".sager-filter-status");
      if (status && (!catalogReady || !agotadosReady)) {
        status.textContent = "No se pudo verificar toda la disponibilidad. Intenta recargar la página.";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
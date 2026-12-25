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
  var priceMin = null;
  var priceMax = null;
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

  function getCards() {
    return Array.prototype.slice.call(document.querySelectorAll(".js-item-product"));
  }

  function applyFilter() {
    var cards = getCards();
    cards.forEach(function (card) {
      var data = classify(card);
      var visible = !selected || !!(data && data[selected]);
      if (selected === "disponible" && data && !data.ready) visible = false;

      if (visible && (priceMin !== null || priceMax !== null)) {
        var price = priceValue(card);
        visible = price !== null &&
          (priceMin === null || price >= priceMin) &&
          (priceMax === null || price <= priceMax);
      }
      card.classList.toggle("sager-filter-hidden", !visible);
    });
    updateCount(cards);
  }

  function updateCount(cards) {
    var count = panel && panel.querySelector(".sager-filter-count");
    if (!count) return;
    var visible = cards.filter(function (card) { return !card.classList.contains("sager-filter-hidden"); }).length;
    var nextText = selected || priceMin !== null || priceMax !== null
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
          '<section class="sager-price-filter" aria-label="Precio">' +
            '<h3>Precio</h3>' +
            '<div class="sager-price-fields">' +
              '<label>Desde <span><input type="number" class="sager-price-min" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></span></label>' +
              '<label>Hasta <span><input type="number" class="sager-price-max" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></span></label>' +
            '</div>' +
            '<button type="button" class="sager-price-apply" disabled>Aplicar</button>' +
            '<p class="sager-price-status" role="status"></p>' +
          '</section>' +
          '<p class="sager-filter-status" role="status"></p>' +
          '<p class="sager-filter-count" aria-live="polite"></p>' +
          '<button type="button" class="sager-filter-reset">Limpiar filtros</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(panel);

    panel.addEventListener("input", function (event) {
      if (!event.target.matches(".sager-price-min, .sager-price-max")) return;
      var minInput = panel.querySelector(".sager-price-min");
      var maxInput = panel.querySelector(".sager-price-max");
      var applyButton = panel.querySelector(".sager-price-apply");
      applyButton.disabled = !minInput.value.trim() && !maxInput.value.trim() &&
        priceMin === null && priceMax === null;
    });

    panel.addEventListener("click", function (event) {
      if (event.target === panel || event.target.closest(".sager-filter-close")) closePanel();

      if (event.target.closest(".sager-filter-reset")) {
        selected = "";
        priceMin = null;
        priceMax = null;
        panel.querySelectorAll('input[name="sager-availability"]').forEach(function (input) {
          input.checked = input.value === "";
        });
        panel.querySelector(".sager-price-min").value = "";
        panel.querySelector(".sager-price-max").value = "";
        panel.querySelector(".sager-price-apply").disabled = true;
        panel.querySelector(".sager-price-status").textContent = "";
        applyFilter();
      }

      if (event.target.closest(".sager-price-apply")) {
        var minRaw = panel.querySelector(".sager-price-min").value.trim();
        var maxRaw = panel.querySelector(".sager-price-max").value.trim();
        var min = minRaw === "" ? null : Number(minRaw);
        var max = maxRaw === "" ? null : Number(maxRaw);
        var priceStatus = panel.querySelector(".sager-price-status");

        if ((min !== null && (!Number.isFinite(min) || min < 0)) ||
            (max !== null && (!Number.isFinite(max) || max < 0))) {
          priceStatus.textContent = "Introduce valores de precio válidos.";
          return;
        }
        if (min !== null && max !== null && min > max) {
          priceStatus.textContent = "El precio mínimo no puede superar al máximo.";
          return;
        }

        priceMin = min;
        priceMax = max;
        priceStatus.textContent = "";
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
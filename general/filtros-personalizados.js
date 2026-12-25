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
  var typePages = Object.create(null);
  var typeScanReady = false;
  var renderedTypeOptionsSignature = "";
  var listingContext = null;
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

  function getProductTypeFromUrl(value) {
    var path = normalizePath(value);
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

  function getProductType(card) {
    var link = card.querySelector('a[href*="/productos/"]');
    return link ? getProductTypeFromUrl(link.href) : null;
  }

  function getCards() {
    return Array.prototype.slice.call(document.querySelectorAll(".js-item-product"));
  }

  function getListingContext() {
    var current = new URL(window.location.href);
    var pathMatch = /\/page\/(\d+)\/?$/i.exec(current.pathname);
    var basePath = pathMatch
      ? current.pathname.replace(/page\/\d+\/?$/i, "")
      : current.pathname;
    if (!basePath.endsWith("/")) basePath += "/";

    var pageParam = ["page", "p"].find(function (key) {
      return current.searchParams.has(key);
    }) || null;
    var currentPage = pathMatch ? Number(pathMatch[1]) :
      (pageParam ? Math.max(1, Number(current.searchParams.get(pageParam)) || 1) : 1);

    function stableParams(url) {
      // La identidad del listado conserva la búsqueda, pero ignora parámetros
      // de filtros/facetas nativos que Tienda Nube puede añadir al cambiar filtros.
      return Array.from(url.searchParams.entries())
        .filter(function (entry) {
          return ["q", "query", "s", "term", "buscar"].includes(entry[0].toLowerCase());
        })
        .sort(function (a, b) {
          return a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);
        })
        .map(function (entry) {
          return encodeURIComponent(entry[0]) + "=" + encodeURIComponent(entry[1]);
        }).join("&");
    }

    return {
      origin: current.origin,
      basePath: basePath,
      pageParam: pageParam,
      currentPage: currentPage,
      paramsKey: stableParams(current),
      key: current.origin + basePath + "?" + stableParams(current),
      pathPagination: !!pathMatch
    };
  }

  function listingPageNumber(url) {
    var match = /\/page\/(\d+)\/?$/i.exec(url.pathname);
    if (match) return Math.max(1, Number(match[1]));
    if (listingContext && listingContext.pageParam) {
      return Math.max(1, Number(url.searchParams.get(listingContext.pageParam)) || 1);
    }
    return 1;
  }

  function isListingPageUrl(value) {
    try {
      var url = new URL(value, window.location.origin);
      if (!listingContext || url.origin !== listingContext.origin) return false;
      var path = url.pathname.replace(/\/page\/\d+\/?$/i, "");
      if (!path.endsWith("/")) path += "/";
      if (path !== listingContext.basePath) return false;

      var params = Array.from(url.searchParams.entries())
        .filter(function (entry) {
          return ["q", "query", "s", "term", "buscar"].includes(entry[0].toLowerCase());
        })
        .sort(function (a, b) {
          return a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);
        })
        .map(function (entry) {
          return encodeURIComponent(entry[0]) + "=" + encodeURIComponent(entry[1]);
        }).join("&");
      return params === listingContext.paramsKey;
    } catch (error) {
      return false;
    }
  }

  function buildListingPageUrl(page) {
    var url = new URL(window.location.href);
    url.pathname = listingContext.basePath;
    url.searchParams.delete("page");
    url.searchParams.delete("p");

    if (page > 1) {
      if (listingContext.pathPagination || !listingContext.pageParam) {
        url.pathname = listingContext.basePath.replace(/\/$/, "") + "/page/" + page + "/";
      } else {
        url.searchParams.set(listingContext.pageParam, String(page));
      }
    }
    return url.href;
  }

  function persistFilterState() {
    if (!listingContext) return;
    try {
      var state = {
        selected: selected,
        selectedPriceRanges: selectedPriceRanges,
        selectedProductTypes: selectedProductTypes,
        savedAt: Date.now()
      };
      sessionStorage.setItem("sager-filter-state-v1:" + listingContext.key, JSON.stringify(state));
    } catch (error) {}
  }

  function restoreFilterState() {
    if (!listingContext) return;
    try {
      var raw = sessionStorage.getItem("sager-filter-state-v1:" + listingContext.key);
      if (!raw) return;
      var state = JSON.parse(raw);
      if (!state || Date.now() - Number(state.savedAt || 0) > 2 * 60 * 60 * 1000) {
        sessionStorage.removeItem("sager-filter-state-v1:" + listingContext.key);
        return;
      }
      selected = typeof state.selected === "string" ? state.selected : "";
      selectedPriceRanges = Array.isArray(state.selectedPriceRanges)
        ? state.selectedPriceRanges.filter(function (id) {
            return PRICE_RANGES.some(function (range) { return range.id === id; });
          }) : [];
      selectedProductTypes = Array.isArray(state.selectedProductTypes)
        ? state.selectedProductTypes.filter(function (id) {
            return PRODUCT_TYPES.some(function (type) { return type.id === id; });
          }) : [];
    } catch (error) {}
  }

  function updateTypeLocations() {
    if (!panel) return;
    var target = panel.querySelector(".sager-product-type-locations");
    if (!target) return;
    target.innerHTML = "";

    selectedProductTypes.forEach(function (typeId) {
      var type = PRODUCT_TYPES.find(function (item) { return item.id === typeId; });
      var pages = typePages[typeId] || [];
      if (!type || !pages.length) return;

      var block = document.createElement("div");
      block.className = "sager-product-type-location";
      var message = document.createElement("p");
      message.textContent = "Encontramos " + type.label.toLowerCase() + " en " +
        (pages.length === 1 ? "la página " : "las páginas ") + pages.join(", ") + ".";
      block.appendChild(message);

      var links = document.createElement("div");
      links.className = "sager-product-type-page-links";
      pages.forEach(function (page) {
        if (page === listingContext.currentPage) {
          var current = document.createElement("span");
          current.className = "sager-product-type-current-page";
          current.textContent = "Página " + page + " (actual)";
          links.appendChild(current);
          return;
        }
        var button = document.createElement("button");
        button.type = "button";
        button.className = "sager-filter-page-link";
        button.setAttribute("data-page", String(page));
        button.textContent = "Ir a página " + page;
        links.appendChild(button);
      });
      block.appendChild(links);
      target.appendChild(block);
    });
  }

  function updateProductTypeOptions(cards) {
    if (!panel) return;

    var available = typeScanReady
      ? PRODUCT_TYPES.filter(function (type) {
          return Array.isArray(typePages[type.id]) && typePages[type.id].length > 0;
        })
      : PRODUCT_TYPES.filter(function (type) {
          return cards.some(function (card) { return getProductType(card) === type.id; });
        });

    var section = panel.querySelector(".sager-product-type-filter");
    var options = panel.querySelector(".sager-product-type-options");
    if (!section || !options) return;

    section.hidden = available.length === 0;
    var existingInputs = Array.prototype.slice.call(
      options.querySelectorAll('input[name="sager-product-type"]')
    );
    var optionsSignature = available.map(function (type) {
      return type.id + ":" + (typePages[type.id] || []).join(",");
    }).join("|");

    if (renderedTypeOptionsSignature !== optionsSignature) {
      options.innerHTML = available.map(function (type) {
        var pages = typePages[type.id] || [];
        var pageText = typeScanReady && pages.length
          ? '<small class="sager-product-type-page-summary">Pág. ' + pages.join(", ") + '</small>'
          : "";
        return '<label><span><input type="checkbox" name="sager-product-type" value="' +
          type.id + '"> ' + type.label + '</span>' + pageText + '</label>';
      }).join("");
      renderedTypeOptionsSignature = optionsSignature;
    }

    options.querySelectorAll('input[name="sager-product-type"]').forEach(function (input) {
      input.checked = selectedProductTypes.indexOf(input.value) !== -1;
    });
    updateTypeLocations();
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
    persistFilterState();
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
            '<div class="sager-product-type-locations" aria-live="polite"></div>' +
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
        if (listingContext) {
          try { sessionStorage.removeItem("sager-filter-state-v1:" + listingContext.key); } catch (error) {}
        }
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
        persistFilterState();
        applyFilter();
      }

      var typeInput = event.target.closest('input[name="sager-product-type"]');
      if (typeInput) {
        selectedProductTypes = Array.prototype.slice.call(
          panel.querySelectorAll('input[name="sager-product-type"]:checked')
        ).map(function (input) { return input.value; });
        persistFilterState();
        applyFilter();
      }

      var pageButton = event.target.closest(".sager-filter-page-link");
      if (pageButton) {
        var targetPage = Number(pageButton.getAttribute("data-page"));
        if (Number.isInteger(targetPage) && targetPage > 0) {
          persistFilterState();
          window.location.assign(buildListingPageUrl(targetPage));
        }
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


  function scanListingPages() {
    if (!listingContext) return Promise.resolve();

    var cacheKey = "sager-filter-types-v1:" + listingContext.key;
    try {
      var cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
      if (cached && Date.now() - Number(cached.savedAt || 0) < 15 * 60 * 1000 &&
          cached.typePages && typeof cached.typePages === "object") {
        typePages = cached.typePages;
        typeScanReady = true;
        updateProductTypeOptions(getCards());
        return Promise.resolve();
      }
    } catch (error) {}

    var queue = [new URL(window.location.href)];
    var visited = Object.create(null);
    var pageMap = Object.create(null);
    var requestCount = 0;
    var scanFailures = 0;
    var maxPages = 40;

    function addCandidate(value) {
      if (!isListingPageUrl(value)) return;
      var url = new URL(value, window.location.origin);
      var page = listingPageNumber(url);
      if (page < 1 || visited[page] || queue.some(function (item) {
        return listingPageNumber(item) === page;
      })) return;
      queue.push(url);
    }

    function inspectPage(doc, pageNumber) {
      var pageTypes = Object.create(null);
      Array.prototype.forEach.call(doc.querySelectorAll(".js-item-product"), function (card) {
        var link = card.querySelector('a[href*="/productos/"]');
        var type = link ? getProductTypeFromUrl(link.href) : null;
        if (type) pageTypes[type] = true;
      });
      Object.keys(pageTypes).forEach(function (type) {
        if (!Array.isArray(pageMap[type])) pageMap[type] = [];
        pageMap[type].push(pageNumber);
      });

      Array.prototype.forEach.call(doc.querySelectorAll("a[href]"), function (link) {
        if (isListingPageUrl(link.href)) addCandidate(link.href);
      });
    }

    function next() {
      if (!queue.length || requestCount >= maxPages) {
        Object.keys(pageMap).forEach(function (type) {
          pageMap[type].sort(function (a, b) { return a - b; });
        });
        typePages = pageMap;
        typeScanReady = true;
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({
            savedAt: Date.now(),
            typePages: typePages
          }));
        } catch (error) {}
        updateProductTypeOptions(getCards());
        applyFilter();
        var status = panel && panel.querySelector(".sager-filter-status");
        if (status) {
          if (!catalogReady || !agotadosReady) {
            status.textContent = "No se pudo verificar toda la disponibilidad. Intenta recargar la página.";
          } else if (scanFailures) {
            status.textContent = "No se pudieron revisar todas las páginas. Se muestran los resultados encontrados.";
          } else {
            status.textContent = requestCount >= maxPages
              ? "Se revisaron las primeras " + maxPages + " páginas para localizar productos."
              : "Revisión de páginas completada.";
          }
        }
        return Promise.resolve();
      }

      var url = queue.shift();
      var pageNumber = listingPageNumber(url);
      if (visited[pageNumber]) return next();
      visited[pageNumber] = true;
      requestCount += 1;

      if (url.href === window.location.href) {
        inspectPage(document, pageNumber);
        return next();
      }

      return fetch(url.href, { credentials: "same-origin", cache: "force-cache" })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.text();
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, "text/html");
          inspectPage(doc, pageNumber);
        })
        .catch(function (error) {
          scanFailures += 1;
          console.warn("SAGER | No se pudo revisar la página " + pageNumber + ".", error);
        })
        .then(next);
    }

    var status = panel && panel.querySelector(".sager-filter-status");
    if (status) status.textContent = "Revisando las páginas de esta categoría…";
    return next();
  }

  function installStickyControlsOffset() {
    var controls = document.querySelector(".js-category-controls");
    var header = document.querySelector("header.js-head-main");
    if (!controls || !header) return;

    var lastHeight = 0;
    function updateOffset() {
      var height = Math.ceil(header.getBoundingClientRect().height);
      if (!height || height === lastHeight) return;
      lastHeight = height;
      controls.style.setProperty("--sager-category-controls-sticky-top", height + "px");
    }

    updateOffset();
    if (typeof ResizeObserver === "function") {
      var headerObserver = new ResizeObserver(updateOffset);
      headerObserver.observe(header);
    } else {
      window.addEventListener("resize", updateOffset, { passive: true });
    }
  }

  function installStickyTexture() {
    var controls = document.querySelector(".js-category-controls");
    var container = controls && controls.querySelector(".category-controls-container");
    if (!controls || !container) return;

    // La textura real de la tienda vive en body::before, que está fixed
    // respecto a la ventana. Replicamos ese mismo sistema de coordenadas.
    var texture = getComputedStyle(document.body, "::before");
    var bodyStyle = getComputedStyle(document.body);
    var image = texture.backgroundImage;

    if (!image || image === "none") {
      console.warn("SAGER | No se encontró la textura original en body::before.");
      return;
    }

    controls.style.setProperty("background-color", bodyStyle.backgroundColor || "#000", "important");
    controls.style.setProperty("background-image", image, "important");
    controls.style.setProperty("background-size", texture.backgroundSize, "important");
    controls.style.setProperty("background-repeat", texture.backgroundRepeat, "important");
    controls.style.setProperty("background-position", "0px 0px", "important");
    controls.style.setProperty("background-attachment", "fixed", "important");
    controls.style.setProperty("border-bottom", "1px solid #e5e5e5", "important");

    container.style.setProperty("background", "transparent", "important");
    container.style.setProperty("background-image", "none", "important");
  }

  function start() {
    if (!document.querySelector(".js-category-controls") ||
        !document.querySelector(".js-item-product")) return;

    installStickyControlsOffset();
    installStickyTexture();
    listingContext = getListingContext();
    restoreFilterState();
    installButtons();
    if (panel) {
      panel.querySelectorAll('input[name="sager-availability"]').forEach(function (input) {
        input.checked = input.value === selected;
      });
      panel.querySelectorAll('input[name="sager-price-range"]').forEach(function (input) {
        input.checked = selectedPriceRanges.indexOf(input.value) !== -1;
      });
    }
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

    // Guardar antes de cualquier navegación: paginación y filtros nativos incluidos.
    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest("a[href]");
      if (!link) return;
      if (isListingPageUrl(link.href)) persistFilterState();
    }, true);

    document.addEventListener("change", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      if (target.closest("#nav-filters, .js-filters, [data-component*='filter']")) {
        persistFilterState();
      }
    }, true);

    window.addEventListener("pagehide", persistFilterState);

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
      scanListingPages();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
(function () {
  "use strict";

  // Capa de presentación aislada. No se carga desde loader.js.
  if (window.__SAGER_GLOBAL_FILTER_PREVIEW_MODULE__) return;

  var PER_PAGE = 24;
  var STYLE_ID = "sager-global-preview-style";
  var PAGER_ID = "sager-global-preview-pagination";

  var priceRanges = [
    { id: "under-25", min: 0, max: 25 },
    { id: "25-50", min: 25, max: 50 },
    { id: "50-75", min: 50, max: 75 },
    { id: "75-100", min: 75, max: 100 },
    { id: "100-plus", min: 100, max: Infinity }
  ];

  var piecesRanges = [
    { id: "1-99", min: 1, max: 100 },
    { id: "100-249", min: 100, max: 250 },
    { id: "250-499", min: 250, max: 500 },
    { id: "500-999", min: 500, max: 1000 },
    { id: "1000-1999", min: 1000, max: 2000 },
    { id: "2000-plus", min: 2000, max: Infinity }
  ];

  function nameKey(value) {
    return String(value || "")
      .replace(/^\d{5,}\s*/, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es");
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      "#" + PAGER_ID + "{display:flex;justify-content:center;align-items:center;gap:16px;margin:20px auto;}" +
      "#" + PAGER_ID + " button{cursor:pointer;padding:8px 14px;}" +
      "#" + PAGER_ID + " button:disabled{cursor:default;opacity:.4;}";
    document.head.appendChild(style);
  }

  // Ajustar solo imágenes secundarias verticales; las horizontales y cuadradas
  // conservan íntegramente el comportamiento original del tema.
  function fitPortraitSecondaryImages(grid) {
    if (!grid) return;

    grid.querySelectorAll(".js-product-item-slider-slide-private").forEach(function (slide) {
      var siblings = Array.prototype.filter.call(slide.parentNode.children, function (node) {
        return node.matches && node.matches(".js-product-item-slider-slide-private");
      });
      if (siblings.indexOf(slide) <= 0) return;

      var img = slide.querySelector("img.js-product-item-image-private");
      if (!img) return;

      if (img.getAttribute("data-sager-portrait-fit-bound") === "1") return;
      img.setAttribute("data-sager-portrait-fit-bound", "1");
      function applyPortraitFit() {
        if (!img.naturalWidth || !img.naturalHeight) return;
        if (img.naturalHeight <= img.naturalWidth) return;

        slide.style.setProperty("display", "flex", "important");
        slide.style.setProperty("align-items", "center", "important");
        slide.style.setProperty("justify-content", "center", "important");

        [
          ["position", "static"],
          ["inset", "auto"],
          ["width", "auto"],
          ["height", "auto"],
          ["max-width", "100%"],
          ["max-height", "100%"],
          ["transform", "none"],
          ["object-fit", "contain"],
          ["object-position", "center"],
          ["display", "block"],
          ["margin", "0"]
        ].forEach(function (entry) {
          img.style.setProperty(entry[0], entry[1], "important");
        });
      }

      img.addEventListener("load", applyPortraitFit);
      if (img.complete && img.naturalWidth && img.naturalHeight) {
        applyPortraitFit();
      }
    });
  }

  function makePager(grid) {
    var existing = document.getElementById(PAGER_ID);
    if (existing) existing.remove();

    var pager = document.createElement("div");
    pager.id = PAGER_ID;
    pager.setAttribute("aria-label", "Paginación de productos");

    var previous = document.createElement("button");
    previous.type = "button";
    previous.textContent = "Anterior";

    var label = document.createElement("span");
    label.setAttribute("aria-live", "polite");

    var next = document.createElement("button");
    next.type = "button";
    next.textContent = "Siguiente";

    pager.append(previous, label, next);
    grid.insertAdjacentElement("afterend", pager);
    return { pager: pager, previous: previous, label: label, next: next };
  }

  function create(records, options) {
    options = options || {};
    if (!Array.isArray(records)) throw new Error("Se requiere el catálogo clasificado.");
    var grid = document.querySelector(".js-product-table");
    if (!grid) throw new Error("No se encontró .js-product-table.");

    var filters = Object.assign({
      availability: null,
      prices: [],
      types: [],
      themes: [],
      ages: [],
      pieces: [],
      years: [],
      sort: "featured",
      page: 1
    }, options.filters || {});
    filters.prices = Array.isArray(filters.prices) ? filters.prices.slice() : [];
    filters.types = Array.isArray(filters.types) ? filters.types.slice() : [];
    filters.themes = Array.isArray(filters.themes) ? filters.themes.slice() : [];
    filters.ages = Array.isArray(filters.ages) ? filters.ages.slice() : [];
    filters.pieces = Array.isArray(filters.pieces) ? filters.pieces.slice() : [];
    filters.years = Array.isArray(filters.years) ? filters.years.slice() : []

    // Respetar la página solicitada por Tienda Nube al reconstruir la vista previa.
    // Un page explícito en options.filters tiene prioridad sobre la URL.
    if (!options.filters || !Object.prototype.hasOwnProperty.call(options.filters, "page")) {
      var pathParts = window.location.pathname.split("/");
      var pageIndex = pathParts.indexOf("page");
      var pathPage = pageIndex >= 0 ? parseInt(pathParts[pageIndex + 1], 10) : 0;
      var currentUrl = new URL(window.location.href);
      var queryPage = parseInt(currentUrl.searchParams.get("page") ||
        currentUrl.searchParams.get("p") || "1", 10);
      filters.page = Math.max(1, pathPage || queryPage || 1);
    }

    var originalGridClass = grid.className;
    var originalGridHTML = grid.innerHTML;
    var pager = makePager(grid);
    var preview = {
      records: records,
      filters: filters,
      perPage: PER_PAGE,
      piecesRanges: piecesRanges,
      grid: grid,
      pagination: pager,
      getResults: getResults,
      render: render,
      destroy: destroy
    };

    function getResults() {
      // Extraer el nombre desde la tarjeta original; los registros clasificados
      // conservan el HTML y no necesariamente tienen product.title.
      var titleKeys = new Map();
      function getProductNameKey(product) {
        if (titleKeys.has(product)) return titleKeys.get(product);
        var title = product.title || "";
        if (!title && product.html) {
          var doc = new DOMParser().parseFromString(product.html, "text/html");
          var titleNode = doc.querySelector(".js-item-name, .js-product-name, .item-name, h3, h2");
          title = titleNode ? titleNode.textContent.trim() : "";
        }
        var key = nameKey(title);
        titleKeys.set(product, key);
        return key;
      }

      var result = records.filter(function (product) {
        var availability = Array.isArray(filters.availability)
          ? filters.availability
          : (filters.availability ? [filters.availability] : []);
        if (availability.length && !availability.some(function (key) { return !!product[key]; })) return false;

        if (filters.types.length && !filters.types.includes(product.type)) return false;
        if (filters.themes.length && !filters.themes.includes(product.theme)) return false;
        if (filters.ages.length && !(Array.isArray(product.ageRanges) && filters.ages.some(function (id) { return product.ageRanges.includes(id); }))) return false;
        if (filters.years.length && !filters.years.includes(String(product.year))) return false;
        if (filters.pieces.length) {
          var piecesMatch = filters.pieces.some(function (id) {
            var range = piecesRanges.find(function (item) { return item.id === id; });
            return range && product.pieces !== null && product.pieces >= range.min && product.pieces < range.max;
          });
          if (!piecesMatch) return false;
        }

        if (filters.prices.length) {
          var match = filters.prices.some(function (id) {
            var range = priceRanges.find(function (item) { return item.id === id; });
            return range && product.price !== null &&
              product.price >= range.min && product.price < range.max;
          });
          if (!match) return false;
        }
        return true;
      });

      if (filters.sort === "name-asc") {
        result.sort(function (a, b) {
          return getProductNameKey(a).localeCompare(getProductNameKey(b), "es") || a.page - b.page || a.index - b.index;
        });
      } else if (filters.sort === "name-desc") {
        result.sort(function (a, b) {
          return getProductNameKey(b).localeCompare(getProductNameKey(a), "es") || a.page - b.page || a.index - b.index;
        });
      } else if (filters.sort === "price-asc" || filters.sort === "price-desc") {
        var direction = filters.sort === "price-asc" ? 1 : -1;
        result.sort(function (a, b) {
          if (a.price === null) return b.price === null ? (a.page - b.page || a.index - b.index) : 1;
          if (b.price === null) return -1;
          return (a.price - b.price) * direction || a.page - b.page || a.index - b.index;
        });
      } else {
        result.sort(function (a, b) { return a.page - b.page || a.index - b.index; });
      }

      // Si solo hay precio y el orden es Destacados, aplicar menor a mayor.
      if (filters.sort === "featured" && filters.prices.length) {
        result.sort(function (a, b) {
          if (a.price == null) return b.price == null ? (a.page - b.page || a.index - b.index) : 1;
          if (b.price == null) return -1;
          return (a.price - b.price) || a.page - b.page || a.index - b.index;
        });
      }
      return result;
    }

    function render() {
      var results = getResults();
      var totalPages = Math.max(1, Math.ceil(results.length / PER_PAGE));
      filters.page = Math.min(Math.max(1, Number(filters.page) || 1), totalPages);

      grid.querySelectorAll(".js-product-item-slider-container-private").forEach(function (slider) {
        if (slider.swiper && !slider.swiper.destroyed) slider.swiper.destroy(true, true);
      });
      grid.innerHTML = "";

      var start = (filters.page - 1) * PER_PAGE;
      var visible = results.slice(start, start + PER_PAGE);
      var prefix = "sager-filter-preview-" + Date.now();

      visible.forEach(function (product, index) {
        var doc = new DOMParser().parseFromString(product.html || "", "text/html");
        var original = doc.querySelector(".js-item-product");
        if (!original) return;

        var card = document.importNode(original, true);
        var id = prefix + "-" + index;
        card.querySelectorAll("[data-item-slider-id]").forEach(function (element) {
          element.setAttribute("data-item-slider-id", id);
        });
        card.querySelectorAll("[data-slider-observed]").forEach(function (element) {
          element.removeAttribute("data-slider-observed");
        });
        Object.assign(card.style, {
          width: "100%", maxWidth: "100%", minWidth: "0", margin: "0",
          float: "none", boxSizing: "border-box"
        });
        grid.appendChild(card);
      });

      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          try {
            if (!window.LS || typeof LS.productItemSlider !== "function") return;
            var manager = LS.productItemSlider();
            grid.querySelectorAll(".js-product-item-slider-container-private").forEach(function (slider) {
              var sliderId = slider.getAttribute("data-item-slider-id");
              if (sliderId) manager.initializeProductItemSlider(sliderId);
            });
            fitPortraitSecondaryImages(grid);
          } catch (error) {
            console.warn("SAGER | No se pudo reinicializar Swiper:", error);
          }
        });
      });

      pager.label.textContent = "Página " + filters.page + " de " + totalPages;
      pager.previous.disabled = filters.page === 1;
      pager.next.disabled = filters.page === totalPages;
      pager.previous.onclick = function () {
        if (filters.page > 1) { filters.page -= 1; render(); }
      };
      pager.next.onclick = function () {
        if (filters.page < totalPages) { filters.page += 1; render(); }
      };

      preview.lastRender = {
        matches: results.length,
        page: filters.page,
        totalPages: totalPages,
        visible: visible.length
      };
      return preview.lastRender;
    }

    function destroy() {
      grid.querySelectorAll(".js-product-item-slider-container-private").forEach(function (slider) {
        if (slider.swiper && !slider.swiper.destroyed) slider.swiper.destroy(true, true);
      });
      var pagerNode = document.getElementById(PAGER_ID);
      if (pagerNode) pagerNode.remove();
      grid.className = originalGridClass;
      grid.innerHTML = originalGridHTML;
      delete window.__SAGER_GLOBAL_FILTER_PREVIEW__;
      return true;
    }

    ensureStyles();
    window.__SAGER_GLOBAL_FILTER_PREVIEW__ = preview;
    return preview;
  }

  function prepare(onStage) {
    var engine = window.__SAGER_GLOBAL_FILTER_ENGINE_V1__;
    var classifier = window.__SAGER_GLOBAL_CLASSIFIER_V1__;
    if (!engine || !classifier) throw new Error("Faltan el motor global o el clasificador.");
    function stage(value) {
      if (typeof onStage === "function") onStage(value);
    }

    var state = engine.getState();
    stage("collecting");
    var collected = state && state.status === "complete"
      ? Promise.resolve(state)
      : engine.run();

    return collected.then(function (catalog) {
      if (!catalog || catalog.status !== "complete") {
        throw new Error("La recopilación no está completa; estado: " + (catalog && catalog.status));
      }
      stage("preparing");
      return classifier.load(catalog.products);
    }).then(function (classified) {
      stage("activating");
      window.__SAGER_CLASSIFIED_PRODUCTS__ = classified.records;
      var preview = create(classified.records);
      var integration = window.__SAGER_GLOBAL_FILTER_INTEGRATION_V1__;
      if (!integration || typeof integration.connect !== "function") {
        preview.destroy();
        throw new Error("Falta el adaptador de integración global.");
      }
      var report = integration.connect();
      return { preview: preview, classification: classified.stats, integration: report };
    });
  }

  window.__SAGER_GLOBAL_FILTER_PREVIEW_MODULE__ = {
    version: "1.0.0",
    create: create,
    prepare: prepare,
    priceRanges: priceRanges.slice(),
    piecesRanges: piecesRanges.slice(),
    perPage: PER_PAGE,
    fitPortraitSecondaryImages: fitPortraitSecondaryImages
  };

  console.info("SAGER | Módulo de presentación global aislado preparado. Ejecuta __SAGER_GLOBAL_FILTER_PREVIEW_MODULE__.prepare() para probarlo.");
})();
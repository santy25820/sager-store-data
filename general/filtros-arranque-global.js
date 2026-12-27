(function () {
  "use strict";

  // Arranque experimental: solo se ejecuta en listados de categorías/búsqueda.
  // No modifica loader.js ni sustituye los módulos funcionales existentes.
  if (window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__) return;

  var scriptUrl = document.currentScript && document.currentScript.src
    ? document.currentScript.src
    : "";
  var generalIndex = scriptUrl.lastIndexOf("general/");
  var BASE = window.__SAGER_GLOBAL_FILTER_ASSET_BASE_V1__ ||
    (generalIndex >= 0
      ? scriptUrl.slice(0, generalIndex)
      : "https://raw.githubusercontent.com/santy25820/sager-store-data/1160d0fcf1e17267660f4a889a033e65a838f19b/");
  var STORAGE_PREFIX = "sager-global-filters-v2:";

  function isProductPage() {
    return /^\/productos\/[^/]+\/?$/.test(window.location.pathname);
  }

  function listingReady() {
    return !isProductPage() &&
      !!document.querySelector(".js-category-controls") &&
      !!document.querySelector(".js-product-table") &&
      !!document.querySelector(".js-item-product");
  }

  function waitForListing(timeoutMs) {
    if (listingReady()) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var observer = null;
      var done = false;
      var timeout = window.setTimeout(function () { finish(false); }, timeoutMs);
      function finish(found) {
        if (done) return;
        done = true;
        window.clearTimeout(timeout);
        if (observer) observer.disconnect();
        resolve(found);
      }
      observer = new MutationObserver(function () {
        if (listingReady()) finish(true);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      if (listingReady()) finish(true);
    });
  }

  function listingStorageKey() {
    var url = new URL(window.location.href);
    var path = url.pathname.replace(/\/page\/\d+\/?$/i, "");
    if (!path.endsWith("/")) path += "/";
    var entries = Array.from(url.searchParams.entries()).filter(function (entry) {
      return !["page", "p", "sort_by"].includes(entry[0].toLowerCase());
    }).sort(function (a, b) {
      return a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);
    });
    return STORAGE_PREFIX + url.origin + path + JSON.stringify(entries);
  }

  function readSavedState(key) {
    try {
      var raw = window.sessionStorage.getItem(key);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || !saved.state) return null;
      if (Date.now() - Number(saved.savedAt || 0) > 12 * 60 * 60 * 1000) {
        window.sessionStorage.removeItem(key);
        return null;
      }
      return saved.state;
    } catch (error) {
      console.warn("SAGER | No se pudo leer el estado guardado de filtros.", error);
      return null;
    }
  }

  function writeState(key, preview) {
    if (!preview || !preview.filters) return;
    var state = preview.filters;
    var payload = {
      version: 1,
      savedAt: Date.now(),
      state: {
        availability: Array.isArray(state.availability)
          ? state.availability.slice()
          : (state.availability ? [state.availability] : []),
        types: Array.isArray(state.types) ? state.types.slice() : [],
        prices: Array.isArray(state.prices) ? state.prices.slice() : [],
        themes: Array.isArray(state.themes) ? state.themes.slice() : [],
        ages: Array.isArray(state.ages) ? state.ages.slice() : [],
        pieces: Array.isArray(state.pieces) ? state.pieces.slice() : [],
        years: Array.isArray(state.years) ? state.years.slice() : [],
        sort: state.sort || "featured",
        page: Math.max(1, Number(state.page) || 1)
      }
    };
    try {
      window.sessionStorage.setItem(key, JSON.stringify(payload));
    } catch (error) {
      console.warn("SAGER | No se pudo guardar el estado de filtros.", error);
    }
  }

  function loadScript(id, path, globalName) {
    if (globalName && window[globalName]) return Promise.resolve();
    var marker = document.getElementById(id);
    if (marker && marker.dataset.sagerState === "loaded") return Promise.resolve();
    return fetch(BASE + path, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (code) {
        new Function(code);
        (0, eval)(code);
        if (globalName && !window[globalName]) {
          throw new Error("El módulo no registró " + globalName);
        }
        var loaded = marker || document.createElement("meta");
        loaded.id = id;
        loaded.dataset.sagerState = "loaded";
        if (!marker) document.head.appendChild(loaded);
        return true;
      })
      .catch(function (error) {
        if (marker) marker.remove();
        throw new Error("No se pudo cargar " + path + ": " + error.message);
      });
  }

  function loadStyles() {
    var id = "sager-global-filter-ui-css-v1";
    var existing = document.getElementById(id);
    if (existing && existing.dataset.sagerState === "loaded") return Promise.resolve();
    return fetch(BASE + "general/filtros-interfaz-global.css", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status + " al descargar el CSS.");
        return response.text();
      })
      .then(function (css) {
        var style = existing || document.createElement("style");
        style.id = id;
        style.dataset.sagerState = "loaded";
        style.textContent = css;
        if (!existing) document.head.appendChild(style);
        return true;
      })
      .catch(function (error) {
        if (existing) existing.remove();
        throw new Error("No se pudo cargar el CSS de la interfaz global: " + error.message);
      });
  }

  function persistOnPreviewChanges(preview, key) {
    var grid = preview.grid;
    var pager = preview.pagination && preview.pagination.pager;
    var scheduled = false;
    function scheduleSave() {
      if (scheduled) return;
      scheduled = true;
      window.setTimeout(function () {
        scheduled = false;
        writeState(key, preview);
      }, 0);
    }
    var observer = new MutationObserver(scheduleSave);
    if (grid) observer.observe(grid, { childList: true, subtree: true });
    if (pager) observer.observe(pager, { childList: true, subtree: true, characterData: true });
    document.addEventListener("change", onChange, true);
    function onChange(event) {
      if (event.target && event.target.closest &&
          event.target.closest(".sager-global-ui-actions, .sager-global-ui-backdrop")) {
        scheduleSave();
      }
    }
    return function () {
      observer.disconnect();
      document.removeEventListener("change", onChange, true);
    };
  }

  function start() {
    if (window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__) {
      return Promise.resolve(window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__);
    }
    if (window.__SAGER_CUSTOM_FILTERS_V1__) {
      throw new Error("El filtro anterior está activo; se evita ejecutar dos interfaces.");
    }
    var engine = window.__SAGER_GLOBAL_FILTER_ENGINE_V1__;
    var classifier = window.__SAGER_GLOBAL_CLASSIFIER_V1__;
    var integration = window.__SAGER_GLOBAL_FILTER_INTEGRATION_V1__;
    var previewModule = window.__SAGER_GLOBAL_FILTER_PREVIEW_MODULE__;
    var uiModule = window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__;
    if (!engine || !classifier || !integration || !previewModule || !uiModule) {
      throw new Error("No están disponibles todos los módulos globales.");
    }

    // Aplicar el ajuste de proporciones también a las tarjetas nativas,
    // sin reconstruir la cuadrícula ni esperar a que terminen los filtros.
    var nativeProductGrid = document.querySelector(".js-product-table");
    var portraitObserver = null;
    function fitNativePortraitImages() {
      if (nativeProductGrid && typeof previewModule.fitPortraitSecondaryImages === "function") {
        previewModule.fitPortraitSecondaryImages(nativeProductGrid);
      }
    }
    fitNativePortraitImages();
    if (nativeProductGrid && typeof MutationObserver === "function") {
      portraitObserver = new MutationObserver(fitNativePortraitImages);
      portraitObserver.observe(nativeProductGrid, { childList: true, subtree: true });
    }

    var key = listingStorageKey();
    var saved = readSavedState(key);
    if (typeof uiModule.mountLoading === "function") uiModule.mountLoading();
    return previewModule.prepare(function (stage) {
      if (window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__) {
        window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__.setStage(stage);
      }
    }).then(function (result) {
      var preview = result.preview;
      if (saved) {
        preview.filters.availability = saved.availability || [];
        preview.filters.types = saved.types || [];
        preview.filters.prices = saved.prices || [];
        preview.filters.themes = saved.themes || [];
        preview.filters.ages = saved.ages || [];
        preview.filters.pieces = saved.pieces || [];
        preview.filters.years = saved.years || [];
        preview.filters.sort = saved.sort || "featured";

        // La página guardada solo pertenece a la paginación propia cuando
        // existe algún filtro u orden personalizado. Sin ellos, manda la URL nativa.
        var hasSavedCustomMode =
          preview.filters.availability.length > 0 ||
          preview.filters.types.length > 0 ||
          preview.filters.prices.length > 0 ||
          preview.filters.themes.length > 0 ||
          preview.filters.ages.length > 0 ||
          preview.filters.pieces.length > 0 ||
          preview.filters.years.length > 0 ||
          preview.filters.sort !== "featured";
        if (hasSavedCustomMode) {
          preview.filters.page = Math.max(1, Number(saved.page) || 1);
          preview.render();
        }
      }
      var ui = uiModule.mount();
      var stopPersistence = persistOnPreviewChanges(preview, key);
      writeState(key, preview);
      window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__ = {
        version: "1.0.0",
        preview: preview,
        ui: ui,
        destroy: function () {
          if (portraitObserver) portraitObserver.disconnect();
          stopPersistence();
          if (window.__SAGER_GLOBAL_FILTER_UI_V1__) window.__SAGER_GLOBAL_FILTER_UI_V1__.destroy();
          if (window.__SAGER_GLOBAL_FILTER_PREVIEW__) window.__SAGER_GLOBAL_FILTER_PREVIEW__.destroy();
          delete window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__;
          return true;
        }
      };
      console.info("SAGER | Arranque global completado.", {
        productos: preview.records.length,
        resultados: preview.getResults().length,
        pagina: preview.filters.page,
        orden: preview.filters.sort,
        estadoRestaurado: !!saved,
        version: "1.0.0"
      });
      return window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_V1__;
    });
  }

  window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_MODULE_V1__ = {
    version: "1.0.0",
    start: function () {
      // Descargar recursos independientes en paralelo con el render de Tienda Nube.
      // Los módulos solo registran sus APIs; el montaje espera al listado real.
      return Promise.all([
        loadStyles(),
        loadScript("sager-global-filter-engine-js-v1", "general/filtros-motor-global.js", "__SAGER_GLOBAL_FILTER_ENGINE_V1__"),
        loadScript("sager-global-filter-classifier-js-v1", "general/filtros-clasificador-global.js", "__SAGER_GLOBAL_CLASSIFIER_V1__"),
        loadScript("sager-global-filter-integration-js-v1", "general/filtros-integracion-global.js", "__SAGER_GLOBAL_FILTER_INTEGRATION_V1__"),
        loadScript("sager-global-filter-preview-js-v1", "general/filtros-preview-global.js", "__SAGER_GLOBAL_FILTER_PREVIEW_MODULE__"),
        loadScript("sager-global-filter-ui-js-v1", "general/filtros-interfaz-global.js", "__SAGER_GLOBAL_FILTER_UI_MODULE_V1__")
      ]).then(function () {
        return waitForListing(10000);
      }).then(function (found) {
        if (!found) throw new Error("No se detectó un listado de productos de Sager.");
        if (window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__ &&
            typeof window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__.mountLoading === "function") {
          window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__.mountLoading();
        }
        return start();
      }).catch(function (error) {
        if (window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__) {
          window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__.setStage("error");
        }
        throw error;
      });
    }
  };

  console.info("SAGER | Módulo de arranque y persistencia preparado. Ejecuta __SAGER_GLOBAL_FILTER_BOOTSTRAP_MODULE_V1__.start() para probarlo.");
})();
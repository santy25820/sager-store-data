(function () {
  "use strict";

  if (window.__SAGER_GLOBAL_CLASSIFIER_V1__) return;

  var API = "https://sager-etiquetas.santy25820.workers.dev";
  var AGOTADOS_URL = "https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@0c8e89d17cd8f67bdf34b97b97caa28f02c2d207/productos/agotados.json";
  var MONTHS_TZ = "America/Guayaquil";
  var TECHNICAL_CATALOG_PATH = "productos/datos-lego.json";

  function normalizePath(value) {
    try {
      var url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin) return null;
      return url.pathname.replace(/\/+$/, "") + "/";
    } catch (error) { return null; }
  }

  function monthIndexNow() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: MONTHS_TZ, year: "numeric", month: "2-digit"
    }).formatToParts(new Date());
    var year = Number(parts.find(function (p) { return p.type === "year"; }).value);
    var month = Number(parts.find(function (p) { return p.type === "month"; }).value);
    return year * 12 + month - 1;
  }

  function launchType(month) {
    var match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month || "");
    if (!match) return null;
    var target = Number(match[1]) * 12 + Number(match[2]) - 1;
    var difference = monthIndexNow() - target;
    if (difference < 0) return "preventa";
    return difference <= 1 ? "novedad" : null;
  }

  function typeFromPath(path) {
    var slug = (path || "").split("/").filter(Boolean).pop() || "";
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

  function readPrice(record) {
    if (Number.isFinite(record.price) && record.price > 0) return record.price;
    var doc = new DOMParser().parseFromString(record.html || "", "text/html");
    var node = doc.querySelector(".item-price-container .js-price-display[data-product-price]");
    if (!node) return null;
    var raw = Number(node.getAttribute("data-product-price"));
    return Number.isFinite(raw) && raw > 0 ? raw / 100 : null;
  }

  function readDomLabel(record) {
    var doc = new DOMParser().parseFromString(record.html || "", "text/html");
    var label = doc.querySelector(".sager-product-label");
    if (!label) return null;
    var classes = label.classList;
    if (classes.contains("sager-product-label--agotado")) return "agotado";
    if (classes.contains("sager-product-label--retirada")) return "retirada";
    if (classes.contains("sager-product-label--preventa")) return "preventa";
    if (classes.contains("sager-product-label--novedad")) return "novedad";
    return null;
  }

  function canonicalTheme(value) {
    var normalized = String(value || "").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/®|™/g, "").replace(/\s+/g, " ");
    if (["creator", "lego creator", "3 en 1", "creator 3 en 1", "lego creator 3 en 1"].includes(normalized)) {
      return "Creator 3 en 1";
    }
    return String(value || "").trim();
  }

  function ageRangeIds(value) {
    var normalized = String(value || "").replace("½", ".5").replace(",", ".");
    var match = normalized.match(/\d+(?:\.\d+)?/);
    if (!match) return [];
    var age = Number(match[0]);
    if (!Number.isFinite(age)) return [];
    if (age < 4) return ["age-1-5-3"];
    if (age < 6) return ["age-4-5"];
    if (age < 9) return ["age-6-8"];
    if (age < 13) return ["age-9-12"];
    if (age < 18) return ["age-13-17"];
    return ["age-18-plus"];
  }

  function classify(record, catalogProducts, soldOutPaths, technicalByPath) {
    var path = normalizePath(record.path || record.key);
    var data = path ? catalogProducts[path] || null : null;
    var technical = path ? technicalByPath[path] || null : null;
    var price = readPrice(record);
    var domLabel = readDomLabel(record);
    var agotado = !!(path && soldOutPaths[path]) || domLabel === "agotado";
    var needsReview = !!(data && data.needsReview);
    var retirada = !agotado && (
      !!(data && data.retirement && data.retirement.detected) ||
      domLabel === "retirada"
    );
    var launch = !agotado && !needsReview && !retirada
      ? launchType(data && data.launchMonth) : null;
    var preventa = !agotado && !needsReview && !retirada &&
      (launch === "preventa" || domLabel === "preventa");
    var novedad = !agotado && !needsReview && !retirada &&
      (launch === "novedad" || domLabel === "novedad");
    var disponible = price !== null && !preventa && !agotado;

    return Object.assign({}, record, {
      path: path,
      price: price,
      type: typeFromPath(path),
      theme: technical && typeof technical.theme === "string" && technical.theme.trim() ? canonicalTheme(technical.theme) : null,
      age: technical && typeof technical.age === "string" && technical.age.trim() ? technical.age.trim() : null,
      ageRanges: technical && technical.age ? ageRangeIds(technical.age) : [],
      pieces: technical && Number.isFinite(Number(technical.pieces)) && Number(technical.pieces) > 0 ? Number(technical.pieces) : null,
      year: technical && /^\d{4}$/.test(String(technical.year || "")) ? Number(technical.year) : null,
      preventa: preventa,
      novedad: novedad,
      disponible: disponible,
      agotado: agotado,
      retirada: retirada,
      classificationReady: true,
      classificationSource: {
        worker: !!data,
        domLabel: domLabel,
        soldOutFile: !!(path && soldOutPaths[path]),
        needsReview: needsReview,
        technicalCatalog: !!technical
      }
    });
  }

  var api = {
    version: "1.1.0",
    load: function (records) {
      if (!Array.isArray(records)) return Promise.reject(new Error("Se requiere una lista de productos."));
      var assetBase = window.__SAGER_GLOBAL_FILTER_ASSET_BASE_V1__ || "";
      if (!assetBase) return Promise.reject(new Error("No está definida la ruta versionada del catálogo técnico."));
      return Promise.all([
        fetch(API + "/catalog.json", { credentials: "omit", cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("No se pudo cargar catalog.json: HTTP " + r.status);
          return r.json();
        }),
        fetch(AGOTADOS_URL, { credentials: "omit", cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("No se pudo cargar agotados.json: HTTP " + r.status);
          return r.json();
        }),
        fetch(assetBase + TECHNICAL_CATALOG_PATH, { credentials: "omit", cache: "force-cache" }).then(function (r) {
          if (!r.ok) throw new Error("No se pudo cargar datos-lego.json: HTTP " + r.status);
          return r.json();
        })
      ]).then(function (loaded) {
        var products = loaded[0] && loaded[0].products || {};
        var technicalProducts = loaded[2] && loaded[2].products || {};
        var technicalByPath = Object.create(null);
        Object.keys(technicalProducts).forEach(function (number) {
          var product = technicalProducts[number];
          var technicalPath = product && product.productUrl ? normalizePath(product.productUrl) : null;
          if (technicalPath) technicalByPath[technicalPath] = product;
        });
        var soldOutPaths = Object.create(null);
        (loaded[1] && Array.isArray(loaded[1].urls) ? loaded[1].urls : []).forEach(function (url) {
          var path = normalizePath(url);
          if (path) soldOutPaths[path] = true;
        });
        var classified = records.map(function (record) {
          return classify(record, products, soldOutPaths, technicalByPath);
        });
        return {
          records: classified,
          stats: {
            total: classified.length,
            workerMatches: classified.filter(function (p) { return p.classificationSource.worker; }).length,
            preventa: classified.filter(function (p) { return p.preventa; }).length,
            novedad: classified.filter(function (p) { return p.novedad; }).length,
            disponible: classified.filter(function (p) { return p.disponible; }).length,
            agotado: classified.filter(function (p) { return p.agotado; }).length,
            retirada: classified.filter(function (p) { return p.retirada; }).length,
            withoutPrice: classified.filter(function (p) { return p.price === null; }).length,
            unclassifiedType: classified.filter(function (p) { return !p.type; }).length,
            technicalMatches: classified.filter(function (p) { return p.classificationSource.technicalCatalog; }).length,
            withTheme: classified.filter(function (p) { return !!p.theme; }).length,
            withAge: classified.filter(function (p) { return !!p.age; }).length,
            withPieces: classified.filter(function (p) { return p.pieces !== null; }).length,
            withYear: classified.filter(function (p) { return p.year !== null; }).length
          }
        };
      });
    },
    classify: classify
  };

  window.__SAGER_GLOBAL_CLASSIFIER_V1__ = api;
  console.info("SAGER | Clasificador global aislado preparado.");
})();
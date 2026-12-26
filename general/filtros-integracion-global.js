(function () {
  "use strict";

  if (window.__SAGER_GLOBAL_FILTER_INTEGRATION_V1__) return;

  var FIELDS = [
    "title", "price", "type", "preventa", "novedad",
    "agotado", "retirada", "disponible",
    "classificationReady", "classificationSource"
  ];

  function installAutomaticPriceSort(preview) {
    if (preview.__sagerAutomaticPriceSortInstalled) return false;

    var originalGetResults = preview.getResults;
    if (typeof originalGetResults !== "function") {
      throw new Error("El motor preview no expone getResults().");
    }

    preview.getResults = function () {
      var results = originalGetResults();

      if (
        preview.filters &&
        preview.filters.sort === "featured" &&
        Array.isArray(preview.filters.prices) &&
        preview.filters.prices.length > 0
      ) {
        results.sort(function (a, b) {
          if (a.price == null) return b.price == null ? (a.page - b.page || a.index - b.index) : 1;
          if (b.price == null) return -1;
          return (a.price - b.price) || a.page - b.page || a.index - b.index;
        });
      }

      return results;
    };

    preview.__sagerAutomaticPriceSortInstalled = true;
    return true;
  }

  function connect() {
    var preview = window.__SAGER_GLOBAL_FILTER_PREVIEW__;
    var classified = window.__SAGER_CLASSIFIED_PRODUCTS__;

    if (!preview || !Array.isArray(preview.records)) {
      throw new Error("No está disponible el preview global.");
    }
    if (!Array.isArray(classified)) {
      throw new Error("No está disponible el catálogo clasificado.");
    }

    var byKey = new Map();
    classified.forEach(function (item) {
      if (!item || !item.key || byKey.has(item.key)) {
        throw new Error("El catálogo clasificado contiene una clave vacía o duplicada.");
      }
      byKey.set(item.key, item);
    });

    var records = preview.records;
    var missing = [];
    var htmlMismatches = [];
    var typeCorrections = 0;
    var merged = 0;

    records.forEach(function (record) {
      var source = byKey.get(record.key);
      if (!source) {
        missing.push(record.key);
        return;
      }

      if (record.html !== source.html) htmlMismatches.push(record.key);

      var previousType = record.type;
      FIELDS.forEach(function (field) {
        if (source[field] !== undefined) record[field] = source[field];
      });

      if (previousType !== record.type) typeCorrections += 1;
      merged += 1;
    });

    var report = {
      originalRecords: records.length,
      classifiedRecords: classified.length,
      merged: merged,
      missing: missing,
      duplicateClassifiedKeys: classified.length - byKey.size,
      htmlMismatches: htmlMismatches,
      typeCorrections: typeCorrections,
      ready: missing.length === 0 &&
        htmlMismatches.length === 0 &&
        records.length === classified.length &&
        merged === records.length
    };

    if (!report.ready) {
      throw new Error("La integración no superó la validación: " + JSON.stringify(report));
    }

    report.automaticPriceSortInstalled = installAutomaticPriceSort(preview);
    return report;
  }

  window.__SAGER_GLOBAL_FILTER_INTEGRATION_V1__ = {
    connect: connect,
    version: "1.1.0"
  };

  console.info("SAGER | Adaptador de integración preparado. Ejecuta __SAGER_GLOBAL_FILTER_INTEGRATION_V1__.connect() para validar y conectar.");
})();
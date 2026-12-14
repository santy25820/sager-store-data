(function () {
  "use strict";

  // Permite desactivar los módulos desde la página anfitriona si fuera necesario.
  if (window.__SAGER_DISABLE_EXTERNAL_MODULES__ === true) return;

  // El editor de Tienda Nube suele mostrar la tienda dentro de un marco.
  // No ejecutar módulos externos dentro de un iframe de edición/preview.
  try {
    if (window.top !== window.self) {
      console.info("SAGER | Módulos externos omitidos dentro de un iframe.");
      return;
    }
  } catch (error) {
    return;
  }

  var STATE_KEY = "__SAGER_EXTERNAL_LOADER_V2__";
  if (window[STATE_KEY] === "loaded" || window[STATE_KEY] === "loading") return;
  window[STATE_KEY] = "loading";

  var currentScript = document.currentScript;
  var scriptUrl = currentScript && currentScript.src ? currentScript.src : "";
  var BASE = scriptUrl.replace(/loader\.js(?:\?.*)?$/, "");
  var CATALOGO_API = "https://sager-catalogo.santy25820.workers.dev";

  if (!BASE || BASE === scriptUrl) {
    window[STATE_KEY] = "failed";
    console.error("SAGER | No se pudo determinar la ruta base de los módulos.");
    return;
  }

  window.SAGER_CATALOGO_API = CATALOGO_API;
  window.__SAGER_ASSET_PROMISES__ = window.__SAGER_ASSET_PROMISES__ || {};

  function ready() {
    if (document.readyState !== "loading") return Promise.resolve();
    return new Promise(function (resolve) {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  function loadCSS(id, path) {
    var existing = document.getElementById(id);
    if (existing && existing.dataset.sagerState === "loaded") {
      return Promise.resolve();
    }
    if (window.__SAGER_ASSET_PROMISES__[id]) {
      return window.__SAGER_ASSET_PROMISES__[id];
    }

    var link = existing || document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = BASE + path;
    link.dataset.sagerState = "loading";

    var promise = new Promise(function (resolve, reject) {
      link.onload = function () {
        link.dataset.sagerState = "loaded";
        resolve();
      };
      link.onerror = function () {
        link.remove();
        delete window.__SAGER_ASSET_PROMISES__[id];
        reject(new Error("No se pudo cargar " + path));
      };
      if (!existing) document.head.appendChild(link);
    });

    window.__SAGER_ASSET_PROMISES__[id] = promise;
    return promise;
  }

  function loadJS(id, path) {
    var existing = document.getElementById(id);
    if (existing && existing.dataset.sagerState === "loaded") {
      return Promise.resolve();
    }
    if (window.__SAGER_ASSET_PROMISES__[id]) {
      return window.__SAGER_ASSET_PROMISES__[id];
    }

    var script = existing || document.createElement("script");
    script.id = id;
    script.src = BASE + path;
    script.async = false;
    script.dataset.sagerState = "loading";

    var promise = new Promise(function (resolve, reject) {
      script.onload = function () {
        script.dataset.sagerState = "loaded";
        resolve();
      };
      script.onerror = function () {
        script.remove();
        delete window.__SAGER_ASSET_PROMISES__[id];
        reject(new Error("No se pudo cargar " + path));
      };
      if (!existing) document.head.appendChild(script);
    });

    window.__SAGER_ASSET_PROMISES__[id] = promise;
    return promise;
  }

  function isCheckoutPage() {
    return window.location.pathname.replace(/\/+$/, "") === "/finalizar-pedido";
  }

  function hasProductContent() {
    return /^\/productos\/[^/]+\/?$/.test(window.location.pathname) ||
      !!document.querySelector('a[href*="/productos/"]');
  }

  ready().then(function () {
    return loadCSS("sager-footer-css-v2", "checkout/footer.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el CSS general.", error);
  }).then(function () {
    var prerequisites = isCheckoutPage()
      ? loadJS("sager-destinos-js-v2", "destinos.js")
      : Promise.resolve();

    return prerequisites.then(function () {
      return loadJS("sager-footer-js-v2", "checkout/footer.js");
    });
  }).then(function () {
    return loadCSS("sager-general-css-v1", "general.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS general de interfaz.", error);
      });
  }).then(function () {
    return loadCSS("sager-ayuda-css-v1", "ayuda/ayuda.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS del Centro de ayuda.", error);
      })
      .then(function () {
        return loadJS("sager-ayuda-js-v1", "ayuda/ayuda.js");
      });
  }).then(function () {
    if (!hasProductContent() || isCheckoutPage()) return;

    return loadCSS("sager-productos-css-v2", "productos/productos.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS de productos.", error);
      })
      .then(function () {
        return loadJS("sager-productos-js-v2", "productos/productos.js");
      });
  }).then(function () {
    window[STATE_KEY] = "loaded";
    console.info("SAGER | Cargador externo v2 completado.");
  }).catch(function (error) {
    window[STATE_KEY] = "failed";
    console.error("SAGER | Error al cargar los módulos externos.", error);
  });
})();

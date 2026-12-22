(function () {
  "use strict";
  if (window.location.pathname !== "/contacto" && window.location.pathname !== "/contacto/") return;
  if (window.__SAGER_CONTACT_ASSET_LOADER_V2__) return;
  window.__SAGER_CONTACT_ASSET_LOADER_V2__ = true;

  var VERSION = "665196c3370c8d6fa596ee15dd639ce41c933249";
  var BASE = "https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@" + VERSION + "/pagina-contacto/";

  function addCSS() {
    if (document.getElementById("sager-contact-page-css-v2")) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var link = document.createElement("link");
      link.id = "sager-contact-page-css-v2";
      link.rel = "stylesheet";
      link.href = BASE + "contacto.css";
      link.onload = resolve;
      link.onerror = function () { link.remove(); reject(new Error("No se pudo cargar contacto.css")); };
      document.head.appendChild(link);
    });
  }

  function addJS() {
    if (document.getElementById("sager-contact-page-js-v2")) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.id = "sager-contact-page-js-v2";
      script.src = BASE + "contacto.js";
      script.async = false;
      script.onload = resolve;
      script.onerror = function () { script.remove(); reject(new Error("No se pudo cargar contacto.js")); };
      document.head.appendChild(script);
    });
  }

  function run() {
    addCSS().then(addJS).catch(function (error) {
      console.error("SAGER | Error del módulo de contacto.", error);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();
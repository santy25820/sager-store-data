(function () {
  "use strict";
  if (window.__SAGER_CONTACT_ASSETS_V1__) return;
  if (window.location.pathname.replace(/\\/+$/, "") !== "/contacto") return;
  window.__SAGER_CONTACT_ASSETS_V1__ = true;

  var base = "https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@main/pagina-contacto/";
  function loadCSS() {
    if (document.getElementById("sager-contact-page-css-v1")) return;
    var link = document.createElement("link");
    link.id = "sager-contact-page-css-v1";
    link.rel = "stylesheet";
    link.href = base + "contacto.css";
    document.head.appendChild(link);
  }
  function loadJS() {
    if (document.getElementById("sager-contact-page-js-v1")) return;
    var script = document.createElement("script");
    script.id = "sager-contact-page-js-v1";
    script.src = base + "contacto.js";
    script.async = false;
    document.head.appendChild(script);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { loadCSS(); loadJS(); }, { once: true });
  } else {
    loadCSS();
    loadJS();
  }
})();
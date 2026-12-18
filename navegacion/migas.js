(function () {
  "use strict";

  if (window.__SAGER_BREADCRUMBS_CATEGORIES__) return;
  window.__SAGER_BREADCRUMBS_CATEGORIES__ = true;

  var CATEGORY_URL = new URL("/categorias/", window.location.origin).href;
  var path = window.location.pathname.replace(/\/+$/, "") || "/";
  var isProductPage = /^\/productos\/[^/]+$/.test(path);
  var excludedPages = [
    "/", "/categorias", "/finalizar-pedido", "/preguntas-frecuentes",
    "/contacto", "/quienes-somos", "/como-comprar", "/bricklink"
  ];

  if (excludedPages.indexOf(path) !== -1) return;

  function normalize(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("es");
  }

  function updateBreadcrumbs() {
    var breadcrumbs = document.querySelectorAll(".breadcrumbs");
    var updated = false;

    breadcrumbs.forEach(function (breadcrumb) {
      if (breadcrumb.dataset.sagerCategoriesAdded === "true") {
        updated = true;
        return;
      }

      var crumbs = Array.prototype.slice.call(breadcrumb.querySelectorAll(".crumb"));
      if (crumbs.length < 2 || normalize(crumbs[0].textContent) !== "inicio") return;

      var alreadyHasCategories = crumbs.some(function (crumb) {
        var href = crumb.getAttribute("href") || "";
        return normalize(crumb.textContent) === "categorías" ||
          normalize(crumb.textContent) === "categorias" ||
          /\/categorias\/?(?:[?#].*)?$/.test(href);
      });
      if (alreadyHasCategories) {
        breadcrumb.dataset.sagerCategoriesAdded = "true";
        updated = true;
        return;
      }

      var firstCrumb = crumbs[0];
      var secondCrumb = crumbs[1];
      if (!secondCrumb.parentNode) return;

      var categoryCrumb = firstCrumb.cloneNode(false);
      if (categoryCrumb.nodeName !== "A") {
        var link = document.createElement("a");
        link.className = categoryCrumb.className || "crumb";
        categoryCrumb = link;
      }
      categoryCrumb.textContent = "Categorías";
      categoryCrumb.setAttribute("href", CATEGORY_URL);
      categoryCrumb.setAttribute("aria-label", "Ver todas las categorías");
      categoryCrumb.removeAttribute("aria-current");

      var separator = breadcrumb.querySelector(".separator");
      var categorySeparator = separator
        ? separator.cloneNode(true)
        : document.createElement("span");
      if (!separator) {
        categorySeparator.className = "separator";
        categorySeparator.textContent = ".";
      }
      categorySeparator.setAttribute("aria-hidden", "true");

      secondCrumb.parentNode.insertBefore(categoryCrumb, secondCrumb);
      secondCrumb.parentNode.insertBefore(categorySeparator, secondCrumb);
      breadcrumb.dataset.sagerCategoriesAdded = "true";
      updated = true;
    });

    return updated;
  }

  if (updateBreadcrumbs()) return;

  var observer = new MutationObserver(function () {
    if (updateBreadcrumbs()) observer.disconnect();
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      if (updateBreadcrumbs()) return;
      observer.observe(document.body, { childList: true, subtree: true });
    }, { once: true });
  }
})();
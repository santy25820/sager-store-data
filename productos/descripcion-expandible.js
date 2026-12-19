(function () {
  "use strict";

  if (window.__SAGER_PRODUCT_DESCRIPTION_TOGGLE__) return;
  window.__SAGER_PRODUCT_DESCRIPTION_TOGGLE__ = true;

  if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;

  var BREAKPOINT = window.matchMedia("(min-width: 768px)");
  var panel = null;
  var content = null;
  var placeholder = null;
  var toggle = null;
  var observer = null;

  function restoreForMobile() {
    if (!panel || !placeholder || !placeholder.parentNode || !content) return;
    placeholder.parentNode.insertBefore(content, placeholder.nextSibling);
    placeholder.remove();
    panel.remove();
    panel = null;
    content = null;
    placeholder = null;
    toggle = null;
  }

  function setExpanded(expanded) {
    if (!panel || !content || !toggle) return;
    panel.classList.toggle("sager-description-expanded", expanded);
    toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    toggle.textContent = expanded ? "Mostrar menos" : "Leer descripción completa";
  }

  function mountForDesktop() {
    if (!BREAKPOINT.matches) {
      restoreForMobile();
      return false;
    }
    if (panel) return true;

    var description = document.querySelector('[data-store^="product-description-"]');
    var copy = description && description.querySelector(":scope > .user-content");
    var row = description && description.closest(".row");
    if (!description || !copy || !row) return false;

    // Confirmar que esta fila contiene la galería y sus botones sociales.
    var gallery = Array.prototype.find.call(row.children, function (column) {
      return column.matches && column.matches(".col-md-7") &&
        column.querySelector(".social-share-button");
    });
    if (!gallery) return false;

    content = copy;
    placeholder = document.createComment("SAGER product description position");
    content.parentNode.insertBefore(placeholder, content);

    panel = document.createElement("section");
    panel.className = "sager-product-description-panel";
    panel.setAttribute("aria-label", "Descripción del producto");

    var body = document.createElement("div");
    body.className = "sager-product-description-copy";
    body.id = "sager-product-description-copy";
    body.appendChild(content);

    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "sager-product-description-toggle";
    toggle.setAttribute("aria-controls", body.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Leer descripción completa";
    toggle.addEventListener("click", function () {
      setExpanded(!panel.classList.contains("sager-description-expanded"));
    });

    panel.appendChild(body);
    panel.appendChild(toggle);
    row.insertAdjacentElement("afterend", panel);
    return true;
  }

  function refresh() {
    if (BREAKPOINT.matches) mountForDesktop();
    else restoreForMobile();
  }

  function start() {
    refresh();

    if (BREAKPOINT.addEventListener) BREAKPOINT.addEventListener("change", refresh);
    else if (BREAKPOINT.addListener) BREAKPOINT.addListener(refresh);

    window.addEventListener("resize", refresh, { passive: true });

    if (!panel && document.body && "MutationObserver" in window) {
      observer = new MutationObserver(function () {
        if (mountForDesktop()) {
          observer.disconnect();
          observer = null;
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

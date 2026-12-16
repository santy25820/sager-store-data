(() => {
  "use strict";

  const TARGET_URL = new URL("/categorias/", window.location.origin).href;
  const NORMALIZE = (value) => (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("es");

  function updateCategoryLinks() {
    let desktopUpdated = false;
    let mobileUpdated = false;

    // Escritorio: localizar el enlace por su texto dentro de la navegación principal.
    document.querySelectorAll("ul.js-nav-desktop-list a.nav-list-link[href]").forEach((link) => {
      if (NORMALIZE(link.textContent) !== "categorias") return;
      if (!link.closest("li.nav-dropdown")) return;

      if (link.getAttribute("href") !== TARGET_URL) {
        link.setAttribute("href", TARGET_URL);
      }
      desktopUpdated = true;
    });

    // Móvil: cambiar únicamente el enlace general "Ver todos los productos".
    document.querySelectorAll("ul.nav-list-panel a.nav-list-link[href]").forEach((link) => {
      if (NORMALIZE(link.textContent) !== "ver todos los productos") return;
      if (!/\/productos\/?(?:[?#].*)?$/.test(link.getAttribute("href") || "")) return;

      link.textContent = "Ver todas las categorías";
      if (link.getAttribute("href") !== TARGET_URL) {
        link.setAttribute("href", TARGET_URL);
      }
      mobileUpdated = true;
    });

    return { desktopUpdated, mobileUpdated };
  }

  const initial = updateCategoryLinks();
  if (initial.desktopUpdated && initial.mobileUpdated) return;

  const observer = new MutationObserver(() => {
    const result = updateCategoryLinks();
    if (result.desktopUpdated && result.mobileUpdated) observer.disconnect();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();

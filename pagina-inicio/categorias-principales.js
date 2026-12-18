(() => {
  "use strict";

  // Identifica únicamente el bloque de banners cuyo título es
  // «Categorias Principales». No altera sus enlaces ni sus imágenes.
  function markMainCategories() {
    if (window.location.pathname !== "/") return;

    document.querySelectorAll(".js-banners").forEach((section) => {
      const heading = section.querySelector(".js-banners-title");
      const title = (heading?.textContent || "").replace(/\s+/g, " ").trim();
      if (title.toLocaleLowerCase("es") === "categorias principales") {
        section.classList.add("sager-home-main-categories");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markMainCategories, { once: true });
  } else {
    markMainCategories();
  }
})();

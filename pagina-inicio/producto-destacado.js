(function () {
  "use strict";

  // Módulo exclusivo de la sección de producto destacado en la página de inicio.
  if (window.location.pathname !== "/") return;

  function initFeaturedProductSection() {
    var section = document.querySelector(
      "#single-product.section-main-product-home[data-store='home-product-main']"
    );

    if (!section) return;

    section.classList.add("sager-home-single-featured-product");

    if (section.querySelector(".sager-home-single-featured-product__title")) return;

    var title = document.createElement("h2");
    title.className = "sager-home-single-featured-product__title";
    title.textContent = "DESTACADO DEL MOMENTO";

    var container = section.querySelector(":scope > .container");
    if (container) {
      section.insertBefore(title, container);
    } else {
      section.insertBefore(title, section.firstChild);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFeaturedProductSection, { once: true });
  } else {
    initFeaturedProductSection();
  }
})();

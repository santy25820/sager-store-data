(function () {
  "use strict";

  function markSaleHeading() {
    var headings = document.querySelectorAll("h2.js-products-sale-title");
    headings.forEach(function (heading) {
      if ((heading.textContent || "").trim() === "Ofertas") {
        heading.classList.add("sager-home-sale-title");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markSaleHeading, { once: true });
  } else {
    markSaleHeading();
  }
})();

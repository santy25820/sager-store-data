(function () {
  "use strict";

  function markTestimonialsHeading() {
    var headings = document.querySelectorAll("h3.h3.mt-3.mb-4.text-center");
    headings.forEach(function (heading) {
      if ((heading.textContent || "").trim() === "Testimonios") {
        heading.classList.add("sager-home-testimonials-title");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markTestimonialsHeading, { once: true });
  } else {
    markTestimonialsHeading();
  }
})();

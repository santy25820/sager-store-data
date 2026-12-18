(() => {
  "use strict";

  // Solo aplica al carrusel principal de la página de inicio y en escritorio.
  if (window.location.pathname !== "/") return;
  if (window.__SAGER_HOME_SLIDER_KEYBOARD__) return;
  window.__SAGER_HOME_SLIDER_KEYBOARD__ = true;

  function isEditable(target) {
    if (!target || !(target instanceof Element)) return false;
    return !!target.closest(
      'input, textarea, select, button, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    );
  }

  document.addEventListener("keydown", (event) => {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.defaultPrevented || isEditable(event.target)) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    const previous = document.querySelector(".js-swiper-home-prev");
    const next = document.querySelector(".js-swiper-home-next");
    const slider = previous?.closest(".js-swiper-home") ||
      next?.closest(".js-swiper-home") ||
      document.querySelector(".js-swiper-home-prev, .js-swiper-home-next");
    if (!previous || !next || !slider) return;

    event.preventDefault();
    (event.key === "ArrowLeft" ? previous : next).click();
  });
})();

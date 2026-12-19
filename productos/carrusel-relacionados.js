(() => {
  "use strict";

  if (!/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
  if (window.__SAGER_RELATED_PRODUCTS_SLIDER__) return;
  window.__SAGER_RELATED_PRODUCTS_SLIDER__ = true;

  const CONTROLS_SELECTOR = ".products-section-slider-controls-container";
  const PREV_SELECTOR = ".js-swiper-related-prev";
  const NEXT_SELECTOR = ".js-swiper-related-next";
  let mountedSwiper = null;
  let progressBar = null;
  let pageObserver = null;

  function isEditable(target) {
    return !!(target && target.closest && target.closest(
      'input, textarea, select, button, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    ));
  }

  function findElements() {
    const controls = document.querySelector(CONTROLS_SELECTOR + ":has(" + PREV_SELECTOR + "):has(" + NEXT_SELECTOR + ")");
    if (!controls) return null;

    let node = controls.parentElement;
    for (let depth = 0; node && depth < 9; depth++, node = node.parentElement) {
      const candidates = node.querySelectorAll(".swiper, .swiper-container");
      for (const candidate of candidates) {
        if (!candidate.querySelector(".swiper-slide")) continue;
        const swiper = candidate.swiper;
        if (swiper && !swiper.destroyed) return { controls, root: candidate, swiper };
      }
    }
    return { controls, root: null, swiper: null };
  }

  function getSlides(swiper) {
    return Array.from(swiper.slides || []).filter((slide) =>
      !slide.classList.contains("swiper-slide-duplicate") &&
      !slide.classList.contains("swiper-slide-duplicate-active")
    );
  }

  function getVisibleSlidesCount(swiper) {
    if (swiper.params && swiper.params.slidesPerView === "auto" &&
        typeof swiper.slidesPerViewDynamic === "function") {
      return Math.max(1, swiper.slidesPerViewDynamic());
    }
    const count = Number(swiper.params && swiper.params.slidesPerView);
    return Number.isFinite(count) && count >= 1 ? count : 1;
  }

  function updateProgress(swiper, bar) {
    if (!swiper || swiper.destroyed || !bar) return;
    const slides = getSlides(swiper);
    if (!slides.length) return;

    const maxIndex = Math.max(0, slides.length - getVisibleSlidesCount(swiper));
    let index = Number.isFinite(swiper.realIndex) ? swiper.realIndex : swiper.activeIndex;
    if (!Number.isFinite(index) || index < 0) index = 0;
    index = Math.min(index, maxIndex);

    const segment = bar.querySelector(".sager-related-products-progress__segment");
    if (!segment) return;
    segment.style.width = maxIndex === 0 ? "100%" : "";
    const travel = Math.max(0, bar.clientWidth - segment.offsetWidth);
    const x = maxIndex > 0 ? (travel * index) / maxIndex : 0;
    segment.style.transform = "translate3d(" + x + "px, 0, 0)";
    bar.setAttribute("aria-valuenow", String(index + 1));
    bar.setAttribute("aria-valuemax", String(maxIndex + 1));
  }

  function mount() {
    const found = findElements();
    if (!found || !found.controls || !found.swiper) return;
    const { controls, root, swiper } = found;
    if (swiper === mountedSwiper && progressBar && progressBar.isConnected) return;

    if (progressBar) progressBar.remove();
    mountedSwiper = swiper;

    const bar = document.createElement("div");
    bar.className = "sager-related-products-progress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Progreso de productos similares");
    bar.setAttribute("aria-valuemin", "1");
    bar.innerHTML = '<span class="sager-related-products-progress__segment"></span>';
    controls.insertAdjacentElement("afterend", bar);
    progressBar = bar;

    const refresh = () => updateProgress(swiper, bar);
    refresh();
    ["init", "slideChange", "transitionEnd", "update", "resize", "observerUpdate"].forEach((eventName) => {
      swiper.on(eventName, refresh);
    });
    window.addEventListener("resize", refresh, { passive: true });
  }

  function isRelatedSliderVisible() {
    if (!mountedSwiper || mountedSwiper.destroyed || !mountedSwiper.el) return false;
    const rect = mountedSwiper.el.getBoundingClientRect();
    const visibleTop = Math.max(0, rect.top);
    const visibleBottom = Math.min(window.innerHeight, rect.bottom);
    const visibleHeight = Math.max(0, visibleBottom - visibleTop);
    return rect.width > 0 && rect.height > 0 &&
      visibleHeight >= Math.min(100, rect.height * 0.25);
  }

  function navigateWithKeyboard(event) {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.defaultPrevented || isEditable(event.target)) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (!isRelatedSliderVisible()) return;

    const swiper = mountedSwiper;
    if (!swiper || swiper.destroyed) return;
    if (event.key === "ArrowLeft" && !swiper.params.loop && swiper.isBeginning) return;
    if (event.key === "ArrowRight" && !swiper.params.loop && swiper.isEnd) return;

    // Captura antes del teclado de la galería de producto: solo se mueve el carrusel visible.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === "ArrowLeft") swiper.slidePrev();
    else swiper.slideNext();
  }

  function start() {
    mount();
    window.addEventListener("load", mount, { once: true });
    window.setTimeout(mount, 300);
    window.setTimeout(mount, 900);
    document.addEventListener("keydown", navigateWithKeyboard, true);

    pageObserver = new MutationObserver(() => {
      if (!mountedSwiper || mountedSwiper.destroyed || !progressBar || !progressBar.isConnected) mount();
    });
    pageObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

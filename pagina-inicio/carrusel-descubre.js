(() => {
  "use strict";

  if (window.location.pathname !== "/") return;
  if (window.__SAGER_DISCOVER_SLIDER_PROGRESS__) return;
  window.__SAGER_DISCOVER_SLIDER_PROGRESS__ = true;

  const ROOT_SELECTOR = ".js-swiper-banners-promotional";
  const CONTROLS_SELECTOR = ".js-swiper-banners-promotional-controls";
  let mountedSwiper = null;
  let observer = null;

  function isEditable(target) {
    if (!target || !(target instanceof Element)) return false;
    return !!target.closest(
      'input, textarea, select, button, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    );
  }

  function getRoot() {
    const direct = document.querySelector(ROOT_SELECTOR);
    if (direct) return direct;

    const controls = document.querySelector(CONTROLS_SELECTOR);
    let node = controls;
    for (let i = 0; node && i < 6; i++, node = node.parentElement) {
      if (node.querySelector && node.querySelector(".swiper-slide")) return node;
    }
    return null;
  }

  function getSwiper(root) {
    if (!root) return null;
    if (root.swiper && !root.swiper.destroyed) return root.swiper;
    const nested = root.querySelector && root.querySelector(".swiper");
    return nested && nested.swiper && !nested.swiper.destroyed ? nested.swiper : null;
  }

  function visibleScore(root) {
    if (!root || !root.getBoundingClientRect) return Infinity;
    const rect = root.getBoundingClientRect();
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    if (bottom <= top || rect.width <= 0) return Infinity;
    return Math.abs((top + bottom) / 2 - window.innerHeight / 2);
  }

  function findMainSliderRoot() {
    const image = document.querySelector(".js-slider-image");
    const slide = image && image.closest(".swiper-slide");
    const wrapper = slide && slide.parentElement;
    const root = wrapper && wrapper.parentElement;
    return root && root.querySelector(".swiper-slide") ? root : null;
  }

  // Ambos módulos usan la misma regla: responde únicamente el carrusel visible
  // cuyo centro está más cerca del centro de la ventana. En empate, gana el principal.
  function isDiscoverSliderActive(root) {
    const discoverScore = visibleScore(root);
    const mainScore = visibleScore(findMainSliderRoot());
    return Number.isFinite(discoverScore) && discoverScore < mainScore;
  }

  function getSlides(root) {
    const slides = Array.from(root.querySelectorAll(".swiper-slide"));
    const originals = slides.filter((slide) =>
      !slide.classList.contains("swiper-slide-duplicate") &&
      !slide.classList.contains("swiper-slide-duplicate-active")
    );
    return originals.length ? originals : slides;
  }

  function updateProgress(root, swiper, bar) {
    const slides = getSlides(root);
    const total = slides.length;
    if (!total) return;

    let index = Number.isFinite(swiper.realIndex) ? swiper.realIndex : swiper.activeIndex;
    if (!Number.isFinite(index) || index < 0) index = 0;
    index = Math.min(index, total - 1);

    const segment = bar.querySelector(".sager-discover-slider-progress__segment");
    const travel = Math.max(0, bar.clientWidth - segment.offsetWidth);
    const x = total > 1 ? (travel * index) / (total - 1) : 0;
    segment.style.transform = "translate3d(" + x + "px, 0, 0)";
    bar.setAttribute("aria-valuenow", String(index + 1));
    bar.setAttribute("aria-valuemax", String(total));
  }

  function mount() {
    const root = getRoot();
    const controls = document.querySelector(CONTROLS_SELECTOR);
    const swiper = getSwiper(root);
    if (!root || !controls || !swiper || swiper === mountedSwiper) return;

    mountedSwiper = swiper;

    const bar = document.createElement("div");
    bar.className = "sager-discover-slider-progress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Progreso de Descubre Sager Store");
    bar.setAttribute("aria-valuemin", "1");
    bar.innerHTML = '<span class="sager-discover-slider-progress__segment"></span>';
    controls.insertAdjacentElement("afterend", bar);

    const refresh = () => updateProgress(root, swiper, bar);
    refresh();
    swiper.on("init", refresh);
    swiper.on("slideChange", refresh);
    swiper.on("transitionEnd", refresh);
    swiper.on("resize", refresh);
    window.addEventListener("resize", refresh, { passive: true });

    if (observer) observer.disconnect();
    observer = new MutationObserver(refresh);
    observer.observe(root, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "data-swiper-slide-index"]
    });
  }

  function navigateWithKeyboard(event) {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.defaultPrevented || isEditable(event.target)) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    const root = getRoot();
    const swiper = getSwiper(root);
    if (!swiper || !isDiscoverSliderActive(root)) return;

    event.preventDefault();
    if (event.key === "ArrowLeft") swiper.slidePrev();
    else swiper.slideNext();
  }

  function start() {
    mount();
    // Reintentar tras la carga por si Tienda Nube inicializa Swiper después del DOM.
    window.addEventListener("load", mount, { once: true });
    window.setTimeout(mount, 300);
    window.setTimeout(mount, 900);
    document.addEventListener("keydown", navigateWithKeyboard);
    const pageObserver = new MutationObserver(mount);
    pageObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

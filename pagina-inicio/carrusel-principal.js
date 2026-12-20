(() => {
  "use strict";

  if (window.location.pathname !== "/") return;
  if (window.__SAGER_HOME_SLIDER_PROGRESS__) return;
  window.__SAGER_HOME_SLIDER_PROGRESS__ = true;

  const SELECTOR = ".js-slider-image";
  let mountedRoot = null;
  let observer = null;

  function isEditable(target) {
    if (!target || !(target instanceof Element)) return false;
    return !!target.closest(
      'input, textarea, select, button, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    );
  }

  function findSliderRoot() {
    const image = document.querySelector(SELECTOR);
    const slide = image?.closest(".swiper-slide");
    const wrapper = slide?.parentElement;
    const root = wrapper?.parentElement;
    if (!root || !root.querySelector(".swiper-slide")) return null;
    return root;
  }

  function getSlides(root) {
    const slides = Array.from(root.querySelectorAll(".swiper-slide"));
    const originals = slides.filter((slide) =>
      !slide.classList.contains("swiper-slide-duplicate") &&
      !slide.classList.contains("swiper-slide-duplicate-active")
    );
    return originals.length ? originals : slides;
  }

  function updateProgress(root, bar) {
    const swiper = root.swiper || root.querySelector(".swiper")?.swiper;
    const slides = getSlides(root);
    const total = slides.length;
    if (!total) return;

    const activeSlide = root.querySelector(".swiper-slide-active");
    let index = Number.isFinite(swiper?.realIndex) ? swiper.realIndex : NaN;

    if (!Number.isFinite(index) && activeSlide) {
      const dataIndex = activeSlide.getAttribute("data-swiper-slide-index");
      index = dataIndex !== null ? Number(dataIndex) : slides.indexOf(activeSlide);
    }
    if (!Number.isFinite(index) || index < 0) index = 0;
    index = Math.min(index, total - 1);

    const segment = bar.querySelector(".sager-home-slider-progress__segment");
    const travel = Math.max(0, bar.clientWidth - segment.offsetWidth);
    const x = total > 1 ? (travel * index) / (total - 1) : 0;
    segment.style.transform = "translate3d(" + x + "px, 0, 0)";
    bar.setAttribute("aria-valuenow", String(index + 1));
    bar.setAttribute("aria-valuemax", String(total));
  }

  function mount() {
    const root = findSliderRoot();
    if (!root || root === mountedRoot) return;

    mountedRoot = root;
    const bar = document.createElement("div");
    bar.className = "sager-home-slider-progress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Progreso del carrusel principal");
    bar.setAttribute("aria-valuemin", "1");
    bar.innerHTML = '<span class="sager-home-slider-progress__segment"></span>';
    root.insertAdjacentElement("afterend", bar);

    const refresh = () => updateProgress(root, bar);
    refresh();

    const swiper = root.swiper;
    if (swiper && typeof swiper.on === "function" && !swiper.__sagerProgressBound) {
      swiper.__sagerProgressBound = true;
      swiper.on("init", refresh);
      swiper.on("slideChange", refresh);
      swiper.on("transitionEnd", refresh);
      swiper.on("resize", refresh);
    }

    if (observer) observer.disconnect();
    observer = new MutationObserver(refresh);
    observer.observe(root, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "data-swiper-slide-index"]
    });

    window.addEventListener("resize", refresh, { passive: true });
  }


  // Selección exclusiva de carrusel para teclado: solo responde el más cercano al centro visible.
  function findPromotionalSliderRoot() {
    const known = document.querySelector(".js-swiper-banners-promotional");
    if (known) return known;
    const controls = document.querySelector(".js-swiper-banners-promotional-controls");
    let node = controls;
    for (let i = 0; node && i < 6; i++, node = node.parentElement) {
      if (node.querySelector && node.querySelector(".swiper-slide")) return node;
    }
    return null;
  }

  function visibleScore(root) {
    if (!root || !root.getBoundingClientRect) return Infinity;
    const rect = root.getBoundingClientRect();
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    if (bottom <= top || rect.width <= 0) return Infinity;
    const visibleCenter = (top + bottom) / 2;
    return Math.abs(visibleCenter - window.innerHeight / 2);
  }

  function isMainSliderActive(root) {
    const mainScore = visibleScore(root);
    const discoverScore = visibleScore(findPromotionalSliderRoot());
    return Number.isFinite(mainScore) && mainScore <= discoverScore;
  }

  function navigateWithKeyboard(event) {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.defaultPrevented || isEditable(event.target)) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    const root = findSliderRoot();
    if (!isMainSliderActive(root)) return;
    const swiper = root?.swiper;
    if (swiper && !swiper.destroyed) {
      event.preventDefault();
      if (event.key === "ArrowLeft") swiper.slidePrev();
      else swiper.slideNext();
      return;
    }

    const control = document.querySelector(
      event.key === "ArrowLeft" ? ".js-swiper-home-prev" : ".js-swiper-home-next"
    );
    if (control) {
      event.preventDefault();
      control.click();
    }
  }

  function start() {
    mount();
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

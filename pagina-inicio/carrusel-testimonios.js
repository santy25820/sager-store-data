(() => {
  "use strict";

  if (window.location.pathname !== "/") return;
  if (window.__SAGER_TESTIMONIALS_CAROUSEL__) return;
  window.__SAGER_TESTIMONIALS_CAROUSEL__ = true;

  const ROOT_SELECTOR = ".js-swiper-testimonials";
  const CONTROLS_SELECTOR = ".js-swiper-testimonials-prev";
  let mountedSwiper = null;
  let progressBar = null;
  let resizeObserver = null;

  function getRoot() {
    return document.querySelector(ROOT_SELECTOR);
  }

  function getSwiper(root) {
    return root && root.swiper && !root.swiper.destroyed ? root.swiper : null;
  }

  function getOriginalSlides(root) {
    return Array.from(root.querySelectorAll(".swiper-slide")).filter((slide) =>
      !slide.classList.contains("swiper-slide-duplicate")
    );
  }

  function visibleSlides() {
    if (window.matchMedia("(min-width: 992px)").matches) return 3;
    if (window.matchMedia("(min-width: 576px)").matches) return 2;
    return 1;
  }

  function applyResponsiveLayout(swiper) {
    if (!swiper || swiper.destroyed) return;

    // Guardar la posición lógica ANTES de destruir el loop: activeIndex puede
    // apuntar a una copia, mientras realIndex conserva el testimonio original.
    const savedRealIndex = Number.isFinite(swiper.realIndex)
      ? swiper.realIndex
      : (swiper.activeIndex || 0);

    // El carrusel original usa loop. Se desactiva para mostrar las reseñas reales
    // sin duplicados y evitar que el primer elemento visible sea una copia.
    if (swiper.params.loop) {
      if (typeof swiper.loopDestroy === "function") {
        swiper.loopDestroy();
      } else {
        const wrapper = swiper.wrapperEl;
        if (wrapper) {
          wrapper.querySelectorAll(".swiper-slide-duplicate").forEach((slide) => slide.remove());
        }
      }
      swiper.params.loop = false;
      if (swiper.originalParams) swiper.originalParams.loop = false;
    }

    const count = visibleSlides();
    const gap = count === 3 ? 18 : count === 2 ? 14 : 0;
    swiper.params.slidesPerView = count;
    swiper.params.slidesPerGroup = 1;
    swiper.params.spaceBetween = gap;
    if (swiper.originalParams) {
      swiper.originalParams.slidesPerView = count;
      swiper.originalParams.slidesPerGroup = 1;
      swiper.originalParams.spaceBetween = gap;
    }

    const slides = getOriginalSlides(swiper.el);
    const maxIndex = Math.max(0, slides.length - count);
    const active = Math.min(Math.max(0, savedRealIndex), maxIndex);
    swiper.update();
    swiper.slideTo(active, 0, false);
    updateProgress(swiper);
  }

  function updateProgress(swiper) {
    if (!progressBar || !swiper || swiper.destroyed) return;

    const slides = getOriginalSlides(swiper.el);
    const maxIndex = Math.max(0, slides.length - visibleSlides());
    const index = Math.min(Math.max(0, swiper.realIndex || 0), maxIndex);
    const segment = progressBar.querySelector(".sager-testimonials-progress__segment");
    // En escritorio caben las tres reseñas a la vez; la barra completa indica que están visibles.
    segment.style.width = maxIndex === 0 ? "100%" : "";
    const travel = Math.max(0, progressBar.clientWidth - segment.offsetWidth);
    const x = maxIndex > 0 ? (travel * index) / maxIndex : 0;

    segment.style.transform = "translate3d(" + x + "px, 0, 0)";
    progressBar.setAttribute("aria-valuenow", String(index + 1));
    progressBar.setAttribute("aria-valuemax", String(maxIndex + 1));
  }

  function mount() {
    const root = getRoot();
    const swiper = getSwiper(root);
    const controls = document.querySelector(CONTROLS_SELECTOR);
    if (!root || !swiper || !controls || swiper === mountedSwiper) return;

    mountedSwiper = swiper;
    applyResponsiveLayout(swiper);

    progressBar = document.createElement("div");
    progressBar.className = "sager-testimonials-progress";
    progressBar.setAttribute("role", "progressbar");
    progressBar.setAttribute("aria-label", "Progreso de testimonios");
    progressBar.setAttribute("aria-valuemin", "1");
    progressBar.innerHTML = '<span class="sager-testimonials-progress__segment"></span>';
    const controlsRow = controls.parentElement;
    controlsRow.classList.add("sager-testimonials-native-controls");
    controlsRow.insertAdjacentElement("afterend", progressBar);

    const refresh = () => updateProgress(swiper);
    swiper.on("slideChange", refresh);
    swiper.on("transitionEnd", refresh);
    swiper.on("update", refresh);
    swiper.on("resize", refresh);
    window.addEventListener("resize", () => {
      applyResponsiveLayout(swiper);
      refresh();
    }, { passive: true });

    if (resizeObserver) resizeObserver.disconnect();
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => {
        applyResponsiveLayout(swiper);
        refresh();
      });
      resizeObserver.observe(root);
    }

    refresh();
  }

  function start() {
    mount();
    window.addEventListener("load", mount, { once: true });
    window.setTimeout(mount, 300);
    window.setTimeout(mount, 900);
    const observer = new MutationObserver(mount);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

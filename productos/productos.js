(function () {
  "use strict";

  if (window.__SAGER_PRODUCTOS_MODULE__) return;
  window.__SAGER_PRODUCTOS_MODULE__ = true;

  var isProductPage = /^\/productos\/[^/]+\/?$/.test(window.location.pathname);
  var CACHE = null;
  var CACHE_PROMISE = null;
  var CODE_INDEX = null;
  var AGOTADOS = Object.create(null);
  var AGOTADOS_READY = false;
  var moduleScriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var ASSET_BASE = moduleScriptUrl.slice(0, moduleScriptUrl.lastIndexOf("productos/"));
  var MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];

  // Recalcular los carruseles de todas las tarjetas, no solo los dos primeros.
  // Esto cubre categorías, resultados de búsqueda y tarjetas insertadas dinámicamente.
  function refreshProductCardSlider(card) {
    if (!card || !card.querySelector) return;
    var slider = card.querySelector(".js-product-item-slider-container-private.swiper-container");
    if (!slider) return;

    var instance = slider.swiper;
    if (!instance || instance.destroyed || !slider.getBoundingClientRect().width) return;

    instance.update();
    if (typeof instance.updateProgress === "function") instance.updateProgress();
    if (typeof instance.updateSlidesClasses === "function") instance.updateSlidesClasses();
  }

  function scheduleProductCardSliderRefresh(card) {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        refreshProductCardSlider(card);
      });
    });
  }

  function observeProductCardSliders(root) {
    if (!root || !root.querySelectorAll) return;
    var cards = [];
    if (root.matches && root.matches(".js-item-product")) cards.push(root);
    root.querySelectorAll(".js-item-product").forEach(function (card) {
      cards.push(card);
    });

    cards.forEach(function (card) {
      var slider = card.querySelector(".js-product-item-slider-container-private.swiper-container");
      // Algunas tarjetas de Tienda Nube tienen una sola imagen y no crean un Swiper.
      // La detección de proporción debe funcionar también en esos productos.
      var imageHost = slider || card.querySelector(".js-item-image-padding") || card;
      var imageSelector = slider
        ? '.js-product-item-slider-slide-private[data-image-position="0"] img, .js-product-item-slider-slide-private img'
        : ".js-product-item-image-private, .js-item-image-padding img";

      function classifyFirstCardImage() {
        var firstImage = imageHost.querySelector(imageSelector);
        if (!firstImage) return;

        // Usar primero las dimensiones reales y, antes de que termine la carga,
        // recurrir a los atributos width/height que entrega Tienda Nube.
        var imageWidth = firstImage.naturalWidth ||
          Number(firstImage.getAttribute("width")) ||
          firstImage.width;
        var imageHeight = firstImage.naturalHeight ||
          Number(firstImage.getAttribute("height")) ||
          firstImage.height;

        if (!imageWidth || !imageHeight) return;

        var ratio = imageWidth / imageHeight;
        var isLandscape = ratio > 1.08;
        var isPortrait = ratio < 0.92;
        var isNonSquare = isLandscape || isPortrait;

        // Cualquier imagen claramente rectangular usa el mismo marco cuadrado.
        card.classList.toggle("sager-card-nonsquare-image", isNonSquare);
        card.classList.toggle("sager-card-landscape-image", isLandscape);
        card.classList.toggle("sager-card-portrait-image", isPortrait);
      }

      classifyFirstCardImage();
      if (slider) scheduleProductCardSliderRefresh(card);

      if (imageHost.dataset.sagerLayoutObserved === "true") return;
      imageHost.dataset.sagerLayoutObserved = "true";

      // Las imágenes lazy pueden cambiar sus dimensiones al terminar de cargar.
      imageHost.addEventListener("load", function (event) {
        if (event.target && event.target.tagName === "IMG") {
          classifyFirstCardImage();
          if (slider) scheduleProductCardSliderRefresh(card);
        }
      }, true);

      if ("ResizeObserver" in window) {
        var resizeObserver = new ResizeObserver(function () {
          classifyFirstCardImage();
          if (slider) scheduleProductCardSliderRefresh(card);
        });
        resizeObserver.observe(imageHost);
      }
    });
  }

  // Permitir desplazar verticalmente las miniaturas de la ficha con rueda o trackpad.
  // Se usa el Swiper existente y se conserva el scroll normal de la página en los extremos.
  function attachProductThumbWheel() {
    if (!isProductPage || !window.matchMedia("(min-width: 768px)").matches) return;

    var thumbs = document.querySelector(".js-swiper-product-thumbs");
    if (!thumbs || thumbs.dataset.sagerWheelEnabled === "true") return;

    thumbs.dataset.sagerWheelEnabled = "true";
    thumbs.addEventListener("wheel", function (event) {
      if (!window.matchMedia("(min-width: 768px)").matches) return;

      var swiper = thumbs.swiper;
      if (!swiper || swiper.destroyed || swiper.params.direction !== "vertical") return;

      var delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
        ? event.deltaY
        : event.deltaX;
      if (!delta) return;

      if (event.deltaMode === 1) delta *= 40;
      else if (event.deltaMode === 2) delta *= Math.max(thumbs.clientHeight, 400);

      var current = swiper.getTranslate();
      var min = swiper.minTranslate();
      var max = swiper.maxTranslate();
      var next = Math.max(max, Math.min(min, current - delta));

      // En los extremos dejamos que la página siga desplazándose.
      if (Math.abs(next - current) < 0.5) return;

      event.preventDefault();
      swiper.setTransition(0);
      swiper.setTranslate(next);
      swiper.updateProgress(next);
      swiper.updateActiveIndex();
      swiper.updateSlidesClasses();
    }, { passive: false });
  }

  function getProductMainSwiper() {
    if (!isProductPage) return null;
    var activeSlide = document.querySelector(".js-product-slide.swiper-slide-active");
    var slide = activeSlide || document.querySelector(".js-product-slide");
    var container = slide && slide.closest(".swiper-container");
    var swiper = container && container.swiper;
    return swiper && !swiper.destroyed ? swiper : null;
  }

  // Controles discretos sobre la esquina inferior de la imagen principal.
  function attachProductGalleryControls() {
    var swiper = getProductMainSwiper();
    if (!swiper) return;
    var container = swiper.el;
    if (!container) return;

    // El tema puede insertar sus propias flechas; ocultarlas solo en la galería principal.
    container.querySelectorAll(".swiper-button-prev, .swiper-button-next, .swiper-button-lock").forEach(function (nativeArrow) {
      nativeArrow.style.setProperty("display", "none", "important");
      nativeArrow.setAttribute("aria-hidden", "true");
    });

    if (container.dataset.sagerGalleryControls === "true") return;

    container.dataset.sagerGalleryControls = "true";
    container.classList.add("sager-product-gallery-controls-host");

    var controls = document.createElement("div");
    controls.className = "sager-product-gallery-controls";
    controls.setAttribute("aria-label", "Navegar imágenes del producto");

    function createArrowButton(direction, label) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sager-product-gallery-arrow sager-product-gallery-arrow--" + direction;
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.innerHTML = direction === "previous"
        ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>';
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (direction === "previous") swiper.slidePrev();
        else swiper.slideNext();
      });
      return button;
    }

    var previous = createArrowButton("previous", "Imagen anterior");
    var next = createArrowButton("next", "Imagen siguiente");
    controls.appendChild(previous);
    controls.appendChild(next);
    container.appendChild(controls);

    function updateControls() {
      var looping = !!swiper.params.loop;
      previous.disabled = !looping && swiper.isBeginning;
      next.disabled = !looping && swiper.isEnd;
    }
    updateControls();
    swiper.on("slideChange", updateControls);
    swiper.on("reachBeginning", updateControls);
    swiper.on("reachEnd", updateControls);
  }

  // Reubicar el contador nativo de Swiper dentro de la imagen y aplicar el diseño Sager.
  function attachProductGalleryCounter() {
    if (!isProductPage) return;
    var swiper = getProductMainSwiper();
    if (!swiper || !swiper.el) return;
    var counter = document.querySelector(".js-swiper-product-pagination");
    if (!counter || counter.dataset.sagerGalleryCounterReady === "true") return;

    // Marcar antes de actualizar: pagination.update() puede modificar el DOM
    // y disparar el MutationObserver de la página. Así evitamos un ciclo infinito.
    counter.dataset.sagerGalleryCounterReady = "true";

    if (counter.parentElement !== swiper.el) swiper.el.appendChild(counter);
    counter.classList.add("sager-product-gallery-counter");
    counter.setAttribute("aria-label", "Número de imagen");

    // La paginación se actualiza una sola vez después de mover el contador.
    if (swiper.pagination && typeof swiper.pagination.update === "function") {
      swiper.pagination.update();
    }
  }

  // Permitir cambiar la foto principal desde el teclado sin interferir con campos ni lightbox.
  function attachProductGalleryKeyboard() {
    if (!isProductPage || document.documentElement.dataset.sagerGalleryKeyboard === "true") return;
    document.documentElement.dataset.sagerGalleryKeyboard = "true";

    document.addEventListener("keydown", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      var target = event.target;
      if (target && target.closest && target.closest(
        'input, textarea, select, [contenteditable="true"], [role="textbox"], .fancybox__container, .fancybox-container'
      )) return;

      var swiper = getProductMainSwiper();
      if (!swiper || swiper.slides.length < 2) return;

      if (event.key === "ArrowLeft") {
        if (!swiper.params.loop && swiper.isBeginning) return;
        event.preventDefault();
        swiper.slidePrev();
      } else {
        if (!swiper.params.loop && swiper.isEnd) return;
        event.preventDefault();
        swiper.slideNext();
      }
    });
  }

  function hasProductLinks(root) {
    if (!root || !root.querySelector) return false;
    return !!root.querySelector('a[href*="/productos/"]');
  }

  // No iniciar el catálogo en páginas que no contienen productos.
  if (!isProductPage && !hasProductLinks(document)) return;

  var API = window.SAGER_ETIQUETAS_API || "";

  function currentMonthKey() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());
    var year = parts.find(function (p) { return p.type === "year"; }).value;
    var month = parts.find(function (p) { return p.type === "month"; }).value;
    return Number(year) * 12 + Number(month) - 1;
  }

  function monthKey(value) {
    var match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
    return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
  }

  function labelFor(launchMonth) {
    var launch = monthKey(launchMonth);
    if (launch === null) return null;

    var diff = currentMonthKey() - launch;
    if (diff < 0) {
      var year = Math.floor(launch / 12);
      var month = launch % 12;
      return "PREVENTA · " + MONTHS[month].toUpperCase() + " " + year;
    }
    if (diff <= 1) return "NOVEDAD";
    return null;
  }

  function getPathKey(url) {
    try {
      var parsed = new URL(url, window.location.origin);
      if (parsed.origin !== window.location.origin) return null;
      return parsed.pathname.replace(/\/+$/, "") + "/";
    } catch (e) {
      return null;
    }
  }

  function normalizeProductPath(value) {
    try {
      return new URL(value, window.location.origin).pathname.replace(/\/+$/, "") + "/";
    } catch (e) {
      return null;
    }
  }

  function fetchAgotados() {
    if (!ASSET_BASE) return Promise.resolve();
    return fetch(ASSET_BASE + "productos/agotados.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-store"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      var urls = data && Array.isArray(data.urls) ? data.urls : [];
      AGOTADOS = Object.create(null);
      urls.forEach(function (url) {
        var path = normalizeProductPath(url);
        if (path) AGOTADOS[path] = true;
      });
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar la lista de productos agotados.", error);
    }).finally(function () {
      AGOTADOS_READY = true;
    });
  }

  function productCode(path) {
    if (!path) return null;
    var segment = String(path).split("/").filter(Boolean).pop() || "";
    var matches = segment.match(/\d{4,8}/g);
    return matches && matches.length ? matches[matches.length - 1] : null;
  }

  function findCatalogProduct(products, path) {
    if (!products || !path) return null;
    if (products[path]) return products[path];
    var code = productCode(path);
    return code && CODE_INDEX && CODE_INDEX[code] ? CODE_INDEX[code] : null;
  }

  function buildProductCodeIndex(products) {
    var index = Object.create(null);
    Object.keys(products || {}).forEach(function (path) {
      var code = productCode(path);
      if (code && products[path] && products[path].launchMonth) {
        index[code] = products[path];
      }
    });
    return index;
  }

  function fetchCatalog() {
    if (!API) return Promise.resolve(null);
    if (CACHE) return Promise.resolve(CACHE);
    if (CACHE_PROMISE) return CACHE_PROMISE;

    CACHE_PROMISE = fetch(API.replace(/\/$/, "") + "/catalog.json", {
      method: "GET",
      credentials: "omit",
      cache: "no-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      CACHE = data && data.products && typeof data.products === "object"
        ? data.products
        : {};
      CODE_INDEX = buildProductCodeIndex(CACHE);
      return CACHE;
    }).catch(function (error) {
      console.warn("SAGER | No se pudo consultar el catálogo de etiquetas.", error);
      return null;
    }).finally(function () {
      CACHE_PROMISE = null;
    });

    return CACHE_PROMISE;
  }

  function launchMonthFromCurrentProduct() {
    var sku = document.querySelector(".js-product-sku");
    var value = sku ? sku.textContent.trim() : "";
    var match = /^SAGER-LANZAMIENTO:(\d{4}-(?:0[1-9]|1[0-2]))$/.exec(value);
    return match ? match[1] : null;
  }

  function applyLabel(container, launchMonth, placement, temporarilyOut, retirement, needsReview) {
    if (!container) return;
    var launchLabel = labelFor(launchMonth);
    // Si coinciden retirada y una etiqueta de lanzamiento vigente, no elegir
    // una prioridad no definida: se ocultan ambas hasta revisión.
    var unresolvedOverlap = !!retirement && !!launchLabel;
    var label = temporarilyOut
      ? "AGOTADO TEMPORALMENTE"
      : (needsReview || unresolvedOverlap
        ? null
        : (retirement ? "PRÓXIMA RETIRADA" : launchLabel));
    var statusClass = temporarilyOut
      ? "sager-product-label--agotado"
      : (retirement
        ? "sager-product-label--retirada"
        : (label && label.indexOf("PREVENTA") === 0
          ? "sager-product-label--preventa"
          : "sager-product-label--novedad"));
    var old = container.querySelector(":scope > .sager-product-label");

    if (!label) {
      if (old) old.remove();
      return;
    }

    if (!old) {
      old = document.createElement("span");
      old.className = "sager-product-label sager-product-label--" + placement + " " + statusClass;
      container.appendChild(old);
    }

    if (old.textContent !== label) old.textContent = label;
    var className = "sager-product-label sager-product-label--" + placement + " " + statusClass;
    if (old.className !== className) old.className = className;
    if (old.getAttribute("aria-label") !== label) {
      old.setAttribute("aria-label", label);
    }
  }

  function applyAvailabilityNotice() {
    var stock = document.querySelector(
      ".js-product-quantity-container .font-smallest.py-2.text-center"
    );

    // Fichas con precio: conservar exactamente el aviso nativo ya aprobado.
    if (stock) {
      if (stock.dataset.sagerImportNotice === "true") return;
      stock.dataset.sagerImportNotice = "true";
      if (stock.textContent !== "ENVÍO DE 7 A 15 DÍAS") {
        stock.textContent = "ENVÍO DE 7 A 15 DÍAS";
      }
      stock.classList.add("sager-import-notice", "sager-card-import-notice");
      return;
    }

    // Solo fichas sin precio: crear los dos avisos en columnas antes del botón.
    if (!isProductPage || document.querySelector("[data-sager-no-price-notices]")) return;
    var buyButton = document.querySelector(".js-buy-button-container");
    var row = buyButton && buyButton.closest(".row.mb-3");
    if (!buyButton || !row) return;

    var noticesRow = document.createElement("div");
    noticesRow.className = "col-12 sager-no-price-notices";
    noticesRow.dataset.sagerNoPriceNotices = "true";

    var noticesColumns = document.createElement("div");
    noticesColumns.className = "row sager-no-price-notices__row";

    var importColumn = document.createElement("div");
    importColumn.className = "col-4 sager-no-price-import-column";
    var importNotice = document.createElement("div");
    importNotice.className = "sager-import-notice sager-no-price-import-notice";
    importNotice.textContent = "ENVÍO DE 7 A 15 DÍAS";
    importColumn.appendChild(importNotice);

    var shippingColumn = document.createElement("div");
    shippingColumn.className = "col-8 pl-md-0 sager-no-price-shipping-column";
    var shippingNotice = document.createElement("div");
    shippingNotice.id = "sager-shipping-cost-notice";
    shippingNotice.className = "sager-shipping-cost-position";
    shippingNotice.dataset.sagerShippingCostNotice = "true";

    var box = document.createElement("div");
    box.className = "sager-shipping-cost-notice__box";
    box.innerHTML =
      '<svg viewBox="0 0 32 32" width="30" height="30" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M2 8h17v16H2z"></path>' +
        '<path d="M19 14h6l5 5v5H19z"></path>' +
        '<circle cx="8" cy="25" r="3" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.2"></circle>' +
        '<circle cx="25" cy="25" r="3" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.2"></circle>' +
        '<path d="M22 14v5h8"></path>' +
      '</svg>' +
      '<span>EL COSTO DE ENVÍO SE CALCULA AL MOMENTO DE PAGAR</span>';
    shippingNotice.appendChild(box);
    shippingColumn.appendChild(shippingNotice);

    noticesColumns.appendChild(importColumn);
    noticesColumns.appendChild(shippingColumn);
    noticesRow.appendChild(noticesColumns);
    buyButton.insertAdjacentElement("afterend", noticesRow);
  }

  // En fichas con precio se conserva la posición aprobada del aviso de costo.
  // En fichas sin precio, ambos avisos ya se crean juntos en applyAvailabilityNotice().
  function applyShippingCostNotice() {
    if (!isProductPage) return;
    var buyButton = document.querySelector(".js-buy-button-container");
    if (!buyButton) return;

    var productForm = buyButton.closest("form");
    var hasQuantityColumn = !!(productForm &&
      productForm.querySelector(".js-product-quantity-container"));
    if (!hasQuantityColumn || document.getElementById("sager-shipping-cost-notice")) return;

    var row = buyButton.closest(".row.mb-3");
    if (!row) return;

    var notice = document.createElement("div");
    notice.id = "sager-shipping-cost-notice";
    notice.className = "col-8 offset-4 pl-md-0 sager-shipping-cost-position";
    notice.dataset.sagerShippingCostNotice = "true";

    var box = document.createElement("div");
    box.className = "sager-shipping-cost-notice__box";
    box.innerHTML =
      '<svg viewBox="0 0 32 32" width="30" height="30" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M2 8h17v16H2z"></path>' +
        '<path d="M19 14h6l5 5v5H19z"></path>' +
        '<circle cx="8" cy="25" r="3" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.2"></circle>' +
        '<circle cx="25" cy="25" r="3" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.2"></circle>' +
        '<path d="M22 14v5h8"></path>' +
      '</svg>' +
      '<span>EL COSTO DE ENVÍO SE CALCULA AL MOMENTO DE PAGAR</span>';
    notice.appendChild(box);
    buyButton.insertAdjacentElement("afterend", notice);
  }

  function applyProductPage(products) {
    if (!isProductPage) return;

    applyAvailabilityNotice();
    applyShippingCostNotice();

    var path = getPathKey(window.location.pathname);
    var product = findCatalogProduct(products, path);
    var skuLaunchMonth = launchMonthFromCurrentProduct();
    var launchMonth = product && product.launchMonth ? product.launchMonth : skuLaunchMonth;
    var retirement = !!(product && product.retirement && product.retirement.detected);
    var needsReview = !!(product && product.needsReview);

    var price = document.querySelector(".js-price-container.mb-4.mb-md-3");
    var sku = document.querySelector(".js-product-sku");
    var skuHost = document.querySelector(".sager-launch-sku-host");
    var temporarilyOut = !!(path && AGOTADOS[path]);

    // Mantener compatibilidad visual con marcadores SKU ya publicados, sin
    // cambiar el SKU almacenado en Tienda Nube.
    if (skuLaunchMonth && !skuHost && sku) {
      skuHost = document.createElement("span");
      skuHost.className = "sager-launch-sku-host";
      skuHost.dataset.sagerLaunchMonth = skuLaunchMonth;
      sku.replaceWith(skuHost);
    }

    if (skuHost) {
      // El marcador SKU antiguo solo conserva el mes como dato de respaldo.
      // La etiqueta visible se muestra una sola vez, debajo del precio.
      skuHost.hidden = true;
      var legacyLabel = skuHost.querySelector(":scope > .sager-product-label");
      if (legacyLabel) legacyLabel.remove();
    }

    // La etiqueta principal de la ficha se coloca inmediatamente debajo del precio.
    if (price) {
      applyLabel(price, launchMonth, "price", temporarilyOut, retirement, needsReview);
    }
  }

  function applyCard(card, products) {
    if (!card || !card.matches) return;

    // En Morelia, la unidad real de cada producto es .js-item-product.
    // También se admiten enlaces individuales para conservar compatibilidad.
    var link = card.matches('a[href*="/productos/"]')
      ? card
      : card.querySelector('a.js-product-item-image-link-private[href*="/productos/"], a[href*="/productos/"]');
    if (!link || link.closest(".js-cart, .cart, #cart-drawer, .cart-drawer, .js-cart-widget")) return;

    var path = getPathKey(link.href);
    var product = findCatalogProduct(products, path);
    var temporarilyOut = !!(path && AGOTADOS[path]);

    var productItem = card.matches(".js-item-product")
      ? card
      : (link.closest(".js-item-product, .js-product-item-private, .product-item, .js-product-container") || card);

    // Mostrar el plazo encima del botón nativo, dentro de la tarjeta completa.
    var buyButton = productItem.querySelector(
      'input[data-component="product-list-item.add-to-cart"], button[data-component="product-list-item.add-to-cart"]'
    );
    if (buyButton && !productItem.querySelector(".sager-card-import-notice")) {
      var notice = document.createElement("div");
      notice.className = "sager-import-notice sager-card-import-notice";
      notice.textContent = "ENVÍO DE 7 A 15 DÍAS";
      buyButton.insertAdjacentElement("beforebegin", notice);
    }

    var image = link.querySelector("img");
    if (!image) return;

    var container = image.closest(
      ".js-product-item-image-container-private, .product-item-image-container, .item-image, .item-image-slider"
    );
    if (!container || !productItem.contains(container)) return;

    productItem.querySelectorAll(".sager-product-label--card").forEach(function (existing) {
      if (existing.parentElement !== container) existing.remove();
    });

    if (getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }
    // Las etiquetas de categorías se gestionan por separado leyendo el HTML público de cada ficha.
    // Las fichas individuales conservan su lógica original en applyProductPage().
  }

  function applyCardsIn(root, products) {
    if (!root || !root.querySelectorAll) return;

    var cards = new Set();
    function addCard(card) {
      if (card && card.matches && card.matches(".js-item-product, a[href*='/productos/']")) {
        cards.add(card);
      }
    }

    if (root.matches) {
      addCard(root);
      if (!root.matches(".js-item-product") && root.closest) addCard(root.closest(".js-item-product"));
    }

    root.querySelectorAll(".js-item-product").forEach(addCard);
    root.querySelectorAll('a[href*="/productos/"]').forEach(function (link) {
      if (!link.closest(".js-item-product")) addCard(link);
    });

    cards.forEach(function (card) {
      applyCard(card, products);
    });
  }

  function start() {
    applyAvailabilityNotice();
    applyShippingCostNotice();
    observeProductCardSliders(document);
    attachProductGalleryKeyboard();
    attachProductGalleryControls();
    attachProductGalleryCounter();
    attachProductThumbWheel();
    window.addEventListener("load", function () {
      attachProductThumbWheel();
      attachProductGalleryControls();
      attachProductGalleryCounter();
    }, { once: true });

    // Observar solo nodos añadidos: no volver a recorrer todas las tarjetas
    // ante cambios de texto, atributos o elementos ajenos al catálogo.
    var observer = new MutationObserver(function (mutations) {
      attachProductThumbWheel();
      attachProductGalleryControls();
      attachProductGalleryCounter();
      if (!CACHE && !AGOTADOS_READY) return;

      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          observeProductCardSliders(node);
          applyCardsIn(node, CACHE);
        });
      });

      if (isProductPage) applyAvailabilityNotice();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    Promise.all([fetchCatalog(), fetchAgotados()]).then(function (results) {
      var products = results[0];
      applyProductPage(products);
      applyCardsIn(document, products);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

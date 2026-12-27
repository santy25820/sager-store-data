(function () {
  "use strict";

  if (window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__) return;

  var STYLE_ID = "sager-global-filter-ui-style";
  var ROOT_CLASS = "sager-global-filter-ui-active";
  var SORTS = [
    { id: "featured", label: "Destacados" },
    { id: "name-asc", label: "Nombre A–Z" },
    { id: "name-desc", label: "Nombre Z–A" },
    { id: "price-asc", label: "Precio menor a mayor" },
    { id: "price-desc", label: "Precio mayor a menor" }
  ];
  var AVAILABILITY = [
    { id: "preventa", label: "Preventa" },
    { id: "novedad", label: "Novedad" },
    { id: "disponible", label: "Disponible para importación" },
    { id: "agotado", label: "Agotado" },
    { id: "retirada", label: "Próxima retirada" }
  ];
  var PRICES = [
    { id: "under-25", label: "Menos de $25" },
    { id: "25-50", label: "$25 – $50" },
    { id: "50-75", label: "$50 – $75" },
    { id: "75-100", label: "$75 – $100" },
    { id: "100-plus", label: "$100+" }
  ];
  var TYPES = [
    { id: "sets", label: "Sets" },
    { id: "llaveros", label: "Llaveros" },
    { id: "etiquetas", label: "Etiquetas" },
    { id: "bolsas", label: "Bolsas" },
    { id: "mochilas", label: "Mochilas" },
    { id: "exhibidores", label: "Expositores" }
  ];
  var PIECES = [
    { id: "1-99", label: "1–99 piezas" },
    { id: "100-249", label: "100–249 piezas" },
    { id: "250-499", label: "250–499 piezas" },
    { id: "500-999", label: "500–999 piezas" },
    { id: "1000-1999", label: "1.000–1.999 piezas" },
    { id: "2000-plus", label: "2.000 piezas o más" }
  ];
  var AGES = [
    { id: "age-1-5-3", label: "1.5–3+" },
    { id: "age-4-5", label: "4–5+" },
    { id: "age-6-8", label: "6–8+" },
    { id: "age-9-12", label: "9–12+" },
    { id: "age-13-17", label: "13–17+" },
    { id: "age-18-plus", label: "18+" }
  ];

  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function selectedArray(value) {
    return Array.isArray(value) ? value.slice() : (value ? [value] : []);
  }

  function activeFilterCount(filters) {
    return [
      filters.availability,
      filters.types,
      filters.prices,
      filters.themes,
      filters.ages,
      filters.pieces,
      filters.years
    ].reduce(function (total, value) {
      return total + selectedArray(value).length;
    }, 0);
  }

  function installStickyControlsOffset(controls) {
    var header = document.querySelector("header.js-head-main");
    if (!header) return function () {};

    var observer = null;
    var frame = 0;
    var lastOffset = null;
    var compressed = header.classList.contains("compress");
    var COMPRESSED_OFFSET = 127.5;

    function applyOffset(value) {
      var offset = Math.round(value * 100) / 100;
      if (offset === lastOffset) return;
      lastOffset = offset;
      controls.style.setProperty("--sager-category-controls-sticky-top", offset + "px");
    }

    function updateOffset() {
      frame = 0;
      // Durante la compresión no perseguimos la transición de top del header.
      // Morelia añade "compress" antes de terminar su animación; usamos
      // directamente el borde inferior final ya validado (127.5px).
      if (compressed) {
        applyOffset(COMPRESSED_OFFSET);
        return;
      }
      var bottom = Math.max(0, header.getBoundingClientRect().bottom);
      applyOffset(bottom);
    }

    function scheduleUpdate() {
      if (frame) return;
      frame = window.requestAnimationFrame(updateOffset);
    }

    function onHeaderClassChange() {
      var nextCompressed = header.classList.contains("compress");
      if (nextCompressed !== compressed) {
        compressed = nextCompressed;
        if (compressed) {
          if (frame) {
            window.cancelAnimationFrame(frame);
            frame = 0;
          }
          applyOffset(COMPRESSED_OFFSET);
        } else {
          scheduleUpdate();
        }
      }
    }

    updateOffset();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    if (typeof MutationObserver === "function") {
      observer = new MutationObserver(onHeaderClassChange);
      observer.observe(header, { attributes: true, attributeFilter: ["class"] });
    }

    return function () {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
    };
  }

  function installStickyTexture(controls, container) {
    var texture = getComputedStyle(document.body, "::before");
    var bodyStyle = getComputedStyle(document.body);
    var image = texture.backgroundImage;
    if (!image || image === "none") {
      console.warn("SAGER | No se encontró la textura original en body::before.");
      return;
    }
    controls.style.setProperty("background-color", bodyStyle.backgroundColor || "#000", "important");
    controls.style.setProperty("background-image", image, "important");
    controls.style.setProperty("background-size", texture.backgroundSize, "important");
    controls.style.setProperty("background-repeat", texture.backgroundRepeat, "important");
    controls.style.setProperty("background-position", "0px 0px", "important");
    controls.style.setProperty("background-attachment", "fixed", "important");
    controls.style.setProperty("border-bottom", "1px solid #e5e5e5", "important");
    container.style.setProperty("background", "transparent", "important");
    container.style.setProperty("background-image", "none", "important");
  }

  function styleEarlyNativePager() {
    var category = document.querySelector(".category-body");
    if (!category) return;
    var pager = null;
    var structural = category.querySelectorAll(".row.justify-content-center.align-items-center.mt-4");
    for (var i = 0; i < structural.length; i++) {
      var candidate = structural[i];
      var counter = candidate.querySelector(".text-center");
      var numbers = counter ? Array.prototype.filter.call(counter.querySelectorAll("span"), function (span) {
        return /^\d+$/.test(span.textContent.trim());
      }) : [];
      if (numbers.length >= 2 && candidate.querySelectorAll(".col-auto").length >= 3 &&
          candidate.querySelectorAll(".col-auto a").length >= 1) {
        pager = candidate;
        break;
      }
    }
    if (!pager) {
      var links = category.querySelectorAll("a[href]");
      for (var j = 0; j < links.length && !pager; j++) {
        if (!/\/page\/\d+\/?$/i.test(new URL(links[j].href, location.href).pathname)) continue;
        var node = links[j];
        for (var depth = 0; node && depth < 7; depth++, node = node.parentElement) {
          var text = (node.textContent || "").replace(/\s+/g, " ").trim();
          if (/(?:Página\s*)?\d+\s*(?:\/|de)\s*\d+/i.test(text)) { pager = node; break; }
        }
      }
    }
    if (!pager) return;
    pager.classList.add("sager-category-pager");
    var pagerLinks = pager.querySelectorAll("a");
    var currentMatch = location.pathname.match(/\/page\/(\d+)/i);
    var currentPage = currentMatch ? parseInt(currentMatch[1], 10) : 1;
    pagerLinks.forEach(function (link, index) {
      var direction;
      if (pagerLinks.length === 2) direction = index === 0 ? "previous" : "next";
      else {
        var targetMatch = new URL(link.href, location.href).pathname.match(/\/page\/(\d+)/i);
        var targetPage = targetMatch ? parseInt(targetMatch[1], 10) : 1;
        direction = targetPage < currentPage ? "previous" : "next";
      }
      link.classList.add("sager-product-gallery-arrow", "sager-product-gallery-arrow--" + direction);
      link.setAttribute("aria-label", direction === "previous" ? "Página anterior" : "Página siguiente");
      if (link.getAttribute("data-sager-arrow-styled") !== direction) {
        link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' +
          (direction === "previous" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6") +
          '"/></svg>';
        link.setAttribute("data-sager-arrow-styled", direction);
      }
    });
    var label = pager.querySelector(".text-center");
    if (label) {
      label.classList.add("sager-category-pagination-counter");
      var values = Array.prototype.map.call(label.querySelectorAll("span"), function (span) {
        return span.textContent.trim();
      }).filter(function (value) { return /^\d+$/.test(value); });
      if (values.length >= 2) label.textContent = values[0] + "/" + values[values.length - 1];
    }
  }

  function mountLoading() {
    if (window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__) return window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__;
    if (window.__SAGER_GLOBAL_FILTER_UI_V1__) return window.__SAGER_GLOBAL_FILTER_UI_V1__;
    var controls = document.querySelector(".js-category-controls");
    var container = controls && controls.querySelector(".category-controls-container");
    if (!container) throw new Error("No se encontró el contenedor de controles de categoría.");
    var actions = node("div", "sager-global-ui-actions sager-global-ui-loading");
    actions.setAttribute("aria-busy", "true");
    var sortButton = node("button", "sager-global-ui-button", "Ordenar");
    var filterButton = node("button", "sager-global-ui-button", "Filtrar");
    sortButton.type = filterButton.type = "button";
    sortButton.disabled = filterButton.disabled = true;
    sortButton.setAttribute("aria-disabled", "true");
    filterButton.setAttribute("aria-disabled", "true");
    var progress = node("span", "sager-global-ui-progress");
    progress.setAttribute("role", "status");
    progress.setAttribute("aria-live", "polite");
    var track = node("span", "sager-global-ui-progress-track");
    var bar = node("span", "sager-global-ui-progress-bar");
    track.appendChild(bar);
    var label = node("span", "sager-global-ui-progress-label", "Preparando filtros…");
    progress.append(track, label);
    actions.append(sortButton, filterButton, progress);
    container.appendChild(actions);
    styleEarlyNativePager();
    var earlyPagerObserver = new MutationObserver(styleEarlyNativePager);
    if (document.body) earlyPagerObserver.observe(document.body, { childList: true, subtree: true });
    controls.classList.add(ROOT_CLASS);
    var removeOffset = installStickyControlsOffset(controls);
    installStickyTexture(controls, container);
    var stages = {
      collecting: "Recopilando productos",
      preparing: "Preparando datos",
      activating: "Activando filtros",
      error: "No se pudieron preparar los filtros"
    };
    var api = {
      setStage: function (stage) { label.textContent = stages[stage] || "Preparando filtros…"; },
      destroy: function () {
        earlyPagerObserver.disconnect();
        actions.remove();
        removeOffset();
        controls.style.removeProperty("--sager-category-controls-sticky-top");
        controls.style.removeProperty("background-color");
        controls.style.removeProperty("background-image");
        controls.style.removeProperty("background-size");
        controls.style.removeProperty("background-repeat");
        controls.style.removeProperty("background-position");
        controls.style.removeProperty("background-attachment");
        controls.style.removeProperty("border-bottom");
        container.style.removeProperty("background");
        container.style.removeProperty("background-image");
        controls.classList.remove(ROOT_CLASS);
        delete window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__;
        return true;
      }
    };
    window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__ = api;
    return api;
  }

  function mount() {
    if (window.__SAGER_CUSTOM_FILTERS_V1__) {
      throw new Error("El filtro anterior está activo. No se permite ejecutar ambas interfaces a la vez.");
    }
    var preview = window.__SAGER_GLOBAL_FILTER_PREVIEW__;
    if (!preview || !preview.filters || typeof preview.getResults !== "function") {
      throw new Error("Primero debes preparar la vista previa global.");
    }
    if (window.__SAGER_GLOBAL_FILTER_UI_V1__) return window.__SAGER_GLOBAL_FILTER_UI_V1__;

    var controls = document.querySelector(".js-category-controls");
    var container = controls && controls.querySelector(".category-controls-container");
    if (!container) throw new Error("No se encontró el contenedor de controles de categoría.");
    if (window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__) {
      window.__SAGER_GLOBAL_FILTER_LOADING_UI_V1__.destroy();
    }

    var state = preview.filters;
    var originalAvailability = state.availability;
    var originalTypes = selectedArray(state.types);
    var originalPrices = selectedArray(state.prices);
    var originalSort = state.sort;

    // Los paginadores pueden aparecer después del montaje o ser reconstruidos.
    // Se detectan dinámicamente y se conserva el display original de cada nodo.
    var nativePager = null;
    var customPager = null;
    var pagerDisplays = new WeakMap();

    function rememberPagerDisplay(element) {
      if (element && !pagerDisplays.has(element)) {
        pagerDisplays.set(element, {
          value: element.style.getPropertyValue("display"),
          priority: element.style.getPropertyPriority("display")
        });
      }
    }

    function findNativePager() {
      // La búsqueda debe quedar limitada al cuerpo de categoría.
      // Buscar en document también encuentra enlaces /page/N del menú superior
      // y puede aplicarles accidentalmente las clases/íconos del paginador.
      var category = document.querySelector(".category-body");
      if (!category) return null;
      var roots = [category];
      var seen = new Set();

      function isPageLink(link) {
        try {
          var url = new URL(link.href, window.location.href);
          return /\/page\/\d+\/?$/i.test(url.pathname) ||
            url.searchParams.has("page") || url.searchParams.has("p");
        } catch (error) {
          return false;
        }
      }

      // En páginas secundarias el paginador puede no tener enlaces con
      // /page/N: el anterior vuelve a la URL base y el siguiente deshabilitado
      // carece de href. Reconocemos la estructura nativa por su contador.
      var structuralPagers = category.querySelectorAll(
        ".row.justify-content-center.align-items-center.mt-4"
      );
      for (var s = 0; s < structuralPagers.length; s++) {
        var structural = structuralPagers[s];
        var counter = structural.querySelector(".text-center");
        if (!counter) continue;
        var numbers = Array.prototype.filter.call(
          counter.querySelectorAll("span"),
          function (span) { return /^\d+$/.test(span.textContent.trim()); }
        );
        var navColumns = structural.querySelectorAll(".col-auto");
        var navLinks = structural.querySelectorAll(".col-auto a");
        if (numbers.length >= 2 && navColumns.length >= 3 && navLinks.length >= 1) {
          return structural;
        }
      }

      for (var r = 0; r < roots.length; r++) {
        var candidates = roots[r].querySelectorAll("a[href]");
        for (var i = 0; i < candidates.length; i++) {
          if (!isPageLink(candidates[i])) continue;

          var node = candidates[i];
          var fallback = null;
          for (var depth = 0; node && depth < 7; depth++, node = node.parentElement) {
            if (seen.has(node)) continue;
            seen.add(node);
            if (node.closest("#sager-global-preview-pagination")) break;

            var pageLinks = Array.prototype.filter.call(
              node.querySelectorAll("a[href]"), isPageLink
            );
            if (pageLinks.length < 1) continue;

            var text = (node.textContent || "").replace(/\s+/g, " ").trim();
            var hasCounter = /(?:Página\s*)?\d+\s*(?:\/|de)\s*\d+/i.test(text);
            var hasCurrentMarker = !!node.querySelector(
              ".text-center, [aria-current='page'], .active, .current"
            );

            if (hasCounter || hasCurrentMarker) return node;
            if (!fallback && pageLinks.length >= 2) fallback = node;
          }
          if (fallback) return fallback;
        }
      }
      return null;
    }

    function findCustomPager() {
      return document.getElementById("sager-global-preview-pagination");
    }

    function refreshPagerReferences() {
      var nextNative = findNativePager();
      var nextCustom = findCustomPager();
      if (nextNative !== nativePager) {
        nativePager = nextNative;
        rememberPagerDisplay(nativePager);
      }
      if (nextCustom !== customPager) {
        customPager = nextCustom;
        rememberPagerDisplay(customPager);
      }
    }

    function galleryArrow(direction) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' +
        (direction === "previous" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6") +
        '"/></svg>';
    }

    function styleNativePager() {
      if (!nativePager) return;
      nativePager.classList.add("sager-category-pager");
      nativePager.setAttribute("data-sager-pager-styled", "true");
      var links = nativePager.querySelectorAll("a");
      var currentPath = window.location.pathname;
      var currentMatch = currentPath.match(/\/page\/(\d+)/);
      var currentPage = currentMatch ? parseInt(currentMatch[1], 10) : 1;
      links.forEach(function (link, index) {
        var direction;
        if (links.length === 2) {
          direction = index === 0 ? "previous" : "next";
        } else {
          var targetPath = new URL(link.href, window.location.href).pathname;
          var targetMatch = targetPath.match(/\/page\/(\d+)/);
          var targetPage = targetMatch ? parseInt(targetMatch[1], 10) : 1;
          direction = targetPage < currentPage ? "previous" : "next";
        }
        link.classList.add("sager-product-gallery-arrow", "sager-product-gallery-arrow--" + direction);
        link.setAttribute("aria-label", direction === "previous" ? "Página anterior" : "Página siguiente");
        link.setAttribute("title", direction === "previous" ? "Página anterior" : "Página siguiente");
        if (link.getAttribute("data-sager-arrow-styled") !== direction) {
          link.innerHTML = galleryArrow(direction);
          link.setAttribute("data-sager-arrow-styled", direction);
        }
      });
      var counter = nativePager.querySelector(".text-center");
      if (!counter) {
        counter = Array.prototype.find.call(nativePager.querySelectorAll("span, div, p"), function (element) {
          if (element.closest("a")) return false;
          var value = (element.textContent || "").replace(/\s+/g, " ").trim();
          return /(?:Página\s*)?\d+\s*(?:\/|de)\s*\d+/i.test(value);
        });
      }
      if (counter) {
        counter.classList.add("sager-category-pagination-counter");
        var counterText = counter.textContent.replace(/\s+/g, " ").trim();
        var counterMatch = counterText.match(/(?:Página\s*)?(\d+)\s*(?:\/|de)\s*(\d+)/i);
        if (!counterMatch) {
          var values = Array.prototype.map.call(counter.querySelectorAll("span"), function (span) {
            return span.textContent.trim();
          }).filter(function (value) { return /^\d+$/.test(value); });
          if (values.length >= 2) counterMatch = [counterText, values[0], values[values.length - 1]];
        }
        if (counterMatch) {
          var compactCounter = counterMatch[1] + "/" + counterMatch[2];
          if (counter.textContent.trim() !== compactCounter) counter.textContent = compactCounter;
          counter.setAttribute("data-sager-counter-styled", "true");
        }
      }
    }

    function styleCustomPager() {
      if (!customPager) return;
      customPager.classList.add("sager-category-pager");
      customPager.setAttribute("data-sager-pager-styled", "true");
      var buttons = customPager.querySelectorAll("button");
      if (buttons[0]) {
        buttons[0].classList.add("sager-product-gallery-arrow", "sager-product-gallery-arrow--previous");
        buttons[0].setAttribute("aria-label", "Página anterior");
        buttons[0].setAttribute("title", "Página anterior");
        if (buttons[0].getAttribute("data-sager-arrow-styled") !== "previous") {
          buttons[0].innerHTML = galleryArrow("previous");
          buttons[0].setAttribute("data-sager-arrow-styled", "previous");
        }
      }
      if (buttons[1]) {
        buttons[1].classList.add("sager-product-gallery-arrow", "sager-product-gallery-arrow--next");
        buttons[1].setAttribute("aria-label", "Página siguiente");
        buttons[1].setAttribute("title", "Página siguiente");
        if (buttons[1].getAttribute("data-sager-arrow-styled") !== "next") {
          buttons[1].innerHTML = galleryArrow("next");
          buttons[1].setAttribute("data-sager-arrow-styled", "next");
        }
      }
      var label = customPager.querySelector("span");
      if (label) {
        label.classList.add("sager-category-pagination-counter");
        var match = label.textContent.match(/(?:Página\s*)?(\d+)\s*(?:\/|de)\s*(\d+)/i);
        if (match) {
          var compactLabel = match[1] + "/" + match[2];
          if (label.textContent.trim() !== compactLabel) label.textContent = compactLabel;
          label.setAttribute("data-sager-counter-styled", "true");
        }
      }
    }

    function hasCustomPaginationMode() {
      return selectedArray(state.availability).length > 0 ||
        selectedArray(state.types).length > 0 ||
        selectedArray(state.prices).length > 0 ||
        selectedArray(state.themes).length > 0 ||
        selectedArray(state.ages).length > 0 ||
        selectedArray(state.pieces).length > 0 ||
        selectedArray(state.years).length > 0 ||
        (state.sort && state.sort !== "featured");
    }

    function syncNativePager() {
      refreshPagerReferences();
      styleNativePager();
      styleCustomPager();
      var filtered = hasCustomPaginationMode();
      if (nativePager) {
        if (filtered) nativePager.style.setProperty("display", "none", "important");
        else {
          var nativeDisplay = pagerDisplays.get(nativePager);
          if (nativeDisplay && nativeDisplay.value) nativePager.style.setProperty("display", nativeDisplay.value, nativeDisplay.priority);
          else nativePager.style.removeProperty("display");
        }
      }
      if (customPager) {
        if (filtered) {
          var customDisplay = pagerDisplays.get(customPager);
          if (customDisplay && customDisplay.value) customPager.style.setProperty("display", customDisplay.value, customDisplay.priority);
          else customPager.style.removeProperty("display");
        } else {
          customPager.style.setProperty("display", "none", "important");
        }
      }
    }

    var buttons = node("div", "sager-global-ui-actions");
    var sortButton = node("button", "sager-global-ui-button", "Ordenar");
    var filterButton = node("button", "sager-global-ui-button", "Filtrar");
    sortButton.type = filterButton.type = "button";
    var activeFilterBadge = node("span", "sager-global-ui-filter-count", "0");
    activeFilterBadge.setAttribute("aria-hidden", "true");
    filterButton.appendChild(activeFilterBadge);
    var resultCount = node("span", "sager-global-ui-total", "90 productos");
    resultCount.setAttribute("aria-live", "polite");
    resultCount.setAttribute("aria-label", "Total de productos encontrados");
    buttons.append(sortButton, filterButton, resultCount);

    var sortLayer = buildLayer("sort", "Ordenar");
    var filterLayer = buildLayer("filter", "Filtrar");
    container.appendChild(buttons);
    document.body.append(sortLayer.backdrop, filterLayer.backdrop);
    controls.classList.add(ROOT_CLASS);
    var removeStickyOffsetListeners = installStickyControlsOffset(controls);
    installStickyTexture(controls, container);

    function buildLayer(kind, heading) {
      var backdrop = node("div", "sager-global-ui-backdrop");
      backdrop.hidden = true;
      backdrop.setAttribute("data-sager-global-ui-layer", kind);
      var dialog = node("section", "sager-global-ui-dialog");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-label", heading);
      var header = node("header", "sager-global-ui-header");
      header.appendChild(node("h2", "", heading));
      var close = node("button", "sager-global-ui-close", "×");
      close.type = "button";
      close.setAttribute("aria-label", "Cerrar panel");
      header.appendChild(close);
      var content = node("div", "sager-global-ui-content");
      dialog.append(header, content);
      backdrop.appendChild(dialog);
      close.addEventListener("click", function () { closeLayer(backdrop); });
      backdrop.addEventListener("click", function (event) {
        if (event.target === backdrop) closeLayer(backdrop);
      });
      return { backdrop: backdrop, content: content };
    }

    function addSection(parent, title, options, groupName, current, multiple) {
      var section = node("section", "sager-global-ui-section");
      section.appendChild(node("h3", "", title));
      var list = node("div", "sager-global-ui-options");
      options.forEach(function (option) {
        var label = node("label", "sager-global-ui-option");
        var input = node("input");
        input.type = multiple ? "checkbox" : "radio";
        input.name = groupName;
        input.value = option.id;
        input.checked = current.indexOf(option.id) !== -1;
        var caption = node("span", "", option.label);
        label.append(input, caption);
        list.appendChild(label);
        input.addEventListener("change", function () {
          if (groupName === "sager-global-sort") {
            if (input.checked) state.sort = input.value;
          } else {
            var values = Array.prototype.slice.call(
              list.querySelectorAll("input:checked")
            ).map(function (item) { return item.value; });
            if (groupName === "sager-global-availability") state.availability = values;
            if (groupName === "sager-global-types") state.types = values;
            if (groupName === "sager-global-prices") state.prices = values;
            if (groupName === "sager-global-themes") state.themes = values;
            if (groupName === "sager-global-ages") state.ages = values;
            if (groupName === "sager-global-pieces") state.pieces = values;
            if (groupName === "sager-global-years") state.years = values;
          }
          state.page = 1;
          preview.render();
          refresh();
          if (!multiple) closeLayer(sortLayer.backdrop);
        });
      });
      section.appendChild(list);
      parent.appendChild(section);
      return list;
    }

    addSection(sortLayer.content, "Ordenar productos", SORTS, "sager-global-sort",
      [state.sort || "featured"], false);
    addSection(filterLayer.content, "Disponibilidad", AVAILABILITY,
      "sager-global-availability", selectedArray(state.availability), true);
    var availableTypes = TYPES.filter(function (type) {
      return preview.records.some(function (record) { return record.type === type.id; });
    });
    if (availableTypes.length) {
      addSection(filterLayer.content, "Tipo de producto", availableTypes,
        "sager-global-types", selectedArray(state.types), true);
    }
    addSection(filterLayer.content, "Precio", PRICES, "sager-global-prices",
      selectedArray(state.prices), true);

    function distinctValues(field) {
      return Array.from(new Set(preview.records.map(function (record) {
        var value = record[field];
        return value === null || value === undefined ? "" : String(value).trim();
      }).filter(Boolean)));
    }
    var availableThemes = distinctValues("theme").sort(function (a, b) { return a.localeCompare(b, "es"); });
    if (availableThemes.length) {
      addSection(filterLayer.content, "Temas", availableThemes.map(function (value) {
        return { id: value, label: value };
      }), "sager-global-themes", selectedArray(state.themes), true);
    }

    var availableAgeIds = new Set();
    preview.records.forEach(function (record) {
      (Array.isArray(record.ageRanges) ? record.ageRanges : []).forEach(function (id) {
        availableAgeIds.add(id);
      });
    });
    var availableAges = AGES.filter(function (range) { return availableAgeIds.has(range.id); });
    if (availableAges.length) {
      addSection(filterLayer.content, "Edad recomendada", availableAges,
        "sager-global-ages", selectedArray(state.ages), true);
    }

    var availablePieces = PIECES.filter(function (range) {
      var bounds = preview.piecesRanges.find(function (item) { return item.id === range.id; });
      return bounds && preview.records.some(function (record) {
        return record.pieces !== null && record.pieces >= bounds.min && record.pieces < bounds.max;
      });
    });
    if (availablePieces.length) {
      addSection(filterLayer.content, "Piezas", availablePieces,
        "sager-global-pieces", selectedArray(state.pieces), true);
    }

    var availableYears = distinctValues("year").sort(function (a, b) { return Number(b) - Number(a); });
    if (availableYears.length) {
      addSection(filterLayer.content, "Año de lanzamiento", availableYears.map(function (value) {
        return { id: value, label: value };
      }), "sager-global-years", selectedArray(state.years), true);
    }

    var footer = node("div", "sager-global-ui-footer");
    var reset = node("button", "sager-global-ui-reset", "Limpiar filtros");
    reset.type = "button";
    var status = node("p", "sager-global-ui-status", "");
    footer.append(reset, status);
    filterLayer.content.appendChild(footer);
    reset.addEventListener("click", function () {
      state.availability = [];
      state.types = [];
      state.prices = [];
      state.themes = [];
      state.ages = [];
      state.pieces = [];
      state.years = [];
      state.page = 1;
      filterLayer.content.querySelectorAll("input[type=checkbox]").forEach(function (input) {
        input.checked = false;
      });
      preview.render();
      refresh();
    });

    function refresh() {
      syncNativePager();
      var matchCount = String(preview.getResults().length);
      resultCount.textContent = matchCount + (matchCount === "1" ? " producto" : " productos");
      var filtersActive = activeFilterCount(state);
      var customSortActive = !!state.sort && state.sort !== "featured";
      sortButton.classList.toggle("is-active", customSortActive);
      sortButton.setAttribute("aria-pressed", String(customSortActive));
      activeFilterBadge.textContent = String(filtersActive);
      activeFilterBadge.hidden = filtersActive === 0;
      filterButton.setAttribute("aria-label", filtersActive
        ? "Filtrar, " + filtersActive + (filtersActive === 1 ? " filtro activo" : " filtros activos")
        : "Filtrar");
      sortLayer.content.querySelectorAll("input[type=radio]").forEach(function (input) {
        input.checked = input.value === state.sort;
      });
      var total = preview.getResults().length;
      status.textContent = total + (total === 1 ? " producto encontrado" : " productos encontrados");
      sortButton.setAttribute("aria-expanded", String(!sortLayer.backdrop.hidden));
      filterButton.setAttribute("aria-expanded", String(!filterLayer.backdrop.hidden));
    }

    function openLayer(layer) {
      closeLayer(sortLayer.backdrop);
      closeLayer(filterLayer.backdrop);
      layer.hidden = false;
      document.documentElement.classList.add("sager-global-ui-open");
      var close = layer.querySelector(".sager-global-ui-close");
      if (close) close.focus();
    }

    function closeLayer(layer) {
      layer.hidden = true;
      if (sortLayer.backdrop.hidden && filterLayer.backdrop.hidden) {
        document.documentElement.classList.remove("sager-global-ui-open");
      }
    }

    sortButton.addEventListener("click", function () { openLayer(sortLayer.backdrop); });
    filterButton.addEventListener("click", function () { openLayer(filterLayer.backdrop); });
    function onKeydown(event) {
      if (event.key === "Escape") {
        closeLayer(sortLayer.backdrop);
        closeLayer(filterLayer.backdrop);
      }
    }
    document.addEventListener("keydown", onKeydown);

    var pagerObserver = new MutationObserver(function () {
      syncNativePager();
    });
    pagerObserver.observe(document.body, { childList: true, subtree: true });

    var api = {
      version: "1.0.0",
      refresh: refresh,
      destroy: function () {
        document.removeEventListener("keydown", onKeydown);
        pagerObserver.disconnect();
        refreshPagerReferences();
        [nativePager, customPager].forEach(function (element) {
          if (!element) return;
          var original = pagerDisplays.get(element);
          if (original && original.value) element.style.setProperty("display", original.value, original.priority);
          else element.style.removeProperty("display");
          element.classList.remove("sager-category-pager");
          element.removeAttribute("data-sager-pager-styled");
        });
        removeStickyOffsetListeners();
        buttons.remove();
        controls.style.removeProperty("--sager-category-controls-sticky-top");
        controls.style.removeProperty("background-color");
        controls.style.removeProperty("background-image");
        controls.style.removeProperty("background-size");
        controls.style.removeProperty("background-repeat");
        controls.style.removeProperty("background-position");
        controls.style.removeProperty("background-attachment");
        controls.style.removeProperty("border-bottom");
        container.style.removeProperty("background");
        container.style.removeProperty("background-image");
        sortLayer.backdrop.remove();
        filterLayer.backdrop.remove();
        controls.classList.remove(ROOT_CLASS);
        document.documentElement.classList.remove("sager-global-ui-open");
        delete window.__SAGER_GLOBAL_FILTER_UI_V1__;
        return true;
      }
    };
    window.__SAGER_GLOBAL_FILTER_UI_V1__ = api;
    refresh();
    return api;
  }

  window.__SAGER_GLOBAL_FILTER_UI_MODULE_V1__ = {
    version: "1.1.0",
    mountLoading: mountLoading,
    mount: mount
  };
  console.info("SAGER | Interfaz global aislada preparada. Ejecuta __SAGER_GLOBAL_FILTER_UI_MODULE_V1__.mount() para montarla.");
})();
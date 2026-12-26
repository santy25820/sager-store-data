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

  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function selectedArray(value) {
    return Array.isArray(value) ? value.slice() : (value ? [value] : []);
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

    var state = preview.filters;
    var originalAvailability = state.availability;
    var originalTypes = selectedArray(state.types);
    var originalPrices = selectedArray(state.prices);
    var originalSort = state.sort;
    var buttons = node("div", "sager-global-ui-actions");
    var sortButton = node("button", "sager-global-ui-button", "Ordenar");
    var filterButton = node("button", "sager-global-ui-button", "Filtrar");
    sortButton.type = filterButton.type = "button";
    var sortCount = node("span", "sager-global-ui-count", "90");
    var filterCount = node("span", "sager-global-ui-count", "90");
    sortCount.setAttribute("aria-live", "polite");
    filterCount.setAttribute("aria-live", "polite");
    sortCount.setAttribute("aria-label", "Productos encontrados");
    filterCount.setAttribute("aria-label", "Productos encontrados");
    sortButton.appendChild(sortCount);
    filterButton.appendChild(filterCount);
    buttons.append(sortButton, filterButton);

    var sortLayer = buildLayer("sort", "Ordenar");
    var filterLayer = buildLayer("filter", "Filtrar");
    container.appendChild(buttons);
    document.body.append(sortLayer.backdrop, filterLayer.backdrop);
    controls.classList.add(ROOT_CLASS);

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
      state.page = 1;
      filterLayer.content.querySelectorAll("input[type=checkbox]").forEach(function (input) {
        input.checked = false;
      });
      preview.render();
      refresh();
    });

    function refresh() {
      var matchCount = String(preview.getResults().length);
      sortCount.textContent = matchCount;
      filterCount.textContent = matchCount;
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

    var api = {
      version: "1.0.0",
      refresh: refresh,
      destroy: function () {
        document.removeEventListener("keydown", onKeydown);
        buttons.remove();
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
    version: "1.0.0",
    mount: mount
  };
  console.info("SAGER | Interfaz global aislada preparada. Ejecuta __SAGER_GLOBAL_FILTER_UI_MODULE_V1__.mount() para montarla.");
})();
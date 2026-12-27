(function () {
  "use strict";

  // Prototipo aislado: recopila el catálogo completo sin modificar el DOM.
  // No se carga desde loader.js hasta completar las pruebas de integridad.
  if (window.__SAGER_GLOBAL_FILTER_ENGINE_V1__) return;

  var MAX_PAGES = 100;
  var REQUEST_TIMEOUT = 15000;
  var state = {
    status: "idle",
    context: null,
    pages: [],
    products: [],
    errors: [],
    startedAt: null,
    finishedAt: null
  };

  function getContext() {
    var current = new URL(window.location.href);
    var match = /\/page\/(\d+)\/?$/i.exec(current.pathname);
    var basePath = match ? current.pathname.replace(/page\/\d+\/?$/i, "") : current.pathname;
    if (!basePath.endsWith("/")) basePath += "/";

    var queryEntries = Array.from(current.searchParams.entries()).filter(function (entry) {
      return !["page", "p", "sort_by"].includes(entry[0].toLowerCase());
    });

    var params = new URLSearchParams();
    queryEntries.forEach(function (entry) { params.append(entry[0], entry[1]); });
    // No enviar parámetros de orden a Tienda Nube: la vista conserva el orden nativo.

    return {
      origin: current.origin,
      basePath: basePath,
      query: params,
      originalQuery: queryEntries,
      usesPathPagination: !!match || !current.searchParams.has("page")
    };
  }

  function pageNumber(url) {
    var match = /\/page\/(\d+)\/?$/i.exec(url.pathname);
    if (match) return Math.max(1, Number(match[1]));
    return Math.max(1, Number(url.searchParams.get("page") || url.searchParams.get("p") || 1));
  }

  function isSameListing(value, context) {
    try {
      var url = new URL(value, context.origin);
      if (url.origin !== context.origin) return false;
      var path = url.pathname.replace(/\/page\/\d+\/?$/i, "");
      if (!path.endsWith("/")) path += "/";
      if (path !== context.basePath) return false;

      var entries = Array.from(url.searchParams.entries()).filter(function (entry) {
        return !["page", "p", "sort_by"].includes(entry[0].toLowerCase());
      }).sort(function (a, b) {
        return a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);
      });
      var expected = context.originalQuery.slice().sort(function (a, b) {
        return a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]);
      });
      return JSON.stringify(entries) === JSON.stringify(expected);
    } catch (error) {
      return false;
    }
  }

  function canonicalPageUrl(value, context) {
    var source = new URL(value, context.origin);
    var page = pageNumber(source);
    var target = new URL(context.basePath, context.origin);
    context.query.forEach(function (v, k) { target.searchParams.append(k, v); });

    if (page > 1) {
      if (/\/page\/\d+\/?$/i.test(source.pathname) || context.usesPathPagination) {
        target.pathname = context.basePath.replace(/\/$/, "") + "/page/" + page + "/";
      } else {
        target.searchParams.set(source.searchParams.has("p") ? "p" : "page", String(page));
      }
    }
    return target;
  }

  function productKey(card) {
    var link = card.querySelector('a[href*="/productos/"]');
    if (!link) return null;
    try {
      var url = new URL(link.href, window.location.origin);
      return url.origin + url.pathname.replace(/\/+$/, "") + "/";
    } catch (error) {
      return null;
    }
  }

  function collectCards(doc, page) {
    var cards = Array.from(doc.querySelectorAll(".js-product-table .js-item-product"));
    if (!cards.length) cards = Array.from(doc.querySelectorAll(".js-item-product"));
    return cards.map(function (card, index) {
      return {
        key: productKey(card),
        page: page,
        index: index,
        html: card.outerHTML
      };
    }).filter(function (item) { return !!item.key; });
  }

  function discoverPages(doc, context, queue, queued) {
    Array.from(doc.querySelectorAll("a[href]")).forEach(function (link) {
      if (!isSameListing(link.href, context)) return;
      var url = canonicalPageUrl(link.href, context);
      var number = pageNumber(url);
      if (number > 0 && !queued[number]) {
        queued[number] = true;
        queue.push(url);
      }
    });
  }

  function fetchPage(url) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timeout = controller ? setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT) : null;
    return fetch(url.href, {
      credentials: "same-origin",
      cache: "force-cache",
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status + " — " + url.pathname);
      return response.text();
    }).then(function (html) {
      return new DOMParser().parseFromString(html, "text/html");
    }).finally(function () {
      if (timeout) clearTimeout(timeout);
    });
  }

  function run() {
    if (state.status === "loading") return Promise.reject(new Error("La recopilación ya está en curso."));
    state.status = "loading";
    state.context = getContext();
    state.pages = [];
    state.products = [];
    state.errors = [];
    state.startedAt = new Date().toISOString();
    state.finishedAt = null;

    var context = state.context;
    var first = new URL(context.basePath, context.origin);
    context.query.forEach(function (v, k) { first.searchParams.append(k, v); });

    var queue = [first];
    var queued = Object.create(null);
    var visited = Object.create(null);
    var byKey = new Map();
    queued[1] = true;

    var concurrency = 4;
    var active = 0;
    var finished = false;

    function finalize() {
      if (finished) return state;
      finished = true;
      state.pages.sort(function (a, b) { return a.page - b.page; });
      state.errors.sort(function (a, b) { return a.page - b.page; });
      state.products = Array.from(byKey.values()).sort(function (a, b) {
        return a.page - b.page || a.index - b.index;
      });
      state.status = state.errors.length ? "partial" : "complete";
      state.finishedAt = new Date().toISOString();
      return state;
    }

    function pump() {
      if (finished) return Promise.resolve(state);
      while (active < concurrency && queue.length && visitedCount() < MAX_PAGES) {
        var url = queue.shift();
        var number = pageNumber(url);
        if (visited[number]) continue;
        visited[number] = true;
        active += 1;

        // Capturar URL y número de página por solicitud para evitar cruces
        // cuando varias respuestas terminan en distinto orden.
        (function (requestUrl, requestNumber) {
          fetchPage(requestUrl).then(function (doc) {
            var cards = collectCards(doc, requestNumber);
            state.pages.push({ page: requestNumber, url: requestUrl.href, cards: cards.length });
            cards.forEach(function (item) {
              if (!byKey.has(item.key)) byKey.set(item.key, item);
            });
            discoverPages(doc, context, queue, queued);
          }).catch(function (error) {
            state.errors.push({ page: requestNumber, url: requestUrl.href, message: String(error) });
          }).then(function () {
            active -= 1;
            pump();
          });
        })(url, number);
      }

      if (active === 0 && (!queue.length || visitedCount() >= MAX_PAGES)) {
        return Promise.resolve(finalize());
      }
      return Promise.resolve(state);
    }

    function visitedCount() {
      return Object.keys(visited).length;
    }

    return fetchPage(first).then(function (doc) {
      var cards = collectCards(doc, 1);
      state.pages.push({ page: 1, url: first.href, cards: cards.length });
      cards.forEach(function (item) {
        if (!byKey.has(item.key)) byKey.set(item.key, item);
      });
      discoverPages(doc, context, queue, queued);
      visited[1] = true;
      return new Promise(function (resolve) {
        function check() {
          if (finished) return resolve(state);
          pump();
          if (active === 0 && (!queue.length || visitedCount() >= MAX_PAGES)) {
            resolve(finalize());
          } else {
            window.setTimeout(check, 10);
          }
        }
        check();
      });
    }).catch(function (error) {
      state.errors.push({ page: 1, url: first.href, message: String(error) });
      return finalize();
    }).then(function (result) {
      console.info("SAGER | Recopilación global terminada", {
        status: result.status,
        pages: result.pages.length,
        products: result.products.length,
        errors: result.errors
      });
      return result;
    });
  }

  window.__SAGER_GLOBAL_FILTER_ENGINE_V1__ = {
    run: run,
    getState: function () { return state; },
    version: "prototype-1"
  };

  console.info("SAGER | Motor global aislado preparado. Ejecuta __SAGER_GLOBAL_FILTER_ENGINE_V1__.run() para probar la recopilación.");
})();

(function () {
  "use strict";

  // Permite desactivar los módulos desde la página anfitriona si fuera necesario.
  if (window.__SAGER_DISABLE_EXTERNAL_MODULES__ === true) return;

  // No ejecutar módulos externos dentro de un iframe del editor o vista previa.
  try {
    if (window.top !== window.self) {
      console.info("SAGER | Módulos externos omitidos dentro de un iframe.");
      return;
    }
  } catch (error) {
    return;
  }

  var STATE_KEY = "__SAGER_EXTERNAL_LOADER_V2__";
  if (window[STATE_KEY] === "loaded" || window[STATE_KEY] === "loading") return;
  window[STATE_KEY] = "loading";

  var currentScript = document.currentScript;
  var scriptUrl = currentScript && currentScript.src ? currentScript.src : "";
  var BASE = scriptUrl.replace(/loader\.js(?:\?.*)?$/, "");
  var CATALOGO_API = "https://sager-catalogo.santy25820.workers.dev";

  if (!BASE || BASE === scriptUrl) {
    window[STATE_KEY] = "failed";
    console.error("SAGER | No se pudo determinar la ruta base de los módulos.");
    return;
  }

  window.SAGER_CATALOGO_API = CATALOGO_API;
  window.__SAGER_ASSET_PROMISES__ = window.__SAGER_ASSET_PROMISES__ || {};

  function ready() {
    if (document.readyState !== "loading") return Promise.resolve();
    return new Promise(function (resolve) {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  function loadCSS(id, path) {
    var existing = document.getElementById(id);
    if (existing && existing.dataset.sagerState === "loaded") return Promise.resolve();
    if (window.__SAGER_ASSET_PROMISES__[id]) return window.__SAGER_ASSET_PROMISES__[id];

    var link = existing || document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = BASE + path;
    link.dataset.sagerState = "loading";

    var promise = new Promise(function (resolve, reject) {
      link.onload = function () {
        link.dataset.sagerState = "loaded";
        resolve();
      };
      link.onerror = function () {
        link.remove();
        delete window.__SAGER_ASSET_PROMISES__[id];
        reject(new Error("No se pudo cargar " + path));
      };
      if (!existing) document.head.appendChild(link);
    });

    window.__SAGER_ASSET_PROMISES__[id] = promise;
    return promise;
  }

  function loadJS(id, path) {
    var existing = document.getElementById(id);
    if (existing && existing.dataset.sagerState === "loaded") return Promise.resolve();
    if (window.__SAGER_ASSET_PROMISES__[id]) return window.__SAGER_ASSET_PROMISES__[id];

    var script = existing || document.createElement("script");
    script.id = id;
    script.src = BASE + path;
    script.async = false;
    script.dataset.sagerState = "loading";

    var promise = new Promise(function (resolve, reject) {
      script.onload = function () {
        script.dataset.sagerState = "loaded";
        resolve();
      };
      script.onerror = function () {
        script.remove();
        delete window.__SAGER_ASSET_PROMISES__[id];
        reject(new Error("No se pudo cargar " + path));
      };
      if (!existing) document.head.appendChild(script);
    });

    window.__SAGER_ASSET_PROMISES__[id] = promise;
    return promise;
  }

  function isCheckoutPage() {
    return window.location.pathname.replace(/\/+$/, "") === "/finalizar-pedido";
  }

  function hasProductContent() {
    return /^\/productos\/[^/]+\/?$/.test(window.location.pathname) ||
      !!document.querySelector('a[href*="/productos/"]');
  }

  // En Tienda Nube, las tarjetas pueden insertarse después de DOMContentLoaded.
  // Esperar brevemente evita omitir los módulos de productos por una comprobación prematura.
  function waitForProductContent(timeoutMs) {
    if (hasProductContent()) return Promise.resolve(true);

    return new Promise(function (resolve) {
      var finished = false;
      var observer = null;
      var timeout = window.setTimeout(function () {
        finish(false);
      }, timeoutMs);

      function finish(found) {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        if (observer) observer.disconnect();
        resolve(found);
      }

      if (typeof MutationObserver === "undefined" || !document.documentElement) {
        finish(false);
        return;
      }

      observer = new MutationObserver(function () {
        if (hasProductContent()) finish(true);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });

      // Cubre el caso en que el contenido aparezca entre la primera comprobación
      // y la instalación del observador.
      if (hasProductContent()) finish(true);
    });
  }

  // Cadena existente: se conserva sin cambiar sus módulos ni su orden.
  ready().then(function () {
    return loadCSS("sager-footer-css-v2", "checkout/footer.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el CSS general.", error);
  }).then(function () {
    var prerequisites = isCheckoutPage()
      ? loadJS("sager-destinos-js-v2", "destinos.js")
      : Promise.resolve();

    return prerequisites.then(function () {
      return loadJS("sager-footer-js-v2", "checkout/footer.js");
    });
  }).then(function () {
    return loadCSS("sager-general-css-v5", "general.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS general de interfaz.", error);
      });
  }).then(function () {
    return loadCSS("sager-ayuda-css-v1", "ayuda/ayuda.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS del Centro de ayuda.", error);
      })
      .then(function () {
        return loadJS("sager-ayuda-js-v1", "ayuda/ayuda.js");
      });
  }).then(function () {
    if (isCheckoutPage()) return;

    return waitForProductContent(8000).then(function (found) {
      if (!found) return;

      return loadCSS("sager-productos-css-v25", "productos/productos.css")
      .catch(function (error) {
        console.warn("SAGER | No se pudo cargar el CSS de productos.", error);
      })
      .then(function () {
        return loadJS("sager-productos-js-v10", "productos/productos.js");
      })
      .then(function () {
        if (/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) return;
        return loadCSS("sager-category-specs-css-v1", "productos/datos-lego-categorias.css")
          .catch(function (error) {
            console.warn("SAGER | No se pudo cargar el estilo de datos LEGO en tarjetas.", error);
          })
          .then(function () {
            return loadJS("sager-category-specs-js-v1", "productos/datos-lego-categorias.js");
          });
      }).then(function () {
        return loadJS("sager-etiquetas-js-v1", "productos/etiquetas.js");
      });
    });
  }).then(function () {
    window[STATE_KEY] = "loaded";
    console.info("SAGER | Cargador externo v2 completado.");
  }).catch(function (error) {
    window[STATE_KEY] = "failed";
    console.error("SAGER | Error al cargar los módulos externos.", error);
  });

  // Descripción expandible: solo en fichas individuales, debajo de la galería y los botones sociales.
  if (window.location.pathname.indexOf("/productos/") === 0 && window.location.pathname.split("/").filter(Boolean).length === 2) {
    ready().then(function () {
      return loadCSS("sager-product-description-css-v1", "productos/descripcion-expandible.css");
    }).then(function () {
      return loadJS("sager-product-description-js-v1", "productos/descripcion-expandible.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la descripción expandible del producto.", error);
    });
  }

  // Acciones de compra: módulo visual independiente, sin alterar el checkout nativo.
  ready().then(function () {
    return loadCSS("sager-acciones-compra-css-v5", "acciones-compra/acciones-compra.css");
  }).then(function () {
    return loadJS("sager-acciones-compra-js-v5", "acciones-compra/acciones-compra.js");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el módulo de acciones de compra.", error);
  });

  // Sugerencias del buscador: separarlas del campo de texto únicamente en escritorio.
  ready().then(function () {
    return loadCSS("sager-search-suggestions-css-v2", "acciones-compra/buscador-sugerencias.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el ajuste de sugerencias del buscador.", error);
  });

  // Textura global LEGO: capa fija detrás del contenido, en todas las páginas.
  ready().then(function () {
    return loadCSS("sager-global-lego-texture-css-v1", "general/fondo-textura.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar la textura global de fondo.", error);
  });

  // Botón y panel opaco de filtros en categorías y resultados de búsqueda.
  ready().then(function () {
    return loadCSS("sager-category-filters-css-v2", "general/filtros-categorias.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el estilo de filtros.", error);
  });

  // Adelantar el CSS de las tarjetas: no depende de que terminen los módulos JavaScript.
  // loadCSS comparte la misma promesa con la cadena de productos y evita duplicados.
  if (!isCheckoutPage()) {
    ready().then(function () {
      return loadCSS("sager-productos-css-v25", "productos/productos.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo adelantar el estilo de tarjetas.", error);
    });
  }

  // Las etiquetas no esperan la cadena general de productos ni la preparación de filtros.
  // Se cargan al detectar el listado y después de garantizar su CSS.
  if (!isCheckoutPage()) {
    ready().then(function () {
      return waitForProductContent(8000);
    }).then(function (found) {
      if (!found) return;
      return loadCSS("sager-productos-css-v25", "productos/productos.css")
        .then(function () {
          return loadJS("sager-etiquetas-js-v1", "productos/etiquetas.js");
        });
    }).catch(function (error) {
      console.warn("SAGER | No se pudieron adelantar las etiquetas de producto.", error);
    });
  }
  if (!isCheckoutPage() && !/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) {
    ready().then(function () {
      return loadCSS("sager-category-specs-css-v1", "productos/datos-lego-categorias.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo adelantar el estilo de datos LEGO en tarjetas.", error);
    });
  }

  // Filtros globales Sager: integración aislada sobre la base estable.
  // Solo actúa en categorías y resultados de búsqueda; no altera fichas ni checkout.
  function hasSagerFilterListing() {
    return !isCheckoutPage() &&
      !/^\/productos\/[^/]+\/?$/.test(window.location.pathname) &&
      !!document.querySelector(".js-category-controls") &&
      !!document.querySelector(".js-item-product");
  }

  function waitForSagerFilterListing(timeoutMs) {
    if (hasSagerFilterListing()) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var finished = false;
      var observer = null;
      var timeout = window.setTimeout(function () { finish(false); }, timeoutMs);
      function finish(found) {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        if (observer) observer.disconnect();
        resolve(found);
      }
      if (typeof MutationObserver === "undefined" || !document.documentElement) {
        finish(false);
        return;
      }
      observer = new MutationObserver(function () {
        if (hasSagerFilterListing()) finish(true);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      if (hasSagerFilterListing()) finish(true);
    });
  }

  ready().then(function () {
    // Adelantar la descarga del arranque mientras Tienda Nube termina de renderizar el listado.
    window.__SAGER_GLOBAL_FILTER_ASSET_BASE_V1__ = BASE;
    return fetch(BASE + "general/filtros-arranque-global.js", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (code) {
        new Function(code);
        (0, eval)(code);
        var bootstrap = window.__SAGER_GLOBAL_FILTER_BOOTSTRAP_MODULE_V1__;
        if (!bootstrap || typeof bootstrap.start !== "function") {
          throw new Error("El módulo de arranque no quedó disponible.");
        }
        return bootstrap.start();
      })
      .then(function (result) {
        console.info("SAGER | Filtros globales iniciados sobre base estable.", {
          productos: result.preview.records.length,
          resultados: result.preview.getResults().length,
          pagina: result.preview.filters.page,
          orden: result.preview.filters.sort
        });
      });
  }).catch(function (error) {
    console.error("SAGER | No se pudo iniciar el sistema global de filtros.", error);
  });


  // Encabezado y banner de páginas de categoría: tarjeta visual independiente.
  ready().then(function () {
    return loadCSS("sager-category-detail-css-v6", "general/detalle-categoria.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el diseño del encabezado de categoría.", error);
  });

  // Navegación de categorías: independiente de la cadena principal.
  ready().then(function () {
    return loadJS("sager-menu-categorias-js-v1", "pagina-categorias/menu-categorias.js");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo actualizar el menú de categorías.", error);
  });

  // Migas de pan: añadir el acceso a la página central de categorías.
  ready().then(function () {
    return loadJS("sager-breadcrumbs-categories-js-v1", "navegacion/migas.js");
  }).catch(function (error) {
    console.warn("SAGER | No se pudieron actualizar las migas de pan.", error);
  });

  // Página central: solo se carga en /categorias/ y sus errores quedan aislados.
  if (window.location.pathname.replace(/\/+$/, "") === "/categorias") {
    ready().then(function () {
      return loadCSS("sager-pagina-categorias-css-v1", "pagina-categorias/pagina-categorias.css")
        .catch(function (error) {
          console.warn("SAGER | No se pudo cargar el estilo de categorías.", error);
        });
    }).then(function () {
      return loadJS("sager-pagina-categorias-js-v1", "pagina-categorias/pagina-categorias.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página central de categorías.", error);
    });
  }

  // Categorías principales de la página de inicio: módulo aislado.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadJS("sager-home-main-categories-js-v1", "pagina-inicio/categorias-principales.js");
    }).then(function () {
      return loadCSS("sager-home-main-categories-css-v1", "pagina-inicio/categorias-principales.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el diseño de categorías principales.", error);
    });
  }

  // Carrusel principal: indicador de progreso y navegación por teclado.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-slider-css-v2", "pagina-inicio/carrusel-principal.css");
    }).then(function () {
      return loadJS("sager-home-slider-js-v2", "pagina-inicio/carrusel-principal.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el módulo del carrusel principal.", error);
    });
  }
  // Carrusel «Descubre Sager Store»: controles minimalistas y teclado exclusivo cuando está visible.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-discover-slider-css-v1", "pagina-inicio/carrusel-descubre.css");
    }).then(function () {
      return loadJS("sager-home-discover-slider-js-v1", "pagina-inicio/carrusel-descubre.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el carrusel Descubre Sager Store.", error);
    });
  }

  // Producto destacado individual: título y ajuste del espacio inferior.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-single-featured-product-css-v2", "pagina-inicio/producto-destacado.css");
    }).then(function () {
      return loadJS("sager-home-single-featured-product-js-v1", "pagina-inicio/producto-destacado.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el módulo de producto destacado.", error);
    });
  }

  // Título de productos destacados: conservar el diseño aprobado.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-featured-products-title-css-v2", "pagina-inicio/productos-destacados.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el estilo del título de productos destacados.", error);
    });
  }

  // Título de novedades: mismo lenguaje visual que los títulos aprobados.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-new-products-title-css-v1", "pagina-inicio/productos-novedades.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el estilo del título de novedades.", error);
    });
  }

  // Título promocional «Descubre Sager Store»: mismo lenguaje visual de la página de inicio.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadCSS("sager-home-discover-title-css-v1", "pagina-inicio/descubre-sager.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el estilo del título Descubre Sager Store.", error);
    });
  }

  // Título de testimonios: identifica el encabezado exacto y aplica su estilo independiente.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadJS("sager-home-testimonials-title-js-v1", "pagina-inicio/testimonios.js");
    }).then(function () {
      return loadCSS("sager-home-testimonials-title-css-v1", "pagina-inicio/testimonios.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el estilo del título de testimonios.", error);
    });
  }

  // Carrusel adaptable de testimonios: 3 en escritorio, 2 en tablet y 1 en móvil.
  if (window.location.pathname === "/") {
    ready().then(function () {
      return loadJS("sager-home-testimonials-carousel-js-v2", "pagina-inicio/carrusel-testimonios.js");
    }).then(function () {
      return loadCSS("sager-home-testimonials-carousel-css-v4", "pagina-inicio/carrusel-testimonios.css");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el carrusel de testimonios.", error);
    });
  }

  // Fix de producto y título de ofertas: conservar módulos previos y cargar recursos desde este mismo commit.
  // Título de ofertas: se carga independientemente de la ruta para cubrir variantes de la portada.
  ready().then(function () {
    return loadCSS("sager-home-sale-title-css-v3", "pagina-inicio/productos-ofertas.css");
  }).catch(function (error) {
    console.warn("SAGER | No se pudo cargar el estilo del título de ofertas.", error);
  });

  // Carrusel de productos relacionados: barra de progreso y teclado cuando la sección está visible.
  if (/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) {
    ready().then(function () {
      return loadCSS("sager-related-products-slider-css-v1", "productos/carrusel-relacionados.css");
    }).then(function () {
      return loadJS("sager-related-products-slider-js-v1", "productos/carrusel-relacionados.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar el carrusel de productos similares.", error);
    });
  }

  // Datos técnicos LEGO en las tarjetas del carrusel de productos similares.
  if (/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) {
    ready().then(function () {
      return loadCSS("sager-related-specs-css-v1", "productos/datos-lego-categorias.css");
    }).then(function () {
      return loadJS("sager-related-specs-js-v1", "productos/datos-lego-relacionados.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudieron cargar los datos LEGO de productos similares.", error);
    });
  }

  // Datos técnicos LEGO: piezas, edad e instrucciones oficiales en cada ficha.
  if (/^\/productos\/[^/]+\/?$/.test(window.location.pathname)) {
    ready().then(function () {
      return loadCSS("sager-product-specs-css-v2", "productos/datos-lego.css");
    }).then(function () {
      return loadJS("sager-product-specs-js-v1", "productos/datos-lego.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudieron cargar los datos técnicos LEGO.", error);
    });
  }

  // Página de preguntas frecuentes: navegación por temas y respuestas desplegables.
  if (window.location.pathname.replace(/\/+$/, "") === "/preguntas-frecuentes") {
    ready().then(function () {
      return loadCSS("sager-faq-page-css-v1", "pagina-preguntas-frecuentes/preguntas-frecuentes.css");
    }).then(function () {
      return loadJS("sager-faq-page-js-v1", "pagina-preguntas-frecuentes/preguntas-frecuentes.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página de preguntas frecuentes.", error);
    });
  }

  // Página Quiénes Somos: historia del fundador y diseño editorial propio.
  if (window.location.pathname.replace(/\/+$/, "") === "/quienes-somos") {
    ready().then(function () {
      return loadCSS("sager-about-page-css-v1", "pagina-quienes-somos/quienes-somos.css");
    }).then(function () {
      return loadJS("sager-about-page-js-v1", "pagina-quienes-somos/quienes-somos.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página Quiénes Somos.", error);
    });
  }


  // Página Cómo Comprar: guía visual de seis pasos, cargada solo en su ruta.
  if (window.location.pathname.replace(/\/+$/, "") === "/como-comprar") {
    ready().then(function () {
      return loadCSS("sager-how-to-buy-page-css-v1", "pagina-como-comprar/como-comprar.css");
    }).then(function () {
      return loadJS("sager-how-to-buy-page-js-v1", "pagina-como-comprar/como-comprar.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página Cómo Comprar.", error);
    });
  }

  // Página BrickLink: guía visual para localizar sets y compartirlos con Sager Store.
  if (window.location.pathname.replace(/\/+$/, "") === "/bricklink") {
    ready().then(function () {
      return loadCSS("sager-bricklink-guide-css-v1", "pagina-bricklink/bricklink.css");
    }).then(function () {
      return loadJS("sager-bricklink-guide-js-v1", "pagina-bricklink/bricklink.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la guía de BrickLink.", error);
    });
  }


  // Página Decoración: nuevo diseño visual, aislado de los módulos de productos y checkout.
  if (window.location.pathname.replace(/\/+$/, "") === "/decoracion") {
    ready().then(function () {
      return loadCSS("sager-decoracion-css-v1", "pagina-decoracion/decoracion.css");
    }).then(function () {
      return loadJS("sager-decoracion-js-v1", "pagina-decoracion/decoracion.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página Decoración.", error);
    });
  }



  // Página Programa de Creadores: presentación visual inicial, sin formulario ni lógica de postulaciones.
  if (window.location.pathname.split("/").filter(Boolean).join("/") === "/programa-de-creadores") {
    ready().then(function () {
      return loadCSS("sager-creators-page-css-v1", "pagina-creadores/creadores.css");
    }).then(function () {
      return loadJS("sager-creators-page-js-v1", "pagina-creadores/creadores.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página Programa de Creadores.", error);
    });
  }

  // Página de Contacto: utiliza el mismo cargador general, sin una segunda etiqueta script.
  if ((window.location.pathname === "/contacto" || window.location.pathname === "/contacto/")) {
    ready().then(function () {
      return loadCSS("sager-contact-page-css-v3", "pagina-contacto/contacto.css");
    }).then(function () {
      return loadJS("sager-contact-page-js-v3", "pagina-contacto/contacto.js");
    }).catch(function (error) {
      console.warn("SAGER | No se pudo cargar la página de contacto.", error);
    });
  }

})();

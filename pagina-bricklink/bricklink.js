(function () {
  "use strict";

  if (window.__SAGER_BRICKLINK_GUIDE__) return;
  window.__SAGER_BRICKLINK_GUIDE__ = true;

  var images = {
    intro: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-28%20a%20la%28s%29%2011.58.17%E2%80%AFp.%C2%A0m..png",
    search: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.02.25%E2%80%AFa.%C2%A0m..png",
    feedback: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.08.07%E2%80%AFa.%C2%A0m..png",
    shipping: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.13.51%E2%80%AFa.%C2%A0m..png",
    results: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.19.02%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    store: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/1.%20Pa%C3%8Cgina%20principal%20de%20una%20tienda..png",
    themes: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/2.%20Lista%20de%20temas%20y%20li%C3%8Cneas%20de%20la%20tienda..png",
    product: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Ficha%20de%20un%20producto.png",
    productDetail: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.11.23%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    condition: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Condicio%C3%8Cn%20del%20producto%20(New%20:%20Used)..png",
    conditionDetail: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.12.47%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    conditionNote: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.12.26%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    reputation: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Reputacio%C3%8Cn.png",
    reputationDetail: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.14.28%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    addCart: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/6.%20Agregar%20al%20carrito..png",
    cart: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Carrito%20de%20compras.png",
    total: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Resumen%20de%20compra%20con%20Shipping%20Cost%20y%20Taxes.png",
    checkout: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Confirmaci%C3%8Cn%20o%20proceso%20final%20de%20compra.png",
    setCode: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.33.09%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    partCode: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.31.54%C3%A2%C2%AFp.%C3%82%C2%A0m..png",
    studio: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-12-20%20a%20la(s)%208.36.37%C3%A2%C2%AFp.%C3%82%C2%A0m..png"
  };

  function figure(src, alt, title, note, extraClass) {
    return '<figure class="sager-bricklink__figure ' + (extraClass || '') + '"><img src="' + src + '" alt="' + alt + '" loading="lazy"><figcaption><strong>' + title + '</strong><span>' + note + '</span></figcaption></figure>';
  }

  function gallery(items, className) {
    return '<div class="sager-bricklink__gallery ' + (className || '') + '">' + items.join("") + '</div>';
  }

  function boxDiagram() {
    return '<svg viewBox="0 0 520 310" role="img" aria-label="Ilustración de una caja LEGO con el número del set señalado en la parte frontal, cerca del logotipo"><defs><linearGradient id="sagerBoxFace" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f5f5f5"/><stop offset="1" stop-color="#d8d8d8"/></linearGradient></defs><path d="M72 68 350 30 456 88 176 130Z" fill="#e7e7e7" stroke="#222" stroke-width="3"/><path d="M72 68 176 130 176 278 72 214Z" fill="#c7c7c7" stroke="#222" stroke-width="3"/><path d="M176 130 456 88 456 235 176 278Z" fill="url(#sagerBoxFace)" stroke="#222" stroke-width="3"/><rect x="194" y="145" width="66" height="56" rx="7" fill="#e31b23" stroke="#111" stroke-width="2"/><text x="227" y="179" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" font-family="Arial">LEGO</text><rect x="280" y="151" width="87" height="29" rx="4" fill="#fff" stroke="#252525" stroke-width="2"/><text x="323" y="170" text-anchor="middle" font-size="11" font-weight="700" fill="#222" font-family="Arial">12345</text><path d="M324 183 366 222 466 222" fill="none" stroke="#d99a22" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="324" cy="183" r="6" fill="#d99a22" stroke="#fff" stroke-width="2"/><rect x="374" y="205" width="132" height="33" rx="16" fill="#d99a22"/><text x="440" y="226" text-anchor="middle" font-size="10" font-weight="800" fill="#171717" font-family="Arial">NÚMERO DEL SET</text><text x="80" y="295" font-size="12" fill="#666" font-family="Arial">Ejemplo ilustrativo de la cara frontal</text></svg>';
  }

  function manualDiagram() {
    return '<svg viewBox="0 0 520 310" role="img" aria-label="Ilustración de las últimas páginas de instrucciones LEGO con códigos de piezas individuales señalados"><path d="M70 35 Q166 20 258 55 L258 265 Q160 230 70 248Z" fill="#fff" stroke="#242424" stroke-width="3"/><path d="M258 55 Q350 20 450 35 L450 248 Q350 230 258 265Z" fill="#f4f4f4" stroke="#242424" stroke-width="3"/><path d="M258 55 258 265" stroke="#aaa" stroke-width="2"/><text x="93" y="68" font-size="11" font-weight="700" fill="#555" font-family="Arial">PIEZAS DEL SET</text><g fill="#ddd" stroke="#999" stroke-width="1"><rect x="96" y="91" width="22" height="17" rx="3"/><rect x="96" y="132" width="22" height="17" rx="3"/><rect x="96" y="173" width="22" height="17" rx="3"/><rect x="278" y="91" width="22" height="17" rx="3"/><rect x="278" y="132" width="22" height="17" rx="3"/><rect x="278" y="173" width="22" height="17" rx="3"/></g><g fill="#aaa"><rect x="128" y="95" width="65" height="5" rx="2"/><rect x="128" y="105" width="48" height="4" rx="2"/><rect x="128" y="136" width="65" height="5" rx="2"/><rect x="128" y="146" width="48" height="4" rx="2"/><rect x="128" y="177" width="65" height="5" rx="2"/><rect x="128" y="187" width="48" height="4" rx="2"/><rect x="310" y="95" width="65" height="5" rx="2"/><rect x="310" y="105" width="48" height="4" rx="2"/><rect x="310" y="136" width="65" height="5" rx="2"/><rect x="310" y="146" width="48" height="4" rx="2"/></g><rect x="310" y="173" width="86" height="22" rx="4" fill="#fff" stroke="#d99a22" stroke-width="2"/><text x="353" y="188" text-anchor="middle" font-size="11" font-weight="800" fill="#222" font-family="Arial">DESIGN ID</text><path d="M354 198 386 235 474 235" fill="none" stroke="#d99a22" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="354" cy="198" r="6" fill="#d99a22" stroke="#fff" stroke-width="2"/><rect x="378" y="218" width="130" height="33" rx="16" fill="#d99a22"/><text x="443" y="239" text-anchor="middle" font-size="10" font-weight="800" fill="#171717" font-family="Arial">CÓDIGO DE PIEZA</text><text x="72" y="295" font-size="12" fill="#666" font-family="Arial">Ejemplo ilustrativo del inventario de piezas</text></svg>';
  }

  function sectionHeading(eyebrow, title, text) {
    return '<div class="sager-bricklink__section-heading"><p class="sager-bricklink__eyebrow">' + eyebrow + '</p><h2>' + title + '</h2>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
  }

  function render() {
    var content = document.querySelector(".user-content");
    if (!content || content.dataset.sagerBricklinkRendered === "true") return false;

    document.querySelectorAll("h1").forEach(function (heading) {
      if (content.contains(heading)) return;
      if ((heading.textContent || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("es") === "bricklink") heading.remove();
    });

    content.dataset.sagerBricklinkRendered = "true";
    content.innerHTML =
      '<main id="sager-bricklink-guide">' +
        '<header class="sager-bricklink__hero">' +
          '<p class="sager-bricklink__eyebrow">GUÍA VISUAL · SAGER STORE ECUADOR</p>' +
          '<h1>Encuentra ese LEGO que estás buscando</h1>' +
          '<p class="sager-bricklink__lead">Aprende a buscar sets, piezas y minifiguras en BrickLink, revisar las tiendas y compartir tu selección con Sager Store para gestionar la compra desde Estados Unidos o Europa hasta Ecuador.</p>' +
          '<a class="sager-bricklink__button" href="#sager-bricklink-start">Ver la guía <span aria-hidden="true">↓</span></a>' +
        '</header>' +

        '<section class="sager-bricklink__intro" id="sager-bricklink-start">' +
          '<div class="sager-bricklink__intro-copy"><p class="sager-bricklink__eyebrow">¿QUÉ ES BRICKLINK?</p><h2>Un mercado especializado en LEGO</h2><p>BrickLink reúne tiendas y vendedores independientes que ofrecen sets, piezas, minifiguras y otros artículos LEGO. Puedes comparar publicaciones y encontrar productos que no siempre están disponibles en tiendas habituales.</p><p><strong>Importante:</strong> BrickLink no es una tienda de Sager Store. Nosotros gestionamos las compras en Estados Unidos y Europa y coordinamos su importación a Ecuador.</p></div>' +
          figure(images.intro, "Captura original de la página principal de BrickLink", "Explora BrickLink", "La plataforma reúne publicaciones de diferentes vendedores.") +
        '</section>' +

        '<section class="sager-bricklink__code-section">' +
          sectionHeading("ANTES DE BUSCAR", "Identifica el código correcto", "El código del set y los códigos de sus piezas son datos diferentes. Usa el que corresponda a lo que necesitas encontrar.") +
          '<div class="sager-bricklink__diagrams">' +
            '<article class="sager-bricklink__diagram"><div class="sager-bricklink__diagram-art">' + boxDiagram() + '</div><div class="sager-bricklink__diagram-copy"><span class="sager-bricklink__tag">CÓDIGO DEL SET</span><h3>En la caja LEGO</h3><p>El número del set aparece en la parte frontal de la caja, cerca del logotipo LEGO. Ese es el código que debes usar para buscar el modelo completo.</p></div></article>' +
            '<article class="sager-bricklink__diagram"><div class="sager-bricklink__diagram-art">' + manualDiagram() + '</div><div class="sager-bricklink__diagram-copy"><span class="sager-bricklink__tag">CÓDIGO DE PIEZA</span><h3>Al final de las instrucciones</h3><p>En las últimas páginas del manual suele aparecer el inventario de elementos. Allí puedes localizar el código individual de una pieza específica.</p></div></article>' +
          '</div>' +
          gallery([
            figure(images.setCode, "Fotografía de apoyo para localizar el número de set en la caja LEGO", "Ejemplo: código del set", "Esta captura refuerza dónde localizar el número del modelo."),
            figure(images.partCode, "Fotografía de apoyo para localizar los códigos de piezas en las instrucciones LEGO", "Ejemplo: códigos de piezas", "La referencia corresponde a una pieza individual, no al set completo.")
          ], "sager-bricklink__gallery--codes") +
        '</section>' +

        '<section class="sager-bricklink__search-section">' +
          sectionHeading("PASO 1", "Busca el producto", "Escribe el código del set, el nombre o una palabra clave. Puedes buscar sets completos, minifiguras y piezas individuales.") +
          gallery([
            figure(images.results, "Captura de resultados de búsqueda de BrickLink", "Resultados de búsqueda", "Revisa los productos que coinciden con tu búsqueda y abre la publicación que corresponda."),
            figure(images.search, "Captura original de filtros y opciones de búsqueda de BrickLink", "Usa los filtros", "Puedes acotar los resultados por condición, precio, ubicación y otras características.", "filters")
          ], "sager-bricklink__gallery--search") +
          '<div class="sager-bricklink__callout"><strong>Consejo:</strong> confirma que el resultado sea exactamente el set o la pieza que necesitas. Los números y nombres parecidos pueden corresponder a productos diferentes.</div>' +
        '</section>' +

        '<section class="sager-bricklink__store-section">' +
          sectionHeading("PASO 2", "Entra a la tienda del vendedor", "Al abrir una publicación puedes conocer quién la ofrece. Revisa la tienda antes de elegir dónde comprar.") +
          gallery([
            figure(images.store, "Captura de la página principal de una tienda de BrickLink", "Página principal de la tienda", "Aquí puedes conocer la tienda y explorar los productos que ofrece."),
            figure(images.themes, "Captura de la lista de temas y líneas LEGO disponibles en una tienda BrickLink", "Temas y líneas LEGO", "En el panel lateral encontrarás categorías y temas para filtrar el catálogo de esa tienda.")
          ], "sager-bricklink__gallery--store") +
        '</section>' +

        '<section class="sager-bricklink__product-section">' +
          sectionHeading("PASO 3", "Revisa la publicación y su condición", "Antes de elegir, comprueba el estado, el contenido y los detalles del producto. No te guíes únicamente por la fotografía o el precio.") +
          gallery([
            figure(images.product, "Captura de la ficha de un producto en BrickLink", "Ficha del producto", "Comprueba el nombre, la referencia, el precio y los datos de la publicación."),
            figure(images.productDetail, "Captura adicional de los detalles de una publicación de BrickLink", "Detalles de la publicación", "Lee las condiciones indicadas por el vendedor antes de continuar.")
          ], "sager-bricklink__gallery--product") +
          '<div class="sager-bricklink__condition-grid">' +
            figure(images.condition, "Captura que muestra las condiciones New y Used de BrickLink", "New o Used", "New significa nuevo; Used significa usado. Comprueba cuál de las dos condiciones estás seleccionando.") +
            figure(images.conditionDetail, "Detalle de las opciones de condición de un producto en BrickLink", "Comprueba la condición", "La condición puede cambiar el estado y el valor del producto.") +
            figure(images.conditionNote, "Captura complementaria de información de condición en BrickLink", "Lee las notas del vendedor", "Revisa cualquier aclaración sobre empaque, piezas incluidas o estado del artículo.") +
          '</div>' +
          '<div class="sager-bricklink__callout"><strong>Importante:</strong> New y Used no son equivalentes. Si buscas un set nuevo y sellado, confirma expresamente que la publicación cumpla esas condiciones.</div>' +
        '</section>' +

        '<section class="sager-bricklink__reputation-section">' +
          sectionHeading("PASO 4", "Comprueba la reputación del vendedor", "El feedback recoge las valoraciones y comentarios de otros compradores. También puedes revisar los indicadores que aparecen en el perfil de la tienda.") +
          gallery([
            figure(images.reputation, "Captura de los indicadores de reputación de una tienda BrickLink", "Indicadores de la tienda", "Revisa el porcentaje de Praise, la cantidad de Fans y el número de Orders."),
            figure(images.reputationDetail, "Captura de información de reputación y actividad del vendedor BrickLink", "Más información del vendedor", "Consulta los datos del perfil y el historial antes de decidir.")
          ], "sager-bricklink__gallery--reputation") +
          '<div class="sager-bricklink__metric-grid"><article><strong>100% Praise</strong><p>Indica una valoración positiva del vendedor según el feedback registrado. Es una buena señal, pero conviene revisar también el volumen y los comentarios.</p></article><article><strong>Fans</strong><p>Personas que siguen o guardan la tienda como favorita. Puede dar una idea de su seguimiento dentro de BrickLink.</p></article><article><strong>Orders</strong><p>Número de pedidos registrados por la tienda. Ayuda a conocer su actividad y experiencia.</p></article></div>' +
          '<p class="sager-bricklink__body-note">También puedes hacer clic en el número de feedback junto al nombre del vendedor para leer comentarios positivos, neutrales y negativos, y comprobar su ubicación.</p>' +
        '</section>' +

        '<section class="sager-bricklink__regions">' +
          sectionHeading("ORIGEN DE LA COMPRA", "Seleccionamos tiendas de Estados Unidos y Europa", "Sager Store gestiona las compras en estos mercados y coordina posteriormente la importación hasta Ecuador.") +
          '<div class="sager-bricklink__region-grid"><article><span class="sager-bricklink__flag" aria-hidden="true">🇺🇸</span><h3>Estados Unidos</h3><p>En los filtros de envío, configura Estados Unidos como destino y Estados Unidos como ubicación del vendedor.</p></article><article><span class="sager-bricklink__flag" aria-hidden="true">🇪🇺</span><h3>Europa</h3><p>Para localizar vendedores europeos, configura España como destino y la Unión Europea como región de origen.</p></article></div>' +
          figure(images.shipping, "Captura original del menú avanzado de ubicación y envío de BrickLink", "Configura la ubicación y el envío", "Este menú permite filtrar las tiendas según el origen y el destino de envío.") +
          '<p class="sager-bricklink__body-note">La disponibilidad, los costos y las condiciones de envío dependen de cada vendedor y de la dirección configurada. La importación posterior hacia Ecuador se coordina por separado con Sager Store.</p>' +
        '</section>' +

        '<section class="sager-bricklink__cart-section">' +
          sectionHeading("PASO 5", "Agrega los productos al carrito", "Cuando encuentres lo que buscas, selecciona la cantidad y agrégala al carrito de esa tienda.") +
          gallery([
            figure(images.addCart, "Captura de cómo agregar un producto al carrito de BrickLink", "Agregar al carrito", "Verifica la cantidad y añade el artículo a tu selección."),
            figure(images.cart, "Captura del carrito de compras de BrickLink", "Revisa el carrito", "Comprueba los artículos, cantidades y precios antes de compartir tu selección.")
          ], "sager-bricklink__gallery--cart") +
        '</section>' +

        '<section class="sager-bricklink__cost-section">' +
          sectionHeading("PASO 6", "Entiende el costo de la compra", "BrickLink muestra cargos que se suman al valor de los productos. Es importante identificarlos para estimar correctamente el costo de la compra en la tienda.") +
          figure(images.total, "Captura del resumen de compra de BrickLink donde aparecen Shipping Cost y Taxes", "Shipping Cost y Taxes", "Identifica el costo de envío interno y los impuestos que correspondan.") +
          '<div class="sager-bricklink__cost-grid"><article><span class="sager-bricklink__cost-label">SHIPPING COST</span><h3>Costo de envío</h3><p>Es el valor que cobra el vendedor por enviar los productos a la dirección configurada dentro de Estados Unidos o Europa.</p></article><article><span class="sager-bricklink__cost-label">TAXES</span><h3>Impuestos</h3><p>Son los impuestos aplicables a la compra según la ubicación y las condiciones de la operación. Pueden variar según el destino.</p></article></div>' +
          '<div class="sager-bricklink__formula"><span>Valor de los productos</span><b>+</b><span>Shipping Cost</span><b>+</b><span>Taxes aplicables</span><b>=</b><strong>Total de la compra en BrickLink</strong></div>' +
          figure(images.checkout, "Captura del paso final de revisión de compra en BrickLink", "Revisa antes de finalizar", "Comprueba los datos y cargos que aparecen en esta pantalla. No confirmes el pedido ni realices el pago directamente en BrickLink; comparte primero tu selección con Sager Store.") +
          '<p class="sager-bricklink__body-note">Este total todavía no representa el precio final puesto en Ecuador. El traslado internacional y la importación se calculan por separado al preparar tu cotización con Sager Store.</p>' +
        '</section>' +

        '<section class="sager-bricklink__share">' +
          '<div><p class="sager-bricklink__eyebrow">ÚLTIMO PASO</p><h2>Comparte tu carrito con Sager Store</h2><p>Cuando tengas seleccionados los productos, comparte el enlace del carrito o envíanos los enlaces de cada publicación. Revisaremos las tiendas, los costos y las condiciones para preparar tu cotización de importación a Ecuador.</p><p><strong>No completes el pago ni confirmes el pedido directamente en BrickLink.</strong> Envíanos primero tu selección para que podamos revisar y gestionar la compra contigo.</p></div>' +
          '<div class="sager-bricklink__share-actions"><a class="sager-bricklink__button" href="https://wa.me/593984441100?text=Hola%2C%20quiero%20compartir%20mi%20selecci%C3%B3n%20de%20BrickLink." target="_blank" rel="noopener">Compartir por WhatsApp <span aria-hidden="true">↗</span></a><a class="sager-bricklink__secondary" href="https://www.bricklink.com/v2/main.page" target="_blank" rel="noopener">Abrir BrickLink ↗</a></div>' +
        '</section>' +

        '<section class="sager-bricklink__studio">' +
          '<div class="sager-bricklink__studio-copy"><p class="sager-bricklink__eyebrow">TAMBIÉN PUEDES CONOCER</p><h2>BrickLink Studio</h2><p>Una herramienta para diseñar y construir modelos LEGO de forma digital. Estamos preparando una guía independiente para mostrarte cómo funciona.</p><a class="sager-bricklink__secondary" href="https://www.bricklink.com/v3/studio/download.page" target="_blank" rel="noopener">Conocer BrickLink Studio ↗</a></div>' +
          figure(images.studio, "Captura de BrickLink Studio", "Diseño LEGO en digital", "Conoce la herramienta oficial de diseño y construcción virtual.") +
        '</section>' +
        '<p class="sager-bricklink__closing-note">¿Necesitas ayuda para encontrar un set, una pieza o revisar una publicación? <a href="https://wa.me/593984441100" target="_blank" rel="noopener">Escríbenos y te orientamos.</a></p>' +
      '</main>';
    return true;
  }

  function init() {
    if (render()) return;
    var observer = new MutationObserver(function () {
      if (render()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
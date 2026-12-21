(function () {
  "use strict";

  if (window.__SAGER_BRICKLINK_GUIDE__) return;
  window.__SAGER_BRICKLINK_GUIDE__ = true;

  var images = {
    intro: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-28%20a%20la%28s%29%2011.58.17%E2%80%AFp.%C2%A0m..png",
    search: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.02.25%E2%80%AFa.%C2%A0m..png",
    feedback: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.08.07%E2%80%AFa.%C2%A0m..png",
    shipping: "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-29%20a%20la%28s%29%2012.13.51%E2%80%AFa.%C2%A0m..png"
  };

  function boxDiagram() {
    return '<svg viewBox="0 0 520 310" role="img" aria-label="Ilustración de una caja LEGO con el número del set señalado en la parte frontal, cerca del logotipo"><defs><linearGradient id="sagerBoxFace" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f5f5f5"/><stop offset="1" stop-color="#d8d8d8"/></linearGradient></defs><path d="M72 68 350 30 456 88 176 130Z" fill="#e7e7e7" stroke="#222" stroke-width="3"/><path d="M72 68 176 130 176 278 72 214Z" fill="#c7c7c7" stroke="#222" stroke-width="3"/><path d="M176 130 456 88 456 235 176 278Z" fill="url(#sagerBoxFace)" stroke="#222" stroke-width="3"/><rect x="194" y="145" width="66" height="56" rx="7" fill="#e31b23" stroke="#111" stroke-width="2"/><text x="227" y="179" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" font-family="Arial">LEGO</text><rect x="280" y="151" width="87" height="29" rx="4" fill="#fff" stroke="#252525" stroke-width="2"/><text x="323" y="170" text-anchor="middle" font-size="11" font-weight="700" fill="#222" font-family="Arial">12345</text><path d="M324 183 366 222 466 222" fill="none" stroke="#d99a22" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="324" cy="183" r="6" fill="#d99a22" stroke="#fff" stroke-width="2"/><rect x="374" y="205" width="132" height="33" rx="16" fill="#d99a22"/><text x="440" y="226" text-anchor="middle" font-size="10" font-weight="800" fill="#171717" font-family="Arial">NÚMERO DEL SET</text><text x="80" y="295" font-size="12" fill="#666" font-family="Arial">Ejemplo ilustrativo de la cara frontal</text></svg>';
  }

  function manualDiagram() {
    return '<svg viewBox="0 0 520 310" role="img" aria-label="Ilustración de las últimas páginas de instrucciones LEGO con códigos de piezas individuales señalados"><path d="M70 35 Q166 20 258 55 L258 265 Q160 230 70 248Z" fill="#fff" stroke="#242424" stroke-width="3"/><path d="M258 55 Q350 20 450 35 L450 248 Q350 230 258 265Z" fill="#f4f4f4" stroke="#242424" stroke-width="3"/><path d="M258 55 258 265" stroke="#aaa" stroke-width="2"/><text x="93" y="68" font-size="11" font-weight="700" fill="#555" font-family="Arial">PIEZAS DEL SET</text><g fill="#ddd" stroke="#999" stroke-width="1"><rect x="96" y="91" width="22" height="17" rx="3"/><rect x="96" y="132" width="22" height="17" rx="3"/><rect x="96" y="173" width="22" height="17" rx="3"/><rect x="278" y="91" width="22" height="17" rx="3"/><rect x="278" y="132" width="22" height="17" rx="3"/><rect x="278" y="173" width="22" height="17" rx="3"/></g><g fill="#aaa"><rect x="128" y="95" width="65" height="5" rx="2"/><rect x="128" y="105" width="48" height="4" rx="2"/><rect x="128" y="136" width="65" height="5" rx="2"/><rect x="128" y="146" width="48" height="4" rx="2"/><rect x="128" y="177" width="65" height="5" rx="2"/><rect x="128" y="187" width="48" height="4" rx="2"/><rect x="310" y="95" width="65" height="5" rx="2"/><rect x="310" y="105" width="48" height="4" rx="2"/><rect x="310" y="136" width="65" height="5" rx="2"/><rect x="310" y="146" width="48" height="4" rx="2"/></g><rect x="310" y="173" width="86" height="22" rx="4" fill="#fff" stroke="#d99a22" stroke-width="2"/><text x="353" y="188" text-anchor="middle" font-size="11" font-weight="800" fill="#222" font-family="Arial">DESIGN ID</text><path d="M354 198 386 235 474 235" fill="none" stroke="#d99a22" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="354" cy="198" r="6" fill="#d99a22" stroke="#fff" stroke-width="2"/><rect x="378" y="218" width="130" height="33" rx="16" fill="#d99a22"/><text x="443" y="239" text-anchor="middle" font-size="10" font-weight="800" fill="#171717" font-family="Arial">CÓDIGO DE PIEZA</text><text x="72" y="295" font-size="12" fill="#666" font-family="Arial">Ejemplo ilustrativo del inventario de piezas</text></svg>';
  }

  function screenshot(src, alt, title, note, extraClass) {
    var pointer = extraClass === "filters" ? '<span class="sager-bricklink__image-pointer" aria-hidden="true"><span>MENÚ DE FILTROS</span><i></i></span>' : "";
    return '<figure class="sager-bricklink__figure ' + (extraClass || '') + '"><img src="' + src + '" alt="' + alt + '" loading="lazy">' + pointer + '<figcaption><strong>' + title + '</strong><span>' + note + '</span></figcaption></figure>';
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
          '<p class="sager-bricklink__lead">BrickLink reúne vendedores de LEGO de distintos países. Te mostramos cómo localizar un set, revisar las opciones y compartir tu selección con Sager Store para gestionar la compra.</p>' +
          '<a class="sager-bricklink__button" href="#sager-bricklink-start">Ver cómo hacerlo <span aria-hidden="true">↓</span></a>' +
        '</header>' +
        '<section class="sager-bricklink__intro" id="sager-bricklink-start">' +
          '<div class="sager-bricklink__intro-copy"><p class="sager-bricklink__eyebrow">¿QUÉ ES BRICKLINK?</p><h2>Un mercado especializado en LEGO</h2><p>Es una plataforma donde tiendas y vendedores independientes ofrecen sets, piezas, minifiguras y otros artículos LEGO. Es una herramienta útil para localizar productos difíciles de encontrar o comparar distintas publicaciones.</p><p><strong>Importante:</strong> BrickLink no es una tienda de Sager Store. Te ayudamos a identificar lo que buscas y a gestionar la compra en los mercados donde realizamos nuestras importaciones.</p></div>' +
          screenshot(images.intro, "Captura de BrickLink, conservada de la guía original", "Así luce BrickLink", "En la plataforma puedes explorar publicaciones de distintos vendedores.") +
        '</section>' +
        '<section class="sager-bricklink__code-section">' +
          '<div class="sager-bricklink__section-heading"><p class="sager-bricklink__eyebrow">ANTES DE BUSCAR</p><h2>¿Dónde encuentro el código del set?</h2><p>El código identifica el modelo exacto. Si no lo tienes a mano, puedes localizar el número del set en la caja. En las últimas páginas del manual también aparecen códigos de piezas individuales.</p></div>' +
          '<div class="sager-bricklink__diagrams">' +
            '<article class="sager-bricklink__diagram"><div class="sager-bricklink__diagram-art">' + boxDiagram() + '</div><div class="sager-bricklink__diagram-copy"><span class="sager-bricklink__tag">OPCIÓN 1</span><h3>En la caja LEGO</h3><p>Revisa la parte frontal. El número del set aparece impreso en la caja, cerca de la zona del logotipo LEGO.</p></div></article>' +
            '<article class="sager-bricklink__diagram"><div class="sager-bricklink__diagram-art">' + manualDiagram() + '</div><div class="sager-bricklink__diagram-copy"><span class="sager-bricklink__tag">OPCIÓN 2</span><h3>En las instrucciones</h3><p>En las últimas páginas suele aparecer el inventario de piezas. Allí puedes identificar los códigos de cada elemento individual.</p></div></article>' +
          '</div>' +
        '</section>' +
        '<section class="sager-bricklink__steps">' +
          '<div class="sager-bricklink__section-heading"><p class="sager-bricklink__eyebrow">PASO A PASO</p><h2>Cómo encontrar lo que buscas</h2></div>' +
          '<article class="sager-bricklink__step"><div class="sager-bricklink__step-copy"><span class="sager-bricklink__number">01</span><h3>Busca por código o palabras clave</h3><p>Escribe el número del set en el buscador de BrickLink. También puedes usar el nombre del producto o palabras relacionadas.</p></div>' +
          screenshot(images.search, "Captura original de resultados y filtros de búsqueda en BrickLink", "Busca y filtra resultados", "La captura original se conserva para que reconozcas la pantalla. Usa los filtros disponibles para acotar las publicaciones.", "filters") +
          '</article>' +
          '<article class="sager-bricklink__step sager-bricklink__step--reverse"><div class="sager-bricklink__step-copy"><span class="sager-bricklink__number">02</span><h3>Revisa el estado y las condiciones</h3><p>Comprueba si el producto es nuevo o usado, si está completo, abierto o sellado. Lee bien la descripción y revisa las fotografías del vendedor.</p><div class="sager-bricklink__hint"><strong>Consejo:</strong> compara la publicación completa, no solamente el precio.</div></div><div class="sager-bricklink__mini-card"><span class="sager-bricklink__mini-icon">⌕</span><strong>Antes de elegir</strong><ul><li>Estado del producto</li><li>Contenido incluido</li><li>Condición de la caja</li><li>Precio y envío interno</li></ul></div></article>' +
          '<article class="sager-bricklink__step"><div class="sager-bricklink__step-copy"><span class="sager-bricklink__number">03</span><h3>Comprueba la reputación del vendedor</h3><p>El feedback reúne las valoraciones y comentarios de otros compradores. Haz clic en el número que aparece junto al nombre del vendedor para revisar su historial.</p><p>Observa los comentarios positivos, neutrales y negativos, además de la ubicación del vendedor.</p></div>' +
          screenshot(images.feedback, "Captura original de la sección de feedback de un vendedor de BrickLink", "Revisa el feedback", "Las opiniones de otros compradores ayudan a evaluar la experiencia y reputación del vendedor.") +
          '</article>' +
        '</section>' +
        '<section class="sager-bricklink__regions">' +
          '<div class="sager-bricklink__section-heading"><p class="sager-bricklink__eyebrow">ORIGEN DE LA IMPORTACIÓN</p><h2>Compramos en Estados Unidos y Europa</h2><p>Las compras de BrickLink que gestionamos se realizan en estos mercados. Desde allí coordinamos la importación hasta Ecuador.</p></div>' +
          '<div class="sager-bricklink__region-grid"><article><span class="sager-bricklink__flag" aria-hidden="true">🇺🇸</span><h3>Estados Unidos</h3><p>En el menú de envío avanzado, configura el destino en Estados Unidos y el país de origen en Estados Unidos.</p></article><article><span class="sager-bricklink__flag" aria-hidden="true">🇪🇺</span><h3>Europa</h3><p>Para revisar vendedores europeos, configura el destino en España y el país de origen dentro de la Unión Europea.</p></article></div>' +
          screenshot(images.shipping, "Captura original del menú avanzado de ubicación y envío de BrickLink", "Configura la ubicación", "Esta captura te ayuda a identificar el apartado de envío avanzado.") +
          '<p class="sager-bricklink__fineprint">Los vendedores pueden aplicar costos de envío e impuestos dentro del país o región de compra. Las condiciones dependen de cada publicación y se revisan antes de gestionar el pedido. La importación posterior se coordina hacia Ecuador a través de Sager Store.</p>' +
        '</section>' +
        '<section class="sager-bricklink__share"><div><p class="sager-bricklink__eyebrow">¿YA ENCONTRASTE TU SET?</p><h2>Compártenos tu selección</h2><p>Envíanos el enlace del producto o comparte tu carrito de BrickLink. Revisaremos la publicación y te ayudaremos a gestionar la compra y su importación a Ecuador.</p><p>Si tienes varias opciones, puedes enviarnos todas para revisarlas contigo.</p></div><div class="sager-bricklink__share-actions"><a class="sager-bricklink__button" href="https://wa.me/593984441100?text=Hola%2C%20quiero%20consultar%20por%20un%20producto%20de%20BrickLink." target="_blank" rel="noopener">Enviar por WhatsApp <span aria-hidden="true">↗</span></a><a class="sager-bricklink__secondary" href="https://www.bricklink.com/v2/main.page" target="_blank" rel="noopener">Abrir BrickLink ↗</a></div></section>' +
        '<p class="sager-bricklink__closing-note">¿Necesitas ayuda para encontrar el código o elegir una publicación? <a href="https://wa.me/593984441100" target="_blank" rel="noopener">Escríbenos y te orientamos.</a></p>' +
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
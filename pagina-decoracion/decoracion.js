(function () {
  "use strict";
  if (window.__SAGER_DECORACION_V2__) return;
  if (window.location.pathname.replace(/\/+$/, "") !== "/decoracion") return;
  window.__SAGER_DECORACION_V2__ = true;

  var images = {
    lights: [
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/s-l400.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/713OuSZ9OSL._AC_UF894,1000_QL80_.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/image.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/D_NQ_NP_931241-CBT108759464507_032026-O.webp"
    ],
    displays: [
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/MBAPPE2.webp",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/D_NQ_NP_861194-MLM100459384133_122025-O.webp",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/images-9.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/dual-76909-7.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-30%20a%20la(s)%2012.48.32%E2%80%AFa.%C2%A0m..png",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/D_NQ_NP_815375-MCO82657408163_022025-O.webp"
    ],
    stickers: [
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-30%20a%20la(s)%201.02.30%E2%80%AFa.%C2%A0m..png",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-30%20a%20la(s)%201.01.55%E2%80%AFa.%C2%A0m..png",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/$_57.jpg",
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/Captura%20de%20pantalla%202026-08-30%20a%20la(s)%201.06.37%E2%80%AFa.%C2%A0m..png"
    ],
    cleaning: [
      "https://d1a9qnv764bsoo.cloudfront.net/stores/007/648/585/rte/maxresdefault-2.jpg"
    ]
  };

  function figure(src, title, note, alt) {
    return '<figure class="sd-figure"><img src="' + src + '" alt="' + alt + '" loading="lazy"><figcaption><strong>' + title + '</strong><span>' + note + '</span></figcaption></figure>';
  }
  function gallery(items, className) {
    return '<div class="sd-gallery ' + (className || '') + '">' + items.join("") + '</div>';
  }
  function heading(eyebrow, title, copy) {
    return '<div class="sd-section-heading"><p class="sd-eyebrow">' + eyebrow + '</p><h2>' + title + '</h2><p>' + copy + '</p></div>';
  }
  function render() {
    var nativeHeader = document.querySelector('.container > section.page-header[data-store="page-title"]');
    if (nativeHeader && nativeHeader.parentElement) nativeHeader.parentElement.remove();
    var content = document.querySelector(".user-content");
    if (!content || content.dataset.sagerDecoracionRendered === "true") return false;
    var pageHeading = content.querySelector("h1");
    if (!pageHeading) return false;

    content.dataset.sagerDecoracionRendered = "true";
    content.innerHTML =
      '<main id="sager-decoracion-guide">' +
        '<header class="sd-hero">' +
          '<p class="sd-eyebrow">COLECCIÓN · EXHIBICIÓN · PERSONALIZACIÓN</p>' +
          '<h1>Haz que tu colección destaque</h1>' +
          '<p class="sd-lead">La construcción es solo el comienzo. Descubre accesorios para iluminar tus modelos, exhibirlos con estilo, personalizar cada detalle y mantenerlos impecables.</p>' +
          '<div class="sd-hero-actions"><a class="sd-button" href="#sd-accesorios">Explorar accesorios <span aria-hidden="true">↓</span></a><a class="sd-button sd-button--ghost" href="#sd-consulta">Consultar disponibilidad</a></div>' +
        '</header>' +

        '<section class="sd-intro" id="sd-accesorios">' +
          '<div class="sd-intro-copy"><p class="sd-eyebrow">MÁS FORMAS DE DISFRUTAR TU COLECCIÓN</p><h2>Detalles que transforman la exhibición</h2><p>En Sager Store reunimos opciones complementarias para que tus construcciones tengan más presencia y puedas cuidarlas como merecen. Consulta por accesorios compatibles con tu set.</p><p>Explora las categorías y, al final, selecciona lo que buscas para enviarnos una consulta personalizada por WhatsApp.</p></div>' +
          figure(images.lights[0], "Iluminación para tus modelos", "Destaca formas, colores y detalles de tus construcciones.", "Kit de iluminación para una construcción LEGO") +
        '</section>' +

        '<section class="sd-section">' +
          heading("01 · ILUMINACIÓN", "Dale luz a cada detalle", "Kits de iluminación para resaltar tus construcciones y crear una exhibición con más profundidad, especialmente en modelos grandes y coleccionables.") +
          '<div class="sd-feature"><div class="sd-feature-copy"><span class="sd-feature-mark">✦ Kits de iluminación</span><h2>Una nueva forma de exhibir tus sets</h2><p>Incorpora puntos de luz y acentos que ayudan a destacar la arquitectura, los interiores y los detalles de cada modelo. Consulta por opciones según el set que tengas.</p></div><div class="sd-feature-visual">' + figure(images.lights[1], "Kits de luces", "Opciones de iluminación para distintos modelos.", "Accesorio de iluminación para LEGO") + '</div></div>' +
          gallery([
            figure(images.lights[0], "Iluminación para exhibición", "Ejemplo de kit de luces.", "Kit de luces"),
            figure(images.lights[2], "Detalles iluminados", "Una forma distinta de presentar tu construcción.", "Set LEGO iluminado"),
            figure(images.lights[3], "Accesorios de iluminación", "Consulta disponibilidad y compatibilidad.", "Accesorio de luces")
          ]) +
        '</section>' +

        '<section class="sd-section">' +
          heading("02 · EXHIBICIÓN", "Un lugar especial para cada construcción", "Protege tus modelos del polvo y conviértelos en parte de tu espacio con vitrinas, soportes y displays de distintos estilos.") +
          '<div class="sd-feature sd-feature--reverse"><div class="sd-feature-copy"><span class="sd-feature-mark">▣ Vitrinas y displays</span><h2>Exhibe tu colección con estilo</h2><p>Desde soluciones para modelos individuales hasta opciones para construcciones más grandes, consulta por medidas, formatos y compatibilidad con tu set.</p></div><div class="sd-feature-visual">' + figure(images.displays[0], "Displays para colecciones", "Presenta tus modelos de una forma ordenada y atractiva.", "Display para colección LEGO") + '</div></div>' +
          gallery([
            figure(images.displays[1], "Vitrinas", "Una alternativa para proteger y exhibir.", "Vitrina para set LEGO"),
            figure(images.displays[2], "Soportes de exhibición", "Soluciones para dar protagonismo a tus modelos.", "Soporte para LEGO"),
            figure(images.displays[3], "Displays especiales", "Consulta opciones para diferentes construcciones.", "Display de colección"),
            figure(images.displays[4], "Accesorios de exhibición", "Complementos para organizar tu colección.", "Accesorio display"),
            figure(images.displays[5], "Exhibición personalizada", "Pregunta por alternativas para tu modelo.", "Accesorio de exhibición")
          ], "sd-gallery--3") +
        '</section>' +

        '<section class="sd-section">' +
          heading("03 · PERSONALIZACIÓN", "Hazlo realmente tuyo", "¿Necesitas reemplazar una pegatina o darle un acabado diferente a tu construcción? En Sager Store diseñamos e imprimimos stickers a medida.") +
          '<div class="sd-feature"><div class="sd-feature-copy"><span class="sd-feature-mark">✎ Stickers personalizados</span><h2>Diseñados e impresos a medida</h2><p>Podemos trabajar con diseños originales o réplicas para tus proyectos, cuidando el tamaño necesario para las piezas y superficies de tu construcción.</p><p>También puedes consultar por stickers originales a través de <a href="https://sagerstore.mitiendanube.com/bricklink"><strong>BrickLink</strong></a>.</p></div><div class="sd-feature-visual">' + figure(images.stickers[0], "Servicio de stickers", "Personalización y reposición para tus construcciones.", "Stickers personalizados para LEGO") + '</div></div>' +
          gallery([
            figure(images.stickers[1], "Diseños a medida", "Stickers preparados según tu proyecto.", "Diseño de stickers"),
            figure(images.stickers[2], "Detalles personalizados", "Consulta por reposición o diseños especiales.", "Sticker personalizado"),
            figure(images.stickers[3], "Impresión de stickers", "Un servicio de Sager Store.", "Impresión de stickers")
          ]) +
        '</section>' +

        '<section class="sd-section">' +
          heading("04 · CUIDADO", "Mantén tu colección impecable", "El polvo puede acumularse en rincones difíciles. Con herramientas de limpieza adecuadas puedes cuidar tus construcciones sin recurrir al agua.") +
          '<div class="sd-feature sd-feature--reverse"><div class="sd-feature-copy"><span class="sd-feature-mark">⌁ Aspiradoras y limpieza</span><h2>Limpieza práctica y cuidadosa</h2><p>Consulta por aspiradoras de mano y accesorios enfocados en la limpieza de construcciones LEGO. Te ayudamos a encontrar una alternativa adecuada para tu colección.</p></div><div class="sd-feature-visual">' + figure(images.cleaning[0], "Aspiradoras de mano", "Herramientas para retirar polvo de tus construcciones.", "Aspiradora de mano para limpieza de LEGO") + '</div></div>' +
        '</section>' +

        '<section class="sd-section">' +
          heading("ENCUENTRA LO QUE NECESITAS", "Accesorios y servicios en un solo lugar", "Selecciona una o varias categorías y cuéntanos para qué set necesitas el accesorio. Te responderemos con información de disponibilidad y precios.") +
          '<div class="sd-service-grid">' +
            '<article class="sd-service-card"><span class="sd-service-icon">✦</span><h3>Iluminación</h3><p>Kits de luces para resaltar los detalles de tus construcciones.</p></article>' +
            '<article class="sd-service-card"><span class="sd-service-icon">▣</span><h3>Vitrinas y displays</h3><p>Soluciones para proteger, organizar y exhibir tus modelos.</p></article>' +
            '<article class="sd-service-card"><span class="sd-service-icon">✎</span><h3>Stickers y personalización</h3><p>Diseño e impresión de stickers a medida para tus proyectos.</p></article>' +
            '<article class="sd-service-card"><span class="sd-service-icon">⌁</span><h3>Aspiradoras y limpieza</h3><p>Accesorios para mantener tu colección libre de polvo.</p></article>' +
          '</div>' +
        '</section>' +

        '<section class="sd-contact" id="sd-consulta">' +
          '<div><p class="sd-eyebrow">HABLEMOS DE TU COLECCIÓN</p><h2>¿Qué accesorio estás buscando?</h2><p>Cuéntanos qué necesitas y para qué set. Prepararemos tu consulta para que puedas enviarla directamente a Sager Store.</p></div>' +
          '<div class="sd-contact-actions"><button class="sd-button sd-open-form" type="button" aria-expanded="false">Consultar por WhatsApp <span aria-hidden="true">↗</span></button></div>' +
        '</section>' +
        '<div class="sd-form" aria-hidden="true"><h3>Personaliza tu consulta</h3><p class="sd-form-intro">Selecciona al menos una opción para habilitar el envío por WhatsApp.</p>' +
          '<div class="sd-options">' +
            '<label class="sd-option"><input type="checkbox" value="Kits de iluminación">Kits de iluminación</label>' +
            '<label class="sd-option"><input type="checkbox" value="Vitrinas y displays">Vitrinas y displays</label>' +
            '<label class="sd-option"><input type="checkbox" value="Stickers y personalización">Stickers y personalización</label>' +
            '<label class="sd-option"><input type="checkbox" value="Aspiradoras y limpieza">Aspiradoras y limpieza</label>' +
            '<label class="sd-option"><input type="checkbox" value="Otro accesorio">Otro accesorio</label>' +
          '</div>' +
          '<label class="sd-field">¿Para qué set o producto? (opcional)<textarea class="sd-set-detail" placeholder="Ej. LEGO Titanic 10294"></textarea></label>' +
          '<button class="sd-whatsapp" type="button" disabled>Enviar consulta por WhatsApp ↗</button><p class="sd-help">El botón se habilitará cuando selecciones al menos una categoría.</p>' +
        '</div>' +
        '<p class="sd-contact-note">Los kits de iluminación, vitrinas, displays y accesorios son productos complementarios de marcas independientes; no son productos originales LEGO. El servicio de diseño e impresión de stickers es ofrecido por Sager Store.</p>' +
      '</main>';

    var root = content.querySelector("#sager-decoracion-guide");
    var openButton = root.querySelector(".sd-open-form");
    var form = root.querySelector(".sd-form");
    var sendButton = root.querySelector(".sd-whatsapp");
    var detail = root.querySelector(".sd-set-detail");
    var checks = Array.prototype.slice.call(root.querySelectorAll('.sd-options input[type="checkbox"]'));

    openButton.addEventListener("click", function () {
      var opened = form.classList.toggle("is-open");
      openButton.setAttribute("aria-expanded", String(opened));
      form.setAttribute("aria-hidden", String(!opened));
      if (opened) form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    function updateButton() {
      sendButton.disabled = !checks.some(function (check) { return check.checked; });
    }
    checks.forEach(function (check) { check.addEventListener("change", updateButton); });
    sendButton.addEventListener("click", function () {
      var selected = checks.filter(function (check) { return check.checked; }).map(function (check) { return check.value; });
      if (!selected.length) return;
      var setDetail = detail.value.trim();
      var message = "Hola, Sager Store. Estoy interesado en los siguientes accesorios o servicios:\n\n" +
        selected.map(function (item) { return "• " + item; }).join("\n") +
        (setDetail ? "\n\nSet o detalles: " + setDetail + "." : "") +
        "\n\nQuisiera conocer disponibilidad y precios.";
      window.open("https://wa.me/593984441100?text=" + encodeURIComponent(message), "_blank", "noopener");
    });
    return true;
  }

  function start() {
    if (render()) return;
    var attempts = 0;
    var observer = new MutationObserver(function () {
      attempts++;
      if (render() || attempts > 30) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 10000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
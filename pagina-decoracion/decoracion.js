(function () {
  "use strict";
  if (window.__SAGER_DECORACION_V1__) return;
  if (window.location.pathname.replace(/\/+$/, "") !== "/decoracion") return;
  window.__SAGER_DECORACION_V1__ = true;

  function init() {
    var headings = Array.prototype.slice.call(document.querySelectorAll("h1,h2"));
    var oldHeading = headings.find(function (node) {
      return (node.textContent || "").trim().toLowerCase() === "lleva tu colección al siguiente nivel";
    });
    if (!oldHeading) {
      window.__SAGER_DECORACION_V1__ = false;
      return;
    }

    var root = oldHeading;
    for (var i = 0; i < 6 && root.parentElement; i++) {
      root = root.parentElement;
      if (root.querySelectorAll("h2").length >= 4 && root.querySelectorAll("img").length >= 10) break;
    }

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

    function gallery(list, extra) {
      return '<div class="sd-gallery ' + (extra || "") + '">' + list.map(function (src) {
        return '<figure><img src="' + src + '" alt="Accesorio para colección LEGO" loading="lazy"></figure>';
      }).join("") + '</div><p class="sd-caption">Imágenes de referencia.</p>';
    }

    root.innerHTML =
      '<div id="sager-decoracion">' +
        '<header class="sd-hero"><p class="sd-kicker">Sager Store · Accesorios y cuidado</p><h1>Decoración y accesorios para tu colección</h1><p class="sd-lead">En Sager Store encontrarás opciones para iluminar, exhibir, personalizar y mantener tus construcciones LEGO. Descubre accesorios y servicios complementarios para darle un toque especial a tu colección.</p></header>' +
        '<section class="sd-section"><div class="sd-section-head"><h2>💡 Kits de iluminación</h2><p>Resalta los detalles de tus construcciones con kits de luces diseñados para transformar la forma en que exhibes tus modelos. Una opción para destacar especialmente tus sets grandes y coleccionables.</p></div>' + gallery(images.lights) + '</section>' +
        '<section class="sd-section"><div class="sd-section-head"><h2>🏛️ Vitrinas y displays</h2><p>Protege tus construcciones del polvo y dales un espacio propio. Consulta por vitrinas, soportes y soluciones de exhibición para distintos tamaños y modelos.</p></div>' + gallery(images.displays, "sd-gallery-3") + '</section>' +
        '<section class="sd-section"><div class="sd-section-head"><h2>🏷️ Stickers y personalización</h2><p>¿Necesitas reemplazar una pegatina o personalizar una construcción? En Sager Store diseñamos e imprimimos stickers a medida, con diseños personalizados o réplicas para tus proyectos.</p><p>También puedes consultar por stickers originales mediante <a href="https://sagerstore.mitiendanube.com/bricklink"><strong>BrickLink</strong></a>.</p></div>' + gallery(images.stickers) + '</section>' +
        '<section class="sd-section"><div class="sd-section-head"><h2>🧹 Aspiradoras y limpieza</h2><p>Mantén tu colección libre de polvo con aspiradoras de mano y accesorios pensados para limpiar construcciones con cuidado, sin recurrir al agua ni desmontar innecesariamente tus modelos.</p></div>' + gallery(images.cleaning, "sd-gallery-3") + '</section>' +
        '<aside class="sd-disclaimer">Los kits de iluminación, vitrinas, displays y accesorios de esta sección son productos complementarios fabricados por marcas independientes; no son productos originales LEGO. El servicio de diseño e impresión de stickers es ofrecido por Sager Store.</aside>' +
        '<section class="sd-final"><h2>Construye. Personaliza. Exhibe.</h2><p>¿Buscas un accesorio para un set específico? Cuéntanos qué necesitas y te ayudaremos a consultar disponibilidad, compatibilidad y precios.</p><button class="sd-open-form" type="button" aria-expanded="false">Consultar accesorios y servicios</button>' +
          '<div class="sd-form" aria-hidden="true"><p class="sd-form-title">¿Qué te interesa para tu colección?</p>' +
            '<div class="sd-options">' +
              '<label class="sd-option"><input type="checkbox" value="Kits de iluminación">Kits de iluminación</label>' +
              '<label class="sd-option"><input type="checkbox" value="Vitrinas y displays">Vitrinas y displays</label>' +
              '<label class="sd-option"><input type="checkbox" value="Stickers y personalización">Stickers y personalización</label>' +
              '<label class="sd-option"><input type="checkbox" value="Aspiradoras y limpieza">Aspiradoras y limpieza</label>' +
              '<label class="sd-option"><input type="checkbox" value="Otro accesorio">Otro accesorio</label>' +
            '</div>' +
            '<label class="sd-field">¿Para qué set o producto? (opcional)<textarea class="sd-set-detail" placeholder="Ej. LEGO Titanic 10294"></textarea></label>' +
            '<button class="sd-whatsapp" type="button" disabled>Consultar por WhatsApp</button><p class="sd-help">Selecciona al menos una opción para habilitar el botón.</p>' +
          '</div></section>' +
      '</div>';

    var section = root.querySelector("#sager-decoracion");
    var openButton = section.querySelector(".sd-open-form");
    var form = section.querySelector(".sd-form");
    var sendButton = section.querySelector(".sd-whatsapp");
    var detail = section.querySelector(".sd-set-detail");
    var checks = Array.prototype.slice.call(section.querySelectorAll('.sd-options input[type="checkbox"]'));

    openButton.addEventListener("click", function () {
      var isOpen = form.classList.toggle("is-open");
      openButton.setAttribute("aria-expanded", String(isOpen));
      form.setAttribute("aria-hidden", String(!isOpen));
      if (isOpen) form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    function updateButton() {
      sendButton.disabled = !checks.some(function (check) { return check.checked; });
    }
    checks.forEach(function (check) { check.addEventListener("change", updateButton); });

    sendButton.addEventListener("click", function () {
      var selected = checks.filter(function (check) { return check.checked; }).map(function (check) { return check.value; });
      if (!selected.length) return;
      var setDetail = detail.value.trim();
      var message = "Hola, Sager Store. Estoy interesado en los siguientes servicios o accesorios:\n\n" +
        selected.map(function (item) { return "• " + item; }).join("\n") +
        (setDetail ? "\n\nSet o detalles: " + setDetail + "." : "") +
        "\n\nQuisiera conocer disponibilidad y precios.";
      window.open("https://wa.me/593984441100?text=" + encodeURIComponent(message), "_blank", "noopener");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
(function () {
  "use strict";

  if (window.__SAGER_FAQ_PAGE_LOADED__) return;
  window.__SAGER_FAQ_PAGE_LOADED__ = true;

  var groups = [
    {
      id: "pedidos",
      icon: "🛒",
      title: "Sobre los pedidos",
      questions: [
        ["¿Los productos están disponibles para entrega inmediata?", "Únicamente los productos que muestran unidades disponibles en stock están listos para entrega inmediata. El resto de los productos están disponibles bajo pedido y se solicitan al proveedor una vez confirmado el pago."],
        ["¿Cuánto tiempo se demora en llegar mi pedido?", "Una vez confirmado el pago, realizamos el pedido al proveedor. El tiempo estimado de importación es de 7 a 15 días, contados desde la confirmación del pago."],
        ["¿Cómo puedo realizar un pedido?", "Selecciona los productos que deseas comprar, agrégalos al carrito y pulsa «Continuar con mi pedido». Completa tus datos, selecciona la modalidad de entrega y el método de pago, y sigue las instrucciones para finalizar tu pedido. Una vez recibido, revisaremos la información y el pago para enviarte la confirmación correspondiente."],
        ["¿Puedo pedir un producto que no aparece en la tienda?", "Sí, puedes hacerlo mediante nuestro servicio de compras desde BrickLink. <a href=\"https://sagerstore.mitiendanube.com/bricklink/\">Saber más →</a>"]
      ]
    },
    {
      id: "pagos",
      icon: "💳",
      title: "Métodos de pago",
      questions: [
        ["¿Qué métodos de pago aceptan?", "Aceptamos pagos mediante transferencia bancaria y tarjeta de crédito o débito. <ul><li><strong>Transferencias bancarias:</strong> Banco Pichincha, Banco Guayaquil y DeUna.</li><li><strong>Tarjetas:</strong> Visa, Mastercard, Diners y Discover, mediante PayPhone.</li></ul>Los pagos con tarjeta pueden incluir un recargo por el servicio de PayPhone. Este valor se muestra por separado antes de finalizar la compra."]
      ]
    },
    {
      id: "envios",
      icon: "🚚",
      title: "Envíos y entregas",
      questions: [
        ["¿Realizan envíos a todo Ecuador?", "Sí, realizamos envíos a cualquier parte del país, incluyendo Galápagos."],
        ["¿Cuál es el costo de envío a nivel nacional?", "El costo de envío depende de la ciudad de destino y las características del paquete. <ul><li><strong>Ciudades principales:</strong> desde $7,00 USD.</li><li><strong>Ciudades secundarias:</strong> desde $8,00 USD.</li><li><strong>Galápagos:</strong> desde $15,00 USD aproximadamente.</li></ul>Todos los valores incluyen flete, embalaje y seguro del paquete. El costo puede variar según el peso, el valor asegurado y la cobertura de la empresa de transporte. Si hay cambios en el costo, te avisaremos antes de realizar el envío a nivel nacional."],
        ["¿Cuánto demora en llegar mi pedido?", "Los productos disponibles bajo pedido tienen un tiempo estimado de importación de 7 a 15 días, contados desde la confirmación del pago. Una vez que el pedido llega a Ecuador y se entrega a la empresa de transporte, el envío nacional suele tardar entre 24 y 48 horas laborables, dependiendo del destino y la cobertura disponible. Los tiempos pueden variar por feriados, temporadas de alta demanda, procesos aduaneros o situaciones imprevistas."],
        ["¿Qué empresa o servicio utilizan para realizar los envíos?", "Trabajamos principalmente con Tramaco, y también ofrecemos envíos mediante Servientrega. La empresa de transporte se selecciona según la cobertura disponible en el destino y las características del pedido."],
        ["¿Cómo recibiré mi pedido?", "Los productos se entregan cuidadosamente embalados y protegidos para su transporte. Los sets LEGO conservan su contenido original, incluyendo instrucciones, bolsas y accesorios. Dependiendo del peso y las condiciones de transporte, algunas cajas pueden abrirse para distribuir su contenido en partes, sin abrir las bolsas interiores. Si deseas conservar la caja principal completamente sellada, puedes consultarnos antes de realizar tu pedido; esta opción puede implicar un costo adicional."],
        ["¿Puedo retirar mi pedido personalmente?", "Sí. Puedes retirar tu pedido sin costo adicional en nuestro punto de retiro ubicado en Pizzería La Fornace, en Latacunga. El horario de atención para retiros es de todos los días, de 12:00 a 20:00. Una vez que tu pedido haya llegado a Ecuador, comunícate con nosotros por WhatsApp para coordinar el día y la hora del retiro, y así tenerlo preparado."]
      ]
    },
    {
      id: "cambios",
      icon: "🔄",
      title: "Cambios y devoluciones",
      questions: [
        ["¿Puedo cancelar mi pedido?", "Una vez confirmado el pago y realizado el pedido al proveedor, no es posible cancelarlo. Por eso, te recomendamos revisar cuidadosamente los productos y las cantidades antes de finalizar tu compra."],
        ["¿Realizan cambios o devoluciones?", "Los cambios se gestionan cuando existe un error en la entrega, como recibir un producto diferente al solicitado. Por tratarse de productos importados bajo pedido, no aceptamos cambios ni devoluciones por motivos de preferencia personal o cambio de opinión, sin perjuicio de los derechos que correspondan al consumidor conforme a la legislación aplicable."],
        ["¿Qué ocurre si mi pedido llega con algún daño?", "Durante el transporte pueden presentarse daños externos en las cajas debido a la manipulación de los paquetes o a revisiones aduaneras. Si detectamos algún desperfecto visible antes del envío nacional, te informaremos para que conozcas el estado del producto. Si recibes un producto con piezas faltantes, defectuosas o algún otro inconveniente, comunícate con nosotros para revisar el caso y ayudarte con la solución correspondiente."]
      ]
    },
    {
      id: "productos",
      icon: "📦",
      title: "Sobre los productos",
      questions: [
        ["¿Los productos son originales?", "Todos los sets LEGO que ofrecemos son 100 % originales. También contamos con productos complementarios, como exhibidores, luces y otros accesorios, que pueden ser de marcas diferentes a LEGO. En esos casos, se indica claramente en la descripción del producto."],
        ["¿Los productos vienen sellados?", "Los sets LEGO de menor peso generalmente se entregan en su caja original sellada. En los sets más pesados, dependiendo de las condiciones de transporte, puede ser necesario abrir la caja principal y distribuir su contenido en varias partes para protegerlo durante el envío. En estos casos, las bolsas interiores permanecen selladas y no se altera su contenido. Si deseas recibir la caja principal completamente sellada, puedes consultarnos antes de realizar tu pedido. Esta opción puede implicar un costo adicional."],
        ["¿El producto incluye su caja original?", "Sí. Los sets LEGO incluyen su caja original, instrucciones de montaje, bolsas de piezas, stickers y demás accesorios que correspondan al producto. En caso de que se trate de un pedido especial sin caja, esta condición se indicará previamente."],
        ["¿Las imágenes corresponden al producto real?", "Las imágenes utilizadas en nuestra tienda corresponden a fotografías oficiales de LEGO y representan el diseño original de cada producto. El contenido y las características de cada set se mantienen conforme a las especificaciones del fabricante."]
      ]
    },
    {
      id: "dudas",
      icon: "⭐",
      title: "Dudas adicionales",
      questions: [
        ["¿Puedo reservar un producto?", "Sí. Puedes reservar productos de próximos lanzamientos LEGO para asegurar tu pedido antes de su llegada. Comunícate con nosotros por WhatsApp para consultar las condiciones, disponibilidad y proceso de reserva."],
        ["¿Puedo solicitar un producto específico?", "¡Claro! Si buscas un producto LEGO que no encuentras en nuestra tienda, puedes consultarnos por WhatsApp. Podemos ayudarte a conseguir sets, minifiguras, cajas, instrucciones, stickers y otros accesorios. Revisaremos su disponibilidad y te enviaremos una cotización."],
        ["¿Pueden conseguir un set que está agotado?", "Sí. Podemos ayudarte a buscar sets LEGO agotados o descontinuados mediante BrickLink, una plataforma especializada en la compra y venta de productos LEGO nuevos y usados. Podemos consultar la disponibilidad de sets que han existido a lo largo de los años y cotizar su importación. El precio y la posibilidad de conseguirlos dependerán de las ofertas disponibles y del estado del producto. <a href=\"https://sagerstore.mitiendanube.com/bricklink/\">Saber más →</a>"]
      ]
    }
  ];

  function render() {
    var content = document.querySelector(".user-content");
    if (!content) return false;
    document.querySelectorAll("h1").forEach(function (heading) {
      if (content.contains(heading)) return;
      if ((heading.textContent || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("es") === "preguntas frecuentes") {
        heading.remove();
      }
    });

    var sections = groups.map(function (group) {
      var items = group.questions.map(function (item, index) {
        return '<details class="sager-faq__item"><summary><span>' + item[0] + '</span><i aria-hidden="true"></i></summary><div class="sager-faq__answer">' + item[1] + '</div></details>';
      }).join("");

      return '<section class="sager-faq__group" id="sager-faq-' + group.id + '"><h2><span aria-hidden="true">' + group.icon + '</span>' + group.title + '</h2><div class="sager-faq__items">' + items + '</div></section>';
    }).join("");

    var nav = groups.map(function (group) {
      return '<a href="#sager-faq-' + group.id + '"><span aria-hidden="true">' + group.icon + '</span>' + group.title + '</a>';
    }).join("");

    content.innerHTML = '<main id="sager-faq-page"><header class="sager-faq__intro"><p class="sager-faq__eyebrow">CENTRO DE AYUDA · SAGER STORE ECUADOR</p><h1>Preguntas frecuentes</h1><p class="sager-faq__lead">Encuentra respuestas sobre tus pedidos, métodos de pago, envíos y productos. Queremos que compres con toda la información y confianza.</p></header><nav class="sager-faq__nav" aria-label="Secciones de preguntas frecuentes">' + nav + '</nav><div class="sager-faq__content">' + sections + '</div><section class="sager-faq__closing"><div><p class="sager-faq__eyebrow">¿NECESITAS MÁS AYUDA?</p><h2>Estamos para ayudarte</h2><p>Si no encontraste la respuesta que buscabas, escríbenos y revisaremos tu consulta.</p></div><a class="sager-faq__cta" href="https://wa.me/593984441100" target="_blank" rel="noopener">Contactar por WhatsApp <span aria-hidden="true">↗</span></a></section></main>';

    var page = document.getElementById("sager-faq-page");
    page.querySelectorAll(".sager-faq__nav a").forEach(function (link) {
      link.addEventListener("click", function () {
        var target = page.querySelector(link.getAttribute("href"));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    return true;
  }

  function init() {
    if (render()) return;
    var observer = new MutationObserver(function () {
      if (render()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
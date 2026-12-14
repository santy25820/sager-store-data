(function () {
  "use strict";

  if (window.__SAGER_AYUDA_MODULE__) return;
  window.__SAGER_AYUDA_MODULE__ = true;

  var WHATSAPP_URL = "https://wa.me/593984441100?text=Hola%2C%20me%20interesa%20un%20set%20LEGO%20de%20Sager%20Store%20y%20quisiera%20recibir%20m%C3%A1s%20informaci%C3%B3n";
  var scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  var ASSET_BASE = scriptUrl.replace(/ayuda\\/ayuda\\.js(?:\\?.*)?$/, "");
  var MASCOT_URL = ASSET_BASE + "images/LEGO_Games_fe8b684e-d727-4b88-ade9-5d095e3512df.avif";
  var modal = null;
  var trigger = null;
  var previousFocus = null;

  var preguntas = [
    {
      icono: "✈️",
      pregunta: "¿Cuánto tarda la importación?",
      respuesta: "Todos los productos de Sager Store se ofrecen bajo pedido; no mantenemos stock físico para entrega inmediata. El plazo estimado de envío es de 7 a 15 días, contados desde la confirmación del pedido. Te mantendremos informado si existe alguna novedad durante el proceso."
    },
    {
      icono: "🧱",
      pregunta: "¿Dónde puedo ver el catálogo de LEGO?",
      respuesta: "¡Estás en el lugar indicado! Puedes explorar nuestro catálogo directamente en esta misma página, revisar los productos y abrir cada uno para consultar sus detalles."
    },
    {
      icono: "🚚",
      pregunta: "¿Realizan envíos a otras ciudades de Ecuador?",
      respuesta: "Sí. Realizamos envíos a nivel nacional mediante Tramaco y Servientrega. Una vez despachado el paquete, la entrega suele tomar de 24 a 48 horas laborables; en determinadas situaciones puede extenderse hasta 72 horas."
    },
    {
      icono: "📍",
      pregunta: "¿Cómo se calcula el costo de envío?",
      respuesta: "El costo se calcula al finalizar tu pedido, de acuerdo con el valor de los productos, el destino y el transportista seleccionado. Antes de confirmar podrás revisar el valor aplicado y el total. La tarifa incluye flete, embalaje y seguro. Para Galápagos, en pedidos superiores a $100, es necesario solicitar una cotización por WhatsApp."
    },
    {
      icono: "💳",
      pregunta: "¿Qué formas de pago aceptan?",
      respuesta: "Puedes pagar mediante transferencia bancaria o con tarjeta a través de PayPhone. Los pagos con tarjeta tienen un recargo del 5,75 % calculado sobre el subtotal de los productos más el envío."
    },
    {
      icono: "🏬",
      pregunta: "¿Puedo retirar mi pedido en Latacunga?",
      respuesta: "Sí. Puedes seleccionar el retiro gratuito en nuestro punto de La Fornace, en Latacunga. Cuando tu pedido llegue a Ecuador y esté listo, coordinaremos contigo por WhatsApp el día y la hora del retiro. La Fornace es un punto de entrega, no una tienda Sager Store."
    },
    {
      icono: "🛒",
      pregunta: "¿Necesito crear una cuenta para comprar?",
      respuesta: "No. Puedes realizar tu pedido directamente desde la tienda sin crear una cuenta ni registrarte. Solo tendrás que completar los datos necesarios para gestionar la compra y la entrega."
    },
    {
      icono: "🔎",
      pregunta: "¿Cómo puedo ver el estado de mi pedido?",
      respuesta: "Puedes consultar el estado de tu pedido por WhatsApp. Escríbenos e incluye tu número de pedido para que podamos ayudarte."
    }
  ];

  function crearModal() {
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "sager-help-modal";
    modal.className = "sager-help-modal";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="sager-help-backdrop" data-help-close></div>' +
      '<section class="sager-help-dialog" role="dialog" aria-modal="true" aria-label="Centro de ayuda de Sager Store">' +
        '<button type="button" class="sager-help-close" aria-label="Cerrar" data-help-close>×</button>' +
        '<div class="sager-help-view sager-help-intro" data-help-view="intro">' +
          '<div class="sager-help-mark" aria-hidden="true">?</div>' +
          '<h2 id="sager-help-title">Antes de escribirnos...</h2>' +
          '<p>Te invitamos a consultar nuestro Centro de ayuda. Aquí encontrarás respuestas a las preguntas más frecuentes sobre productos, importaciones, envíos y formas de pago.</p>' +
          '<p>Si después de revisarlo necesitas atención personalizada, podrás contactarnos directamente por WhatsApp.</p>' +
          '<div class="sager-help-actions">' +
            '<button type="button" class="sager-help-primary" data-help-continue>Continuar</button>' +
            '<button type="button" class="sager-help-secondary" data-help-close>Cancelar</button>' +
          '</div>' +
        '</div>' +
        '<div class="sager-help-view sager-help-faq" data-help-view="faq" hidden>' +
          '<div class="sager-help-heading">' +
            '<div class="sager-help-heading-row">' +
              '<div class="sager-help-heading-copy">' +
                '<span class="sager-help-eyebrow">SAGER STORE ECUADOR</span>' +
                '<h2>Centro de ayuda</h2>' +
              '</div>' +
              '<img class="sager-help-mascot" src="' + MASCOT_URL + '" alt="Imagen de atención al cliente de Sager Store" loading="lazy" decoding="async">' +
            '</div>' +
            '<p>Selecciona una pregunta para consultar su respuesta.</p>' +
          '</div>' +
          '<div class="sager-help-questions" id="sager-help-questions"></div>' +
          '<div class="sager-help-contact">' +
            '<h3>¿No encontraste lo que buscabas?</h3>' +
            '<p>Estamos para ayudarte. Escríbenos y cuéntanos qué set LEGO te interesa.</p>' +
            '<a class="sager-help-whatsapp" href="' + WHATSAPP_URL + '" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>' +
          '</div>' +
          '<button type="button" class="sager-help-back" data-help-back>← Volver</button>' +
        '</div>' +
      '</section>';

    var list = modal.querySelector("#sager-help-questions");
    preguntas.forEach(function (item, index) {
      var wrapper = document.createElement("div");
      wrapper.className = "sager-help-item";

      var question = document.createElement("button");
      question.type = "button";
      question.className = "sager-help-question";
      question.setAttribute("aria-expanded", "false");
      question.setAttribute("aria-controls", "sager-help-answer-" + index);
      question.innerHTML =
        '<span class="sager-help-icon" aria-hidden="true">' + item.icono + '</span>' +
        '<span class="sager-help-question-text"></span>' +
        '<span class="sager-help-chevron" aria-hidden="true">+</span>';
      question.querySelector(".sager-help-question-text").textContent = item.pregunta;

      var answer = document.createElement("div");
      answer.className = "sager-help-answer";
      answer.id = "sager-help-answer-" + index;
      answer.hidden = true;
      var paragraph = document.createElement("p");
      paragraph.textContent = item.respuesta;
      answer.appendChild(paragraph);

      question.addEventListener("click", function () {
        var willOpen = question.getAttribute("aria-expanded") !== "true";
        modal.querySelectorAll(".sager-help-question").forEach(function (other) {
          other.setAttribute("aria-expanded", "false");
          other.querySelector(".sager-help-chevron").textContent = "+";
        });
        modal.querySelectorAll(".sager-help-answer").forEach(function (other) {
          other.hidden = true;
        });
        if (willOpen) {
          question.setAttribute("aria-expanded", "true");
          question.querySelector(".sager-help-chevron").textContent = "−";
          answer.hidden = false;
        }
      });

      wrapper.appendChild(question);
      wrapper.appendChild(answer);
      list.appendChild(wrapper);
    });

    modal.addEventListener("click", function (event) {
      var target = event.target;
      if (target && target.closest("[data-help-close]")) {
        cerrar();
        return;
      }
      if (target && target.closest("[data-help-continue]")) {
        mostrarPreguntas();
        return;
      }
      if (target && target.closest("[data-help-back]")) {
        mostrarAviso();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && modal && !modal.hidden) cerrar();
    });

    document.body.appendChild(modal);
    return modal;
  }

  function mostrarAviso() {
    crearModal();
    modal.querySelector('[data-help-view="intro"]').hidden = false;
    modal.querySelector('[data-help-view="faq"]').hidden = true;
    var continueButton = modal.querySelector("[data-help-continue]");
    if (continueButton) continueButton.focus();
  }

  function mostrarPreguntas() {
    crearModal();
    modal.querySelector('[data-help-view="intro"]').hidden = true;
    modal.querySelector('[data-help-view="faq"]').hidden = false;
    var firstQuestion = modal.querySelector(".sager-help-question");
    if (firstQuestion) firstQuestion.focus();
  }

  function abrir() {
    previousFocus = document.activeElement;
    crearModal();
    modal.hidden = false;
    mostrarAviso();
    document.body.classList.add("sager-help-open");
  }

  function cerrar() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("sager-help-open");
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
  }

  function conectarBoton() {
    trigger = document.getElementById("sager-whatsapp-float");
    if (!trigger || trigger.dataset.sagerHelpBound === "true") return;
    trigger.dataset.sagerHelpBound = "true";
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      abrir();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectarBoton, { once: true });
  } else {
    conectarBoton();
  }

  // El botón flotante se crea desde el módulo general; observar por si se inserta después.
  var observer = new MutationObserver(conectarBoton);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
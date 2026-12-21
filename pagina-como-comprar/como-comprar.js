(function () {
  "use strict";

  if (window.__SAGER_HOW_TO_BUY_PAGE_LOADED__) return;
  window.__SAGER_HOW_TO_BUY_PAGE_LOADED__ = true;

  var steps = [
    {
      number: "01",
      icon: "🧱",
      title: "Elige tus productos",
      text: "Explora nuestra tienda, encuentra los sets LEGO que deseas y agrégalos al carrito."
    },
    {
      number: "02",
      icon: "🛒",
      title: "Revisa tu carrito",
      text: "Comprueba que los productos y las cantidades sean correctos. Cuando estés listo, pulsa «Continuar con mi pedido»."
    },
    {
      number: "03",
      icon: "📍",
      title: "Completa tus datos",
      text: "Ingresa tu información de contacto y selecciona cómo deseas recibir tu pedido: envío a nivel nacional, retiro en agencia o retiro gratuito en nuestro punto de entrega en Latacunga."
    },
    {
      number: "04",
      icon: "💳",
      title: "Selecciona tu método de pago",
      text: "Puedes pagar mediante transferencia bancaria o tarjeta de crédito o débito. Sigue las instrucciones que aparecerán según el método elegido."
    },
    {
      number: "05",
      icon: "✓",
      title: "Finaliza tu pedido",
      text: "Si pagas mediante transferencia, adjunta el comprobante correspondiente. Revisa toda la información y pulsa «Finalizar pedido»."
    },
    {
      number: "06",
      icon: "📩",
      title: "Recibe la confirmación",
      text: "Una vez recibido tu pedido, revisaremos los datos y el pago. Te enviaremos una confirmación con la información correspondiente."
    }
  ];

  function render() {
    var content = document.querySelector(".user-content");
    if (!content) return false;

    document.querySelectorAll("h1").forEach(function (heading) {
      if (content.contains(heading)) return;
      if ((heading.textContent || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("es") === "cómo comprar") {
        heading.remove();
      }
    });

    var cards = steps.map(function (step) {
      return '<article class="sager-buy__step"><div class="sager-buy__step-top"><span class="sager-buy__number">' + step.number + '</span><span class="sager-buy__icon" aria-hidden="true">' + step.icon + '</span></div><h2>' + step.title + '</h2><p>' + step.text + '</p></article>';
    }).join("");

    content.innerHTML = '<main id="sager-how-to-buy"><header class="sager-buy__intro"><p class="sager-buy__eyebrow">GUÍA DE COMPRA · SAGER STORE ECUADOR</p><h1>Comprar es muy sencillo</h1><p class="sager-buy__lead">Sigue estos seis pasos para realizar tu pedido de sets LEGO originales en Sager Store. Te acompañamos durante el proceso.</p></header><section class="sager-buy__steps" aria-label="Pasos para comprar">' + cards + '</section><section class="sager-buy__closing"><div><p class="sager-buy__eyebrow">¿NECESITAS AYUDA?</p><h2>Estamos para ayudarte</h2><p>Si tienes alguna duda antes de realizar tu pedido, revisa nuestras preguntas frecuentes o escríbenos directamente.</p></div><div class="sager-buy__actions"><a class="sager-buy__cta" href="https://wa.me/593984441100" target="_blank" rel="noopener">Consultar por WhatsApp <span aria-hidden="true">↗</span></a><a class="sager-buy__secondary" href="https://sagerstore.mitiendanube.com/preguntas-frecuentes/">Ver preguntas frecuentes</a></div></section></main>';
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

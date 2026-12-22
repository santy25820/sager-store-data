(function () {
  "use strict";
  if (window.__SAGER_CONTACT_PAGE_V1__) return;
  if (window.location.pathname.replace(/\\/+$/, "") !== "/contacto") return;
  window.__SAGER_CONTACT_PAGE_V1__ = true;

  function make(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function render() {
    var content = document.querySelector(".user-content");
    if (!content || content.dataset.sagerContactRendered === "true") return false;
    var form = content.querySelector("form");
    if (!form) return false;

    var productLink = null;
    var links = Array.prototype.slice.call(content.querySelectorAll('a[href*="/productos/"]'));
    if (new URLSearchParams(window.location.search).has("product")) {
      productLink = links.find(function (a) { return (a.textContent || "").trim().length > 0; }) || null;
    }
    var productImage = null;
    if (productLink) {
      var productBlock = productLink.closest("div, li, p, section") || productLink.parentElement;
      if (productBlock) productImage = productBlock.querySelector("img");
    }

    content.dataset.sagerContactRendered = "true";
    var page = make("main", "", "");
    page.id = "sager-contact-page";

    var hero = make("header", "sc-hero",
      '<p class="sc-eyebrow">SAGER STORE ECUADOR · ESTAMOS PARA AYUDARTE</p>' +
      '<h1>' + (productLink ? 'Consulta sobre tu producto' : 'Hablemos de lo que estás buscando') + '</h1>' +
      '<p>' + (productLink ? 'Déjanos tus datos y cuéntanos qué necesitas saber. Revisaremos tu consulta y nos pondremos en contacto contigo.' : '¿Tienes una pregunta, necesitas información o buscas un producto especial? Escríbenos y con gusto te ayudaremos.') + '</p>'
    );

    var layout = make("section", "sc-layout", "");
    var formPanel = make("section", "sc-panel", '<p class="sc-eyebrow">CONTACTO DIRECTO</p><h2>Envíanos un mensaje</h2><p class="sc-panel-intro">Completa el formulario y te responderemos lo antes posible.</p>');
    var formHost = make("div", "sc-form-host", "");
    formHost.appendChild(form);
    formPanel.appendChild(formHost);

    var side = make("aside", "sc-side", "");
    if (productLink) {
      var product = make("article", "sc-product", "");
      if (productImage && productImage.src) {
        var img = productImage.cloneNode(true);
        img.removeAttribute("srcset");
        img.loading = "lazy";
        product.appendChild(img);
      }
      var productCopy = make("div", "", '<p class="sc-product-label">PRODUCTO DE TU CONSULTA</p><a></a><p class="sc-product-note">Tu mensaje quedará asociado a este producto.</p>');
      var productAnchor = productCopy.querySelector("a");
      productAnchor.href = productLink.href;
      productAnchor.textContent = productLink.textContent.trim();
      product.appendChild(productCopy);
      side.appendChild(product);
    }

    side.appendChild(make("section", "sc-info-card",
      '<p class="sc-eyebrow">CANALES DE ATENCIÓN</p><h2>También puedes contactarnos</h2>' +
      '<ul class="sc-info-list">' +
      '<li><span class="sc-info-icon" aria-hidden="true">↗</span><div><strong>WhatsApp</strong><a href="https://wa.me/593984441100" target="_blank" rel="noopener">+593 984 441 100</a></div></li>' +
      '<li><span class="sc-info-icon" aria-hidden="true">✉</span><div><strong>Correo electrónico</strong><a href="mailto:santy25820@gmail.com">santy25820@gmail.com</a></div></li>' +
      '<li><span class="sc-info-icon" aria-hidden="true">⌖</span><div><strong>Punto de retiro</strong><span>La Fornace · Latacunga</span></div></li>' +
      '</ul>'
    ));
    side.appendChild(make("p", "sc-bottom-note", "Atención por WhatsApp durante toda la semana."));

    layout.appendChild(formPanel);
    layout.appendChild(side);
    page.appendChild(hero);
    page.appendChild(layout);

    content.innerHTML = "";
    content.appendChild(page);
    return true;
  }

  function start() {
    if (render()) return;
    var observer = new MutationObserver(function () {
      if (render()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(function () { observer.disconnect(); }, 12000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
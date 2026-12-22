(function () {
  "use strict";
  if (window.__SAGER_CONTACT_PAGE_V2__) return;
  if (window.location.pathname !== "/contacto" && window.location.pathname !== "/contacto/") return;
  window.__SAGER_CONTACT_PAGE_V2__ = true;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function findContent() {
    return document.querySelector(".user-content") ||
      document.querySelector("main .page-content") ||
      document.querySelector("main .container .row .col");
  }

  function makeContactItem(icon, title, value, href) {
    var item = el("div", "sc-contact-item");
    item.appendChild(el("span", "sc-icon", icon));
    var copy = el("div");
    copy.appendChild(el("strong", "", title));
    var link = href ? el("a", "", value) : el("span", "", value);
    if (href) { link.href = href; if (href.indexOf("wa.me") === 0) link.target = "_blank"; }
    copy.appendChild(link);
    item.appendChild(copy);
    return item;
  }

  function render() {
    if (document.getElementById("sager-contact-page")) return true;
    var content = findContent();
    var form = content ? content.querySelector("form") : null;

    // Morelia puede ubicar el formulario fuera de los contenedores habituales.
    // En ese caso se toma el formulario nativo y se usa su contenedor inmediato.
    if (!form) {
      form = document.querySelector("form");
      if (!form) return false;
      content = form.parentElement;
    }
    if (!content || !content.contains(form)) content = form.parentElement;
    if (!content) return false;

    var productLink = null;
    var productImage = null;
    if (new URLSearchParams(window.location.search).has("product")) {
      productLink = Array.prototype.find.call(content.querySelectorAll('a[href*="/productos/"]'), function (a) {
        return a.href && a.textContent.trim();
      }) || null;
      if (productLink) {
        var img = content.querySelector('img[alt]');
        if (img && img.getAttribute("src")) productImage = img.src;
      }
    }

    var shell = el("section");
    shell.id = "sager-contact-page";

    var hero = el("header", "sc-hero");
    hero.appendChild(el("p", "sc-kicker", "SAGER STORE · ATENCIÓN AL CLIENTE"));
    hero.appendChild(el("h2", "", "Estamos para ayudarte"));
    hero.appendChild(el("p", "", "¿Tienes alguna consulta sobre un producto, tu pedido o una compra? Escríbenos y te responderemos lo antes posible."));
    shell.appendChild(hero);

    var layout = el("div", "sc-layout");
    var formPanel = el("section", "sc-panel");
    formPanel.appendChild(el("h3", "", "Envíanos un mensaje"));
    formPanel.appendChild(el("p", "sc-subtitle", "Completa el formulario y nos pondremos en contacto contigo."));

    if (productLink) {
      var product = el("div", "sc-product");
      if (productImage) {
        var image = el("img");
        image.src = productImage;
        image.alt = productLink.textContent.trim();
        image.loading = "lazy";
        product.appendChild(image);
      }
      var productInfo = el("div");
      productInfo.appendChild(el("small", "", "Consulta sobre este producto"));
      var productAnchor = el("a", "", productLink.textContent.trim());
      productAnchor.href = productLink.href;
      productInfo.appendChild(productAnchor);
      product.appendChild(productInfo);
      formPanel.appendChild(product);
    }

    formPanel.appendChild(form);
    formPanel.appendChild(el("p", "sc-form-note", "Tus datos se utilizarán únicamente para responder a tu consulta."));
    layout.appendChild(formPanel);

    var infoPanel = el("aside", "sc-panel");
    infoPanel.appendChild(el("h3", "", "También puedes contactarnos"));
    infoPanel.appendChild(el("p", "sc-subtitle", "Elige el medio que te resulte más cómodo."));
    var list = el("div", "sc-contact-list");
    list.appendChild(makeContactItem("☎", "WhatsApp", "+593 98 444 1100", "https://wa.me/593984441100"));
    list.appendChild(makeContactItem("✉", "Correo electrónico", "santy25820@gmail.com", "mailto:santy25820@gmail.com"));
    list.appendChild(makeContactItem("⌖", "Punto de retiro", "La Fornace · Latacunga", null));
    infoPanel.appendChild(list);
    var wa = el("a", "sc-whatsapp", "Escríbenos por WhatsApp ↗");
    wa.href = "https://wa.me/593984441100";
    wa.target = "_blank";
    wa.rel = "noopener";
    infoPanel.appendChild(wa);
    layout.appendChild(infoPanel);
    shell.appendChild(layout);

    content.innerHTML = "";
    content.appendChild(shell);
    console.info("SAGER | Página de contacto V2 aplicada.");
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
    window.setTimeout(function () { observer.disconnect(); }, 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
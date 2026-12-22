(function () {
  "use strict";

  // Solo se ejecuta en la página de contacto.
  if (window.location.pathname !== "/contacto" && window.location.pathname !== "/contacto/") return;
  if (window.__SAGER_CONTACT_PAGE_V3__) return;
  window.__SAGER_CONTACT_PAGE_V3__ = true;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function findNativeContactForm() {
    var forms = Array.prototype.slice.call(document.querySelectorAll("form"));
    return forms.find(function (form) {
      return !!(
        form.querySelector('input[type="hidden"][value="contact"]') ||
        form.querySelector('button[name="contact"]') ||
        form.querySelector('input[name="contact"]')
      );
    }) || null;
  }

  function findOriginalContent(form) {
    // Busca el contenedor más pequeño que incluya el formulario y el texto
    // informativo original de Contacto. No usa formularios globales del header.
    var node = form.parentElement;
    var best = node;
    while (node && node !== document.body && node !== document.documentElement) {
      var txt = (node.innerText || node.textContent || "").toLowerCase();
      if (
        txt.indexOf("atención mediante whatsapp") !== -1 ||
        (txt.indexOf("santy25820@gmail.com") !== -1 && txt.indexOf("latacunga") !== -1)
      ) {
        best = node;
        break;
      }
      node = node.parentElement;
    }
    return best || form.parentElement;
  }

  function contactItem(icon, title, value, href) {
    var item = el("div", "sc-contact-item");
    item.appendChild(el("span", "sc-icon", icon));
    var copy = el("div", "sc-contact-copy");
    copy.appendChild(el("strong", "", title));
    var detail = href ? el("a", "", value) : el("span", "", value);
    if (href) {
      detail.href = href;
      if (href.indexOf("wa.me") !== -1) {
        detail.target = "_blank";
        detail.rel = "noopener";
      }
    }
    copy.appendChild(detail);
    item.appendChild(copy);
    return item;
  }

  function render() {
    if (document.getElementById("sager-contact-page")) return true;

    var form = findNativeContactForm();
    if (!form) return false;

    var original = findOriginalContent(form);
    if (!original || !original.parentNode) return false;

    var shell = el("section");
    shell.id = "sager-contact-page";

    var hero = el("header", "sc-hero");
    hero.appendChild(el("p", "sc-kicker", "SAGER STORE · ATENCIÓN AL CLIENTE"));
    hero.appendChild(el("h2", "", "Estamos para ayudarte"));
    hero.appendChild(el("p", "sc-hero-copy", "¿Tienes alguna consulta sobre un producto, tu pedido o una compra? Escríbenos y te responderemos lo antes posible."));
    shell.appendChild(hero);

    var layout = el("div", "sc-layout");
    var formPanel = el("section", "sc-panel sc-native-panel");
    formPanel.appendChild(el("h3", "", "Envíanos un mensaje"));
    formPanel.appendChild(el("p", "sc-subtitle", "Utiliza el formulario de contacto de Sager Store."));

    // Se trasladan los nodos originales completos, sin reconstruirlos ni borrar
    // campos, atributos, validaciones, honeypot ni comportamiento nativo.
    var nativeContent = el("div", "sc-native-content");
    while (original.firstChild) nativeContent.appendChild(original.firstChild);
    formPanel.appendChild(nativeContent);
    layout.appendChild(formPanel);

    var infoPanel = el("aside", "sc-panel sc-info-panel");
    infoPanel.appendChild(el("h3", "", "También puedes contactarnos"));
    infoPanel.appendChild(el("p", "sc-subtitle", "Elige el medio que te resulte más cómodo."));
    var list = el("div", "sc-contact-list");
    list.appendChild(contactItem("☎", "WhatsApp", "+593 98 444 1100", "https://wa.me/593984441100"));
    list.appendChild(contactItem("✉", "Correo electrónico", "santy25820@gmail.com", "mailto:santy25820@gmail.com"));
    list.appendChild(contactItem("⌖", "Punto de retiro", "La Fornace · Latacunga", null));
    infoPanel.appendChild(list);
    var wa = el("a", "sc-whatsapp", "Escríbenos por WhatsApp ↗");
    wa.href = "https://wa.me/593984441100";
    wa.target = "_blank";
    wa.rel = "noopener";
    infoPanel.appendChild(wa);
    layout.appendChild(infoPanel);

    shell.appendChild(layout);
    original.appendChild(shell);

    // El contenedor original se conserva; el formulario real sigue dentro del DOM.
    console.info("SAGER | Diseño de contacto V3 aplicado; formulario nativo conservado.");
    return true;
  }

  function start() {
    if (render()) return;
    var observer = new MutationObserver(function () {
      if (render()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(function () { observer.disconnect(); }, 15000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

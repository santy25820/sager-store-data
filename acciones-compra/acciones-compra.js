(function () {
  "use strict";

  if (window.__SAGER_CART_ACTIONS_V1__) return;
  window.__SAGER_CART_ACTIONS_V1__ = true;

  var SVG_NS = "http://www.w3.org/2000/svg";

  function createCartIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "icon-inline utilities-icon cart-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    [
      ["circle", { cx: "9", cy: "21", r: "1" }],
      ["circle", { cx: "20", cy: "21", r: "1" }],
      ["path", { d: "M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" }]
    ].forEach(function (item) {
      var element = document.createElementNS(SVG_NS, item[0]);
      Object.keys(item[1]).forEach(function (key) {
        element.setAttribute(key, item[1][key]);
      });
      svg.appendChild(element);
    });

    return svg;
  }

  function updateHeaderCart() {
    var link = document.querySelector('#ajax-cart a[data-toggle="#modal-cart"]');
    if (!link) return;

    var oldIcon = link.querySelector("svg.cart-icon");
    if (oldIcon && !oldIcon.querySelector("path")) {
      oldIcon.replaceWith(createCartIcon());
    } else if (!oldIcon) {
      link.insertBefore(createCartIcon(), link.firstChild);
    }

    if (!link.querySelector(".sager-cart-label")) {
      var label = document.createElement("span");
      label.className = "sager-cart-label";
      label.textContent = "CARRITO";
      link.appendChild(label);
    }

    var cartAmount = link.querySelector(".js-cart-widget-amount");
    var cartLabel = link.querySelector(".sager-cart-label");
    if (cartAmount && cartLabel && cartAmount.previousElementSibling !== cartLabel) {
      link.appendChild(cartAmount);
    }

    link.setAttribute("aria-label", "Abrir carrito de compras");
    link.setAttribute("title", "Carrito de compras");
  }

  function updateProductButtons(root) {
    if (!root || !root.querySelectorAll) return;

    var selector = 'input[data-component="product-list-item.add-to-cart"]';
    var buttons = [];
    if (root.matches && root.matches(selector)) buttons.push(root);
    root.querySelectorAll(selector).forEach(function (button) {
      buttons.push(button);
    });

    buttons.forEach(function (button) {
      if (button.value !== "Añadir al carrito") {
        button.value = "Añadir al carrito";
      }
      button.setAttribute("aria-label", "Añadir al carrito");
      button.setAttribute("alt", "Añadir al carrito");
      button.setAttribute("title", "Añadir al carrito");
    });
  }

  function updateSearchButton() {
    var link = document.querySelector(".js-search-utility a.js-search-button");
    if (!link) return;

    if (!link.querySelector(".sager-search-label")) {
      var label = document.createElement("span");
      label.className = "sager-search-label";
      label.textContent = "BUSCAR";
      link.appendChild(label);
    }

    link.setAttribute("aria-label", "Buscar productos");
    link.setAttribute("title", "Buscar productos");
  }

  function apply(root) {
    updateSearchButton();
    updateHeaderCart();
    updateProductButtons(root || document);
  }

  function start() {
    apply(document);

    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) apply(node);
        });
      });
      updateSearchButton();
      updateHeaderCart();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

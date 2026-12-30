// Módulo visual de cupones y códigos de creador para el entorno LOCAL de pruebas.
// No consulta configuraciones reales ni registra pedidos.
(function () {
  "use strict";

  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") return;

  const config = window.SAGER_TEST_PROMOTIONS;
  if (!config || config.localTestOnly !== true) return;

  const money = value => new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: window.sagerMonedaPedido || "USD"
  }).format(value);

  const normalize = value => String(value || "").trim().toUpperCase();

  function calculateCoupon(coupon, subtotal) {
    if (!coupon || coupon.activo !== true) throw new Error("El cupón no existe o no está activo.");
    const cents = Math.round(subtotal * 100);
    const minimum = Math.round(Number(coupon.subtotalMinimo || 0) * 100);
    if (cents < minimum) throw new Error("Tu pedido no alcanza el subtotal mínimo para este cupón.");
    let discount = coupon.tipo === "porcentaje"
      ? Math.round(cents * Number(coupon.valor) / 100)
      : Math.round(Number(coupon.valor) * 100);
    if (coupon.descuentoMaximo != null) {
      discount = Math.min(discount, Math.round(Number(coupon.descuentoMaximo) * 100));
    }
    discount = Math.min(discount, cents);
    if (!Number.isSafeInteger(discount) || discount <= 0) throw new Error("El descuento no es válido.");
    return discount / 100;
  }

  function makeLine(id, label) {
    const row = document.createElement("div");
    row.className = "sager-summary-line";
    row.id = id;
    const span = document.createElement("span");
    span.textContent = label;
    const strong = document.createElement("strong");
    strong.textContent = money(0);
    row.append(span, strong);
    return row;
  }

  function init() {
    const main = document.getElementById("sager-order-summary");
    const topCard = main && main.querySelector(".sager-summary-card");
    const customer = document.getElementById("sager-customer-section");
    if (!main || !topCard || !customer || document.getElementById("sager-promotions-panel")) return false;

    const panel = document.createElement("section");
    panel.id = "sager-promotions-panel";
    panel.className = "sager-form-card sager-promo-card";
    panel.innerHTML = `
      <div class="sager-form-heading">
        <h2>Descuentos y código de creador</h2>
        <p>Puedes aplicar un cupón promocional y, además, un código de creador.</p>
      </div>
      <div class="sager-promo-grid">
        <div class="sager-promo-field">
          <label for="sager-coupon-code">Cupón promocional (opcional)</label>
          <div class="sager-promo-entry">
            <input id="sager-coupon-code" type="text" maxlength="32" placeholder="Ej. DEMO10" autocomplete="off">
            <button type="button" id="sager-coupon-apply">Aplicar</button>
          </div>
          <p id="sager-coupon-message" class="sager-promo-message" aria-live="polite"></p>
        </div>
        <div class="sager-promo-field">
          <label for="sager-creator-code">Código de creador (opcional)</label>
          <div class="sager-promo-entry">
            <input id="sager-creator-code" type="text" maxlength="32" placeholder="Ej. CREADORTEST" autocomplete="off">
            <button type="button" id="sager-creator-apply">Aplicar</button>
          </div>
          <p id="sager-creator-message" class="sager-promo-message" aria-live="polite"></p>
        </div>
      </div>
      <p class="sager-promo-disclaimer">Simulación local: estos códigos son ficticios. La validación definitiva siempre corresponde al servidor.</p>
    `;

    topCard.insertAdjacentElement("afterend", panel);

    const subtotalRow = topCard.querySelector(".sager-summary-total");
    const discountLine = makeLine("sager-coupon-discount-line", "Descuento promocional");
    const netLine = makeLine("sager-net-subtotal-line", "Subtotal con descuento");
    if (subtotalRow) {
      subtotalRow.insertAdjacentElement("afterend", discountLine);
      discountLine.insertAdjacentElement("afterend", netLine);
    }

    const state = { coupon: "", creator: "", discount: 0, commission: 0 };

    function updateTotals() {
      const original = Number(window.sagerSubtotalPedido || 0);
      if (state.coupon) {
        const currentCoupon = (config.coupons || []).find(item => normalize(item.codigo) === state.coupon);
        try {
          state.discount = calculateCoupon(currentCoupon, original);
        } catch (error) {
          state.coupon = "";
          state.discount = 0;
          const couponMessage = document.getElementById("sager-coupon-message");
          if (couponMessage) {
            couponMessage.textContent = "El cupón dejó de ser aplicable al cambiar el carrito: " + error.message;
            couponMessage.dataset.state = "error";
          }
        }
      }
      const net = Math.max(0, Math.round((original - state.discount) * 100) / 100);
      state.commission = state.creator ? Math.round(net * 100 * 0.01) / 100 : 0;
      const shipping = window.sagerCostoEnvio;
      window.sagerTotalPedido =
        shipping === null || shipping === undefined
          ? null
          : Number((net + Number(shipping)).toFixed(2));
      window.sagerDescuentoCupon = state.discount;
      window.sagerSubtotalNetoPedido = net;
      window.sagerCodigoCupon = state.coupon;
      window.sagerCodigoCreador = state.creator;
      window.sagerComisionCreador = state.commission;

      // Mantiene sincronizado el mensaje visible si cambia el subtotal del carrito.
      if (state.coupon) {
        const couponMessage = document.getElementById("sager-coupon-message");
        if (couponMessage && couponMessage.dataset.state === "success") {
          couponMessage.textContent = "Cupón aplicado: ahorras " + money(state.discount) + ".";
        }
      }

      discountLine.querySelector("strong").textContent = state.discount
        ? "−" + money(state.discount)
        : money(0);
      netLine.querySelector("strong").textContent = money(net);

      const bottom = document.getElementById("sager-order-summary-bottom");
      if (bottom) {
        const subtotal = bottom.querySelector("#sager-subtotal-bottom");
        let discountBottom = bottom.querySelector("#sager-coupon-discount-bottom");
        let netBottom = bottom.querySelector("#sager-net-subtotal-bottom");
        const shipping = bottom.querySelector("#sager-shipping-cost-bottom");
        if (subtotal && shipping) {
          if (!discountBottom) {
            discountBottom = makeLine("sager-coupon-discount-bottom", "Descuento promocional");
            netBottom = makeLine("sager-net-subtotal-bottom", "Subtotal con descuento");
            subtotal.parentElement.insertAdjacentElement("afterend", discountBottom);
            discountBottom.insertAdjacentElement("afterend", netBottom);
          }
          discountBottom.querySelector("strong").textContent = state.discount
            ? "−" + money(state.discount)
            : money(0);
          netBottom.querySelector("strong").textContent = money(net);
        }
        const total = bottom.querySelector("#sager-grand-total-bottom");
        const payphoneRow = bottom.querySelector("#sager-payphone-fee-row");
        const payphoneValue = bottom.querySelector("#sager-payphone-fee");
        const payment = bottom.querySelector('input[name="sager-payment-method"]:checked');
        const card = payment && payment.value === "tarjeta";
        if (payphoneRow) payphoneRow.hidden = !card;
        if (window.sagerTotalPedido == null) {
          if (total) total.textContent = "Por confirmar";
          if (payphoneValue) payphoneValue.textContent = "Por confirmar";
        } else if (total) {
          const base = Number(window.sagerTotalPedido);
          const fee = card ? Math.round(base * 0.0575 * 100) / 100 : 0;
          if (payphoneValue) payphoneValue.textContent = money(fee);
          total.textContent = money(base + fee);
        }
      }

      const topTotal = document.getElementById("sager-grand-total");
      if (topTotal) {
        topTotal.textContent = window.sagerTotalPedido == null
          ? "Por confirmar"
          : money(Number(window.sagerTotalPedido));
      }
      document.dispatchEvent(new Event("sager:promo-actualizado"));
    }

    function applyCoupon() {
      const input = document.getElementById("sager-coupon-code");
      const message = document.getElementById("sager-coupon-message");
      const code = normalize(input.value);
      if (!code) {
        state.coupon = "";
        state.discount = 0;
        message.textContent = "Cupón retirado.";
        message.dataset.state = "success";
        updateTotals();
        return;
      }
      const matches = (config.coupons || []).filter(item => normalize(item.codigo) === code);
      if (matches.length !== 1) {
        state.coupon = "";
        state.discount = 0;
        message.textContent = "El cupón no existe o no está disponible.";
        message.dataset.state = "error";
        updateTotals();
        return;
      }
      try {
        const discount = calculateCoupon(matches[0], Number(window.sagerSubtotalPedido || 0));
        state.coupon = code;
        state.discount = discount;
        input.value = code;
        message.textContent = "Cupón aplicado: ahorras " + money(discount) + ".";
        message.dataset.state = "success";
        updateTotals();
      } catch (error) {
        state.coupon = "";
        state.discount = 0;
        message.textContent = error.message;
        message.dataset.state = "error";
        updateTotals();
      }
    }

    function applyCreator() {
      const input = document.getElementById("sager-creator-code");
      const message = document.getElementById("sager-creator-message");
      const code = normalize(input.value);
      if (!code) {
        state.creator = "";
        state.commission = 0;
        message.textContent = "Código de creador retirado.";
        message.dataset.state = "success";
        updateTotals();
        return;
      }
      const matches = (config.creators || []).filter(item => normalize(item.codigo) === code && item.activo === true);
      if (matches.length !== 1) {
        state.creator = "";
        state.commission = 0;
        message.textContent = "El código de creador no existe o no está disponible.";
        message.dataset.state = "error";
        updateTotals();
        return;
      }
      state.creator = code;
      input.value = code;
      const net = Math.max(0, Number(window.sagerSubtotalPedido || 0) - state.discount);
      state.commission = Math.round(net * 100 * 0.01) / 100;
      message.textContent = "Código de creador aplicado.";
      message.dataset.state = "success";
      updateTotals();
    }

    document.getElementById("sager-coupon-apply").addEventListener("click", applyCoupon);
    document.getElementById("sager-creator-apply").addEventListener("click", applyCreator);
    document.getElementById("sager-coupon-code").addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); applyCoupon(); }
    });
    document.getElementById("sager-creator-code").addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); applyCreator(); }
    });

    document.addEventListener("sager:subtotal-actualizado", updateTotals);
    document.addEventListener("sager:total-actualizado", updateTotals);
    document.addEventListener("sager:promo-actualizado", function() {});
    updateTotals();
    return true;
  }

  let attempts = 0;
  (function waitForCheckout() {
    if (init()) return;
    attempts++;
    if (attempts < 40) setTimeout(waitForCheckout, 250);
  })();
})();

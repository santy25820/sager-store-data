(function () {
  "use strict";

  // ==========================================
  // 1. BOTÓN FLOTANTE DE WHATSAPP
  // ==========================================

  function instalarWhatsApp() {
    if (document.getElementById("sager-whatsapp-float")) return;

    var boton = document.createElement("a");

    boton.id = "sager-whatsapp-float";
    boton.className = "sager-whatsapp-float";
    boton.href = "https://wa.me/593984441100?text=Hola%2C%20estoy%20interesado%2C%20en%20un%20set%20LEGO%20de%20Sager%20Store";
    boton.target = "_blank";
    boton.rel = "noopener noreferrer";
    boton.setAttribute(
      "aria-label",
      "Chatea con Sager Store por WhatsApp"
    );

    boton.innerHTML = `
      <img
        src="https://raw.githubusercontent.com/santy25820/sager-store-data/3d1e91f388fec9d8c4218462bfbe8a3e2f11bf6a/images/629af8fa-c8de-48c0-a1c3-8987d6192704.png"
        width="24"
        height="24"
        alt=""
        aria-hidden="true"
        style="display:block;width:24px;height:24px;object-fit:contain;flex-shrink:0;"
      />

      Chatea con nosotros
    `;

    document.body.appendChild(boton);
  }

  if (document.body) {
    instalarWhatsApp();
  } else {
    document.addEventListener("DOMContentLoaded", instalarWhatsApp);
  }

})();
  
// ==========================================
// 2. BOTÓN PERSONALIZADO DEL CARRITO
// ==========================================

(function () {
  "use strict";

  var PAGINA_PEDIDO =
    "https://sagerstore.mitiendanube.com/finalizar-pedido";

  function insertarBloqueSager() {
    var botonOriginal = document.querySelector(
      'input[data-component="cart.checkout-button"]'
    );

    if (!botonOriginal) return;

    var contenedor = botonOriginal.parentElement;

    // Ocultar el botón nativo de Tiendanube.
    botonOriginal.style.display = "none";
    botonOriginal.setAttribute("aria-hidden", "true");

    // Evitar que el botón personalizado aparezca más de una vez.
    if (contenedor.querySelector("#sager-custom-checkout")) {
      return;
    }

    var bloque = document.createElement("div");
    bloque.id = "sager-custom-checkout";

    bloque.innerHTML = `
      <div class="sager-checkout-content">
        <div class="sager-checkout-title">
          Continúa tu pedido en Sager Store
        </div>

        <p class="sager-checkout-description">
          Completa tus datos, selecciona tu método de entrega
          y realiza tu pedido de forma sencilla y segura.
        </p>

        <button
          type="button"
          class="sager-checkout-button"
        >
          Continuar con mi pedido
        </button>
      </div>
    `;

    var botonPersonalizado = bloque.querySelector(
      ".sager-checkout-button"
    );

    botonPersonalizado.addEventListener("click", function () {

      var carrito = window.LS && window.LS.cart;
      var productos = carrito && Array.isArray(carrito.items)
        ? carrito.items
        : [];

      if (productos.length === 0) {
        alert("Tu carrito está vacío. Agrega productos antes de continuar.");
        return;
      }

      console.log("SAGER | Continuando con el pedido.");
      console.log("Productos detectados:", productos.length);
      console.log("Carrito:", carrito);

      window.location.assign(PAGINA_PEDIDO);
    });

    contenedor.insertBefore(bloque, botonOriginal);

    console.log("SAGER: Botón conectado correctamente.");
  }

  // Detectar aperturas y actualizaciones del carrito lateral.
  var observador = new MutationObserver(insertarBloqueSager);

  observador.observe(document.body, {
    childList: true,
    subtree: true
  });

  insertarBloqueSager();

})();


// ==========================================
// 3. RESUMEN DEL PEDIDO
// ==========================================

(function () {
  "use strict";

  // Ejecutar únicamente en nuestra página de pedidos.
  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") {
    return;
  }

  function formatoDinero(valor, moneda) {
    return new Intl.NumberFormat("es-EC", {
      style: "currency",
      currency: moneda || "USD"
    }).format(valor);
  }

  function renderizarPedido() {
    var tienda = window.LS;
    var carrito = tienda && tienda.cart;

    var contenedor = document.getElementById("sager-products");
    var subtotalElemento = document.getElementById("sager-subtotal");

    if (!contenedor || !subtotalElemento) return false;
    if (!carrito || !Array.isArray(carrito.items)) return false;

    var productos = carrito.items;
    var moneda = tienda.currency && tienda.currency.code
      ? tienda.currency.code
      : "USD";

    contenedor.replaceChildren();

    if (productos.length === 0) {
      var vacio = document.createElement("div");
      vacio.className = "sager-empty";
      vacio.textContent = "Tu carrito está vacío.";

      var enlace = document.createElement("a");
      enlace.href = "/";
      enlace.textContent = "Volver a la tienda";

      vacio.appendChild(enlace);
      contenedor.appendChild(vacio);

      subtotalElemento.textContent = formatoDinero(0, moneda);
      return true;
    }

    productos.forEach(function (producto) {
      var fila = document.createElement("div");
      fila.className = "sager-product";

      var informacion = document.createElement("div");
      informacion.className = "sager-product-info";

      var nombre = document.createElement("a");
      nombre.className = "sager-product-name";
      nombre.textContent = producto.name || "Producto LEGO";

      if (producto.url) {
        try {
          var url = new URL(producto.url, window.location.origin);
          if (url.origin === window.location.origin) {
            nombre.href = url.href;
          }
        } catch (e) {}
      }

      informacion.appendChild(nombre);

      if (producto.short_variant_name) {
        var variante = document.createElement("div");
        variante.className = "sager-product-detail";
        variante.textContent = producto.short_variant_name;
        informacion.appendChild(variante);
      }

      var cantidad = document.createElement("div");
      cantidad.className = "sager-product-detail";
      cantidad.textContent = "Cantidad: " + Number(producto.quantity || 0);
      informacion.appendChild(cantidad);

      var precio = document.createElement("div");
      precio.className = "sager-product-price";

      var subtotalProducto =
        Number(producto.unit_price || 0) *
        Number(producto.quantity || 0) / 100;

      precio.textContent = formatoDinero(subtotalProducto, moneda);

      fila.appendChild(informacion);
      fila.appendChild(precio);
      contenedor.appendChild(fila);
    });

    subtotalElemento.textContent = formatoDinero(
  Number(carrito.subtotal || 0) / 100,
  moneda
);

    window.sagerSubtotalPedido = Number(carrito.subtotal || 0) / 100;
    window.sagerMonedaPedido = moneda;

    document.dispatchEvent(new Event("sager:subtotal-actualizado"));

    console.log("SAGER | Resumen del pedido actualizado.");
    return true;
  }

  var intentos = 0;

  function iniciar() {
    if (renderizarPedido()) return;

    intentos++;

    if (intentos < 40) {
      setTimeout(iniciar, 250);
    } else {
      var contenedor = document.getElementById("sager-products");

      if (contenedor) {
        contenedor.textContent =
          "No pudimos recuperar tu carrito. Recarga la página e inténtalo nuevamente.";
      }
    }
  }

  iniciar();

})();


// ==========================================
// 4. FORMULARIO DE DATOS DEL CLIENTE
// ==========================================

(function () {
  "use strict";

  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") return;

  function crearCampo(contenedor, texto, id, tipo, placeholder, opcional) {
    var grupo = document.createElement("div");
    grupo.className = "sager-field" + (
      id === "sager-fullname" ||
      id === "sager-email" ||
      id === "sager-birthdate"
        ? " sager-field-full"
        : ""
    );

    var etiqueta = document.createElement("label");
    etiqueta.htmlFor = id;
    etiqueta.textContent = texto + (opcional ? "" : " *");

    if (opcional) {
      var nota = document.createElement("span");
      nota.textContent = " (opcional)";
      etiqueta.appendChild(nota);
    }

    var campo = document.createElement("input");
    campo.type = tipo;
    campo.id = id;
    campo.name = id;
    campo.placeholder = placeholder || "";
    campo.required = !opcional;

    if (id === "sager-id") {
      campo.inputMode = "numeric";
    }

    if (id === "sager-phone") campo.autocomplete = "tel";
    if (id === "sager-fullname") campo.autocomplete = "name";
    if (id === "sager-email") campo.autocomplete = "email";
    if (id === "sager-birthdate") campo.autocomplete = "bday";

    grupo.appendChild(etiqueta);
    grupo.appendChild(campo);
    contenedor.appendChild(grupo);
  }

  function construirFormulario() {
    var destino = document.getElementById("sager-customer-section");
    if (!destino || destino.dataset.ready === "true") return;

    destino.dataset.ready = "true";

    var tarjeta = document.createElement("div");
    tarjeta.className = "sager-form-card";

    var encabezado = document.createElement("div");
    encabezado.className = "sager-form-heading";

    var titulo = document.createElement("h2");
    titulo.textContent = "Datos del cliente";

    var descripcion = document.createElement("p");
    descripcion.textContent =
      "Necesitamos estos datos para gestionar tu pedido y mantenernos en contacto contigo.";

    encabezado.appendChild(titulo);
    encabezado.appendChild(descripcion);

    var cuadrícula = document.createElement("div");
    cuadrícula.className = "sager-form-grid";

    crearCampo(
      cuadrícula,
      "Nombres y apellidos",
      "sager-fullname",
      "text",
      "Escribe tus nombres y apellidos",
      false
    );

    crearCampo(
      cuadrícula,
      "Cédula de identidad",
      "sager-id",
      "text",
      "Ej. 0501234567",
      false
    );

    crearCampo(
      cuadrícula,
      "Teléfono / WhatsApp",
      "sager-phone",
      "tel",
      "Ej. 0991234567",
      false
    );

    crearCampo(
      cuadrícula,
      "Correo electrónico",
      "sager-email",
      "email",
      "ejemplo@correo.com",
      false
    );

    crearCampo(
      cuadrícula,
      "Fecha de nacimiento",
      "sager-birthdate",
      "date",
      "",
      true
    );

    var nota = document.createElement("p");
    nota.className = "sager-form-required";
    nota.textContent = "* Campos obligatorios";

    tarjeta.appendChild(encabezado);
    tarjeta.appendChild(cuadrícula);
    tarjeta.appendChild(nota);

    destino.appendChild(tarjeta);

    console.log("SAGER | Campos del cliente creados correctamente.");
  }

  var intentos = 0;

  function iniciar() {
    var destino = document.getElementById("sager-customer-section");

    if (destino) {
      construirFormulario();
      return;
    }

    intentos++;

    if (intentos < 40) {
      setTimeout(iniciar, 250);
    }
  }

  iniciar();

})();

// ==========================================
// 5. OPCIONES DE ENTREGA
// ==========================================

(function () {
  "use strict";

  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") return;

  function compararAlfabeticamente(a, b) {
    return a.localeCompare(b, "es", {
      sensitivity: "base"
    });
  }

  var destinos = window.destinos || {};

  if (Object.keys(destinos).length === 0) {
    console.error("SAGER | No se pudo cargar la base de destinos.");
    return;
  }

  function crearSelect(contenedor, etiqueta, id, opciones) {
    var grupo = document.createElement("div");
    grupo.className = "sager-delivery-field";

    var label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = etiqueta;

    var select = document.createElement("select");
    select.id = id;
    select.name = id;
    select.required = true;

    var inicial = document.createElement("option");
    inicial.value = "";
    inicial.textContent = "Selecciona una opción";
    select.appendChild(inicial);

    (opciones || []).forEach(function (valor) {
      var op = document.createElement("option");
      op.value = valor;
      op.textContent = valor;
      select.appendChild(op);
    });

    grupo.appendChild(label);
    grupo.appendChild(select);
    contenedor.appendChild(grupo);

    return select;
  }

  function crearInput(contenedor, etiqueta, id, placeholder) {
    var grupo = document.createElement("div");
    grupo.className = "sager-delivery-field full";

    var label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = etiqueta;

    var input = document.createElement("input");
    input.id = id;
    input.name = id;
    input.placeholder = placeholder || "";
    input.required = true;

    grupo.appendChild(label);
    grupo.appendChild(input);
    contenedor.appendChild(grupo);

    return input;
  }

  function configurarUbicacion(provincia, canton, localidad) {
    provincia.addEventListener("change", function () {
      canton.innerHTML = '<option value="">Selecciona una opción</option>';
      localidad.innerHTML = '<option value="">Selecciona una opción</option>';

      Object.keys(destinos[provincia.value] || {})
        .sort(compararAlfabeticamente)
        .forEach(function (nombre) {
          var op = document.createElement("option");
          op.value = nombre;
          op.textContent = nombre;
          canton.appendChild(op);
        });
    });

    canton.addEventListener("change", function () {
      localidad.innerHTML = '<option value="">Selecciona una opción</option>';

      var localidades = (destinos[provincia.value] || {})[canton.value] || [];

      localidades.slice().sort(compararAlfabeticamente)
        .forEach(function (nombre) {
          var op = document.createElement("option");
          op.value = nombre;
          op.textContent = nombre;
          localidad.appendChild(op);
        });
    });
  }

  function iniciar() {
    var customer = document.getElementById("sager-customer-section");
    if (!customer || document.getElementById("sager-delivery-section")) return;

    var section = document.createElement("section");
    section.id = "sager-delivery-section";

    var card = document.createElement("div");
    card.className = "sager-delivery-card";

    var title = document.createElement("h2");
    title.textContent = "¿Cómo deseas recibir tu pedido?";

    var intro = document.createElement("p");
    intro.className = "sager-delivery-intro";
    intro.textContent = "Selecciona la opción que te resulte más conveniente.";

    var options = document.createElement("div");
    options.className = "sager-delivery-options";

    var choices = [
      {
        value: "domicilio",
        title: "Entrega a domicilio",
        description: "Recibe tu pedido en la dirección que nos indiques."
      },
      {
        value: "agencia",
        title: "Retiro en agencia",
        description: "Retira tu pedido en una agencia habilitada del transportista."
      },
      {
        value: "latacunga",
        title: "Retiro gratuito en Latacunga",
        description: "Recoge tu pedido en nuestro punto de retiro en La Fornace. Sin costo de entrega."
      }
    ];

    choices.forEach(function (choice, index) {
      var label = document.createElement("label");
      label.className = "sager-delivery-option";

      var radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "sager-delivery-method";
      radio.value = choice.value;
      radio.required = true;
      if (index === 0) radio.checked = true;

      var content = document.createElement("span");
      var strong = document.createElement("strong");
      strong.textContent = choice.title;

      var small = document.createElement("small");
      small.textContent = choice.description;

      content.appendChild(strong);
      content.appendChild(small);
      label.appendChild(radio);
      label.appendChild(content);
      options.appendChild(label);
    });

    var details = document.createElement("div");
    details.className = "sager-delivery-details";

    // ENTREGA A DOMICILIO
    var domicilio = document.createElement("div");
    domicilio.id = "sager-home-fields";
    domicilio.className = "sager-delivery-fields";

    var transportistaDomicilio = crearSelect(
      domicilio,
      "Transportista",
      "sager-home-carrier",
      ["Tramaco", "Servientrega"]
    );

    var provincia = crearSelect(
      domicilio,
      "Provincia",
      "sager-province",
      Object.keys(destinos).sort(compararAlfabeticamente)
    );

    var canton = crearSelect(
      domicilio,
      "Cantón",
      "sager-canton",
      []
    );

    var localidad = crearSelect(
      domicilio,
      "Parroquia / localidad",
      "sager-locality",
      []
    );

    configurarUbicacion(provincia, canton, localidad);

    var direccion = crearInput(
      domicilio,
      "Dirección exacta",
      "sager-address",
      "Calle principal, número y calle secundaria"
    );

    var referencia = crearInput(
      domicilio,
      "Referencia para encontrar el domicilio",
      "sager-address-reference",
      "Casa, edificio, local, color o punto de referencia (opcional)"
    );

    referencia.required = false;

    var domicilioNota = document.createElement("p");
    domicilioNota.className = "sager-delivery-help";
    domicilioNota.textContent =
      "La cobertura se muestra según las localidades confirmadas en nuestra base. Si tu destino no aparece, contáctanos para revisar otras alternativas antes de continuar.";

    domicilio.appendChild(domicilioNota);


    // RETIRO EN AGENCIA
    var agencia = document.createElement("div");
    agencia.id = "sager-agency-fields";
    agencia.className = "sager-delivery-fields";
    agencia.hidden = true;

    var transportista = crearSelect(
      agencia,
      "Transportista",
      "sager-carrier",
      ["Tramaco", "Servientrega"]
    );

    var provinciaAgencia = crearSelect(
      agencia,
      "Provincia",
      "sager-agency-province",
      Object.keys(destinos).sort(compararAlfabeticamente)
    );

    var cantonAgencia = crearSelect(
      agencia,
      "Cantón",
      "sager-agency-canton",
      []
    );

    var localidadAgencia = crearSelect(
      agencia,
      "Ciudad / localidad de la agencia",
      "sager-agency-locality",
      []
    );

    configurarUbicacion(
      provinciaAgencia,
      cantonAgencia,
      localidadAgencia
    );

    var nombreAgencia = crearInput(
      agencia,
      "Nombre de la agencia",
      "sager-agency-name",
      "Nombre de la sucursal"
    );

    var direccionAgencia = crearInput(
      agencia,
      "Dirección de la agencia",
      "sager-agency-address",
      "Dirección que aparece en el buscador oficial"
    );

    nombreAgencia.required = false;
    direccionAgencia.required = false;

    var ayudaAgencia = document.createElement("p");
    ayudaAgencia.className = "sager-delivery-help";
    ayudaAgencia.textContent =
      "Antes de elegir, confirma que la agencia recibe paquetes para retiro. Puedes consultar los puntos disponibles en los buscadores oficiales de Tramaco y Servientrega.";

    var links = document.createElement("p");
    links.className = "sager-delivery-help";
    links.innerHTML =
      '<a href="https://www.tramaco.com.ec/puntosdeatencion.html" target="_blank" rel="noopener">Consultar agencias Tramaco</a> · ' +
      '<a href="https://www.servientrega.com.ec/Establecimientos/Agencias" target="_blank" rel="noopener">Consultar agencias Servientrega</a>';

    agencia.appendChild(ayudaAgencia);
    agencia.appendChild(links);


    // RETIRO EN LATACUNGA
    var retiro = document.createElement("div");
    retiro.id = "sager-local-pickup";
    retiro.hidden = true;

    var lugar = document.createElement("div");
    lugar.className = "sager-pickup-place";

    var lugarTitulo = document.createElement("strong");
    lugarTitulo.textContent = "La Fornace — Punto de retiro";

    var lugarDireccion = document.createElement("p");
    lugarDireccion.textContent = "Calle Quito 17-49 y calle Guayaquil, Latacunga.";

    var lugarHorario = document.createElement("p");
    lugarHorario.textContent = "Horario: todos los días, de 12:00 p. m. a 8:00 p. m.";

    var lugarNota = document.createElement("p");
    lugarNota.textContent = "La Fornace es un establecimiento independiente que funciona como punto de retiro para Sager Store. No es un local propio de Sager Store.";

    var lugarCoordinacion = document.createElement("p");
    lugarCoordinacion.textContent = "Una vez que tu pedido esté en Ecuador, te notificaremos para coordinar la entrega. Escríbenos por WhatsApp con anticipación e indícanos el día y la hora en que deseas recogerlo, para que podamos tenerlo preparado.";

    lugar.appendChild(lugarTitulo);
    lugar.appendChild(lugarDireccion);
    lugar.appendChild(lugarHorario);
    lugar.appendChild(lugarNota);
    lugar.appendChild(lugarCoordinacion);
    retiro.appendChild(lugar);


    // COSTO DE ENTREGA Y ACTUALIZACIÓN DEL TOTAL
    var precio = document.createElement("div");
    precio.className = "sager-delivery-price";

    var precioLabel = document.createElement("span");
    precioLabel.textContent = "Costo de entrega";

    var precioValor = document.createElement("strong");
    precioValor.id = "sager-delivery-cost";
    precioValor.textContent = "Por confirmar";

    var subtotalPedido = Number(window.sagerSubtotalPedido || 0);
    var subtotalNetoPedido = Number(window.sagerSubtotalNetoPedido ?? subtotalPedido);
    var monedaPedido = window.sagerMonedaPedido || "USD";
    var ultimoCostoEnvio = null;

    function formatoDineroEntrega(valor, moneda) {
      return new Intl.NumberFormat("es-EC", {
        style: "currency",
        currency: moneda || "USD"
      }).format(valor);
    }

    
function actualizarResumenTotal(costoEnvio) {
  var envioElemento = document.getElementById("sager-shipping-cost");
  var totalElemento = document.getElementById("sager-grand-total");

  if (costoEnvio === null || costoEnvio === undefined) {
    window.sagerCostoEnvio = null;
    window.sagerTotalPedido = null;

    if (envioElemento) envioElemento.textContent = "Por confirmar";
    if (totalElemento) totalElemento.textContent = "Por confirmar";

    document.dispatchEvent(new Event("sager:total-actualizado"));
    return;
  }

  window.sagerCostoEnvio = Number(costoEnvio);
  window.sagerTotalPedido = Number(
  (subtotalNetoPedido + Number(costoEnvio)).toFixed(2)
);

  if (envioElemento) {
    envioElemento.textContent = formatoDineroEntrega(
      window.sagerCostoEnvio,
      monedaPedido
    );
  }

  if (totalElemento) {
    totalElemento.textContent = formatoDineroEntrega(
      window.sagerTotalPedido,
      monedaPedido
    );
  }

  document.dispatchEvent(new Event("sager:total-actualizado"));
}


    document.addEventListener("sager:subtotal-actualizado", function () {
      subtotalPedido = Number(window.sagerSubtotalPedido || 0);
      subtotalNetoPedido = Number(window.sagerSubtotalNetoPedido ?? subtotalPedido);
      monedaPedido = window.sagerMonedaPedido || "USD";
      actualizarResumenTotal(ultimoCostoEnvio);
    });

    document.addEventListener("sager:descuento-actualizado", function () {
      subtotalNetoPedido = Number(window.sagerSubtotalNetoPedido ?? subtotalPedido);
      actualizarResumenTotal(ultimoCostoEnvio);
    });

    precio.appendChild(precioLabel);
    precio.appendChild(precioValor);

    details.appendChild(domicilio);
    details.appendChild(agencia);
    details.appendChild(retiro);
    details.appendChild(precio);

    card.appendChild(title);
    card.appendChild(intro);
    card.appendChild(options);
    card.appendChild(details);
    section.appendChild(card);

    customer.insertAdjacentElement("afterend", section);


    // TARIFAS BASE POR PROVINCIA
    var capitales = {
      "Azuay": "Cuenca",
      "Bolívar": "Guaranda",
      "Cañar": "Azogues",
      "Carchi": "Tulcán",
      "Chimborazo": "Riobamba",
      "Cotopaxi": "Latacunga",
      "El Oro": "Machala",
      "Esmeraldas": "Esmeraldas",
      "Galápagos": "San Cristóbal",
      "Guayas": "Guayaquil",
      "Imbabura": "Ibarra",
      "Loja": "Loja",
      "Los Ríos": "Babahoyo",
      "Manabí": "Portoviejo",
      "Morona Santiago": "Macas",
      "Napo": "Tena",
      "Orellana": "Francisco de Orellana",
      "Pastaza": "Puyo",
      "Pichincha": "Quito",
      "Santa Elena": "Santa Elena",
      "Santo Domingo de los Tsáchilas": "Santo Domingo",
      "Sucumbíos": "Lago Agrio",
      "Tungurahua": "Ambato",
      "Zamora Chinchipe": "Zamora"
    };

    function tarifaPorValor(valor, prov, can) {
      if (prov === "Galápagos") return 15;
      var esCapital = capitales[prov] === can;
      var tabla = [
        { desde: 0, principal: 7, secundaria: 8 },
        { desde: 50, principal: 8, secundaria: 9 },
        { desde: 100, principal: 9, secundaria: 10 },
        { desde: 200, principal: 14, secundaria: 15 },
        { desde: 300, principal: 16, secundaria: 17 },
        { desde: 400, principal: 17, secundaria: 18 },
        { desde: 500, principal: 18, secundaria: 19 },
        { desde: 600, principal: 19, secundaria: 20 },
        { desde: 700, principal: 20, secundaria: 21 },
        { desde: 800, principal: 22, secundaria: 23 },
        { desde: 1000, principal: 30, secundaria: 31 },
        { desde: 1200, principal: 35, secundaria: 38 },
        { desde: 1400, principal: 36, secundaria: 40 },
        { desde: 1500, principal: 40, secundaria: 45 }
      ];
      // Cada tarifa aplica desde su umbral hasta el siguiente:
      // $0-$50 usa la primera; más de $50-$100 la segunda;
      // más de $100-$200 la tercera, y así sucesivamente.
      var tramo = tabla[0];
      tabla.forEach(function (item) {
        if (valor > item.desde) tramo = item;
      });
      return esCapital ? tramo.principal : tramo.secundaria;
    }

    function obtenerTarifa(prov, can, transportistaSeleccionado) {
      if (prov === "Galápagos" && subtotalPedido > 100) return null;
      if (prov === "Galápagos") return 15;
      var articulos = window.LS && window.LS.cart && Array.isArray(window.LS.cart.items)
        ? window.LS.cart.items : [];
      var base;

      if (subtotalPedido <= 1500 || !articulos.length) {
        // Hasta $1.500, todo el carrito paga una sola tarifa.
        // Si no se puede recuperar el detalle del carrito, se usa el subtotal disponible.
        base = tarifaPorValor(subtotalPedido, prov, can);
      } else {
        // Sobre $1.500, se forman grupos internos de hasta $1.500.
        // Se ordenan los sets de mayor a menor para que el resultado
        // no dependa del orden en que el cliente los agregó al carrito.
        var unidades = [];

        articulos.forEach(function (producto) {
          var precioCentavos = Math.round(Number(producto.unit_price || 0));
          var cantidad = Math.floor(Number(producto.quantity || 0));

          if (!Number.isFinite(precioCentavos) || precioCentavos <= 0 ||
              !Number.isFinite(cantidad) || cantidad <= 0) return;

          for (var i = 0; i < cantidad; i++) {
            unidades.push(precioCentavos);
          }
        });

        // Si el detalle del carrito no contiene precios válidos, usar el subtotal general.
        if (!unidades.length) {
          base = tarifaPorValor(subtotalPedido, prov, can);
        } else {
          unidades.sort(function (a, b) { return b - a; });

          // First Fit Decreasing: cada set se coloca en el primer grupo
          // donde cabe, sin superar $1.500. Así se aprovecha mejor la capacidad
          // de cada grupo y se evita generar grupos adicionales innecesarios.
          var grupos = [];

          unidades.forEach(function (precioCentavos) {
            // Los sets individuales superiores a $1.500 forman grupos propios.
            if (precioCentavos > 150000) {
              grupos.push(precioCentavos);
              return;
            }

            var indiceGrupo = grupos.findIndex(function (subtotalGrupo) {
              return subtotalGrupo <= 150000 &&
                subtotalGrupo + precioCentavos <= 150000;
            });

            if (indiceGrupo === -1) {
              grupos.push(precioCentavos);
            } else {
              grupos[indiceGrupo] += precioCentavos;
            }
          });

          base = grupos.reduce(function (total, subtotalGrupoCentavos) {
            return total + tarifaPorValor(
              subtotalGrupoCentavos / 100,
              prov,
              can
            );
          }, 0);
        }
      }

      // Servientrega agrega $1 una sola vez por pedido, no por grupo.
      if (transportistaSeleccionado === "Servientrega") base += 1;
      return Number(base.toFixed(2));
    }

    function actualizar() {
      var selected = document.querySelector(
        'input[name="sager-delivery-method"]:checked'
      );

      var value = selected ? selected.value : "domicilio";

      domicilio.hidden = value !== "domicilio";
      agencia.hidden = value !== "agencia";
      retiro.hidden = value !== "latacunga";

      var esLatacungaUrbana =
        value === "domicilio" &&
        provincia.value === "Cotopaxi" &&
        canton.value === "Latacunga" &&
        localidad.value === "Latacunga";

      // Campos de domicilio
      domicilio.querySelectorAll("select, input").forEach(function (el) {
        el.required =
          value === "domicilio" &&
          el.id !== "sager-address-reference" &&
          el.id !== "sager-locality" &&
          !(esLatacungaUrbana && el.id === "sager-home-carrier");
      });

      // En Latacunga urbana no se necesita transportista nacional.
      var grupoTransportistaLocal = transportistaDomicilio.parentElement;
      grupoTransportistaLocal.hidden = esLatacungaUrbana;

      // Campos de retiro en agencia
      agencia.querySelectorAll("select, input").forEach(function (el) {
        el.required =
          value === "agencia" &&
          !["sager-agency-name", "sager-agency-address", "sager-agency-locality"].includes(el.id);
      });

      var costoEnvio = null;

      if (value === "latacunga") {
        costoEnvio = 0;
        precioValor.textContent = "$0,00 — Sin costo";

      } else if (esLatacungaUrbana) {
        costoEnvio = 2;
        precioValor.textContent = "$2,00";

      } else if (value === "domicilio" && provincia.value && canton.value) {
        if (transportistaDomicilio.value) {
          costoEnvio = obtenerTarifa(
            provincia.value,
            canton.value,
            transportistaDomicilio.value
          );

          precioValor.textContent = costoEnvio === null
            ? "Cotización por WhatsApp"
            : "$" + costoEnvio.toFixed(2).replace(".", ",");

        } else {
          precioValor.textContent = "Selecciona tu destino y transportista";
        }

      } else if (value === "agencia" && provinciaAgencia.value && cantonAgencia.value) {
        if (transportista.value) {
          costoEnvio = obtenerTarifa(
            provinciaAgencia.value,
            cantonAgencia.value,
            transportista.value
          );

          precioValor.textContent = costoEnvio === null
            ? "Cotización por WhatsApp"
            : "$" + costoEnvio.toFixed(2).replace(".", ",");

        } else {
          precioValor.textContent = "Selecciona tu destino y transportista";
        }

      } else {
        precioValor.textContent = "Selecciona tu destino";
      }

      ultimoCostoEnvio = costoEnvio;
      actualizarResumenTotal(costoEnvio);
    }

    [
      provincia,
      canton,
      localidad,
      transportistaDomicilio,
      provinciaAgencia,
      cantonAgencia,
      localidadAgencia,
      transportista
    ].forEach(function (campo) {
      campo.addEventListener("change", actualizar);
    });

    options.addEventListener("change", actualizar);
    actualizar();

    console.log("SAGER | Opciones de entrega creadas correctamente.");
  }

  var intentos = 0;

  function esperar() {
    if (document.getElementById("sager-customer-section")) {
      iniciar();
      return;
    }

    intentos++;

    if (intentos < 40) setTimeout(esperar, 250);
  }

  esperar();

})();


// ==========================================
// 6. CÓDIGO PROMOCIONAL
// ==========================================

(function () {
  "use strict";

  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") return;

  var CONFIG_URL = "https://raw.githubusercontent.com/santy25820/sager-store-data/main/promociones/cupones.json";
  var cupones = [];
  var configuracionLista = false;

  function dinero(valor) {
    return new Intl.NumberFormat("es-EC", {
      style: "currency",
      currency: window.sagerMonedaPedido || "USD"
    }).format(valor);
  }

  function limpiarAplicacion() {
    window.sagerCodigoCupon = "";
    window.sagerDescuentoCupon = 0;
    window.sagerSubtotalNetoPedido = Number(window.sagerSubtotalPedido || 0);
    document.dispatchEvent(new Event("sager:descuento-actualizado"));
  }

  function crearSeccion() {
    var entrega = document.getElementById("sager-delivery-section");
    if (!entrega || document.getElementById("sager-coupon-section")) return false;

    var section = document.createElement("section");
    section.id = "sager-coupon-section";
    section.className = "sager-form-card";

    var title = document.createElement("h2");
    title.textContent = "Código promocional";

    var description = document.createElement("p");
    description.textContent = "Si tienes un cupón, ingrésalo para aplicar el descuento a los productos de tu pedido.";

    var row = document.createElement("div");
    row.className = "sager-coupon-row";
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;align-items:center";

    var input = document.createElement("input");
    input.id = "sager-coupon-code";
    input.type = "text";
    input.autocomplete = "off";
    input.maxLength = 32;
    input.placeholder = "Ingresa tu código";
    input.setAttribute("aria-label", "Código promocional");
    input.style.cssText = "flex:1;min-width:190px;padding:12px;border:1px solid #ccc;border-radius:5px;text-transform:uppercase";

    var button = document.createElement("button");
    button.id = "sager-apply-coupon";
    button.type = "button";
    button.textContent = "Aplicar cupón";
    button.disabled = true;
    button.style.cssText = "padding:12px 18px;border:0;border-radius:5px;background:#111;color:#fff;font-weight:600;cursor:pointer";

    var status = document.createElement("p");
    status.id = "sager-coupon-status";
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "margin:12px 0 0;color:#555";

    row.append(input, button);
    var creatorTitle = document.createElement("h3");
    creatorTitle.textContent = "Código de creador (opcional)";
    creatorTitle.style.cssText = "margin:20px 0 6px;font-size:1rem";

    var creatorDescription = document.createElement("p");
    creatorDescription.textContent = "Si llegaste por recomendación de un creador, ingresa su código. No cambia el precio de tu pedido.";
    creatorDescription.style.cssText = "margin:0 0 8px";

    var creatorInput = document.createElement("input");
    creatorInput.id = "sager-creator-code";
    creatorInput.type = "text";
    creatorInput.autocomplete = "off";
    creatorInput.maxLength = 32;
    creatorInput.placeholder = "Código de creador";
    creatorInput.setAttribute("aria-label", "Código de creador");
    creatorInput.style.cssText = "box-sizing:border-box;width:100%;max-width:420px;padding:12px;border:1px solid #ccc;border-radius:5px;text-transform:uppercase";

    var creatorStatus = document.createElement("p");
    creatorStatus.id = "sager-creator-status";
    creatorStatus.setAttribute("aria-live", "polite");
    creatorStatus.style.cssText = "margin:8px 0 0;color:#555";

    section.append(title, description, row, status, creatorTitle, creatorDescription, creatorInput, creatorStatus);
    entrega.insertAdjacentElement("beforebegin", section);

    creatorInput.addEventListener("input", function () {
      var value = creatorInput.value.trim().toUpperCase();
      window.sagerCodigoCreador = value;
      creatorStatus.textContent = value
        ? "El código se verificará al registrar el pedido."
        : "";
      creatorStatus.style.color = "#555";
    });

    input.addEventListener("input", function () {
      limpiarAplicacion();
      status.textContent = "";
    });

    button.addEventListener("click", function () {
      var codigo = input.value.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,32}$/.test(codigo)) {
        limpiarAplicacion();
        status.style.color = "#b3261e";
        status.textContent = "Ingresa un código válido.";
        return;
      }

      if (!configuracionLista) {
        status.style.color = "#b3261e";
        status.textContent = "No se pudo cargar la configuración de promociones. Inténtalo más tarde.";
        return;
      }

      var coincidencias = cupones.filter(function (item) {
        return item && String(item.codigo || "").trim().toUpperCase() === codigo;
      });

      if (coincidencias.length !== 1) {
        limpiarAplicacion();
        status.style.color = "#b3261e";
        status.textContent = "El cupón no existe o no está disponible.";
        return;
      }

      try {
        var coupon = coincidencias[0];
        var subtotal = Number(window.sagerSubtotalPedido || 0);
        var now = Date.now();

        if (coupon.activo !== true) throw new Error("Este cupón no está activo.");
        if (coupon.fechaInicio && (!Number.isFinite(new Date(coupon.fechaInicio).getTime()) || now < new Date(coupon.fechaInicio).getTime())) throw new Error("Este cupón todavía no está vigente.");
        if (coupon.fechaFin && (!Number.isFinite(new Date(coupon.fechaFin).getTime()) || now > new Date(coupon.fechaFin).getTime())) throw new Error("Este cupón ya expiró.");
        if (subtotal < Number(coupon.subtotalMinimo || 0)) throw new Error("Tu pedido no alcanza el subtotal mínimo para este cupón.");

        var descuento = coupon.tipo === "porcentaje"
          ? Math.round(subtotal * 100 * Number(coupon.valor) / 100) / 100
          : coupon.tipo === "fijo"
          ? Math.round(Number(coupon.valor) * 100) / 100
          : 0;

        if (coupon.descuentoMaximo !== undefined && coupon.descuentoMaximo !== null) {
          descuento = Math.min(descuento, Number(coupon.descuentoMaximo));
        }
        descuento = Math.min(Math.round(descuento * 100) / 100, subtotal);

        if (!Number.isFinite(descuento) || descuento <= 0) {
          throw new Error("El descuento calculado no es válido.");
        }

        window.sagerCodigoCupon = codigo;
        window.sagerDescuentoCupon = descuento;
        window.sagerSubtotalNetoPedido = Math.round((subtotal - descuento) * 100) / 100;
        document.dispatchEvent(new Event("sager:descuento-actualizado"));

        status.style.color = "#18733b";
        status.textContent = "Cupón aplicado. Ahorras " + dinero(descuento) + ". La disponibilidad final se confirma al registrar el pedido.";
        input.disabled = true;
        button.disabled = true;
        button.textContent = "Cupón aplicado";
      } catch (error) {
        limpiarAplicacion();
        status.style.color = "#b3261e";
        status.textContent = error.message || "No se pudo aplicar el cupón.";
      }
    });
    
    return true;
  }

  function cargarConfiguracion() {
    fetch(CONFIG_URL, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (config) {
        if (!config || config.version !== 1 || !Array.isArray(config.coupons)) {
          throw new Error("Formato de promociones inválido.");
        }
        cupones = config.coupons;
        configuracionLista = true;
        var button = document.getElementById("sager-apply-coupon");
        if (button) button.disabled = false;
      })
      .catch(function (error) {
        console.error("SAGER | No se pudo cargar la configuración de cupones.", error);
        var status = document.getElementById("sager-coupon-status");
        if (status) status.textContent = "Los cupones no están disponibles temporalmente.";
      });
  }

  var intentos = 0;
  function iniciar() {
    if (crearSeccion()) {
      cargarConfiguracion();
      return;
    }
    intentos++;
    if (intentos < 40) setTimeout(iniciar, 250);
  }
  iniciar();

})();


// ==========================================
// 7. MÉTODOS DE PAGO
// ==========================================

(function () {
  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") return;

  function createPaymentSection() {
    const delivery = document.getElementById("sager-delivery-section");

    if (!delivery || document.getElementById("sager-payment-section")) return;

    const section = document.createElement("section");
    section.id = "sager-payment-section";

    section.innerHTML = `
      <h2>Método de pago</h2>
      <p class="sager-payment-intro">
        Selecciona cómo deseas realizar el pago de tu pedido.
      </p>

      <div class="sager-payment-options">
        <label class="sager-payment-option">
          <input type="radio" name="sager-payment-method" value="transferencia" required>
          <span>
            <strong>Transferencia bancaria</strong>
            <small>Realiza la transferencia y adjunta tu comprobante de pago.</small>
          </span>
        </label>

        <label class="sager-payment-option">
          <input type="radio" name="sager-payment-method" value="tarjeta" required>
          <span>
            <strong>Pago con tarjeta</strong>
            <small>Recibirás un enlace de pago de Payphone después de recibir tu pedido.</small>
          </span>
        </label>
      </div>

      <div id="sager-transfer-panel" class="sager-payment-panel" hidden>
        <h3>Selecciona tu banco</h3>

        <select id="sager-bank-select">
          <option value="">Selecciona tu banco</option>
          <option value="guayaquil">Banco Guayaquil</option>
          <option value="pichincha">Banco Pichincha</option>
        </select>

        <div id="sager-bank-guayaquil" class="sager-bank-details" hidden>
          <h4>Banco Guayaquil</h4>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Banco</span>
              <span class="sager-bank-value">Banco Guayaquil</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Banco Guayaquil">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Titular</span>
              <span class="sager-bank-value">Ramos Carrillo Santiago German</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Ramos Carrillo Santiago German">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Tipo de cuenta</span>
              <span class="sager-bank-value">Cuenta de ahorros</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Cuenta de ahorros">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Número de cuenta</span>
              <span class="sager-bank-value">35539748</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="35539748">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Cédula</span>
              <span class="sager-bank-value">1804085379</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="1804085379">Copiar</button>
          </div>
        </div>

        <div id="sager-bank-pichincha" class="sager-bank-details" hidden>
          <h4>Banco Pichincha</h4>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Banco</span>
              <span class="sager-bank-value">Banco Pichincha</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Banco Pichincha">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Titular</span>
              <span class="sager-bank-value">Ramos Carrillo Santiago German</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Ramos Carrillo Santiago German">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Tipo de cuenta</span>
              <span class="sager-bank-value">Cuenta de ahorro transaccional</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="Cuenta de ahorro transaccional">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Número de cuenta</span>
              <span class="sager-bank-value">2214597921</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="2214597921">Copiar</button>
          </div>
          <div class="sager-bank-row">
            <div class="sager-bank-info">
              <span class="sager-bank-label">Cédula</span>
              <span class="sager-bank-value">1804085379</span>
            </div>
            <button type="button" class="sager-copy-button" data-copy="1804085379">Copiar</button>
          </div>
        </div>

        <p class="sager-payment-warning">
          Antes de confirmar la transferencia, verifica que el nombre del beneficiario coincida con el titular indicado por Sager Store.
        </p>

        <label class="sager-receipt-label" for="sager-payment-receipt">
          Adjunta tu comprobante de transferencia
        </label>
        <input
          type="file"
          id="sager-payment-receipt"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        >
        <span id="sager-receipt-name">Formatos permitidos: JPG, PNG y PDF.</span>
      </div>

      <div id="sager-card-panel" class="sager-payment-panel" hidden>
        <div class="sager-card-message">
          Una vez que recibamos tu pedido, nos comunicaremos contigo para enviarte el enlace de pago seguro de Payphone.
        </div>
      </div>
    `;

    delivery.insertAdjacentElement("afterend", section);

    
    // SEGUNDO RESUMEN DEL PEDIDO
    const resumenInferior = document.createElement("section");
    resumenInferior.id = "sager-order-summary-bottom";

    resumenInferior.innerHTML = `
      <div class="sager-summary-card">
        <h2>Resumen de tu pedido</h2>

        <div id="sager-products-bottom"></div>

        <div class="sager-summary-line">
          <span>Subtotal</span>
          <strong id="sager-subtotal-bottom">Por confirmar</strong>
        </div>

        <div class="sager-summary-line" id="sager-discount-row" hidden>
          <span>Descuento promocional</span>
          <strong id="sager-discount-bottom">-$0,00</strong>
        </div>

        <div class="sager-summary-line">
          <span>Subtotal neto</span>
          <strong id="sager-net-subtotal-bottom">Por confirmar</strong>
        </div>

        <div class="sager-summary-line">
          <span>Envío</span>
          <strong id="sager-shipping-cost-bottom">Por confirmar</strong>
        </div>

        <div class="sager-summary-line" id="sager-payphone-fee-row" hidden>
          <span>Recargo por pago con tarjeta (PayPhone 5,75 %)</span>
          <strong id="sager-payphone-fee">Por confirmar</strong>
        </div>

        <div class="sager-summary-total">
          <span>Total de tu pedido</span>
          <strong id="sager-grand-total-bottom">Por confirmar</strong>
        </div>
      </div>
    `;

    section.appendChild(resumenInferior);

    // MANTENER EL RESUMEN ORIGINAL Y EL INFERIOR CON LOS MISMOS IMPORTES.
    function prepararResumenSuperior() {
      const resumen = document.getElementById("sager-order-summary");
      const subtotal = document.getElementById("sager-subtotal");
      const envio = document.getElementById("sager-shipping-cost");
      const total = document.getElementById("sager-grand-total");

      if (!resumen || !subtotal || !envio || !total) return null;

      function crearFila(id, etiqueta, clase) {
        let fila = document.getElementById(id);
        if (fila) return fila;

        fila = document.createElement("div");
        fila.id = id;
        fila.className = clase || "sager-summary-line";

        const texto = document.createElement("span");
        texto.textContent = etiqueta;
        const valor = document.createElement("strong");
        valor.id = id + "-value";

        fila.appendChild(texto);
        fila.appendChild(valor);
        return fila;
      }

      const filaSubtotal = subtotal.closest(".sager-summary-line") || subtotal.parentElement;
      const filaEnvio = envio.closest(".sager-summary-line") || envio.parentElement;
      const filaTotal = total.closest(".sager-summary-total") || total.parentElement;
      if (!filaSubtotal || !filaEnvio || !filaTotal) return null;

      // Aplicar a la tarjeta superior las mismas clases y estructura visual
      // que utiliza el resumen inferior, sin modificar el HTML base.
      filaSubtotal.classList.add("sager-summary-line");
      filaEnvio.classList.add("sager-summary-line");
      filaTotal.classList.add("sager-summary-total");

      const descuento = crearFila(
        "sager-discount-row-top",
        "Descuento promocional"
      );
      const neto = crearFila(
        "sager-net-subtotal-row-top",
        "Subtotal neto"
      );
      const recargo = crearFila(
        "sager-payphone-fee-row-top",
        "Recargo por pago con tarjeta (PayPhone 5,75 %)"
      );

      filaSubtotal.parentElement.insertBefore(descuento, filaEnvio);
      filaEnvio.parentElement.insertBefore(neto, filaEnvio);
      filaTotal.parentElement.insertBefore(recargo, filaTotal);

      const titulo = resumen.querySelector("h2");
      if (titulo) titulo.textContent = "Resumen de tu pedido";

      return {
        subtotal: subtotal,
        descuentoFila: descuento,
        descuento: descuento.querySelector("strong"),
        neto: neto.querySelector("strong"),
        envio: envio,
        recargoFila: recargo,
        recargo: recargo.querySelector("strong"),
        total: total
      };
    }

    const resumenSuperior = prepararResumenSuperior();

    function actualizarResumenSuperior(datos) {
      if (!resumenSuperior) return;

      const formato = datos.formato;
      resumenSuperior.subtotal.textContent = datos.subtotalDisponible
        ? formato.format(datos.subtotal)
        : "Por confirmar";
      resumenSuperior.descuentoFila.hidden = !(datos.descuento > 0);
      resumenSuperior.descuento.textContent = "-" + formato.format(datos.descuento);
      resumenSuperior.neto.textContent = datos.subtotalDisponible
        ? formato.format(datos.subtotalNeto)
        : "Por confirmar";
      resumenSuperior.envio.textContent =
        datos.costoEnvio === null || datos.costoEnvio === undefined
          ? "Por confirmar"
          : formato.format(Number(datos.costoEnvio));

      resumenSuperior.recargoFila.hidden = !datos.esTarjeta;

      if (
        !datos.subtotalDisponible ||
        datos.costoEnvio === null ||
        datos.costoEnvio === undefined ||
        datos.totalBase === null ||
        datos.totalBase === undefined
      ) {
        resumenSuperior.recargo.textContent = "Por confirmar";
        resumenSuperior.total.textContent = "Por confirmar";
        return;
      }

      const base = Number(datos.totalBase);
      if (datos.esTarjeta) {
        const recargo = Math.round(base * 0.0575 * 100) / 100;
        resumenSuperior.recargo.textContent = formato.format(recargo);
        resumenSuperior.total.textContent = formato.format(base + recargo);
      } else {
        resumenSuperior.total.textContent = formato.format(base);
      }
    }

    
    const transferPanel = section.querySelector("#sager-transfer-panel");
    const cardPanel = section.querySelector("#sager-card-panel");
    const bankSelect = section.querySelector("#sager-bank-select");
    const receiptInput = section.querySelector("#sager-payment-receipt");
    const receiptName = section.querySelector("#sager-receipt-name");


    // ACTUALIZAR SEGUNDO RESUMEN DEL PEDIDO
    function actualizarResumenInferior() {
      const contenedor = resumenInferior.querySelector("#sager-products-bottom");
      const subtotalElemento = resumenInferior.querySelector("#sager-subtotal-bottom");
      const descuentoFila = resumenInferior.querySelector("#sager-discount-row");
      const descuentoElemento = resumenInferior.querySelector("#sager-discount-bottom");
      const subtotalNetoElemento = resumenInferior.querySelector("#sager-net-subtotal-bottom");
      const envioElemento = resumenInferior.querySelector("#sager-shipping-cost-bottom");
      const recargoFila = resumenInferior.querySelector("#sager-payphone-fee-row");
      const recargoElemento = resumenInferior.querySelector("#sager-payphone-fee");
      const totalElemento = resumenInferior.querySelector("#sager-grand-total-bottom");

      const moneda = window.sagerMonedaPedido || "USD";
const subtotalDisponible =
  window.sagerSubtotalPedido !== undefined &&
  window.sagerSubtotalPedido !== null;

const subtotal = subtotalDisponible
  ? Number(window.sagerSubtotalPedido)
  : null;
      const descuento = Number(window.sagerDescuentoCupon || 0);
      const subtotalNeto = subtotalDisponible
        ? Number(window.sagerSubtotalNetoPedido ?? subtotal)
        : null;

      const costoEnvio = window.sagerCostoEnvio;
const totalBase = window.sagerTotalPedido;

      const formato = new Intl.NumberFormat("es-EC", {
        style: "currency",
        currency: moneda
      });

      contenedor.replaceChildren();

      const carrito = window.LS && window.LS.cart;
      const productos = carrito && Array.isArray(carrito.items)
        ? carrito.items
        : [];

      productos.forEach(function (producto) {
        const fila = document.createElement("div");
        fila.className = "sager-product";

        const informacion = document.createElement("div");
        informacion.className = "sager-product-info";

        const nombre = document.createElement("a");
        nombre.className = "sager-product-name";
        nombre.textContent = producto.name || "Producto LEGO";

        if (producto.url) {
          try {
            const url = new URL(producto.url, window.location.origin);
            if (url.origin === window.location.origin) {
              nombre.href = url.href;
            }
          } catch (e) {}
        }

        informacion.appendChild(nombre);

        if (producto.short_variant_name) {
          const variante = document.createElement("div");
          variante.className = "sager-product-detail";
          variante.textContent = producto.short_variant_name;
          informacion.appendChild(variante);
        }

        const cantidad = document.createElement("div");
        cantidad.className = "sager-product-detail";
        cantidad.textContent = "Cantidad: " + Number(producto.quantity || 0);
        informacion.appendChild(cantidad);

        const precio = document.createElement("div");
        precio.className = "sager-product-price";

        precio.textContent = formato.format(
          Number(producto.unit_price || 0) *
          Number(producto.quantity || 0) / 100
        );

        fila.appendChild(informacion);
        fila.appendChild(precio);
        contenedor.appendChild(fila);
      });

      subtotalElemento.textContent = subtotalDisponible
        ? formato.format(subtotal)
        : "Por confirmar";
      descuentoFila.hidden = !(descuento > 0);
      descuentoElemento.textContent = "-" + formato.format(descuento);
      subtotalNetoElemento.textContent = subtotalDisponible
        ? formato.format(subtotalNeto)
        : "Por confirmar";

      envioElemento.textContent =
        costoEnvio === null || costoEnvio === undefined
          ? "Por confirmar"
          : formato.format(Number(costoEnvio));

      const metodoPago = section.querySelector(
        'input[name="sager-payment-method"]:checked'
      );

      const esTarjeta = metodoPago && metodoPago.value === "tarjeta";

      actualizarResumenSuperior({
        formato: formato,
        subtotalDisponible: subtotalDisponible,
        subtotal: subtotal,
        descuento: descuento,
        subtotalNeto: subtotalNeto,
        costoEnvio: costoEnvio,
        totalBase: totalBase,
        esTarjeta: !!esTarjeta
      });

      recargoFila.hidden = !esTarjeta;

      if (
  !subtotalDisponible ||
  costoEnvio === null ||
  costoEnvio === undefined ||
  totalBase === null ||
  totalBase === undefined
) {
        recargoElemento.textContent = "Por confirmar";
        totalElemento.textContent = "Por confirmar";
        return;
      }

      const total = Number(totalBase);

      if (esTarjeta) {
        const recargo = Math.round(total * 0.0575 * 100) / 100;

        recargoElemento.textContent = formato.format(recargo);
        totalElemento.textContent = formato.format(total + recargo);
      } else {
        totalElemento.textContent = formato.format(total);
      }
    }

    document.addEventListener(
      "sager:subtotal-actualizado",
      actualizarResumenInferior
    );

    document.addEventListener(
      "sager:total-actualizado",
      actualizarResumenInferior
    );

    document.addEventListener(
      "sager:descuento-actualizado",
      actualizarResumenInferior
    );

    actualizarResumenInferior();

    
    section.querySelectorAll('input[name="sager-payment-method"]').forEach(radio => {
      radio.addEventListener("change", function () {
        const isTransfer = this.value === "transferencia";

        transferPanel.hidden = !isTransfer;
        cardPanel.hidden = isTransfer;

        actualizarResumenInferior();
        
        bankSelect.required = isTransfer;
        receiptInput.required = isTransfer;

        if (!isTransfer) {
          bankSelect.value = "";
          section.querySelector("#sager-bank-guayaquil").hidden = true;
          section.querySelector("#sager-bank-pichincha").hidden = true;
          receiptInput.value = "";
          receiptName.textContent = "Formatos permitidos: JPG, PNG y PDF.";
        }
      });
    });

    bankSelect.addEventListener("change", function () {
      section.querySelector("#sager-bank-guayaquil").hidden = this.value !== "guayaquil";
      section.querySelector("#sager-bank-pichincha").hidden = this.value !== "pichincha";
    });

    receiptInput.addEventListener("change", function () {
      const file = this.files && this.files[0];

      if (!file) {
        receiptName.textContent = "Formatos permitidos: JPG, PNG y PDF.";
        return;
      }

      const allowed = [
        "image/jpeg",
        "image/png",
        "application/pdf"
      ];

      if (!allowed.includes(file.type)) {
        this.value = "";
        receiptName.textContent = "Formato no permitido. Selecciona un archivo JPG, PNG o PDF.";
        return;
      }

      receiptName.textContent = "Archivo seleccionado: " + file.name;
    });

    section.querySelectorAll(".sager-copy-button").forEach(button => {
      button.addEventListener("click", async function () {
        const value = this.dataset.copy;
        const originalText = "Copiar";

        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(value);
          } else {
            const temporary = document.createElement("textarea");
            temporary.value = value;
            temporary.style.position = "fixed";
            temporary.style.opacity = "0";
            document.body.appendChild(temporary);
            temporary.select();

            const copied = document.execCommand("copy");
            temporary.remove();

            if (!copied) throw new Error("No se pudo copiar");
          }

          this.textContent = "¡Copiado!";
          setTimeout(() => {
            this.textContent = originalText;
          }, 1500);

        } catch (error) {
          this.textContent = "No se pudo copiar";
          setTimeout(() => {
            this.textContent = originalText;
          }, 1800);
        }
      });
    });
  }

  const observer = new MutationObserver(createPaymentSection);

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  createPaymentSection();

})();

// ==========================================
// 7. CORRECCIÓN DE MODALIDADES DE ENTREGA
// ==========================================

(function () {
  "use strict";

  if (
    window.location.pathname.replace(/\/+$/, "") !==
    "/finalizar-pedido"
  ) return;

  function configurarEntrega() {
    var section = document.getElementById("sager-delivery-section");

    if (!section || section.dataset.sagerFixReady === "true") {
      return false;
    }

    var domicilio = section.querySelector("#sager-home-fields");
    var agencia = section.querySelector("#sager-agency-fields");
    var retiro = section.querySelector("#sager-local-pickup");
    var precio = section.querySelector("#sager-delivery-cost");
    var precioContenedor = section.querySelector(".sager-delivery-price");
    var opciones = section.querySelector(".sager-delivery-options");

    if (!domicilio || !agencia || !retiro || !precio ||
        !precioContenedor || !opciones) {
      return false;
    }

    section.dataset.sagerFixReady = "true";

    // Identificar los campos opcionales de retiro en agencia.
    ["sager-agency-name", "sager-agency-address", "sager-locality", "sager-agency-locality"].forEach(function (id) {
      var campo = section.querySelector("#" + id);

      if (campo) {
        campo.required = false;

        var label = section.querySelector('label[for="' + id + '"]');

        if (label && !label.textContent.includes("opcional")) {
          label.textContent += " (opcional)";
        }
      }
    });

    // Aviso visible para todas las modalidades con costo.
    var nota = document.createElement("p");
    nota.id = "sager-delivery-cost-note";
    nota.textContent =
      "La tarifa de envío incluye flete, embalaje y seguro del paquete. Para Galápagos, el envío está sujeto a disponibilidad de vuelos.";

    precioContenedor.insertAdjacentElement("afterend", nota);

    function actualizarEntrega() {
      var seleccionado = section.querySelector(
        'input[name="sager-delivery-method"]:checked'
      );

      var modalidad = seleccionado ? seleccionado.value : "domicilio";

      domicilio.hidden = modalidad !== "domicilio";
      agencia.hidden = modalidad !== "agencia";
      retiro.hidden = modalidad !== "latacunga";

      // Los campos de domicilio solo son obligatorios al elegir domicilio.
      domicilio.querySelectorAll("select, input").forEach(function (campo) {
        campo.required =
          modalidad === "domicilio" &&
          campo.id !== "sager-address-reference" &&
          campo.id !== "sager-locality" &&
          !(campo.id === "sager-home-carrier" && campo.parentElement.hidden);
      });

      // En agencia: transportista y ubicación obligatorios.
      // Nombre y dirección de sucursal son opcionales.
      agencia.querySelectorAll("select, input").forEach(function (campo) {
        campo.required =
          modalidad === "agencia" &&
          !["sager-agency-name", "sager-agency-address", "sager-agency-locality"].includes(campo.id);
      });

      nota.hidden = modalidad === "latacunga";
    }

    opciones.addEventListener("change", actualizarEntrega);
    actualizarEntrega();

    console.log("SAGER | Corrección de modalidades de entrega aplicada.");
    return true;
  }

  if (configurarEntrega()) return;

  var observador = new MutationObserver(function () {
    if (configurarEntrega()) {
      observador.disconnect();
    }
  });

  observador.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

})();


// ==========================================
// 8. VERIFICACIÓN DE SEGURIDAD TURNSTILE
// ==========================================

(function () {
  var SITE_KEY = "0x4AAAAAAF4NzOkuPPhDk60_";

  function instalarTurnstile() {
    var payment = document.getElementById("sager-payment-section");

    if (!payment || document.getElementById("sager-turnstile-container")) {
      return;
    }

    var section = document.createElement("div");
    section.id = "sager-turnstile-container";
    section.style.cssText =
      "margin-top:24px;padding:18px 0;border-top:1px solid #444;";

    var title = document.createElement("h3");
    title.textContent = "Verificación de seguridad";
    title.style.cssText = "color:#222;margin-bottom:12px";

    var description = document.createElement("p");
    description.textContent =
      "Completa esta verificación para continuar con tu pedido.";
    description.style.cssText = "color:#666;margin-bottom:14px";

    var widget = document.createElement("div");
    widget.className = "cf-turnstile";
    widget.setAttribute("data-sitekey", SITE_KEY);
    widget.setAttribute("data-action", "sager_checkout");
    widget.setAttribute("data-theme", "dark");
    widget.setAttribute("data-language", "es");

    section.appendChild(title);
    section.appendChild(description);
    section.appendChild(widget);

    payment.appendChild(section);

    if (!document.getElementById("sager-turnstile-script")) {
      var script = document.createElement("script");
      script.id = "sager-turnstile-script";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }

  instalarTurnstile();

  var observer = new MutationObserver(instalarTurnstile);

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

})();


// ==========================================
// 9. REGISTRO DEL PEDIDO
// ==========================================

(function () {
  const API = "https://sager-pedidos-api.santy25820.workers.dev/";
  const REQUEST_KEY = "sager_checkout_request_id";

  const $ = id => document.getElementById(id);
  const val = id => $(id)?.value?.trim() || "";

  const radio = n =>
    document.querySelector('input[name="' + n + '"]:checked')?.value || "";

  const msg = document.createElement("p");

  function instalarBoton() {
    const zona = $("sager-turnstile-container");

    if (!zona || $("sager-submit-order")) return;

    const btn = document.createElement("button");
    btn.id = "sager-submit-order";
    btn.type = "button";
    btn.textContent = "Finalizar pedido";

    btn.style.cssText =
      "display:block;width:100%;padding:16px;margin-top:20px;background:#fff;color:#000;border:0;border-radius:5px;font-weight:bold;cursor:pointer";

    msg.style.cssText = "color:#424242;margin-top:12px";

    zona.append(btn, msg);

    btn.onclick = async () => {
      if (btn.disabled) return;

      btn.disabled = true;
      btn.textContent = "Preparando pedido...";

      msg.style.color = "#424242";

      try {
        const nombre = val("sager-fullname");
        const cedula = val("sager-id");
        const telefono = val("sager-phone");
        const correo = val("sager-email");

        const metodoPago = radio("sager-payment-method");
        const modalidadEntrega = radio("sager-delivery-method");

        if (
          !nombre ||
          !cedula ||
          !telefono ||
          !correo ||
          !metodoPago ||
          !modalidadEntrega
        ) {
          throw Error("Completa todos los datos obligatorios.");
        }

        const subtotal = Number(window.sagerSubtotalPedido);
        const descuentoCupon = Number(window.sagerDescuentoCupon || 0);
        const subtotalNeto = Number(window.sagerSubtotalNetoPedido ?? subtotal);
        const codigoCupon = String(window.sagerCodigoCupon || "");
        const codigoCreador = String(window.sagerCodigoCreador || "");
        const costoEnvio = Number(window.sagerCostoEnvio);
        const totalBase = Number(window.sagerTotalPedido);

        if (
          !Number.isFinite(subtotal) ||
          !Number.isFinite(costoEnvio) ||
          !Number.isFinite(totalBase) ||
          subtotal < 0 ||
          descuentoCupon < 0 ||
          subtotalNeto < 0 ||
          Math.round((subtotal - descuentoCupon) * 100) !== Math.round(subtotalNeto * 100) ||
          costoEnvio < 0 ||
          Math.round((subtotalNeto + costoEnvio) * 100) !==
            Math.round(totalBase * 100)
        ) {
          throw Error(
            "No pudimos calcular el total del pedido. Recarga la página."
          );
        }

        // PayPhone cobra un recargo del 5,75 % sobre subtotal + envío.
        // Se calcula en centavos para evitar errores de precisión.
        const recargoPayphone = metodoPago === "tarjeta"
          ? Math.round(Math.round(totalBase * 100) * 0.0575) / 100
          : 0;

        const total = Number(
          (totalBase + recargoPayphone).toFixed(2)
        );

        const productos = (window.LS?.cart?.items || []).map(p => ({
          id: p.id,
          nombre: p.name,
          cantidad: p.quantity,
          precio: Number(p.unit_price) / 100,
          url: p.url
        }));

        if (!productos.length) {
          throw Error("Tu carrito está vacío.");
        }

        const banco = val("sager-bank-select");
        let comprobante = null;

        if (metodoPago === "transferencia") {
          const archivo = $("sager-payment-receipt")?.files?.[0];

          if (!banco || !archivo) {
            throw Error("Selecciona el banco y adjunta el comprobante.");
          }

          if (archivo.size > 7 * 1024 * 1024) {
            throw Error("El comprobante no puede superar 7 MB.");
          }

          comprobante = await new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve({
              fileName: archivo.name,
              mimeType: archivo.type,
              base64: String(reader.result).split(",")[1]
            });

            reader.onerror = () =>
              reject(Error("No se pudo leer el comprobante."));

            reader.readAsDataURL(archivo);
          });
        }

        const token = window.turnstile?.getResponse();

        if (!token) {
          throw Error("Completa la verificación de seguridad.");
        }

        const modalidad = modalidadEntrega;

        const campos = modalidad === "domicilio"
          ? [
              "sager-home-carrier",
              "sager-province",
              "sager-canton",
              "sager-locality",
              "sager-address",
              "sager-address-reference"
            ]
          : modalidad === "agencia"
          ? [
              "sager-carrier",
              "sager-agency-province",
              "sager-agency-canton",
              "sager-agency-locality",
              "sager-agency-name",
              "sager-agency-address"
            ]
          : [];

        const direccionEntrega = campos.map(id => {
          const e = $(id);

          return e && e.value.trim()
            ? e.previousElementSibling?.textContent?.trim() +
                ": " +
                e.value.trim()
            : "";
        }).filter(Boolean).join("\n") ||
          (modalidad === "latacunga" ? "Retiro en La Fornace" : "");

        if (campos.some(id => {
          const campo = $(id);
          return campo && campo.required && !val(id);
        })) {
          throw Error("Completa los datos de entrega.");
        }

        // Cada compra nueva recibe un ID propio. Si hubo un fallo de
        // comunicación, se conserva el ID pendiente para reintentar sin duplicar.
        const requestId =
          sessionStorage.getItem(REQUEST_KEY) || crypto.randomUUID();

        sessionStorage.setItem(REQUEST_KEY, requestId);

        const pedido = {
          requestId: requestId,
          nombre,
          cedula,
          telefono,
          correo,
          fechaNacimiento: val("sager-birthdate"),
          productos,
          subtotal,
          codigoCupon,
          codigoCreador,
          descuentoCupon,
          subtotalNeto,
          costoEnvio,
          totalBase,
          recargoPayphone,
          total,
          metodoPago,
          banco,
          comprobante,
          modalidadEntrega,
          direccionEntrega,
          turnstileToken: token
        };

        btn.textContent = "Registrando pedido...";
        msg.style.color = "#424242";
        msg.textContent =
        "Estamos registrando tu pedido. No cierres esta página.";

        let r, d;

        try {
          r = await fetch(API, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(pedido)
          });

          d = await r.json();

                } catch (e) {
          window.turnstile?.reset();

          btn.disabled = false;
          btn.textContent = "Finalizar pedido";

          msg.style.color = "#c62828";

          msg.textContent =
            "No pudimos confirmar la respuesta del servidor. Puedes volver a intentarlo; comprobaremos si tu pedido ya fue registrado antes de crear uno nuevo.";

          return;
        }

        if (!r.ok || !d.success) {
          window.turnstile?.reset();

          throw Error(
            d.message || "No se pudo registrar el pedido."
          );
        }

        btn.textContent = "Pedido registrado correctamente";

        sessionStorage.removeItem(REQUEST_KEY);

        msg.style.color = "#2e7d32";

        msg.textContent =
          "¡Gracias por comprar en Sager Store! Tu número de pedido es " +
          d.orderNumber +
          ". Te enviaremos una notificación a tu correo electrónico con la información de tu pedido. Si no la encuentras en tu bandeja de entrada, recuerda revisar también la carpeta de spam o correo no deseado.";

        btn.style.cursor = "default";

      } catch (e) {
        msg.style.color = "#c62828";
        msg.textContent = e.message;
        btn.disabled = false;
        btn.textContent = "Finalizar pedido";

        console.error("SAGER | Error:", e);
      }
    };
  }

  instalarBoton();

  new MutationObserver(instalarBoton).observe(document.body, {
    childList: true,
    subtree: true
  });

})();


// ==========================================
// 10. AVISO Y COTIZACIÓN PARA ENVÍOS A GALÁPAGOS
// ==========================================

(function () {
  "use strict";

  if (window.location.pathname.replace(/\/+$/, "") !== "/finalizar-pedido") {
    return;
  }

  var WHATSAPP_URL = "https://wa.me/593984441100";
  var aviso = null;

  function obtenerCampo(id) {
    var campo = document.getElementById(id);
    return campo ? String(campo.value || "").trim() : "";
  }

  function obtenerMoneda() {
    return window.sagerMonedaPedido ||
      (window.LS && window.LS.currency && window.LS.currency.code) ||
      "USD";
  }

  function formatoDinero(valor) {
    return new Intl.NumberFormat("es-EC", {
      style: "currency",
      currency: obtenerMoneda()
    }).format(valor);
  }

  function construirMensajeCotizacion() {
    var carrito = window.LS && window.LS.cart;
    var productos = carrito && Array.isArray(carrito.items)
      ? carrito.items
      : [];

    var subtotal = Number(window.sagerSubtotalPedido);
    if (!isFinite(subtotal) && carrito) {
      subtotal = Number(carrito.subtotal || 0) / 100;
    }

    var lineasProductos = productos.map(function (producto) {
      var cantidad = Number(producto.quantity || 0);
      var nombre = producto.name || "Producto LEGO";
      var variante = producto.short_variant_name
        ? " (" + producto.short_variant_name + ")"
        : "";

      return "• " + nombre + variante + " — " + cantidad + (cantidad === 1 ? " unidad" : " unidades");
    });

    var mensaje = [
      "Hola, Sager Store. Quisiera consultar el costo de envío de mi pedido.",
      "",
      "Productos:",
      lineasProductos.length
        ? lineasProductos.join("\n")
        : "No se pudieron recuperar los productos del carrito.",
      "",
      "Subtotal: " +
        formatoDinero(isFinite(subtotal) ? subtotal : 0),
      "",
      "Ciudad de destino: [Escribe aquí tu ciudad]",
      "",
      "Quisiera conocer el costo total del envío antes de realizar el pago.",
      "",
      "¡Muchas gracias!"
    ];

    return mensaje.join("\n");
  }

  function crearAviso(customer) {
    aviso = document.getElementById("sager-high-order-notice");

    if (!aviso) {
      aviso = document.createElement("section");
      aviso.id = "sager-high-order-notice";
    }

    aviso.replaceChildren();

    var titulo = document.createElement("h2");
    titulo.textContent = "Importante: envíos a Galápagos";

    var parrafoTarifa = document.createElement("p");
    parrafoTarifa.textContent =
      "Para pedidos con destino a Galápagos y un subtotal superior a $100, el costo de envío se confirma mediante una cotización individual.";

    var parrafoPago = document.createElement("p");
    parrafoPago.textContent =
      "Antes de finalizar tu pedido, contáctanos por WhatsApp para confirmar el costo de envío aplicable a tu destino.";

    var parrafoCotizacion = document.createElement("p");
    parrafoCotizacion.textContent =
      "El mensaje incluirá los productos y sus cantidades. Solo tendrás que indicar tu ciudad de destino para que podamos revisar el envío.";

    var parrafoIncluye = document.createElement("p");
    parrafoIncluye.textContent =
      "Los valores incluyen flete, embalaje y seguro.";

    var enlace = document.createElement("a");
    enlace.href = WHATSAPP_URL;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = "Solicitar cotización por WhatsApp";
    enlace.style.cssText =
      "display:inline-block;background:#111;color:#fff;padding:12px 18px;border-radius:5px;text-decoration:none;font-weight:bold;";

    enlace.addEventListener("click", function () {
      this.href = WHATSAPP_URL + "?text=" +
        encodeURIComponent(construirMensajeCotizacion());
    });

    var contenedorEnlace = document.createElement("p");
    contenedorEnlace.style.marginTop = "16px";
    contenedorEnlace.appendChild(enlace);

    aviso.append(
      titulo,
      parrafoTarifa,
      parrafoPago,
      parrafoCotizacion,
      parrafoIncluye,
      contenedorEnlace
    );

    if (!aviso.isConnected) {
      customer.parentNode.insertBefore(aviso, customer);
    }
  }

  function actualizar() {
    var customer = document.getElementById("sager-customer-section");
    if (!customer) return;

    if (!aviso || !aviso.isConnected) {
      crearAviso(customer);
    }

    var subtotal = Number(window.sagerSubtotalPedido);
    var modalidad = document.querySelector(
      'input[name="sager-delivery-method"]:checked'
    )?.value || "domicilio";
    var provinciaDestino = modalidad === "agencia"
      ? obtenerCampo("sager-agency-province")
      : obtenerCampo("sager-province");

    // El aviso de cotización solo corresponde a envíos a domicilio
    // o a agencia; el retiro gratuito en La Fornace no requiere envío.
    if (
      modalidad === "latacunga" ||
      !isFinite(subtotal) ||
      subtotal <= 100 ||
      provinciaDestino !== "Galápagos"
    ) {
      aviso.style.display = "none";
      return;
    }

    aviso.style.display = "block";
  }

  document.addEventListener("sager:subtotal-actualizado", actualizar);
  document.addEventListener("change", function (event) {
    if (
      event.target &&
      (event.target.id === "sager-province" ||
       event.target.id === "sager-agency-province" ||
       event.target.name === "sager-delivery-method")
    ) {
      actualizar();
    }
  });

  var observador = new MutationObserver(function () {
    if (document.getElementById("sager-customer-section")) {
      actualizar();
      observador.disconnect();
    }
  });

  observador.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  actualizar();

})();

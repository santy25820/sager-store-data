(function () {
  "use strict";

  if (window.__SAGER_CREATORS_PAGE__) return;
  window.__SAGER_CREATORS_PAGE__ = true;

  function init() {
    var content = document.querySelector(".user-content");
    if (!content || document.getElementById("sager-creators-page")) return;

    document.querySelectorAll("h1").forEach(function (heading) {
      if (content.contains(heading)) return;
      if ((heading.textContent || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("es") === "programa de creadores") {
        heading.remove();
      }
    });

    content.innerHTML = `
      <main id="sager-creators-page">
        <section class="sager-creators__hero" aria-labelledby="sager-creators-title">
          <div class="sager-creators__copy">
            <p class="sager-creators__eyebrow">Sager Store Ecuador · Comunidad</p>
            <h1 id="sager-creators-title">Tu creatividad también puede construir comunidad.</h1>
            <p class="sager-creators__lead">Comparte tu pasión por LEGO, conecta con nuevos fans y transforma tu creatividad en oportunidades. En Sager Store creemos en las colaboraciones con resultados reales y beneficios para ambas partes.</p>
            <a class="sager-creators__link" href="#sager-creators-rules">Conoce el programa <span aria-hidden="true">↓</span></a>
          </div>
          <div class="sager-creators__art" aria-hidden="true">
            <div class="sager-creators__brick"><span class="sager-creators__lego-icon"></span></div>
            <span class="sager-creators__art-label">CREA · COMPARTE · CONSTRUYE</span>
          </div>
        </section>

        <section class="sager-creators__intro" aria-label="Beneficios del programa">
          <article class="sager-creators__panel">
            <p class="sager-creators__panel-kicker">CRECE CON TU COMUNIDAD</p>
            <h2>Tu contenido puede generar oportunidades.</h2>
            <p>Obtén un código personal, recibe comisiones por las ventas que generes y accede a colaboraciones con productos LEGO según tu rendimiento.</p>
          </article>
          <article class="sager-creators__panel sager-creators__panel--highlight">
            <p class="sager-creators__panel-kicker">UNA COLABORACIÓN CON PROPÓSITO</p>
            <h2>Resultados que benefician a todos.</h2>
            <p>Buscamos relaciones transparentes y medibles: Sager Store gana visibilidad y nuevos clientes, y tú recibes reconocimiento por tu trabajo.</p>
          </article>
        </section>

        <section class="sager-creators__section" id="sager-creators-rules" aria-labelledby="sager-creators-rules-title">
          <div class="sager-creators__section-heading">
            <p class="sager-creators__panel-kicker">CONOCE LAS CONDICIONES</p>
            <h2 id="sager-creators-rules-title">Reglamento del Programa de Creadores</h2>
            <p>Estas son las condiciones generales para participar, generar comisiones y acceder a colaboraciones.</p>
          </div>

          <div class="sager-creators__rules-grid">
            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">01</span>
              <h3>Requisitos para participar</h3>
              <p>Solo necesitas cumplir el mínimo de seguidores en al menos una de tus redes; no es necesario tener todas estas cuentas. La cuenta que presentes debe ser pública, activa y contar con seguidores e interacciones auténticas. Los mínimos son:</p>
              <ul>
                <li>TikTok: 3.000 seguidores.</li>
                <li>Instagram: 1.000 seguidores.</li>
                <li>Facebook: 1.000 seguidores.</li>
                <li>YouTube: 500 suscriptores.</li>
              </ul>
              <p>Se podrán evaluar otras redes aptas para colaboraciones comerciales. El contenido debe ser original y relacionado con LEGO o temáticas afines. Cumplir los requisitos no garantiza la aceptación.</p>
            </article>

            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">02</span>
              <h3>Beneficios y código personal</h3>
              <p>Cada creador aceptado recibirá un código único para identificar sus ventas. Podrá proponer el nombre del código, sujeto a disponibilidad y aprobación de Sager Store.</p>
              <ul>
                <li>Comisión del 1% por ventas válidamente atribuidas.</li>
                <li>Posibilidad de aparecer en canales oficiales.</li>
                <li>Información sobre novedades y lanzamientos.</li>
                <li>Oportunidad de solicitar productos gratuitos por rendimiento.</li>
              </ul>
              <p>El código identifica ventas y no aplica automáticamente un descuento al comprador.</p>
            </article>

            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">03</span>
              <h3>Comisiones y pagos</h3>
              <p>La comisión será del 1% sobre el subtotal neto de productos después de descuentos promocionales. No incluye envío ni comisiones de pago.</p>
              <p>Solo cuentan pedidos atribuidos al código, pagados y no reembolsados. Cada pedido admite un solo código de creador. Si el cliente no lo introduce al comprar, no se atribuirá posteriormente.</p>
              <p>El saldo mínimo para solicitar un pago es de $10. Las solicitudes se reciben durante el mes y se procesan durante los primeros diez días hábiles del mes siguiente. Los saldos menores se acumulan.</p>
            </article>

            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">04</span>
              <h3>Actividad y publicaciones</h3>
              <p>Se requiere al menos una publicación semanal en las redes del creador y dos contenidos mensuales específicos de Sager Store. Las publicaciones de Sager Store también cuentan para la actividad semanal.</p>
              <p>El contenido debe ser original, honesto y respetuoso. Las publicaciones promocionales deberán permanecer disponibles al menos 90 días e incluir el código cuando corresponda.</p>
            </article>

            <article class="sager-creators__rule sager-creators__rule--wide">
              <span class="sager-creators__rule-number">05</span>
              <h3>Colaboraciones y productos gratuitos</h3>
              <p>Las recompensas son reconocimientos adicionales por rendimiento, no beneficios garantizados. Se calculan sobre ventas atribuidas válidas de los últimos 90 días.</p>
              <div class="sager-creators__table-wrap">
                <table class="sager-creators__table">
                  <thead><tr><th>Precio del producto en Sager Store</th><th>Ventas atribuidas requeridas</th></tr></thead>
                  <tbody>
                    <tr><td>$8–$30</td><td>$500</td></tr>
                    <tr><td>Más de $30–$50</td><td>$750</td></tr>
                    <tr><td>Más de $50–$100</td><td>$1.500</td></tr>
                    <tr><td>Más de $100–$150</td><td>$2.500</td></tr>
                    <tr><td>Más de $150–$200</td><td>$3.500</td></tr>
                  </tbody>
                </table>
              </div>
              <ul>
                <li>Producto mínimo: $8; límite ordinario: $100; límite excepcional: $200.</li>
                <li>El creador podrá elegir cualquier producto del catálogo dentro del presupuesto aprobado.</li>
                <li>La aprobación depende de disponibilidad, costo real y rentabilidad. Sager Store cubre el envío nacional estándar.</li>
                <li>Solo puede existir una colaboración gratuita pendiente a la vez.</li>
                <li>El contenido deberá publicarse dentro de los 30 días posteriores a la recepción y permanecer disponible al menos 90 días.</li>
                <li>El creador deberá mostrar el producto, mencionar Sager Store, incluir su código e identificar transparentemente la colaboración.</li>
                <li>Se deberá registrar el enlace de la publicación como evidencia en el portal.</li>
              </ul>
            </article>

            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">06</span>
              <h3>Evaluación y permanencia</h3>
              <p>Sager Store realizará evaluaciones trimestrales considerando actividad, publicaciones, ventas, calidad del contenido, colaboraciones y conducta.</p>
              <p>Los incumplimientos ordinarios podrán generar hasta tres oportunidades: primera advertencia, segunda advertencia y posible suspensión o expulsión. Las advertencias permanecen en el historial. El fraude o una falta grave podrá causar expulsión inmediata.</p>
            </article>

            <article class="sager-creators__rule">
              <span class="sager-creators__rule-number">07</span>
              <h3>Edad y responsabilidad</h3>
              <p>Los mayores de 18 años podrán postular directamente. Los menores necesitarán autorización expresa de su representante legal, quien deberá aceptar las condiciones y acompañar las colaboraciones.</p>
              <p>Las comisiones de menores se transferirán a una cuenta bancaria de su representante legal.</p>
            </article>

            <article class="sager-creators__rule sager-creators__rule--wide">
              <span class="sager-creators__rule-number">08</span>
              <h3>Portal, datos y comunicaciones</h3>
              <p>Los creadores aceptados tendrán acceso a un portal individual para consultar ventas, comisiones, pagos, metas, colaboraciones y logros. Cada participante podrá consultar únicamente su propia información.</p>
              <p>Las acciones importantes del programa generarán notificaciones por correo para el creador o para Sager Store, según corresponda. Los datos personales y bancarios se tratarán con acceso restringido.</p>
            </article>
          </div>
        </section>

        <section class="sager-creators__documents" aria-labelledby="sager-creators-documents-title">
          <div>
            <p class="sager-creators__panel-kicker">INFORMACIÓN Y TRANSPARENCIA</p>
            <h2 id="sager-creators-documents-title">Documentos del programa</h2>
            <p>Consulta las condiciones de participación y cómo se tratará tu información.</p>
          </div>
          <div class="sager-creators__document-actions">
            <button type="button" class="sager-creators__document-button" data-sager-document="terms">
              <span class="sager-creators__document-icon" aria-hidden="true">§</span>
              <span><strong>Términos y condiciones</strong><small>Reglas de participación y colaboración</small></span>
              <span class="sager-creators__document-arrow" aria-hidden="true">↗</span>
            </button>
            <button type="button" class="sager-creators__document-button" data-sager-document="privacy">
              <span class="sager-creators__document-icon" aria-hidden="true">◈</span>
              <span><strong>Política de privacidad</strong><small>Uso y protección de tus datos</small></span>
              <span class="sager-creators__document-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </section>

        <section class="sager-creators__application" id="sager-creators-application" aria-labelledby="sager-creators-application-title">
          <div class="sager-creators__section-heading">
            <p class="sager-creators__panel-kicker">DA EL SIGUIENTE PASO</p>
            <h2 id="sager-creators-application-title">Formulario de postulación</h2>
            <p>Comparte tu información y cuéntanos sobre tu comunidad y el contenido que creas.</p>
          </div>
          <form class="sager-creators__form" id="sager-creators-form">
            <div class="sager-creators__form-note" id="sager-creators-form-note"><strong>Vista previa del formulario.</strong> Las postulaciones todavía no están habilitadas.</div>
            <fieldset class="sager-creators__form-group">
              <legend><span>01</span> Tus datos</legend>
              <div class="sager-creators__form-grid">
                <label>Nombre completo<input type="text" name="fullName" autocomplete="name" placeholder="Como aparece en tu documento"></label>
                <label>Fecha de nacimiento<input type="date" name="birthDate" autocomplete="bday"></label>
                <label>Correo electrónico<input type="email" name="email" autocomplete="email" placeholder="tu@correo.com"></label>
                <label>País de residencia<input type="text" name="country" autocomplete="country-name" placeholder="Ej. Ecuador"></label>
              </div>
            </fieldset>
            <fieldset class="sager-creators__form-group">
              <legend><span>02</span> Tus redes sociales</legend>
              <p class="sager-creators__form-help">Registra al menos una cuenta. Solo necesitas cumplir el mínimo de seguidores en una de tus redes; puedes agregar otras si quieres compartir más de un perfil.</p>
              <div class="sager-creators__social-list" id="sager-creators-social-list">
                <div class="sager-creators__social-card" data-social-card>
                  <div class="sager-creators__social-card-head"><strong>Red social 1</strong><button type="button" class="sager-creators__remove-social" data-remove-social hidden>Eliminar</button></div>
                  <div class="sager-creators__form-grid">
                    <label>Plataforma<select name="socialPlatform"><option value="">Selecciona una red</option><option>TikTok</option><option>Instagram</option><option>Facebook</option><option>YouTube</option><option>Otra</option></select></label>
                    <label>Usuario o nombre de cuenta<input type="text" name="socialHandle" placeholder="@tuusuario"></label>
                    <label class="sager-creators__field-wide">Enlace a tu perfil<input type="url" name="socialUrl" placeholder="https://..."></label>
                    <label>Seguidores o suscriptores<input type="number" name="socialFollowers" min="0" step="1" placeholder="Ej. 3500"></label>
                  </div>
                </div>
              </div>
              <button type="button" class="sager-creators__add-social" id="sager-creators-add-social"><span aria-hidden="true">＋</span> Agregar otra red</button>
            </fieldset>
            <fieldset class="sager-creators__form-group">
              <legend><span>03</span> Tu contenido y tu propuesta</legend>
              <div class="sager-creators__form-grid">
                <label>¿Qué tipo de contenido creas?<select name="contentType"><option value="">Selecciona una opción</option><option>Construcciones y exhibiciones LEGO</option><option>Reseñas y novedades</option><option>Unboxing y coleccionismo</option><option>Entretenimiento y contenido variado</option><option>Otro</option></select></label>
                <label>¿Con qué frecuencia publicas?<select name="postingFrequency"><option value="">Selecciona una opción</option><option>Varias veces por semana</option><option>Una vez por semana</option><option>Varias veces al mes</option><option>Ocasionalmente</option></select></label>
                <label class="sager-creators__field-wide">Cuéntanos brevemente sobre ti y tu comunidad<textarea name="about" rows="4" placeholder="¿Qué compartes y qué te gustaría aportar al programa?"></textarea></label>
                <label class="sager-creators__field-wide">¿Qué nombre te gustaría para tu código de creador? <span class="sager-creators__optional">Opcional</span><input type="text" name="preferredCode" maxlength="24" placeholder="Ej. SANTI10"><small>Es una propuesta, no una asignación definitiva. Sager Store revisará su disponibilidad y adecuación, y tendrá la aprobación final.</small></label>
              </div>
            </fieldset>
            <fieldset class="sager-creators__form-group">
              <legend><span>04</span> Información adicional</legend>
              <label class="sager-creators__check"><input type="checkbox" name="isMinor"> Soy menor de 18 años.</label>
              <div class="sager-creators__guardian-fields" id="sager-creators-guardian-fields" hidden>
                <p class="sager-creators__form-help">Si eres menor, tu representante legal deberá participar y autorizar tu postulación.</p>
                <div class="sager-creators__form-grid">
                  <label>Nombre completo del representante<input type="text" name="guardianName" placeholder="Nombre y apellidos"></label>
                  <label>Correo del representante<input type="email" name="guardianEmail" placeholder="representante@correo.com"></label>
                  <label class="sager-creators__field-wide">Relación con el postulante<input type="text" name="guardianRelationship" placeholder="Madre, padre o representante legal"></label>
                </div>
              </div>
            </fieldset>
            <fieldset class="sager-creators__form-group">
              <legend><span>05</span> Aceptaciones</legend>
              <label class="sager-creators__check"><input type="checkbox" name="acceptTerms"> He leído y acepto los Términos y condiciones del Programa de Creadores.</label>
              <label class="sager-creators__check"><input type="checkbox" name="acceptPrivacy"> He leído la Política de privacidad y autorizo el tratamiento de mis datos para gestionar esta postulación.</label>
              <label class="sager-creators__check" id="sager-creators-guardian-consent" hidden><input type="checkbox" name="guardianConsent"> Mi representante legal autoriza esta postulación y acepta las condiciones en mi nombre.</label>
            </fieldset>
            <div id="sager-creators-turnstile" class="sager-creators__turnstile" hidden></div>
            <p id="sager-creators-submit-status" class="sager-creators__submit-status" role="status" aria-live="polite"></p>
            <button type="submit" class="sager-creators__submit" disabled>Postulaciones próximamente</button>
          </form>
        </section>

        <footer class="sager-creators__footer">
          <p>¿Te gustaría formar parte de esta comunidad? La postulación se habilitará cuando el programa esté listo.</p>
          <span class="sager-creators__status"><span class="sager-creators__status-dot" aria-hidden="true"></span>Postulaciones próximamente</span>
        </footer>

        <div class="sager-creators__modal" id="sager-creators-modal" hidden>
          <div class="sager-creators__modal-backdrop" data-sager-close></div>
          <section class="sager-creators__modal-card" role="dialog" aria-modal="true" aria-labelledby="sager-creators-modal-title" tabindex="-1">
            <header class="sager-creators__modal-header">
              <div><p class="sager-creators__panel-kicker">SAGER STORE ECUADOR</p><h2 id="sager-creators-modal-title"></h2></div>
              <button type="button" class="sager-creators__modal-close" aria-label="Cerrar documento" data-sager-close>×</button>
            </header>
            <div class="sager-creators__modal-content" id="sager-creators-modal-content"></div>
            <footer class="sager-creators__modal-footer"><span>Documento informativo del Programa de Creadores</span><button type="button" class="sager-creators__modal-done" data-sager-close>Cerrar</button></footer>
          </section>
        </div>
      </main>`;

    var socialList = document.getElementById("sager-creators-social-list");
    var addSocialButton = document.getElementById("sager-creators-add-social");
    var socialCount = 1;
    function refreshSocialCards() {
      var cards = socialList.querySelectorAll("[data-social-card]");
      cards.forEach(function (card, index) {
        card.querySelector(".sager-creators__social-card-head strong").textContent = "Red social " + (index + 1);
        var remove = card.querySelector("[data-remove-social]");
        remove.hidden = cards.length === 1;
      });
    }
    addSocialButton.addEventListener("click", function () {
      socialCount += 1;
      var first = socialList.querySelector("[data-social-card]");
      var clone = first.cloneNode(true);
      clone.querySelectorAll("input, select").forEach(function (field) { field.value = ""; });
      clone.querySelector("[data-remove-social]").hidden = false;
      socialList.appendChild(clone);
      refreshSocialCards();
    });
    socialList.addEventListener("click", function (event) {
      var remove = event.target.closest("[data-remove-social]");
      if (!remove) return;
      var card = remove.closest("[data-social-card]");
      if (card && socialList.querySelectorAll("[data-social-card]").length > 1) {
        card.remove();
        refreshSocialCards();
      }
    });
    var minorCheckbox = document.querySelector('#sager-creators-form [name="isMinor"]');
    var guardianFields = document.getElementById("sager-creators-guardian-fields");
    var guardianConsent = document.getElementById("sager-creators-guardian-consent");
    minorCheckbox.addEventListener("change", function () {
      guardianFields.hidden = !minorCheckbox.checked;
      guardianConsent.hidden = !minorCheckbox.checked;
    });

    // La conexión permanece desactivada hasta configurar la URL pública del Worker.
    var applicationForm = document.getElementById("sager-creators-form");
    var submitButton = applicationForm.querySelector('[type="submit"]');
    var formNote = document.getElementById("sager-creators-form-note");
    var submitStatus = document.getElementById("sager-creators-submit-status");
    var turnstileContainer = document.getElementById("sager-creators-turnstile");
    var creatorsApi = String(window.SAGER_CREATORS_API_URL || "").replace(/\/+$/, "");
    var turnstileWidgetId = null;
    var turnstileToken = "";
    var activeRequestId = "";

    function setRequiredFields() {
      ["fullName", "birthDate", "email", "country", "contentType", "postingFrequency", "about"]
        .forEach(function (name) {
          var field = applicationForm.querySelector('[name="' + name + '"]');
          if (field) field.required = true;
        });
      applicationForm.querySelectorAll("[data-social-card]").forEach(function (card) {
        card.querySelectorAll('[name="socialPlatform"], [name="socialHandle"], [name="socialUrl"], [name="socialFollowers"]')
          .forEach(function (field) { field.required = true; });
      });
      applicationForm.querySelector('[name="acceptTerms"]').required = true;
      applicationForm.querySelector('[name="acceptPrivacy"]').required = true;
      applicationForm.querySelector('[name="guardianName"]').required = minorCheckbox.checked;
      applicationForm.querySelector('[name="guardianEmail"]').required = minorCheckbox.checked;
      applicationForm.querySelector('[name="guardianRelationship"]').required = minorCheckbox.checked;
      applicationForm.querySelector('[name="guardianConsent"]').required = minorCheckbox.checked;
    }

    function setSubmitReady(ready) {
      submitButton.disabled = !ready;
      submitButton.textContent = ready ? "Enviar postulación" : "Postulaciones próximamente";
    }

    function loadTurnstileScript() {
      return new Promise(function (resolve, reject) {
        if (window.turnstile) return resolve();
        var existing = document.querySelector('script[data-sager-turnstile]');
        if (existing) {
          existing.addEventListener("load", resolve, { once: true });
          existing.addEventListener("error", reject, { once: true });
          return;
        }
        var script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.sagerTurnstile = "true";
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }

    function serializeApplication() {
      var socials = Array.from(applicationForm.querySelectorAll("[data-social-card]")).map(function (card) {
        return {
          platform: card.querySelector('[name="socialPlatform"]').value,
          handle: card.querySelector('[name="socialHandle"]').value.trim(),
          url: card.querySelector('[name="socialUrl"]').value.trim(),
          followers: Number(card.querySelector('[name="socialFollowers"]').value)
        };
      });
      return {
        fullName: applicationForm.querySelector('[name="fullName"]').value.trim(),
        birthDate: applicationForm.querySelector('[name="birthDate"]').value,
        email: applicationForm.querySelector('[name="email"]').value.trim(),
        country: applicationForm.querySelector('[name="country"]').value.trim(),
        socials: socials,
        contentType: applicationForm.querySelector('[name="contentType"]').value,
        postingFrequency: applicationForm.querySelector('[name="postingFrequency"]').value,
        about: applicationForm.querySelector('[name="about"]').value.trim(),
        preferredCode: applicationForm.querySelector('[name="preferredCode"]').value.trim(),
        isMinor: minorCheckbox.checked,
        guardianName: applicationForm.querySelector('[name="guardianName"]').value.trim(),
        guardianEmail: applicationForm.querySelector('[name="guardianEmail"]').value.trim(),
        guardianRelationship: applicationForm.querySelector('[name="guardianRelationship"]').value.trim(),
        acceptTerms: applicationForm.querySelector('[name="acceptTerms"]').checked,
        acceptPrivacy: applicationForm.querySelector('[name="acceptPrivacy"]').checked,
        guardianConsent: applicationForm.querySelector('[name="guardianConsent"]').checked
      };
    }

    function createRequestId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
      return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + "-" + Math.random().toString(36).slice(2);
    }

    function initializeCreatorApplication() {
      if (!/^https:\/\//i.test(creatorsApi)) return;
      setRequiredFields();
      fetch(creatorsApi + "/v1/config", { method: "GET", cache: "no-store", credentials: "omit" })
        .then(function (response) {
          if (!response.ok) throw new Error("Servicio todavía no disponible.");
          return response.json();
        })
        .then(function (config) {
          if (!config || config.success !== true || !config.turnstileSiteKey) {
            throw new Error("Configuración de seguridad incompleta.");
          }
          return loadTurnstileScript().then(function () { return config; });
        })
        .then(function (config) {
          turnstileContainer.hidden = false;
          turnstileWidgetId = window.turnstile.render(turnstileContainer, {
            sitekey: config.turnstileSiteKey,
            action: "sager_creators_apply",
            theme: "dark",
            callback: function (token) {
              turnstileToken = token;
              setSubmitReady(true);
            },
            "expired-callback": function () {
              turnstileToken = "";
              setSubmitReady(false);
            },
            "error-callback": function () {
              turnstileToken = "";
              setSubmitReady(false);
              submitStatus.textContent = "No se pudo completar la verificación. Intenta nuevamente.";
            }
          });
          formNote.innerHTML = "<strong>Postulación segura.</strong> Completa los campos, acepta los documentos y verifica que eres una persona.";
          submitStatus.textContent = "";
          setSubmitReady(false);
        })
        .catch(function () {
          setSubmitReady(false);
          formNote.innerHTML = "<strong>Postulaciones próximamente.</strong> El sistema todavía no está habilitado para recibir solicitudes.";
        });
    }

    minorCheckbox.addEventListener("change", setRequiredFields);
    applicationForm.addEventListener("submit", function (event) {
      event.preventDefault();
      setRequiredFields();
      if (!applicationForm.reportValidity()) return;
      if (!creatorsApi || !turnstileToken) {
        submitStatus.textContent = "El servicio de postulaciones todavía no está disponible.";
        return;
      }

      submitButton.disabled = true;
      submitButton.textContent = "Enviando postulación…";
      submitStatus.textContent = "Estamos registrando tu solicitud de forma segura.";
      if (!activeRequestId) activeRequestId = createRequestId();

      fetch(creatorsApi + "/v1/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({
          requestId: activeRequestId,
          application: serializeApplication(),
          turnstileToken: turnstileToken
        })
      })
        .then(function (response) {
          return response.json().then(function (result) {
            if (!response.ok || !result || result.success !== true) {
              throw new Error(result && result.message ? result.message : "No se pudo registrar la postulación.");
            }
            return result;
          });
        })
        .then(function (result) {
          submitStatus.textContent = "Tu postulación fue recibida. Número de solicitud: " + result.applicationId + ". Te enviaremos una confirmación por correo.";
          formNote.innerHTML = "<strong>Postulación recibida.</strong> No necesitas enviar otra solicitud.";
          applicationForm.querySelectorAll("input, select, textarea, button").forEach(function (field) {
            field.disabled = true;
          });
          turnstileContainer.hidden = true;
        })
        .catch(function (error) {
          submitStatus.textContent = error.message || "No se pudo completar el envío. Intenta nuevamente.";
          turnstileToken = "";
          if (window.turnstile && turnstileWidgetId !== null) {
            window.turnstile.reset(turnstileWidgetId);
          }
          setSubmitReady(false);
        });
    });

    initializeCreatorApplication();

    var modal = document.getElementById("sager-creators-modal");
    var modalCard = modal.querySelector(".sager-creators__modal-card");
    var modalTitle = document.getElementById("sager-creators-modal-title");
    var modalContent = document.getElementById("sager-creators-modal-content");
    var lastTrigger = null;

    var documents = {
      terms: {
        title: "Términos y condiciones",
        html: `
          <p class="sager-creators__doc-updated">Programa de Creadores · Sager Store Ecuador</p>
          <h3>1. Aceptación</h3><p>La postulación y participación en el Programa de Creadores implica la aceptación de estas condiciones. La aceptación definitiva en el programa requiere la aprobación expresa de Sager Store. El envío de una postulación no garantiza el ingreso.</p>
          <h3>2. Requisitos y evaluación</h3><p>El participante debe alcanzar el mínimo de seguidores en al menos una de las redes admitidas; no es necesario cumplir los mínimos en todas ellas. La cuenta presentada deberá ser pública y activa, con seguidores e interacciones auténticas, y publicar contenido original. Sager Store podrá evaluar cada perfil y rechazar solicitudes que no se ajusten al programa.</p>
          <h3>3. Código y atribución</h3><p>Cada creador aceptado tendrá un código único. Cada pedido podrá atribuirse a un solo código de creador. El cliente debe introducirlo al realizar la compra; no se admitirán atribuciones posteriores. El código no concede por sí mismo descuentos al comprador.</p>
          <h3>4. Comisiones</h3><p>La comisión es del 1% del subtotal neto de productos después de descuentos promocionales. Se excluyen envío y comisiones de pago. Solo generan comisión los pedidos atribuidos, pagados y no reembolsados, una vez confirmado el pago mediante el procedimiento de Sager Store.</p>
          <h3>5. Solicitudes de pago</h3><p>El saldo mínimo para solicitar un pago es de $10. Las solicitudes se reciben durante el mes y se procesan durante los primeros diez días hábiles del mes siguiente. Los saldos inferiores se acumulan. Las comisiones bancarias efectivamente aplicadas por transferencias a otras entidades podrán descontarse y se informarán al participante.</p>
          <h3>6. Contenido y actividad</h3><p>El creador se compromete a mantener al menos una publicación semanal y dos contenidos mensuales específicos de Sager Store. Las publicaciones promocionales deberán permanecer disponibles durante 90 días. El contenido deberá ser original, honesto y respetuoso, e incluir el código cuando corresponda.</p>
          <h3>7. Colaboraciones gratuitas</h3><p>Las colaboraciones son beneficios discrecionales sujetos a metas, disponibilidad, aprobación y rentabilidad. Las metas se calculan sobre ventas atribuidas válidas de los últimos 90 días. El producto elegido debe estar dentro del presupuesto aprobado, con un límite ordinario de $100 y excepcional de $200. Sager Store cubre el envío nacional estándar.</p>
          <p>Solo podrá existir una colaboración gratuita pendiente. El creador tendrá 30 días calendario desde la recepción para publicar el contenido, que deberá permanecer disponible al menos 90 días. Deberá mostrar el producto, mencionar Sager Store, incluir su código e identificar la colaboración. El enlace se registrará como evidencia. Las causas justificadas podrán dar lugar a una extensión.</p>
          <h3>8. Menores de edad</h3><p>Los menores requieren autorización expresa de su representante legal. El representante acepta las condiciones y las comisiones se pagarán a una cuenta bancaria de su titularidad.</p>
          <h3>9. Evaluación, advertencias y salida</h3><p>Sager Store evaluará trimestralmente la actividad y el cumplimiento. Los incumplimientos ordinarios podrán generar advertencias y, según el caso, suspensión o expulsión. Las advertencias permanecerán en el historial. El fraude o las faltas graves podrán causar expulsión inmediata. El creador podrá retirarse voluntariamente; su código será desactivado y se revisarán las comisiones legítimamente pendientes.</p>
          <h3>10. Cambios y consultas</h3><p>Sager Store podrá actualizar las condiciones y comunicará los cambios importantes a los participantes. Las situaciones no contempladas serán evaluadas razonablemente, de acuerdo con la normativa aplicable.</p>
          <p class="sager-creators__doc-note">Borrador informativo: antes de habilitar postulaciones, esta versión deberá ser revisada y completada con los datos legales y condiciones definitivas de Sager Store.</p>`
      },
      privacy: {
        title: "Política de privacidad",
        html: `
          <p class="sager-creators__doc-updated">Programa de Creadores · Sager Store Ecuador</p>
          <h3>1. Alcance</h3><p>Esta política explica el tratamiento previsto de la información de las personas que postulen o participen en el Programa de Creadores de Sager Store.</p>
          <h3>2. Información que podrá recopilarse</h3><p>Según la etapa del programa, se podrá solicitar nombre, fecha de nacimiento, correo electrónico, país de residencia, enlaces y métricas públicas de redes sociales, información necesaria para gestionar colaboraciones y, después de la aceptación, datos de cobro. Para menores se requerirá información y autorización de su representante legal.</p>
          <h3>3. Finalidades</h3><p>La información se utilizará para evaluar postulaciones, administrar cuentas, asignar códigos, calcular ventas y comisiones, coordinar colaboraciones, realizar pagos, enviar notificaciones y atender consultas relacionadas con el programa.</p>
          <h3>4. Acceso y protección</h3><p>El acceso estará limitado al personal autorizado de Sager Store y a los proveedores tecnológicos que deban intervenir para operar el programa. Se aplicarán controles de acceso y medidas razonables de seguridad. Los creadores solo podrán consultar su propia información.</p>
          <h3>5. Comprobantes y datos bancarios</h3><p>Los datos bancarios se solicitarán después de la aceptación mediante un formulario privado. Los comprobantes de transferencia y documentos de respaldo se conservarán en almacenamiento privado y no se publicarán mediante enlaces de acceso general.</p>
          <h3>6. Conservación</h3><p>La información se conservará durante el tiempo necesario para gestionar la participación, cumplir obligaciones legales y contables, resolver reclamos y mantener registros legítimos. Los plazos concretos de conservación se establecerán en la versión definitiva de esta política.</p>
          <h3>7. Derechos y solicitudes</h3><p>El titular podrá solicitar información sobre el tratamiento de sus datos y ejercer los derechos que reconozca la normativa aplicable, mediante el canal de contacto que Sager Store habilite para privacidad.</p>
          <h3>8. Menores de edad</h3><p>La participación de menores requerirá intervención y autorización de su representante legal. Los datos se tratarán únicamente para las finalidades relacionadas con la postulación y participación.</p>
          <h3>9. Actualizaciones</h3><p>Esta política podrá actualizarse. Los cambios relevantes se comunicarán por los medios disponibles del programa.</p>
          <p class="sager-creators__doc-note">Borrador pendiente de completar: antes de publicar la versión definitiva deberán incorporarse la identidad legal del responsable del tratamiento, canal de privacidad, plazos concretos de conservación, información de proveedores y demás elementos exigidos por la normativa ecuatoriana.</p>`
      }
    };

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("sager-creators-modal-open");
      if (lastTrigger) lastTrigger.focus();
    }

    content.querySelectorAll("[data-sager-document]").forEach(function (button) {
      button.addEventListener("click", function () {
        var doc = documents[button.getAttribute("data-sager-document")];
        if (!doc) return;
        lastTrigger = button;
        modalTitle.textContent = doc.title;
        modalContent.innerHTML = doc.html;
        modal.hidden = false;
        document.body.classList.add("sager-creators-modal-open");
        modalCard.focus();
      });
    });

    modal.querySelectorAll("[data-sager-close]").forEach(function (button) {
      button.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (event) {
      if (modal.hidden) return;
      if (event.key === "Escape") closeModal();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
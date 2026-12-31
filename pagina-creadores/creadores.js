(function () {
  "use strict";

  if (window.__SAGER_CREATORS_PAGE__) return;
  window.__SAGER_CREATORS_PAGE__ = true;

  function init() {
    var content = document.querySelector(".user-content");
    if (!content || document.getElementById("sager-creators-page")) return;

    document.querySelectorAll("h1").forEach(function (heading) {
      if (content.contains(heading)) return;
      if ((heading.textContent || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("es") === "programa de creadores") {
        heading.remove();
      }
    });

    content.innerHTML = `
      <main id="sager-creators-page">
        <section class="sager-creators__hero" aria-labelledby="sager-creators-title">
          <div class="sager-creators__copy">
            <p class="sager-creators__eyebrow">Sager Store Ecuador · Comunidad</p>
            <h1 id="sager-creators-title">Tu creatividad también puede construir comunidad.</h1>
            <p class="sager-creators__lead">Estamos preparando un espacio para conectar Sager Store con personas que disfrutan creando contenido y compartiendo su pasión por LEGO.</p>
            <div class="sager-creators__status"><span class="sager-creators__status-dot" aria-hidden="true"></span>Muy pronto · Programa de Creadores</div>
          </div>
          <div class="sager-creators__art" aria-hidden="true">
            <div class="sager-creators__brick">
              <svg viewBox="0 0 240 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                <g stroke="#E4B85F" stroke-width="4" stroke-linejoin="round">
                  <path d="M36 76 120 34l84 42-84 42L36 76Z" fill="#D9A441" fill-opacity=".2"/>
                  <path d="M36 76v78l84 42v-78L36 76Z" fill="#D9A441" fill-opacity=".12"/>
                  <path d="M204 76v78l-84 42v-78l84-42Z" fill="#D9A441" fill-opacity=".24"/>
                  <path d="m74 57 84 42M120 34v84" opacity=".8"/>
                  <path d="M72 96v26m96-26v26" stroke-linecap="round" opacity=".55"/>
                  <path d="M88 145h64" stroke-linecap="round" opacity=".7"/>
                </g>
                <g fill="#E4B85F" stroke="#171717" stroke-width="2">
                  <ellipse cx="79" cy="48" rx="15" ry="8"/>
                  <ellipse cx="120" cy="28" rx="15" ry="8"/>
                  <ellipse cx="161" cy="48" rx="15" ry="8"/>
                </g>
              </svg>
            </div>
            <span class="sager-creators__art-label">CREA · COMPARTE · CONSTRUYE</span>
          </div>
        </section>

        <section class="sager-creators__bottom" aria-label="Información del programa">
          <article class="sager-creators__panel">
            <p class="sager-creators__panel-kicker">UNA NUEVA ETAPA</p>
            <h2>Una comunidad que comparte la pasión por LEGO.</h2>
            <p>Queremos preparar una propuesta pensada para quienes disfrutan creando, mostrando sus proyectos y conectando con otros fans.</p>
          </article>
          <article class="sager-creators__panel sager-creators__panel--highlight">
            <p class="sager-creators__panel-kicker">PRÓXIMAMENTE</p>
            <h2>Estamos preparando los detalles.</h2>
            <p>En esta página anunciaremos la información del programa y cómo participar cuando esté listo.</p>
          </article>
        </section>

        <footer class="sager-creators__footer">
          <p>Mientras tanto, puedes seguir explorando el catálogo de Sager Store.</p>
          <a class="sager-creators__link" href="/">Explorar la tienda <span aria-hidden="true">↗</span></a>
        </footer>
      </main>`;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
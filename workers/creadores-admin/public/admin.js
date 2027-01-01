(function () {
  "use strict";
  const titles = {
    overview: ["Resumen general", "Una vista completa de la actividad del Programa de Creadores."],
    applications: ["Postulaciones", "Revisa perfiles, evalúa requisitos y gestiona cada solicitud."],
    creators: ["Creadores", "Consulta fichas individuales, códigos, actividad y estado de cada participante."],
    sales: ["Ventas y comisiones", "Revisa ventas atribuidas, comisiones generadas y movimientos."],
    payments: ["Pagos", "Gestiona solicitudes, transferencias y comprobantes."],
    collaborations: ["Colaboraciones", "Administra productos, presupuestos, envíos y evidencias."],
    performance: ["Rendimiento", "Supervisa metas, actividad, evaluaciones y logros."],
    notifications: ["Notificaciones", "Consulta correos enviados, pendientes y fallidos."],
    settings: ["Configuración", "Administra los parámetros operativos del programa."]
  };
  const state = { view: "overview", data: null, sectionRows: [] };
  const $ = (id) => document.getElementById(id);

  function showAlert(message) {
    const alert = $("alert");
    alert.textContent = message;
    alert.hidden = !message;
  }

  function navigate(view) {
    if (!titles[view]) return;
    state.view = view;
    $("page-title").textContent = titles[view][0];
    $("page-description").textContent = titles[view][1];
    $("breadcrumb-current").textContent = titles[view][0];
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.view === view);
    });
    $("overview-view").hidden = view !== "overview";
    $("data-view").hidden = !["applications","creators","sales","payments","collaborations","performance","notifications"].includes(view);
    $("settings-view").hidden = view !== "settings";
    if (view !== "overview" && view !== "settings") loadSection(view);
    $("sidebar").classList.remove("open");
  }

  async function api(path, options = {}) {
    const response = await fetch("/api/admin/" + path, {
      method: options.method || "GET",
      headers: { "Content-Type": "application/json" },
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      cache: "no-store"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) throw new Error(result.message || "No se pudo cargar la información.");
    return result;
  }

  function money(value) {
    const number = Number(value);
    return value == null || value === "" || !Number.isFinite(number) ? "—" : number.toLocaleString("es-EC", { style: "currency", currency: "USD" });
  }

  async function loadOverview() {
    try {
      const result = await api("overview");
      state.data = result.data || {};
      $("stat-active").textContent = state.data.activeCreators == null ? "—" : state.data.activeCreators;
      $("stat-pending").textContent = state.data.pendingApplications == null ? "—" : state.data.pendingApplications;
      $("stat-commissions").textContent = money(state.data.commissionsAccrued ?? 0);
      $("stat-payments").textContent = state.data.pendingPayments == null ? "—" : state.data.pendingPayments;
      $("pending-count").textContent = state.data.pendingApplications ? String(state.data.pendingApplications) : "";
      renderActivity(state.data.recentActivity || []);
      renderAttention(state.data.attention || []);
      showAlert("");
    } catch (error) {
      ["stat-active","stat-pending","stat-commissions","stat-payments"].forEach(id => $(id).textContent = "—");
      $("recent-activity").innerHTML = '<strong>No se pudo cargar el resumen</strong><p>Comprueba la conexión del servicio administrativo. No se han mostrado datos de ejemplo.</p>';
      $("attention-list").textContent = "Información no disponible.";
      showAlert(error.message);
    }
  }

  function renderActivity(items) {
    const root = $("recent-activity");
    if (!items.length) {
      root.innerHTML = '<span class="empty-icon">⌁</span><strong>Sin movimientos registrados</strong><p>Cuando existan acciones en el programa, aparecerán en este espacio.</p>';
      return;
    }
    root.textContent = "";
    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "activity-row";
      row.textContent = [item.date, item.title, item.detail].filter(Boolean).join(" · ");
      root.appendChild(row);
    });
  }

  function renderAttention(items) {
    const root = $("attention-list");
    if (!items.length) { root.textContent = "No hay tareas pendientes."; return; }
    root.textContent = "";
    items.forEach(item => {
      const row = document.createElement("p");
      row.textContent = item.label + (item.count != null ? " · " + item.count : "");
      root.appendChild(row);
    });
  }

  async function loadSection(section) {
    const root = $("table-container");
    root.innerHTML = '<div class="empty-state"><strong>Cargando registros…</strong><p>Consultando el libro privado.</p></div>';
    $("search-input").value = "";
    $("status-filter").innerHTML = '<option value="">Todos los estados</option>';
    try {
      const result = await api(section);
      state.sectionRows = Array.isArray(result.data?.items) ? result.data.items : [];
      renderTable(state.sectionRows);
      showAlert("");
    } catch (error) {
      root.innerHTML = '<div class="empty-state"><strong>No se pudo cargar esta sección</strong><p>La conexión administrativa aún puede estar en preparación.</p></div>';
      showAlert(error.message);
    }
  }

  function renderTable(items) {
    const root = $("table-container");
    if (!items.length) {
      root.innerHTML = '<div class="empty-state"><strong>No hay registros para mostrar</strong><p>Cuando existan registros, podrás consultarlos y gestionarlos desde aquí.</p></div>';
      return;
    }
    const columns = Object.keys(items[0]);
    const table = document.createElement("table");
    table.className = "data-table";
    const thead = document.createElement("thead");
    const header = document.createElement("tr");
    columns.forEach(key => { const th = document.createElement("th"); th.textContent = key; header.appendChild(th); });
    thead.appendChild(header);
    const tbody = document.createElement("tbody");
    items.forEach(item => {
      const tr = document.createElement("tr");
      columns.forEach(key => { const td = document.createElement("td"); td.textContent = item[key] == null ? "" : String(item[key]); tr.appendChild(td); });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.textContent = "";
    root.appendChild(table);
  }

  document.addEventListener("click", event => {
    const target = event.target.closest("[data-view]");
    if (target) navigate(target.dataset.view);
  });
  $("refresh-button").addEventListener("click", () => state.view === "overview" ? loadOverview() : loadSection(state.view));
  $("mobile-menu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("search-input").addEventListener("input", () => {
    const query = $("search-input").value.trim().toLocaleLowerCase("es");
    const filtered = state.sectionRows.filter(row => Object.values(row).some(value => String(value ?? "").toLocaleLowerCase("es").includes(query)));
    renderTable(filtered);
  });
  loadOverview();
})();
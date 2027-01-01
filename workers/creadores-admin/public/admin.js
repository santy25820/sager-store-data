(function () {
  "use strict";
  const titles = {
    overview: ["Resumen general", "Una vista completa de la actividad del Programa de Creadores."],
    applications: ["Postulaciones", "Revisa perfiles, requisitos y antecedentes de cada solicitud."],
    creators: ["Creadores", "Consulta fichas individuales, códigos, actividad y estado."],
    sales: ["Ventas y comisiones", "Revisa ventas atribuidas y comisiones generadas."],
    payments: ["Pagos", "Gestiona solicitudes, transferencias y comprobantes."],
    collaborations: ["Colaboraciones", "Administra productos, presupuestos, envíos y evidencias."],
    performance: ["Rendimiento", "Supervisa metas, actividad, evaluaciones y logros."],
    publications: ["Publicaciones", "Registra enlaces y verifica manualmente el contenido de los creadores."],
    notifications: ["Notificaciones", "Consulta correos enviados, pendientes y fallidos."],
    settings: ["Configuración", "Administra los parámetros operativos del programa."]
  };
  const state = { view: "overview", data: null, sectionRows: [] };
  const $ = id => document.getElementById(id);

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
    document.querySelectorAll(".nav-item").forEach(item =>
      item.classList.toggle("active", item.dataset.view === view));
    $("overview-view").hidden = view !== "overview";
    $("data-view").hidden = !["applications","creators","sales","payments","collaborations","performance","publications","notifications"].includes(view);
    $("settings-view").hidden = view !== "settings";
    if (view !== "overview" && view !== "settings") loadSection(view);
    $("sidebar").classList.remove("open");
  }

  async function api(path, options = {}) {
    const method = options.method || "GET";
    const response = await fetch("/api/admin/" + path, {
      method, credentials: "same-origin", cache: "no-store",
      headers: {
        "Accept": "application/json",
        ...(method === "POST" ? { "Content-Type": "application/json" } : {})
      },
      ...(method === "POST" ? { body: JSON.stringify(options.body || {}) } : {})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) throw new Error(result.message || "No se pudo cargar la información.");
    return result;
  }

  function money(value) {
    const number = Number(value);
    return value == null || value === "" || !Number.isFinite(number)
      ? "—" : number.toLocaleString("es-EC", { style: "currency", currency: "USD" });
  }

  async function loadOverview() {
    try {
      const result = await api("overview");
      state.data = result.data || {};
      $("stat-active").textContent = state.data.activeCreators == null ? "—" : state.data.activeCreators;
      $("stat-pending").textContent = state.data.pendingApplications == null ? "—" : state.data.pendingApplications;
      $("stat-commissions").textContent = money(state.data.commissionsAccrued);
      $("stat-payments").textContent = state.data.pendingPayments == null ? "—" : state.data.pendingPayments;
      $("pending-count").textContent = state.data.pendingApplications ? String(state.data.pendingApplications) : "";
      renderActivity(state.data.recentActivity || []);
      renderAttention(state.data.attention || []);
      showAlert("");
    } catch (error) {
      ["stat-active","stat-pending","stat-commissions","stat-payments"].forEach(id => $(id).textContent = "—");
      $("recent-activity").textContent = "No se pudo cargar el resumen. Comprueba la conexión administrativa.";
      $("attention-list").textContent = "Información no disponible.";
      showAlert(error.message);
    }
  }

  function renderActivity(items) {
    const root = $("recent-activity");
    root.textContent = "";
    if (!items.length) {
      root.innerHTML = '<span class="empty-icon">⌁</span><strong>Sin movimientos registrados</strong><p>Los movimientos aparecerán aquí cuando existan registros.</p>';
      return;
    }
    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "activity-row";
      row.textContent = [item.date, item.title, item.detail].filter(Boolean).join(" · ");
      root.appendChild(row);
    });
  }

  function renderAttention(items) {
    const root = $("attention-list");
    root.textContent = "";
    if (!items.length) { root.textContent = "No hay tareas pendientes."; return; }
    items.forEach(item => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "attention-action";
      const label = document.createElement("span");
      label.textContent = item.label;
      const count = document.createElement("strong");
      count.textContent = item.count == null ? "—" : String(item.count);
      row.append(label,count);
      if (item.section && item.count > 0) row.addEventListener("click", () => navigate(item.section));
      else row.disabled = true;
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
      if (section === "applications" || section === "notifications" || section === "creators" || section === "payments" || section === "collaborations" || section === "publications") {
        const statuses = [...new Set(state.sectionRows.map(row => row.status).filter(Boolean))].sort();
        statuses.forEach(status => {
          const option = document.createElement("option");
          option.value = status; option.textContent = status;
          $("status-filter").appendChild(option);
        });
      }
      renderTable();
      showAlert("");
    } catch (error) {
      state.sectionRows = [];
      root.innerHTML = '<div class="empty-state"><strong>Sección todavía no conectada</strong><p>La interfaz está preparada; la lectura de esta sección se incorporará junto con su módulo de datos.</p></div>';
      showAlert(error.message);
    }
  }

  function visibleRows() {
    const query = $("search-input").value.trim().toLocaleLowerCase("es");
    const status = $("status-filter").value;
    return state.sectionRows.filter(row => {
      if (status && row.status !== status) return false;
      return !query || Object.values(row).some(value =>
        (typeof value === "string" || typeof value === "number") &&
        String(value).toLocaleLowerCase("es").includes(query));
    });
  }

  function renderTable() {
    const root = $("table-container");
    const rows = visibleRows();
    root.textContent = "";
    if (state.view === "collaborations") { renderCollaborationsTable(root, rows); return; }
    if (state.view === "performance") { renderPerformanceTable(root, rows); return; }
    if (state.view === "publications") { renderPublicationsTable(root, rows); return; }
    if (!rows.length) {
      root.innerHTML = '<div class="empty-state"><strong>No hay registros para mostrar</strong><p>Prueba cambiando los filtros o revisa nuevamente más tarde.</p></div>';
      return;
    }
    if (state.view === "notifications") {
      renderNotificationsTable(root, rows);
      return;
    }
    if (state.view === "creators") {
      renderCreatorsTable(root, rows);
      return;
    }
    if (state.view === "payments") {
      renderPaymentsTable(root, rows);
      return;
    }
    if (state.view === "sales") {
      renderSalesTable(root, rows);
      return;
    }
    if (state.view !== "applications") {
      root.innerHTML = '<div class="empty-state"><strong>Datos no disponibles</strong><p>Esta sección todavía no tiene una fuente de datos conectada.</p></div>';
      return;
    }

    const table = document.createElement("table");
    table.className = "data-table";
    const columns = [
      ["receivedAt","Recibida"],["fullName","Nombre"],["email","Correo"],
      ["country","País"],["socials","Redes y seguidores"],["status","Estado"]
    ];
    const thead = document.createElement("thead");
    const trHead = document.createElement("tr");
    columns.forEach(([,label]) => {
      const th = document.createElement("th"); th.textContent = label; trHead.appendChild(th);
    });
    const actionHead = document.createElement("th"); actionHead.textContent = "Detalle"; trHead.appendChild(actionHead);
    thead.appendChild(trHead);
    const tbody = document.createElement("tbody");
    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(([key]) => {
        const td = document.createElement("td");
        td.textContent = row[key] == null ? "—" : String(row[key]);
        if (key === "status") {
          const badge = document.createElement("span");
          badge.className = "status-pill " + (row.status === "Pendiente" ? "pending" : "neutral");
          badge.textContent = row.status || "—";
          td.textContent = ""; td.appendChild(badge);
        }
        tr.appendChild(td);
      });
      const action = document.createElement("td");
      const button = document.createElement("button");
      button.className = "row-action"; button.type = "button"; button.textContent = "Ver ficha";
      button.addEventListener("click", () => openApplication(row.id));
      action.appendChild(button); tr.appendChild(action); tbody.appendChild(tr);
    });
    table.append(thead,tbody); root.appendChild(table);
    const count = document.createElement("p");
    count.className = "result-count";
    count.textContent = "Mostrando " + rows.length + " de " + state.sectionRows.length + " postulaciones";
    root.appendChild(count);
  }


  async function openCreatorProfile(code) {
    $("detail-title").textContent = "Ficha del creador";
    const eyebrow = $("application-modal").querySelector(".detail-header .eyebrow");
    if (eyebrow) eyebrow.textContent = "FICHA PRIVADA DEL CREADOR";
    $("detail-subtitle").textContent = code;
    const body = $("detail-body");
    body.textContent = "";
    const loading = document.createElement("p");
    loading.className = "detail-about";
    loading.textContent = "Cargando información privada del creador…";
    body.appendChild(loading);
    $("application-modal").hidden = false;
    document.body.classList.add("modal-open");

    try {
      const result = await api("creators/profile?code=" + encodeURIComponent(code));
      const data = result.data || {};
      const creator = data.creator || {};
      const application = data.application || {};
      body.textContent = "";

      const overview = document.createElement("section");
      overview.innerHTML = '<h3>Datos del programa</h3>';
      [["Código", creator.codigo], ["Nombre visible", creator.nombre],
        ["Estado del código", creator.status], ["Estado de postulación", "Aceptada"],
        ["Fecha de aceptación", application.decisionDate || application.acceptedAt],
        ["Fecha de recepción", application.receivedAt]
      ].forEach(([label, value]) => addDetailRow(overview, label, value));
      body.appendChild(overview);

      const registry = data.registry || {};
      const operational = document.createElement("section");
      operational.innerHTML = '<h3>Registro operativo</h3>';
      [
        ["Estado operativo", registry.operationalStatus || "Registro pendiente de migración"],
        ["Estado del portal", registry.portalStatus || "No habilitado"],
        ["Fecha de registro", registry.registeredAt],
        ["Última actualización", registry.updatedAt]
      ].forEach(([label, value]) => addDetailRow(operational, label, value));
      body.appendChild(operational);

      if (registry.creatorId && creator.active === true && registry.portalStatus !== "Activo") {
        const inviteAction = document.createElement("section");
        inviteAction.className = "creator-portal-invite";
        const inviteButton = document.createElement("button");
        inviteButton.type = "button";
        inviteButton.className = "row-action creator-activate";
        inviteButton.textContent = ["Invitación enviada", "Correo simulado - no enviado"].includes(registry.portalStatus)
          ? "Reenviar invitación al portal" : "Enviar invitación al portal";
        inviteButton.addEventListener("click", async () => {
          if (!window.confirm("Se generará un enlace personal de activación y se enviará al correo autorizado del expediente. ¿Continuar?")) return;
          await inviteCreatorPortal(registry.creatorId, creator.codigo, inviteButton);
        });
        inviteAction.appendChild(inviteButton);
        const hint = document.createElement("p");
        hint.className = "detail-about";
        hint.textContent = "El enlace vence en 24 horas. Para menores, se envía al correo del representante legal.";
        inviteAction.appendChild(hint);
        body.appendChild(inviteAction);
      }

      const personal = document.createElement("section");
      personal.innerHTML = '<h3>Información del creador</h3>';
      [["Nombre completo", application.fullName], ["Correo", application.email],
        ["País", application.country], ["Fecha de nacimiento", application.birthDate],
        ["Tipo de contenido", application.contentType],
        ["Frecuencia de publicación", application.postingFrequency]
      ].forEach(([label, value]) => addDetailRow(personal, label, value));
      body.appendChild(personal);

      const socials = document.createElement("section");
      socials.innerHTML = '<h3>Redes sociales registradas</h3>';
      (application.socialProfiles || []).forEach(profile => {
        const card = document.createElement("article");
        card.className = "social-card";
        addDetailRow(card, "Plataforma", profile.platform);
        addDetailRow(card, "Usuario", profile.handle);
        addDetailRow(card, "Seguidores al postular", Number(profile.followers || 0).toLocaleString("es-EC"));
        try {
          const url = new URL(String(profile.url || ""));
          if (url.protocol === "https:" || url.protocol === "http:") {
            const link = document.createElement("a");
            link.href = url.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Abrir perfil ↗";
            card.appendChild(link);
          }
        } catch (error) {}
        socials.appendChild(card);
      });
      if (!(application.socialProfiles || []).length) addDetailRow(socials, "Perfiles", "No registrados");
      body.appendChild(socials);

      const about = document.createElement("section");
      about.innerHTML = '<h3>Presentación</h3>';
      const paragraph = document.createElement("p");
      paragraph.className = "detail-about";
      paragraph.textContent = application.about || "—";
      about.appendChild(paragraph);
      body.appendChild(about);

      if (application.isMinor) {
        const guardian = document.createElement("section");
        guardian.innerHTML = '<h3>Representante legal registrado</h3>';
        [["Nombre", application.guardianName], ["Correo", application.guardianEmail],
          ["Relación", application.guardianRelationship]
        ].forEach(([label, value]) => addDetailRow(guardian, label, value));
        body.appendChild(guardian);
      }

      const history = document.createElement("section");
      history.innerHTML = '<h3>Historial del creador</h3>';
      const events = Array.isArray(data.history) ? data.history : [];
      if (!events.length) {
        const empty = document.createElement("p");
        empty.className = "detail-about";
        empty.textContent = "Todavía no hay movimientos registrados.";
        history.appendChild(empty);
      } else {
        events.slice().reverse().forEach(event => {
          const card = document.createElement("article");
          card.className = "social-card creator-history-card";
          addDetailRow(card, "Fecha", event.date);
          addDetailRow(card, "Movimiento", [event.previousStatus, event.newStatus].filter(Boolean).join(" → ") || "Nota");
          addDetailRow(card, "Responsable", event.actor);
          const detail = document.createElement("p");
          detail.className = "detail-about";
          detail.textContent = event.detail || "—";
          card.appendChild(detail);
          history.appendChild(card);
        });
      }
      body.appendChild(history);
    } catch (error) {
      body.textContent = "";
      const message = document.createElement("p");
      message.className = "detail-about";
      message.textContent = error.message || "No se pudo cargar la ficha del creador.";
      body.appendChild(message);
      showAlert(message.textContent);
    }
  }

  async function inviteCreatorPortal(creatorId, code, button) {
    if (button) button.disabled = true;
    try {
      const requestId = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : "portal-invite-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      const result = await api("creators/invite-portal", {
        method: "POST",
        body: { creatorId, requestId }
      });
      if (result.emailSent === false) {
        showAlert("La invitación se generó en modo de prueba, pero el correo no se envió.");
      } else {
        showAlert("La invitación de acceso al portal fue enviada al correo autorizado.");
      }
      await openCreatorProfile(code);
    } catch (error) {
      if (button) button.disabled = false;
      showAlert(error.message || "No se pudo enviar la invitación al portal.");
    }
  }

  async function updateCreator(row, changes, button, successMessage) {
    if (button) button.disabled = true;
    try {
      const requestId = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : "creator-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      const result = await api("creators/update", {
        method: "POST",
        body: { codigo: row.codigo, ...changes, requestId }
      });
      await loadSection("creators");
      showAlert(result.data?.historyLogged === false
        ? successMessage + " La actualización se guardó, pero no se pudo añadir al historial interno."
        : successMessage);
    } catch (error) {
      if (button) button.disabled = false;
      showAlert(error.message || "No se pudo actualizar el creador.");
    }
  }





  function renderCollaborationsTable(root, rows) {
    const toolbar = document.createElement("div");
    toolbar.className = "creator-actions";
    const add = document.createElement("button");
    let collaborationRequestId = null;
    add.type = "button"; add.className = "primary-button"; add.textContent = "Aprobar colaboración";
    add.addEventListener("click", async () => {
      const code = window.prompt("Código activo del creador:");
      if (code == null) return;
      const productName = window.prompt("Producto LEGO aprobado:");
      if (productName == null) return;
      const setNumber = window.prompt("Número de set (opcional):", "");
      if (setNumber == null) return;
      const retailPrice = Number(window.prompt("Precio de venta Sager Store (USD):", ""));
      const approvedBudget = Number(window.prompt("Presupuesto aprobado (USD):", ""));
      if (!Number.isFinite(retailPrice) || !Number.isFinite(approvedBudget)) {
        showAlert("Los importes deben ser números válidos."); return;
      }
      const note = window.prompt("Observación administrativa (opcional):", "") || "";
      if (!window.confirm("Confirma que revisaste las metas del creador y que esta colaboración adicional está autorizada. El sistema solo permite una colaboración abierta por creador.")) return;
      add.disabled = true;
      if (!collaborationRequestId) collaborationRequestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "00000000-0000-4000-8000-" + String(Date.now()).slice(-12).padStart(12,"0");
      try {
        const result = await api("collaborations/create", { method: "POST", body: {
          code: code.trim(), productName: productName.trim(), setNumber: setNumber.trim(),
          retailPrice, approvedBudget, note, goalsReviewed: true,
          requestId: collaborationRequestId
        }});
        collaborationRequestId = null;
        await loadSection("collaborations");
        showAlert(result.data?.duplicate ? "La colaboración ya estaba registrada." : "Colaboración aprobada y registrada.");
      } catch (error) { add.disabled = false; showAlert(error.message); }
    });
    toolbar.appendChild(add); root.appendChild(toolbar);
    if (!rows.length) {
      const empty = document.createElement("div"); empty.className = "empty-state";
      empty.textContent = "No hay colaboraciones registradas. Puedes aprobar una desde este bloque.";
      root.appendChild(empty); return;
    }
    const table = document.createElement("table"); table.className = "data-table payments-table";
    const columns = [["createdAt","Creada"],["displayName","Creador"],["code","Código"],["productName","Producto"],["setNumber","Set"],["approvedBudget","Presupuesto"],["status","Estado"],["trackingNumber","Guía"],["evidenceUrl","Evidencia"]];
    const head = document.createElement("tr");
    columns.forEach(([,label]) => { const th=document.createElement("th"); th.textContent=label; head.appendChild(th); });
    const actionHead=document.createElement("th"); actionHead.textContent="Gestión"; head.appendChild(actionHead);
    const thead=document.createElement("thead"); thead.appendChild(head);
    const tbody=document.createElement("tbody");
    rows.forEach(row => {
      const tr=document.createElement("tr");
      columns.forEach(([key]) => {
        const td=document.createElement("td");
        if(key==="approvedBudget") td.textContent=money(row[key]);
        else if(key==="evidenceUrl" && row[key]) {
          const link=document.createElement("a"); link.href=row[key]; link.target="_blank"; link.rel="noopener noreferrer"; link.textContent="Abrir evidencia ↗"; td.appendChild(link);
        } else td.textContent=row[key] == null || row[key]==="" ? "—" : String(row[key]);
        tr.appendChild(td);
      });
      const actions=document.createElement("td"); actions.className="creator-actions";
      const next={"Aprobada":"Producto solicitado","Producto solicitado":"En tránsito","En tránsito":"Entregada","Entregada":"Contenido pendiente","Contenido pendiente":"Cumplida"};
      const target=next[row.status];
      if(target) {
        const button=document.createElement("button"); button.type="button"; button.className="row-action"; button.textContent="Pasar a: "+target;
        button.addEventListener("click", async()=>{
          const trackingNumber=target==="En tránsito" ? (window.prompt("Número de guía de envío:") || "") : (row.trackingNumber || "");
          if(target==="En tránsito" && !trackingNumber.trim()) return;
          const evidenceUrl=target==="Cumplida" ? (window.prompt("Enlace HTTPS al contenido publicado:") || "") : (row.evidenceUrl || "");
          if(target==="Cumplida" && !evidenceUrl.trim()) return;
          const note=window.prompt("Observación administrativa (opcional):","") || "";
          if(!window.confirm("¿Cambiar el estado a "+target+"?")) return;
          button.disabled=true;
          try {
            await api("collaborations/update",{method:"POST",body:{id:row.id,status:target,trackingNumber,evidenceUrl,note}});
            await loadSection("collaborations"); showAlert("Colaboración actualizada: "+target+".");
          } catch(error){button.disabled=false;showAlert(error.message);}
        });
        actions.appendChild(button);
      }
      if (!["Cumplida","Cancelada"].includes(row.status)) {
        const cancel=document.createElement("button"); cancel.type="button"; cancel.className="row-action creator-suspend"; cancel.textContent="Cancelar";
        cancel.addEventListener("click", async()=>{
          const note=window.prompt("Motivo administrativo de cancelación:"); if(note==null || !note.trim()) return;
          if(!window.confirm("¿Cancelar esta colaboración?")) return;
          cancel.disabled=true;
          try { await api("collaborations/update",{method:"POST",body:{id:row.id,status:"Cancelada",trackingNumber:row.trackingNumber||"",evidenceUrl:row.evidenceUrl||"",note:note.trim()}});
            await loadSection("collaborations"); showAlert("Colaboración cancelada.");
          } catch(error){cancel.disabled=false;showAlert(error.message);}
        });
        actions.appendChild(cancel);
      }
      tr.appendChild(actions); tbody.appendChild(tr);
    });
    table.append(thead,tbody); root.appendChild(table);
    const note=document.createElement("p"); note.className="result-count";
    note.textContent="Una colaboración abierta por creador. Una nueva colaboración requiere cierre de la anterior y revisión manual de metas. El sistema no aprueba recompensas automáticamente.";
    root.appendChild(note);
  }

  function renderPerformanceTable(root, rows) {
    const note=document.createElement("p"); note.className="result-count";
    note.textContent="Ficha consolidada para preparar la evaluación trimestral: ventas confirmadas, publicaciones verificadas de los últimos 90 días, colaboraciones y advertencias históricas. La calidad, actividad, comportamiento y decisión final siguen bajo revisión manual; no se aplican sanciones automáticamente.";
    root.appendChild(note);
    if(!rows.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="No hay creadores registrados para evaluar.";root.appendChild(empty);return;}
    const table=document.createElement("table");table.className="data-table payments-table";
    const columns=[["displayName","Creador"],["code","Código"],["status","Estado"],["sales90","Ventas 90 días"],["commission90","Comisión 90 días"],["salesAllTime","Ventas históricas"],["commissionAllTime","Comisión histórica"],["orders90","Pedidos"],["units90","Unidades"],["verifiedGeneralPosts90","Posts generales verificados"],["verifiedSagerPosts90","Posts Sager verificados"],["collaborationsTotal","Colaboraciones"],["collaborationsCompleted","Cumplidas"],["collaborationsOpen","Abiertas"],["warningCount","Advertencias históricas"],["lastReviewDate","Última revisión"],["lastReviewResult","Resultado anterior"],["reviewDue","Estado de revisión"],["nextReviewDate","Próxima revisión"],["lastSale","Última venta"]];
    const head=document.createElement("tr");columns.forEach(([,label])=>{const th=document.createElement("th");th.textContent=label;head.appendChild(th);});
    const actionHead=document.createElement("th");actionHead.textContent="Seguimiento";head.appendChild(actionHead);
    const thead=document.createElement("thead");thead.appendChild(head);const tbody=document.createElement("tbody");
    rows.forEach(row=>{const tr=document.createElement("tr");columns.forEach(([key])=>{const td=document.createElement("td");
      if(["sales90","commission90","salesAllTime","commissionAllTime"].includes(key))td.textContent=money(row[key]);
      else if(key==="reviewDue")td.textContent=row.status!=="Activo"?"No aplica":(row.reviewDue?"Pendiente":"Al día");
      else if(["lastReviewDate","nextReviewDate","lastSale"].includes(key)&&row[key]){const d=new Date(row[key]);td.textContent=Number.isNaN(d.getTime())?"—":d.toLocaleDateString("es-EC");}
      else td.textContent=row[key] == null || row[key]===""?"—":String(row[key]);tr.appendChild(td);});
      const actions=document.createElement("td");
      const review=document.createElement("button");review.className="button button-secondary";review.type="button";review.textContent="Registrar revisión";
      review.textContent="Abrir evaluación";
      review.addEventListener("click",()=>openQuarterlyReview(row));
      const warning=document.createElement("button");warning.className="button button-secondary";warning.type="button";warning.textContent="Registrar advertencia";
      warning.addEventListener("click",()=>recordCreatorFollowup(row,"Advertencia"));
      const history=document.createElement("button");history.className="button button-secondary";history.type="button";history.textContent="Ver historial";
      history.addEventListener("click",()=>showCreatorFollowup(row));
      actions.append(review,warning,history);tr.appendChild(actions);tbody.appendChild(tr);});
    table.append(thead,tbody);root.appendChild(table);
    const count=document.createElement("p");count.className="result-count";count.textContent="Mostrando "+rows.length+" creadores. Las revisiones y advertencias son registros manuales; los conteos de publicaciones se calculan con evidencias verificadas, sin sanciones automáticas.";root.appendChild(count);
  }

  function localIsoDate(date) {
    const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");
    return y+"-"+m+"-"+d;
  }

  function openQuarterlyReview(row) {
    const overlay=document.createElement("div");overlay.className="modal-backdrop";
    const modal=document.createElement("div");modal.className="detail-modal";
    const dismiss=()=>{overlay.remove();document.body.classList.remove("modal-open");};
    const header=document.createElement("div");header.className="detail-header";
    const heading=document.createElement("div");const title=document.createElement("h2");title.textContent="Evaluación trimestral";
    const subtitle=document.createElement("p");subtitle.textContent=row.displayName+" · Código "+row.code;
    heading.append(title,subtitle);
    const close=document.createElement("button");close.type="button";close.className="modal-close";close.textContent="×";close.setAttribute("aria-label","Cerrar");
    close.addEventListener("click",dismiss);header.append(heading,close);
    const body=document.createElement("div");body.className="detail-body";
    const metrics=document.createElement("section");const mh=document.createElement("h3");mh.textContent="Indicadores de los últimos 90 días";metrics.appendChild(mh);
    const metricRows=[
      ["Ventas confirmadas",money(row.sales90)],["Comisión generada",money(row.commission90)],
      ["Pedidos / unidades",String(row.orders90??"—")+" / "+String(row.units90??"—")],
      ["Publicaciones generales verificadas",String(row.verifiedGeneralPosts90??0)],
      ["Publicaciones Sager verificadas",String(row.verifiedSagerPosts90??0)],
      ["Colaboraciones",String(row.collaborationsCompleted??0)+" cumplidas · "+String(row.collaborationsOpen??0)+" abiertas"],
      ["Advertencias históricas",String(row.warningCount??0)],
      ["Última revisión",row.lastReviewDate?String(row.lastReviewDate)+" · "+String(row.lastReviewResult||"Sin resultado"):"Sin revisiones anteriores"],
      ["Próxima revisión",row.status!=="Activo"?"No aplica":(row.nextReviewDate||"Fecha pendiente")],
      ["Estado de revisión",row.status!=="Activo"?"No aplica":(row.reviewDue?"Pendiente":"Al día")]
    ];
    metricRows.forEach(([label,value])=>{const item=document.createElement("div");item.className="detail-item";const l=document.createElement("span");l.textContent=label;const v=document.createElement("strong");v.textContent=value;item.append(l,v);metrics.appendChild(item);});
    body.appendChild(metrics);
    const form=document.createElement("form");const section=document.createElement("section");const sh=document.createElement("h3");sh.textContent="Registro de evaluación";section.appendChild(sh);
    const makeField=(label,type,name,value,options)=>{
      const wrap=document.createElement("div");wrap.className="review-field";const l=document.createElement("label");l.textContent=label;l.htmlFor="review-"+name;
      let control;
      if(type==="textarea"){control=document.createElement("textarea");control.rows=3;}
      else if(type==="select"){control=document.createElement("select");(options||[]).forEach(option=>{const o=document.createElement("option");o.value=option;o.textContent=option;control.appendChild(o);});}
      else {control=document.createElement("input");control.type=type;}
      control.id="review-"+name;control.name=name;control.value=value||"";
      control.className="review-control";wrap.append(l,control);return {wrap,control};
    };
    const today=new Date();const from=new Date(today);from.setDate(from.getDate()-89);
    const start=makeField("Desde (período de 90 días)","date","periodFrom",localIsoDate(from));
    const end=makeField("Hasta","date","periodTo",localIsoDate(today));
    start.control.readOnly=true;end.control.readOnly=true;
    const activity=makeField("Actividad general y publicaciones semanales","textarea","generalActivity","");
    const quality=makeField("Calidad y originalidad del contenido","textarea","contentQuality","");
    const collabs=makeField("Colaboraciones y compromisos","textarea","collaborationsReviewed","");
    const behavior=makeField("Comportamiento y cumplimiento","textarea","behavior","");
    const result=makeField("Resultado de la revisión","select","result","Seguimiento",["Cumple","Seguimiento","Requiere atención"]);
    const notes=makeField("Observaciones de la evaluación (obligatorio)","textarea","notes","");
    [start,end,activity,quality,collabs,behavior,result,notes].forEach(field=>section.appendChild(field.wrap));
    form.appendChild(section);
    const footer=document.createElement("div");footer.className="detail-footer";
    const help=document.createElement("span");help.textContent="La revisión se guarda en el historial. No aplica sanciones ni cambia el estado del creador.";
    const save=document.createElement("button");save.type="submit";save.className="primary-button";save.textContent="Guardar evaluación";
    footer.append(help,save);form.appendChild(footer);
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(!notes.control.value.trim()){showAlert("Escribe las observaciones antes de guardar.");notes.control.focus();return;}
      if(end.control.value<start.control.value){showAlert("El período de revisión no es válido.");return;}
      save.disabled=true;
      const data={creatorId:row.creatorId,type:"Revisión trimestral",requestId:crypto.randomUUID(),
        periodFrom:start.control.value,periodTo:end.control.value,generalActivity:activity.control.value,
        contentQuality:quality.control.value,salesReviewed:Number(row.sales90||0),
        collaborationsReviewed:collabs.control.value,behavior:behavior.control.value,
        result:result.control.value,notes:notes.control.value.trim()};
      try{
        const response=await api("followup/record",{method:"POST",body:data});
        dismiss();
        if(response.data?.reason==="period-already-reviewed")showAlert("Ya existe una evaluación para ese creador y período. Consulta su historial para evitar duplicados.");
        else showAlert(response.data?.duplicate?"Esta evaluación ya estaba registrada.":"Evaluación trimestral guardada en el historial privado.");
        await loadSection("performance");
      }catch(error){save.disabled=false;showAlert(error.message);}
    });
    modal.append(header,body,form);overlay.appendChild(modal);
    overlay.addEventListener("click",event=>{if(event.target===overlay)dismiss();});
    document.body.appendChild(overlay);document.body.classList.add("modal-open");
    close.focus();
  }

  async function recordCreatorFollowup(row,type) {
    const notes=prompt(type==="Advertencia"?"Motivo de la advertencia (obligatorio):":"Observaciones de la revisión trimestral:");
    if(notes===null)return;
    if(type==="Advertencia"&&!notes.trim()){showAlert("La advertencia necesita un motivo.");return;}
    const data={creatorId:row.creatorId,type,notes:notes.trim(),requestId:crypto.randomUUID()};
    if(type==="Revisión trimestral"){
      data.periodFrom=prompt("Fecha inicial del período (AAAA-MM-DD):","");
      if(data.periodFrom===null)return;
      data.periodTo=prompt("Fecha final del período (AAAA-MM-DD):","");
      if(data.periodTo===null)return;
      data.generalActivity=prompt("Actividad general / publicaciones semanales:","")||"";
      data.contentQuality=prompt("Calidad y originalidad del contenido:","")||"";
      data.salesReviewed=Number(row.sales90||0);
      data.collaborationsReviewed=prompt("Estado de colaboraciones y compromisos:","")||"";
      data.behavior=prompt("Comportamiento y cumplimiento:","")||"";
      data.result=prompt("Resultado de revisión (Cumple / Seguimiento / Requiere atención):","Seguimiento")||"Seguimiento";
    } else {
      data.warningLevel=prompt("Nivel: Advertencia 1, Advertencia 2 o Tercera incidencia:","Advertencia 1");
      if(data.warningLevel===null)return;
      data.result="Advertencia registrada";
    }
    try{await api("followup/record",{method:"POST",body:data});showAlert("Seguimiento registrado en el historial privado.");}
    catch(error){showAlert(error.message);}
  }

  async function showCreatorFollowup(row) {
    try{
      const result=await api("followup");
      const items=(result.data?.items||[]).filter(item=>item.creatorId===row.creatorId);
      const overlay=document.createElement("div");overlay.className="modal-backdrop";
      const modal=document.createElement("div");modal.className="detail-modal";
      const dismiss=()=>{overlay.remove();document.body.classList.remove("modal-open");};
      const header=document.createElement("div");header.className="detail-header";
      const heading=document.createElement("div");const title=document.createElement("h2");title.textContent="Historial de seguimiento";
      const subtitle=document.createElement("p");subtitle.textContent=row.displayName+" · Código "+row.code;
      heading.append(title,subtitle);const close=document.createElement("button");close.type="button";close.className="modal-close";close.textContent="×";close.setAttribute("aria-label","Cerrar");close.addEventListener("click",dismiss);header.append(heading,close);
      const body=document.createElement("div");body.className="detail-body";
      if(!items.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="Este creador todavía no tiene revisiones ni advertencias registradas.";body.appendChild(empty);}
      items.forEach((item,index)=>{
        const section=document.createElement("section");const h=document.createElement("h3");
        h.textContent=(item.type||"Seguimiento")+" · "+(item.createdAt||"Fecha no disponible");section.appendChild(h);
        const values=item.type==="Revisión trimestral"?[
          ["Período",String(item.periodFrom||"—")+" a "+String(item.periodTo||"—")],
          ["Resultado",item.result],["Ventas revisadas",money(item.salesReviewed)],
          ["Publicaciones generales verificadas",item.generalPosts],["Publicaciones Sager verificadas",item.sagerPosts],
          ["Actividad general",item.generalActivity],["Calidad del contenido",item.contentQuality],
          ["Colaboraciones",item.collaborationsReviewed],["Comportamiento",item.behavior]
        ]:[
          ["Nivel",item.warningLevel],["Resultado",item.result]
        ];
        values.forEach(([label,value])=>{const div=document.createElement("div");div.className="detail-item";const l=document.createElement("span");l.textContent=label;const v=document.createElement("strong");v.textContent=value==null||value===""?"—":String(value);div.append(l,v);section.appendChild(div);});
        const notes=document.createElement("p");notes.className="detail-about";notes.textContent=item.notes||"Sin observaciones adicionales.";section.appendChild(notes);
        const responsible=document.createElement("p");responsible.className="result-count";responsible.textContent="Registrado por: "+(item.responsible||"Administrador");section.appendChild(responsible);
        body.appendChild(section);
      });
      modal.append(header,body);overlay.appendChild(modal);overlay.addEventListener("click",event=>{if(event.target===overlay)dismiss();});
      document.body.appendChild(overlay);document.body.classList.add("modal-open");close.focus();
    }catch(error){showAlert(error.message);}
  }

  function renderPublicationsTable(root,rows) {
    const toolbar=document.createElement("div");toolbar.className="creator-actions";
    const add=document.createElement("button");add.type="button";add.className="primary-button";add.textContent="Registrar publicación";
    add.addEventListener("click",async()=>{
      const code=prompt("Código del creador:");
      if(code===null||!code.trim())return;
      const creators=await api("performance");
      const creator=(creators.data?.items||[]).find(x=>String(x.code||"").toLowerCase()===code.trim().toLowerCase());
      if(!creator||!creator.creatorId){showAlert("No se encontró el código del creador en el registro de rendimiento.");return;}
      const platform=prompt("Plataforma (TikTok, Instagram, Facebook, YouTube u otra):","");
      if(platform===null||!platform.trim())return;
      const category=prompt("Categoría: General o Sager","General");
      if(category===null)return;
      const url=prompt("Enlace público HTTPS de la publicación:");
      if(url===null)return;
      const publishedAt=prompt("Fecha de publicación (AAAA-MM-DD):","");
      if(publishedAt===null)return;
      const requestId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"pub-"+Date.now()+"-"+Math.random().toString(36).slice(2);
      try{
        await api("publications/record",{method:"POST",body:{creatorId:creator.id,type:"",platform:platform.trim(),category:category.trim(),url:url.trim(),publishedAt,requestId}});
        await loadSection("publications");showAlert("Publicación registrada para verificación.");
      }catch(error){showAlert(error.message);}
    });
    toolbar.appendChild(add);root.appendChild(toolbar);
    if(!rows.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="Todavía no hay publicaciones registradas.";root.appendChild(empty);return;}
    const table=document.createElement("table"),thead=document.createElement("thead"),head=document.createElement("tr");
    ["Fecha","Creador","Plataforma","Categoría","Enlace","Estado","Verificación"].forEach(label=>{const th=document.createElement("th");th.textContent=label;head.appendChild(th);});
    thead.appendChild(head);const tbody=document.createElement("tbody");
    rows.forEach(row=>{
      const tr=document.createElement("tr");
      [row.publishedAt,row.code,row.platform,row.category].forEach(value=>{const td=document.createElement("td");td.textContent=value||"—";tr.appendChild(td);});
      const linkCell=document.createElement("td"),link=document.createElement("a");link.href=row.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Abrir publicación";linkCell.appendChild(link);tr.appendChild(linkCell);
      const status=document.createElement("td");status.textContent=row.status||"Pendiente de verificación";tr.appendChild(status);
      const action=document.createElement("td");
      if(row.status==="Pendiente de verificación"){
        const verify=document.createElement("button");verify.type="button";verify.className="button button-secondary";verify.textContent="Verificar";
        verify.addEventListener("click",async()=>{
          const choice=prompt("Escribe Verificada o Rechazada:");
          if(choice===null)return;
          if(!["Verificada","Rechazada"].includes(choice.trim())){showAlert("La opción no es válida.");return;}
          const note=prompt(choice.trim()==="Rechazada"?"Motivo del rechazo:":"Observación (opcional):","")||"";
          if(choice.trim()==="Rechazada"&&!note.trim())return;
          if(!confirm("¿Confirmas marcar esta publicación como "+choice.trim()+"?"))return;
          try{await api("publications/verify",{method:"POST",body:{id:row.id,status:choice.trim(),note}});await loadSection("publications");showAlert("Verificación guardada.");}
          catch(error){showAlert(error.message);}
        });
        action.appendChild(verify);
      }else action.textContent=row.adminNote||"—";
      tr.appendChild(action);tbody.appendChild(tr);
    });
    table.append(thead,tbody);root.appendChild(table);
    const note=document.createElement("p");note.className="result-count";note.textContent="Las publicaciones se registran como pendientes y requieren revisión humana. Solo las verificadas cuentan para el seguimiento.";root.appendChild(note);
  }

  function renderSalesTable(root, rows) {
    const table = document.createElement("table");
    table.className = "data-table payments-table";
    const columns = [
      ["date", "Fecha"], ["orderNumber", "Pedido"], ["creatorName", "Creador"],
      ["code", "Código"], ["setNumber", "Set"], ["productName", "Producto"],
      ["quantity", "Unidades"], ["netSales", "Venta neta"], ["commission", "Comisión"]
    ];
    const thead = document.createElement("thead");
    const head = document.createElement("tr");
    columns.forEach(([, label]) => {
      const th = document.createElement("th"); th.textContent = label; head.appendChild(th);
    });
    thead.appendChild(head);
    const tbody = document.createElement("tbody");
    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(([key]) => {
        const td = document.createElement("td");
        if (key === "netSales" || key === "commission") td.textContent = money(row[key]);
        else if (key === "date") {
          const parsed = new Date(row.date);
          td.textContent = Number.isNaN(parsed.getTime()) ? String(row.date || "—") :
            parsed.toLocaleDateString("es-EC", { year: "numeric", month: "2-digit", day: "2-digit" });
        } else td.textContent = row[key] == null ? "—" : String(row[key]);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.appendChild(table);
    const totals = rows.reduce((sum, row) => ({
      netSales: sum.netSales + Number(row.netSales || 0),
      commission: sum.commission + Number(row.commission || 0),
      units: sum.units + Number(row.quantity || 0)
    }), { netSales: 0, commission: 0, units: 0 });
    const summary = document.createElement("p");
    summary.className = "result-count";
    summary.textContent = "Mostrando " + rows.length + " líneas atribuidas · " +
      totals.units + " unidades · Ventas netas: " + money(totals.netSales) +
      " · Comisiones registradas: " + money(totals.commission) +
      ". Importes históricos del registro financiero.";
    root.appendChild(summary);
  }

  function renderPaymentsTable(root, rows) {
    const table = document.createElement("table");
    table.className = "data-table payments-table";
    const columns = [
      ["requestedAt", "Solicitada"], ["displayName", "Creador"],
      ["code", "Código"], ["amount", "Importe"], ["status", "Estado"]
    ];
    const thead = document.createElement("thead");
    const head = document.createElement("tr");
    columns.forEach(([, label]) => {
      const th = document.createElement("th"); th.textContent = label; head.appendChild(th);
    });
    const actionsHead = document.createElement("th"); actionsHead.textContent = "Revisión"; head.appendChild(actionsHead);
    thead.appendChild(head);
    const tbody = document.createElement("tbody");
    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(([key]) => {
        const td = document.createElement("td");
        td.textContent = key === "amount" ? money(row.amount) : (row[key] || "—");
        if (key === "status") {
          const badge = document.createElement("span");
          badge.className = "status-pill " + (row.status === "Pagada" ? "notification-sent" :
            row.status === "Rechazada" ? "creator-suspended" : "pending");
          badge.textContent = row.status || "—";
          td.textContent = "";
          td.appendChild(badge);
        }
        tr.appendChild(td);
      });
      const actions = document.createElement("td");
      actions.className = "creator-actions";
      if (row.status === "Pagada") {
        const settlement = document.createElement("p");
        settlement.className = "notification-action-note";
        settlement.textContent = "Transferido: " + money(row.transferredAmount) +
          " · Comisión bancaria: " + money(row.bankFee);
        actions.appendChild(settlement);
        const proofNote = document.createElement("p");
        proofNote.className = "notification-action-note";
        proofNote.textContent = "Comprobante guardado en Drive privado";
        actions.appendChild(proofNote);
        if (row.notificationStatus !== "Enviada") {
          const recover = document.createElement("button");
          recover.type = "button";
          recover.className = "row-action";
          recover.textContent = "Recuperar notificación";
          recover.title = "Reconstruye el registro pendiente si hace falta y reintenta el correo sin modificar el pago.";
          recover.addEventListener("click", async () => {
            if (!window.confirm("El pago ya está registrado. Se intentará recuperar y enviar únicamente su notificación pendiente, sin repetir la transferencia. Si un envío anterior quedó bloqueado, podría duplicarse el correo.")) return;
            recover.disabled = true;
            try {
              const result = await api("payments/complete", {
                method: "POST",
                body: { requestId: row.requestId }
              });
              await Promise.all([loadSection("payments"), loadSection("notifications")]);
              showAlert(result.data?.notificationStatus === "Enviada"
                ? "Notificación de pago recuperada y enviada."
                : "El pago permanece registrado; la notificación sigue pendiente de reintento.");
            } catch (error) {
              recover.disabled = false;
              showAlert(error.message || "No se pudo recuperar la notificación.");
            }
          });
          actions.appendChild(recover);
        }
      }
      const bank = row.bank;
      if (bank) {
        const details = document.createElement("details");
        details.className = "payment-bank-details";
        const summary = document.createElement("summary");
        summary.textContent = "Datos bancarios";
        details.appendChild(summary);
        [
          ["Titular", bank.holderName], ["Identificación", bank.identification],
          ["Banco", bank.bank], ["Tipo", bank.accountType],
          ["Cuenta", bank.accountNumber], ["Teléfono", bank.phone],
          ["Representante legal", bank.holderIsGuardian]
        ].forEach(([label, value]) => {
          const line = document.createElement("p");
          line.textContent = label + ": " + (value || "—");
          details.appendChild(line);
        });
        actions.appendChild(details);
      } else {
        const missing = document.createElement("span");
        missing.className = "notification-action-note";
        missing.textContent = "Sin datos bancarios";
        actions.appendChild(missing);
      }

      if (row.status === "Transferencia pendiente") {
        const complete = document.createElement("button");
        complete.type = "button";
        complete.className = "row-action creator-activate";
        complete.textContent = "Registrar transferencia";
        complete.addEventListener("click", () => completePayout(row, complete));
        actions.appendChild(complete);
      }

      if (["Solicitud recibida", "Requiere corrección"].includes(row.status)) {
        const transfer = document.createElement("button");
        transfer.type = "button"; transfer.className = "row-action creator-activate";
        transfer.textContent = "Lista para transferir";
        transfer.disabled = !bank;
        transfer.addEventListener("click", () => updatePayout(row, "Transferencia pendiente", transfer));
        actions.appendChild(transfer);

        const correction = document.createElement("button");
        correction.type = "button"; correction.className = "row-action";
        correction.textContent = "Pedir corrección";
        correction.addEventListener("click", () => updatePayout(row, "Requiere corrección", correction));
        actions.appendChild(correction);

        const reject = document.createElement("button");
        reject.type = "button"; reject.className = "row-action creator-suspend";
        reject.textContent = "Rechazar";
        reject.addEventListener("click", () => updatePayout(row, "Rechazada", reject));
        actions.appendChild(reject);
      }
      tr.appendChild(actions);
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.appendChild(table);
    const count = document.createElement("p");
    count.className = "result-count";
    count.textContent = "Mostrando " + rows.length + " solicitudes de pago";
    root.appendChild(count);
  }

  async function completePayout(row, button) {
    const parseMoney = value => {
      const normalized = String(value || "").trim().replace(",", ".");
      if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(normalized)) return NaN;
      return Math.round(Number(normalized) * 100) / 100;
    };
    const transferredRaw = window.prompt(
      "Importe neto que recibió el creador (USD). La comisión bancaria se registra por separado:",
      Number(row.amount).toFixed(2)
    );
    if (transferredRaw == null) return;
    const transferredAmount = parseMoney(transferredRaw);
    if (!Number.isFinite(transferredAmount) || transferredAmount <= 0) {
      showAlert("El importe transferido no es válido.");
      return;
    }
    const feeRaw = window.prompt(
      "Comisión bancaria real (USD). Si no hubo comisión, escribe 0:",
      "0.00"
    );
    if (feeRaw == null) return;
    const bankFee = parseMoney(feeRaw);
    if (!Number.isFinite(bankFee) || bankFee < 0 ||
        Math.round((transferredAmount + bankFee) * 100) !== Math.round(Number(row.amount) * 100)) {
      showAlert("El importe transferido más la comisión bancaria debe sumar exactamente " + money(row.amount) + ".");
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,image/png,image/jpeg";
    input.hidden = true;
    document.body.appendChild(input);
    const file = await new Promise(resolve => {
      input.addEventListener("change", () => resolve(input.files && input.files[0] || null), { once: true });
      input.click();
    });
    input.remove();
    if (!file) return;
    if (file.size <= 0 || file.size > 1572864) {
      showAlert("El comprobante debe pesar máximo 1,5 MB.");
      return;
    }
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowed.includes(file.type)) {
      showAlert("El comprobante debe ser PDF, PNG o JPG.");
      return;
    }
    if (!window.confirm(
      "Se registrará el pago como realizado.\n\nSolicitado: " + money(row.amount) +
      "\nComisión bancaria: " + money(bankFee) +
      "\nTransferido al creador: " + money(transferredAmount) +
      "\nComprobante: " + file.name + "\n\n¿Confirmas?"
    )) return;

    button.disabled = true;
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("No se pudo leer el comprobante."));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const result = await api("payments/complete", {
        method: "POST",
        body: {
          requestId: row.requestId,
          transferredAmount,
          bankFee,
          proof: { name: file.name, mimeType: file.type, base64 }
        }
      });
      await loadSection("payments");
      showAlert(
        result.data?.notificationStatus === "Enviada"
          ? "Pago registrado y comprobante enviado al creador."
          : "Pago registrado. El correo con el comprobante quedó pendiente de reintento."
      );
    } catch (error) {
      button.disabled = false;
      showAlert(error.message || "No se pudo registrar la transferencia.");
    }
  }

  async function updatePayout(row, status, button) {
    let note = "";
    if (status === "Requiere corrección" || status === "Rechazada") {
      note = window.prompt(status === "Rechazada"
        ? "Indica el motivo del rechazo:"
        : "Indica qué debe corregir el creador:");
      if (note == null) return;
      note = note.trim();
      if (!note || note.length > 500) {
        showAlert("La observación es obligatoria y debe tener hasta 500 caracteres.");
        return;
      }
    } else {
      note = window.prompt("Observación administrativa (opcional):", row.adminNote || "") || "";
    }
    button.disabled = true;
    try {
      const result = await api("payments/update", {
        method: "POST",
        body: { requestId: row.requestId, status, note }
      });
      showAlert(result.data?.duplicate ? "La solicitud ya tenía ese estado." : "Estado de solicitud actualizado: " + status + ".");
      await loadSection("payments");
    } catch (error) {
      button.disabled = false;
      showAlert(error.message);
    }
  }

  function renderCreatorsTable(root, rows) {
    const table = document.createElement("table");
    table.className = "data-table creators-table";
    const columns = [
      ["codigo", "Código"], ["nombre", "Nombre visible"],
      ["status", "Estado"], ["applicationStatus", "Postulación"]
    ];
    const thead = document.createElement("thead");
    const header = document.createElement("tr");
    columns.forEach(([, label]) => {
      const th = document.createElement("th");
      th.textContent = label;
      header.appendChild(th);
    });
    const actionHead = document.createElement("th");
    actionHead.textContent = "Administrar";
    header.appendChild(actionHead);
    thead.appendChild(header);

    const tbody = document.createElement("tbody");
    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(([key]) => {
        const td = document.createElement("td");
        td.textContent = row[key] == null || row[key] === "" ? "—" : String(row[key]);
        if (key === "status") {
          const badge = document.createElement("span");
          badge.className = "status-pill " + (
            row.status === "Activo" ? "creator-active" :
            row.status === "Suspendido" ? "creator-suspended" : "creator-reserved"
          );
          badge.textContent = row.status || "Reservado";
          td.textContent = "";
          td.appendChild(badge);
        }
        tr.appendChild(td);
      });

      const actions = document.createElement("td");
      actions.className = "creator-actions";
      const profile = document.createElement("button");
      profile.type = "button";
      profile.className = "row-action";
      profile.textContent = "Ver ficha";
      profile.addEventListener("click", () => openCreatorProfile(row.codigo));
      actions.appendChild(profile);

      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "row-action";
      edit.textContent = "Editar nombre";
      edit.addEventListener("click", async () => {
        const name = window.prompt("Nombre visible del creador (máximo 40 caracteres):", row.nombre || row.codigo);
        if (name == null || name.trim() === row.nombre) return;
        if (!name.trim() || name.trim().length > 40) {
          showAlert("El nombre visible debe tener entre 1 y 40 caracteres.");
          return;
        }
        await updateCreator(row, { nombre: name.trim() }, edit, "Nombre visible actualizado.");
      });
      actions.appendChild(edit);

      if (row.canActivate) {
        const activate = document.createElement("button");
        activate.type = "button";
        activate.className = "row-action creator-activate";
        activate.textContent = "Activar código";
        activate.addEventListener("click", async () => {
          if (!window.confirm("¿Activar el código " + row.codigo + "? Desde ese momento podrá atribuir ventas y generar comisiones.")) return;
          await updateCreator(row, { activo: true }, activate, "Código activado correctamente.");
        });
        actions.appendChild(activate);
      } else if (row.canSuspend) {
        const suspend = document.createElement("button");
        suspend.type = "button";
        suspend.className = "row-action creator-suspend";
        suspend.textContent = "Suspender";
        suspend.addEventListener("click", async () => {
          if (!window.confirm("¿Suspender el código " + row.codigo + "? Dejará de aceptar nuevas atribuciones.")) return;
          await updateCreator(row, { activo: false }, suspend, "Código suspendido correctamente.");
        });
        actions.appendChild(suspend);
      } else {
        const note = document.createElement("span");
        note.className = "notification-action-note";
        note.textContent = row.applicationStatus === "Aceptada"
          ? "Pendiente de activación" : "Requiere postulación aceptada";
        actions.appendChild(note);
      }
      tr.appendChild(actions);
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.appendChild(table);
    const count = document.createElement("p");
    count.className = "result-count";
    count.textContent = "Mostrando " + rows.length + " de " + state.sectionRows.length + " códigos registrados";
    root.appendChild(count);
  }

  function renderNotificationsTable(root, rows) {
    const table = document.createElement("table");
    table.className = "data-table notification-table";
    const columns = [
      ["createdAt", "Creada"], ["type", "Tipo"], ["recipient", "Destinatario"],
      ["subject", "Asunto"], ["status", "Estado"], ["attempts", "Intentos"],
      ["lastAttempt", "Último intento"], ["error", "Último error"]
    ];
    const thead = document.createElement("thead");
    const header = document.createElement("tr");
    columns.forEach(([, label]) => {
      const th = document.createElement("th");
      th.textContent = label;
      header.appendChild(th);
    });
    const actionHead = document.createElement("th");
    actionHead.textContent = "Acción";
    header.appendChild(actionHead);
    thead.appendChild(header);
    const tbody = document.createElement("tbody");

    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(([key]) => {
        const td = document.createElement("td");
        td.textContent = row[key] == null || row[key] === "" ? "—" : String(row[key]);
        if (key === "status") {
          const badge = document.createElement("span");
          badge.className = "status-pill " + (
            row.status === "Enviada" ? "notification-sent" :
            row.status === "Enviando" ? "notification-sending" : "pending"
          );
          badge.textContent = row.status || "—";
          td.textContent = "";
          td.appendChild(badge);
        }
        tr.appendChild(td);
      });
      const action = document.createElement("td");
      if (row.canRetry) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "row-action";
        button.textContent = "Reintentar envío";
        button.addEventListener("click", async () => {
          if (!window.confirm("¿Reintentar el envío de este correo? Si quedó bloqueado en «Enviando» durante más de 30 minutos, se podrá recuperar. Si el proveedor alcanzó a enviar el correo antes de una interrupción, el reintento podría duplicarlo.")) return;
          button.disabled = true;
          try {
            const result = await api("notifications/retry", {
              method: "POST",
              body: { notificationId: row.id }
            });
            await loadSection("notifications");
            showAlert(result.data?.status === "Enviada"
              ? (result.data?.duplicate ? "El correo ya figuraba como enviado; no se duplicó." : "El correo se envió correctamente.")
              : "El envío no se completó. La notificación permanece pendiente de reintento.");
          } catch (error) {
            button.disabled = false;
            showAlert(error.message || "No se pudo reintentar el envío.");
          }
        });
        action.appendChild(button);
      } else {
        const note = document.createElement("span");
        note.className = "notification-action-note";
        note.textContent = row.status === "Enviada" ? "Sin acción" :
          row.status === "Enviando" ? "Envío en curso" : "Contenido no disponible";
        action.appendChild(note);
      }
      tr.appendChild(action);
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    root.appendChild(table);
    const count = document.createElement("p");
    count.className = "result-count";
    count.textContent = "Mostrando " + rows.length + " de " + state.sectionRows.length + " notificaciones";
    root.appendChild(count);
  }

  function addDetailRow(root, label, value) {
    const item = document.createElement("div"); item.className = "detail-item";
    const name = document.createElement("span"); name.textContent = label;
    const content = document.createElement("strong"); content.textContent = value == null || value === "" ? "—" : String(value);
    item.append(name,content); root.appendChild(item);
  }

  function openApplication(id) {
    const row = state.sectionRows.find(item => item.id === id);
    if (!row) return;
    $("detail-title").textContent = row.fullName || "Postulación";
    const eyebrow = $("application-modal").querySelector(".detail-header .eyebrow");
    if (eyebrow) eyebrow.textContent = "EXPEDIENTE DE POSTULACIÓN";
    $("detail-subtitle").textContent = row.id + " · Recibida " + (row.receivedAt || "—");
    const body = $("detail-body"); body.textContent = "";
    const personal = document.createElement("section");
    personal.innerHTML = '<h3>Información personal</h3>';
    [["Correo",row.email],["País",row.country],["Fecha de nacimiento",row.birthDate],["Estado",row.status],["Tipo de contenido",row.contentType],["Frecuencia de publicación",row.postingFrequency],["Código propuesto",row.preferredCode],["Código asignado",row.assignedCode],["Fecha de decisión",row.decisionDate],["Tipo de rechazo",row.rejectionType],["Fecha para volver a postular",row.reapplyDate],["Motivo interno",row.internalDecisionReason]].forEach(([label,value])=>addDetailRow(personal,label,value));
    body.appendChild(personal);

    const socials = document.createElement("section");
    socials.innerHTML = '<h3>Redes sociales</h3>';
    (row.socialProfiles || []).forEach(profile => {
      const card = document.createElement("article"); card.className = "social-card";
      addDetailRow(card,"Plataforma",profile.platform);
      addDetailRow(card,"Usuario",profile.handle);
      addDetailRow(card,"Seguidores",Number(profile.followers || 0).toLocaleString("es-EC"));
      try {
        const profileUrl = new URL(String(profile.url || ""));
        if (profileUrl.protocol === "https:" || profileUrl.protocol === "http:") {
          const link = document.createElement("a");
          link.href = profileUrl.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Abrir perfil ↗";
          card.appendChild(link);
        } else {
          addDetailRow(card, "Enlace", "URL no válida");
        }
      } catch (error) {
        addDetailRow(card, "Enlace", "URL no válida");
      }
      socials.appendChild(card);
    });
    if (!(row.socialProfiles || []).length) addDetailRow(socials,"Perfiles","No registrados");
    body.appendChild(socials);

    const about = document.createElement("section"); about.innerHTML = '<h3>Presentación</h3>';
    const paragraph = document.createElement("p"); paragraph.className = "detail-about"; paragraph.textContent = row.about || "—"; about.appendChild(paragraph); body.appendChild(about);

    if (row.isMinor) {
      const guardian = document.createElement("section"); guardian.innerHTML = '<h3>Representante legal</h3>';
      [["Nombre",row.guardianName],["Correo",row.guardianEmail],["Relación",row.guardianRelationship]].forEach(([label,value])=>addDetailRow(guardian,label,value));
      body.appendChild(guardian);
    }
    const legal = document.createElement("section"); legal.innerHTML = '<h3>Consentimientos y registro</h3>';
    [["Términos aceptados",row.termsVersion],["Privacidad aceptada",row.privacyVersion],["Fecha de aceptación",row.acceptedAt]].forEach(([label,value])=>addDetailRow(legal,label,value));
    body.appendChild(legal);

    const actions = document.createElement("section");
    actions.className = "application-actions";
    const actionTitle = document.createElement("h3");
    actionTitle.textContent = "Gestión de la postulación";
    actions.appendChild(actionTitle);
    const actionHelp = document.createElement("p");
    actionHelp.className = "detail-about";
    actionHelp.textContent = "Las notas son internas y no se envían al postulante.";
    actions.appendChild(actionHelp);
    const reviewButton = document.createElement("button");
    reviewButton.type = "button";
    reviewButton.className = "primary-button";
    reviewButton.textContent = row.status === "En revisión" ? "Añadir nota interna" : "Marcar como En revisión";
    reviewButton.disabled = !["Pendiente", "En revisión"].includes(row.status);
    reviewButton.addEventListener("click", async () => {
      const note = window.prompt("Escribe la nota interna de revisión (no se enviará al postulante):");
      if (note == null) return;
      if (!note.trim() || note.trim().length > 2000) {
        showAlert("La nota debe tener entre 1 y 2000 caracteres.");
        return;
      }
      reviewButton.disabled = true;
      try {
        const requestId = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : "review-" + Date.now() + "-" + Math.random().toString(36).slice(2);
        await api("applications/review", {
          method: "POST",
          body: { applicationId: row.id, note: note.trim(), requestId }
        });
        closeModal();
        await loadSection("applications");
        showAlert("La postulación quedó En revisión y la nota se guardó en el historial interno.");
      } catch (error) {
        showAlert(error.message || "No se pudo actualizar la postulación.");
        reviewButton.disabled = false;
      }
    });
    actions.appendChild(reviewButton);

    const requestSection = document.createElement("section");
    requestSection.className = "request-info-section";
    const requestHeading = document.createElement("h3");
    requestHeading.textContent = "Solicitar información adicional";
    requestSection.appendChild(requestHeading);
    const requestHelp = document.createElement("p");
    requestHelp.className = "detail-about";
    requestHelp.textContent = row.isMinor
      ? "El correo se enviará al representante legal registrado en el expediente."
      : "El correo se enviará a la dirección registrada por el postulante.";
    requestSection.appendChild(requestHelp);

    const subjectLabel = document.createElement("label");
    subjectLabel.className = "request-field";
    subjectLabel.textContent = "Asunto del correo";
    const subjectInput = document.createElement("input");
    subjectInput.type = "text";
    subjectInput.maxLength = 160;
    subjectInput.value = "Información adicional sobre tu postulación | Sager Store";
    subjectInput.autocomplete = "off";
    subjectLabel.appendChild(subjectInput);
    requestSection.appendChild(subjectLabel);

    const messageLabel = document.createElement("label");
    messageLabel.className = "request-field";
    messageLabel.textContent = "Mensaje personalizado";
    const messageInput = document.createElement("textarea");
    messageInput.rows = 7;
    messageInput.maxLength = 5000;
    messageInput.placeholder = "Explica qué información necesitas y cómo puede enviarla el postulante.";
    messageLabel.appendChild(messageInput);
    requestSection.appendChild(messageLabel);

    const requestButton = document.createElement("button");
    requestButton.type = "button";
    requestButton.className = "primary-button";
    requestButton.textContent = "Enviar solicitud de información";
    requestButton.disabled = !["Pendiente", "En revisión", "Información solicitada"].includes(row.status);
    let requestOperationId = null;
    requestButton.addEventListener("click", async () => {
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();
      if (subject.length < 5 || subject.length > 160) {
        showAlert("El asunto debe tener entre 5 y 160 caracteres.");
        subjectInput.focus();
        return;
      }
      if (message.length < 10 || message.length > 5000) {
        showAlert("El mensaje debe tener entre 10 y 5000 caracteres.");
        messageInput.focus();
        return;
      }
      if (!window.confirm("¿Enviar este correo personalizado al contacto registrado en el expediente?")) return;
      requestButton.disabled = true;
      try {
        if (!requestOperationId) {
          requestOperationId = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : "request-" + Date.now() + "-" + Math.random().toString(36).slice(2);
        }
        const result = await api("applications/request-info", {
          method: "POST",
          body: { applicationId: row.id, subject, message, requestId: requestOperationId }
        });
        const notificationStatus = result.data?.notificationStatus || "";
        const duplicate = result.data?.duplicate === true;
        closeModal();
        await loadSection("applications");
        if (notificationStatus === "Pendiente de reintento" || notificationStatus === "Pendiente") {
          showAlert(duplicate
            ? "Esta solicitud ya estaba registrada. No se volvió a enviar para evitar duplicados; el correo permanece pendiente."
            : "La solicitud quedó registrada, pero el correo no pudo confirmarse. Permanece pendiente de reintento.");
        } else if (notificationStatus === "Enviada") {
          showAlert(duplicate
            ? "Esta solicitud ya había sido enviada. No se generó un correo duplicado."
            : "La solicitud de información se registró y el correo fue enviado.");
        } else {
          showAlert("La solicitud quedó registrada. Revisa el estado de la notificación antes de volver a contactar al postulante.");
        }
      } catch (error) {
        showAlert(error.message || "No se pudo registrar la solicitud de información.");
        requestButton.disabled = false;
      }
    });
    requestSection.appendChild(requestButton);
    actions.appendChild(requestSection);

    const decisionEligible = ["Pendiente", "En revisión", "Información solicitada"].includes(row.status);
    if (decisionEligible) {
      const decisionSection = document.createElement("section");
      decisionSection.className = "request-info-section";
      const decisionHeading = document.createElement("h3");
      decisionHeading.textContent = "Decisión de postulación";
      decisionSection.appendChild(decisionHeading);
      const decisionHelp = document.createElement("p");
      decisionHelp.className = "detail-about";
      decisionHelp.textContent = row.isMinor
        ? "La comunicación de aceptación o rechazo se enviará al representante legal registrado."
        : "La comunicación se enviará al correo registrado por el postulante.";
      decisionSection.appendChild(decisionHelp);

      const acceptButton = document.createElement("button");
      acceptButton.type = "button";
      acceptButton.className = "primary-button";
      acceptButton.textContent = "Aceptar postulación";
      let acceptRequestId = null;
      acceptButton.addEventListener("click", async () => {
        const suggested = String(row.preferredCode || row.fullName || "CREADOR")
          .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
          .toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
        const assignedCode = window.prompt("Código único que se reservará para este creador:", suggested);
        if (assignedCode == null) return;
        const subject = window.prompt("Asunto del correo de aceptación:", "¡Tu postulación fue aceptada! | Sager Store");
        if (subject == null) return;
        const message = window.prompt("Mensaje personalizado para el postulante:", "Nos complace informarte que tu perfil fue seleccionado para formar parte del Programa de Creadores de Sager Store.\n\nHemos reservado tu código personal. Te enviaremos las instrucciones de activación cuando el portal de creadores esté habilitado.");
        if (message == null) return;
        if (!window.confirm("¿Confirmas la aceptación y el envío del correo? El código quedará reservado, pero todavía no estará activo para atribuir ventas.")) return;
        acceptButton.disabled = true;
        try {
          if (!acceptRequestId) acceptRequestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "accept-" + Date.now() + "-" + Math.random().toString(36).slice(2);
          const result = await api("applications/accept", { method: "POST", body: {
            applicationId: row.id, assignedCode, subject, message, requestId: acceptRequestId
          }});
          const status = result.data?.notificationStatus || "";
          closeModal();
          await loadSection("applications");
          showAlert(status === "Enviada"
            ? "Postulación aceptada y código reservado. El correo fue enviado."
            : "Postulación aceptada y código reservado. El correo quedó pendiente de reintento.");
        } catch (error) {
          showAlert(error.message || "No se pudo aceptar la postulación.");
          acceptButton.disabled = false;
        }
      });
      decisionSection.appendChild(acceptButton);

      const rejectButton = document.createElement("button");
      rejectButton.type = "button";
      rejectButton.className = "button button-quiet";
      rejectButton.textContent = "Rechazar postulación";
      let rejectRequestId = null;
      rejectButton.addEventListener("click", async () => {
        const rejectionType = window.prompt("Tipo de rechazo: escribe ordinario (puede volver a postular en 3 meses) o grave (sin nueva postulación):", "ordinario");
        if (rejectionType == null) return;
        const reason = window.prompt("Motivo interno obligatorio (no se enviará al postulante):");
        if (reason == null) return;
        const subject = window.prompt("Asunto del correo de rechazo:", "Resultado de tu postulación | Sager Store");
        if (subject == null) return;
        const message = window.prompt("Mensaje personalizado para el postulante:", "Gracias por tu interés en formar parte del Programa de Creadores de Sager Store. Después de revisar tu perfil, en esta ocasión no podremos aceptar tu postulación. Agradecemos el tiempo que dedicaste a presentar tu candidatura.");
        if (message == null) return;
        if (!window.confirm("¿Confirmas el rechazo? El motivo será privado y solo se guardará en el expediente administrativo.")) return;
        rejectButton.disabled = true;
        try {
          if (!rejectRequestId) rejectRequestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "reject-" + Date.now() + "-" + Math.random().toString(36).slice(2);
          const result = await api("applications/reject", { method: "POST", body: {
            applicationId: row.id, rejectionType: rejectionType.trim().toLowerCase(),
            reason, subject, message, requestId: rejectRequestId
          }});
          const status = result.data?.notificationStatus || "";
          closeModal();
          await loadSection("applications");
          showAlert(status === "Enviada"
            ? "Postulación rechazada y decisión registrada. El correo fue enviado."
            : "Postulación rechazada y decisión registrada. El correo quedó pendiente de reintento.");
        } catch (error) {
          showAlert(error.message || "No se pudo rechazar la postulación.");
          rejectButton.disabled = false;
        }
      });
      decisionSection.appendChild(rejectButton);
      actions.appendChild(decisionSection);
    }

    body.appendChild(actions);

    const historySection = document.createElement("section");
    historySection.className = "application-history";
    const historyHeading = document.createElement("h3");
    historyHeading.textContent = "Historial interno";
    historySection.appendChild(historyHeading);
    const historyList = document.createElement("div");
    historyList.className = "history-list";
    historyList.textContent = "Cargando historial…";
    historySection.appendChild(historyList);
    body.appendChild(historySection);

    $("application-modal").hidden = false;
    document.body.classList.add("modal-open");
    loadApplicationHistory(row.id, historyList);
  }


  async function loadApplicationHistory(applicationId, root) {
    root.textContent = "Cargando historial…";
    try {
      const result = await api("applications/history?applicationId=" + encodeURIComponent(applicationId));
      const items = Array.isArray(result.data?.items) ? result.data.items : [];
      root.textContent = "";
      if (!items.length) {
        const empty = document.createElement("p");
        empty.className = "detail-about";
        empty.textContent = "Todavía no hay movimientos internos registrados para esta postulación.";
        root.appendChild(empty);
        return;
      }
      items.forEach(item => {
        const entry = document.createElement("article");
        entry.className = "history-entry";
        const heading = document.createElement("strong");
        heading.textContent = item.newStatus
          ? (item.previousStatus ? item.previousStatus + " → " : "") + item.newStatus
          : "Nota interna";
        const meta = document.createElement("p");
        meta.className = "history-meta";
        meta.textContent = [item.date, item.actor].filter(Boolean).join(" · ");
        const detail = document.createElement("p");
        detail.className = "history-detail";
        detail.textContent = item.detail || "Sin detalle adicional.";
        entry.append(heading, meta, detail);
        root.appendChild(entry);
      });
    } catch (error) {
      root.textContent = "No se pudo cargar el historial. " + (error.message || "Intenta nuevamente.");
    }
  }

  function closeModal() {
    $("application-modal").hidden = true;
    document.body.classList.remove("modal-open");
  }

  document.addEventListener("click", event => {
    const target = event.target.closest("[data-view]");
    if (target) navigate(target.dataset.view);
  });
  $("refresh-button").addEventListener("click", () => state.view === "overview" ? loadOverview() : loadSection(state.view));
  $("mobile-menu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("search-input").addEventListener("input", renderTable);
  $("status-filter").addEventListener("change", renderTable);
  $("detail-close").addEventListener("click", closeModal);
  $("detail-close-secondary").addEventListener("click", closeModal);
  $("application-modal").addEventListener("click", event => { if (event.target === $("application-modal")) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
  loadOverview();
})();
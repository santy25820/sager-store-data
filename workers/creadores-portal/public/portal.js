(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const token = new URLSearchParams(location.search).get("token") || "";
  const path = location.pathname.replace(/\/$/, "") || "/";
  const forms = ["login-form", "forgot-form", "activate-form", "reset-form"];
  let currentMode = "login";
  let pendingPayoutRequestId = "";
  let pendingPublicationRequestId = "";

  function showMessage(text, type = "") {
    const node = $("message");
    node.textContent = text;
    node.className = "message" + (type ? " " + type : "");
    node.hidden = !text;
  }

  function setBusy(form, busy) {
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = busy;
  }

  async function api(pathname, payload) {
    const response = await fetch(pathname, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload || {})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      throw new Error(result.message || "No se pudo completar la solicitud.");
    }
    return result;
  }

  function selectMode(mode) {
    currentMode = mode;
    forms.forEach(id => { $(id).hidden = id !== mode + "-form"; });
    $("account-panel").hidden = true;
    $("message").hidden = true;
    $("forgot-link").hidden = mode !== "login";
    if (mode === "activate") {
      $("eyebrow").textContent = "ACTIVACIÓN SEGURA";
      $("page-title").textContent = "Activa tu cuenta";
      $("page-intro").textContent = "Establece una contraseña personal para acceder a tu portal.";
    } else if (mode === "reset") {
      $("eyebrow").textContent = "SEGURIDAD DE LA CUENTA";
      $("page-title").textContent = "Nueva contraseña";
      $("page-intro").textContent = "Elige una contraseña nueva para recuperar el acceso.";
    } else if (mode === "forgot") {
      $("eyebrow").textContent = "RECUPERACIÓN SEGURA";
      $("page-title").textContent = "Recupera tu acceso";
      $("page-intro").textContent = "Indica el correo registrado en tu cuenta. Te enviaremos instrucciones si existe una cuenta activa.";
    } else {
      $("eyebrow").textContent = "PORTAL PRIVADO";
      $("page-title").textContent = "Iniciar sesión";
      $("page-intro").textContent = "Accede a tu espacio personal del Programa de Creadores.";
    }
  }

  function bindPasswordForm(formId, endpoint, successText) {
    const form = $(formId);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const password = form.elements.password.value;
      const confirm = form.elements.confirm.value;
      if (password.length < 12 || password.length > 128) {
        showMessage("La contraseña debe tener entre 12 y 128 caracteres.", "error");
        return;
      }
      if (password !== confirm) {
        showMessage("Las contraseñas no coinciden.", "error");
        return;
      }
      setBusy(form, true);
      showMessage("Procesando…");
      try {
        await api(endpoint, { token, password });
        form.reset();
        showMessage(successText, "success");
        if (endpoint === "/auth/activate") {
          window.setTimeout(() => { location.assign("/login"); }, 1800);
        } else {
          window.setTimeout(() => { location.assign("/login"); }, 1800);
        }
      } catch (error) {
        showMessage(error.message, "error");
      } finally {
        setBusy(form, false);
      }
    });
  }

  async function initLogin() {
    selectMode("login");
    $("login-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      setBusy(form, true);
      showMessage("Verificando acceso…");
      try {
        await api("/auth/login", {
          email: form.elements.email.value.trim(),
          password: form.elements.password.value
        });
        form.reset();
        await loadAccount();
      } catch (error) {
        showMessage(error.message, "error");
      } finally {
        setBusy(form, false);
      }
    });
  }

  function initForgot() {
    selectMode("forgot");
    $("forgot-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const email = form.elements.email.value.trim();
      setBusy(form, true);
      showMessage("Procesando solicitud…");
      try {
        const result = await api("/auth/forgot", { email });
        form.reset();
        showMessage(result.message || "Si existe una cuenta activa con ese correo, enviaremos instrucciones para recuperar el acceso.", "success");
      } catch {
        // Mantener una respuesta neutra incluso ante fallos de red o del servicio.
        showMessage("Si existe una cuenta activa con ese correo, enviaremos instrucciones para recuperar el acceso.", "success");
      } finally {
        setBusy(form, false);
      }
    });
  }

  function money(value) {
    return new Intl.NumberFormat("es-EC", {
      style: "currency", currency: "USD", minimumFractionDigits: 2
    }).format(Number(value || 0));
  }

  async function loadDashboard() {
    const loading = $("dashboard-loading");
    const content = $("dashboard-content");
    loading.hidden = false;
    content.hidden = true;
    try {
      const response = await fetch("/api/portal/dashboard", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !result.data) {
        throw new Error(result.message || "No se pudieron cargar tus datos.");
      }
      const data = result.data;
      $("creator-name").textContent = data.displayName || "Creador";
      $("creator-code").textContent = "CÓDIGO " + String(data.code || "");
      $("creator-code-status").textContent = data.codeStatus || "Estado pendiente";
      $("metric-sales-90").textContent = money(data.sales90);
      $("metric-commission-90").textContent = money(data.commission90);
      $("metric-orders-90").textContent = new Intl.NumberFormat("es-EC").format(Number(data.orders90 || 0));
      $("metric-units-90").textContent = new Intl.NumberFormat("es-EC").format(Number(data.units90 || 0));
      $("metric-sales-all").textContent = money(data.salesAllTime);
      $("metric-commission-all").textContent = money(data.commissionAllTime);
      if (data.lastSale) {
        const date = new Date(data.lastSale);
        $("last-sale").textContent = Number.isNaN(date.getTime())
          ? "" : "Última venta atribuida: " + new Intl.DateTimeFormat("es-EC", { dateStyle: "long" }).format(date);
      } else {
        $("last-sale").textContent = "Aún no hay ventas atribuidas registradas.";
      }
      loading.hidden = true;
      content.hidden = false;
      showMessage("Tus datos se han actualizado correctamente.", "success");
    } catch (error) {
      loading.textContent = error.message || "No se pudieron cargar tus datos.";
      showMessage(error.message || "No se pudieron cargar tus datos.", "error");
    }
  }



  async function loadCollaborations() {
    const container = $("creator-collaborations");
    container.textContent = "Cargando colaboraciones…";
    try {
      const response = await fetch("/api/portal/collaborations", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !Array.isArray(result.data?.collaborations)) {
        throw new Error(result.message || "No se pudieron cargar tus colaboraciones.");
      }
      container.replaceChildren();
      if (!result.data.collaborations.length) {
        const empty = document.createElement("p");
        empty.className = "dashboard-note";
        empty.textContent = "Todavía no tienes colaboraciones registradas. Cuando Sager Store apruebe una, aparecerá aquí.";
        container.append(empty);
        return;
      }
      result.data.collaborations.forEach(item => {
        const card = document.createElement("article");
        card.className = "payout-item";
        const top = document.createElement("div");
        top.className = "payout-item-top";
        const title = document.createElement("strong");
        title.textContent = item.productName || "Colaboración Sager Store";
        const status = document.createElement("span");
        status.className = "status-pill";
        status.textContent = item.status || "En revisión";
        top.append(title, status);
        card.append(top);
        if (item.setNumber) {
          const set = document.createElement("p");
          set.className = "dashboard-note";
          set.textContent = "Set LEGO: " + item.setNumber;
          card.append(set);
        }
        const dates = [];
        for (const [label, value] of [["Aprobada", item.createdAt], ["Enviada", item.shippedAt], ["Entregada", item.deliveredAt], ["Cumplida", item.completedAt]]) {
          if (!value) continue;
          const date = new Date(value);
          dates.push(label + ": " + (Number.isNaN(date.getTime()) ? "Fecha no disponible" :
            new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(date)));
        }
        if (dates.length) {
          const dateLine = document.createElement("p");
          dateLine.className = "dashboard-note";
          dateLine.textContent = dates.join(" · ");
          card.append(dateLine);
        }
        if (item.trackingNumber) {
          const tracking = document.createElement("p");
          tracking.className = "dashboard-note";
          tracking.textContent = "Guía de envío: " + item.trackingNumber;
          card.append(tracking);
        }
        if (item.evidenceUrl) {
          const evidence = document.createElement("a");
          evidence.className = "proof-link";
          evidence.href = item.evidenceUrl;
          evidence.target = "_blank";
          evidence.rel = "noopener noreferrer";
          evidence.textContent = "Ver evidencia de contenido";
          card.append(evidence);
        }
        container.append(card);
      });
    } catch (error) {
      container.textContent = error.message || "No se pudieron cargar tus colaboraciones.";
    }
  }

  async function loadPublications() {
    const container=$("creator-publications");
    container.textContent="Cargando publicaciones…";
    try{
      const response=await fetch("/api/portal/publications",{method:"GET",credentials:"same-origin",cache:"no-store",headers:{"Accept":"application/json"}});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||result.success!==true||!Array.isArray(result.data?.items))throw new Error(result.message||"No se pudieron cargar tus publicaciones.");
      container.replaceChildren();
      if(!result.data.items.length){const empty=document.createElement("p");empty.className="dashboard-note";empty.textContent="Todavía no has registrado publicaciones.";container.append(empty);return;}
      result.data.items.forEach(item=>{
        const card=document.createElement("article");card.className="payout-item";
        const top=document.createElement("div");top.className="payout-item-top";
        const title=document.createElement("strong");title.textContent=(item.category==="Sager"?"Contenido de Sager Store":"Contenido general")+" · "+(item.platform||"Red social");
        const status=document.createElement("span");status.className="status-pill";status.textContent=item.status||"Pendiente de verificación";
        top.append(title,status);card.append(top);
        const date=document.createElement("p");date.className="dashboard-note";date.textContent="Publicado: "+(item.publishedAt||"Fecha no disponible");card.append(date);
        const link=document.createElement("a");link.className="proof-link";link.href=item.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Abrir mi publicación";card.append(link);
        container.append(card);
      });
    }catch(error){container.textContent=error.message||"No se pudieron cargar tus publicaciones.";}
  }

  async function loadPayouts() {
    const container = $("payout-history");
    container.textContent = "Cargando historial…";
    try {
      const response = await fetch("/api/portal/payouts", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !result.data) {
        throw new Error(result.message || "No se pudo cargar el historial.");
      }
      const data = result.data;
      const balance = data.balance || {};
      $("payout-generated").textContent = money(balance.generated);
      $("payout-reserved").textContent = money(balance.reserved);
      $("payout-paid").textContent = money(balance.paid);
      $("payout-available").textContent = money(balance.available);
      $("payout-request").disabled = balance.eligible !== true;
      $("payout-eligibility").textContent = balance.eligible === true
        ? "Ya puedes solicitar el pago de tu saldo disponible."
        : "Aún no alcanzas el mínimo de $10 disponibles para solicitar un pago.";
      container.replaceChildren();
      if (!Array.isArray(data.requests) || !data.requests.length) {
        const empty = document.createElement("p");
        empty.className = "dashboard-note";
        empty.textContent = "Todavía no tienes solicitudes de pago.";
        container.append(empty);
      } else {
        data.requests.forEach(item => {
          const card = document.createElement("article");
          card.className = "payout-item";
          const top = document.createElement("div");
          top.className = "payout-item-top";
          const amount = document.createElement("strong");
          amount.textContent = money(item.amount);
          const status = document.createElement("span");
          status.className = "status-pill";
          status.textContent = item.status || "En revisión";
          top.append(amount, status);
          const date = document.createElement("p");
          date.className = "dashboard-note";
          const parsed = new Date(item.requestedAt);
          date.textContent = [
            "Solicitud: " + (Number.isNaN(parsed.getTime())
              ? "Fecha no disponible" : new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(parsed)),
            item.status === "Pagada" ? "Transferido: " + money(item.transferredAmount) : "",
            item.status === "Pagada" && Number(item.bankFee) > 0 ? "Comisión bancaria: " + money(item.bankFee) : ""
          ].filter(Boolean).join(" · ");
          card.append(top, date);
          if (item.status === "Pagada" && item.hasProof === true) {
            const proof = document.createElement("a");
            proof.className = "proof-link";
            proof.href = "/api/portal/payouts/proof?requestId=" + encodeURIComponent(item.requestId);
            proof.textContent = "Ver comprobante de transferencia";
            proof.rel = "noopener noreferrer";
            card.appendChild(proof);
          }
          if (item.note) {
            const note = document.createElement("p");
            note.className = "dashboard-note";
            note.textContent = "Nota de Sager Store: " + item.note;
            card.append(note);
          }
          container.append(card);
        });
      }
    } catch (error) {
      container.textContent = error.message || "No se pudo cargar el historial.";
    }
  }

  function initPayoutControls() {
    $("bank-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $("bank-submit");
      button.disabled = true;
      showMessage("Guardando datos bancarios…");
      const bankDetails = {
        holderName: form.elements.holderName.value.trim(),
        identification: form.elements.identification.value.trim(),
        bank: form.elements.bank.value.trim(),
        accountType: form.elements.accountType.value,
        accountNumber: form.elements.accountNumber.value.trim(),
        phone: form.elements.phone.value.trim(),
        holderIsGuardian: form.elements.holderIsGuardian.checked
      };
      try {
        const result = await api("/api/portal/bank", { bankDetails });
        $("bank-saved").hidden = false;
        $("bank-saved").textContent = "Datos guardados. Cuenta " + result.data.bank + " terminada en " + result.data.last4 + ".";
        form.elements.accountNumber.value = "";
        showMessage("Tus datos bancarios se guardaron de forma privada.", "success");
      } catch (error) {
        showMessage(error.message, "error");
      } finally {
        button.disabled = false;
      }
    });

    $("publication-form").addEventListener("submit",async event=>{
      event.preventDefault();
      const form=event.currentTarget,button=$("publication-submit");
      button.disabled=true;
      const body={platform:form.elements.platform.value,category:form.elements.category.value,url:form.elements.url.value.trim(),publishedAt:form.elements.publishedAt.value};
      try{
        if(!pendingPublicationRequestId)pendingPublicationRequestId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"publication-"+Date.now()+"-"+Math.random().toString(36).slice(2);
        const result=await api("/api/portal/publications",{...body,requestId:pendingPublicationRequestId});
        pendingPublicationRequestId="";
        form.reset();
        $("publication-message").textContent=result.data?.duplicate?"Esta publicación ya estaba registrada.":"Tu publicación fue enviada y quedó pendiente de verificación.";
        await loadPublications();
      }catch(error){
        $("publication-message").textContent=error.message||"No se pudo registrar la publicación.";
      }finally{button.disabled=false;}
    });

    $("payout-request").addEventListener("click", async () => {
      const button = $("payout-request");
      if (button.disabled) return;
      button.disabled = true;
      showMessage("Registrando tu solicitud de pago…");
      try {
        if (!pendingPayoutRequestId) pendingPayoutRequestId = crypto.randomUUID();
        const result = await api("/api/portal/payouts", { requestId: pendingPayoutRequestId });
        pendingPayoutRequestId = "";
        showMessage("Solicitud recibida por " + money(result.data.amount) + ".", "success");
        await loadPayouts();
      } catch (error) {
        showMessage(error.message, "error");
        await loadPayouts();
      }
    });
  }

  async function loadAccount() {
    try {
      const response = await fetch("/auth/me", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.authenticated !== true) {
        selectMode("login");
        return;
      }
      forms.forEach(id => { $(id).hidden = true; });
      $("account-panel").hidden = false;
      $("eyebrow").textContent = "SESIÓN ACTIVA";
      $("page-title").textContent = "Bienvenido";
      $("page-intro").textContent = "Tu acceso al portal está verificado.";
      $("account-email").textContent = result.account?.email || "";
      initPayoutControls();
      await Promise.all([loadDashboard(), loadPayouts(), loadCollaborations(), loadPublications()]);
    } catch {
      selectMode("login");
      showMessage("No se pudo verificar la sesión. Intenta nuevamente.", "error");
    }
  }

  $("logout-button").addEventListener("click", async () => {
    const button = $("logout-button");
    button.disabled = true;
    try {
      await api("/auth/logout", {});
      location.assign("/login");
    } catch (error) {
      showMessage(error.message, "error");
      button.disabled = false;
    }
  });

  if (path === "/activar") {
    selectMode("activate");
    if (!token) {
      $("activate-form").hidden = true;
      showMessage("El enlace está incompleto. Solicita una nueva invitación.", "error");
    } else bindPasswordForm("activate-form", "/auth/activate", "Tu cuenta fue activada. Ya puedes iniciar sesión.");
  } else if (path === "/restablecer") {
    selectMode("reset");
    if (!token) {
      $("reset-form").hidden = true;
      showMessage("El enlace está incompleto. Solicita uno nuevo.", "error");
    } else bindPasswordForm("reset-form", "/auth/reset", "Tu contraseña fue actualizada. Inicia sesión nuevamente.");
  } else if (path === "/olvido") {
    initForgot();
  } else if (path === "/login") {
    initLogin();
  } else {
    $("support-text").hidden = true;
    initLogin();
    loadAccount();
  }
})();

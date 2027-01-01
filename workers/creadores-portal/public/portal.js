(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const token = new URLSearchParams(location.search).get("token") || "";
  const path = location.pathname.replace(/\/$/, "") || "/";
  const forms = ["login-form", "forgot-form", "activate-form", "reset-form"];
  let currentMode = "login";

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
      await loadDashboard();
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

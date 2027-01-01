const ALLOWED_ORIGIN = "https://sagerstore.mitiendanube.com";
const MAX_BODY_BYTES = 32 * 1024;

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, origin, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extra
    }
  });
}

function validOrigin(request) {
  return request.headers.get("Origin") === ALLOWED_ORIGIN;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors(origin) });
    }

    if (!validOrigin(request)) {
      return json({ success: false, message: "Origen no autorizado." }, 403, origin);
    }

    if (request.method === "GET" && url.pathname === "/v1/config") {
      if (!env.SAGER_CREATORS_TURNSTILE_SITE_KEY) {
        return json({ success: false, message: "El servicio aún no está configurado." }, 503, origin);
      }
      return json({
        success: true,
        turnstileSiteKey: env.SAGER_CREATORS_TURNSTILE_SITE_KEY
      }, 200, origin);
    }

    if (request.method !== "POST" || url.pathname !== "/v1/applications") {
      return json({ success: false, message: "Ruta no encontrada." }, 404, origin);
    }

    if (!env.SAGER_APPS_SCRIPT_URL || !env.SAGER_API_SECRET ||
        env.SAGER_API_SECRET.length < 32) {
      return json({ success: false, message: "El servicio de postulaciones aún no está configurado." }, 503, origin);
    }

    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > MAX_BODY_BYTES) {
      return json({ success: false, message: "La solicitud supera el tamaño permitido." }, 413, origin);
    }

    let incoming;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
        return json({ success: false, message: "La solicitud supera el tamaño permitido." }, 413, origin);
      }
      incoming = JSON.parse(raw);
    } catch {
      return json({ success: false, message: "La solicitud no contiene JSON válido." }, 400, origin);
    }

    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
      return json({ success: false, message: "La solicitud no es válida." }, 400, origin);
    }

    const requestId = String(incoming.requestId || "");
    if (!/^[a-zA-Z0-9-]{16,80}$/.test(requestId) ||
        !incoming.application || typeof incoming.application !== "object" ||
        typeof incoming.turnstileToken !== "string") {
      return json({ success: false, message: "Faltan datos requeridos para procesar la postulación." }, 400, origin);
    }

    const payload = {
      action: "creators.apply",
      requestId,
      application: incoming.application,
      turnstileToken: incoming.turnstileToken,
      _sagerAuth: env.SAGER_API_SECRET
    };

    try {
      const upstream = await fetch(env.SAGER_APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow"
      });

      const text = await upstream.text();
      let result;
      try { result = JSON.parse(text); }
      catch { throw new Error("Respuesta no válida del servicio de registro."); }

      if (!upstream.ok || result.success !== true) {
        return json({
          success: false,
          message: result.message || "No se pudo registrar la postulación."
        }, upstream.ok ? 400 : 502, origin);
      }

      return json(result, 200, origin);
    } catch (error) {
      console.error("SAGER creators | intake failure:", String(error));
      return json({
        success: false,
        message: "No pudimos confirmar el registro. Intenta nuevamente en unos minutos."
      }, 502, origin);
    }
  }
};

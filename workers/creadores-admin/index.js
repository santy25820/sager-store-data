const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function getAdminIdentity(ctx, env) {
  if (!ctx.access || typeof ctx.access.getIdentity !== "function") return null;
  const identity = await ctx.access.getIdentity();
  const email = String(identity?.email || "").trim().toLowerCase();
  const allowed = String(env.SAGER_ADMIN_EMAIL || "").trim().toLowerCase();
  if (!email || !allowed || !safeEqual(email, allowed)) return null;
  return { email, name: String(identity?.name || "") };
}

export default {
  async fetch(request, env, ctx) {
    const identity = await getAdminIdentity(ctx, env);
    if (!identity) return new Response("Acceso no autorizado.", { status: 403 });

    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/admin/")) {
      if (!env.SAGER_APPS_SCRIPT_URL || !env.SAGER_API_SECRET ||
          env.SAGER_API_SECRET.length < 32) {
        return json({ success: false, message: "El panel aún no está configurado." }, 503);
      }
      if (request.method !== "GET" && request.method !== "POST") {
        return json({ success: false, message: "Método no permitido." }, 405);
      }
      if (request.method === "POST" && request.headers.get("Origin") !== url.origin) {
        return json({ success: false, message: "Origen no autorizado." }, 403);
      }
      if (request.method === "POST" && !String(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
        return json({ success: false, message: "Tipo de contenido no permitido." }, 415);
      }

      let body = {};
      if (request.method === "POST") {
        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > 48 * 1024) {
          return json({ success: false, message: "La solicitud supera el tamaño permitido." }, 413);
        }
        try { body = raw ? JSON.parse(raw) : {}; }
        catch { return json({ success: false, message: "JSON no válido." }, 400); }
      }

      const payload = {
        action: "creators.admin",
        method: request.method,
        path: url.pathname.replace("/api/admin", ""),
        query: Object.fromEntries(url.searchParams.entries()),
        data: body,
        adminEmail: identity.email,
        _sagerAuth: env.SAGER_API_SECRET
      };

      try {
        const upstream = await fetch(env.SAGER_APPS_SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify(payload),
          redirect: "follow"
        });
        const raw = await upstream.text();
        let result;
        try { result = JSON.parse(raw); }
        catch { throw new Error("Respuesta no válida del registro administrativo."); }
        if (!upstream.ok || result.success !== true) {
          return json({
            success: false,
            message: result.message || "No se pudo completar la operación."
          }, upstream.ok ? 400 : 502);
        }
        return json(result);
      } catch (error) {
        console.error("SAGER creators admin | upstream failure:", String(error));
        return json({
          success: false,
          message: "No se pudo completar la operación. Intenta nuevamente."
        }, 502);
      }
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Método no permitido.", { status: 405 });
    }
    if (!env.ASSETS) return new Response("Interfaz administrativa no configurada.", { status: 503 });
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store, max-age=0");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    return new Response(response.body, { status: response.status, headers });
  }
};

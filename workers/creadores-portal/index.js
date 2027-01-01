import portalHtml from "./public/index.html";
import portalCss from "./public/portal.css";
import portalJs from "./public/portal.js";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0"
};

const PASSWORD_ITERATIONS = 310000;
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const INVITE_SECONDS = 24 * 60 * 60;
const RESET_SECONDS = 60 * 60;
const MAX_BODY_BYTES = 16 * 1024;
const COOKIE_NAME = "__Host-sager_creator_session";

function json(data, status = 200, extra = {}) {
  const headers = new Headers(JSON_HEADERS);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(JSON.stringify(data), { status, headers });
}

function staticAsset(request, pathname) {
  let body;
  let contentType;
  if (["/", "/login", "/activar", "/restablecer", "/olvido"].includes(pathname)) {
    body = portalHtml;
    contentType = "text/html; charset=utf-8";
  } else if (pathname === "/portal.css") {
    body = portalCss;
    contentType = "text/css; charset=utf-8";
  } else if (pathname === "/portal.js") {
    body = portalJs;
    contentType = "text/javascript; charset=utf-8";
  } else {
    return null;
  }
  const headers = new Headers({
    "Content-Type": contentType,
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
  });
  return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
}

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randomToken(size = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return b64url(bytes);
}

function hex(bytes) {
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

async function passwordHash(password, saltHex, iterations = PASSWORD_ITERATIONS) {
  const salt = Uint8Array.from(saltHex.match(/.{2}/g), x => parseInt(x, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return hex(bits);
}

function equal(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function validPassword(value) {
  return typeof value === "string" && value.length >= 12 && value.length <= 128 &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

function cookieValue(request) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === COOKIE_NAME) return part.slice(index + 1).trim();
  }
  return "";
}

function sessionCookie(token, maxAge = SESSION_SECONDS) {
  return `${COOKIE_NAME}=${token}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function clearCookie() {
  return `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function originAllowed(request, env) {
  const expected = String(env.SAGER_PORTAL_ORIGIN || "").replace(/\/$/, "");
  return !!expected && request.headers.get("Origin") === expected;
}

async function readJson(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY_BYTES) throw new Error("too_large");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) throw new Error("too_large");
  try { return raw ? JSON.parse(raw) : {}; } catch { throw new Error("invalid_json"); }
}

function validCreatorId(value) {
  return typeof value === "string" && value.length >= 8 && value.length <= 80 &&
    /^[A-Za-z0-9_-]+$/.test(value);
}

function validRequestId(value) {
  return typeof value === "string" && value.length >= 16 && value.length <= 100 &&
    /^[A-Za-z0-9._:-]+$/.test(value);
}

async function serviceAuthorized(request, env) {
  const expected = String(env.SAGER_PORTAL_SERVICE_SECRET || "");
  const supplied = request.headers.get("X-Sager-Service-Secret") || "";
  return expected.length >= 32 && equal(expected, supplied);
}

async function event(db, creatorId, eventType, actorType = "system", detail = null) {
  try {
    await db.prepare(
      "INSERT INTO creator_security_events (id, creator_id, event_type, occurred_at, actor_type, detail) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), creatorId || null, eventType, new Date().toISOString(), actorType, detail).run();
  } catch {
    // Audit logging must never turn a completed authentication action into a failed response.
  }
}

function portalBase(env) {
  const base = String(env.SAGER_PORTAL_BASE_URL || "").replace(/\/$/, "");
  try {
    const parsed = new URL(base);
    if (parsed.protocol !== "https:" || parsed.origin !== env.SAGER_PORTAL_ORIGIN) return null;
    return base;
  } catch {
    return null;
  }
}

async function issueInvitation(request, env) {
  if (!(await serviceAuthorized(request, env))) return json({ success: false }, 403);
  const body = await readJson(request);
  const creatorId = String(body.creatorId || "");
  const email = String(body.email || "").trim();
  const requestedBy = String(body.requestedBy || "admin").slice(0, 254);
  const requestId = String(body.requestId || "");
  if (!validCreatorId(creatorId) || !validEmail(email) || !validRequestId(requestId)) {
    return json({ success: false, message: "Datos de invitación no válidos." }, 400);
  }
  const base = portalBase(env);
  if (!base) return json({ success: false, message: "Configuración del portal no válida." }, 503);

  const db = env.DB;
  const prior = await db.prepare("SELECT id FROM creator_invitations WHERE request_id = ?").bind(requestId).first();
  if (prior) return json({ success: false, message: "La solicitud ya fue procesada; solicita una nueva invitación." }, 409);

  const existing = await db.prepare("SELECT status FROM creator_accounts WHERE creator_id = ?").bind(creatorId).first();
  if (existing && existing.status !== "invited") {
    return json({ success: false, message: "La cuenta no admite una nueva invitación." }, 409);
  }

  const token = randomToken();
  const tokenHash = await sha256(token);
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + INVITE_SECONDS * 1000).toISOString();
  const accountId = crypto.randomUUID();
  const invitationId = crypto.randomUUID();

  try {
    await db.batch([
      db.prepare(`INSERT INTO creator_accounts
        (id, creator_id, email, email_normalized, status, created_at)
        VALUES (?, ?, ?, ?, 'invited', ?)
        ON CONFLICT(creator_id) DO UPDATE SET email=excluded.email, email_normalized=excluded.email_normalized
        WHERE creator_accounts.status='invited'`)
        .bind(accountId, creatorId, email, email.toLowerCase(), createdAt),
      db.prepare("UPDATE creator_invitations SET revoked_at = ? WHERE creator_id = ? AND used_at IS NULL AND revoked_at IS NULL")
        .bind(createdAt, creatorId),
      db.prepare(`INSERT INTO creator_invitations
        (id, creator_id, token_hash, recipient_email, created_at, expires_at, request_id, requested_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(invitationId, creatorId, tokenHash, email, createdAt, expiresAt, requestId, requestedBy)
    ]);
  } catch {
    return json({ success: false, message: "No se pudo emitir la invitación. Verifica que el correo no esté asignado a otra cuenta." }, 409);
  }

  await event(db, creatorId, "invitation_issued", "admin");
  return json({
    success: true,
    invitationUrl: `${base}/activar?token=${encodeURIComponent(token)}`,
    expiresAt
  });
}

async function issuePasswordReset(request, env) {
  if (!(await serviceAuthorized(request, env))) return json({ success: false }, 403);
  const body = await readJson(request);
  const creatorId = String(body.creatorId || "");
  const requestId = String(body.requestId || "");
  if (!validCreatorId(creatorId) || !validRequestId(requestId)) {
    return json({ success: false, message: "Solicitud no válida." }, 400);
  }
  const account = await env.DB.prepare("SELECT status FROM creator_accounts WHERE creator_id = ?").bind(creatorId).first();
  if (!account || account.status !== "active") return json({ success: false, message: "La cuenta no está disponible." }, 404);
  const prior = await env.DB.prepare("SELECT id FROM creator_password_resets WHERE request_id = ?").bind(requestId).first();
  if (prior) return json({ success: false, message: "La solicitud ya fue procesada." }, 409);

  const base = portalBase(env);
  if (!base) return json({ success: false, message: "Configuración del portal no válida." }, 503);
  const token = randomToken();
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + RESET_SECONDS * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare("UPDATE creator_password_resets SET revoked_at = ? WHERE creator_id = ? AND used_at IS NULL AND revoked_at IS NULL")
      .bind(createdAt, creatorId),
    env.DB.prepare(`INSERT INTO creator_password_resets
      (id, creator_id, token_hash, created_at, expires_at, request_id)
      VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(crypto.randomUUID(), creatorId, await sha256(token), createdAt, expiresAt, requestId)
  ]);
  await event(env.DB, creatorId, "password_reset_issued", "admin");
  return json({ success: true, resetUrl: `${base}/restablecer?token=${encodeURIComponent(token)}`, expiresAt });
}

async function updateInternalAccountStatus(request, env) {
  if (!(await serviceAuthorized(request, env))) return json({ success: false }, 403);
  const body = await readJson(request);
  const creatorId = String(body.creatorId || "");
  const targetStatus = String(body.status || "");
  const requestId = String(body.requestId || "");
  if (!/^[a-f0-9-]{36}$/i.test(creatorId) ||
      !["active", "suspended"].includes(targetStatus) ||
      !validRequestId(requestId)) {
    return json({ success: false, message: "Solicitud de estado no válida." }, 400);
  }

  const account = await env.DB.prepare(
    "SELECT status, password_hash FROM creator_accounts WHERE creator_id = ?"
  ).bind(creatorId).first();
  if (!account) return json({ success: false, code: "account_not_found" }, 404);

  const now = new Date().toISOString();
  if (targetStatus === "suspended") {
    if (account.status === "suspended") {
      return json({ success: true, status: "suspended", duplicate: true });
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE creator_accounts SET status='suspended' WHERE creator_id=? AND status IN ('invited','active')")
        .bind(creatorId),
      env.DB.prepare("UPDATE creator_sessions SET revoked_at=? WHERE creator_id=? AND revoked_at IS NULL")
        .bind(now, creatorId),
      env.DB.prepare("UPDATE creator_invitations SET revoked_at=? WHERE creator_id=? AND used_at IS NULL AND revoked_at IS NULL")
        .bind(now, creatorId),
      env.DB.prepare("UPDATE creator_password_resets SET revoked_at=? WHERE creator_id=? AND used_at IS NULL AND revoked_at IS NULL")
        .bind(now, creatorId)
    ]);
    await event(env.DB, creatorId, "account_suspended", "admin");
    return json({ success: true, status: "suspended", duplicate: false });
  }

  if (account.status === "suspended") {
    await env.DB.batch([
      env.DB.prepare("UPDATE creator_accounts SET status=CASE WHEN password_hash IS NULL OR password_hash='' THEN 'invited' ELSE 'active' END WHERE creator_id=? AND status='suspended'")
        .bind(creatorId),
      env.DB.prepare("UPDATE creator_sessions SET revoked_at=? WHERE creator_id=? AND revoked_at IS NULL")
        .bind(now, creatorId),
      env.DB.prepare("UPDATE creator_invitations SET revoked_at=? WHERE creator_id=? AND used_at IS NULL AND revoked_at IS NULL")
        .bind(now, creatorId),
      env.DB.prepare("UPDATE creator_password_resets SET revoked_at=? WHERE creator_id=? AND used_at IS NULL AND revoked_at IS NULL")
        .bind(now, creatorId)
    ]);
    await event(env.DB, creatorId, "account_reactivated", "admin");
  }
  const refreshed = await env.DB.prepare(
    "SELECT status FROM creator_accounts WHERE creator_id = ?"
  ).bind(creatorId).first();
  return json({ success: true, status: String(refreshed?.status || ""), duplicate: account.status !== "suspended" });
}

async function consumePublicRateLimit(db, keyHash, maximum, nowIso, cutoffIso) {
  await db.prepare(`INSERT INTO creator_public_rate_limits
      (email_key, window_started_at, request_count, updated_at)
    VALUES (?, ?, 1, ?)
    ON CONFLICT(email_key) DO UPDATE SET
      window_started_at = CASE
        WHEN creator_public_rate_limits.window_started_at <= ? THEN excluded.window_started_at
        ELSE creator_public_rate_limits.window_started_at END,
      request_count = CASE
        WHEN creator_public_rate_limits.window_started_at <= ? THEN 1
        ELSE creator_public_rate_limits.request_count + 1 END,
      updated_at = excluded.updated_at`)
    .bind(keyHash, nowIso, nowIso, cutoffIso, cutoffIso).run();
  const row = await db.prepare("SELECT request_count FROM creator_public_rate_limits WHERE email_key = ?")
    .bind(keyHash).first();
  return !!row && Number(row.request_count) <= maximum;
}

async function forgotPassword(request, env, ctx) {
  const generic = {
    success: true,
    message: "Si existe una cuenta activa con ese correo, enviaremos instrucciones para recuperar el acceso."
  };
  const body = await readJson(request);
  const email = String(body.email || "").trim().toLowerCase();
  if (!validEmail(email)) return json(generic);

  const apiSecret = String(env.SAGER_PORTAL_APPS_SCRIPT_SECRET || "");
  const appsScriptUrl = String(env.SAGER_APPS_SCRIPT_URL || "");
  if (apiSecret.length < 32 || !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(appsScriptUrl)) {
    return json(generic);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const cutoffIso = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const emailKey = "email:" + await sha256(apiSecret + ":email:" + email);
  const ip = String(request.headers.get("CF-Connecting-IP") || "unknown");
  const ipKey = "ip:" + await sha256(apiSecret + ":ip:" + ip);
  const emailAllowed = await consumePublicRateLimit(env.DB, emailKey, 3, nowIso, cutoffIso);
  const ipAllowed = await consumePublicRateLimit(env.DB, ipKey, 20, nowIso, cutoffIso);
  if (!emailAllowed || !ipAllowed) return json(generic);

  const requestId = crypto.randomUUID();
  const dispatch = fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "creators.portal.forgot",
      email,
      requestId,
      _sagerAuth: apiSecret
    }),
    redirect: "follow"
  }).catch(() => undefined);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(dispatch);
  return json(generic);
}

async function syncActivatedCreatorRegistry(env, creatorId) {
  const secret = String(env.SAGER_PORTAL_APPS_SCRIPT_SECRET || "");
  const url = String(env.SAGER_APPS_SCRIPT_URL || "");
  if (secret.length < 32 ||
      !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) {
    return false;
  }
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "creators.portal.account.activated",
        creatorId,
        _sagerAuth: secret
      }),
      redirect: "follow"
    });
    const raw = await response.text();
    const result = JSON.parse(raw || "{}");
    return response.ok && result.success === true;
  } catch {
    return false;
  }
}

async function activate(request, env) {
  const body = await readJson(request);
  const token = String(body.token || "");
  const password = body.password;
  if (token.length < 30 || token.length > 200 || !validPassword(password)) {
    return json({ success: false, message: "Enlace o contraseña no válidos." }, 400);
  }
  const tokenHash = await sha256(token);
  const invite = await env.DB.prepare(`SELECT i.id, i.creator_id, i.expires_at, i.used_at, i.revoked_at, a.status
    FROM creator_invitations i JOIN creator_accounts a ON a.creator_id=i.creator_id
    WHERE i.token_hash=?`).bind(tokenHash).first();
  if (!invite || invite.used_at || invite.revoked_at || invite.status !== "invited" ||
      Date.parse(invite.expires_at) <= Date.now()) {
    return json({ success: false, message: "El enlace no es válido o ha vencido. Solicita una nueva invitación." }, 400);
  }
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await passwordHash(password, salt);
  const now = new Date().toISOString();
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE creator_accounts SET status='active', password_hash=?, password_salt=?,
      password_iterations=?, activated_at=?, password_changed_at=?, failed_login_count=0, locked_until=NULL
      WHERE creator_id=? AND status='invited' AND EXISTS
      (SELECT 1 FROM creator_invitations WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?)`)
      .bind(hash, salt, PASSWORD_ITERATIONS, now, now, invite.creator_id, invite.id, now),
    env.DB.prepare("UPDATE creator_invitations SET used_at=? WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?")
      .bind(now, invite.id, now)
  ]);
  if (!(results[0]?.meta?.changes > 0) || !(results[1]?.meta?.changes > 0)) {
    return json({ success: false, message: "El enlace ya fue utilizado o ha vencido." }, 409);
  }
  await event(env.DB, invite.creator_id, "account_activated", "creator");
  const registrySynced = await syncActivatedCreatorRegistry(env, invite.creator_id);
  if (!registrySynced) {
    await event(env.DB, invite.creator_id, "account_registry_sync_pending", "system");
  }
  return json({ success: true, message: "Cuenta activada. Ya puedes iniciar sesión." });
}

async function login(request, env) {
  const body = await readJson(request);
  const email = String(body.email || "").trim().toLowerCase();
  const password = body.password;
  if (!validEmail(email) || typeof password !== "string" || password.length > 128) {
    return json({ success: false, message: "Correo o contraseña incorrectos." }, 401);
  }
  const account = await env.DB.prepare("SELECT * FROM creator_accounts WHERE email_normalized=?").bind(email).first();
  if (!account || account.status !== "active") {
    return json({ success: false, message: "Correo o contraseña incorrectos." }, 401);
  }
  if (account.locked_until && Date.parse(account.locked_until) > Date.now()) {
    return json({ success: false, message: "No se pudo iniciar sesión. Intenta más tarde." }, 429);
  }
  const candidate = await passwordHash(password, account.password_salt, account.password_iterations || PASSWORD_ITERATIONS);
  if (!equal(candidate, account.password_hash || "")) {
    await env.DB.prepare(`UPDATE creator_accounts SET failed_login_count=failed_login_count+1,
      locked_until=CASE WHEN failed_login_count+1>=8 THEN ? ELSE locked_until END
      WHERE id=?`)
      .bind(new Date(Date.now() + 15 * 60 * 1000).toISOString(), account.id).run();
    await event(env.DB, account.creator_id, "login_failed", "creator");
    return json({ success: false, message: "Correo o contraseña incorrectos." }, 401);
  }

  const token = randomToken();
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_SECONDS * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare("UPDATE creator_accounts SET failed_login_count=0, locked_until=NULL, last_login_at=? WHERE id=? AND status='active'")
      .bind(createdAt, account.id),
    env.DB.prepare("INSERT INTO creator_sessions (id, creator_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), account.creator_id, await sha256(token), createdAt, expiresAt)
  ]);
  await event(env.DB, account.creator_id, "login_succeeded", "creator");
  await syncActivatedCreatorRegistry(env, account.creator_id);
  return json({ success: true }, 200, { "Set-Cookie": sessionCookie(token) });
}

async function currentAccount(request, env) {
  const token = cookieValue(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(`SELECT s.id AS session_id, s.creator_id, s.expires_at, a.email, a.status
    FROM creator_sessions s JOIN creator_accounts a ON a.creator_id=s.creator_id
    WHERE s.token_hash=? AND s.revoked_at IS NULL`).bind(tokenHash).first();
  if (!row || row.status !== "active" || Date.parse(row.expires_at) <= Date.now()) return null;
  return row;
}

async function me(request, env) {
  const account = await currentAccount(request, env);
  if (!account) return json({ success: false, authenticated: false }, 401);
  await env.DB.prepare("UPDATE creator_sessions SET last_seen_at=? WHERE id=?")
    .bind(new Date().toISOString(), account.session_id).run();
  await syncActivatedCreatorRegistry(env, account.creator_id);
  return json({ success: true, authenticated: true, account: { email: account.email } });
}

async function portalDashboard(request, env) {
  const account = await currentAccount(request, env);
  if (!account) return json({ success: false, authenticated: false, message: "Inicia sesión para continuar." }, 401);

  const apiSecret = String(env.SAGER_PORTAL_APPS_SCRIPT_SECRET || "");
  const appsScriptUrl = String(env.SAGER_APPS_SCRIPT_URL || "");
  if (apiSecret.length < 32 ||
      !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(appsScriptUrl)) {
    return json({ success: false, message: "El portal todavía no está conectado a sus datos." }, 503);
  }

  const response = await fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "creators.portal.dashboard",
      creatorId: account.creator_id,
      _sagerAuth: apiSecret
    }),
    redirect: "follow"
  });
  const raw = await response.text();
  let result;
  try { result = JSON.parse(raw || "{}"); } catch {
    return json({ success: false, message: "No se pudieron cargar los datos del portal." }, 502);
  }
  if (!response.ok || result.success !== true || !result.data) {
    return json({ success: false, message: "No se pudieron cargar los datos del portal. Contacta a Sager Store si el problema continúa." }, 502);
  }
  return json({ success: true, data: result.data });
}


async function portalAppsScriptAction(request, env, action, body = {}) {
  const account = await currentAccount(request, env);
  if (!account) return json({ success: false, authenticated: false, message: "Inicia sesión para continuar." }, 401);
  const apiSecret = String(env.SAGER_PORTAL_APPS_SCRIPT_SECRET || "");
  const appsScriptUrl = String(env.SAGER_APPS_SCRIPT_URL || "");
  if (apiSecret.length < 32 ||
      !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(appsScriptUrl)) {
    return json({ success: false, message: "El portal todavía no está conectado a sus datos." }, 503);
  }
  const response = await fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, creatorId: account.creator_id, ...body, _sagerAuth: apiSecret }),
    redirect: "follow"
  });
  const raw = await response.text();
  let result;
  try { result = JSON.parse(raw || "{}"); } catch {
    return json({ success: false, message: "No se pudo completar la operación." }, 502);
  }
  if (!response.ok || result.success !== true) {
    const message = typeof result.message === "string" && result.message.length < 240
      ? result.message : "No se pudo completar la operación.";
    return json({ success: false, message }, 400);
  }
  return json({ success: true, data: result.data || {} });
}


async function portalCollaborations(request, env) {
  return portalAppsScriptAction(request, env, "creators.portal.collaborations");
}

async function portalPublications(request, env) {
  return portalAppsScriptAction(request, env, "creators.portal.publications.list");
}

async function submitPortalPublication(request, env) {
  const body = await readJson(request);
  if (typeof body.platform !== "string" || typeof body.category !== "string" ||
      typeof body.url !== "string" || typeof body.publishedAt !== "string" ||
      typeof body.requestId !== "string" || !/^[A-Za-z0-9._:-]{16,100}$/.test(body.requestId)) {
    return json({ success: false, message: "Revisa los datos de la publicación." }, 400);
  }
  return portalAppsScriptAction(request, env, "creators.portal.publications.submit", {
    data: {
      platform: body.platform, category: body.category, url: body.url,
      publishedAt: body.publishedAt, requestId: body.requestId
    }
  });
}

async function savePortalBankDetails(request, env) {
  const body = await readJson(request);
  if (!body.bankDetails || typeof body.bankDetails !== "object" || Array.isArray(body.bankDetails)) {
    return json({ success: false, message: "Revisa los datos bancarios." }, 400);
  }
  return portalAppsScriptAction(request, env, "creators.portal.bank.save", {
    bankDetails: body.bankDetails
  });
}

async function createPortalPayout(request, env) {
  const body = await readJson(request);
  if (typeof body.requestId !== "string" || !/^[A-Za-z0-9._:-]{16,100}$/.test(body.requestId)) {
    return json({ success: false, message: "Identificador de solicitud no válido." }, 400);
  }
  return portalAppsScriptAction(request, env, "creators.portal.payout.create", {
    requestId: body.requestId
  });
}

async function portalPayoutHistory(request, env) {
  return portalAppsScriptAction(request, env, "creators.portal.payout.history");
}

async function portalPayoutProof(request, env) {
  const requestId = String(new URL(request.url).searchParams.get("requestId") || "");
  if (!/^[a-f0-9-]{36}$/i.test(requestId)) {
    return json({ success: false, message: "Solicitud de comprobante no válida." }, 400);
  }
  const proxy = await portalAppsScriptAction(request, env, "creators.portal.payout.proof", { requestId });
  const result = await proxy.json().catch(() => ({}));
  if (!proxy.ok || result.success !== true || !result.data) {
    return json({ success: false, message: result.message || "No se pudo obtener el comprobante." }, proxy.status || 502);
  }
  const mime = String(result.data.mimeType || "").toLowerCase();
  if (!["application/pdf", "image/png", "image/jpeg"].includes(mime) ||
      typeof result.data.base64 !== "string" || result.data.base64.length > 2 * 1024 * 1024) {
    return json({ success: false, message: "El comprobante no tiene un formato válido." }, 502);
  }
  let binary;
  try { binary = atob(result.data.base64); } catch {
    return json({ success: false, message: "No se pudo leer el comprobante." }, 502);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const name = String(result.data.name || "comprobante").replace(/[^\x20-\x7E]|["\\]/g, "_").slice(0, 100);
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Length": String(bytes.length),
      "Content-Disposition": "attachment; filename=\"" + name + "\"",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}


async function logout(request, env) {
  const token = cookieValue(request);
  if (token) {
    await env.DB.prepare("UPDATE creator_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
      .bind(new Date().toISOString(), await sha256(token)).run();
  }
  return json({ success: true }, 200, { "Set-Cookie": clearCookie() });
}

async function resetPassword(request, env) {
  const body = await readJson(request);
  const token = String(body.token || "");
  const password = body.password;
  if (token.length < 30 || token.length > 200 || !validPassword(password)) {
    return json({ success: false, message: "Enlace o contraseña no válidos." }, 400);
  }
  const reset = await env.DB.prepare(`SELECT id, creator_id, expires_at FROM creator_password_resets
    WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL`).bind(await sha256(token)).first();
  if (!reset || Date.parse(reset.expires_at) <= Date.now()) {
    return json({ success: false, message: "El enlace no es válido o ha vencido." }, 400);
  }
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await passwordHash(password, salt);
  const now = new Date().toISOString();
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE creator_accounts SET password_hash=?, password_salt=?, password_iterations=?,
      password_changed_at=?, failed_login_count=0, locked_until=NULL
      WHERE creator_id=? AND status='active' AND EXISTS
      (SELECT 1 FROM creator_password_resets WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?)`)
      .bind(hash, salt, PASSWORD_ITERATIONS, now, reset.creator_id, reset.id, now),
    env.DB.prepare("UPDATE creator_password_resets SET used_at=? WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?")
      .bind(now, reset.id, now),
    env.DB.prepare("UPDATE creator_sessions SET revoked_at=? WHERE creator_id=? AND revoked_at IS NULL")
      .bind(now, reset.creator_id)
  ]);
  if (!(results[0]?.meta?.changes > 0) || !(results[1]?.meta?.changes > 0)) {
    return json({ success: false, message: "El enlace ya fue utilizado o ha vencido." }, 409);
  }
  await event(env.DB, reset.creator_id, "password_reset_completed", "creator");
  return json({ success: true, message: "Contraseña actualizada. Inicia sesión nuevamente." }, 200, { "Set-Cookie": clearCookie() });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") {
      const asset = staticAsset(request, url.pathname);
      if (asset) return asset;
    }
    if (!env.DB) return json({ success: false, message: "Servicio no configurado." }, 503);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Allow": "GET, POST, OPTIONS" } });
    if (request.method === "POST" && !url.pathname.startsWith("/internal/") && !originAllowed(request, env)) {
      return json({ success: false, message: "Origen no autorizado." }, 403);
    }
    if (request.method === "POST" && !String(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return json({ success: false, message: "Tipo de contenido no permitido." }, 415);
    }

    try {
      if (request.method === "POST" && url.pathname === "/internal/invitations") return await issueInvitation(request, env);
      if (request.method === "POST" && url.pathname === "/internal/accounts/status") return await updateInternalAccountStatus(request, env);
      if (request.method === "POST" && url.pathname === "/internal/password-resets") return await issuePasswordReset(request, env);
      if (request.method === "POST" && url.pathname === "/auth/forgot") return await forgotPassword(request, env, ctx);
      if (request.method === "POST" && url.pathname === "/auth/activate") return await activate(request, env);
      if (request.method === "POST" && url.pathname === "/auth/login") return await login(request, env);
      if (request.method === "GET" && url.pathname === "/auth/me") return await me(request, env);
      if (request.method === "GET" && url.pathname === "/api/portal/dashboard") return await portalDashboard(request, env);
      if (request.method === "GET" && url.pathname === "/api/portal/collaborations") return await portalCollaborations(request, env);
      if (request.method === "GET" && url.pathname === "/api/portal/publications") return await portalPublications(request, env);
      if (request.method === "POST" && url.pathname === "/api/portal/publications") return await submitPortalPublication(request, env);
      if (request.method === "POST" && url.pathname === "/api/portal/bank") return await savePortalBankDetails(request, env);
      if (request.method === "POST" && url.pathname === "/api/portal/payouts") return await createPortalPayout(request, env);
      if (request.method === "GET" && url.pathname === "/api/portal/payouts") return await portalPayoutHistory(request, env);
      if (request.method === "GET" && url.pathname === "/api/portal/payouts/proof") return await portalPayoutProof(request, env);
      if (request.method === "POST" && url.pathname === "/auth/logout") return await logout(request, env);
      if (request.method === "POST" && url.pathname === "/auth/reset") return await resetPassword(request, env);
      if (request.method === "GET" && url.pathname === "/health") return json({ success: true, service: "creator-portal-auth" });
      return json({ success: false, message: "No encontrado." }, 404);
    } catch (error) {
      if (error?.message === "too_large") return json({ success: false, message: "Solicitud demasiado grande." }, 413);
      if (error?.message === "invalid_json") return json({ success: false, message: "JSON no válido." }, 400);
      console.error("SAGER creator portal auth failure:", String(error?.message || "unknown"));
      return json({ success: false, message: "No se pudo completar la operación." }, 500);
    }
  }
};

const ALLOWED_HOSTS = new Set(["www.lego.com", "lego.com"]);
const PILOT_PRODUCTS = {
  "10352": "https://www.lego.com/en-us/product/the-simpsons-krusty-burger-10352"
};

function decodeHtml(value) {
  return String(value || "")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&#x2F;/gi, "/")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}
function parseAttributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[match[1].toLowerCase()] = decodeHtml(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}
function normalizePrice(value) {
  if (value === null || value === undefined || value === "") return null;
  const normalized = String(value).replace(/,/g, "").trim();
  if (!/^\d+(?:\.\d{1,4})?$/.test(normalized)) return null;
  const number = Number(normalized);
  return Number.isFinite(number) && number > 0 ? number : null;
}
function findProductOffers(value, found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    for (const item of value) findProductOffers(item, found);
    return found;
  }
  const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
  if (types.some(type => String(type || "").toLowerCase() === "product")) {
    const offers = Array.isArray(value.offers) ? value.offers : [value.offers];
    for (const offer of offers) {
      if (!offer || typeof offer !== "object") continue;
      const price = normalizePrice(offer.price ?? offer.lowPrice);
      if (price !== null) found.push({
        price,
        currency: String(offer.priceCurrency || "").toUpperCase() || null,
        availability: offer.availability || null,
        name: value.name || null
      });
    }
  }
  for (const child of Object.values(value)) findProductOffers(child, found);
  return found;
}
export function parseLegoPricePage(html) {
  const source = String(html || "");
  const structured = [];
  const scripts = source.match(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const script of scripts) {
    const body = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    try { findProductOffers(JSON.parse(decodeHtml(body)), structured); } catch { /* ignore malformed JSON-LD */ }
  }
  if (structured.length) return { ...structured[0], source: "json-ld" };
  const meta = {};
  for (const tag of source.match(/<meta\b[^>]*>/gi) || []) {
    const attrs = parseAttributes(tag);
    const key = String(attrs.property || attrs.name || "").toLowerCase();
    if (key) meta[key] = attrs.content || "";
  }
  const price = normalizePrice(meta["product:price:amount"] || meta["og:price:amount"]);
  if (price !== null) return {
    price,
    currency: String(meta["product:price:currency"] || meta["og:price:currency"] || "").toUpperCase() || null,
    availability: null,
    name: meta["og:title"] || null,
    source: "meta"
  };
  return null;
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}
function validateProductUrl(setNumber, rawUrl) {
  let url;
  try { url = new URL(rawUrl); } catch { return null; }
  if (!ALLOWED_HOSTS.has(url.hostname) || !/^\/(?:en-us|es-us)\/product\//.test(url.pathname)) return null;
  if (!url.pathname.endsWith("-" + setNumber)) return null;
  return url;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ service: "sager-lego-prices", status: "ok", version: 1 });
    }
    if (url.pathname !== "/lookup" || request.method !== "POST") return json({ error: "not_found" }, 404);
    const expected = env.PRICE_API_TOKEN;
    const supplied = request.headers.get("Authorization") || "";
    if (!expected || supplied !== "Bearer " + expected) return json({ error: "unauthorized" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
    const setNumber = String(body?.setNumber || "").trim();
    if (!/^\d{4,6}$/.test(setNumber)) return json({ setNumber: null, status: "INVALID_SET_NUMBER", price: null }, 400);
    const productUrl = body.productUrl || PILOT_PRODUCTS[setNumber];
    if (!productUrl) return json({
      setNumber, status: "PRODUCT_URL_REQUIRED", price: null,
      detail: "Se necesita la URL oficial del producto LEGO para este set."
    }, 422);
    const target = validateProductUrl(setNumber, productUrl);
    if (!target) return json({ setNumber, status: "INVALID_PRODUCT_URL", price: null }, 400);
    let response;
    try {
      response = await fetch(target.toString(), {
        method: "GET",
        headers: { "Accept": "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9" },
        redirect: "follow"
      });
    } catch (error) {
      return json({ setNumber, status: "SOURCE_FETCH_ERROR", price: null, detail: String(error?.message || error) }, 502);
    }
    if (response.status === 403) return json({ setNumber, status: "LEGO_HTTP_BLOCK", httpStatus: 403, price: null });
    if (!response.ok) return json({ setNumber, status: "LEGO_HTTP_ERROR", httpStatus: response.status, price: null });
    const html = await response.text();
    const parsed = parseLegoPricePage(html);
    if (!parsed) return json({
      setNumber, status: "PRICE_NOT_CONFIRMED", httpStatus: response.status, price: null,
      currency: null, checkedAt: new Date().toISOString(), source: target.toString()
    });
    return json({
      setNumber, status: "PRICE_CONFIRMED", httpStatus: response.status,
      price: parsed.price, currency: parsed.currency, name: parsed.name,
      availability: parsed.availability, priceSource: parsed.source,
      checkedAt: new Date().toISOString(), source: target.toString()
    });
  }
};

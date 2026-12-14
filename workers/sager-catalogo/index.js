const STORE_KEY = "catalog:v1";
const SHOP_ORIGIN = "https://sagerstore.mitiendanube.com";
const SITEMAP_URL = SHOP_ORIGIN + "/sitemap.xml";
const MAX_CATEGORY_PAGES = 12;
const FETCH_CONCURRENCY = 6;

function normalizePath(value) {
  try {
    const url = new URL(value, SHOP_ORIGIN);
    if (url.origin !== SHOP_ORIGIN) return null;
    return url.pathname.replace(/\/+$/, "") + "/";
  } catch {
    return null;
  }
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#38;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function isProductUrl(value) {
  const path = normalizePath(value);
  return !!path && /^\/productos\/[^/]+\/$/.test(path);
}

function monthIndex(value) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
}

function currentMonthIndex() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit"
  }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value);
  return year * 12 + month - 1;
}

function parseSitemap(xml) {
  const urls = new Map();
  const blocks = xml.match(/<url\b[^>]*>[\s\S]*?<\/url>/gi) || [];

  for (const block of blocks) {
    const loc = block.match(/<loc>\s*([^<]+)\s*<\/loc>/i);
    if (!loc) continue;

    const url = decodeHtml(loc[1].trim());
    if (!isProductUrl(url)) continue;

    const lastmod = (block.match(/<lastmod>\s*([^<]+)\s*<\/lastmod>/i) || [])[1] || null;
    urls.set(normalizePath(url), { url: SHOP_ORIGIN + normalizePath(url), lastmod });
  }

  return urls;
}

function parseCategoryLinks(html) {
  const found = new Set();
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];
  const allowed = /^(lego-|accesorios-|libros-|linternas-|llaveros-|minifiguras-|peluches-|videojuegos-|cutelings|bricklink|decoracion)/i;

  for (const anchor of anchors) {
    const href = (anchor.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href) continue;

    const decoded = decodeHtml(href.trim());
    let url;
    try { url = new URL(decoded, SHOP_ORIGIN); } catch { continue; }

    if (url.origin !== SHOP_ORIGIN) continue;
    if (url.search || url.hash || url.pathname === "/" || isProductUrl(url.href)) continue;
    if (!allowed.test(url.pathname.replace(/^\/+/, ""))) continue;

    found.add(url.origin + url.pathname);
  }

  return Array.from(found);
}

function parseProductLinks(html) {
  const found = new Set();
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const anchor of anchors) {
    const href = (anchor.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href) continue;

    const decoded = decodeHtml(href.trim());
    let url;
    try { url = new URL(decoded, SHOP_ORIGIN); } catch { continue; }

    if (url.origin !== SHOP_ORIGIN || !isProductUrl(url.href)) continue;
    found.add(url.origin + normalizePath(url.href));
  }

  return Array.from(found);
}

function parseNextPages(html, currentUrl) {
  const found = new Set();
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const anchor of anchors) {
    const href = (anchor.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href) continue;

    let url;
    try { url = new URL(decodeHtml(href.trim()), currentUrl); } catch { continue; }

    if (url.origin !== SHOP_ORIGIN) continue;
    if (!url.searchParams.has("page")) continue;
    if (url.pathname !== new URL(currentUrl).pathname) continue;
    found.add(url.href);
  }

  return Array.from(found);
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "Accept": "text/html,application/xml,text/xml;q=0.9,*/*;q=0.8",
      "User-Agent": "SagerStoreCatalogBot/1.0"
    },
    redirect: "follow"
  });

  if (!response.ok) throw new Error("HTTP " + response.status + " al consultar " + url);
  return response.text();
}

async function discoverFromCategories() {
  const home = await fetchText(SHOP_ORIGIN + "/");
  const categories = Array.from(new Set([
    SHOP_ORIGIN + "/productos/",
    ...parseCategoryLinks(home)
  ]));
  const productUrls = new Set();

  await mapLimit(categories, 4, async (categoryUrl) => {
    let pending = [categoryUrl];
    const visited = new Set();

    for (let page = 0; page < MAX_CATEGORY_PAGES && pending.length; page++) {
      const next = pending.shift();
      if (!next || visited.has(next)) continue;
      visited.add(next);

      try {
        const html = await fetchText(next);
        parseProductLinks(html).forEach((url) => productUrls.add(url));
        parseNextPages(html, next).forEach((url) => {
          if (!visited.has(url)) pending.push(url);
        });
      } catch (error) {
        console.warn("SAGER catalog | No se pudo leer categoría:", next, String(error));
      }
    }
  });

  return productUrls;
}

async function mapLimit(items, limit, callback) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await callback(items[index], index);
    }
  });
  await Promise.all(workers);
}

async function readStore(env) {
  const stored = await env.CATALOGO_KV.get(STORE_KEY, "json");
  return stored && stored.products ? stored : {
    version: 1,
    generatedAt: null,
    products: {}
  };
}

async function scanProduct(url, sitemapMeta, previous) {
  const path = normalizePath(url);
  const html = await fetchText(url);
  const match = /<!--\s*SAGER_LANZAMIENTO:(\d{4}-\d{2})\s*-->/.exec(html);
  const marker = match ? match[1] : null;

  const record = {
    path,
    lastmod: sitemapMeta && sitemapMeta.lastmod || null,
    scannedAt: new Date().toISOString(),
    launchMonth: null,
    expiredLaunchMonth: previous && previous.expiredLaunchMonth || null,
    status: "pending"
  };

  if (!marker) return record;

  if (record.expiredLaunchMonth === marker) {
    record.status = "expired";
    return record;
  }

  const launchIndex = monthIndex(marker);
  if (launchIndex === null) return record;

  if (record.expiredLaunchMonth && record.expiredLaunchMonth !== marker) {
    record.expiredLaunchMonth = null;
  }

  if (currentMonthIndex() - launchIndex >= 2) {
    record.expiredLaunchMonth = marker;
    record.status = "expired";
    return record;
  }

  record.launchMonth = marker;
  record.status = "active";
  return record;
}

async function runScan(env) {
  const existing = await readStore(env);
  const sitemapResponse = await fetch(SITEMAP_URL, {
    headers: { "Accept": "application/xml,text/xml,*/*" }
  });

  if (!sitemapResponse.ok) throw new Error("No se pudo consultar el sitemap: HTTP " + sitemapResponse.status);

  const xml = await sitemapResponse.text();
  if (!/<urlset\b/i.test(xml)) throw new Error("La respuesta del sitemap no contiene <urlset>.");

  const sitemapProducts = parseSitemap(xml);
  const categoryProducts = await discoverFromCategories();
  const allUrls = new Map(sitemapProducts);

  for (const url of categoryProducts) {
    const path = normalizePath(url);
    if (path && !allUrls.has(path)) allUrls.set(path, { url, lastmod: null });
  }

  const entries = Array.from(allUrls.entries());
  let scanned = 0;
  let failed = 0;

  await mapLimit(entries, FETCH_CONCURRENCY, async ([path, meta]) => {
    const previous = existing.products[path];
    const changed = !previous || !meta.lastmod || meta.lastmod !== previous.lastmod;

    if (!changed) return;

    try {
      existing.products[path] = await scanProduct(meta.url, meta, previous);
      scanned++;
    } catch (error) {
      failed++;
      console.warn("SAGER catalog | Error al revisar producto:", meta.url, String(error));
    }
  });

  existing.version = 1;
  existing.generatedAt = new Date().toISOString();
  existing.stats = {
    discovered: allUrls.size,
    scanned,
    failed,
    fromSitemap: sitemapProducts.size,
    fromCategories: categoryProducts.size
  };

  await env.CATALOGO_KV.put(STORE_KEY, JSON.stringify(existing));
  return existing.stats;
}

function corsHeaders(origin) {
  const allowed = origin === SHOP_ORIGIN ? origin : SHOP_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "GET" || url.pathname !== "/catalog.json") {
      return new Response("Not found", { status: 404 });
    }

    if (origin && origin !== SHOP_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const store = await readStore(env);
      const products = {};

      for (const [path, record] of Object.entries(store.products)) {
        if (record.status === "active" && record.launchMonth) {
          products[path] = { launchMonth: record.launchMonth };
        }
      }

      return new Response(JSON.stringify({
        version: store.version,
        generatedAt: store.generatedAt,
        products
      }), {
        headers: {
          ...corsHeaders(origin),
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=300, s-maxage=300"
        }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: "catalog_unavailable" }), {
        status: 503,
        headers: {
          ...corsHeaders(origin),
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }
  },

  async scheduled(controller, env, context) {
    context.waitUntil(runScan(env));
  }
};

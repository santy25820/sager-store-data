import { extractLaunchMarkerFromSkus } from "./marker.mjs";
import { selectAuditBatch, removeArchivedFromQueue } from "./audit.mjs";
import { fetchLegoNewProducts, fetchLegoLastChanceProducts } from "./lego-source.mjs";
import { mergeLegoSourceData, resolveLaunchLifecycle, expireLaunchRecords } from "./lego-sync.mjs";

const STORE_KEY = "catalog:v1";
const SHOP_ORIGIN = "https://sagerstore.mitiendanube.com";
const SITEMAP_URL = SHOP_ORIGIN + "/sitemap.xml";
const CATEGORY_PAGES_PER_RUN = 4;
// Mantener el lote pequeño: la frecuencia del Cron se configura por separado
// en wrangler.toml.example y no debe acortarse sin pruebas de capacidad.
const PRODUCTS_PER_RUN = 8;
// Cuatro fichas por ejecución se reservan para una auditoría rotativa del HTML público.
// Las cuatro restantes mantienen el avance de la cola histórica.
const AUDIT_PRODUCTS_PER_RUN = 4;
// En el primer ciclo se comprueba el producto usado para validar el formato SKU.
// Después, el cursor persistido en KV controla la rotación y esta ruta deja de intervenir.
const AUDIT_START_PATH = "/productos/lego-minecraft-ataque-en-el-bosque-21599/";
const RESCAN_DAYS_WITHOUT_LASTMOD = 30;
// Incrementar esta versión fuerza una revisión única de fichas ya registradas.
const PRODUCT_SCAN_VERSION = 3;
const LEGO_SOURCE_CATALOG_URL = "https://raw.githubusercontent.com/santy25820/sager-store-data/main/productos/datos-lego.json";
const LEGO_SOURCE_SYNC_INTERVAL = 6 * 60 * 60 * 1000;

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
  return value.replace(/&amp;/g, "&").replace(/&#38;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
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
    timeZone: "America/Guayaquil", year: "numeric", month: "2-digit"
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
  const found = new Set([SHOP_ORIGIN + "/productos/"]);
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];
  const allowed = /^(lego-|accesorios-|libros-|linternas-|llaveros-|minifiguras-|peluches-|videojuegos-|cutelings|bricklink|decoracion)/i;

  for (const anchor of anchors) {
    const href = (anchor.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href) continue;
    let url;
    try { url = new URL(decodeHtml(href.trim()), SHOP_ORIGIN); } catch { continue; }
    if (url.origin !== SHOP_ORIGIN || url.search || url.hash || isProductUrl(url.href)) continue;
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
    let url;
    try { url = new URL(decodeHtml(href.trim()), SHOP_ORIGIN); } catch { continue; }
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
    if (url.origin !== SHOP_ORIGIN || !url.searchParams.has("page")) continue;
    if (url.pathname !== new URL(currentUrl).pathname) continue;
    found.add(url.href);
  }
  return Array.from(found);
}

async function fetchText(url, accept) {
  const response = await fetch(url, {
    headers: {
      "Accept": accept || "text/html,application/xml,text/xml;q=0.9,*/*;q=0.8",
      "User-Agent": "SagerStoreCatalogBot/1.0"
    },
    redirect: "follow"
  });
  if (!response.ok) throw new Error("HTTP " + response.status + " al consultar " + url);
  return response.text();
}

async function readStore(env) {
  const stored = await env.ETIQUETAS_KV.get(STORE_KEY, "json");

  // Solo inicializar cuando la clave realmente no existe. Si hay datos pero
  // su estructura no es válida, detener el escaneo para no sobrescribirlos.
  if (stored === null) {
    return {
      version: 1,
      generatedAt: null,
      products: {},
      pendingProducts: [],
      categoryQueue: [],
      categoryIndex: 0,
      auditCursorPath: null
    };
  }

  if (!stored || typeof stored !== "object" || Array.isArray(stored) ||
      !stored.products || typeof stored.products !== "object" ||
      Array.isArray(stored.products)) {
    throw new Error("La estructura existente de catalog:v1 no es válida; se evita modificar el KV.");
  }

  // Completar solo propiedades ausentes. Si una propiedad de estado existe
  // pero tiene un tipo inesperado, detenerse en vez de descartar la cola histórica.
  if ("pendingProducts" in stored && !Array.isArray(stored.pendingProducts)) {
    throw new Error("pendingProducts no es una lista válida; se evita modificar el KV.");
  }
  if ("categoryQueue" in stored && !Array.isArray(stored.categoryQueue)) {
    throw new Error("categoryQueue no es una lista válida; se evita modificar el KV.");
  }
  if (!("pendingProducts" in stored)) stored.pendingProducts = [];
  if (!("categoryQueue" in stored)) stored.categoryQueue = [];
  if ("auditCursorPath" in stored && stored.auditCursorPath !== null && typeof stored.auditCursorPath !== "string") {
    throw new Error("auditCursorPath no es válido; se evita modificar el KV.");
  }
  if (!("auditCursorPath" in stored)) stored.auditCursorPath = null;

  if (stored.pendingProducts.some((item) =>
    !item || typeof item !== "object" || typeof item.path !== "string" || typeof item.url !== "string"
  )) {
    throw new Error("pendingProducts contiene elementos no válidos; se evita modificar el KV.");
  }
  if (stored.categoryQueue.some((url) => typeof url !== "string")) {
    throw new Error("categoryQueue contiene elementos no válidos; se evita modificar el KV.");
  }

  if ("categoryIndex" in stored) {
    const index = Number(stored.categoryIndex);
    if (!Number.isInteger(index) || index < 0) {
      throw new Error("categoryIndex no es válido; se evita modificar el KV.");
    }
    stored.categoryIndex = index;
  } else {
    stored.categoryIndex = 0;
  }

  return stored;
}

function enqueueProduct(store, meta, priority) {
  const path = normalizePath(meta.url);
  if (!path) return;
  const existingIndex = store.pendingProducts.findIndex((item) => item.path === path);
  if (existingIndex >= 0) {
    if (priority && existingIndex > 0) {
      const [existing] = store.pendingProducts.splice(existingIndex, 1);
      store.pendingProducts.unshift(existing);
    }
    return;
  }
  const item = { path, url: meta.url, lastmod: meta.lastmod || null };
  if (priority) store.pendingProducts.unshift(item);
  else store.pendingProducts.push(item);
}

async function scanProduct(item, previous) {
  const html = await fetchText(item.url, "text/html,*/*;q=0.8");
  const marker = extractLaunchMarkerFromSkus(html);

  const record = {
    ...(previous && typeof previous === "object" ? previous : {}),
    path: item.path,
    lastmod: item.lastmod || null,
    scannedAt: new Date().toISOString(),
    scanVersion: PRODUCT_SCAN_VERSION,
    launchMonth: previous && previous.launchMonth || null,
    expiredLaunchMonth: previous && previous.expiredLaunchMonth || null,
    status: previous && previous.status === "expired"
      ? "expired"
      : (previous && previous.launchMonth ? "active" : "pending")
  };

  const effectiveLaunchMonth = marker || record.launchMonth;
  if (!effectiveLaunchMonth) return record;

  const lifecycle = resolveLaunchLifecycle(
    effectiveLaunchMonth,
    currentMonthIndex(),
    record.expiredLaunchMonth
  );
  record.expiredLaunchMonth = lifecycle.expiredLaunchMonth;
  record.status = lifecycle.status;
  if (marker && lifecycle.status === "active") {
    record.launchMonth = marker;
  }
  return record;
}

async function syncOfficialLegoSources(store) {
  const previousSync = Date.parse(store.legoSourceSyncAt || "");
  if (previousSync && Date.now() - previousSync < LEGO_SOURCE_SYNC_INTERVAL) {
    return store.legoSourceStats || null;
  }

  const legoFetch = (url, init = {}) => fetch(url, {
    ...init,
    redirect: "follow",
    headers: {
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "es-US,es;q=0.9,en-US;q=0.8,en;q=0.7",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ...(init.headers || {})
    }
  });

  const [catalogText, preorderCatalog, retirementCatalog] = await Promise.all([
    fetchText(LEGO_SOURCE_CATALOG_URL, "application/json,*/*"),
    fetchLegoNewProducts({ maxPages: 20, fetchImpl: legoFetch }),
    fetchLegoLastChanceProducts({ maxPages: 8, fetchImpl: legoFetch })
  ]);

  let catalog;
  try {
    catalog = JSON.parse(catalogText);
  } catch {
    throw new Error("datos-lego.json no contiene JSON válido; se conserva el último catálogo de etiquetas.");
  }
  if (!catalog || !catalog.products || typeof catalog.products !== "object") {
    throw new Error("datos-lego.json no contiene un mapa products válido.");
  }
  if (!preorderCatalog.complete || !preorderCatalog.totalCount ||
      preorderCatalog.loadedCount !== preorderCatalog.totalCount) {
    throw new Error("La extracción de preventas LEGO no está completa; se conserva el último catálogo de etiquetas.");
  }
  if (!retirementCatalog.complete || !retirementCatalog.totalCount ||
      retirementCatalog.loadedCount < retirementCatalog.totalCount) {
    throw new Error("La extracción de retiradas LEGO no está completa; se conserva el último catálogo de etiquetas.");
  }

  const checkedAt = new Date().toISOString();
  const merged = mergeLegoSourceData(
    store.products,
    catalog,
    preorderCatalog.products,
    retirementCatalog.products,
    checkedAt
  );
  store.products = merged.products;
  store.legoSourceSyncAt = checkedAt;
  store.legoSourceStats = {
    checkedAt,
    preorderCatalogCount: preorderCatalog.totalCount,
    preorderProductsExtracted: preorderCatalog.loadedCount,
    retirementCategoryCount: retirementCatalog.totalCount,
    retirementProductsDetected: retirementCatalog.products.length,
    ...merged.stats
  };
  console.log("SAGER etiquetas | Fuentes LEGO sincronizadas", store.legoSourceStats);
  return store.legoSourceStats;
}

async function runScan(env) {
  const store = await readStore(env);

  const xml = await fetchText(SITEMAP_URL, "application/xml,text/xml,*/*");
  if (!/<urlset\b/i.test(xml)) throw new Error("El sitemap no contiene un <urlset> válido.");
  const sitemapProducts = parseSitemap(xml);
  const legoSourceStats = await syncOfficialLegoSources(store);

  // El ciclo de NOVEDAD se evalúa sobre todo el catálogo en cada ejecución,
  // sin esperar a que la auditoría HTTP alcance cada ficha individual.
  const lifecycleSweep = expireLaunchRecords(store.products, currentMonthIndex());
  store.products = lifecycleSweep.products;

  const home = await fetchText(SHOP_ORIGIN + "/", "text/html,*/*");
  const categoryLinks = parseCategoryLinks(home);
  const knownCategories = new Set(store.categoryQueue);
  for (const category of categoryLinks) {
    if (!knownCategories.has(category)) {
      store.categoryQueue.push(category);
      knownCategories.add(category);
    }
  }

  for (const [path, meta] of sitemapProducts) {
    const previous = store.products[path];
    // Un producto cuyo periodo de etiqueta terminó queda archivado. No se
    // vuelve a encolar por lastmod: conserva su histórico sin consumir consultas.
    if (previous && previous.status === "expired") continue;
    const scannedAt = previous && Date.parse(previous.scannedAt || "");
    const oldWithoutLastmod = !meta.lastmod &&
      (!scannedAt || Date.now() - scannedAt > RESCAN_DAYS_WITHOUT_LASTMOD * 86400000);
    // No forzar un reescaneo masivo al cambiar el lector. Los productos editados
    // se detectan por lastmod; los que no lo incluyen se revisan cada 30 días.
    // Los registros nuevos reciben PRODUCT_SCAN_VERSION.
    const needsVersionRescan = !previous || previous.scanVersion == null;
    const changed = needsVersionRescan || (meta.lastmod && meta.lastmod !== previous.lastmod) || oldWithoutLastmod;
    if (changed) enqueueProduct(store, meta, !!meta.lastmod && !!previous);
  }

  let categoriesVisited = 0;
  const categoryCount = Math.min(CATEGORY_PAGES_PER_RUN, store.categoryQueue.length);
  for (let i = 0; i < categoryCount; i++) {
    const categoryUrl = store.categoryQueue[store.categoryIndex % store.categoryQueue.length];
    store.categoryIndex = (store.categoryIndex + 1) % store.categoryQueue.length;
    categoriesVisited++;

    try {
      const html = await fetchText(categoryUrl, "text/html,*/*");
      for (const productUrl of parseProductLinks(html)) {
        const path = normalizePath(productUrl);
        if (!store.products[path]) enqueueProduct(store, { url: productUrl, lastmod: null }, true);
      }
      for (const nextPage of parseNextPages(html, categoryUrl)) {
        if (!knownCategories.has(nextPage)) {
          store.categoryQueue.push(nextPage);
          knownCategories.add(nextPage);
        }
      }
    } catch (error) {
      console.warn("SAGER etiquetas | No se pudo leer categoría:", categoryUrl, String(error));
    }
  }

  // Auditoría rotativa independiente de lastmod: consulta directamente fichas
  // públicas y compara sus SKU aunque el sitemap no refleje la edición.
  const audit = selectAuditBatch(
    sitemapProducts,
    store.auditCursorPath,
    AUDIT_PRODUCTS_PER_RUN,
    AUDIT_START_PATH,
    (path) => !store.products[path] || store.products[path].status !== "expired"
  );
  store.auditCursorPath = audit.cursor;

  // Si una ficha auditada también estaba pendiente, se procesa una sola vez
  // en este ciclo y se retira solo esa entrada; el resto de la cola conserva su orden.
  // Limpiar también entradas antiguas que ya estuvieran en cola al archivarse.
  store.pendingProducts = removeArchivedFromQueue(store.pendingProducts, store.products);
  const auditedPaths = new Set(audit.items.map((item) => item.path));
  store.pendingProducts = store.pendingProducts.filter((item) => !auditedPaths.has(item.path));

  let scanned = 0;
  let failed = 0;
  const queueBatch = store.pendingProducts.splice(0, PRODUCTS_PER_RUN - audit.items.length);
  const batch = audit.items.concat(queueBatch);

  for (const item of batch) {
    try {
      store.products[item.path] = await scanProduct(item, store.products[item.path]);
      scanned++;
    } catch (error) {
      failed++;
      store.pendingProducts.push(item);
      console.warn("SAGER etiquetas | Error al revisar producto:", item.url, String(error));
    }
  }

  store.version = 1;
  store.generatedAt = new Date().toISOString();
  store.stats = {
    discoveredInSitemap: sitemapProducts.size,
    knownProducts: Object.keys(store.products).length,
    activeLabelProducts: Object.values(store.products).filter((item) => item && item.status === "active" && item.launchMonth).length,
    archivedProducts: Object.values(store.products).filter((item) => item && item.status === "expired").length,
    untaggedProducts: Object.values(store.products).filter((item) => item && item.status !== "expired" && item.status !== "active").length,
    scannedThisRun: scanned,
    auditedThisRun: audit.items.length,
    queuedThisRun: queueBatch.length,
    auditCursorPath: store.auditCursorPath,
    failedThisRun: failed,
    pendingProducts: store.pendingProducts.length,
    categoriesVisitedThisRun: categoriesVisited,
    knownCategoryPages: store.categoryQueue.length,
    legoSourceSync: legoSourceStats || store.legoSourceStats || null
  };

  await env.ETIQUETAS_KV.put(STORE_KEY, JSON.stringify(store));
  return store.stats;
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": SHOP_ORIGIN,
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
      return new Response(null, { status: 204, headers: corsHeaders() });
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
        const needsReview = !!(record.legoSource && record.legoSource.needsReview);
        const launchMonth = !needsReview && record.status === "active" ? record.launchMonth : null;
        const retirement = !needsReview && record.retirement && record.retirement.detected === true
          ? { detected: true, detectedAt: record.retirement.detectedAt || null }
          : null;
        if (launchMonth || retirement || needsReview) {
          products[path] = {
            ...(launchMonth ? { launchMonth } : {}),
            ...(retirement ? { retirement } : {}),
            ...(needsReview ? { needsReview: true } : {})
          };
        }
      }
      return new Response(JSON.stringify({
        version: store.version,
        generatedAt: store.generatedAt,
        stats: store.stats || null,
        products
      }), {
        headers: {
          ...corsHeaders(),
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=300, s-maxage=300"
        }
      });
    } catch {
      return new Response(JSON.stringify({ error: "catalog_unavailable" }), {
        status: 503,
        headers: {
          ...corsHeaders(),
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }
  },

  async scheduled(controller, env) {
    console.log("SAGER etiquetas | Cron iniciado", {
      cron: controller.cron,
      scheduledTime: new Date(controller.scheduledTime).toISOString()
    });

    try {
      const stats = await runScan(env);
      console.log("SAGER etiquetas | Escaneo completado", stats);
    } catch (error) {
      console.error(
        "SAGER etiquetas | Error en el escaneo:",
        error && error.stack ? error.stack : String(error)
      );
      throw error;
    }
  }
};

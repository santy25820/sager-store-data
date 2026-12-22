import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const STORE_ORIGIN = 'https://sagerstore.mitiendanube.com';
const STORE_PRODUCTS_API = STORE_ORIGIN + '/api/2026-11/products';
const SITEMAP_URL = process.env.SAGER_SITEMAP_URL || STORE_ORIGIN + '/sitemap.xml';
const OUTPUT = resolve('productos/datos-lego.json');
const LEGO_ENDPOINT = 'https://www.lego.com/api/graphql';
const LEGO_QUERY = 'query getSetBuildingInstructions($setNumber: String!) { customerService { getBuildingInstructionsForSet(setNumber: $setNumber) { status data { name setNumber year ageRating setImage { src alt } setPieceCount theme { themeName } buildingInstructions { isAdditionalInfoBooklet sequence { total element } pdf { coverImage { src alt } pdfUrl fileSize } } } } } }';
const MAX_LOOKUPS = Math.max(1, Number(process.env.MAX_LOOKUPS || 300));
const CONCURRENCY = Math.max(1, Math.min(6, Number(process.env.CONCURRENCY || 4)));
const SUCCESS_TTL = 90 * 24 * 60 * 60 * 1000;
const PARTIAL_TTL = 14 * 24 * 60 * 60 * 1000;
const RETRY_TTL = 14 * 24 * 60 * 60 * 1000;
const now = Date.now();

function log(...args) { console.log('[SAGER LEGO]', ...args); }

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'SagerStore-ProductDataBot/1.0 (+https://sagerstore.mitiendanube.com)' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' al consultar ' + url);
  return response.text();
}

function locations(xml) {
  return [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)]
    .map(match => match[1].replaceAll('&amp;', '&').trim());
}

async function collectSitemapProductUrls(sitemapUrl, visited = new Set(), depth = 0) {
  if (visited.has(sitemapUrl) || depth > 4) return [];
  visited.add(sitemapUrl);
  const xml = await fetchText(sitemapUrl);
  const locs = locations(xml);
  if (/<sitemapindex\b/i.test(xml)) {
    const nested = await Promise.all(locs.map(url => collectSitemapProductUrls(url, visited, depth + 1)));
    return nested.flat();
  }
  return locs.filter(url => {
    try { return new URL(url).pathname.replace(/\/+$/, '').includes('/productos/'); }
    catch { return false; }
  });
}

async function collectPublicStoreProductUrls() {
  const urls = [];
  const perPage = 100;
  let totalPages = 1;

  for (let page = 1; page <= totalPages && page <= 100; page++) {
    const endpoint = new URL(STORE_PRODUCTS_API);
    endpoint.searchParams.set('per_page', String(perPage));
    endpoint.searchParams.set('page', String(page));
    endpoint.searchParams.set('fields', 'id,name,handle');

    const response = await fetch(endpoint, {
      headers: { 'accept': 'application/json' },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error('Catálogo público HTTP ' + response.status);
    const payload = await response.json();
    const products = Array.isArray(payload.data) ? payload.data : [];
    const pagination = payload.pagination || {};
    const reportedPages = Number(pagination.total_pages);
    if (Number.isFinite(reportedPages) && reportedPages > 0) totalPages = reportedPages;

    for (const product of products) {
      const handleValue = product?.handle;
      const handle = typeof handleValue === 'string'
        ? handleValue
        : (handleValue && typeof handleValue === 'object'
          ? (handleValue.es || handleValue.name || '')
          : '');
      const cleanHandle = String(handle).replace(/^\/+|\/+$/g, '');
      if (!cleanHandle) continue;
      urls.push(new URL('/productos/' + cleanHandle + '/', STORE_ORIGIN).href);
    }

    if (!products.length || products.length < perPage) break;
  }

  return [...new Set(urls)];
}

async function collectProductUrls() {
  let publicUrls = [];
  try {
    publicUrls = await collectPublicStoreProductUrls();
    if (!publicUrls.length) throw new Error('El catálogo público no devolvió handles.');
    log('Productos detectados desde el catálogo público de la tienda: ' + publicUrls.length);
  } catch (error) {
    log('No se pudo consultar el catálogo público; se usará el sitemap como respaldo: ' + error.message);
  }

  let sitemapUrls = [];
  try {
    sitemapUrls = await collectSitemapProductUrls(SITEMAP_URL);
    log('URLs de producto detectadas en sitemap: ' + sitemapUrls.length);
  } catch (error) {
    if (!publicUrls.length) throw error;
    log('Sitemap no disponible; se conserva el catálogo público como fuente de descubrimiento: ' + error.message);
  }
  return [...new Set([...publicUrls, ...sitemapUrls])];
}

function extractSetNumber(url) {
  try {
    const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1) || '';

    // Excepción confirmada: Jeff the Land Shark corresponde al set LEGO 67023.
    if (/^marvel-rivals-jeff-the-land-shark(?:-|$)/i.test(slug)) return '67023';

    const tokens = slug.match(/\d{5,}/g) || [];
    if (!tokens.length) return null;

    // Cuando Tienda Nube antepone un ID interno de 8 dígitos,
    // usar el siguiente bloque numérico como código LEGO.
    // Si no existe otro bloque, dejarlo pendiente para revisar el SKU de la página.
    const startsWithNumericId = /^\d{8}-/.test(slug);
    if (startsWithNumericId) return tokens.length > 1 ? tokens[1] : null;

    // En los demás casos, el primer bloque de 5 o más dígitos es el candidato.
    return tokens[0];
  } catch { return null; }
}

function isNotApplicableProduct(url) {
  try {
    const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1) || '';
    // Los códigos internos 500xxxx y 501xxxx corresponden a libros, merchandising
    // y videojuegos, no a sets de construcción del catálogo técnico.
    if (/^50[01]\d{4}-/i.test(slug)) return true;

    // Libro identificado manualmente: no tiene ficha técnica de set LEGO.
    if (/^lego-dc-batman-adventures-in-gotham-city(?:-|$)/i.test(slug)) return true;

    // Excepción confirmada: LEGO PlayStation 1 (72306) sí es un set de construcción.
    if (/^lego-playstation-ps1-consola-retro-72306(?:-|$)/i.test(slug)) return false;

    // Excluir videojuegos: no deben consultarse como sets LEGO.
    if (/(?:^|[-_])(minecraft-dungeons|play-station|playstation|nintendo-switch|x-box|xbox|videojuego)(?:[-_]|$)/i.test(slug)) return true;

    return /(?:^|[-_])(llavero|peluche|libro|books?|novela|revista|mochila|bolso|bolsa|etiqueta-para-equipaje|cabeza-para-almacenamiento|cabeza-de-esqueleto|manta|lonchera|bol[ií]grafo|lapiz|botella|taza|ropa|camiseta|control-remoto|bateria|fuente-de-alimentacion|motor-de-tren|vias?|cambios-de-agujas|hub|luz|dictionary|guide|visual-history|character-guide|how-to-build|the-force-of-creativity|serious-play|baseplate|base-de-construccion|base-verde|base-gris|base-blanca|braille)(?:[-_]|$)/i.test(slug);
  } catch { return false; }
}

async function discoverNumberFromPage(url) {
  const html = await fetchText(url);
  const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1) || '';
  const internalId = /^\d{8}-/.test(slug) ? slug.match(/^(\d{8})-/)?.[1] : null;
  const validSku = value => {
    const candidates = String(value || '').match(/\d{5,}/g) || [];
    return candidates.find(candidate => candidate !== internalId) || null;
  };
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1]);
      const nodes = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of nodes) {
        const sku = node?.sku || node?.productID || node?.offers?.sku;
        const match = validSku(sku);
        if (match) return match;
      }
    } catch { /* Continuar si el bloque JSON-LD no es válido. */ }
  }
  const patterns = [
    /"(?:sku|productID|product_id)"\s*:\s*"?(\d{5,})/i,
    /(?:itemprop=["']sku["'][^>]*>\s*|data-product-sku=["'])(\d{5,})/i
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const number = validSku(match[1]);
      if (number) return number;
    }
  }
  return null;
}

async function readExisting() {
  try {
    const parsed = JSON.parse(await readFile(OUTPUT, 'utf8'));
    return parsed && parsed.products && typeof parsed.products === 'object'
      ? parsed
      : { version: 1, products: {} };
  } catch {
    return { version: 1, products: {} };
  }
}

function isDue(record) {
  if (!record?.checkedAt) return true;
  const checked = Date.parse(record.checkedAt);
  if (!Number.isFinite(checked)) return true;
  const ttl = record.status === 'ok' ? SUCCESS_TTL :
    (record.status === 'partial' || record.status === 'pending_instructions') ? PARTIAL_TTL : RETRY_TTL;
  return now - checked >= ttl;
}

async function lookupSet(setNumber) {
  const response = await fetch(LEGO_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      operationName: 'getSetBuildingInstructions',
      variables: { setNumber },
      query: LEGO_QUERY
    }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('LEGO HTTP ' + response.status);
  const json = await response.json();
  const result = json?.data?.customerService?.getBuildingInstructionsForSet;
  if (!result) throw new Error('Respuesta de LEGO sin datos de producto');
  const data = result.data || null;
  if (!data) {
    return { setNumber, status: 'unavailable', pieces: null, age: null, instructions: [], checkedAt: new Date().toISOString() };
  }
  const instructions = (data.buildingInstructions || [])
    .filter(item => item?.pdf?.pdfUrl)
    .map(item => ({
      title: item.isAdditionalInfoBooklet ? 'Información adicional' : 'Instrucciones de construcción',
      sequence: Number(item.sequence?.element) || 1,
      total: Number(item.sequence?.total) || 1,
      pdfUrl: item.pdf.pdfUrl,
      coverImage: item.pdf.coverImage?.src || null,
      fileSize: Number(item.pdf.fileSize) || null
    }));
  const pieces = Number(data.setPieceCount) || null;
  const age = data.ageRating || null;
  const hasData = !!(pieces || age || instructions.length);
  const status = pieces && age
    ? (instructions.length ? 'ok' : 'pending_instructions')
    : (hasData ? 'partial' : 'unavailable');
  return {
    setNumber: String(data.setNumber || setNumber),
    name: data.name || null,
    year: data.year || null,
    theme: data.theme?.themeName || null,
    pieces,
    age,
    instructions,
    status,
    checkedAt: new Date().toISOString(),
    source: 'LEGO'
  };
}

function mergeWithPreviousData(fresh, previous) {
  const previousInstructions = Array.isArray(previous?.instructions) ? previous.instructions : [];
  const freshInstructions = Array.isArray(fresh.instructions) ? fresh.instructions : [];
  const merged = {
    ...previous,
    ...fresh,
    name: fresh.name || previous?.name || null,
    year: fresh.year || previous?.year || null,
    theme: fresh.theme || previous?.theme || null,
    pieces: fresh.pieces || previous?.pieces || null,
    age: fresh.age || previous?.age || null,
    instructions: freshInstructions.length ? freshInstructions : previousInstructions
  };

  const hasData = !!(merged.pieces || merged.age || merged.instructions.length);
  merged.status = merged.pieces && merged.age
    ? (merged.instructions.length ? 'ok' : 'pending_instructions')
    : (hasData ? 'partial' : 'unavailable');
  return merged;
}

async function runPool(items, worker, concurrency) {
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      await worker(items[index], index);
    }
  });
  await Promise.all(workers);
}

const productUrls = await collectProductUrls();
if (!productUrls.length) throw new Error('No se encontraron URLs de productos en ' + SITEMAP_URL);
log('URLs de producto detectadas: ' + productUrls.length);

const productsByNumber = new Map();
const unresolved = [];
const notApplicableUrls = [];
for (const url of productUrls) {
  if (isNotApplicableProduct(url)) {
    notApplicableUrls.push(url);
    continue;
  }
  const number = extractSetNumber(url);
  if (number) {
    if (!productsByNumber.has(number)) productsByNumber.set(number, { number, url });
  } else unresolved.push(url);
}
log('Productos sin especificaciones de construcción por tipo de artículo: ' + notApplicableUrls.length);

if (unresolved.length) {
  log('URLs sin número en el slug: ' + unresolved.length + '; intentando identificar SKU en la página.');
  await runPool(unresolved, async url => {
    try {
      const number = await discoverNumberFromPage(url);
      if (number && !productsByNumber.has(number)) productsByNumber.set(number, { number, url });
      if (!number) log('No se pudo identificar el set en ' + url);
    } catch (error) { log('No se pudo leer ' + url + ': ' + error.message); }
  }, CONCURRENCY);
}

const catalog = await readExisting();
const discovered = [...productsByNumber.values()];
const discoveredNumbers = discovered.map(item => item.number).sort();
const previousNumbers = Array.isArray(catalog.setNumbers) ? catalog.setNumbers : [];

// Reindexar el catálogo anterior usando el número inicial de la URL del producto.
// Esto elimina claves falsas como 101 para el set 43269 y conserva solo registros
// cuyo número LEGO coincide con el producto detectado.
const normalizedProducts = {};
for (const [key, record] of Object.entries(catalog.products || {})) {
  // Los registros existentes nunca se eliminan por ausencia temporal en el sitemap
  // o en el catálogo público. El número guardado en el registro tiene prioridad.
  const canonical = String(record?.setNumber || key);
  normalizedProducts[canonical] = {
    ...record,
    setNumber: canonical
  };
}

// Una URL ya guardada se considera válida y tiene prioridad.
// La detección automática solo completa URLs vacías; nunca reemplaza una existente.
let normalizedChanged = Object.keys(normalizedProducts).length !== Object.keys(catalog.products || {}).length;
for (const item of discovered) {
  const previous = normalizedProducts[item.number];
  if (previous) {
    if (!previous.productUrl) {
      previous.productUrl = item.url;
      normalizedChanged = true;
    }
  }
}
catalog.products = normalizedProducts;

const due = discovered
  .filter(item => isDue(catalog.products[item.number]))
  .sort((a, b) => {
    const aDate = Date.parse(catalog.products[a.number]?.checkedAt || '') || 0;
    const bDate = Date.parse(catalog.products[b.number]?.checkedAt || '') || 0;
    return aDate - bDate;
  })
  .slice(0, MAX_LOOKUPS);

log('Sets únicos detectados: ' + discovered.length + '; consultas LEGO en esta ejecución: ' + due.length);

let updated = 0;
await runPool(due, async item => {
  try {
    const fresh = await lookupSet(item.number);
    const data = mergeWithPreviousData(fresh, catalog.products[item.number]);
    // Respetar siempre la URL ya guardada (puede haber sido corregida manualmente).
    data.productUrl = data.productUrl || item.url;
    catalog.products[item.number] = data;
    updated++;
    log(item.number + ': ' + data.status + ', ' + (data.pieces ?? 'sin piezas') + ', ' +
      (data.age ?? 'sin edad') + ', ' + data.instructions.length + ' manual(es)');
  } catch (error) {
    log(item.number + ': error temporal: ' + error.message);
  }
}, CONCURRENCY);

const allNumbers = [...new Set([
  ...Object.keys(catalog.products || {}),
  ...discoveredNumbers
])].sort();
const inventoryChanged = JSON.stringify(allNumbers) !== JSON.stringify(previousNumbers);
if (updated > 0 || inventoryChanged || normalizedChanged || catalog.productCount !== allNumbers.length) {
  catalog.version = 1;
  catalog.updatedAt = new Date().toISOString();
  catalog.store = 'Sager Store Ecuador';
  catalog.productCount = allNumbers.length;
  catalog.setNumbers = allNumbers;
  catalog.lastRun = { attempted: due.length, updated, maxLookups: MAX_LOOKUPS };
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(catalog, null, 2) + '\n');
  log('Catálogo guardado. Registros actualizados: ' + updated + '.');
} else {
  log('No hay datos vencidos ni cambios en el catálogo; no se genera un commit.');
}

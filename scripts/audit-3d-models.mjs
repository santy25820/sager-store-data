import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const INPUT = resolve('productos/datos-lego.json');
const OUTPUT = resolve('productos/inventario-modelos-3d.json');
const OMR_BASE = 'https://library.ldraw.org';
const DELAY_MS = Math.max(500, Number(process.env.OMR_DELAY_MS || 900));
const REQUEST_TIMEOUT_MS = 30000;
const USER_AGENT = 'SagerStore-3DModelAudit/1.0 (+https://sagerstore.mitiendanube.com)';

const sleep = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms));
const log = (...args) => console.log('[SAGER 3D AUDIT]', ...args);

async function fetchResponse(url) {
  return fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,text/plain,*/*' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: 'follow'
  });
}

function decodeHtml(value) {
  return String(value || '')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

function stripTags(value) {
  return decodeHtml(String(value || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

function extractModelLinks(html) {
  const matches = [...html.matchAll(/<a\b[^>]*href=["']([^"']*\/media\/omr_models\/(\d+)\/([^"'?#]+\.mpd)(?:\?[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  return matches.map((match, index) => {
    const href = decodeHtml(match[1]);
    const url = new URL(href, OMR_BASE).href.split('?')[0];
    const start = Math.max(0, match.index - 3500);
    const end = Math.min(html.length, match.index + match[0].length + 3500);
    const context = html.slice(start, end);
    const headings = [...context.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)]
      .map(item => stripTags(item[1]));
    const title = headings.at(-1) || stripTags(match[4]) || 'Modelo';
    const normalized = stripTags(context).toLowerCase();
    const flags = [];
    if (!/^main model$/i.test(title)) flags.push('alternate');
    if (/missing parts\s*[:：]?\s*yes/.test(normalized)) flags.push('missing_parts');
    if (/missing patterns\s*[:：]?\s*yes/.test(normalized)) flags.push('patterns');
    if (/missing stickers\s*[:：]?\s*yes/.test(normalized)) flags.push('stickers');
    return {
      omrId: match[2],
      file: decodeHtml(match[3]),
      url,
      title,
      flags: [...new Set(flags)],
      order: index + 1
    };
  });
}

function parseLicense(line) {
  if (!line) return { value: null, classification: 'missing' };
  const value = line.replace(/^0\s+!LICENSE\s*/i, '').trim();
  if (/CC0\s*1\.0/i.test(value)) return { value, classification: 'CC0 1.0' };
  if (/CC BY 4\.0/i.test(value) && /CC BY 2\.0/i.test(value)) return { value, classification: 'CC BY 2.0 + CC BY 4.0 (legacy)' };
  if (/CC BY 4\.0/i.test(value)) return { value, classification: 'CC BY 4.0' };
  if (/CC BY 2\.0/i.test(value)) return { value, classification: 'CC BY 2.0 (legacy)' };
  return { value, classification: 'other' };
}

async function inspectModel(model) {
  try {
    const response = await fetchResponse(model.url);
    if (!response.ok) {
      return { ...model, author: null, license: null, licenseClass: 'unverified', fileStatus: 'http_' + response.status };
    }
    const text = await response.text();
    const header = text.split(/\r?\n/).slice(0, 160);
    const authorLine = header.find(line => /^0\s+Author:/i.test(line));
    const licenseLine = header.find(line => /^0\s+!LICENSE\b/i.test(line));
    const license = parseLicense(licenseLine);
    return {
      ...model,
      author: authorLine ? authorLine.replace(/^0\s+Author:\s*/i, '').trim() : null,
      license: license.value,
      licenseClass: license.classification,
      fileStatus: text.includes('0 FILE ') || text.startsWith('0 ') ? 'readable' : 'header_unrecognized'
    };
  } catch (error) {
    return { ...model, author: null, license: null, licenseClass: 'unverified', fileStatus: 'error: ' + error.message };
  }
}

async function lookupSet(setNumber) {
  const pageUrl = OMR_BASE + '/omr/set/' + encodeURIComponent(setNumber);
  let response;
  try {
    response = await fetchResponse(pageUrl);
  } catch (error) {
    return { status: 'error', pageUrl, error: error.message, models: [] };
  }
  if (response.status === 404) {
    return { status: 'unknown', pageUrl, models: [], note: 'La página del set no existe en OMR.' };
  }
  if (!response.ok) {
    return { status: 'error', pageUrl, models: [], error: 'HTTP ' + response.status };
  }
  const html = await response.text();
  const models = extractModelLinks(html);
  if (models.length) {
    const inspected = [];
    for (const model of models) {
      inspected.push(await inspectModel(model));
      await sleep(Math.max(250, Math.floor(DELAY_MS / 2)));
    }
    return { status: 'found', pageUrl, models: inspected };
  }
  if (/No Models Yet/i.test(stripTags(html))) {
    return { status: 'none', pageUrl, models: [] };
  }
  return { status: 'review', pageUrl, models: [], note: 'La página respondió, pero no se reconoció un modelo ni el texto "No Models Yet".' };
}

const catalog = JSON.parse(await readFile(INPUT, 'utf8'));
if (!catalog?.products || typeof catalog.products !== 'object') {
  throw new Error('El catálogo técnico no tiene una estructura products válida.');
}

const sets = Object.entries(catalog.products)
  .map(([key, value]) => ({ setNumber: String(value?.setNumber || key), product: value || {} }))
  .filter(item => /^\d{4,6}$/.test(item.setNumber))
  .sort((a, b) => a.setNumber.localeCompare(b.setNumber, undefined, { numeric: true }));

if (!sets.length) throw new Error('No se encontraron números de set para auditar.');

let previous = { products: {} };
try {
  previous = JSON.parse(await readFile(OUTPUT, 'utf8'));
} catch { /* Primera auditoría. */ }

const inventory = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'LDraw Official Model Repository',
  sourceUrl: OMR_BASE + '/omr',
  inputCatalog: {
    updatedAt: catalog.updatedAt || null,
    productCount: Number(catalog.productCount) || sets.length,
    auditedCount: sets.length
  },
  policy: {
    buttonRequires: 'found model, readable MPD header, and manually approved publication rights',
    statuses: ['found', 'none', 'unknown', 'review', 'error'],
    note: 'La presencia de un modelo no habilita por sí sola su publicación comercial.'
  },
  summary: { found: 0, none: 0, unknown: 0, review: 0, error: 0, models: 0 },
  products: {}
};

for (let index = 0; index < sets.length; index++) {
  const { setNumber, product } = sets[index];
  log((index + 1) + '/' + sets.length + ' — ' + setNumber + ' — ' + (product.name || 'sin nombre'));
  const result = await lookupSet(setNumber);
  inventory.products[setNumber] = {
    setNumber,
    name: product.name || null,
    productUrl: product.productUrl || null,
    checkedAt: new Date().toISOString(),
    ...result
  };
  inventory.summary[result.status] = (inventory.summary[result.status] || 0) + 1;
  inventory.summary.models += result.models?.length || 0;
  if ((index + 1) % 25 === 0) {
    log('Progreso: ' + (index + 1) + '/' + sets.length);
  }
  await sleep(DELAY_MS);
}

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(inventory, null, 2) + '\n');
log('Auditoría terminada: ' + JSON.stringify(inventory.summary));
log('Archivo generado: ' + OUTPUT);

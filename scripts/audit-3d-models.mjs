import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const INPUT = resolve('productos/datos-lego.json');
const OUTPUT = resolve('productos/inventario-modelos-3d.json');
const OMR_CSV_URL = 'https://library.ldraw.org/omr.csv';
const DELAY_MS = Math.max(200, Number(process.env.OMR_DELAY_MS || 350));
const REQUEST_TIMEOUT_MS = 30000;
const USER_AGENT = 'SagerStore-3DModelAudit/2.0 (+https://sagerstore.mitiendanube.com)';

const sleep = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms));
const log = (...args) => console.log('[SAGER 3D AUDIT]', ...args);

async function fetchResponse(url, accept = '*/*') {
  return fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: 'follow'
  });
}

// CSV parser that supports quoted commas, escaped quotes and line breaks.
function parseCsv(input) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      if (row.some(value => value !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length) {
    row.push(field);
    if (row.some(value => value !== '')) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows.shift().map(value => value.trim());
  return rows.map(values => Object.fromEntries(
    headers.map((header, index) => [header, (values[index] || '').trim()])
  ));
}

function rootSetNumber(value) {
  // OMR identifies physical set variants as e.g. 10281-1; the Sager catalog
  // generally stores the base LEGO number (10281).
  const match = String(value || '').trim().match(/^(\d{4,6})(?:-\d+)?$/);
  return match ? match[1] : null;
}

function parseLicense(line) {
  if (!line) return { value: null, classification: 'missing' };
  const value = line.replace(/^0\s+!LICENSE\s*/i, '').trim();
  if (/CC0\s*1\.0/i.test(value)) return { value, classification: 'CC0 1.0' };
  if (/CC BY 2\.0/i.test(value) && /CC BY 4\.0/i.test(value)) {
    return { value, classification: 'CC BY 2.0 + CC BY 4.0 (legacy)' };
  }
  if (/CC BY 4\.0/i.test(value)) return { value, classification: 'CC BY 4.0' };
  if (/CC BY 2\.0/i.test(value)) return { value, classification: 'CC BY 2.0 (legacy)' };
  return { value, classification: 'other' };
}

async function inspectModel(row) {
  const modelUrl = row.model_url || row.mpdUrl;
  if (!modelUrl) {
    return { ...row, author: null, license: null, licenseClass: 'missing', fileStatus: 'missing_model_url' };
  }

  try {
    const response = await fetchResponse(modelUrl, 'text/plain,*/*');
    if (!response.ok) {
      return { ...row, author: null, license: null, licenseClass: 'unverified', fileStatus: 'http_' + response.status };
    }

    const body = await response.text();
    const lines = body.split(/\r?\n/);
    const firstFileIndex = lines.findIndex(line => /^0\s+FILE\s+/i.test(line));
    const headerLines = (firstFileIndex >= 0 ? lines.slice(firstFileIndex, firstFileIndex + 100) : lines.slice(0, 100));
    const authorLine = headerLines.find(line => /^0\s+Author:/i.test(line));
    const licenseLine = headerLines.find(line => /^0\s+!LICENSE\b/i.test(line));
    const license = parseLicense(licenseLine);
    const hasGeometry = lines.some(line => /^[1-5]\s/.test(line));

    return {
      ...row,
      author: authorLine ? authorLine.replace(/^0\s+Author:\s*/i, '').trim() : null,
      license: license.value,
      licenseClass: license.classification,
      fileStatus: hasGeometry ? 'readable' : 'header_or_geometry_unrecognized',
      fileBytes: Buffer.byteLength(body, 'utf8')
    };
  } catch (error) {
    return { ...row, author: null, license: null, licenseClass: 'unverified', fileStatus: 'error: ' + error.message };
  }
}

const catalog = JSON.parse(await readFile(INPUT, 'utf8'));
if (!catalog?.products || typeof catalog.products !== 'object') {
  throw new Error('El catálogo técnico no tiene una estructura products válida.');
}

const sets = Object.entries(catalog.products)
  .map(([key, value]) => ({
    setNumber: String(value?.setNumber || key).trim(),
    product: value || {}
  }))
  .filter(item => /^\d{4,6}$/.test(item.setNumber))
  .sort((a, b) => a.setNumber.localeCompare(b.setNumber, undefined, { numeric: true }));

if (!sets.length) throw new Error('No se encontraron números de set para auditar.');

// The official OMR publishes a CSV index with one row per stored model.
// This avoids guessing private media links or scraping the rendered page HTML.
log('Descargando índice oficial OMR:', OMR_CSV_URL);
const csvResponse = await fetchResponse(OMR_CSV_URL, 'text/csv,text/plain,*/*');
if (!csvResponse.ok) throw new Error('No se pudo descargar el índice OMR: HTTP ' + csvResponse.status);

const csvText = await csvResponse.text();
const omrRows = parseCsv(csvText);
const requiredHeaders = ['set_number', 'set_name', 'model_name', 'model_url', 'missing_parts', 'missing_patterns', 'missing_stickers'];
if (!omrRows.length || requiredHeaders.some(header => !(header in omrRows[0]))) {
  throw new Error('El índice OMR no contiene las columnas esperadas. No se generará un inventario vacío.');
}

const byRoot = new Map();
for (const row of omrRows) {
  const root = rootSetNumber(row.set_number);
  if (!root || !row.model_url) continue;
  if (!byRoot.has(root)) byRoot.set(root, []);
  byRoot.get(root).push(row);
}

log('Modelos indexados por OMR:', omrRows.length, '| Sets distintos:', byRoot.size);

const inventory = {
  version: 2,
  generatedAt: new Date().toISOString(),
  source: 'LDraw Official Model Repository',
  sourceUrl: 'https://library.ldraw.org/omr',
  sourceIndexUrl: OMR_CSV_URL,
  inputCatalog: {
    updatedAt: catalog.updatedAt || null,
    productCount: Number(catalog.productCount) || sets.length,
    auditedCount: sets.length
  },
  policy: {
    buttonRequires: 'modelo localizado, MPD legible, licencia revisada y permiso de publicación aprobado manualmente',
    statuses: ['found', 'none', 'review', 'error'],
    note: 'La licencia del archivo no equivale por sí sola a autorización para convertirlo, alojarlo o usarlo comercialmente. Los modelos requieren revisión antes de publicarse.'
  },
  summary: { found: 0, none: 0, review: 0, error: 0, models: 0 },
  products: {}
};

for (let index = 0; index < sets.length; index++) {
  const { setNumber, product } = sets[index];
  const rows = byRoot.get(setNumber) || [];
  log((index + 1) + '/' + sets.length + ' — ' + setNumber + ' — ' + (product.name || 'sin nombre'));

  let status = rows.length ? 'found' : 'none';
  const models = [];

  for (const row of rows) {
    const normalized = {
      omrSetNumber: row.set_number,
      setName: row.set_name || null,
      modelName: row.model_name || 'Main Model',
      mpdUrl: row.model_url,
      missingParts: /^true$/i.test(row.missing_parts),
      missingPatterns: /^true$/i.test(row.missing_patterns),
      missingStickers: /^true$/i.test(row.missing_stickers)
    };
    models.push(await inspectModel(normalized));
    await sleep(DELAY_MS);
  }

  if (rows.length && models.some(model => model.fileStatus !== 'readable' || !model.author || !model.license)) {
    status = 'review';
  }

  inventory.products[setNumber] = {
    setNumber,
    name: product.name || null,
    productUrl: product.productUrl || null,
    checkedAt: new Date().toISOString(),
    status,
    models,
    ...(status === 'review' ? { note: 'Se encontró al menos un modelo, pero falta validar la lectura del MPD, autor o licencia.' } : {})
  };

  inventory.summary[status]++;
  inventory.summary.models += models.length;

  if ((index + 1) % 50 === 0) log('Progreso:', (index + 1) + '/' + sets.length);
}

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(inventory, null, 2) + '\n');
log('Auditoría terminada:', JSON.stringify(inventory.summary));
log('Archivo generado:', OUTPUT);

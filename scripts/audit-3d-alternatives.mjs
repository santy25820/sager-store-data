import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const CATALOG = resolve('productos/datos-lego.json');
const OMR_INVENTORY = resolve('productos/inventario-modelos-3d.json');
const OUTPUT = resolve('productos/inventario-modelos-3d-alternativas.json');
const MECABRICKS_CATALOGUE = 'https://www.mecabricks.com/catalogue/sets';
const USER_AGENT = 'Mozilla/5.0 (compatible; SagerStore-3DDiscovery/1.0)';
const TIMEOUT_MS = 30000;

const log = (...args) => console.log('[SAGER MECABRICKS AUDIT]', ...args);

async function request(url, accept = 'text/html,*/*') {
  return fetch(url, {
    headers: { 'user-agent': USER_AGENT, accept },
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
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
    } else if (char === '\n') {
      row.push(field.replace(/\r$/, ''));
      if (row.some(value => value !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field || row.length) {
    row.push(field.replace(/\r$/, ''));
    if (row.some(value => value !== '')) rows.push(row);
  }
  return rows;
}

function setRoot(value) {
  const match = String(value || '').trim().match(/^(\d{4,7})(?:-\d+)?$/);
  return match ? match[1] : null;
}

function modelRecord(row) {
  const [number, id, name] = row;
  if (!/^[A-Za-z0-9]{11}$/.test(String(id || ''))) return null;
  return {
    catalogueNumber: number,
    modelId: id,
    name: name || null,
    modelUrl: 'https://www.mecabricks.com/en/models/' + id,
    embedUrl: 'https://www.mecabricks.com/embed/' + id
  };
}

async function validatePositiveControl(model) {
  for (const url of [model.modelUrl, model.embedUrl]) {
    const response = await request(url);
    const body = await response.text();
    if (!response.ok || body.length < 500) {
      throw new Error('El control positivo 10251 no pudo abrirse: ' + url + ' (HTTP ' + response.status + ').');
    }
    if (url === model.modelUrl && !/10251|Brick Bank/i.test(body)) {
      throw new Error('La página del control 10251 no coincide con Brick Bank.');
    }
    log('Control 10251:', response.status, url);
  }
}

const catalog = JSON.parse(await readFile(CATALOG, 'utf8'));
const omr = JSON.parse(await readFile(OMR_INVENTORY, 'utf8'));
if (!catalog?.products || !omr?.products) {
  throw new Error('No se pudo validar el catálogo Sager o el inventario OMR.');
}

const allSets = Object.entries(catalog.products).map(([key, product]) => ({
  setNumber: String(product?.setNumber || key).trim(),
  product: product || {}
})).filter(item => /^\d{4,7}$/.test(item.setNumber));

if (!allSets.length) throw new Error('No hay números de set válidos en el catálogo Sager.');

const targets = allSets.filter(item => omr.products[item.setNumber]?.status !== 'found');
if (!targets.length) throw new Error('No hay sets pendientes de fuentes alternativas.');

log('Descargando catálogo oficial de Mecabricks:', MECABRICKS_CATALOGUE);
const response = await request(MECABRICKS_CATALOGUE, 'text/csv,text/plain,*/*');
if (!response.ok) throw new Error('Mecabricks respondió HTTP ' + response.status + '.');

const csv = await response.text();
if (!csv.startsWith('Number,ID,Name')) {
  throw new Error('El catálogo Mecabricks no tiene el formato CSV esperado.');
}
const rows = parseCsv(csv);
const header = rows.shift();
const numberIndex = header.indexOf('Number');
const idIndex = header.indexOf('ID');
const nameIndex = header.indexOf('Name');
if (numberIndex < 0 || idIndex < 0 || nameIndex < 0) {
  throw new Error('Faltan columnas Number, ID o Name en el catálogo Mecabricks.');
}

const bySet = new Map();
for (const row of rows) {
  const record = modelRecord([row[numberIndex], row[idIndex], row[nameIndex]]);
  if (!record) continue;
  const root = setRoot(record.catalogueNumber);
  if (!root) continue;
  if (!bySet.has(root)) bySet.set(root, []);
  bySet.get(root).push(record);
}

const controlModels = bySet.get('10251') || [];
if (!controlModels.length) throw new Error('El control positivo 10251 (Brick Bank) no aparece en el catálogo Mecabricks.');
const control = controlModels.find(model => model.catalogueNumber === '10251-1') || controlModels[0];
await validatePositiveControl(control);

const results = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'Mecabricks official sets catalogue',
  sourceUrl: MECABRICKS_CATALOGUE,
  inputCatalog: {
    updatedAt: catalog.updatedAt || null,
    productCount: allSets.length,
    omrFoundCount: Object.values(omr.products).filter(item => item.status === 'found').length,
    alternativeSearchCount: targets.length
  },
  mecabricksCatalogue: {
    httpStatus: response.status,
    contentType: response.headers.get('content-type'),
    rowCount: rows.length,
    uniqueSetCount: bySet.size,
    positiveControl: {
      setNumber: '10251',
      name: 'Brick Bank',
      modelId: control.modelId,
      modelUrl: control.modelUrl,
      embedUrl: control.embedUrl,
      pageAndEmbedHttpValidated: true
    }
  },
  policy: {
    purpose: 'Localizar modelos y visores oficiales publicados en el catálogo de Mecabricks; no descargar ni redistribuir archivos.',
    buttonRequires: 'Revisión visual del modelo, permiso comercial y autorización de inserción confirmados.',
    note: 'La presencia de un modelo en el catálogo y la disponibilidad de su visor no demuestran por sí solas que su inserción en una tienda comercial esté autorizada. El catálogo no proporciona aquí una licencia de uso comercial.'
  },
  summary: { found: 0, none: 0, review: 0, error: 0 },
  products: {}
};

let completed = 0;
for (const { setNumber, product } of targets) {
  completed++;
  const models = bySet.get(setNumber) || [];
  const primary = models.find(model => model.catalogueNumber === setNumber + '-1') || models[0] || null;
  const status = primary ? 'found' : 'none';

  results.products[setNumber] = {
    setNumber,
    name: product.name || null,
    productUrl: product.productUrl || null,
    checkedAt: new Date().toISOString(),
    status,
    modelId: primary?.modelId || null,
    modelName: primary?.name || null,
    modelUrl: primary?.modelUrl || null,
    embedUrl: primary?.embedUrl || null,
    additionalModels: models.filter(model => model.modelId !== primary?.modelId),
    source: 'Mecabricks official sets catalogue',
    pageValidation: primary ? 'catalogue_reference_only' : null,
    publicationPermission: primary ? 'not_verified' : null,
    note: primary
      ? 'Modelo localizado en el catálogo oficial. Requiere revisión visual y legal antes de mostrarlo en Sager Store.'
      : 'No aparece en el catálogo oficial de sets de Mecabricks. Esto no descarta modelos públicos no oficiales en su galería.'
  };

  results.summary[status]++;
  if (completed % 100 === 0 || completed === targets.length) {
    log('Progreso:', completed + '/' + targets.length, JSON.stringify(results.summary));
  }
}

const checked = Object.values(results.summary).reduce((sum, count) => sum + count, 0);
if (checked !== targets.length) {
  throw new Error('El recuento final no coincide con los sets pendientes.');
}
if (results.summary.error || results.summary.review) {
  throw new Error('Se detectaron estados inesperados; no se guardará un inventario incompleto.');
}

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(results, null, 2) + '\n');
log('Auditoría Mecabricks terminada:', JSON.stringify(results.summary));
log('Archivo generado:', OUTPUT);

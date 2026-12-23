import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const CATALOG = resolve('productos/datos-lego.json');
const OMR_INVENTORY = resolve('productos/inventario-modelos-3d.json');
const OUTPUT = resolve('productos/inventario-modelos-3d-alternativas.json');
const BRICKSET_ENDPOINT = 'https://brickset.com/ajax/sets/3d';
const DELAY_MS = Math.max(700, Number(process.env.BRICKSET_DELAY_MS || 1000));
const TIMEOUT_MS = 25000;
const USER_AGENT = 'SagerStore-3DDiscovery/1.0 (+https://sagerstore.mitiendanube.com/)';

const sleep = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms));
const log = (...args) => console.log('[SAGER 3D ALTERNATIVES]', ...args);

async function request(url) {
  return fetch(url, {
    headers: {
      'user-agent': USER_AGENT,
      accept: 'text/html,application/json;q=0.9,*/*;q=0.8'
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
}

function extractModelReference(body) {
  const patterns = [
    /https?:\\?\/\\?\/(?:www\\?\.)?mecabricks\\?\.com\\?\/embed\\?\/([A-Za-z0-9]+)/i,
    /(?:www\\?\.)?mecabricks\\?\.com\\?\/embed\\?\/([A-Za-z0-9]+)/i,
    /(?:www\\?\.)?mecabricks\\?\.com\\?\/en\\?\/models\\?\/([A-Za-z0-9]+)/i,
    /(?:www\\?\.)?mecabricks\\?\.com\\?\/models\\?\/([A-Za-z0-9]+)/i
  ];
  for (const pattern of patterns) {
    const match = body.match(pattern);
    if (match) return match[1];
  }
  return null;
}

async function checkSet(setNumber) {
  const url = BRICKSET_ENDPOINT + '?set=' + encodeURIComponent(setNumber + '-1');
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await request(url);
      const body = await response.text();

      if (response.status === 404 || response.status === 410) {
        return { status: 'none', checkedUrl: url, httpStatus: response.status };
      }

      if (response.status === 429 || response.status >= 500) {
        if (attempt < 4) {
          const wait = Math.min(60000, 5000 * attempt * attempt);
          log('Respuesta temporal', response.status, 'para', setNumber, '— espera', wait, 'ms');
          await sleep(wait);
          continue;
        }
        return { status: 'error', checkedUrl: url, httpStatus: response.status };
      }

      if (!response.ok) {
        return { status: 'review', checkedUrl: url, httpStatus: response.status, note: 'Respuesta HTTP no concluyente.' };
      }

      const modelId = extractModelReference(body);
      if (modelId) {
        return {
          status: 'found',
          checkedUrl: url,
          httpStatus: response.status,
          modelId,
          viewerUrl: 'https://www.mecabricks.com/en/models/' + modelId,
          embedUrl: 'https://www.mecabricks.com/embed/' + modelId,
          accessType: 'external_viewer',
          publicationPermission: 'not_verified'
        };
      }

      const normalized = body.replace(/\s+/g, ' ').trim();
      if (!normalized || /no 3d view|3d view unavailable|not found|no model available/i.test(normalized)) {
        return { status: 'none', checkedUrl: url, httpStatus: response.status };
      }

      return {
        status: 'review',
        checkedUrl: url,
        httpStatus: response.status,
        note: 'La respuesta existe, pero no se pudo identificar de forma segura un modelo Mecabricks.'
      };
    } catch (error) {
      if (attempt < 4) {
        await sleep(3000 * attempt);
        continue;
      }
      return { status: 'error', checkedUrl: url, note: error.message };
    }
  }
  return { status: 'error', checkedUrl: url, note: 'Se agotaron los reintentos.' };
}

const catalog = JSON.parse(await readFile(CATALOG, 'utf8'));
const omr = JSON.parse(await readFile(OMR_INVENTORY, 'utf8'));
if (!catalog?.products || !omr?.products) throw new Error('No se pudo validar el catálogo o el inventario OMR.');

const allSets = Object.entries(catalog.products).map(([key, product]) => ({
  setNumber: String(product?.setNumber || key).trim(),
  product: product || {}
 })).filter(item => /^\d{4,7}$/.test(item.setNumber));

if (!allSets.length) throw new Error('No hay sets válidos en el catálogo.');
const targets = allSets.filter(item => omr.products[item.setNumber]?.status !== 'found');

// Positive control: Brickset exposes a known Mecabricks 3D view for set 10251.
// If this control fails, the endpoint may have changed or blocked the request; abort rather than report false negatives.
const control = await checkSet('10251');
if (control.status !== 'found') {
  throw new Error('Falló el control positivo 10251 (Brick Bank). No se generará inventario para evitar falsos negativos. Resultado: ' + JSON.stringify(control));
}
log('Control positivo 10251 verificado:', control.modelId);
if (!targets.length) throw new Error('No hay sets pendientes de fuentes alternativas.');

const results = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'Brickset 3D-view integration / Mecabricks public viewer',
  sourceUrl: 'https://brickset.com/',
  endpoint: BRICKSET_ENDPOINT,
  inputCatalog: {
    updatedAt: catalog.updatedAt || null,
    productCount: allSets.length,
    omrFoundCount: Object.values(omr.products).filter(item => item.status === 'found').length,
    alternativeSearchCount: targets.length
  },
  policy: {
    purpose: 'Localizar modelos y visores; no descargar ni redistribuir archivos.',
    buttonRequires: 'Permiso comercial y de inserción confirmado, modelo verificado y revisión manual aprobada.',
    note: 'La presencia de un visor Mecabricks no concede permiso para exportar, alojar, convertir, redistribuir ni usar comercialmente sus recursos 3D. Los modelos oficiales exportados están sujetos a las condiciones de Mecabricks y a derechos de LEGO.'
  },
  summary: { found: 0, none: 0, review: 0, error: 0 },
  products: {}
};

let completed = 0;
for (const { setNumber, product } of targets) {
  completed++;
  log(completed + '/' + targets.length, setNumber, product.name || '(nombre no disponible)');
  const result = await checkSet(setNumber);
  results.products[setNumber] = {
    setNumber,
    name: product.name || null,
    productUrl: product.productUrl || null,
    checkedAt: new Date().toISOString(),
    ...result
  };
  results.summary[result.status]++;
  await sleep(DELAY_MS);
  if (completed % 25 === 0) log('Progreso:', completed + '/' + targets.length, JSON.stringify(results.summary));
}

const checked = Object.values(results.summary).reduce((sum, count) => sum + count, 0);
if (checked !== targets.length || results.summary.found + results.summary.none + results.summary.review + results.summary.error !== targets.length) {
  throw new Error('El recuento final no coincide con los sets pendientes.');
}
if (results.summary.error === targets.length) {
  throw new Error('Todas las consultas fallaron; no se guardará un inventario potencialmente engañoso.');
}

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(results, null, 2) + '\n');
log('Auditoría terminada:', JSON.stringify(results.summary));
log('Archivo generado:', OUTPUT);

const CATALOG_URL = 'https://www.mecabricks.com/catalogue/sets';
const headers = {
  'user-agent': 'Mozilla/5.0 (compatible; SagerStore-3DDiscovery/1.0)',
  accept: 'text/csv,text/plain,*/*'
};
const response = await fetch(CATALOG_URL, { headers, redirect: 'follow', signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error('Mecabricks catalogue HTTP ' + response.status);
const csv = await response.text();
if (!csv.startsWith('Number,ID,Name')) throw new Error('Formato CSV no reconocido: ' + csv.slice(0, 120));
const lines = csv.split(/\r?\n/);
const rows = lines.filter(line => /^10251(?:-1)?,/.test(line));
console.log('HTTP:', response.status);
console.log('CONTENT_TYPE:', response.headers.get('content-type'));
console.log('CSV_ROWS:', Math.max(0, lines.length - 1));
console.log('CONTROL_ROWS:', rows.join(' | ') || '(no aparece 10251)');
if (!rows.length) throw new Error('El control positivo 10251 no aparece en el catálogo.');
const row = rows.find(line => line.startsWith('10251-1,')) || rows[0];
const match = row.match(/^10251(?:-1)?,([A-Za-z0-9]{11}),/);
if (!match) throw new Error('No se pudo extraer el identificador de modelo del control: ' + row);
const modelId = match[1];
console.log('CONTROL_MODEL_ID:', modelId);
for (const url of [
  'https://www.mecabricks.com/en/models/' + modelId,
  'https://www.mecabricks.com/embed/' + modelId
]) {
  try {
    const r = await fetch(url, { headers: { ...headers, accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
    const body = await r.text();
    console.log('MODEL_URL:', url);
    console.log('MODEL_HTTP:', r.status, 'FINAL:', r.url, 'TYPE:', r.headers.get('content-type'), 'LENGTH:', body.length);
    console.log('MODEL_TITLE:', (body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim().slice(0, 180));
  } catch (error) {
    console.log('MODEL_URL_ERROR:', url, error.message);
  }
}

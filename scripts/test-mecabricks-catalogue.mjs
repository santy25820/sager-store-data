const URLS = [
  'https://www.mecabricks.com/catalogue/sets',
  'https://mecabricks.com/catalogue/sets'
];
const headers = {
  'user-agent': 'Mozilla/5.0 (compatible; SagerStore-3DDiscovery/1.0)',
  accept: 'text/csv,text/plain,application/json,text/html;q=0.9,*/*;q=0.8'
};
for (const url of URLS) {
  console.log('--- MECABRICKS SOURCE TEST ---');
  console.log('URL:', url);
  try {
    const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(30000) });
    const body = await response.text();
    console.log('HTTP:', response.status, response.statusText);
    console.log('FINAL_URL:', response.url);
    console.log('CONTENT_TYPE:', response.headers.get('content-type'));
    console.log('BODY_LENGTH:', body.length);
    console.log('HAS_10251:', /(^|[^0-9])10251(?:-1)?([^0-9]|$)/m.test(body));
    const ids = [...new Set([
      ...body.matchAll(/mecabricks\.com\/(?:en\/)?models\/([A-Za-z0-9]{11})/gi)
    ].map(m => m[1]))];
    console.log('MODEL_IDS:', ids.slice(0, 10).join(',') || '(none detected)');
    console.log('BODY_PREVIEW:', body.slice(0, 1800).replace(/\s+/g, ' '));
  } catch (error) {
    console.log('REQUEST_ERROR:', error.message);
  }
}

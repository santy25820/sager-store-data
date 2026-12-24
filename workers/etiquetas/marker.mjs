function normalizeSkuMarkup(html) {
  return html.replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\\u002d/gi, "-");
}
function validMarkerFromSku(value) {
  const match = /^SAGER-LANZAMIENTO:(\d{4}-(?:0[1-9]|1[0-2]))$/i.exec(String(value || "").trim());
  return match ? match[1] : null;
}
export function extractLaunchMarkerFromSkus(html) {
  const source = normalizeSkuMarkup(String(html || ""));
  const markers = new Set();
  const skuFields = /["']sku["']\s*:\s*["']([^"']*)["']/gi;
  for (const match of source.matchAll(skuFields)) {
    const marker = validMarkerFromSku(match[1]);
    if (marker) markers.add(marker);
  }
  const visibleSku = /class=["'][^"']*\bjs-product-sku\b[^"']*["'][^>]*>\s*([^<]*)</gi;
  for (const match of source.matchAll(visibleSku)) {
    const marker = validMarkerFromSku(match[1]);
    if (marker) markers.add(marker);
  }
  return markers.size === 1 ? [...markers][0] : null;
}

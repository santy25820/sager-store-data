export function selectAuditBatch(sitemapProducts, cursor, limit, startPath) {
  const paths = [...sitemapProducts.keys()].sort();
  if (!paths.length || limit <= 0) {
    return { items: [], cursor: cursor || null };
  }

  let startIndex = cursor
    ? paths.findIndex((path) => path > cursor)
    : -1;

  // En el primer ciclo se puede elegir una ficha conocida para validar
  // el lector. En los ciclos siguientes manda exclusivamente el cursor KV.
  if (!cursor && startPath) {
    const seededIndex = paths.indexOf(startPath);
    if (seededIndex >= 0) startIndex = seededIndex;
  }
  if (startIndex < 0) startIndex = 0;

  const count = Math.min(Math.floor(limit), paths.length);
  const items = [];
  for (let i = 0; i < count; i++) {
    const path = paths[(startIndex + i) % paths.length];
    const meta = sitemapProducts.get(path);
    items.push({ path, url: meta.url, lastmod: meta.lastmod || null });
  }

  return {
    items,
    cursor: items.length ? items[items.length - 1].path : (cursor || null)
  };
}

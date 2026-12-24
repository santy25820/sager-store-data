export function selectAuditBatch(sitemapProducts, cursor, limit, startPath, isEligible = () => true) {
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
  let lastVisitedPath = cursor || null;

  // Avanzar también sobre los productos archivados, pero no descargarlos.
  // Así el cursor no queda atrapado si hay muchos registros históricos seguidos.
  for (let i = 0; i < paths.length && items.length < count; i++) {
    const path = paths[(startIndex + i) % paths.length];
    lastVisitedPath = path;
    if (!isEligible(path)) continue;
    const meta = sitemapProducts.get(path);
    items.push({ path, url: meta.url, lastmod: meta.lastmod || null });
  }

  return {
    items,
    cursor: lastVisitedPath
  };
}


// Retirar entradas heredadas de la cola si el producto ya fue archivado.
export function removeArchivedFromQueue(pendingProducts, products) {
  return pendingProducts.filter((item) => {
    const record = products[item.path];
    return !record || record.status !== "expired";
  });
}

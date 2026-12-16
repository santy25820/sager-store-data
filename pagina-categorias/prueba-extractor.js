/**
 * Sager Store — prueba técnica del extractor de categorías
 *
 * Ejecutar manualmente desde la consola del navegador en una página de
 * sagerstore.mitiendanube.com. SOLO diagnostica: no modifica el DOM,
 * no cambia menús ni escribe datos.
 *
 * Comprueba:
 * 1. Categorías y URLs que ya aparecen en el menú del sitio.
 * 2. Si cada página de categoría expone su imagen destacada en
 *    section.category-banner img.
 * 3. Si la imagen se puede obtener desde el mismo origen.
 */
(async () => {
  const BASE = location.origin;
  const LINK_SELECTORS = [
    '.desktop-list-subitems a[href]',
    '.mobile-list-subitems a[href]',
    '[class*="list-subitems"] a[href]'
  ];

  const normalizeUrl = (href) => {
    try {
      const url = new URL(href, BASE);
      if (url.origin !== BASE) return null;
      url.hash = '';
      url.search = '';
      return url.pathname === '/' ? url.origin + '/' : (url.href.endsWith('/') ? url.href.slice(0, -1) : url.href);
    } catch {
      return null;
    }
  };

  const links = [...new Set(
    LINK_SELECTORS.flatMap((selector) =>
      [...document.querySelectorAll(selector)].map((a) => {
        const href = normalizeUrl(a.getAttribute('href'));
        const name = (a.textContent || '').trim().split(/\\s/).filter(Boolean).join(' ');
        if (!href || !name || href === BASE + '/productos' ||
            href === BASE + '/productos/' || href === BASE + '/categorias' ||
            href === BASE + '/categorias/') return null;
        return JSON.stringify({ name, url: href });
      }).filter(Boolean)
    )
  )].map((item) => JSON.parse(item));

  const unique = [...new Map(links.map((item) => [item.url, item])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

  const queue = [...unique];
  const results = [];
  const worker = async () => {
    while (queue.length) {
      const category = queue.shift();
      try {
        const response = await fetch(category.url, {
          credentials: 'same-origin',
          headers: { Accept: 'text/html' }
        });
        if (!response.ok) {
          results.push({ ...category, status: response.status, image: '', result: 'HTTP error' });
          continue;
        }
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const img = doc.querySelector('section.category-banner img');
        const rawImage = img?.getAttribute('src') ||
          img?.getAttribute('data-src') ||
          img?.getAttribute('data-lazy-src') || '';
        const image = rawImage ? new URL(rawImage, category.url).href : '';
        results.push({
          ...category,
          status: response.status,
          image,
          alt: img?.getAttribute('alt') || '',
          result: image ? 'Imagen encontrada' : 'Sin imagen en category-banner'
        });
      } catch (error) {
        results.push({
          ...category,
          status: 'FETCH_ERROR',
          image: '',
          result: String(error?.message || error)
        });
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(5, queue.length) }, worker));
  results.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

  const summary = {
    origen: BASE,
    enlacesEncontrados: unique.length,
    imagenesEncontradas: results.filter((item) => item.image).length,
    sinImagen: results.filter((item) => !item.image).length,
    errores: results.filter((item) => item.status !== 200).length
  };

  console.group('Sager Store · Diagnóstico de categorías');
  console.table(summary);
  console.table(results);
  console.log('Datos completos (JSON):', JSON.stringify({ summary, categories: results }, null, 2));
  console.groupEnd();

  return { summary, categories: results };
})();

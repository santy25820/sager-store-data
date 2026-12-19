const CATALOG_URL =
  "https://raw.githubusercontent.com/santy25820/sager-store-data/test/product-specs-automation/productos/datos-lego.json";
const CACHE_KEY = new Request("https://sager-catalogo-cache.invalid/catalog.json");

function corsHeaders(origin) {
  const allowed = origin === "https://sagerstore.mitiendanube.com";
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://sagerstore.mitiendanube.com",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(body, status, origin, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin),
      ...extra
    }
  });
}

async function loadCatalog() {
  const cache = caches.default;
  const cached = await cache.match(CACHE_KEY);
  if (cached) return cached.json();

  const upstream = await fetch(CATALOG_URL, {
    headers: { "Accept": "application/json" },
    cf: { cacheTtl: 300, cacheEverything: true }
  });
  if (!upstream.ok) throw new Error("No se pudo leer el catálogo: HTTP " + upstream.status);

  const data = await upstream.json();
  if (!data || !data.products || typeof data.products !== "object") {
    throw new Error("El catálogo recibido no tiene el formato esperado.");
  }

  const response = new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" }
  });
  await cache.put(CACHE_KEY, response);
  return data;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "GET") {
      return json({ error: "Método no permitido." }, 405, origin, { Allow: "GET, OPTIONS" });
    }

    if (url.pathname === "/v1/health") {
      try {
        const catalog = await loadCatalog();
        return json({
          status: "ok",
          service: "Sager Store LEGO Catalog",
          productCount: catalog.productCount || 0,
          updatedAt: catalog.updatedAt || null
        }, 200, origin);
      } catch (error) {
        return json({ status: "error", message: error.message }, 502, origin);
      }
    }

    const match = url.pathname.match(/^\/v1\/sets\/(\d{3,8})\/?$/);
    if (!match) return json({ error: "Ruta no encontrada." }, 404, origin);

    try {
      const catalog = await loadCatalog();
      const product = catalog.products[match[1]];
      if (!product) return json({ error: "Set no encontrado.", setNumber: match[1] }, 404, origin);
      return json({
        setNumber: match[1],
        catalogUpdatedAt: catalog.updatedAt || null,
        product
      }, 200, origin, { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" });
    } catch (error) {
      return json({ error: "No se pudo consultar el catálogo." }, 502, origin);
    }
  }
};

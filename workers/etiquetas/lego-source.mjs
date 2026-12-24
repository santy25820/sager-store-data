const LEGO_ORIGIN = "https://www.lego.com";
const PRODUCT_PATH = /^\/[^/]+\/product\/[^/]*?(\d{4,8})\/?$/i;
const MONTHS_ES = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
  julio: 7, agosto: 8, septiembre: 9, setiembre: 9,
  octubre: 10, noviembre: 11, diciembre: 12
};
const MONTHS_EN = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12
};

function decodeHtml(value) {
  return String(value || "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function textFromHtml(value) {
  return decodeHtml(String(value || "").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function monthKey(year, month) {
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;
  return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0");
}

function parseAvailabilityDate(value) {
  const text = textFromHtml(value).toLowerCase();
  let match = /\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+(\d{4})\b/i.exec(text);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS_ES[match[2]];
    const year = Number(match[3]);
    if (day >= 1 && day <= 31) return { date: year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0"), launchMonth: monthKey(year, month) };
  }

  match = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})\b/i.exec(text);
  if (match) {
    const month = MONTHS_EN[match[1]];
    const day = Number(match[2]);
    const year = Number(match[3]);
    if (day >= 1 && day <= 31) return { date: year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0"), launchMonth: monthKey(year, month) };
  }

  match = /\b(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/.exec(text);
  if (match) return { date: match[0], launchMonth: match[1] + "-" + match[2] };
  return { date: null, launchMonth: null };
}

function extractSetNumberFromUrl(value) {
  try {
    const url = new URL(value, LEGO_ORIGIN);
    if (url.origin !== LEGO_ORIGIN) return null;
    const match = PRODUCT_PATH.exec(url.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function extractAvailabilityText(html) {
  const source = String(html || "");
  const selectors = [
    /<[^>]*data-test=["']product-overview-availability["'][^>]*>([\s\S]*?)<\/[^>]+>/i,
    /<[^>]*data-testid=["']product-overview-availability["'][^>]*>([\s\S]*?)<\/[^>]+>/i
  ];
  for (const pattern of selectors) {
    const match = pattern.exec(source);
    if (match) return textFromHtml(match[1]);
  }

  const plain = textFromHtml(source);
  const match = /(reservar(?: ahora)?[^.]{0,180}(?:disponible|estará disponible)[^.]{0,100}|disponible próximamente[^.]{0,100}|coming soon[^.]{0,100}|pre-order[^.]{0,100})/i.exec(plain);
  return match ? match[1].trim() : "";
}

export function parseLegoProductPage(html, url) {
  const setNumber = extractSetNumberFromUrl(url);
  const availabilityText = extractAvailabilityText(html);
  const normalized = availabilityText.toLowerCase();
  const isPreorder = /\breservar\b|\bpróximamente\b|\bcoming soon\b|\bpre[- ]order\b/.test(normalized);
  const parsedDate = parseAvailabilityDate(availabilityText);

  return {
    setNumber,
    availabilityText,
    launchStatus: isPreorder && parsedDate.launchMonth ? "preventa" : null,
    availabilityDate: isPreorder ? parsedDate.date : null,
    launchMonth: isPreorder ? parsedDate.launchMonth : null,
    needsReview: isPreorder && !parsedDate.launchMonth
  };
}

function extractAttribute(tag, name) {
  const pattern = new RegExp('\\b' + name + '\\s*=\\s*"(.*?)"', 'i');
  const match = pattern.exec(tag);
  return match ? decodeHtml(match[1]) : null;
}

function extractCategoryProductLinks(html, baseUrl) {
  const source = String(html || "");
  const anchorPattern = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
  const matches = [];
  let match;
  while ((match = anchorPattern.exec(source))) {
    const opening = /^<a\b[^>]*>/i.exec(match[0]);
    if (!opening) continue;
    const href = extractAttribute(opening[0], "href");
    if (!href) continue;
    let url;
    try { url = new URL(href, baseUrl || LEGO_ORIGIN); } catch { continue; }
    if (url.origin !== LEGO_ORIGIN) continue;
    const setNumber = extractSetNumberFromUrl(url.href);
    if (!setNumber) continue;
    matches.push({ setNumber, url: url.origin + url.pathname, start: match.index, end: anchorPattern.lastIndex });
  }

  const products = new Map();
  for (let i = 0; i < matches.length; i++) {
    const item = matches[i];
    if (products.has(item.setNumber)) continue;
    const nextDifferent = matches.slice(i + 1).find((candidate) => candidate.setNumber !== item.setNumber);
    const cardText = textFromHtml(source.slice(item.end, nextDifferent ? nextDifferent.start : source.length));
    if (!/próxima retirada|retiring soon/i.test(cardText)) continue;
    products.set(item.setNumber, { setNumber: item.setNumber, url: item.url });
  }
  return [...products.values()];
}
function extractPaginationUrls(html, baseUrl) {
  const found = new Set();
  const source = String(html || "");
  const anchors = source.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];
  for (const anchor of anchors) {
    const opening = /^<a\b[^>]*>/i.exec(anchor);
    if (!opening) continue;
    const href = extractAttribute(opening[0], "href");
    if (!href) continue;
    let url;
    try { url = new URL(href, baseUrl || LEGO_ORIGIN); } catch { continue; }
    if (url.origin !== LEGO_ORIGIN) continue;
    if (url.searchParams.has("offset") || url.searchParams.has("page") || /load[-_]?more|pagination/i.test(anchor)) {
      found.add(url.href);
    }
  }

  const buttons = source.match(/<button\b[^>]*>/gi) || [];
  for (const button of buttons) {
    for (const attr of ["data-url", "data-href", "data-next-url"]) {
      const value = extractAttribute(button, attr);
      if (!value) continue;
      try {
        const url = new URL(value, baseUrl || LEGO_ORIGIN);
        if (url.origin === LEGO_ORIGIN) found.add(url.href);
      } catch {}
    }
  }
  return [...found];
}

export function parseLegoLastChancePage(html, url) {
  const source = String(html || "");
  const plain = textFromHtml(source);
  // LEGO muestra el contador como "Mostrando 20 de 62" y el texto
  // "62 productos" puede aparecer en otro elemento, sin formar parte del contador.
  // También admitimos el formato de rango "Showing 1-20 of 62".
  const countMatch = /(?:showing|mostrando)\s+(?:(\d+)\s*[-–]\s*(\d+)|(\d+))\s+(?:of|de)\s+([\d,.]+)/i.exec(plain);
  const loadedCount = countMatch
    ? Number((countMatch[2] || countMatch[3]).replace(/[.,\s]/g, ""))
    : extractCategoryProductLinks(source, url).length;
  const totalCount = countMatch ? Number(countMatch[4].replace(/[.,\s]/g, "")) : null;
  const loadMore = /\bload more\b|\bcargar más\b/i.test(plain);
  const needsPagination = Boolean(totalCount !== null && loadedCount < totalCount);
  let nextPageUrl = null;
  if (needsPagination && url) {
    try {
      const next = new URL(url, LEGO_ORIGIN);
      const currentPage = Math.max(1, Number(next.searchParams.get("page") || 1));
      next.searchParams.set("page", String(currentPage + 1));
      nextPageUrl = next.href;
    } catch {}
  }
  return {
    products: extractCategoryProductLinks(source, url),
    paginationUrls: extractPaginationUrls(source, url),
    loadedCount,
    totalCount,
    hasLoadMore: loadMore,
    needsPagination,
    nextPageUrl
  };
}


export async function fetchLegoLastChanceProducts(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const startUrl = options.url || LEGO_ORIGIN + "/es-us/categories/last-chance-to-buy";
  const maxPages = Number.isInteger(options.maxPages) && options.maxPages > 0 ? options.maxPages : 8;
  if (typeof fetchImpl !== "function") throw new Error("fetch no está disponible");

  const products = new Map();
  let currentUrl = startUrl;
  let expectedTotal = null;
  let pagesFetched = 0;
  const pageDiagnostics = [];
  const firstSeenPage = new Map();
  let lastLoadedCount = 0;

  while (currentUrl && pagesFetched < maxPages) {
    const response = await fetchImpl(currentUrl, {
      headers: {
        Accept: "text/html",
        "Accept-Language": "es-US,es;q=0.9,en;q=0.8"
      }
    });
    if (!response || !response.ok) {
      const status = response && Number.isFinite(response.status) ? response.status : "sin respuesta";
      throw new Error("No se pudo consultar la categoría LEGO: " + status);
    }

    const html = await response.text();
    const parsed = parseLegoLastChancePage(html, currentUrl);
    pagesFetched += 1;
    if (parsed.totalCount !== null) expectedTotal = parsed.totalCount;
    lastLoadedCount = parsed.loadedCount;

    const pageSetNumbers = parsed.products.map((product) => product.setNumber).filter(Boolean);
    const repeatedWithinPage = pageSetNumbers.filter((setNumber, index) => pageSetNumbers.indexOf(setNumber) !== index);
    const repeatedFromEarlierPage = pageSetNumbers.filter((setNumber) => firstSeenPage.has(setNumber));
    for (const setNumber of pageSetNumbers) {
      if (!firstSeenPage.has(setNumber)) firstSeenPage.set(setNumber, pagesFetched);
    }
    pageDiagnostics.push({
      page: pagesFetched,
      url: currentUrl,
      productCount: parsed.products.length,
      setNumbers: pageSetNumbers,
      repeatedWithinPage: [...new Set(repeatedWithinPage)],
      repeatedFromEarlierPage: [...new Set(repeatedFromEarlierPage)]
    });
    for (const product of parsed.products) {
      if (product.setNumber) products.set(product.setNumber, product);
    }

    if (!parsed.needsPagination) {
      if (expectedTotal !== null && lastLoadedCount < expectedTotal) {
        throw new Error("La categoría LEGO no llegó al total anunciado; extracción incompleta");
      }
      return {
        products: [...products.values()],
        pagesFetched,
        loadedCount: lastLoadedCount,
        totalCount: expectedTotal,
        complete: true
      };
    }

    if (!parsed.nextPageUrl) {
      throw new Error("LEGO indica que hay más productos, pero no se pudo calcular la siguiente página");
    }
    currentUrl = parsed.nextPageUrl;
  }

  throw new Error("Se alcanzó el límite de páginas antes de completar la categoría LEGO");
}

export function mergeRetirementDetection(previous, detectedAt, sourceUrl) {
  const existing = previous && previous.retirement && typeof previous.retirement === "object"
    ? previous.retirement
    : null;
  if (existing && existing.detected === true) return existing;
  return {
    detected: true,
    detectedAt: detectedAt || new Date().toISOString(),
    sourceUrl: sourceUrl || null
  };
}

export function resolveMutuallyExclusiveStatus(preorder, retirement) {
  if (preorder && retirement) {
    return { status: null, needsReview: true, reason: "preventa_y_retirada" };
  }
  if (preorder) return { status: "preventa", needsReview: false, reason: null };
  if (retirement) return { status: "retirada", needsReview: false, reason: null };
  return { status: null, needsReview: false, reason: null };
}

function extractItemListSetNumbers(html) {
  const source = String(html || "");
  const scripts = source.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  const setNumbers = new Set();

  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    if (types.includes("ItemList") && Array.isArray(node.itemListElement)) {
      for (const entry of node.itemListElement) {
        const item = entry && entry.item ? entry.item : entry;
        if (!item || typeof item !== "object") continue;
        const fromSku = String(item.sku || "").match(/^\d{4,8}$/)?.[0];
        const fromUrl = item.url ? extractSetNumberFromUrl(item.url) : null;
        const setNumber = fromSku || fromUrl;
        if (setNumber) setNumbers.add(setNumber);
      }
    }
    if (node["@graph"]) visit(node["@graph"]);
  };

  for (const script of scripts) {
    const json = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
    try { visit(JSON.parse(json)); } catch {}
  }
  return setNumbers;
}

function extractNewProductCards(html, baseUrl) {
  const source = String(html || "");
  const itemListSetNumbers = extractItemListSetNumbers(source);
  const hasAuthoritativeItemList = itemListSetNumbers.size > 0;
  const anchorPattern = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
  const matches = [...source.matchAll(anchorPattern)];
  const anchorsBySet = new Map();

  for (const match of matches) {
    const opening = /^<a\b[^>]*>/i.exec(match[0]);
    if (!opening) continue;
    const href = extractAttribute(opening[0], "href");
    if (!href) continue;

    let url;
    try { url = new URL(href, baseUrl || LEGO_ORIGIN); } catch { continue; }
    if (url.origin !== LEGO_ORIGIN) continue;

    const setNumber = extractSetNumberFromUrl(url.href);
    if (!setNumber) continue;
    // Cuando LEGO publica ItemList en JSON-LD, esa lista define qué productos
    // pertenecen al catálogo; evita capturar recomendaciones o módulos externos.
    if (hasAuthoritativeItemList && !itemListSetNumbers.has(setNumber)) continue;

    const title = textFromHtml(match[0]);
    const existing = anchorsBySet.get(setNumber);
    if (existing) {
      if (!existing.title && title) existing.title = title;
      continue;
    }

    anchorsBySet.set(setNumber, {
      setNumber,
      url: url.origin + url.pathname,
      title,
      start: match.index,
      end: match.index + match[0].length
    });
  }

  const anchors = [...anchorsBySet.values()].sort((a, b) => a.start - b.start);
  const products = [];
  for (let i = 0; i < anchors.length; i++) {
    const item = anchors[i];
    const previous = anchors[i - 1];
    const next = anchors[i + 1];
    const cardStart = previous ? previous.end : item.start;
    const cardEnd = next ? next.start : Math.min(source.length, item.end + 12000);
    const cardText = textFromHtml(source.slice(cardStart, cardEnd));
    const titleIndex = item.title ? cardText.lastIndexOf(item.title) : -1;
    const availabilityText = titleIndex >= 0
      ? cardText.slice(titleIndex + item.title.length).trim()
      : cardText;
    const normalized = availabilityText.toLowerCase();
    const isPreorder = /\breservar\b|\bpróximamente\b|\bcoming soon\b|\bpre[- ]?order\b/.test(normalized);
    const parsedDate = parseAvailabilityDate(availabilityText);

    products.push({
      setNumber: item.setNumber,
      url: item.url,
      title: item.title,
      availabilityText,
      launchStatus: isPreorder && parsedDate.launchMonth ? "preventa" : null,
      availabilityDate: isPreorder ? parsedDate.date : null,
      launchMonth: isPreorder ? parsedDate.launchMonth : null,
      needsReview: isPreorder && !parsedDate.launchMonth
    });
  }

  return products;
}

export function parseLegoNewProductsPage(html, url) {
  const source = String(html || "");
  const plain = textFromHtml(source);
  const countMatch = /(?:showing|mostrando)\s+(?:(\d+)\s*[-–]\s*(\d+)|(\d+))\s+(?:of\s+([\d,.]+)|products|productos)/i.exec(plain);
  const totalCount = countMatch
    ? Number((countMatch[4] || countMatch[3] || countMatch[2]).replace(/[.,\s]/g, ""))
    : null;
  const products = extractNewProductCards(source, url);

  let nextPageUrl = null;
  if (totalCount !== null && url) {
    try {
      const current = new URL(url, LEGO_ORIGIN);
      const currentPage = Math.max(1, Number(current.searchParams.get("page") || 1));
      const pageSize = 24;
      if (currentPage * pageSize < totalCount) {
        current.searchParams.set("page", String(currentPage + 1));
        current.searchParams.delete("offset");
        nextPageUrl = current.href;
      }
    } catch {}
  }

  return {
    products,
    loadedCount: products.length,
    totalCount,
    nextPageUrl,
    complete: totalCount !== null && products.length > 0 && !nextPageUrl
  };
}

export async function fetchLegoNewProducts(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const startUrl = options.url || LEGO_ORIGIN + "/en-us/categories/new-sets-and-products?page=1";
  const maxPages = Number.isInteger(options.maxPages) && options.maxPages > 0 ? options.maxPages : 20;
  if (typeof fetchImpl !== "function") throw new Error("fetch no está disponible");

  const products = new Map();
  let currentUrl = startUrl;
  let expectedTotal = null;
  let pagesFetched = 0;
  const pageDiagnostics = [];
  const firstSeenPage = new Map();

  while (currentUrl && pagesFetched < maxPages) {
    const response = await fetchImpl(currentUrl, {
      headers: {
        Accept: "text/html",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });
    if (!response || !response.ok) {
      const status = response && Number.isFinite(response.status) ? response.status : "sin respuesta";
      throw new Error("No se pudo consultar el catálogo de novedades LEGO: " + status);
    }

    const html = await response.text();
    const parsed = parseLegoNewProductsPage(html, currentUrl);
    pagesFetched += 1;
    if (parsed.totalCount !== null) expectedTotal = parsed.totalCount;

    const pageSetNumbers = parsed.products.map((product) => product.setNumber).filter(Boolean);
    const repeatedWithinPage = pageSetNumbers.filter((setNumber, index) => pageSetNumbers.indexOf(setNumber) !== index);
    const repeatedFromEarlierPage = pageSetNumbers.filter((setNumber) => firstSeenPage.has(setNumber));
    for (const setNumber of pageSetNumbers) {
      if (!firstSeenPage.has(setNumber)) firstSeenPage.set(setNumber, pagesFetched);
    }
    pageDiagnostics.push({
      page: pagesFetched,
      url: currentUrl,
      productCount: parsed.products.length,
      setNumbers: pageSetNumbers,
      repeatedWithinPage: [...new Set(repeatedWithinPage)],
      repeatedFromEarlierPage: [...new Set(repeatedFromEarlierPage)]
    });

    for (const product of parsed.products) {
      if (product.setNumber) products.set(product.setNumber, product);
    }

    if (!parsed.nextPageUrl) {
      return {
        products: [...products.values()],
        pagesFetched,
        loadedCount: products.size,
        totalCount: expectedTotal,
        countDifference: expectedTotal === null ? null : products.size - expectedTotal,
        pageDiagnostics,
        complete: expectedTotal !== null && products.size === expectedTotal
      };
    }

    currentUrl = parsed.nextPageUrl;
  }

  throw new Error("Se alcanzó el límite de páginas antes de completar el catálogo LEGO");
}

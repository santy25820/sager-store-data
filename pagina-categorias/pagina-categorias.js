(() => {
  "use strict";

  const ROOT_ID = "sager-categories-page";
  const root = document.getElementById(ROOT_ID);
  if (!root || root.dataset.sagerLoaded === "true") return;
  root.dataset.sagerLoaded = "true";

  // En /categorias/ usamos nuestro encabezado propio como único H1.
  document.querySelectorAll("h1").forEach((heading) => {
    if (root.contains(heading) || heading.closest("nav")) return;
    const text = (heading.textContent || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("es");
    if (text === "categorías") heading.remove();
  });

  const BASE = window.location.origin;
  const CACHE_KEY = "sager-categories-page-v1";
  const CACHE_TTL = 30 * 60 * 1000;
  const EXCLUDED_PATHS = new Set([
    "/", "/productos", "/categorias", "/bricklink", "/decoracion",
    "/contacto", "/account/login", "/account/register"
  ]);

  const cleanText = (value) => (value || "").replace(/\s+/g, " ").trim();

  function getCategoryLinks() {
    const selectors = [
      ".desktop-list-subitems a[href]",
      ".mobile-list-subitems a[href]",
      '[class*="list-subitems"] a[href]'
    ];
    const found = new Map();

    document.querySelectorAll(selectors.join(",")).forEach((anchor) => {
      const name = cleanText(anchor.textContent);
      let url;
      try {
        url = new URL(anchor.getAttribute("href"), BASE);
      } catch (_) {
        return;
      }
      if (!name || url.origin !== BASE) return;
      url.hash = "";
      url.search = "";
      const path = url.pathname.replace(/\/+$/, "") || "/";
      if (EXCLUDED_PATHS.has(path)) return;
      if (/^\/(account|productos)(\/|$)/.test(path)) return;
      if (path.split("/").filter(Boolean).length !== 1) return;
      found.set(url.origin + path, { name, url: url.origin + path + "/" });
    });

    return [...found.values()].sort((a, b) => {
      const aIsExtras = a.name.localeCompare("Accesorios Extras", "es", { sensitivity: "base" }) === 0;
      const bIsExtras = b.name.localeCompare("Accesorios Extras", "es", { sensitivity: "base" }) === 0;
      if (aIsExtras && !bIsExtras) return 1;
      if (!aIsExtras && bIsExtras) return -1;
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
    });
  }

  function bestImage(img, pageUrl) {
    if (!img) return "";
    const srcset = img.getAttribute("srcset") || img.getAttribute("data-srcset") || "";
    const candidates = srcset.split(",").map((entry) => {
      const parts = entry.trim().split(/\s+/);
      if (!parts[0]) return null;
      const width = parts[1] && parts[1].endsWith("w")
        ? parseInt(parts[1], 10) : 0;
      return { src: parts[0], width };
    }).filter(Boolean).sort((a, b) => b.width - a.width);

    const source = candidates[0]?.src ||
      img.getAttribute("data-src") ||
      img.getAttribute("data-lazy-src") ||
      img.getAttribute("src") || "";
    if (!source || source === "categorias") return "";
    try {
      return new URL(source, pageUrl).href;
    } catch (_) {
      return "";
    }
  }

  async function fetchCategory(category) {
    try {
      const response = await fetch(category.url, {
        credentials: "same-origin",
        headers: { Accept: "text/html" }
      });
      if (!response.ok) return { ...category, image: "", status: response.status };
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const banner = doc.querySelector("section.category-banner img");
      return {
        ...category,
        image: bestImage(banner, category.url),
        alt: banner?.getAttribute("alt") || ("Categoría " + category.name),
        status: response.status
      };
    } catch (_) {
      return { ...category, image: "", status: "error" };
    }
  }

  async function mapWithLimit(items, limit, mapper) {
    const queue = [...items];
    const output = [];
    const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
      while (queue.length) {
        const item = queue.shift();
        output.push(await mapper(item));
      }
    });
    await Promise.all(workers);
    return output;
  }

  function readCache(links) {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (!cached || Date.now() - cached.savedAt > CACHE_TTL) return null;
      const currentSignature = links.map((item) => item.url).join("|");
      if (cached.signature !== currentSignature) return null;
      return cached.categories;
    } catch (_) {
      return null;
    }
  }

  function writeCache(links, categories) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        savedAt: Date.now(),
        signature: links.map((item) => item.url).join("|"),
        categories
      }));
    } catch (_) {}
  }

  function syncPlaceholderHeights(grid) {
    const rows = new Map();

    [...grid.children].forEach((card) => {
      if (card.hidden) return;
      const top = Math.round(card.getBoundingClientRect().top);
      if (!rows.has(top)) rows.set(top, []);
      rows.get(top).push(card);
    });

    rows.forEach((cards) => {
      const imageHeights = cards
        .filter((card) => card.querySelector(".sager-category-card__media img"))
        .map((card) => card.querySelector(".sager-category-card__media").getBoundingClientRect().height)
        .filter((height) => height > 0);
      const rowHeight = imageHeights.length
        ? Math.max(...imageHeights)
        : 0;

      cards.forEach((card) => {
        const media = card.querySelector(".sager-category-card__media");
        if (!media?.querySelector(".sager-category-card__placeholder")) return;
        const targetHeight = rowHeight || media.getBoundingClientRect().width;
        media.style.height = targetHeight > 0 ? targetHeight + "px" : "";
      });
    });
  }

  function observePlaceholderHeights(grid) {
    const sync = () => syncPlaceholderHeights(grid);
    sync();

    grid.querySelectorAll(".sager-category-card__media img").forEach((img) => {
      img.addEventListener("load", sync);
      img.addEventListener("error", sync);
    });

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(sync);
      grid.querySelectorAll(".sager-category-card__media img").forEach((img) => {
        observer.observe(img);
      });
    }
    window.addEventListener("resize", sync, { passive: true });
  }

  function render(categories) {
    const cards = categories.map((category) => {
      const card = document.createElement("a");
      card.className = "sager-category-card";
      card.href = category.url;
      card.setAttribute("aria-label", "Ver categoría " + category.name);

      const media = document.createElement("span");
      media.className = "sager-category-card__media";

      if (category.image) {
        const img = document.createElement("img");
        img.src = category.image;
        img.alt = category.alt || category.name;
        img.loading = "lazy";
        img.decoding = "async";
        media.appendChild(img);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "sager-category-card__placeholder";
        placeholder.textContent = "SAGER";
        media.appendChild(placeholder);
      }

      const title = document.createElement("span");
      title.className = "sager-category-card__title";
      title.textContent = category.name;
      card.append(media, title);
      return card;
    });

    root.replaceChildren();
    const section = document.createElement("section");
    section.className = "sager-categories";

    const intro = document.createElement("header");
    intro.className = "sager-categories__intro";
    const eyebrow = document.createElement("p");
    eyebrow.className = "sager-categories__eyebrow";
    eyebrow.textContent = "SAGER STORE ECUADOR";
    const heading = document.createElement("h1");
    heading.textContent = "Explora nuestras categorías";
    const description = document.createElement("p");
    description.className = "sager-categories__description";
    description.textContent = "Encuentra tus sets LEGO por tema y descubre nuevas colecciones.";
    intro.append(eyebrow, heading, description);

    const tools = document.createElement("div");
    tools.className = "sager-categories__tools";
    const search = document.createElement("input");
    search.type = "search";
    search.className = "sager-categories__search";
    search.placeholder = "Buscar una categoría...";
    search.setAttribute("aria-label", "Buscar una categoría");
    const count = document.createElement("span");
    count.className = "sager-categories__count";
    count.textContent = categories.length + (categories.length === 1 ? " categoría" : " categorías");
    tools.append(search, count);

    const grid = document.createElement("div");
    grid.className = "sager-categories__grid";
    const empty = document.createElement("p");
    empty.className = "sager-categories__empty";
    empty.hidden = true;
    empty.textContent = "No encontramos categorías con ese nombre.";

    cards.forEach((card) => grid.appendChild(card));
    search.addEventListener("input", () => {
      const term = cleanText(search.value).toLocaleLowerCase("es");
      let visible = 0;
      cards.forEach((card) => {
        const match = card.textContent.toLocaleLowerCase("es").includes(term);
        card.hidden = !match;
        if (match) visible++;
      });
      empty.hidden = visible !== 0;
      count.textContent = visible + (visible === 1 ? " categoría" : " categorías");
      syncPlaceholderHeights(grid);
    });

    section.append(intro, tools, grid, empty);
    root.appendChild(section);
    observePlaceholderHeights(grid);
  }

  function renderError() {
    root.innerHTML = '<section class="sager-categories sager-categories--message"><h1>Explora nuestras categorías</h1><p>No pudimos cargar las categorías en este momento. Recarga la página para intentarlo de nuevo.</p></section>';
  }

  async function init() {
    root.innerHTML = '<div class="sager-categories__loading" role="status">Cargando categorías...</div>';
    const links = getCategoryLinks();
    if (!links.length) {
      renderError();
      return;
    }

    const cached = readCache(links);
    if (cached) {
      render(cached);
      return;
    }

    const categories = await mapWithLimit(links, 5, fetchCategory);
    if (!categories.length) {
      renderError();
      return;
    }
    writeCache(links, categories);
    render(categories);
  }

  init().catch(renderError);
})();
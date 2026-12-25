const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const intercepted = [];
  const pageErrors = [];

  page.on("pageerror", error => pageErrors.push(error.message));

  // Sustituye el módulo únicamente dentro de este navegador de prueba.
  // La tienda pública y sus archivos no se modifican.
  await page.route("**/datos-lego-relacionados.js*", async route => {
    intercepted.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: require("node:fs").readFileSync("productos/datos-lego-relacionados.js", "utf8")
    });
  });

  try {
    const response = await page.goto(
      "https://sagerstore.mitiendanube.com/productos/lego-minecraft-la-justa-del-castillo-21606/",
      { waitUntil: "domcontentloaded", timeout: 90000 }
    );
    assert(response && response.ok(), "La ficha 21606 no respondió correctamente.");

    const targetLink = page.locator('a[href*="/productos/lego-minecraft-fortaleza-del-nether-21605/"]').first();
    await targetLink.waitFor({ state: "attached", timeout: 45000 });
    const card = targetLink.locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' js-item-product ')][1]");

    await page.waitForFunction(() => {
      const link = [...document.querySelectorAll('a[href*="/productos/lego-minecraft-fortaleza-del-nether-21605/"]')][0];
      const card = link && link.closest(".js-item-product");
      const container = card && card.querySelector(".js-product-item-image-container-private, .product-item-image-container, .item-image, .item-image-slider");
      return !!(container && container.querySelector(":scope > .sager-product-label--card"));
    }, null, { timeout: 45000 });

    assert(intercepted.length > 0,
      "La ficha no solicitó datos-lego-relacionados.js; no se pudo probar la sustitución del módulo.");

    await page.waitForTimeout(3500);

    const result = await card.evaluate(el => {
      const link = el.querySelector('a[href*="/productos/lego-minecraft-fortaleza-del-nether-21605/"]');
      const image = link && link.querySelector("img");
      const container = image && image.closest(".js-product-item-image-container-private, .product-item-image-container, .item-image, .item-image-slider");
      const label = container && container.querySelector(":scope > .sager-product-label--card");
      if (!label || !container) return { found: false };
      const style = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      return {
        found: true,
        text: label.textContent.trim(),
        className: label.className,
        directChild: label.parentElement === container,
        display: style.display,
        visibility: style.visibility,
        opacity: style.opacity,
        width: rect.width,
        height: rect.height,
        position: style.position,
        background: style.backgroundColor,
        color: style.color
      };
    });

    assert.equal(result.found, true, "No se encontró la etiqueta en la tarjeta 21605.");
    assert.equal(result.text, "PREVENTA · ENERO 2027", "El texto de la etiqueta no coincide.");
    assert.equal(result.directChild, true, "La etiqueta no es hija directa del contenedor de imagen.");
    assert.notEqual(result.display, "none", "La etiqueta está oculta por display:none.");
    assert.notEqual(result.visibility, "hidden", "La etiqueta está oculta por visibility:hidden.");
    assert(Number(result.opacity) > 0, "La etiqueta es transparente.");
    assert(result.width > 0 && result.height > 0, "La etiqueta no tiene dimensiones visibles.");
    assert.equal(pageErrors.length, 0, "La página registró errores JavaScript: " + pageErrors.join(" | "));

    await page.screenshot({ path: "artifacts/etiqueta-similares-21605.png", fullPage: false });
    console.log("RESULTADO PLAYWRIGHT:", JSON.stringify({ intercepted, ...result }, null, 2));
  } finally {
    await browser.close();
  }
})();

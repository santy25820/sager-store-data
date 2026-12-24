import assert from "node:assert/strict";
import {
  parseLegoProductPage,
  parseLegoLastChancePage,
  fetchLegoLastChanceProducts,
  mergeRetirementDetection,
  resolveMutuallyExclusiveStatus
} from "./lego-source.mjs";

const clockTower = `
  <span class="body-md-medium" data-test="product-overview-availability">
    Disponible próximamente el 4 de enero de 2027
  </span>`;
assert.deepEqual(parseLegoProductPage(clockTower, "https://www.lego.com/es-us/product/clock-tower-11391"), {
  setNumber: "11391",
  availabilityText: "Disponible próximamente el 4 de enero de 2027",
  launchStatus: "preventa",
  availabilityDate: "2027-01-04",
  launchMonth: "2027-01",
  needsReview: false
});

const dune = `
  <span data-test="product-overview-availability">
    Reservar ahora este artículo; estará disponible el 1 de enero de 2027
  </span>`;
const duneResult = parseLegoProductPage(dune, "https://www.lego.com/es-us/product/dune-shai-hulud-sandworm-of-arrakis-11392");
assert.equal(duneResult.setNumber, "11392");
assert.equal(duneResult.launchStatus, "preventa");
assert.equal(duneResult.availabilityDate, "2027-01-01");
assert.equal(duneResult.launchMonth, "2027-01");

const available = parseLegoProductPage(
  '<span data-test="product-overview-availability">Disponible ahora</span>',
  "https://www.lego.com/es-us/product/example-60444"
);
assert.equal(available.launchStatus, null);
assert.equal(available.launchMonth, null);

const noDate = parseLegoProductPage(
  '<span data-test="product-overview-availability">Reservar ahora</span>',
  "https://www.lego.com/es-us/product/example-60444"
);
assert.equal(noDate.launchStatus, null);
assert.equal(noDate.needsReview, true);

const lastChanceHtml = `
  <main>
    <p>62 productos</p>
    <p>Mostrando 2 de 62</p>
    <article><a href="/en-us/product/flower-arrangement-10314">Flower Arrangement</a><span>Retiring soon</span></article>
    <article><a href="/en-us/product/decorative-easter-egg-40812">Decorative Easter Egg</a><span>Retiring soon</span></article>
    <article><a href="/en-us/product/example-exclusive-60444">Example Exclusive</a><span>Exclusives</span></article>
    <a href="?offset=20">Next</a>
    <button data-next-url="/en-us/categories/last-chance-to-buy?offset=20">Cargar más</button>
  </main>`;
const category = parseLegoLastChancePage(lastChanceHtml, "https://www.lego.com/en-us/categories/last-chance-to-buy");
assert.deepEqual(category.products.map((item) => item.setNumber), ["10314", "40812"]);
assert.equal(category.loadedCount, 2);
assert.equal(category.totalCount, 62);
assert.equal(category.hasLoadMore, true);
assert.equal(category.needsPagination, true);
assert.equal(category.nextPageUrl, "https://www.lego.com/en-us/categories/last-chance-to-buy?page=2");
const rangeCounter = parseLegoLastChancePage(
  lastChanceHtml.replace("Mostrando 2 de 62", "Showing 1-20 of 62"),
  "https://www.lego.com/en-us/categories/last-chance-to-buy"
);
assert.equal(rangeCounter.loadedCount, 20);
assert.equal(rangeCounter.totalCount, 62);
assert.equal(rangeCounter.needsPagination, true);

const categoryPageTwo = parseLegoLastChancePage(lastChanceHtml, "https://www.lego.com/en-us/categories/last-chance-to-buy?page=2");
assert.equal(categoryPageTwo.nextPageUrl, "https://www.lego.com/en-us/categories/last-chance-to-buy?page=3");
assert.equal(category.paginationUrls.length, 1);
assert.match(category.paginationUrls[0], /offset=20/);

const pageCounts = [20, 44, 62];
const requestedUrls = [];
const fullCategory = await fetchLegoLastChanceProducts({
  url: "https://www.lego.com/en-us/categories/last-chance-to-buy",
  fetchImpl: async (url) => {
    requestedUrls.push(url);
    const count = pageCounts[requestedUrls.length - 1];
    return {
      ok: true,
      status: 200,
      text: async () => lastChanceHtml.replace("Mostrando 2 de 62", `Mostrando ${count} de 62`)
    };
  }
});
assert.equal(fullCategory.complete, true);
assert.equal(fullCategory.pagesFetched, 3);
assert.equal(fullCategory.loadedCount, 62);
assert.equal(fullCategory.totalCount, 62);
assert.equal(fullCategory.products.length, 2);
assert.equal(requestedUrls[1], "https://www.lego.com/en-us/categories/last-chance-to-buy?page=2");
assert.equal(requestedUrls[2], "https://www.lego.com/en-us/categories/last-chance-to-buy?page=3");

const sticky = mergeRetirementDetection(
  { retirement: { detected: true, detectedAt: "2026-12-20T00:00:00.000Z", sourceUrl: "old" } },
  "2026-12-24T00:00:00.000Z",
  "new"
);
assert.equal(sticky.detectedAt, "2026-12-20T00:00:00.000Z");
assert.equal(sticky.sourceUrl, "old");

assert.deepEqual(resolveMutuallyExclusiveStatus(true, true), {
  status: null, needsReview: true, reason: "preventa_y_retirada"
});
assert.equal(resolveMutuallyExclusiveStatus(true, false).status, "preventa");
assert.equal(resolveMutuallyExclusiveStatus(false, true).status, "retirada");

console.log("lego-source.test.mjs: pruebas correctas");

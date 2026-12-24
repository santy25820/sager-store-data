import assert from "node:assert/strict";
import { buildSetProductIndex, mergeLegoSourceData, resolveLaunchLifecycle, expireLaunchRecords } from "./lego-sync.mjs";

const catalog = {
  products: {
    "11391": { setNumber: "11391", productUrl: "https://sagerstore.mitiendanube.com/productos/lego-icons-torre-del-reloj-modular-11391/" },
    "11392": { setNumber: "11392", productUrl: "https://sagerstore.mitiendanube.com/productos/lego-icons-dune-shai-hulud-gusano-arena-11392/" },
    "10314": { setNumber: "10314", productUrl: "https://sagerstore.mitiendanube.com/productos/lego-icons-arreglo-floral-10314/" },
    "60444": { setNumber: "60444", productUrl: "https://example.com/not-a-sager-product/" }
  }
};

const launchIndex = 2027 * 12;
// 2027-01-01 02:00 UTC todavía es 31 de diciembre en Ecuador.
// El cambio de ciclo debe ocurrir según America/Guayaquil.
const ecuadorMonthIndex = (value) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil", year: "numeric", month: "2-digit"
  }).formatToParts(new Date(value));
  return Number(parts.find((part) => part.type === "year").value) * 12 +
    Number(parts.find((part) => part.type === "month").value) - 1;
};
assert.equal(ecuadorMonthIndex("2027-01-01T02:00:00.000Z"), 2026 * 12 + 11);
assert.equal(ecuadorMonthIndex("2027-01-01T05:00:00.000Z"), 2027 * 12);
assert.equal(resolveLaunchLifecycle("2027-01", launchIndex - 1).status, "active");
assert.equal(resolveLaunchLifecycle("2027-01", launchIndex).status, "active");
assert.equal(resolveLaunchLifecycle("2027-01", launchIndex + 1).status, "active");
assert.deepEqual(resolveLaunchLifecycle("2027-01", launchIndex + 2), {
  status: "expired",
  expiredLaunchMonth: "2027-01"
});
assert.equal(resolveLaunchLifecycle("2027-01", launchIndex - 1, "2027-01").status, "expired");

const expiredBySync = mergeLegoSourceData(
  {
    "/productos/lego-icons-torre-del-reloj-modular-11391/": {
      status: "active",
      launchMonth: "2027-01"
    }
  },
  catalog,
  [
    { setNumber: "11391", launchStatus: "preventa", launchMonth: "2027-01", availabilityDate: "2027-01-04" }
  ],
  [],
  "2027-03-01T05:00:00.000Z"
);
assert.equal(
  expiredBySync.products["/productos/lego-icons-torre-del-reloj-modular-11391/"].status,
  "expired",
  "una sincronización posterior no debe reactivar una NOVEDAD que ya cumplió dos meses"
);
assert.equal(
  expiredBySync.products["/productos/lego-icons-torre-del-reloj-modular-11391/"].expiredLaunchMonth,
  "2027-01"
);

const sweep = expireLaunchRecords({
  "/expired/": { status: "active", launchMonth: "2027-01" },
  "/still-active/": { status: "active", launchMonth: "2027-02" },
  "/already-expired/": { status: "expired", launchMonth: "2026-12", expiredLaunchMonth: "2026-12" },
  "/without-launch/": { status: "pending" }
}, launchIndex + 2);
assert.equal(sweep.expiredCount, 1);
assert.equal(sweep.products["/expired/"].status, "expired");
assert.equal(sweep.products["/expired/"].expiredLaunchMonth, "2027-01");
assert.equal(sweep.products["/still-active/"].status, "active");
assert.equal(sweep.products["/already-expired/"].status, "expired");
assert.equal(sweep.products["/without-launch/"].status, "pending");

const index = buildSetProductIndex(catalog);
assert.equal(index.size, 3);
assert.equal(index.get("11391").path, "/productos/lego-icons-torre-del-reloj-modular-11391/");

const previous = {
  "/productos/lego-icons-torre-del-reloj-modular-11391/": { status: "active", launchMonth: "2027-01" },
  "/productos/lego-icons-arreglo-floral-10314/": {
    status: "pending",
    retirement: { detected: true, detectedAt: "2026-12-20T00:00:00.000Z", sourceUrl: "old-source" }
  }
};

const result = mergeLegoSourceData(
  previous,
  catalog,
  [
    { setNumber: "11391", launchStatus: "preventa", launchMonth: "2027-01", availabilityDate: "2027-01-04", title: "Clock Tower", url: "https://www.lego.com/en-us/product/clock-tower-11391" },
    { setNumber: "11392", launchStatus: "preventa", launchMonth: "2027-01", availabilityDate: "2027-01-01", title: "Dune", url: "https://www.lego.com/en-us/product/dune-11392" }
  ],
  [
    { setNumber: "10314", url: "https://www.lego.com/en-us/product/flower-arrangement-10314" },
    { setNumber: "11391", url: "https://www.lego.com/en-us/product/clock-tower-11391" }
  ],
  "2026-12-24T12:00:00.000Z"
);

const clock = result.products["/productos/lego-icons-torre-del-reloj-modular-11391/"];
assert.equal(clock.legoSource.needsReview, true);
assert.equal(clock.legoSource.reviewReason, "preventa_y_retirada");
assert.equal(clock.launchMonth, "2027-01", "no se borra el historial previo mientras requiere revisión");
assert.equal(clock.retirement.detected, true);

// Una NOVEDAD vigente puede coincidir con una retirada estacional:
// la etiqueta pública de retirada prevalece y no requiere revisión.
const seasonalOverlap = mergeLegoSourceData(
  {
    "/productos/lego-icons-arreglo-floral-10314/": {
      status: "active",
      launchMonth: "2026-12"
    }
  },
  catalog,
  [],
  [{ setNumber: "10314" }],
  "2026-12-24T12:00:00.000Z"
);
const seasonalProduct = seasonalOverlap.products["/productos/lego-icons-arreglo-floral-10314/"];
assert.equal(seasonalProduct.launchMonth, "2026-12", "se conserva el ciclo interno de NOVEDAD");
assert.equal(seasonalProduct.status, "active");
assert.equal(seasonalProduct.retirement.detected, true);
assert.equal(seasonalProduct.legoSource.needsReview, false, "NOVEDAD y retirada no son un conflicto");
assert.equal(seasonalOverlap.stats.conflicts, 0);

const dune = result.products["/productos/lego-icons-dune-shai-hulud-gusano-arena-11392/"];
assert.equal(dune.launchMonth, "2027-01");
assert.equal(dune.status, "active");
assert.equal(dune.availabilityDate, "2027-01-01");
assert.equal(dune.legoSource.status, "preventa");
assert.equal(dune.legoSource.needsReview, false);

const floral = result.products["/productos/lego-icons-arreglo-floral-10314/"];
assert.equal(floral.retirement.detected, true);
assert.equal(floral.retirement.detectedAt, "2026-12-20T00:00:00.000Z");
assert.equal(floral.retirement.sourceUrl, "old-source", "la retirada confirmada debe ser persistente");

assert.deepEqual(result.stats.unmappedSetNumbers, []);
assert.equal(result.stats.mappedPreorders, 1, "el producto en conflicto no se asigna como preventa");
assert.equal(result.stats.mappedRetirements, 2);
assert.equal(result.stats.conflicts, 1);

const noDate = mergeLegoSourceData(
  {},
  catalog,
  [{ setNumber: "11392", launchStatus: null, launchMonth: null, needsReview: true }],
  [],
  "2026-12-24T12:00:00.000Z"
);
assert.equal(noDate.products["/productos/lego-icons-dune-shai-hulud-gusano-arena-11392/"].legoSource.needsReview, true);
assert.equal(noDate.products["/productos/lego-icons-dune-shai-hulud-gusano-arena-11392/"].legoSource.reviewReason, "fecha_preventa_no_detectada");

const ordinary = mergeLegoSourceData({}, catalog, [{ setNumber: "11392", launchStatus: null, needsReview: false }], [], "2026-12-24T12:00:00.000Z");
assert.equal(ordinary.products["/productos/lego-icons-dune-shai-hulud-gusano-arena-11392/"], undefined);

const unknown = mergeLegoSourceData({}, catalog, [], [{ setNumber: "99999" }], "2026-12-24T12:00:00.000Z");
assert.deepEqual(unknown.stats.unmappedSetNumbers, ["99999"]);

console.log("lego-sync.test.mjs: pruebas correctas");

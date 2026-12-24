import assert from "node:assert/strict";
import { selectAuditBatch, removeArchivedFromQueue } from "./audit.mjs";

const products = new Map([
  ["/productos/a/", { url: "https://sagerstore.mitiendanube.com/productos/a/", lastmod: null }],
  ["/productos/b/", { url: "https://sagerstore.mitiendanube.com/productos/b/", lastmod: "2026-12-01" }],
  ["/productos/c/", { url: "https://sagerstore.mitiendanube.com/productos/c/", lastmod: null }],
  ["/productos/d/", { url: "https://sagerstore.mitiendanube.com/productos/d/", lastmod: null }]
]);

const first = selectAuditBatch(products, null, 2, "/productos/c/");
assert.deepEqual(first.items.map((item) => item.path), ["/productos/c/", "/productos/d/"]);
assert.equal(first.cursor, "/productos/d/");

const second = selectAuditBatch(products, first.cursor, 2);
assert.deepEqual(second.items.map((item) => item.path), ["/productos/a/", "/productos/b/"]);
assert.equal(second.cursor, "/productos/b/");

const third = selectAuditBatch(products, second.cursor, 2);
assert.deepEqual(third.items.map((item) => item.path), ["/productos/c/", "/productos/d/"]);

const skipArchived = selectAuditBatch(
  products,
  null,
  2,
  "/productos/a/",
  (path) => path !== "/productos/b/" && path !== "/productos/c/"
);
assert.deepEqual(skipArchived.items.map((item) => item.path), ["/productos/a/", "/productos/d/"]);
assert.equal(skipArchived.cursor, "/productos/d/");

const allArchived = selectAuditBatch(products, null, 2, null, () => false);
assert.deepEqual(allArchived.items, []);
assert.equal(allArchived.cursor, "/productos/d/");

const missingCursor = selectAuditBatch(products, "/productos/z/", 1);
assert.deepEqual(missingCursor.items.map((item) => item.path), ["/productos/a/"]);

const empty = selectAuditBatch(new Map(), null, 2);
assert.deepEqual(empty.items, []);
assert.equal(empty.cursor, null);

const pendingWithArchived = [
  { path: "/productos/a/", url: "https://sagerstore.mitiendanube.com/productos/a/" },
  { path: "/productos/b/", url: "https://sagerstore.mitiendanube.com/productos/b/" },
  { path: "/productos/c/", url: "https://sagerstore.mitiendanube.com/productos/c/" }
];
const queueAfterArchive = removeArchivedFromQueue(pendingWithArchived, {
  "/productos/b/": { status: "expired" }
});
assert.deepEqual(queueAfterArchive.map((item) => item.path), [
  "/productos/a/", "/productos/c/"
]);

console.log("Pruebas de auditoría rotativa: OK");

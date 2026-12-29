import test from "node:test";
import assert from "node:assert/strict";
import { parseLegoPricePage } from "./index.mjs";

test("extrae precio y moneda desde JSON-LD Product/Offer", () => {
  const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Set de prueba","offers":{"@type":"Offer","price":"199.99","priceCurrency":"USD","availability":"https://schema.org/InStock"}}</script>`;
  assert.deepEqual(parseLegoPricePage(html), {
    price: 199.99, currency: "USD", availability: "https://schema.org/InStock",
    name: "Set de prueba", source: "json-ld"
  });
});
test("usa metadatos de precio cuando no hay JSON-LD válido", () => {
  const html = `<meta property="product:price:amount" content="239.99"><meta property="product:price:currency" content="USD"><meta property="og:title" content="Producto LEGO">`;
  assert.deepEqual(parseLegoPricePage(html), {
    price: 239.99, currency: "USD", availability: null, name: "Producto LEGO", source: "meta"
  });
});
test("no interpreta texto suelto como precio confirmado", () => {
  assert.equal(parseLegoPricePage("<html><body>$199.99</body></html>"), null);
});
test("rechaza precios cero o texto libre", () => {
  assert.equal(parseLegoPricePage('<meta property="product:price:amount" content="0">'), null);
  assert.equal(parseLegoPricePage('<meta property="product:price:amount" content="Consultar">'), null);
});

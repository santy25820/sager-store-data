# Sager LEGO Prices Worker

Worker independiente para consultar y confirmar precios oficiales de LEGO Shop USA.
No comparte código, KV, cron, rutas ni despliegue con Sager Etiquetas o Sager Catálogo.

## Estado
Piloto técnico. No desplegar automáticamente ni conectar todavía con Apps Script o Google Sheets.

## Endpoints
- `GET /health`: comprobación básica.
- `POST /lookup`: consulta autenticada.

Cuerpo de ejemplo:
```json
{
  "setNumber": "10352",
  "productUrl": "https://www.lego.com/en-us/product/the-simpsons-krusty-burger-10352"
}
```
Cabecera requerida: `Authorization: Bearer <PRICE_API_TOKEN>`.
El secreto debe configurarse como Worker Secret en Cloudflare; nunca se guarda en el repositorio.

Para el piloto 10352 se incluye la URL oficial conocida y puede omitirse `productUrl`.
Para otros sets se requiere una URL oficial validada cuyo path termine con el número del set.

## Estados
- `PRICE_CONFIRMED`: precio positivo extraído de JSON-LD Product/Offer o metadatos.
- `PRICE_NOT_CONFIRMED`: la página respondió, pero no se encontró un precio estructurado verificable.
- `LEGO_HTTP_BLOCK`: LEGO respondió HTTP 403.
- `LEGO_HTTP_ERROR`: LEGO respondió con otro HTTP no exitoso.
- `SOURCE_FETCH_ERROR`: error de red.
- `PRODUCT_URL_REQUIRED`: falta URL para un set fuera del piloto.

Nunca se interpreta texto suelto como precio ni se sustituye un precio desconocido por cero.

## Pruebas
Desde esta carpeta: `npm test`. Las pruebas usan HTML de ejemplo y no consultan LEGO.

## Seguridad y límites
No se usan proxies, rotación de IP, CAPTCHA solving ni técnicas para evadir controles. Cloudflare también puede recibir HTTP 403; en ese caso se informa el bloqueo y no se intenta eludirlo.

No tiene KV, R2, cron, dominios personalizados ni rutas. No escribe en el catálogo ni modifica Workers existentes.

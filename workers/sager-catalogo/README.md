# Sager Catalogo

Worker independiente para descubrir productos públicos de Sager Store y mantener el estado de las etiquetas PREVENTA / NOVEDAD.

## Fuentes de descubrimiento

1. `https://sagerstore.mitiendanube.com/sitemap.xml`: fuente principal. Solo se leen las etiquetas `<url><loc>` de fichas bajo `/productos/`; las URLs de imágenes `image:loc` se ignoran.
2. Página principal y categorías públicas: fuente complementaria para detectar productos recién publicados antes de que Tiendanube actualice el sitemap. El rastreador extrae enlaces de producto y enlaces de paginación presentes en el HTML.

No utiliza la API de Tiendanube ni listas manuales de productos.

## Marcador

Cada descripción puede incluir un comentario HTML:

```html
<!-- SAGER_LANZAMIENTO:2027-01 -->
```

El Worker lee el comentario desde el HTML público de la ficha. No utiliza `lastmod` como fecha de lanzamiento; solo puede utilizarlo para decidir si necesita volver a descargar una ficha.

## Reglas de etiquetas

- Antes del mes de lanzamiento: `PREVENTA · MES AÑO`.
- Durante el mes de lanzamiento y el siguiente: `NOVEDAD`.
- Desde el segundo mes calendario completo posterior al mes de lanzamiento: sin etiqueta.
- Zona horaria: `America/Guayaquil`.
- Al vencer una etiqueta, se conserva el mes vencido como historial mínimo para impedir que el mismo marcador vuelva a activar la etiqueta. Un marcador cambiado a otro mes permite un nuevo ciclo.

## Despliegue en Cloudflare

1. Crear un Worker llamado `sager-catalogo`.
2. Copiar el contenido de `index.js` en el editor del Worker.
3. Crear un namespace de Workers KV, por ejemplo `SAGER_CATALOGO`.
4. En Settings > Bindings, añadir una binding de tipo KV:
   - Variable name: `CATALOGO_KV`
   - KV namespace: `SAGER_CATALOGO`
5. En Settings > Triggers > Cron Triggers, añadir:
   - `15 7 * * *` (07:15 UTC, 02:15 en Ecuador).
6. Guardar y desplegar.
7. Ejecutar una vez el evento programado desde el panel de Cloudflare para poblar el KV inicial. Revisar los logs antes de conectar el frontend.
8. Verificar que `https://sager-catalogo.<tu-subdominio>.workers.dev/catalog.json` responda JSON con `generatedAt` y `products`.

## Contrato público

`GET /catalog.json`

Respuesta:

```json
{
  "version": 1,
  "generatedAt": "2026-12-13T07:15:00.000Z",
  "products": {
    "/productos/slug-del-producto/": {
      "launchMonth": "2027-01"
    }
  }
}
```

El endpoint solo publica fichas con marcador activo. Los productos sin marcador quedan registrados internamente como pendientes y no reciben etiqueta.

## Límites de seguridad y operación

- Solo expone lectura del catálogo.
- CORS limitado al origen público de Sager Store.
- No contiene secretos ni credenciales.
- El KV guarda el catálogo y el historial mínimo de vencimientos.
- Si el sitemap falla o no devuelve un `urlset` válido, el escaneo falla sin sustituir el catálogo almacenado por un resultado vacío.
- El Worker no interactúa con el checkout ni con `sager-pedidos-api`.

## Ejecución por lotes

Para mantenerse dentro de los límites de subsolicitudes de Workers, cada ejecución diaria procesa como máximo 16 páginas de categorías y 24 fichas de producto, además del sitemap y la portada. Las fichas nuevas encontradas en categorías se priorizan sobre la cola histórica. La primera carga completa del catálogo puede requerir varios ciclos diarios; no se debe conectar el frontend hasta comprobar que el producto 21599 ya fue revisado y que el endpoint devuelve su marcador cuando corresponda.

La respuesta `/catalog.json` incluye `stats` para comprobar el avance: `pendingProducts`, `scannedThisRun`, `categoriesVisitedThisRun` y `knownProducts`.

## Estado

Código inicial preparado. Antes de conectarlo a la tienda se debe desplegar, poblar KV y validar el descubrimiento con productos conocidos, incluidos 21599 y 77084.

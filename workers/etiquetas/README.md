# Worker independiente de etiquetas

Este servicio mantiene el catálogo de marcadores de lanzamiento y publica las etiquetas PREVENTA / NOVEDAD. Está separado del Worker `sager-catalogo`, que se reserva para datos técnicos LEGO y consultas de sets.

## Aislamiento

- Nombre Cloudflare: `sager-etiquetas`.
- Endpoint público: `GET /catalog.json`.
- Almacenamiento: binding KV `ETIQUETAS_KV`.
- Cron de auditoría configurado en `wrangler.toml.example`: `* * * * *` (cada minuto mientras se completa la auditoría).
- No depende de `workers/catalogo`, de sus rutas ni de sus despliegues.

## Conservación de datos existentes

El Worker anterior guardaba el estado bajo la clave `catalog:v1` en un namespace KV enlazado como `CATALOGO_KV`. Para recuperar el catálogo sin volver a rastrear todas las fichas desde cero, el nuevo binding `ETIQUETAS_KV` debe apuntar al **mismo namespace KV existente**. Cambiar el nombre del binding no cambia el namespace ni sus datos.

No crear un namespace nuevo salvo que se haya confirmado que el anterior ya no existe o se decida reconstruir el catálogo. Si se usa uno nuevo, la primera carga puede requerir varios ciclos programados.

## Configuración requerida en GitHub

Crear el secreto de repositorio:

- `ETIQUETAS_KV_NAMESPACE_ID`: ID del namespace KV que contiene el catálogo de etiquetas existente.

Se reutilizan también los secretos ya configurados:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

El workflow `.github/workflows/deploy-labels-worker.yml` genera el archivo Wrangler a partir de `wrangler.toml.example`; no se guarda ningún ID de Cloudflare en el repositorio.

## Validación antes de conectar la tienda

1. Confirmar que `ETIQUETAS_KV_NAMESPACE_ID` apunta al namespace antiguo.
2. Ejecutar el workflow manualmente desde `main`.
3. Comprobar `https://sager-etiquetas.santy25820.workers.dev/catalog.json`.
4. La respuesta debe incluir `generatedAt`, `stats` y `products`.
5. Revisar que existan productos conocidos con `launchMonth` activo.
6. Solo entonces el frontend debe consultar este endpoint.

## Archivo de productos con etiquetas vencidas

Los productos cuyo periodo de PREVENTA/NOVEDAD ya terminó se conservan en `products` con `status: "expired"` y `expiredLaunchMonth`. Ese registro funciona como histórico:

- No se vuelven a encolar por cambios de `lastmod`.
- Se excluyen de la auditoría rotativa de fichas públicas.
- No se borran del KV, por lo que queda constancia de que ya fueron procesados.
- Las estadísticas distinguen productos con etiqueta activa, archivados y registros sin etiqueta activa.

Los productos nuevos que aparezcan en el sitemap o en las categorías se siguen descubriendo y procesando normalmente. Esta política supone que un producto archivado no necesita reactivarse automáticamente si más adelante se le asigna otro marcador; para volver a evaluarlo habría que retirarlo del estado archivado mediante un procedimiento administrativo controlado.

## Revisión de fichas públicas

Además de detectar cambios mediante `lastmod`, el Worker hace una auditoría rotativa de fichas públicas:

- En cada ejecución consulta hasta 4 fichas de la rotación y reserva las otras 4 plazas del límite de 8 para la cola de descubrimientos y pendientes.
- La auditoría descarga el HTML público y vuelve a extraer los SKU; no depende de que Tienda Nube actualice `lastmod`.
- El cursor `auditCursorPath` se conserva en `catalog:v1`, por lo que cada ejecución continúa donde terminó la anterior.
- Si una ficha auditada ya estaba en la cola, se procesa una sola vez y se elimina únicamente esa entrada pendiente; las demás conservan su orden.
- En el primer ciclo, la rotación comienza por la ficha 21599 para validar el marcador publicado. Después, el cursor persistido controla el recorrido.
- El límite total sigue siendo de 8 fichas de producto por ejecución. No se reinicia ni se reconstruye la cola histórica.

La rotación es gradual: no promete detectar de inmediato un cambio de SKU en cualquier ficha. El tiempo para revisar todo el catálogo depende del número de productos y de las cuatro plazas diarias reservadas para auditoría.

## Sincronización con fuentes oficiales LEGO

El Worker consulta cada 6 horas las fuentes oficiales y relaciona los números de set con las fichas de Sager usando `productos/datos-lego.json`:

- Catálogo oficial de novedades: identifica preventas y su fecha de disponibilidad.
- Categoría «Última oportunidad»: solo incorpora productos cuyas tarjetas muestran el distintivo «Próxima retirada» / «Retiring soon».
- La relación se hace por número de set LEGO y por el campo `productUrl` del catálogo Sager; no se modifica el SKU de Tienda Nube.
- Si el catálogo oficial o cualquiera de las paginaciones no se descarga completo, el Worker no guarda la sincronización parcial y conserva el último estado válido.
- Las retiradas detectadas se conservan en `retirement` aunque LEGO quite posteriormente el distintivo.
- Si un producto aparece simultáneamente como PREVENTA y PRÓXIMA RETIRADA, se marca `needsReview` y no se publica ninguna de esas dos etiquetas automáticamente.
- Si una NOVEDAD vigente coincide con una PRÓXIMA RETIRADA, prevalece visualmente PRÓXIMA RETIRADA. El mes y el ciclo interno de NOVEDAD se conservan y no se requiere revisión.
- Los productos de LEGO que no tengan una ficha coincidente en el catálogo Sager se informan como `unmappedSetNumbers`; no se crean fichas ni etiquetas para ellos.

La API pública mantiene el campo `launchMonth` para PREVENTA / NOVEDAD y añade `retirement` y `needsReview`. La prioridad visual es: AGOTADO, PRÓXIMA RETIRADA, PREVENTA y NOVEDAD. Si coinciden NOVEDAD y PRÓXIMA RETIRADA, se muestra la retirada sin borrar el ciclo interno de NOVEDAD. La combinación PREVENTA + PRÓXIMA RETIRADA requiere revisión.

La frecuencia de 6 horas limita las consultas a LEGO; el Cron de auditoría de fichas y cola sigue siendo independiente. Esta integración no se activa hasta desplegar manualmente el Worker desde `main`.

## Marcadores

En el campo SKU de una variante:

```text
SAGER-LANZAMIENTO:2027-01
```

El Worker lee los SKU publicados en los datos de variantes y, como respaldo, el elemento visible `.js-product-sku`. Reconoce guiones escapados como `\\u002D`, valida meses del 01 al 12 y solo acepta un marcador único entre todas las variantes. Si detecta meses distintos en un mismo producto, no activa ninguna etiqueta para evitar una elección ambigua.

Reglas: PREVENTA antes del mes de lanzamiento; NOVEDAD durante el mes de lanzamiento y el siguiente; luego desaparece la etiqueta. Zona horaria `America/Guayaquil`.

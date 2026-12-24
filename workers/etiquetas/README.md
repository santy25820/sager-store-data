# Worker independiente de etiquetas

Este servicio mantiene el catálogo de marcadores de lanzamiento y publica las etiquetas PREVENTA / NOVEDAD. Está separado del Worker `sager-catalogo`, que se reserva para datos técnicos LEGO y consultas de sets.

## Aislamiento

- Nombre Cloudflare: `sager-etiquetas`.
- Endpoint público: `GET /catalog.json`.
- Almacenamiento: binding KV `ETIQUETAS_KV`.
- Cron: `15 7 * * *` (02:15 hora de Ecuador).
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

## Marcadores

En el campo SKU de una variante:

```text
SAGER-LANZAMIENTO:2027-01
```

El Worker lee los SKU publicados en los datos de variantes y, como respaldo, el elemento visible `.js-product-sku`. Reconoce guiones escapados como `\\u002D`, valida meses del 01 al 12 y solo acepta un marcador único entre todas las variantes. Si detecta meses distintos en un mismo producto, no activa ninguna etiqueta para evitar una elección ambigua.

Reglas: PREVENTA antes del mes de lanzamiento; NOVEDAD durante el mes de lanzamiento y el siguiente; luego desaparece la etiqueta. Zona horaria `America/Guayaquil`.

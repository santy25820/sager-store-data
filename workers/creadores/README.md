# Sager Store - Programa de Creadores

Worker independiente para recibir postulaciones y comunicarse con el Web App de Google Apps Script.

## Rutas

- GET /v1/config: entrega únicamente la clave pública de Turnstile.
- POST /v1/applications: valida el origen y la estructura básica, añade la autenticación servidor-servidor y reenvía la postulación a Apps Script.

## Variables de entorno

Configurar en Cloudflare, sin escribir valores secretos en el repositorio. El archivo `wrangler.toml.example` contiene los nombres de las dos variables no secretas; el secreto se carga por separado.

- \`SAGER_APPS_SCRIPT_URL\`: URL de implementación del Web App de Apps Script.
- \`SAGER_API_SECRET\`: el mismo secreto privado compartido con Apps Script.
- \`SAGER_CREATORS_TURNSTILE_SITE_KEY\`: clave pública de Turnstile.

El secreto de Turnstile se guarda exclusivamente en las Script Properties de Apps Script como \`SAGER_CREATORS_TURNSTILE_SECRET\`.

## Conexión con la página

La interfaz solo activa el formulario cuando existe una URL HTTPS configurada en la variable `window.SAGER_CREATORS_API_URL`. Después de desplegar y probar el Worker, definirla en la página de Sager Store antes de cargar `pagina-creadores/creadores.js`. No activar esta variable pública hasta terminar las pruebas integrales y no insertar secretos en la página.

## Despliegue

No se incluye workflow de despliegue automático en esta fase. Configurar y probar el Worker manualmente primero. No activar el formulario público hasta completar las pruebas integrales.

## Seguridad

- Solo acepta el origen oficial de Sager Store.
- No expone el secreto de autenticación.
- Limita el cuerpo a 32 KiB.
- No registra el contenido de postulaciones en los logs del Worker.
- Apps Script valida Turnstile, campos, edad, consentimiento y requisitos mínimos antes de guardar.

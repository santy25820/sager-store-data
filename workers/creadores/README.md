# Sager Store - Programa de Creadores

Worker independiente para recibir postulaciones y comunicarse con el Web App de Google Apps Script.

## Rutas

- GET /v1/config: entrega únicamente la clave pública de Turnstile.
- POST /v1/applications: valida el origen y la estructura básica, añade la autenticación servidor-servidor y reenvía la postulación a Apps Script.

## Variables de entorno

Configurar en Cloudflare, sin escribir valores secretos en el repositorio:

- \`SAGER_APPS_SCRIPT_URL\`: URL de implementación del Web App de Apps Script.
- \`SAGER_API_SECRET\`: el mismo secreto privado compartido con Apps Script.
- \`SAGER_CREATORS_TURNSTILE_SITE_KEY\`: clave pública de Turnstile.

El secreto de Turnstile se guarda exclusivamente en las Script Properties de Apps Script como \`SAGER_CREATORS_TURNSTILE_SECRET\`.

## Despliegue

No se incluye workflow de despliegue automático en esta fase. Configurar y probar el Worker manualmente primero. No activar el formulario público hasta completar las pruebas integrales.

## Seguridad

- Solo acepta el origen oficial de Sager Store.
- No expone el secreto de autenticación.
- Limita el cuerpo a 32 KiB.
- No registra el contenido de postulaciones en los logs del Worker.
- Apps Script valida Turnstile, campos, edad, consentimiento y requisitos mínimos antes de guardar.

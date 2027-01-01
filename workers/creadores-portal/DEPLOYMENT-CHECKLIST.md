# Despliegue gratuito — Programa de Creadores Sager Store

Este procedimiento mantiene el portal y el panel en Cloudflare Workers con direcciones `workers.dev`. No requiere comprar ni configurar un dominio propio.

> **Estado actual:** documentación de preparación. No se ha creado D1, no se han aplicado migraciones, no se han configurado secretos, no se han desplegado Workers y no se ha ejecutado la configuración de Google. Realizar estos pasos solo después de autorizar expresamente la puesta en marcha.

## 1. Direcciones gratuitas

Los Workers se publican con `workers_dev = true`. Cloudflare asigna el subdominio `workers.dev` de la cuenta. La dirección final depende del subdominio disponible en esa cuenta; no se debe adivinar ni escribir una dirección inventada.

Nombres previstos:
- Portal: `sager-creadores-portal.<subdominio-de-cuenta>.workers.dev`
- Administración: `sager-creadores-admin.<subdominio-de-cuenta>.workers.dev`

El portal es público en cuanto a su página de acceso, pero las funciones personales requieren sesión autenticada. El panel administrativo debe estar protegido por Cloudflare Access para todo su hostname.

## 2. Crear la base D1

Desde Cloudflare Dashboard, crear una base D1 llamada `SAGER_CREATOR_PORTAL`, o mediante Wrangler:

```bash
npx wrangler d1 create SAGER_CREATOR_PORTAL
```

Copiar el `database_id` que devuelve Cloudflare al archivo local `wrangler.toml`, tomando como base `wrangler.toml.example`. No guardar credenciales ni secretos en Git.

Aplicar las migraciones en orden a la base remota:

```bash
npx wrangler d1 migrations apply SAGER_CREATOR_PORTAL --remote
```

Verificar que aparecen las tablas de cuentas, invitaciones, sesiones, restablecimientos y límites públicos. No introducir datos personales manualmente.

## 3. Primer despliegue del portal

1. Copiar `wrangler.toml.example` como `wrangler.toml` local.
2. Completar el `database_id` real.
3. Mantener `workers_dev = true`.
4. Desplegar desde `workers/creadores-portal` con Wrangler.
5. Copiar la URL HTTPS exacta asignada por Cloudflare. No incluir una barra final.

Después del primer despliegue, configurar estas variables del Worker con la URL real:
- `SAGER_PORTAL_ORIGIN`: origen exacto del portal, por ejemplo `https://sager-creadores-portal.<subdominio-de-cuenta>.workers.dev`.
- `SAGER_PORTAL_BASE_URL`: la misma URL exacta.
- `SAGER_APPS_SCRIPT_URL`: URL `/exec` del Web App de Apps Script autorizado.

El valor de `ORIGIN` debe coincidir exactamente con `BASE_URL`, incluyendo el esquema HTTPS y sin barra final. El portal valida esta igualdad antes de crear enlaces de invitación o recuperación.

## 4. Secretos del portal

Crear dos secretos distintos, aleatorios y de al menos 32 caracteres. No reutilizar el secreto general de pedidos ni el secreto del panel administrativo.

| Secreto de Cloudflare Worker | Propiedad correspondiente en Apps Script | Uso |
|---|---|---|
| `SAGER_PORTAL_SERVICE_SECRET` | `SAGER_PORTAL_SERVICE_SECRET` | Apps Script solicita al portal enlaces de invitación y recuperación. |
| `SAGER_PORTAL_APPS_SCRIPT_SECRET` | `SAGER_PORTAL_APPS_SCRIPT_SECRET` | Portal autentica solicitudes servidor-servidor hacia Apps Script. |

Cargar los secretos mediante el panel de Cloudflare o `wrangler secret put`. En Apps Script, guardarlos directamente en **Configuración del proyecto → Propiedades del script**. Nunca enviarlos por chat, correo ni commits.

## 5. Configuración de Apps Script

Cuando se autorice la preparación de los recursos privados, ejecutar una sola vez `configurarProgramaCreadoresSager_()` en el proyecto Apps Script de pruebas. Esta función crea la carpeta privada y el libro con sus hojas; no se deben crear manualmente ni compartir.

Propiedades que deben quedar configuradas:

- `SAGER_CREATORS_SPREADSHEET_ID` y `SAGER_CREATORS_FOLDER_ID`: las guarda la función de configuración.
- `SAGER_API_SECRET`: secreto general ya compartido por el Worker de postulaciones y el Worker administrativo, de acuerdo con sus validaciones.
- `SAGER_CREATORS_TURNSTILE_SECRET`: clave secreta de Turnstile.
- `SAGER_CREATORS_ADMIN_EMAIL`: `santy25820@gmail.com`.
- `SAGER_PORTAL_WORKER_URL`: URL HTTPS exacta del Worker del portal.
- `SAGER_PORTAL_ORIGIN`: la misma URL HTTPS exacta del portal.
- `SAGER_PORTAL_SERVICE_SECRET` y `SAGER_PORTAL_APPS_SCRIPT_SECRET`: secretos independientes descritos arriba.

La variable de correo remitente que utiliza el proyecto debe conservar su configuración existente; no sustituirla por el correo administrador sin comprobar primero el remitente autorizado.

Mantener `SAGER_MODO_PRUEBAS = true`. En esta fase, los correos se simulan y no se envían.

## 6. Panel administrativo separado

Desplegar el Worker `sager-creadores-admin` con `workers_dev = true`. Configurar:
- Variable `SAGER_ADMIN_EMAIL = santy25820@gmail.com`.
- Variable o secreto `SAGER_APPS_SCRIPT_URL`: URL `/exec` del Web App de Apps Script.
- Secret `SAGER_API_SECRET`: el mismo valor que Apps Script valida en su propiedad `SAGER_API_SECRET`.
- Cloudflare Access como aplicación que proteja **todo el hostname** del panel.
- Política Allow con una única identidad: `santy25820@gmail.com`.

Apps Script también valida `SAGER_CREATORS_ADMIN_EMAIL = santy25820@gmail.com`. Las tres comprobaciones deben coincidir: Access, variable del Worker y propiedad de Apps Script.

No activar Access en el Worker público de postulaciones ni en el portal de creadores: el panel administrativo está aislado en su propio Worker.

## 7. Validación antes de abrir el programa

- [ ] Migraciones D1 aplicadas y verificadas.
- [ ] Portal responde por HTTPS en la dirección `workers.dev` asignada.
- [ ] Origen y URL base coinciden exactamente.
- [ ] Login, cierre de sesión, invitación y recuperación probados con cuentas de prueba.
- [ ] Sesiones y tokens no aparecen en Sheets, logs ni respuestas públicas.
- [ ] Panel administrativo inaccesible sin Access y accesible solo para el correo autorizado.
- [ ] Apps Script permanece en modo de pruebas; correos simulados.
- [ ] Carpeta y libro de Drive siguen privados, sin enlaces públicos ni permisos adicionales.
- [ ] Postulación, aceptación, invitación, dashboard, banco y pagos validados en datos de prueba.
- [ ] Revisión final de límites, cuotas y costos de Cloudflare antes de abrir el acceso.

## 8. Paso a dominio propio más adelante

No hace falta cambiar el diseño ni migrar las cuentas. Cuando Sager Store tenga presupuesto y un dominio propio, se podrá asignar un subdominio al Worker y actualizar `SAGER_PORTAL_ORIGIN`, `SAGER_PORTAL_BASE_URL`, `SAGER_PORTAL_WORKER_URL` y la aplicación Access. La base D1 y las cuentas pueden permanecer intactas.

**No desplegar, aplicar migraciones, crear recursos de Google ni enviar correos hasta recibir autorización expresa para la puesta en marcha.**

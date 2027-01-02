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

Antes de desplegar, confirmar la configuración del Web App en el manifiesto `appsscript.json`:

- **Ejecutar como:** el usuario que realiza el despliegue (`USER_DEPLOYING`).
- **Quién tiene acceso:** cualquier usuario, incluido anónimo (`ANYONE_ANONYMOUS`).

Este acceso público es necesario para que los Workers puedan llamar al endpoint `/exec` sin una sesión de Google. No significa que las operaciones queden abiertas: cada solicitud operativa debe superar la validación de secreto servidor-servidor; el panel además valida el correo administrativo permitido. No cambiar el acceso a usuarios de Google autenticados, porque los Workers no podrían completar estas llamadas.

Procedimiento de publicación del Web App:

1. En Apps Script, usar **Implementar → Nueva implementación → Aplicación web**.
2. Seleccionar las dos opciones anteriores y desplegar desde el proyecto de pruebas, no desde el proyecto de producción.
3. Copiar la URL terminada en `/exec` y usarla como `SAGER_APPS_SCRIPT_URL` en los tres Workers: postulaciones, portal y panel administrativo.
4. Si se publica una versión nueva, actualizar la implementación del Web App y confirmar que los tres Workers siguen apuntando a la URL correcta.

Cuando se autorice la preparación de los recursos privados, ejecutar `configurarProgramaCreadoresSager_()` en el proyecto Apps Script de pruebas. La función crea la carpeta privada y el libro con sus hojas, guarda cada ID a medida que se crea y puede reanudarse si la ejecución se interrumpe; no se deben crear manualmente ni compartir. Si encuentra un ID de libro existente sin el ID de su carpeta, se detiene para revisión manual en lugar de mover o adivinar el destino de un recurso existente.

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

### Worker público de postulaciones

El Worker `sager-creadores` debe permanecer independiente y con `workers_dev = true`. Configurar:

- Variable `SAGER_APPS_SCRIPT_URL`: la misma URL `/exec` del Web App.
- Secret `SAGER_API_SECRET`: el mismo secreto general que Apps Script valida en `SAGER_API_SECRET`.
- Variable `SAGER_CREATORS_TURNSTILE_SITE_KEY`: clave pública del sitio Turnstile.
- Script Property `SAGER_CREATORS_TURNSTILE_SECRET`: clave secreta correspondiente; nunca se expone al navegador.

El Worker acepta únicamente el origen fijo `https://sagerstore.mitiendanube.com`. Después de probar el endpoint directamente en staging, la página de Sager Store deberá recibir `window.SAGER_CREATORS_API_URL` con la URL HTTPS asignada al Worker. No activar esa variable en la página pública hasta completar y aprobar la matriz de pruebas. No proteger este Worker con Cloudflare Access, porque debe recibir postulaciones públicas.

## 6. Panel administrativo separado

Desplegar el Worker `sager-creadores-admin` con `workers_dev = true`. Configurar:
- Variable `SAGER_ADMIN_EMAIL = santy25820@gmail.com`.
- Variable `SAGER_APPS_SCRIPT_URL`: URL `/exec` del Web App de Apps Script.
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


## 9. Matriz de pruebas funcionales en entorno de ensayo

Ejecutar con una cuenta y datos de prueba, nunca con información bancaria real ni transferencias reales.

| Flujo | Prueba | Resultado esperado |
|---|---|---|
| Acceso administrativo | Abrir el panel sin sesión Access | Acceso denegado antes de mostrar la interfaz. |
| Acceso administrativo | Ingresar con `santy25820@gmail.com` | Panel disponible y API autorizada. |
| Acceso administrativo | Ingresar con otra identidad | Denegado por Access y por la comprobación del Worker. |
| Postulación | Enviar una solicitud válida | Se registra como pendiente; la respuesta pública no revela datos internos. |
| Postulación | Repetir el mismo `requestId` | No duplica la solicitud. |
| Evaluación | Aceptar una solicitud adulta | Código reservado y correo de invitación simulado en modo de pruebas. |
| Evaluación | Aceptar una solicitud de menor | Invitación dirigida únicamente al correo del representante legal. |
| Invitación | Intentar invitar con código reservado o suspendido | Rechazado; primero debe estar activo el código. |
| Invitación | Abrir enlace dos veces | La segunda activación se rechaza; el enlace vence a las 24 horas. |
| Activación | Completar activación con enlace válido | D1 cambia a activa y el registro privado sincroniza el portal como Activo; reintentos no duplican el historial. |
| Activación | Fallo temporal al sincronizar Apps Script | La cuenta sigue activada; el siguiente login o consulta de sesión vuelve a intentar sincronizar. |
| Suspensión | Suspender un código con cuenta activa | D1 bloquea la cuenta, revoca sesiones, invitaciones y restablecimientos pendientes. |
| Reactivación | Reactivar una cuenta que ya tenía contraseña | El acceso vuelve a activo, pero exige iniciar sesión de nuevo. |
| Reactivación | Reactivar una cuenta que aún no tenía contraseña | Permanece invitada; se requiere emitir una invitación nueva de un solo uso. |
| Cuenta | Contraseña inferior a 12 caracteres | Rechazada sin crear sesión. |
| Cuenta | Ocho intentos fallidos | Bloqueo temporal; respuesta sin revelar si el correo existe. |
| Sesión | Cerrar sesión y reutilizar cookie | Sesión revocada y acceso rechazado. |
| Recuperación | Solicitar recuperación para correo existente y no existente | Misma respuesta pública; no permite enumerar cuentas. |
| Recuperación | Reutilizar token o usarlo vencido | Rechazado; el cambio de contraseña revoca sesiones previas. |
| Dashboard | Consultar métricas con una sesión válida | Solo datos del creador vinculado a esa sesión. |
| Aislamiento | Modificar el identificador de creador desde el navegador | No permite consultar ni modificar otro creador. |
| Datos bancarios | Guardar datos de prueba | Se guardan en la hoja privada; el portal no vuelve a mostrar cuenta completa ni identificación. |
| Solicitud de pago | Solicitar menos de USD 10 disponibles | Rechazada sin crear solicitud. |
| Solicitud de pago | Repetir una solicitud con la misma clave idempotente | No duplica la solicitud ni reserva saldo dos veces. |
| Solicitud de pago | Crear una segunda solicitud en el mismo mes | Rechazada según la regla mensual. |
| Administración de pago | Marcar corrección o rechazo sin observación | Rechazado por validación. |
| Comprobante | Subir archivo no permitido o mayor a 1,5 MB | Rechazado sin publicar ni compartir el archivo. |
| Pago confirmado | Simular fallo de correo después de registrar pago | Pago sigue registrado; notificación queda recuperable sin repetir transferencia. |
| Privacidad | Revisar logs, respuestas y archivos públicos | No aparecen tokens, contraseñas, números de cuenta, documentos ni enlaces de Drive. |
| Modo de pruebas | Ejecutar acciones que generan correo | No se envía ningún correo real mientras `SAGER_MODO_PRUEBAS = true`. |

Registrar el resultado de cada prueba y corregir cualquier fallo antes de habilitar invitaciones reales. La validación automatizada no sustituye esta matriz funcional.

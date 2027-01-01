# Sager Store — Portal privado de Creadores

Esta carpeta contiene el servicio de autenticación individual. La información operativa del programa y los expedientes continúan en el libro privado de Google Sheets; las credenciales y sesiones nunca se almacenan en Sheets ni en el JSON público de códigos.

## Seguridad implementada

- Cloudflare D1 almacena cuentas, invitaciones, sesiones, recuperaciones y eventos de seguridad.
- Contraseñas: PBKDF2-SHA-256, salt aleatorio de 128 bits y 310.000 iteraciones.
- Tokens de invitación, sesión y recuperación: aleatorios; en D1 solo se guarda SHA-256.
- Invitaciones de un solo uso con vencimiento de 24 horas. Una nueva invitación revoca las anteriores no utilizadas.
- Sesiones opacas con vencimiento de 30 días y cookie `HttpOnly; Secure; SameSite=Lax; Path=/`.
- Recuperación de contraseña con token de un solo uso, vencimiento de una hora e invalidación de todas las sesiones existentes.
- Bloqueo temporal después de ocho intentos fallidos de acceso.
- Comprobación estricta del origen en operaciones del navegador y secreto servidor-servidor para las operaciones internas.
- Eventos de seguridad sin contraseñas, tokens ni datos bancarios.
- Cuentas suspendidas no pueden iniciar sesión ni renovar sesiones.

## Endpoints del Worker

| Método | Ruta | Uso |
|---|---|---|
| POST | `/internal/invitations` | Emite invitación para un `creatorId` aceptado; requiere secreto interno. Devuelve el enlace una sola vez. |
| POST | `/internal/password-resets` | Emite enlace de recuperación; requiere secreto interno. |
| POST | `/auth/activate` | Canjea invitación y establece contraseña. |
| POST | `/auth/login` | Verifica credenciales y crea sesión. |
| GET | `/auth/me` | Comprueba sesión y devuelve solo el correo de la cuenta. |
| POST | `/auth/logout` | Revoca sesión y elimina cookie. |
| POST | `/auth/reset` | Cambia contraseña y revoca todas las sesiones. |
| GET | `/health` | Estado básico del servicio; no expone configuración. |

Las operaciones internas reciben `X-Sager-Service-Secret`. El secreto debe tener al menos 32 caracteres y configurarse como secreto de Cloudflare, nunca en archivos versionados.

## Esquema

Aplicar todas las migraciones `migrations/*.sql` en orden a una base D1 nueva. `creator_accounts.creator_id` vincula el identificador interno de la pestaña privada `Creadores` con una cuenta. No se deben copiar contraseñas ni tokens a Sheets.

## Integración pendiente

- El puente administrativo ya está incorporado en `CreadoresPortalAdmin.gs`: toma el destinatario del expediente (para menores, el representante legal), solicita el enlace al Worker y lo envía con el servicio de correo de Apps Script. La ruta del panel está conectada, pero aún no se ha configurado ni ejecutado con servicios reales.
- Las pantallas de activación, login y cambio de contraseña ya están incorporadas y consumen los endpoints de autenticación.
- La página de sesión verificada es todavía una pantalla de acceso; no muestra datos del programa ni ventas.
- La emisión administrativa de enlaces de recuperación existe en el Worker, pero aún falta integrar el envío del correo y el flujo público de “olvidé mi contraseña” con Apps Script para evitar revelar si un correo existe.
- El dominio definitivo y los valores D1/secretos deben configurarse cuando se autorice el despliegue.

## Configuración adicional de recuperación\n\n- `SAGER_APPS_SCRIPT_URL`: URL HTTPS `/exec` del Apps Script integrado.\n- `SAGER_PORTAL_APPS_SCRIPT_SECRET`: secreto compartido con Apps Script para autenticar la llamada interna del Worker.\n- `SAGER_PORTAL_SERVICE_SECRET`: secreto que Apps Script usa para solicitar al Worker la creación del enlace de recuperación.\n\nLos dos secretos (`SAGER_PORTAL_APPS_SCRIPT_SECRET` y `SAGER_PORTAL_SERVICE_SECRET`) deben ser independientes y tener al menos 32 caracteres. Nunca se incluyen en variables versionadas.\n\n## Estado\n
El Worker y su configuración de ejemplo son código de rama de pruebas. No hay D1 real, no se han emitido invitaciones, no se han enviado correos ni se ha desplegado. No ejecutar migraciones ni crear recursos reales sin autorización expresa.


## Panel individual: métricas iniciales

La ruta autenticada `GET /api/portal/dashboard` obtiene la identidad desde la cookie de sesión validada en D1 y consulta Apps Script con el identificador interno de creador. El navegador no puede seleccionar otro creador ni enviar un código para consultar.

La pantalla muestra ventas netas atribuidas, comisiones generadas, pedidos y unidades de los últimos 90 días, junto con acumulados históricos. La fuente es `Registro financiero` y solo contiene líneas incorporadas después del correo de confirmación de pago. No se devuelven datos de clientes y la consulta no modifica hojas.

Las comisiones se etiquetan como generadas, no como disponibles para retiro. Las solicitudes de pago, estados de transferencia, comprobantes, recompensas y colaboraciones todavía no están conectados.

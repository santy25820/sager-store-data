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
- La página de sesión verificada muestra métricas personales, datos bancarios privados, saldo disponible e historial de solicitudes.
- La recuperación pública de contraseña está conectada con Apps Script y mantiene una respuesta genérica para no revelar si existe una cuenta.
- El dominio definitivo y los valores D1/secretos deben configurarse cuando se autorice el despliegue.

## Configuración adicional de recuperación\n\n- `SAGER_APPS_SCRIPT_URL`: URL HTTPS `/exec` del Apps Script integrado.\n- `SAGER_PORTAL_APPS_SCRIPT_SECRET`: secreto compartido con Apps Script para autenticar la llamada interna del Worker.\n- `SAGER_PORTAL_SERVICE_SECRET`: secreto que Apps Script usa para solicitar al Worker la creación del enlace de recuperación.\n\nLos dos secretos (`SAGER_PORTAL_APPS_SCRIPT_SECRET` y `SAGER_PORTAL_SERVICE_SECRET`) deben ser independientes y tener al menos 32 caracteres. Nunca se incluyen en variables versionadas.\n\n## Estado\n
El Worker y su configuración de ejemplo son código de rama de pruebas. No hay D1 real, no se han emitido invitaciones, no se han enviado correos ni se ha desplegado. No ejecutar migraciones ni crear recursos reales sin autorización expresa.


## Panel individual: métricas iniciales

La ruta autenticada `GET /api/portal/dashboard` obtiene la identidad desde la cookie de sesión validada en D1 y consulta Apps Script con el identificador interno de creador. El navegador no puede seleccionar otro creador ni enviar un código para consultar.

La pantalla muestra ventas netas atribuidas, comisiones generadas, pedidos y unidades de los últimos 90 días, junto con acumulados históricos. La fuente es `Registro financiero` y solo contiene líneas incorporadas después del correo de confirmación de pago. No se devuelven datos de clientes y la consulta no modifica hojas.

Las comisiones generadas se separan del saldo disponible. El portal permite registrar datos bancarios privados y crear una solicitud por mes cuando el saldo disponible alcanza USD 10. El Worker deriva el `creatorId` desde la sesión, y Apps Script aplica bloqueo de concurrencia e idempotencia. El historial muestra solicitudes y estados sin revelar identificación ni número de cuenta.


## Solicitudes de pago del creador

| Método | Ruta | Uso |
|---|---|---|
| POST | `/api/portal/bank` | Guarda datos bancarios desde una sesión autenticada. |
| GET | `/api/portal/payouts` | Consulta saldo y solicitudes del creador autenticado. |\n| GET | `/api/portal/payouts/proof?requestId=...` | Descarga el comprobante de una solicitud pagada propia, con sesión válida. |
| POST | `/api/portal/payouts` | Crea una solicitud mensual con identificador idempotente. |

El Worker obtiene el identificador de creador desde la sesión D1 y no acepta un identificador enviado por el navegador. Apps Script verifica el secreto servidor-servidor, valida la postulación y el requisito de representante legal para menores, y guarda los datos bancarios únicamente en el libro privado de creadores. Los números de cuenta y documentos no se devuelven al navegador.

La reserva de saldo se ejecuta bajo `ScriptLock` durante la lectura, verificación de saldo y escritura de la solicitud. Las solicitudes rechazadas liberan el saldo; las recibidas, pendientes de transferencia y que requieren corrección permanecen reservadas. El portal mantiene la clave de idempotencia durante reintentos de red.

La administración de transferencias y los comprobantes ya están conectados en la rama de pruebas:
- El panel privado registra la transferencia neta, la comisión bancaria real y el comprobante PDF/PNG/JPG (máximo 1,5 MB). El neto más la comisión debe coincidir exactamente con la solicitud.
- El comprobante se guarda en la carpeta privada de Drive del programa, sin enlaces públicos ni cambios de permisos.
- El correo de pago adjunta el comprobante y usa el outbox existente. Si falla, el pago permanece registrado y la notificación puede reintentarse desde el panel.
- La ruta autenticada `GET /api/portal/payouts/proof?requestId=...` permite al creador dueño de la solicitud pagada obtener su comprobante. El Worker valida la sesión y transmite el archivo; no devuelve ID de Drive ni URL pública.
- El historial del portal muestra importe neto transferido, comisión bancaria y el acceso autenticado al comprobante.

Estos endpoints y pantallas están en ramas de pruebas; no hay D1, hojas ni servicios reales configurados o modificados.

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

Aplicar `migrations/0001_accounts.sql` a una base D1 nueva. `creator_accounts.creator_id` vincula el identificador interno de la pestaña privada `Creadores` con una cuenta. No se deben copiar contraseñas ni tokens a Sheets.

## Integración pendiente

- Apps Script todavía debe invocar los endpoints internos, seleccionar el correo autorizado del expediente (para menores, el del representante legal) y enviar los enlaces mediante el sistema de correo/outbox existente.
- Las pantallas de activación, login y cambio de contraseña ya están incorporadas y consumen los endpoints de autenticación.
- La página de sesión verificada es todavía una pantalla de acceso; no muestra datos del programa ni ventas.
- El flujo público de “olvidé mi contraseña” aún no emite correos: debe integrarse con Apps Script para evitar revelar si un correo existe.
- El dominio definitivo y los valores D1/secretos deben configurarse cuando se autorice el despliegue.

## Estado

El Worker y su configuración de ejemplo son código de rama de pruebas. No hay D1 real, no se han emitido invitaciones, no se han enviado correos ni se ha desplegado. No ejecutar migraciones ni crear recursos reales sin autorización expresa.

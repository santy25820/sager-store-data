# Sager Store — Portal privado de Creadores

Esta carpeta contiene la base de datos de autenticación individual del futuro portal. La información operativa del programa y los expedientes continúan en el libro privado de Google Sheets; las credenciales y sesiones nunca se almacenarán en Sheets ni en el JSON público de códigos.

## Modelo de seguridad

- Cloudflare D1 almacena cuentas y estados de acceso.
- Las contraseñas se almacenarán únicamente como hashes PBKDF2-SHA-256 con salt aleatorio y un número de iteraciones explícito.
- Los tokens de invitación, sesión y recuperación se almacenarán únicamente como SHA-256; el token original se mostrará una sola vez.
- Las invitaciones serán de un solo uso y con vencimiento (24 horas). Una nueva invitación revocará las anteriores no utilizadas.
- Las sesiones serán opacas, revocables y con vencimiento; la cookie será `HttpOnly`, `Secure`, `SameSite=Lax` y `Path=/`.
- El login tendrá limitación de intentos y bloqueo temporal. Las respuestas no revelarán si un correo está registrado.
- Los creadores suspendidos no podrán iniciar sesión ni renovar sesiones.
- Los eventos de seguridad no incluirán contraseñas, tokens ni datos bancarios.
- El portal no tendrá acceso al panel administrativo ni al Worker público de postulaciones.

## Esquema

Aplicar `migrations/0001_accounts.sql` a una base D1 nueva. La tabla `creator_accounts` vincula el identificador interno `creator_id` de la pestaña privada `Creadores` con una cuenta de acceso. Invitaciones, sesiones y recuperaciones usan ese identificador externo.

## Secuencia prevista

1. El administrador solicita una invitación desde la ficha privada de un creador aceptado.
2. El servicio crea la cuenta en estado `invited`, genera un token aleatorio, guarda solo su hash y devuelve el enlace una sola vez al servicio de correo.
3. El correo se envía al email autorizado del expediente (para menores, al representante legal registrado).
4. El creador abre el enlace, valida el token, establece su contraseña y la cuenta pasa a `active`.
5. En cada inicio de sesión se verifica la contraseña, se aplica limitación de intentos y se crea una sesión opaca.
6. La recuperación invalida sesiones existentes tras cambiar la contraseña.

## Estado de implementación

Por ahora solo está incorporada la migración de base de datos. No hay Worker de portal desplegado, no existe una base D1 real, no se emiten invitaciones ni se crean cuentas. El siguiente trabajo de código debe implementar el Worker de autenticación, las operaciones internas firmadas desde Apps Script, las pantallas de invitación/login/recuperación y las pruebas de seguridad antes de cualquier despliegue.

No ejecutar migraciones ni configurar recursos reales hasta completar la implementación y recibir autorización explícita.
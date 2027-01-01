# Sager Store — Panel administrativo de Creadores

Worker independiente del endpoint público de postulaciones. Aloja la interfaz privada y será el único punto de entrada del panel.

## Seguridad prevista

1. Proteger el Worker completo con Cloudflare Access (no solo la página).
2. Crear una política Allow limitada a una única dirección de correo.
3. Configurar `SAGER_ADMIN_EMAIL` con esa misma dirección; el Worker comprueba también `ctx.access.getIdentity()`.
4. El Worker usa `SAGER_API_SECRET` únicamente en servidor para comunicarse con Apps Script.
5. Apps Script debe validar tanto el secreto servidor-servidor como el correo administrativo permitido antes de ejecutar cualquier operación.
6. No almacenar credenciales, datos bancarios ni secretos en el navegador.
7. Todas las respuestas administrativas deben usar `Cache-Control: no-store`.

Cloudflare documenta Access directamente en Workers, incluidos los hostnames `workers.dev`, y expone la identidad validada mediante `ctx.access`.

## Variables y secretos

- Variable `SAGER_ADMIN_EMAIL`: correo único autorizado.
- Secret `SAGER_APPS_SCRIPT_URL`: URL del Web App de Apps Script.
- Secret `SAGER_API_SECRET`: secreto servidor-servidor compartido con Apps Script.

Nunca guardar valores reales en Git.

## Estado

La interfaz inicial y la capa de protección de identidad están preparadas. La interfaz se empaqueta como módulos de texto dentro del Worker (sin Static Assets binding): Cloudflare documenta que el router interno de Static Assets no transmite `ctx.access` al Worker de usuario. Así conservamos la identidad autenticada para la validación de correo. No desplegar ni habilitar Access en el Worker de postulaciones públicas: este panel utiliza un Worker separado para no bloquear el formulario público.

## Despliegue posterior

- Configurar las variables y secretos.
- Desplegar en un Worker nuevo llamado `sager-creadores-admin`.
- Activar Cloudflare Access para todo el Worker, no únicamente para una ruta.
- Probar acceso permitido con la cuenta autorizada y denegado con cualquier otra identidad.
- Confirmar que el Worker público de postulaciones continúa funcionando de manera independiente.


La compilación de Wrangler se valida mediante `deploy --dry-run`; el flujo no publica el Worker ni requiere credenciales de Cloudflare.

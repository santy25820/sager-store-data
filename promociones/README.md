# Promociones Sager Store

Configuración versionada para promociones. Esta carpeta pertenece al repositorio de datos del storefront.

## Cupones v1

Archivo: `cupones.json`

Cada elemento de `coupons` admite:

| Campo | Tipo | Uso |
|---|---|---|
| `codigo` | string | Código público, 3–32 caracteres A-Z, 0-9, guion o guion bajo |
| `activo` | boolean | Debe ser `true` para aceptar el cupón |
| `tipo` | string | `porcentaje` o `fijo` |
| `valor` | number | Porcentaje (0–100) o importe fijo USD |
| `subtotalMinimo` | number | Subtotal mínimo de productos en USD |
| `descuentoMaximo` | number | Tope opcional del descuento en USD |
| `fechaInicio` | string | Fecha ISO 8601 opcional |
| `fechaFin` | string | Fecha ISO 8601 opcional |
| `usosMaximos` | integer | Límite total opcional |
| `usosPorCliente` | integer | Límite por cliente opcional |

Ejemplo de estructura (referencial; no activar sin definir una promoción real):

```json
{
  "version": 1,
  "updatedAt": "2027-01-01T00:00:00-05:00",
  "coupons": [
    {
      "codigo": "EJEMPLO10",
      "activo": false,
      "tipo": "porcentaje",
      "valor": 10,
      "subtotalMinimo": 0,
      "descuentoMaximo": 25,
      "fechaInicio": null,
      "fechaFin": null,
      "usosMaximos": null,
      "usosPorCliente": 1
    }
  ]
}
```

## Códigos de creador v1

Archivo: `creadores.json`

Cada elemento de `creators` admite:

| Campo | Tipo | Uso |
|---|---|---|
| `codigo` | string | Código único, 3–32 caracteres A-Z, 0-9, guion o guion bajo |
| `nombre` | string | Nombre público del creador o identificador visible |
| `activo` | boolean | Debe ser `true` para aceptar atribuciones |

La comisión es fija del **1% del subtotal neto de productos**, después del descuento promocional. El código de creador no descuenta dinero al cliente, no afecta el envío ni la comisión de PayPhone. Se guarda como atribución del pedido y se refleja en la rentabilidad neta.

Ejemplo referencial (no activar sin autorización):

```json
{
  "version": 1,
  "updatedAt": null,
  "creators": [
    {
      "codigo": "CREADOR10",
      "nombre": "Creador de ejemplo",
      "activo": false
    }
  ]
}
```

## Reglas de cálculo

- El servidor debe volver a consultar el catálogo y calcular el subtotal original.
- El descuento se calcula solo sobre productos, nunca sobre envío ni comisión de tarjeta.
- El subtotal original, descuento y subtotal neto se conservan como importes separados.
- Solo se admite un cupón promocional por pedido.
- El código de creador es una atribución independiente y podrá coexistir con el cupón.
- Los límites de uso y reservas se consultan y actualizan en almacenamiento privado del servidor; nunca se confía en contadores del navegador ni se publican datos de clientes.
- No se habilitan promociones reales hasta integrar reserva, liberación por cancelación y consumo tras la confirmación de pago.

La lógica privada está en `PromocionesSager.js` del repositorio Apps Script. Este JSON por sí solo no concede descuentos.

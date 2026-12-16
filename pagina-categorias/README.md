# Página central de categorías — Sager Store

Módulo independiente para la página /categorias/.

## Cómo funciona
- Lee nombres y enlaces desde los submenús de categorías que ya existen en el tema.
- Excluye enlaces generales como Inicio, Productos y Categorías.
- Consulta cada página de categoría y extrae la imagen de `section.category-banner img`.
- Selecciona la imagen de mayor tamaño disponible en `srcset`.
- Ordena las tarjetas alfabéticamente y coloca Accesorios Extras al final.
- Muestra una tarjeta de respaldo cuando una categoría no tiene banner.
- Incluye buscador y caché local de 30 minutos.
- No contiene una lista fija de categorías ni duplica imágenes en GitHub.

Las categorías nuevas aparecerán automáticamente cuando estén añadidas al menú de categorías de la tienda. Si una categoría no está enlazada desde ese menú, el módulo no podrá descubrirla.

## Navegación del menú
El archivo independiente `menu-categorias.js`:
- Cambia el destino del enlace superior de escritorio «Categorías» a `/categorias/`.
- En el menú móvil cambia «Ver todos los productos» por «Ver todas las categorías» y dirige ese enlace a `/categorias/`.
- Conserva el desplegable de escritorio y los enlaces individuales de las categorías.
- Solo actúa sobre esos dos enlaces concretos.

## Integración pendiente
Para probar temporalmente el módulo de navegación desde la consola del navegador:

```js
const s = document.createElement("script");
s.src = "https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@feature/pagina-categorias/pagina-categorias/menu-categorias.js";
document.body.appendChild(s);
```

La integración definitiva se hará después de probar el menú en escritorio y móvil. No publicar ni cambiar el menú de Tienda Nube hasta completar esas pruebas.

La página central debe cargar sus archivos desde jsDelivr:

```html
<div id="sager-categories-page"></div>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@feature/pagina-categorias/pagina-categorias/pagina-categorias.css">
<script defer src="https://cdn.jsdelivr.net/gh/santy25820/sager-store-data@feature/pagina-categorias/pagina-categorias/pagina-categorias.js"></script>
```

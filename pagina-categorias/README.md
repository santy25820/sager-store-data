# Página central de categorías — Sager Store

Módulo independiente para la página /categorias/.

## Cómo funciona
- Lee nombres y enlaces desde los submenús de categorías que ya existen en el tema.
- Excluye enlaces generales como Inicio, Productos y Categorías.
- Consulta cada página de categoría y extrae la imagen de `section.category-banner img`.
- Selecciona la imagen de mayor tamaño disponible en `srcset`.
- Ordena las tarjetas alfabéticamente y muestra una tarjeta de respaldo cuando una categoría no tiene banner.
- Incluye buscador y caché local de 30 minutos.
- No contiene una lista fija de categorías ni duplica imágenes en GitHub.

Las categorías nuevas aparecerán automáticamente cuando estén añadidas al menú de categorías de la tienda. Si una categoría no está enlazada desde ese menú, el módulo no podrá descubrirla.

## Integración pendiente
En el contenido HTML de la página de Tienda Nube se insertará:

```html
<div id="sager-categories-page"></div>
<link rel="stylesheet" href="https://raw.githubusercontent.com/santy25820/sager-store-data/feature/pagina-categorias/pagina-categorias/pagina-categorias.css">
<script defer src="https://raw.githubusercontent.com/santy25820/sager-store-data/feature/pagina-categorias/pagina-categorias/pagina-categorias.js"></script>
```

No publicar ni cambiar el menú hasta completar pruebas en la tienda.

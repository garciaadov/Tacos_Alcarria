# Tacos La Alcarria - Ranking

Página web para ver qué productos e ingredientes se venden más en **Tacos La Alcarria (Guadalajara)**. Se suben los CSV de pedidos exportados y la página calcula automáticamente dos rankings, de más a menos vendido.

Funciona en el navegador, sin servidor ni instalación: basta con abrir `index.html`.

## Funcionalidades

- **Subir uno o varios CSV a la vez.** Los pedidos de todos los archivos se suman en el mismo ranking.
- **Ranking de productos**, por ejemplo "French Taco L", con la cantidad total vendida.
- **Ranking de ingredientes y extras**: lo que va entre corchetes en cada producto, con sus cantidades.
- **Solo cuenta pedidos entregados.** Los pedidos con otro estado se ignoran.
- **Ver datos insertados**: muestra la lista de CSV subidos con su fecha. Cada uno se puede eliminar por separado y el ranking se recalcula sin él.
- **Borrar datos**: elimina todos los CSV de una vez (pide confirmación).
- **Los datos se guardan en el navegador** (localStorage), así que siguen ahí al cerrar y volver a abrir la página. El límite es de unos 5 MB.
- **Comprueba los archivos**: avisa si un CSV no tiene las columnas necesarias.
- **Diseño** en fondo negro con detalles en morado neón. Se adapta a móvil.

## Formato del CSV

El archivo debe tener al menos estas dos columnas:

| Columna | Ejemplo |
|---|---|
| `Estado del pedido` | `Entregado` |
| `Productos del pedido` | `2 French Taco L [Pollo, 2 Queso extra], 1 Patatas` |

- Los productos van separados por comas.
- El número delante del nombre es la cantidad. Si no hay número, cuenta como 1.
- Los ingredientes y extras de cada producto van entre `[ ]`.

## Archivos

- `index.html`: estructura de la página
- `styles.css`: estilos (tema negro y morado neón)
- `app.js`: lectura de los CSV, cálculo de los rankings y guardado de datos
- `logo.png`: logo de Tacos La Alcarria

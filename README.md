# fernandotonini.com.ar

Sitio personal en HTML, CSS y JavaScript. No hace falta instalar nada para editarlo: se cambia el archivo, se sube a la rama `main` y GitHub lo publica.

## Dónde está cada cosa

| Qué querés cambiar | Archivo |
|---|---|
| Menú, pie y buscador de todas las páginas | `recursos/sitio.js` (las listas están al principio) |
| Colores, letras y diseño de las páginas | `recursos/sitio.css` (los colores están al principio) |
| Una página | Su propio `.html`: `index.html`, `about.html`, `docencia/index.html` y así |
| Una clase | `presentaciones/<curso>/<clase>.html` |
| El diseño de las clases de un curso | El `.css` que está en la carpeta del curso |
| Las opciones para dislexia y daltonismo de las clases | `recursos/clase/lectura.js` y `recursos/clase/lectura.css`, y `lectura-otras.js` y `lectura-otras.css` para las clases de otros repositorios. Los colores de cada tipo de daltonismo, en `daltonismo.js` |
| Las herramientas interactivas | `herramientas/` |
| La aplicación de evaluaciones | `evaluaciones/` |

El menú y el pie se escriben una sola vez. Cada página los muestra con `<sitio-menu></sitio-menu>` y `<sitio-pie></sitio-pie>`.

## Agregar una clase

1. Copiá `presentaciones/plantilla/clase-nueva.html` a la carpeta del curso y ponele nombre, por ejemplo `presentaciones/emocion/13-clase-nueva.html`. También podés copiar una clase que ya exista en ese curso.
2. Cambiá el título y las filminas. Cada `<section>` es una filmina.
3. Poné las imágenes en la carpeta `img` del curso.
4. En el `index.html` de esa carpeta, copiá uno de los bloques `pub-item` y cambiale el enlace y el texto.

### Clases que están en otros repositorios

Las clases de `clases-favaloro`, `presentaciones_uai` y `presentaciones_PI2026` se editan en su repositorio. Acá solo está el enlace, en el `index.html` de su curso: `pensamiento`, `seminario_I`, `seminario_III`, `taller-tesis-uai` y `practicas-investigacion`. Para sumar una, agregá su enlace en esa página.

También llevan el botón **Aa**. Como cada una tiene su propio diseño, usan `recursos/clase/lectura-otras.js` y `recursos/clase/lectura-otras.css`, que están en este repositorio. En la clase hay una sola línea, antes de `</body>`:

```html
<script src="https://fernandotonini.com.ar/recursos/clase/lectura-otras.js" defer></script>
```

El botón recién aparece cuando este sitio está publicado con esos dos archivos. Si faltan, la clase se ve como siempre, sin el botón. La línea acepta estos datos, todos opcionales:

- `data-filminas`: cómo se encuentran las filminas, si no llevan la clase `slide`.
- `data-barra`: la barra de abajo donde se ubica el botón.
- `data-ancho`: el ancho del diseño, si la filmina tiene un tamaño fijo y se achica para entrar en la pantalla.
- `data-celular`: hasta qué ancho de pantalla la clase usa su diseño para celular.

## Dislexia y daltonismo en las clases

Todas las clases traen el botón **Aa** abajo, que también se abre con la tecla A. Con las opciones apagadas la clase se ve como siempre. Quien enciende una la conserva en las demás clases.

Para daltonismo hay tres opciones, según los colores que se confunden:

- **Rojo y verde:** deuteranopía y protanopía. Van juntas porque confunden los mismos colores.
- **Azul y amarillo:** tritanopía.
- **Sin colores:** acromatopsia.

Cada una cambia los colores de toda la clase por otros que esa persona distingue. En el Stroop y en las cartas de Wisconsin el rojo sigue siendo rojo y el verde sigue siendo verde, porque el color es parte de la tarea.

Para mandar una clase con la opción encendida, agregá al final del enlace `?dislexia`, `?daltonismo` o `?dislexia&daltonismo`. Solo, `?daltonismo` es el de rojo y verde. Los otros dos son `?daltonismo=azul-amarillo` y `?daltonismo=sin-colores`.

Una clase nueva ya las tiene. La letra, los espacios, los colores y los contrastes se ajustan solos. Lo único que hay que agregar a mano es lo que se distingue nada más que por el color:

- **Un gráfico o una imagen:** guardá una segunda versión con nombres, formas o trazos distintos y ponela en `data-daltonismo`:
  `<img data-src="img/graficos/13-grafico.png" data-daltonismo="img/graficos/13-grafico-daltonismo.png">`
  Es la misma para los tres tipos, así que no alcanza con cambiarle los colores.
- **Una aclaración:** `<span class="solo-daltonismo" hidden>Las tildes son azules.</span>`, dentro de un párrafo, aparece solo con esa opción.

## Verlo antes de publicar

Abrí el archivo `.html` en el navegador con doble clic. Desde la computadora funciona todo menos el buscador, que necesita estar en internet.

## Publicar

Al subir un cambio a `main`, GitHub copia los archivos, arma el índice del buscador y el mapa del sitio y publica. El avance se ve en la pestaña Actions del repositorio. Si un cambio no aparece, recargá la página con Ctrl + F5.

Lo que no se publica (este archivo, la plantilla, los gráficos en R, las pruebas) está en la lista del principio de `scripts/preparar-sitio.mjs`.

## Gráficos hechos en R

Las clases muestran los gráficos como imágenes, en `img/graficos` de cada curso. El código está en `graficos-r/`, con un archivo por clase. Para rehacer uno, abrí `toninif-site.Rproj` en RStudio, cambiá el código y ejecutá el archivo completo. La imagen se reemplaza sola y después se sube como cualquier otro cambio.

Los archivos que terminan en `-daltonismo.png` son las segundas versiones. Salen del mismo código, así que si cambiás los datos se rehacen las dos.

## La versión anterior en Quarto

Los archivos `.qmd` originales están completos en la rama [`version-quarto`](https://github.com/toninif/toninif.github.io/tree/version-quarto).

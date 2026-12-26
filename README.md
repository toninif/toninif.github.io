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
| Las herramientas interactivas | `herramientas/` |
| La aplicación de evaluaciones | `evaluaciones/` |

El menú y el pie se escriben una sola vez. Cada página los muestra con `<sitio-menu></sitio-menu>` y `<sitio-pie></sitio-pie>`.

## Agregar una clase

1. Copiá `presentaciones/plantilla/clase-nueva.html` a la carpeta del curso y ponele nombre, por ejemplo `presentaciones/emocion/13-clase-nueva.html`. También podés copiar una clase que ya exista en ese curso.
2. Cambiá el título y las filminas. Cada `<section>` es una filmina.
3. Poné las imágenes en la carpeta `img` del curso.
4. En el `index.html` de esa carpeta, copiá uno de los bloques `pub-item` y cambiale el enlace y el texto.

## Verlo antes de publicar

Abrí el archivo `.html` en el navegador con doble clic. Desde la computadora funciona todo menos el buscador, que necesita estar en internet.

## Publicar

Al subir un cambio a `main`, GitHub copia los archivos, arma el índice del buscador y el mapa del sitio y publica. El avance se ve en la pestaña Actions del repositorio. Si un cambio no aparece, recargá la página con Ctrl + F5.

Lo que no se publica (este archivo, la plantilla, los gráficos en R, las pruebas) está en la lista del principio de `scripts/preparar-sitio.mjs`.

## Gráficos hechos en R

Las clases muestran los gráficos como imágenes, en `img/graficos` de cada curso. El código está en `graficos-r/`, con un archivo por clase. Para rehacer uno, abrí `toninif-site.Rproj` en RStudio, cambiá el código y ejecutá el archivo completo. La imagen se reemplaza sola y después se sube como cualquier otro cambio.

## La versión anterior en Quarto

Los archivos `.qmd` originales están completos en la rama [`version-quarto`](https://github.com/toninif/toninif.github.io/tree/version-quarto).

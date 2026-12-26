// Prepara la carpeta _sitio/, que es lo que se publica.
// Copia los archivos tal como están y arma el índice del buscador y el mapa del
// sitio. Lo corre GitHub en cada cambio. Para probarlo: node scripts/preparar-sitio.mjs

import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DOMINIO = "https://fernandotonini.com.ar/";
const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const SALIDA = path.join(RAIZ, "_sitio");

// Lo que queda en el repositorio y no se publica.
const NO_PUBLICAR = new Set([
  "README.md",
  "_sitio",
  "docs-source",
  "graficos-r",
  "node_modules",
  "presentaciones/emocion/datos",
  "presentaciones/plantilla",
  "scripts",
  "tests",
  "toninif-site.Rproj",
]);

// De evaluaciones se publica solamente la aplicación.
const EVALUACIONES = new Set([
  "app-extra.css",
  "app.js",
  "index.html",
  "instruments.js",
  "management.js",
  "modular.js",
  "patient.css",
  "styles.css",
  "supabase-config.js",
]);

const sePublica = (archivo) => {
  if (archivo.split("/").some((parte) => parte.startsWith("."))) return false;
  const [carpeta, ...resto] = archivo.split("/");
  if (carpeta === "evaluaciones" && resto.length)
    return EVALUACIONES.has(resto.join("/"));
  return !NO_PUBLICAR.has(archivo);
};

// ── Leer las páginas ──

const LETRAS = { amp: "&", gt: ">", lt: "<", nbsp: " ", quot: '"' };

const aTexto = (html) =>
  html
    .replace(/<!--.*?-->/gs, "")
    .replace(/<(script|style|svg|aside)\b.*?<\/\1>/gs, "")
    .replace(/<(\w+) class="solo-daltonismo".*?<\/\1>/gs, "")
    .replace(/<\/?(a|b|code|em|i|mark|span|strong|sub|sup|u)\b[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(`0x${n}`))
    .replace(/&(\w+);/g, (todo, nombre) => LETRAS[nombre] ?? todo)
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFC");

const atributo = (etiqueta, nombre) =>
  etiqueta.match(new RegExp(`\\s${nombre}="([^"]*)"`))?.[1];

// Una entrada del buscador por filmina.
function partesDeClase(html) {
  const filminas = html
    .split(/(?=<section\b)/)
    .slice(1)
    .filter((filmina) => !/^<[^>]*data-visibility="hidden"/.test(filmina));
  return filminas.map((filmina, numero) => ({
    ancla: atributo(filmina.match(/<section\b[^>]*>/)[0], "id") ?? `${numero}`,
    seccion: aTexto(filmina.match(/<h([12])\b.*?<\/h\1>/s)?.[0] ?? ""),
    texto: aTexto(filmina.replace(/<h([12])\b.*?<\/h\1>/s, "")),
  }));
}

// Una entrada del buscador por apartado de la página.
function partesDePagina(html) {
  const contenido = html.match(/<main\b.*<\/main>/s)[0];
  const apartados = contenido.split(/(?=<(?:section|h2)\b[^>]*\sid=")/);
  return apartados.map((apartado, numero) => {
    const titulo = numero ? /<h[2-4]\b.*?<\/h[2-4]>/s : /<h1\b.*?<\/h1>/s;
    return {
      ancla: numero ? atributo(apartado.match(/<\w+\b[^>]*>/)[0], "id") : "",
      seccion: numero ? aTexto(apartado.match(titulo)?.[0] ?? "") : "",
      texto: aTexto(apartado.replace(titulo, "")),
    };
  });
}

function leerPagina(pagina, html) {
  const clase = html.includes('<div class="reveal"');
  if (!clase && !html.includes("<sitio-menu>")) return null;
  const titulo = aTexto(html.match(/<title>.*?<\/title>/s)[0]).replace(
    /^Fernando Tonini – | – Fernando Tonini$/,
    "",
  );
  const partes = clase ? partesDeClase(html) : partesDePagina(html);
  return partes
    .filter(({ seccion, texto }) => seccion || texto)
    .map((parte) => ({ pagina, clase, titulo, ...parte }));
}

// ── Preparar la carpeta ──

async function listar(carpeta = "") {
  const entradas = await readdir(path.join(RAIZ, carpeta), {
    withFileTypes: true,
  });
  const listas = await Promise.all(
    entradas.map((entrada) => {
      const archivo = path.posix.join(carpeta, entrada.name);
      if (!sePublica(archivo)) return [];
      return entrada.isDirectory() ? listar(archivo) : [archivo];
    }),
  );
  return listas.flat().sort();
}

const archivos = await listar();
await rm(SALIDA, { recursive: true, force: true });
for (const archivo of archivos) {
  await mkdir(path.dirname(path.join(SALIDA, archivo)), { recursive: true });
  await cp(path.join(RAIZ, archivo), path.join(SALIDA, archivo));
}

const buscador = [];
const direcciones = [];
for (const pagina of archivos.filter((archivo) => archivo.endsWith(".html"))) {
  if (pagina === "404.html") continue;
  const html = await readFile(path.join(RAIZ, pagina), "utf8");
  const partes = leerPagina(pagina, html);
  if (!partes) continue;
  buscador.push(...partes);
  direcciones.push(encodeURI(DOMINIO + pagina));
}

await writeFile(
  path.join(SALIDA, "recursos/buscador.json"),
  JSON.stringify(buscador),
);
await writeFile(
  path.join(SALIDA, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${direcciones.map((d) => `  <url><loc>${d}</loc></url>`).join("\n")}
</urlset>
`,
);

console.log(
  `${archivos.length} archivos copiados, ${direcciones.length} páginas y clases en el buscador.`,
);

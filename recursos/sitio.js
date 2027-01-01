// Menú, buscador y pie de todas las páginas del sitio.
// Se cambian acá una sola vez y el cambio aparece en todas.

const MENU = [
  { texto: "Inicio", pagina: "index.html" },
  { texto: "Atención psicológica", pagina: "atencion-psicologica/index.html" },
  { texto: "Docencia", pagina: "docencia/index.html" },
  { texto: "Recursos", pagina: "recursos/index.html" },
  { texto: "Investigación", pagina: "investigacion/index.html" },
  { texto: "Sobre mí", pagina: "about.html" },
];
const GITHUB = "https://github.com/toninif";
const PIE = "2026 Fernando Tonini";

// Carpeta principal del sitio, calculada desde la ubicación de este archivo.
const RAIZ = new URL("../", document.currentScript.src).href;

// En el sitio publicado las direcciones van sin "index.html". Al abrir los
// archivos desde la computadora o en la vista previa hace falta el nombre completo.
const PUBLICADO = location.hostname === "fernandotonini.com.ar";
const enlace = (pagina) =>
  RAIZ + (PUBLICADO ? pagina.replace(/(^|\/)index\.html/, "$1") : pagina);

// ── Menú ──

const ICONO_MENU =
  '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 7h22M4 15h22M4 23h22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICONO_BUSCAR =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
const ICONO_GITHUB =
  '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>';

class SitioMenu extends HTMLElement {
  connectedCallback() {
    const aqui = location.pathname.replace(/index\.html$/, "");
    const items = MENU.map(({ texto, pagina }) => {
      const destino = new URL(enlace(pagina));
      const actual = destino.pathname.replace(/index\.html$/, "") === aqui;
      return `<li><a href="${destino.href}"${actual ? ' aria-current="page"' : ""}>${texto}</a></li>`;
    });

    this.innerHTML = `
      <nav class="menu" aria-label="Principal">
        <button class="menu-abrir" type="button" aria-expanded="false" aria-controls="menu-lista" aria-label="Abrir el menú">${ICONO_MENU}</button>
        <a class="menu-nombre" href="${enlace("index.html")}">Fernando Tonini</a>
        <ul class="menu-lista" id="menu-lista">
          ${items.join("")}
          <li class="menu-github"><a href="${GITHUB}" aria-label="GitHub">${ICONO_GITHUB}</a></li>
        </ul>
        <button class="menu-buscar" type="button" aria-label="Buscar" title="Buscar">${ICONO_BUSCAR}</button>
      </nav>`;

    const abrir = this.querySelector(".menu-abrir");
    const lista = this.querySelector(".menu-lista");
    abrir.addEventListener("click", () => {
      const abierta = lista.classList.toggle("abierta");
      abrir.setAttribute("aria-expanded", abierta);
    });
    this.querySelector(".menu-buscar").addEventListener("click", abrirBuscador);

    // El menú se esconde al bajar y vuelve al subir.
    let anterior = scrollY;
    addEventListener(
      "scroll",
      () => {
        const diferencia = scrollY - anterior;
        if (Math.abs(diferencia) < 5) return;
        const bajando = diferencia > 0 && scrollY > this.offsetHeight;
        this.classList.toggle(
          "escondido",
          bajando && !lista.classList.contains("abierta"),
        );
        anterior = scrollY;
      },
      { passive: true },
    );
  }
}

// ── Pie ──

class SitioPie extends HTMLElement {
  connectedCallback() {
    this.setAttribute("role", "contentinfo"); // así lo encuentran los lectores de pantalla
    this.innerHTML = `<p>${PIE}</p>`;
  }
}

customElements.define("sitio-menu", SitioMenu);
customElements.define("sitio-pie", SitioPie);

// ── Buscador ──
// Busca en recursos/buscador.json, que se arma solo al publicar
// (herramienta: scripts/preparar-sitio.mjs).

let buscador;
let indice;

const sinTildes = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const seguro = (texto) =>
  texto.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function abrirBuscador() {
  if (!buscador) {
    buscador = document.createElement("dialog");
    buscador.className = "buscador";
    buscador.setAttribute("aria-label", "Buscar en el sitio");
    buscador.innerHTML = `
      <form method="dialog">
        <input type="search" aria-label="Buscar" placeholder="Buscar en las páginas y las clases" autocomplete="off">
        <button type="submit" value="cerrar">Cancelar</button>
      </form>
      <p class="buscador-estado" role="status"></p>
      <div class="buscador-lista"></div>`;
    document.body.append(buscador);

    const campo = buscador.querySelector("input");
    campo.addEventListener("input", () => mostrarResultados(campo.value));
    buscador.addEventListener("click", (e) => {
      if (e.target === buscador || e.target.closest("a")) buscador.close();
    });
    buscador.addEventListener("keydown", (e) => {
      const enlaces = [...buscador.querySelectorAll("a")].filter(
        (a) => a.offsetParent,
      );
      const lugar = enlaces.indexOf(document.activeElement);
      if (e.key === "ArrowDown") enlaces[lugar + 1]?.focus();
      else if (e.key === "ArrowUp") (enlaces[lugar - 1] ?? campo).focus();
      else if (e.key === "Enter" && document.activeElement === campo)
        enlaces[0]?.click();
      else if (e.key === "Escape") buscador.close();
      else return;
      e.preventDefault();
    });
  }
  buscador.showModal();
  buscador.querySelector("input").select();

  if (!indice) {
    try {
      const respuesta = await fetch(RAIZ + "recursos/buscador.json");
      if (!respuesta.ok) throw new Error(respuesta.status);
      indice = (await respuesta.json()).map((parte) => ({
        ...parte,
        titulos: sinTildes(`${parte.titulo} ${parte.seccion}`),
        propio: sinTildes(`${parte.seccion} ${parte.texto}`),
        todo: sinTildes(`${parte.titulo} ${parte.seccion} ${parte.texto}`),
      }));
      mostrarResultados(buscador.querySelector("input").value);
    } catch {
      buscador.querySelector(".buscador-estado").textContent =
        "No se pudo cargar el buscador. Probá de nuevo en un rato.";
    }
  }
}

function mostrarResultados(consulta) {
  const estado = buscador.querySelector(".buscador-estado");
  const lista = buscador.querySelector(".buscador-lista");
  const palabras = sinTildes(consulta).split(/\s+/).filter(Boolean);
  if (!indice || !palabras.length) {
    estado.textContent = "";
    lista.innerHTML = "";
    return;
  }

  // Una página por grupo. Primero, las que tienen las palabras en un título.
  const paginas = new Map();
  for (const parte of indice) {
    if (!palabras.every((p) => parte.todo.includes(p))) continue;
    // Si solo coincide el título de la página, alcanza con un resultado.
    if (
      paginas.has(parte.pagina) &&
      !palabras.some((p) => parte.propio.includes(p))
    )
      continue;
    const enTitulo = palabras.every((p) => parte.titulos.includes(p));
    const pagina = paginas.get(parte.pagina) ?? {
      titulo: parte.titulo,
      puntos: 0,
      partes: [],
    };
    pagina.puntos += enTitulo ? 10 : 1;
    pagina.partes.push({ ...parte, enTitulo });
    paginas.set(parte.pagina, pagina);
  }

  const grupos = [...paginas.values()].sort((a, b) => b.puntos - a.puntos);
  estado.textContent = grupos.length
    ? `${grupos.length} ${grupos.length === 1 ? "página encontrada" : "páginas encontradas"}`
    : "No se encontraron resultados";

  lista.innerHTML = grupos
    .map(({ titulo, partes }) => {
      partes.sort((a, b) => b.enTitulo - a.enTitulo);
      const filas = partes.map((parte) => fila(parte, palabras, consulta));
      const resto = filas.slice(3);
      return `<section><h2>${seguro(titulo)}</h2>${filas.slice(0, 3).join("")}${
        resto.length
          ? `<details><summary>${resto.length} ${resto.length === 1 ? "resultado más" : "resultados más"} en esta página</summary>${resto.join("")}</details>`
          : ""
      }</section>`;
    })
    .join("");
}

function fila(parte, palabras, consulta) {
  const direccion = new URL(enlace(parte.pagina));
  if (!parte.clase) direccion.searchParams.set("q", consulta.trim());
  if (parte.ancla) direccion.hash = (parte.clase ? "/" : "") + parte.ancla;
  return `<a href="${direccion.href}">${
    parte.seccion ? `<strong>${resaltar(parte.seccion, palabras)}</strong>` : ""
  }${resaltar(recorte(parte.texto, palabras), palabras)}</a>`;
}

// Unas 160 letras alrededor de la primera coincidencia.
function recorte(texto, palabras) {
  const lugares = palabras
    .map((p) => sinTildes(texto).indexOf(p))
    .filter((i) => i >= 0);
  const desde = Math.max(0, Math.min(...lugares, texto.length) - 40);
  const inicio = desde && texto.indexOf(" ", desde) + 1;
  const fin = inicio + 160;
  return (
    (inicio ? "…" : "") +
    texto.slice(inicio, fin) +
    (fin < texto.length ? "…" : "")
  );
}

function resaltar(texto, palabras) {
  // sinTildes conserva el largo letra por letra si el texto está normalizado.
  const base = texto.normalize("NFC");
  const plano = [...base].map((c) => sinTildes(c)[0] ?? " ").join("");
  const marcas = [];
  for (const p of palabras) {
    for (let i = plano.indexOf(p); i >= 0; i = plano.indexOf(p, i + p.length))
      marcas.push([i, i + p.length]);
  }
  marcas.sort((a, b) => a[0] - b[0]);
  const letras = [...base];
  let salida = "";
  let hasta = 0;
  for (const [a, b] of marcas) {
    if (a < hasta) continue;
    salida += `${seguro(letras.slice(hasta, a).join(""))}<mark>${seguro(letras.slice(a, b).join(""))}</mark>`;
    hasta = b;
  }
  return salida + seguro(letras.slice(hasta).join(""));
}

// Atajos de teclado: "/", "f" o "s" abren el buscador.
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || buscador?.open) return;
  if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (!["/", "f", "s"].includes(e.key)) return;
  e.preventDefault();
  abrirBuscador();
});

// Al llegar desde el buscador (?q=...), marca las palabras en la página.
addEventListener("DOMContentLoaded", () => {
  const consulta = new URLSearchParams(location.search).get("q");
  const contenido = document.getElementById("contenido");
  if (!consulta || !contenido) return;
  const palabras = sinTildes(consulta).split(/\s+/).filter(Boolean);
  const recorrido = document.createTreeWalker(contenido, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (recorrido.nextNode()) textos.push(recorrido.currentNode);
  for (const texto of textos) {
    const marcado = resaltar(texto.data, palabras);
    if (!marcado.includes("<mark>")) continue;
    const plantilla = document.createElement("template");
    plantilla.innerHTML = marcado;
    texto.replaceWith(plantilla.content);
  }
});

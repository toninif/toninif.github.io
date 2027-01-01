// Opciones de lectura de las clases: dislexia y daltonismo.
//
// clase.js lo carga en todas las clases y agrega el botón "Aa". Con las dos opciones
// apagadas la clase queda como siempre. Quien elige una opción la conserva en las demás
// clases, y un enlace puede traerla encendida:
//   10-memoria-emocional.html?dislexia   ?daltonismo   ?dislexia&daltonismo
//   ?daltonismo=azul-amarillo   ?daltonismo=sin-colores   (solo, es el de rojo y verde)
//
// Los colores de cada tipo de daltonismo están en daltonismo.js.
//
// En una clase nueva no hay que hacer nada, salvo con lo que depende del color:
//   <img src="img/grafico.png" data-daltonismo="img/grafico-daltonismo.png">
//       con la opción encendida se muestra la segunda imagen
//   <span class="solo-daltonismo" hidden>Las tildes son azules.</span>
//       texto que aparece solo con la opción encendida, dentro de un párrafo que ya existe

window.Lectura = (() => {
  const raiz = document.documentElement;
  const deck = document.querySelector(".reveal");
  const OPCIONES = ["dislexia", "opendyslexic", "daltonismo"];
  const GUARDADO = "clase-lectura";
  const IMPRIMIR = /print-pdf|view=print/i.test(location.search);
  const EN_VISTA_DEL_ORADOR = /[?&]receiver\b/.test(location.search);
  const ANCHO = Number(deck.dataset.ancho ?? 1280);
  const ALTO = Number(deck.dataset.alto ?? 720);

  const estado = { dislexia: false, opendyslexic: false, daltonismo: false };
  let iniciada = false;
  let galeria;

  // ── Qué opciones están encendidas ──

  // El daltonismo guarda el tipo: "rojo-verde", "azul-amarillo" o "sin-colores". Sin
  // aclarar cuál ("?daltonismo", o lo guardado cuando había uno solo) es el más común.
  const COMUN = "rojo-verde";
  const leerTipo = (valor) =>
    valor === "" || valor === true ? COMUN : valor && valor !== "0" ? valor : false;

  function leerGuardado() {
    try {
      const guardado = JSON.parse(localStorage.getItem(GUARDADO)) ?? {};
      for (const opcion of OPCIONES) estado[opcion] = guardado[opcion] === true;
      estado.daltonismo = leerTipo(guardado.daltonismo);
    } catch {
      // Sin permiso para guardar, la elección vale solo para esta clase.
    }
  }

  function guardar() {
    try {
      localStorage.setItem(GUARDADO, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  leerGuardado();
  const pedidas = new URLSearchParams(location.search);
  if (OPCIONES.some((opcion) => pedidas.has(opcion))) {
    for (const opcion of OPCIONES)
      if (pedidas.has(opcion)) estado[opcion] = pedidas.get(opcion) !== "0";
    if (pedidas.has("daltonismo"))
      estado.daltonismo = leerTipo(pedidas.get("daltonismo"));
    if (estado.opendyslexic) estado.dislexia = true;
    guardar();
  }

  // La dirección de esta filmina con las opciones encendidas ahora.
  function enlace() {
    const direccion = new URL(location.href);
    for (const opcion of OPCIONES) {
      direccion.searchParams.delete(opcion);
      if (estado[opcion] && (opcion !== "opendyslexic" || estado.dislexia))
        direccion.searchParams.set(
          opcion,
          opcion === "daltonismo" && estado[opcion] !== COMUN ? estado[opcion] : "",
        );
    }
    direccion.search = direccion.search.replace(/=(?=&|$)/g, "");
    return direccion.href;
  }

  // ── Cambios que se pueden deshacer ──

  // Cada tanda guarda el valor original de lo que toca y lo repone al apagar la opción.
  function tanda() {
    let cambios = [];
    return {
      estilo(nodo, propiedad, valor) {
        const antes = nodo.style.getPropertyValue(propiedad);
        const importancia = nodo.style.getPropertyPriority(propiedad);
        const todo = nodo.getAttribute("style");
        cambios.push(() => {
          // Un estilo con var() no se puede leer de a partes: se repone entero.
          if (todo?.includes("var(")) nodo.setAttribute("style", todo);
          else nodo.style.setProperty(propiedad, antes, importancia);
          if (!nodo.getAttribute("style")) nodo.removeAttribute("style");
        });
        nodo.style.setProperty(propiedad, valor, "important");
      },
      atributo(nodo, nombre, valor) {
        const antes = nodo.getAttribute(nombre);
        cambios.push(() => {
          if (antes === null) nodo.removeAttribute(nombre);
          else nodo.setAttribute(nombre, antes);
        });
        if (valor === null) nodo.removeAttribute(nombre);
        else nodo.setAttribute(nombre, valor);
      },
      clase(nodo, nombre) {
        if (nodo.classList.contains(nombre)) return;
        cambios.push(() => nodo.classList.remove(nombre));
        nodo.classList.add(nombre);
      },
      deshacer() {
        for (const cambio of cambios.reverse()) cambio();
        cambios = [];
      },
    };
  }

  const filminas = () =>
    [...deck.querySelectorAll(".slides section")].filter(
      (filmina) => !filmina.querySelector("section"),
    );

  // Los nodos que tienen texto propio, sin contar el de sus hijos.
  const conTexto = (dentro) =>
    [...dentro.querySelectorAll("*")].filter(
      (nodo) =>
        !nodo.closest("script, style, aside.notes, .MathJax_Preview") &&
        [...nodo.childNodes].some(
          (hijo) => hijo.nodeType === Node.TEXT_NODE && hijo.data.trim(),
        ),
    );

  // ── Dislexia ──

  const COMODA = 38; // tamaño al que se intenta llevar el texto, sobre 1280 de ancho
  const MINIMO_FILMINA = 20; // tamaño mínimo del texto más chico
  const MINIMO_PAGINA = 17; // y en el celular

  const general = tanda();
  const porFilmina = new Map();

  // En pantallas chicas la clase se muestra como una página.
  const esPagina = () =>
    estado.dislexia &&
    !IMPRIMIR &&
    !EN_VISTA_DEL_ORADOR &&
    Math.min(innerWidth / 1280, innerHeight / 720) < 0.65;

  const luminosidad = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const leerColor = (texto) => {
    const n = texto.match(/[\d.]+/g)?.map(Number);
    if (!n || n.length < 3) return [0, 0, 0, 0];
    if (texto.startsWith("color(srgb"))
      return [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1];
    return [n[0], n[1], n[2], n[3] ?? 1];
  };

  function pintarCrema() {
    const fondos = [
      ...filminas(),
      ...deck.querySelectorAll(".slide-background"),
      deck.closest(".reveal-viewport") ?? document.body,
    ];
    const blancos = fondos.filter((nodo) => {
      const color = leerColor(getComputedStyle(nodo).backgroundColor);
      return color[3] > 0.9 && luminosidad(color) > 0.985;
    });
    for (const nodo of blancos) general.clase(nodo, "lectura-crema");
    // Filminas sin fondo propio, sobre uno que pasó a crema.
    for (const filmina of filminas())
      if (
        !leerColor(getComputedStyle(filmina).backgroundColor)[3] &&
        !filmina.dataset.backgroundColor &&
        !leerColor(getComputedStyle(deck).backgroundColor)[3]
      )
        general.clase(filmina, "lectura-crema");
  }

  function prepararTexto() {
    for (const cursiva of deck.querySelectorAll(".slides :is(em, i, cite)")) {
      const palabras = cursiva.textContent.trim().split(/\s+/).length;
      if (palabras <= 6) general.clase(cursiva, "lectura-enfasis");
    }
  }

  // Tamaño original de cada texto. Se mide una sola vez por filmina y modo.
  function medirTextos(filmina) {
    return conTexto(filmina)
      .filter((nodo) => !nodo.closest("svg, .MathJax, sup, sub"))
      .map((nodo) => [nodo, parseFloat(getComputedStyle(nodo).fontSize)]);
  }

  function entra(filmina) {
    const caja = filmina.getBoundingClientRect();
    if (!caja.width) return true;
    const escala = caja.width / filmina.offsetWidth;
    const alto = IMPRIMIR ? ALTO - 50 : ALTO; // en papel, el pie va más arriba
    const abajo = caja.top + alto * escala + 2;
    const derecha = caja.right + 2;
    for (const nodo of filmina.querySelectorAll("*")) {
      if (nodo.closest("aside.notes, svg, .MathJax_Preview, .tapa-triangulo"))
        if (nodo.tagName !== "svg") continue;
      const r = nodo.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.bottom > abajo && !soloAire(nodo, abajo)) return false;
      if (r.right > derecha) return false;
      // Palabras más anchas que su columna.
      if (
        nodo.scrollWidth > nodo.clientWidth + 2 &&
        nodo.clientWidth &&
        !nodo.matches("pre, code, .diagrama, .diagrama *, .MathJax *")
      )
        return false;
    }
    return true;
  }
  // Un bloque que pasa el borde solo con su margen interno no cuenta.
  const soloAire = (nodo, abajo) =>
    nodo.children.length > 0 &&
    ![...nodo.childNodes].some(
      (hijo) => hijo.nodeType === Node.TEXT_NODE && hijo.data.trim(),
    ) &&
    [...nodo.children].every(
      (hijo) => hijo.getBoundingClientRect().bottom <= abajo,
    );

  // Los fragmentos cambian de a poco: para medir, el cambio tiene que ser inmediato.
  function sinTransiciones(hacer) {
    if (raiz.classList.contains("lectura-midiendo")) return hacer();
    raiz.classList.add("lectura-midiendo");
    hacer();
    deck.getBoundingClientRect(); // que los cambios queden hechos antes de seguir
    raiz.classList.remove("lectura-midiendo");
  }

  // Busca el tamaño más grande con el que entra todo. Si ni con el tamaño original
  // entra, primero saca aire y después deja que la filmina se desplace.
  function ajustar(filmina) {
    porFilmina.get(filmina)?.deshacer();
    const cambios = tanda();
    porFilmina.set(filmina, cambios);
    filmina.classList.remove("lectura-compacta", "lectura-desplaza");

    // Para medir una filmina que no está a la vista hay que mostrarla un instante.
    const ocultas = [filmina.parentElement.closest("section"), filmina]
      .filter((nodo) => nodo && getComputedStyle(nodo).display === "none")
      .map((nodo) => [nodo, nodo.style.display]);
    for (const [nodo] of ocultas) nodo.style.display = "block";
    const base = parseFloat(getComputedStyle(filmina).fontSize);
    const textos = medirTextos(filmina);
    const imagenes = [...filmina.querySelectorAll(":scope > .r-stretch")];
    // El motor estira estas imágenes al final: acá se les reserva un mínimo.
    const alturas = imagenes.map((imagen) => imagen.style.height);
    for (const imagen of imagenes) imagen.style.height = `${ALTO * 0.38}px`;

    const probar = (escala) => {
      filmina.style.setProperty("font-size", `${base * escala}px`, "important");
      const minimo = MINIMO_FILMINA * Math.min(1, escala);
      for (const [nodo, medida] of textos) {
        if (medida * escala < minimo)
          nodo.style.setProperty("font-size", `${minimo}px`, "important");
        else if (medida < MINIMO_FILMINA)
          nodo.style.setProperty("font-size", `${medida * escala}px`, "important");
      }
      return entra(filmina);
    };
    // En papel no se puede desplazar: se achica todo, también las imágenes.
    const achicar = () => {
      const dibujos = [...filmina.querySelectorAll("img, .diagrama svg")].map(
        (dibujo) => [dibujo, dibujo.getBoundingClientRect().height],
      );
      for (let parte = 0.95; parte > 0.5; parte -= 0.05) {
        for (const [dibujo, alto] of dibujos) {
          dibujo.style.setProperty("max-height", `${alto * parte}px`, "important");
          dibujo.style.objectFit = "contain";
        }
        if (probar(parte)) return;
      }
    };
    // Registrar los valores de antes, para poder volver.
    cambios.estilo(filmina, "font-size", `${base}px`);
    for (const [nodo, medida] of textos)
      if (medida < MINIMO_FILMINA)
        cambios.estilo(nodo, "font-size", `${MINIMO_FILMINA}px`);

    let escala = Math.min(2, Math.max(1.1, COMODA / base));
    while (escala > 1 && !probar(escala)) escala -= 0.05;
    if (escala <= 1 && !probar(1)) {
      filmina.classList.add("lectura-compacta");
      if (!probar(1)) {
        if (IMPRIMIR) achicar();
        else {
          filmina.classList.remove("lectura-compacta");
          probar(1.1);
          filmina.classList.add("lectura-desplaza");
          // Hacia abajo se puede seguir, hacia el costado no.
          for (const fila of filmina.querySelectorAll("div"))
            if (
              fila.scrollWidth > fila.clientWidth + 2 &&
              getComputedStyle(fila).display === "flex"
            )
              cambios.estilo(fila, "flex-wrap", "wrap");
        }
      }
    }
    imagenes.forEach((imagen, i) => (imagen.style.height = alturas[i]));

    // Los párrafos largos centrados se leen mejor alineados a la izquierda.
    for (const nodo of filmina.querySelectorAll("p, li, td, blockquote, div")) {
      const estilo = getComputedStyle(nodo);
      if (estilo.textAlign !== "center" || !nodo.textContent.trim()) continue;
      if (nodo.querySelector("p, li, div, table, img, svg, iframe")) continue;
      const renglones =
        nodo.clientHeight / (parseFloat(estilo.lineHeight) || 1e9);
      if (renglones >= 2.6) cambios.clase(nodo, "lectura-izquierda");
    }
    for (const [nodo, antes] of ocultas) nodo.style.display = antes;
  }

  function ajustarTodas() {
    if (!estado.dislexia || esPagina()) return;
    sinTransiciones(() => filminas().forEach(ajustar));
    if (iniciada && !IMPRIMIR) {
      Reveal.layout();
      avisarDesplazamiento();
    }
  }

  function soltarFilminas() {
    for (const cambios of porFilmina.values()) cambios.deshacer();
    porFilmina.clear();
    for (const filmina of filminas())
      filmina.classList.remove("lectura-compacta", "lectura-desplaza");
  }

  // ── Portadas con una franja clara debajo ──

  // En algunos cursos la portada es oscura, con una franja clara de alto fijo para el
  // autor. Con otro tamaño de letra, el corte tiene que seguir justo encima del autor.
  let franja;
  function acomodarPortada() {
    const portada = deck.querySelector("#title-slide");
    const autor = portada?.querySelector(":scope > .autor");
    franja = undefined;
    if (!autor) return;
    const [, color] =
      getComputedStyle(portada).boxShadow.match(/^(rgba?\([^)]*\)).* inset$/) ??
      [];
    if (enPagina()) {
      // En la página no hay franja: el autor va del color del título.
      if (luminosidad(leerColor(getComputedStyle(portada).backgroundColor)) < 0.2)
        general.estilo(autor, "color", getComputedStyle(portada.querySelector("h1")).color);
      return;
    }
    if (!color) return;
    franja = { autor, color: leerColor(color) };
    const previo = autor.previousElementSibling;
    const corte = (previo.offsetTop + previo.offsetHeight + autor.offsetTop) / 2;
    if (portada.offsetHeight)
      general.estilo(
        portada,
        "box-shadow",
        `inset 0 ${Math.round(corte - portada.offsetHeight)}px 0 0 ${color}`,
      );
  }

  // ── Dislexia en el celular: la clase como página ──

  const VISTA = document.querySelector('meta[name="viewport"]');
  const CONFIGURACION = {};

  const enPagina = () => raiz.classList.contains("lectura-pagina");

  function abrirPagina() {
    const { scrollActivationWidth, keyboard, touch, viewDistance } =
      Reveal.getConfig();
    const { mobileViewDistance } = Reveal.getConfig();
    Object.assign(CONFIGURACION, {
      scrollActivationWidth: scrollActivationWidth ?? ANCHO_DE_LA_TIRA,
      keyboard,
      touch,
      viewDistance,
      mobileViewDistance,
    });
    raiz.classList.add("lectura-pagina");
    // Cada imagen se descarga recién al acercarse, para no gastar datos del celular.
    for (const imagen of deck.querySelectorAll(".slides img"))
      general.atributo(imagen, "loading", "lazy");
    Reveal.configure({
      scrollActivationWidth: null,
      keyboard: false,
      touch: false,
      viewDistance: Infinity,
      mobileViewDistance: Infinity,
    });
  }

  function prepararPagina() {
    general.atributo(VISTA, "content", "width=device-width, initial-scale=1.0");
    let numero = 0;
    filminas().forEach((filmina) => {
      if (!filmina.dataset.visibility) numero += 1;
      general.atributo(filmina, "data-lectura-numero", String(numero));
      const fondo = filmina.dataset.backgroundColor;
      if (fondo && luminosidad(leerFondo(fondo)) < 0.9)
        general.estilo(filmina, "background-color", `rgba(${leerFondo(fondo)})`);
      for (const [nodo, medida] of medirTextos(filmina))
        if (medida < MINIMO_PAGINA)
          general.estilo(nodo, "font-size", `${MINIMO_PAGINA}px`);
    });
    for (const tabla of deck.querySelectorAll(".slides table")) apilar(tabla);
    mostrarOcultas();
  }

  // En el celular reveal.js muestra la clase como una tira de filminas, y al salir de esa
  // vista las escribe de nuevo. Para no perder nada, la clase se vuelve a cargar.
  const ANCHO_DE_LA_TIRA = 435;
  let primera;
  const hayQueRecargar = (opcion) =>
    !primera.isConnected ||
    (opcion === "dislexia" &&
      (Reveal.isScrollView() || innerWidth <= ANCHO_DE_LA_TIRA));

  const leerFondo = (color) => {
    const muestra = document.createElement("i");
    muestra.style.color = color;
    deck.append(muestra);
    const leido = leerColor(getComputedStyle(muestra).color);
    muestra.remove();
    const nuevo = window.Daltonismo?.convertir(leido.slice(0, 3));
    return nuevo ? [...nuevo, leido[3]] : leido;
  };

  // Reveal esconde de los lectores de pantalla las filminas que no son la actual.
  function mostrarOcultas() {
    for (const filmina of deck.querySelectorAll(".slides section")) {
      filmina.removeAttribute("hidden");
      filmina.removeAttribute("aria-hidden");
    }
  }

  // Tablas de tres columnas o más: una fila debajo de la otra.
  function apilar(tabla) {
    let filas = [...tabla.querySelectorAll("tbody tr")];
    let encabezado = tabla.querySelector("thead tr");
    if (!encabezado && [...filas[0].children].every((c) => c.matches("th"))) {
      encabezado = filas.shift();
      general.clase(encabezado, "lectura-encabezado");
    }
    const titulos = [...(encabezado?.children ?? [])].map((celda) =>
      celda.textContent.trim(),
    );
    const pareja =
      titulos.length > 1 &&
      !tabla.querySelector("[colspan], [rowspan]") &&
      filas.every((fila) => fila.children.length === titulos.length);
    if (!pareja) {
      general.clase(tabla, "lectura-tabla");
      return;
    }
    general.clase(tabla, "lectura-filas");
    for (const fila of filas)
      [...fila.children].forEach((celda, i) => {
        if (titulos[i] && celda.textContent.trim())
          general.atributo(celda, "data-columna", titulos[i]);
      });
  }

  // La filmina que se está leyendo, para volver a ella al salir.
  const filminaALaVista = () =>
    filminas().find(
      (filmina) =>
        filmina.getBoundingClientRect().bottom > innerHeight * 0.35 &&
        filmina.dataset.visibility !== "hidden",
    );

  function cerrarPagina(actual) {
    raiz.classList.remove("lectura-pagina");
    Reveal.configure(CONFIGURACION);
    scrollTo(0, 0);
    if (actual) {
      const { h, v } = Reveal.getIndices(actual);
      Reveal.slide(h, v);
    }
    Reveal.sync();
    Reveal.layout();
  }

  // ── Filminas que se desplazan ──

  const sigue = document.createElement("button");
  sigue.type = "button";
  sigue.className = "lectura-sigue";
  sigue.textContent = "↓ Sigue más abajo";
  sigue.hidden = true;

  const actualDesplaza = () => {
    if (!iniciada || enPagina()) return null;
    const filmina = Reveal.getCurrentSlide();
    return filmina?.classList.contains("lectura-desplaza") ? filmina : null;
  };
  const queda = (filmina) =>
    filmina.scrollHeight - filmina.clientHeight - filmina.scrollTop > 6;

  function avisarDesplazamiento() {
    const filmina = actualDesplaza();
    sigue.hidden = !filmina || !queda(filmina) || Reveal.isOverview();
  }
  const bajar = (filmina, sentido) =>
    filmina.scrollBy({
      top: sentido * filmina.clientHeight * 0.75,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  // Con flecha abajo, barra o avance de página, primero baja y después cambia de filmina.
  function teclaDesplaza(evento) {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (evento.target.closest?.(".lectura-panel, input, textarea, button"))
      return;
    const filmina = actualDesplaza();
    if (!filmina || Reveal.isOverview()) return;
    const baja =
      ["ArrowDown", "PageDown"].includes(evento.key) ||
      (evento.key === " " && !evento.shiftKey);
    const sube =
      ["ArrowUp", "PageUp"].includes(evento.key) ||
      (evento.key === " " && evento.shiftKey);
    if (!(baja && queda(filmina)) && !(sube && filmina.scrollTop > 6)) return;
    evento.preventDefault();
    evento.stopImmediatePropagation();
    bajar(filmina, baja ? 1 : -1);
  }

  // ── Daltonismo ──

  const colores = tanda();
  const TEXTO = 4.5; // contraste mínimo que piden las pautas WCAG para el texto
  const TRAZO = 3; // y para líneas, bordes y formas

  const mezclar = (arriba, abajo) => {
    const a = arriba[3];
    return [0, 1, 2].map((i) => arriba[i] * a + abajo[i] * (1 - a)).concat(1);
  };
  const contraste = (a, b) => {
    const [x, y] = [luminosidad(a), luminosidad(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  // Mueve la claridad, sin cambiar el tono, hasta llegar al contraste pedido.
  function corregir(color, fondo, minimo) {
    const [r, g, b] = color.map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let l = (max + min) / 2;
    const d = max - min;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const h = !d
      ? 0
      : max === r
        ? ((g - b) / d + 6) % 6
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    const paso = luminosidad(fondo) > 0.18 ? -0.01 : 0.01;
    let nuevo = color;
    do {
      l = Math.min(1, Math.max(0, l + paso));
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const x = c * (1 - Math.abs((h % 2) - 1));
      const m = l - c / 2;
      const base = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x],
      ][Math.floor(h) % 6];
      nuevo = base.map((v) => Math.round(Math.min(1, Math.max(0, v + m)) * 255));
      if (contraste(mezclar([...nuevo, color[3]], fondo), fondo) >= minimo) break;
    } while (l > 0 && l < 1);
    return nuevo;
  }

  function analizarColores() {
    const cambios = [];
    const fondos = new Map();
    const lienzo = leerColor(
      getComputedStyle(deck.closest(".reveal-viewport") ?? document.body)
        .backgroundColor,
    );
    const blanco = [255, 255, 255, 1];

    // El fondo que se ve detrás de un nodo.
    const fondoDe = (nodo) => {
      if (!nodo || nodo === document.documentElement)
        return lienzo[3] ? mezclar(lienzo, blanco) : blanco;
      if (fondos.has(nodo)) return fondos.get(nodo);
      let color =
        nodo === franja?.autor
          ? franja.color
          : leerColor(getComputedStyle(nodo).backgroundColor);
      if (nodo.matches(".slides section") && !color[3]) {
        const propio = nodo.dataset.backgroundColor;
        if (propio) color = leerFondo(propio);
        if (nodo.classList.contains("lectura-crema") && !propio)
          color = [251, 243, 226, 1];
      }
      // En los diagramas, el fondo del texto es la forma que lo contiene.
      if (nodo.matches("svg g.node, svg g.cluster")) {
        const forma = nodo.querySelector("rect, circle, polygon, ellipse, path");
        if (forma) {
          const relleno = getComputedStyle(forma);
          color = leerColor(relleno.fill);
          color[3] *= Number(relleno.fillOpacity);
        }
      }
      const fondo =
        color[3] >= 1 ? color : mezclar(color, fondoDe(nodo.parentElement));
      fondos.set(nodo, fondo);
      return fondo;
    };
    const opacidad = (nodo) => {
      let total = 1;
      for (; nodo && !nodo.matches(".slides section, .fragment"); ) {
        total *= Number(getComputedStyle(nodo).opacity);
        nodo = nodo.parentElement;
      }
      return total;
    };
    const revisar = (nodo, propiedad, color, fondo, minimo) => {
      if (color[3] < 0.05) return;
      const visto = [...color.slice(0, 3), color[3] * opacidad(nodo)];
      const tiene = contraste(mezclar(visto, fondo), fondo);
      if (tiene >= minimo) return;
      if (minimo === TRAZO && tiene < 1.15) return; // un borde que nunca se vio
      const [r, g, b] = corregir(visto, fondo, minimo + 0.1);
      const alcanza =
        contraste(mezclar([r, g, b, visto[3]], fondo), fondo) >= minimo;
      cambios.push([nodo, propiedad, `rgba(${r}, ${g}, ${b}, ${color[3]})`]);
      // Un texto semitransparente puede no llegar ni en negro.
      if (!alcanza) cambios.push([nodo, "opacity", "1"]);
    };

    const zona = [
      ...deck.querySelectorAll(".slides"),
      ...deck.querySelectorAll(":scope > .footer, :scope > .slide-number"),
    ];
    for (const parte of zona) {
      for (const nodo of conTexto(parte)) {
        if (nodo.closest(".MathJax_Preview, .lectura-boton")) continue;
        const estilo = getComputedStyle(nodo);
        const enSvg = nodo instanceof SVGElement;
        revisar(
          nodo,
          enSvg ? "fill" : "color",
          leerColor(enSvg ? estilo.fill : estilo.color),
          fondoDe(nodo),
          TEXTO,
        );
      }
    }
    for (const nodo of deck.querySelectorAll(".slides *")) {
      if (nodo.closest("aside.notes, .MathJax")) continue;
      const estilo = getComputedStyle(nodo);
      if (nodo instanceof SVGElement) {
        if (!nodo.matches("path, line, polyline, polygon, rect, circle, ellipse"))
          continue;
        const detras = fondoDe(
          nodo.closest("g.node, g.cluster")?.parentElement ??
            nodo.closest("svg").parentElement,
        );
        if (estilo.stroke !== "none" && parseFloat(estilo.strokeWidth))
          revisar(nodo, "stroke", leerColor(estilo.stroke), detras, TRAZO);
        else if (nodo.closest("marker") && estilo.fill !== "none")
          revisar(nodo, "fill", leerColor(estilo.fill), detras, TRAZO);
        continue;
      }
      // Bordes que marcan algo: barras de las tarjetas, subrayados de los títulos.
      for (const lado of ["top", "right", "bottom", "left"]) {
        if (parseFloat(estilo.getPropertyValue(`border-${lado}-width`)) < 2)
          continue;
        const color = leerColor(estilo.getPropertyValue(`border-${lado}-color`));
        const propiedad = `border-${lado}-color`;
        revisar(nodo, propiedad, color, fondoDe(nodo.parentElement), TRAZO);
      }
      // Barras hechas con un bloque vacío de color.
      if (!nodo.childNodes.length && nodo.matches("div, span")) {
        const color = leerColor(estilo.backgroundColor);
        if (color[3])
          revisar(
            nodo,
            "background-color",
            color,
            fondoDe(nodo.parentElement),
            TRAZO,
          );
      }
    }
    return cambios;
  }

  function encenderColores() {
    sinTransiciones(() => {
      for (const [nodo, propiedad, valor] of analizarColores())
        colores.estilo(nodo, propiedad, valor);
    });
  }

  // Reveal pasa las imágenes de data-src a src y al revés, según qué filmina se ve.
  // Por eso se cambia el que esté puesto, y lo mismo para volver a la original.
  const originales = new Map();
  let cambiadas = false;
  function cambiarImagenes(prendida) {
    cambiadas = prendida;
    for (const imagen of deck.querySelectorAll("img[data-daltonismo]")) {
      if (!originales.has(imagen))
        originales.set(imagen, imagen.getAttribute("src") ?? imagen.dataset.src);
      const archivo = prendida ? imagen.dataset.daltonismo : originales.get(imagen);
      for (const atributo of ["src", "data-src"])
        if (
          imagen.hasAttribute(atributo) &&
          imagen.getAttribute(atributo) !== archivo
        )
          imagen.setAttribute(atributo, archivo);
      const lupa = imagen.closest("a.lightbox");
      if (lupa) lupa.setAttribute("href", archivo);
    }
    for (const texto of deck.querySelectorAll(".solo-daltonismo"))
      texto.hidden = !prendida;
    galeria?.reload();
  }

  // ── Encender y apagar ──

  const aplicar = () => sinTransiciones(cambiarModo);

  function marcarDaltonismo() {
    raiz.classList.toggle("lectura-daltonismo", Boolean(estado.daltonismo));
    raiz.classList.toggle("lectura-sin-colores", estado.daltonismo === "sin-colores");
  }

  function cambiarModo() {
    // La filmina que se está leyendo, para volver a ella si cambia el modo.
    const vista = enPagina() ? filminaALaVista() : null;
    const seguirEnPagina = enPagina() && esPagina();

    colores.deshacer();
    general.deshacer();
    soltarFilminas();
    if (enPagina() && !seguirEnPagina) cerrarPagina(vista);

    raiz.classList.toggle("lectura-dislexia", estado.dislexia);
    raiz.classList.toggle("lectura-opendyslexic", pideOpenDyslexic());
    // Si se acaba de elegir, puede faltar que llegue: medir de nuevo cuando esté.
    if (pideOpenDyslexic() && !document.fonts.check("20px OpenDyslexic"))
      pedirOpenDyslexic().then((letras) => letras?.flat().length && repasar());
    marcarDaltonismo();
    window.Daltonismo?.encender(estado.daltonismo, deck);
    const conImagenes = Boolean(estado.daltonismo);
    if (conImagenes !== cambiadas) cambiarImagenes(conImagenes);
    if (estado.dislexia) {
      prepararTexto();
      pintarCrema();
      if (iniciada && esPagina()) {
        const actual = Reveal.getCurrentSlide();
        if (!seguirEnPagina) abrirPagina();
        prepararPagina();
        if (!seguirEnPagina) actual?.scrollIntoView();
      } else ajustarTodas();
    } else if (iniciada && !IMPRIMIR) Reveal.layout();
    if (estado.dislexia || estado.daltonismo) acomodarPortada();
    if (estado.daltonismo) encenderColores();
    if (iniciada) avisarDesplazamiento();
    pintarPanel();
  }

  // Algo terminó de cargar y cambió de tamaño: volver a medir y a mirar los colores.
  let espera;
  function repasar() {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!IMPRIMIR) {
        if (estado.dislexia || estado.daltonismo) aplicar();
      } else if (estado.daltonismo) {
        colores.deshacer();
        window.Daltonismo?.encender(estado.daltonismo, deck);
        encenderColores();
      }
    }, 60);
  }

  // ── Botón y panel ──

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "lectura-boton";
  boton.textContent = "Aa";
  boton.title = "Dislexia y daltonismo (a)";
  boton.setAttribute("aria-label", "Opciones para dislexia y daltonismo");
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", "lectura-panel");

  const panel = document.createElement("div");
  panel.id = "lectura-panel";
  panel.className = "lectura-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-labelledby", "lectura-titulo");
  panel.innerHTML = `
    <h2 id="lectura-titulo">Opciones de lectura</h2>
    <button type="button" class="lectura-cerrar" aria-label="Cerrar">×</button>
    <label>
      <input type="checkbox" name="dislexia">
      <strong>Dislexia</strong>
      <small>Letra más grande y espaciada, sin cursivas y con fondo crema.</small>
    </label>
    <label class="lectura-extra">
      <input type="checkbox" name="opendyslexic">
      <strong>Tipografía OpenDyslexic</strong>
      <small>Hay quienes la prefieren, aunque no se comprobó que mejore la lectura.</small>
    </label>
    <label>
      <input type="checkbox" name="daltonismo">
      <strong>Daltonismo</strong>
      <small>Tres tipos para elegir. Cambia los colores, sube el contraste y suma etiquetas o formas donde había solo color.</small>
    </label>
    <button type="button" class="lectura-copiar">Copiar el enlace con estas opciones</button>
    <p role="status"></p>`;

  function pintarPanel() {
    for (const campo of panel.querySelectorAll("input"))
      campo.checked =
        campo.type === "radio"
          ? campo.value === estado.daltonismo
          : Boolean(estado[campo.name]);
    const tipos = panel.querySelector(".lectura-tipos");
    if (tipos) tipos.hidden = !estado.daltonismo;
    panel.querySelector(".lectura-extra").hidden = !estado.dislexia;
    boton.classList.toggle("encendido", Boolean(estado.dislexia || estado.daltonismo));
  }

  function abrirPanel(abrir = panel.hidden) {
    panel.hidden = !abrir;
    boton.setAttribute("aria-expanded", String(abrir));
    panel.querySelector("[role=status]").textContent = "";
    if (abrir) panel.querySelector("input").focus();
    else if (panel.contains(document.activeElement)) boton.focus();
  }

  let tipo = estado.daltonismo || COMUN; // al volver a encenderlo queda el último elegido
  panel.addEventListener("change", ({ target }) => {
    if (target.name === "tipo") estado.daltonismo = target.value;
    else if (target.name === "daltonismo") estado.daltonismo = target.checked && tipo;
    else estado[target.name] = target.checked;
    if (estado.daltonismo) tipo = estado.daltonismo;
    // Si las opciones venían en la dirección, o no se pueden guardar, van ahí.
    const enDireccion = new URL(location.href).searchParams;
    if (!guardar() || OPCIONES.some((opcion) => enDireccion.has(opcion)))
      history.replaceState(history.state, "", enlace());
    if (hayQueRecargar(target.name)) location.reload();
    else aplicar();
  });
  panel.addEventListener("click", async ({ target }) => {
    if (target.closest(".lectura-cerrar")) {
      abrirPanel(false);
      boton.focus();
    }
    if (target.closest(".lectura-copiar")) {
      const aviso = panel.querySelector("[role=status]");
      try {
        await navigator.clipboard.writeText(enlace());
        aviso.textContent = "Enlace copiado.";
      } catch {
        aviso.textContent = enlace();
      }
    }
  });
  // Las teclas del panel no llegan a la presentación.
  panel.addEventListener("keydown", (evento) => {
    evento.stopPropagation();
    if (evento.key !== "Escape") return;
    evento.preventDefault();
    abrirPanel(false);
    boton.focus();
  });
  boton.addEventListener("keydown", (evento) => {
    if ([" ", "Enter"].includes(evento.key)) evento.stopPropagation();
  });
  boton.addEventListener("click", () => abrirPanel());
  document.addEventListener("pointerdown", ({ target }) => {
    if (!panel.hidden && !panel.contains(target) && !boton.contains(target))
      abrirPanel(false);
  });

  // ── Arranque ──

  const estilo = document.createElement("link");
  estilo.rel = "stylesheet";
  estilo.href = new URL("lectura.css", document.currentScript.src).href;
  const estiloListo = new Promise((listo) => {
    estilo.onload = listo;
    estilo.onerror = listo;
  });
  document.head.append(estilo);

  // clase.js espera a que llegue antes de armar la clase. Si no llega, el resto anda igual.
  const colorido = document.createElement("script");
  colorido.src = new URL("daltonismo.js", document.currentScript.src).href;
  const coloresListos = new Promise((listo) => {
    colorido.onload = listo;
    colorido.onerror = listo;
  }).then(() => window.Daltonismo?.agregarTipos(panel));
  document.head.append(colorido);

  // El tamaño se decide midiendo: la tipografía tiene que haber llegado antes.
  const pideOpenDyslexic = () => estado.dislexia && estado.opendyslexic;
  const pedirOpenDyslexic = () =>
    Promise.all(
      [400, 700].map((peso) => document.fonts.load(`${peso} 20px OpenDyslexic`)),
    ).catch(() => {}); // sin conexión queda la otra letra
  async function letrasListas() {
    await estiloListo;
    if (pideOpenDyslexic()) await pedirOpenDyslexic();
    await document.fonts?.ready;
  }

  // Para imprimir, el tamaño tiene que estar decidido antes de armar las páginas.
  async function antes() {
    await coloresListos;
    if (!IMPRIMIR || !(estado.dislexia || estado.daltonismo)) return;
    if (estado.daltonismo) cambiarImagenes(true);
    const imagenes = [...deck.querySelectorAll("img[data-src]")].map((imagen) => {
      imagen.src = imagen.dataset.src;
      imagen.removeAttribute("data-src");
      return imagen.decode().catch(() => {}); // si falta una, seguir igual
    });
    await Promise.all([letrasListas(), ...imagenes]);
    const caja = deck.querySelector(".slides");
    caja.style.setProperty("width", `${ANCHO}px`, "important");
    caja.style.setProperty("height", `${ALTO}px`, "important");
    caja.style.setProperty("position", "relative", "important");
    raiz.classList.add("reveal-print", "print-pdf");
    // Los diagramas todavía son texto: se les guarda el lugar.
    const diagramas = [...deck.querySelectorAll("pre.mermaid")];
    for (const { style } of diagramas)
      Object.assign(style, { height: `${ALTO * 0.4}px`, overflow: "hidden" });
    aplicar();
    for (const { style } of diagramas)
      Object.assign(style, { height: "", overflow: "" });
    raiz.classList.remove("reveal-print", "print-pdf");
    caja.removeAttribute("style");
  }

  async function iniciar() {
    iniciada = true;
    primera = filminas()[0];
    (deck.querySelector(".slide-chalkboard-buttons") ?? deck).append(boton);
    deck.append(sigue);
    document.body.append(panel);
    pintarPanel();
    Reveal.addKeyBinding(
      { keyCode: 65, key: "A", description: "Dislexia y daltonismo" },
      () => abrirPanel(),
    );

    sigue.addEventListener("click", () => {
      const filmina = actualDesplaza();
      if (filmina) bajar(filmina, 1);
    });
    deck.addEventListener("scroll", avisarDesplazamiento, true);
    addEventListener("keydown", teclaDesplaza, true);
    Reveal.on("overviewshown", avisarDesplazamiento);
    Reveal.on("overviewhidden", avisarDesplazamiento);
    Reveal.on("fragmentshown", ({ fragment }) => {
      if (actualDesplaza()) fragment.scrollIntoView({ block: "nearest" });
    });
    Reveal.on("slidechanged", ({ currentSlide }) => {
      if (enPagina()) {
        mostrarOcultas();
        currentSlide.scrollIntoView();
      } else avisarDesplazamiento();
    });

    // Al girar el celular o cambiar el tamaño de la ventana puede cambiar el modo.
    let pagina = esPagina();
    addEventListener("resize", () => {
      if (esPagina() === pagina) return;
      pagina = esPagina();
      if (pagina && Reveal.isScrollView()) location.reload();
      else if (estado.dislexia) aplicar();
    });
    // La vista del orador y otras pestañas siguen el cambio.
    addEventListener("storage", ({ key }) => {
      if (key !== GUARDADO) return;
      const { dislexia } = estado;
      leerGuardado();
      if (estado.dislexia !== dislexia && hayQueRecargar("dislexia"))
        location.reload();
      else aplicar();
    });
    // Una imagen que carga cambia el lugar que queda en su filmina.
    deck.addEventListener(
      "load",
      ({ target }) => {
        const filmina = target.closest?.(".slides section");
        if (!filmina || target.tagName !== "IMG") return;
        if (esPagina() || IMPRIMIR) return;
        if (estado.dislexia) sinTransiciones(() => ajustar(filmina));
        else if (!originales.has(target)) return;
        Reveal.layout();
        avisarDesplazamiento();
      },
      true,
    );
    if (/\\\(|\\\[/.test(deck.textContent)) esperarFormulas();

    if (!(estado.dislexia || estado.daltonismo)) return;
    if (IMPRIMIR) {
      if (estado.dislexia) pintarCrema();
      repasar();
      return;
    }
    await letrasListas();
    aplicar();
  }

  function esperarFormulas(intentos = 60) {
    if (window.MathJax?.Hub) MathJax.Hub.Queue(repasar);
    else if (intentos) setTimeout(() => esperarFormulas(intentos - 1), 250);
  }

  // Marca las clases antes de dibujar, así la clase no aparece un instante sin ellas.
  raiz.classList.toggle("lectura-dislexia", estado.dislexia);
  raiz.classList.toggle("lectura-opendyslexic", pideOpenDyslexic());
  marcarDaltonismo();

  return {
    antes,
    // Lo que cambia al arrancar reveal.js.
    configuracion: () => (esPagina() ? { scrollActivationWidth: null } : {}),
    iniciar,
    repasar,
    set galeria(nueva) {
      galeria = nueva;
      if (estado.daltonismo) nueva.reload();
    },
  };
})();

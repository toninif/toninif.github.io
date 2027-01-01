// Opciones de dislexia y daltonismo para las clases que están en otros repositorios
// (clases-favaloro, presentaciones_uai y presentaciones_PI2026), que no usan clase.js.
//
// Cada clase lo carga con un renglón antes de </body>:
//   <script src="https://fernandotonini.com.ar/recursos/clase/lectura-otras.js"
//           data-barra=".controls" data-ancho="1440" data-celular="700" defer></script>
//
//   data-filminas  dónde está cada filmina (si no se pone, ".slide")
//   data-barra     la barra de botones de la clase, donde va el botón Aa
//   data-ancho     ancho de la filmina, si es fijo y la clase lo agranda o achica
//   data-celular   hasta qué ancho de pantalla la clase se acomoda sola al celular
//
// Con las opciones apagadas no toca nada de la clase. La elección se guarda en el mismo
// lugar que en las demás clases, así que vale para todas. Lo que cambia la letra está en
// lectura-otras.css, los colores en daltonismo.js, y el panel usa los estilos de lectura.css.

(() => {
  const { currentScript } = document;
  const datos = currentScript.dataset;
  const RECURSOS = new URL(".", currentScript.src);
  const raiz = document.documentElement;
  const OPCIONES = ["dislexia", "opendyslexic", "daltonismo"];
  const GUARDADO = "clase-lectura";
  const ANCHO = Number(datos.ancho ?? 0);
  const CELULAR = Number(datos.celular ?? 0);
  const filminas = [...document.querySelectorAll(datos.filminas ?? ".slide")];
  if (!filminas.length) return;

  // Pies de página: no se agrandan, y marcan hasta dónde puede llegar el texto.
  const PIES = ".slide-footer, .rfoot, .end-note";
  // Textos que no se leen: notas del docente y lo que está solo para lectores de pantalla.
  const APARTE =
    "script, style, aside:not(.gutter), .notes, .speaker-notes, .sr-only, .visually-hidden";
  // Acá el color es parte del ejercicio: los cambios están en lectura-otras.css.
  const COLOR_PROPIO = ".ink-red, .ink-blue, .ink-green, .card-shape, .card-shape *";

  const estado = { dislexia: false, opendyslexic: false, daltonismo: false };
  let imprimiendo = false;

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

  function tanda() {
    let cambios = [];
    return {
      estilo(nodo, propiedad, valor) {
        const antes = nodo.getAttribute("style");
        cambios.push(() => {
          nodo.style.removeProperty(propiedad);
          const original = document.createElement("i");
          original.setAttribute("style", antes ?? "");
          // "background: var(--color)" no dice nada de background-color: vuelve entero.
          const abreviada = ["background", "border", "font", "margin", "padding"].find(
            (corta) => propiedad.startsWith(corta) && original.style.getPropertyValue(corta),
          );
          const cual = original.style.getPropertyValue(propiedad) ? propiedad : abreviada;
          if (cual)
            nodo.style.setProperty(
              cual,
              original.style.getPropertyValue(cual),
              original.style.getPropertyPriority(cual),
            );
          if (!nodo.getAttribute("style")) nodo.removeAttribute("style");
        });
        nodo.style.setProperty(propiedad, valor, "important");
      },
      clase(nodo, nombre) {
        if (nodo.classList.contains(nombre)) return;
        cambios.push(() => {
          nodo.classList.remove(nombre);
          if (!nodo.className) nodo.removeAttribute("class");
        });
        nodo.classList.add(nombre);
      },
      deshacer() {
        for (const cambio of cambios.reverse()) cambio();
        cambios = [];
      },
    };
  }

  // Mide sin animaciones: el tamaño y el color tienen que ser los definitivos.
  function sinAnimaciones(hacer) {
    if (raiz.classList.contains("lectura-midiendo")) return hacer();
    raiz.classList.add("lectura-midiendo");
    try {
      return hacer();
    } finally {
      raiz.getBoundingClientRect(); // que los cambios queden hechos antes de seguir
      raiz.classList.remove("lectura-midiendo");
    }
  }

  // ── Filminas ──

  // La filmina que se está viendo.
  const actual = () =>
    filminas.find((filmina) =>
      filmina.matches(".active, .is-active, .present"),
    ) ??
    filminas.find((filmina) => !filmina.hidden && filmina.offsetWidth) ??
    filminas[0];

  // Alguna clase puede mostrar todas las filminas juntas, una debajo de la otra.
  const todasJuntas = () =>
    filminas.every((filmina) => filmina.offsetHeight) &&
    filminas.at(-1).offsetTop > filminas[0].offsetTop + innerHeight;

  const esFija = (filmina) =>
    ANCHO > 0 && Math.abs(filmina.offsetWidth - ANCHO) < 2;

  // Qué parte se desplaza: la filmina, una columna adentro o la página entera.
  function cajaDe(filmina) {
    const rueda = (nodo) =>
      /auto|scroll/.test(getComputedStyle(nodo).overflowY) &&
      nodo.clientHeight > innerHeight * 0.3;
    if (esFija(filmina) || rueda(filmina)) return filmina;
    return (
      [...filmina.children].find(rueda) ??
      document.scrollingElement ??
      document.body
    );
  }

  const tieneTexto = (nodo) =>
    [...nodo.childNodes].some(
      (hijo) => hijo.nodeType === Node.TEXT_NODE && hijo.data.trim(),
    );
  const conTexto = (dentro) =>
    [...dentro.querySelectorAll("*")].filter(
      (nodo) => !nodo.closest(APARTE) && tieneTexto(nodo),
    );
  // Dónde está el texto, sin contar el aire que lo rodea.
  function cajaDelTexto(nodo) {
    const tramo = document.createRange();
    tramo.selectNodeContents(nodo);
    return tramo.getBoundingClientRect();
  }

  // Antes y después de imprimir hay que medir filminas que no están a la vista.
  function mostrar(filmina) {
    const activa = actual();
    if (filmina === activa) return () => {};
    const { hidden } = filmina;
    const nombre = ["active", "is-active"].find((n) => activa.classList.contains(n));
    filmina.hidden = false;
    if (nombre) filmina.classList.add(nombre);
    return () => {
      filmina.hidden = hidden;
      if (nombre) filmina.classList.remove(nombre);
    };
  }

  // ── Dislexia ──

  const COMODA = 38; // tamaño al que se intenta llevar el texto, sobre 1280 de ancho
  const TITULO = 44; // de acá para arriba ya es grande
  const MINIMO = 20;
  const MINIMO_CELULAR = 17;
  const MINIMO_PIE = 15;

  const general = tanda();
  const hechas = new Map(); // filmina → lo que se le cambió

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

  // En pantallas chicas, una filmina de ancho fijo queda diminuta: se acomoda al ancho.
  const pantallaChica = () =>
    Math.min(innerWidth / ANCHO, innerHeight / ((ANCHO * 9) / 16)) < 0.6;
  const haySuelta = () =>
    estado.dislexia && !imprimiendo && ANCHO > 0 && pantallaChica();

  // Si la clase ya trae un diseño para celular, se usa ese también con el celular de costado.
  const medias = new Map();
  function usarDisenoDeCelular(prender) {
    if (!CELULAR) return;
    for (const hoja of document.styleSheets) {
      let reglas = [];
      try {
        reglas = hoja.cssRules;
      } catch {
        // Hoja de otro sitio, como las tipografías: no tiene nada para cambiar.
      }
      for (const regla of reglas) {
        if (!(regla instanceof CSSMediaRule)) continue;
        if (!medias.has(regla)) medias.set(regla, regla.media.mediaText);
        const original = medias.get(regla);
        if (original.includes(`max-width: ${CELULAR}px`))
          regla.media.mediaText = prender ? "screen" : original;
      }
    }
  }

  function medirTextos(filmina) {
    return conTexto(filmina)
      .filter((nodo) => !nodo.closest("svg, sup, sub"))
      .map((nodo) => ({
        nodo,
        medida: parseFloat(getComputedStyle(nodo).fontSize),
        pie: Boolean(nodo.closest(PIES)),
        largo: nodo.textContent.trim().length,
      }));
  }

  // El tamaño del texto corrido: el que tiene más letras.
  function textoCorrido(textos, unidad) {
    const letras = new Map();
    for (const { medida, pie, largo } of textos)
      if (!pie && medida < TITULO * unidad)
        letras.set(medida, (letras.get(medida) ?? 0) + largo);
    const [mayor] = [...letras].sort((a, b) => b[1] - a[1]);
    return mayor?.[0] ?? 24 * unidad;
  }

  // Una respuesta sin abrir mide como si se viera, pero no se ve.
  const CERRADO = "details:not([open]) > :not(summary)";
  const CHICO = 90; // un número o una fecha en un círculo: se achica solo, sin afectar al resto
  const tieneFondo = (nodo) => leerColor(getComputedStyle(nodo).backgroundColor)[3] > 0;

  // Lo que ya se salía en el original no cuenta como problema.
  function losQueSeSalen(filmina) {
    const caja = filmina.getBoundingClientRect();
    const afuera = new Map(); // elemento → cuánto se pasa
    if (!caja.width) return afuera;
    const pies = [...filmina.querySelectorAll(PIES)].filter(
      (pie) => getComputedStyle(pie).position === "absolute" && pie.offsetHeight,
    );
    const abajo = Math.min(
      caja.bottom,
      ...pies.map((pie) => pie.getBoundingClientRect().top),
    );
    for (const nodo of filmina.querySelectorAll("*")) {
      if (nodo.closest(`${PIES}, ${APARTE}, ${CERRADO}`)) continue;
      if (nodo.closest("svg") && nodo.tagName !== "svg") continue;
      const texto = tieneTexto(nodo);
      const cuadro = nodo.getBoundingClientRect();
      const r = texto ? cajaDelTexto(nodo) : cuadro;
      if (!r.width || !r.height) continue;
      let exceso = 0;
      if (texto || !nodo.children.length)
        exceso = Math.max(r.bottom - abajo, r.right - caja.right);
      if (tieneFondo(nodo) && !nodo.closest("table"))
        exceso = Math.max(exceso, cuadro.bottom - abajo);
      if (
        nodo.clientWidth > CHICO &&
        nodo.textContent.trim() &&
        !nodo.matches("pre, code, table")
      )
        exceso = Math.max(exceso, nodo.scrollWidth - nodo.clientWidth);
      if (exceso > 2) afuera.set(nodo, exceso);
    }
    // En las portadas hay textos ubicados a mano: que uno no pise a otro.
    if (!esPortada(filmina)) return afuera;
    const bloques = [...filmina.children].filter(
      (nodo) => nodo.textContent.trim() && !nodo.matches(`${PIES}, ${APARTE}`),
    );
    const cajas = bloques.map(cajaDelTexto);
    cajas.forEach((a, i) => {
      for (const b of cajas.slice(0, i)) {
        const ancho = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const alto = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        const pisado = Math.min(ancho, alto);
        if (pisado > (afuera.get(bloques[i]) ?? 2)) afuera.set(bloques[i], pisado);
      }
    });
    return afuera;
  }

  const esPortada = (filmina) =>
    [...filmina.children].some(
      (nodo) =>
        nodo.textContent.trim() &&
        !nodo.matches(`${PIES}, ${APARTE}`) &&
        getComputedStyle(nodo).position === "absolute",
    );

  function entra(filmina, caja, perdonados) {
    if (caja === filmina && esFija(filmina))
      return [...losQueSeSalen(filmina)].every(
        ([nodo, exceso]) => exceso <= (perdonados.get(nodo) ?? 0) + 2,
      );
    return (
      caja.scrollHeight <= caja.clientHeight + 2 &&
      caja.scrollWidth <= caja.clientWidth + 2
    );
  }

  // Saca aire entre los bloques, sin tocar la letra.
  function compactar(filmina, cambios, unidad) {
    for (const nodo of [filmina, ...filmina.querySelectorAll("*")]) {
      if (nodo.closest("svg") || nodo.closest(PIES)) continue;
      const estilo = getComputedStyle(nodo);
      for (const lado of ["margin-top", "margin-bottom", "row-gap", "padding-top", "padding-bottom"]) {
        if (nodo.computedStyleMap?.().get(lado)?.value === "auto") continue;
        const valor = parseFloat(estilo.getPropertyValue(lado));
        if (valor > 10 * unidad)
          cambios.estilo(nodo, lado, `${Math.max(8 * unidad, valor * 0.6)}px`);
      }
    }
  }

  // Un bloque centrado que no entra se corta arriba: con "safe" empieza desde arriba. Y en
  // una columna, los cuadros que recortan lo que sobra se aplastarían: conservan su alto.
  function sinRecortes(filmina, cambios) {
    for (const nodo of [filmina, ...filmina.querySelectorAll("*")]) {
      if (nodo.closest("svg")) continue;
      const estilo = getComputedStyle(nodo);
      if (!/flex|grid/.test(estilo.display)) continue;
      for (const eje of ["justify-content", "align-content", "align-items"])
        if (estilo.getPropertyValue(eje) === "center")
          cambios.estilo(nodo, eje, "safe center");
      if (!estilo.display.includes("flex") || estilo.flexDirection !== "column") continue;
      for (const hijo of nodo.children)
        if (getComputedStyle(hijo).overflowY === "hidden")
          cambios.estilo(hijo, "flex-shrink", "0");
    }
  }

  function soltar(filmina) {
    hechas.get(filmina)?.cambios.deshacer();
    hechas.delete(filmina);
  }

  // Busca el tamaño más grande con el que entra todo. Si ni con el original entra, primero
  // saca aire y después deja que la filmina se desplace. En papel eso no se puede: se achica.
  function ajustar(filmina) {
    soltar(filmina);
    const cambios = tanda();
    const fija = esFija(filmina);
    const celular = !fija && Math.min(innerWidth, innerHeight * 1.6) < 800;
    const juntas = !imprimiendo && todasJuntas();
    const unidad = fija ? ANCHO / 1280 : 1;
    const minimo = celular ? MINIMO_CELULAR : MINIMO * unidad;

    // Primero, cómo era sin las opciones.
    raiz.classList.remove("lectura-dislexia");
    const perdonados = fija ? losQueSeSalen(filmina) : new Map();
    raiz.classList.add("lectura-dislexia");

    const textos = medirTextos(filmina);
    const base = textoCorrido(textos, unidad);
    const caja = cajaDe(filmina);
    const hecha = { cambios, escala: 1, unidad, minimo, perdonados, juntas };
    hechas.set(filmina, hecha);
    sinRecortes(filmina, cambios);

    for (const cursiva of filmina.querySelectorAll("em, i, cite"))
      if (cursiva.textContent.trim().split(/\s+/).length <= 6)
        cambios.clase(cursiva, "lectura-enfasis");

    for (const { nodo, medida } of textos)
      cambios.estilo(nodo, "font-size", `${medida}px`);
    const probar = (escala) => {
      hecha.escala = escala;
      for (const texto of textos)
        texto.nodo.style.setProperty(
          "font-size",
          `${tamano(texto, hecha)}px`,
          "important",
        );
      return entra(filmina, caja, perdonados);
    };

    // De mayor a menor, hasta que entre. Dice si entró.
    const buscar = (desde, hasta) => {
      for (let paso = Math.round(desde * 20); paso >= hasta * 20; paso--)
        if (probar(paso / 20)) return true;
      return false;
    };

    if (celular || juntas) {
      probar(celular ? 1 : 1.1);
      cuadrosDeCostado(filmina, cambios);
    } else if (!buscar(Math.min(1.5, Math.max(1.1, (COMODA * unidad) / base)), 1)) {
      const aire = tanda();
      cambios.clase(filmina, "lectura-compacta");
      compactar(filmina, aire, unidad);
      const hasta = fija && (imprimiendo || esPortada(filmina)) ? 0.55 : 0.9;
      const entro = buscar(1.2, hasta);
      if (!entro && !imprimiendo) {
        aire.deshacer();
        filmina.classList.remove("lectura-compacta");
        probar(1.1);
        if (fija) desplazar(filmina, cambios);
        if (caja.scrollWidth > caja.clientWidth + 2) cuadrosDeCostado(filmina, cambios);
      }
      hecha.cambios = enCadena(aire, cambios);
    }

    for (const { nodo, medida } of textos) {
      if (!nodo.clientWidth || nodo.clientWidth > CHICO) continue;
      let letra = parseFloat(nodo.style.fontSize);
      while (letra > medida && nodo.scrollWidth > nodo.clientWidth + 1) {
        letra -= 1;
        nodo.style.setProperty("font-size", `${letra}px`, "important");
      }
    }
    sinPartirPalabras(textos, cambios);

    // Los párrafos largos centrados se leen mejor alineados a la izquierda.
    const centrados = textos.filter(({ nodo }) => {
      const estilo = getComputedStyle(nodo);
      return estilo.textAlign === "center" && estilo.display !== "inline";
    });
    const largos = centrados.filter(
      ({ nodo }) =>
        nodo.clientHeight / (parseFloat(getComputedStyle(nodo).lineHeight) || 1e9) >= 2.6,
    );
    const alinear = new Set(largos.map(clase));
    for (const texto of centrados)
      if (alinear.has(clase(texto))) cambios.estilo(texto.nodo, "text-align", "left");
  }

  // Una tabla que no entra a lo ancho se desliza de costado, sin partir palabras.
  function cuadrosDeCostado(filmina, cambios) {
    const borde = filmina.getBoundingClientRect().right;
    for (const tabla of filmina.querySelectorAll("table")) {
      cambios.estilo(tabla, "table-layout", "auto");
      for (const celda of tabla.querySelectorAll("th, td")) {
        cambios.estilo(celda, "overflow-wrap", "normal");
        cambios.estilo(celda, "word-break", "normal");
      }
      const entra = tabla.offsetWidth <= tabla.parentElement.clientWidth + 1;
      if (entra && tabla.getBoundingClientRect().right <= borde) continue;
      cambios.estilo(tabla, "display", "block");
      cambios.estilo(tabla, "overflow-x", "auto");
      cambios.estilo(tabla, "contain", "inline-size"); // que no ensanche lo demás
    }
    for (const cuadro of filmina.querySelectorAll("div, figure")) {
      const { display, overflowX, gridTemplateColumns } = getComputedStyle(cuadro);
      const sobra =
        cuadro.scrollWidth > cuadro.clientWidth + 2 ||
        cuadro.getBoundingClientRect().right > borde + 1;
      if (!sobra) continue;
      if (display === "grid" && gridTemplateColumns.split(" ").length === 2)
        cambios.estilo(cuadro, "grid-template-columns", "minmax(0, 1fr)");
      else if (display === "grid" || overflowX === "hidden") {
        cambios.estilo(cuadro, "overflow-x", "auto");
        cambios.estilo(cuadro, "contain", "inline-size");
      }
    }
  }

  // En una columna angosta, una palabra larga se parte en dos renglones: se achica ese
  // texto, y con él los que son de la misma clase, para que queden parejos.
  const clase = ({ nodo, medida }) =>
    [nodo.tagName, nodo.className, nodo.parentElement.className, medida].join();
  function sinPartirPalabras(textos, cambios) {
    const partes = new Map();
    for (const texto of textos) {
      const { nodo, medida, pie } = texto;
      if (pie || nodo.closest("pre, code") || !partida(nodo)) continue;
      const antes = parseFloat(nodo.style.fontSize);
      const tope = medida >= TITULO ? 0.5 : 0.75; // un título aguanta achicarse más
      let parte = 1;
      do {
        parte -= 0.05;
        nodo.style.setProperty("font-size", `${antes * parte}px`, "important");
      } while (partida(nodo) && parte > tope);
      nodo.style.setProperty("font-size", `${antes}px`, "important");
      partes.set(clase(texto), Math.min(parte, partes.get(clase(texto)) ?? 1));
    }
    if (!partes.size) return;
    for (const texto of textos) {
      const parte = partes.get(clase(texto));
      if (!parte) continue;
      const antes = parseFloat(texto.nodo.style.fontSize);
      cambios.estilo(texto.nodo, "font-size", `${antes * parte}px`);
      // Si ni así entra, mejor que asome un poco a que se parta.
      if (partida(texto.nodo)) cambios.estilo(texto.nodo, "overflow-wrap", "normal");
    }
  }

  // ¿Hay alguna palabra que empieza en un renglón y termina en otro?
  function partida(nodo) {
    const tramo = document.createRange();
    for (const hijo of nodo.childNodes) {
      if (hijo.nodeType !== Node.TEXT_NODE) continue;
      for (const { 0: palabra, index } of hijo.data.matchAll(/[^\s\-–—/]{2,}/g)) {
        tramo.setStart(hijo, index);
        tramo.setEnd(hijo, index + palabra.length);
        const [primero, ...resto] = tramo.getClientRects();
        if (resto.some((r) => r.top > primero.top + primero.height / 2)) return true;
      }
    }
    return false;
  }

  const enCadena = (primera, segunda) => ({
    ...segunda,
    deshacer() {
      primera.deshacer();
      segunda.deshacer();
    },
  });

  function tamano({ medida, pie }, { escala, unidad, minimo }) {
    if (pie) return Math.max(medida, MINIMO_PIE * unidad);
    if (medida >= TITULO * unidad) return medida * Math.min(1, escala);
    const piso = imprimiendo ? minimo * Math.min(1, escala) : minimo;
    const crecida = Math.max(medida * escala, piso);
    return Math.min(crecida, Math.max(medida, TITULO * unidad));
  }

  function desplazar(filmina, cambios) {
    cambios.clase(filmina, "lectura-desplaza");
    for (const pie of filmina.querySelectorAll(PIES)) {
      if (getComputedStyle(pie).position !== "absolute") continue;
      cambios.estilo(pie, "position", "static");
      cambios.estilo(pie, "margin-top", "2em");
    }
  }

  // Una actividad que agrega texto, o una respuesta que se abre, no cambia el tamaño de lo
  // que ya se estaba leyendo: el texto nuevo toma la misma escala y, si no entra, se baja.
  function completar(filmina) {
    const hecha = hechas.get(filmina);
    if (!hecha) return;
    for (const texto of medirTextos(filmina)) {
      if (texto.nodo.style.fontSize) continue;
      const nueva = tamano(texto, hecha);
      if (Math.abs(nueva - texto.medida) > 0.5)
        hecha.cambios.estilo(texto.nodo, "font-size", `${nueva}px`);
    }
    if (
      esFija(filmina) &&
      !filmina.classList.contains("lectura-desplaza") &&
      !entra(filmina, filmina, hecha.perdonados)
    )
      desplazar(filmina, hecha.cambios);
  }

  // Los fondos blancos, o casi, pasan a crema: la filmina y lo que tiene detrás.
  function pintarCrema() {
    const fondos = [...filminas];
    for (let nodo = filminas[0].parentElement; nodo; nodo = nodo.parentElement)
      fondos.push(nodo);
    for (const nodo of fondos) {
      const color = leerColor(getComputedStyle(nodo).backgroundColor);
      if (color[3] > 0.9 && luminosidad(color) > 0.88)
        general.clase(nodo, "lectura-crema");
    }
  }

  // ── Daltonismo ──

  const pintadas = new Map(); // filmina → colores cambiados
  const TEXTO = 4.5; // contraste mínimo que piden las pautas WCAG para el texto
  const TRAZO = 3; // y para líneas, bordes y formas

  const mezclar = (arriba, abajo) =>
    [0, 1, 2]
      .map((i) => arriba[i] * arriba[3] + abajo[i] * (1 - arriba[3]))
      .concat(1);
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

  function analizarColores(filmina) {
    const cambios = [];
    const fondos = new Map();
    const fondoDe = (nodo) => {
      if (!nodo) return [255, 255, 255, 1];
      if (fondos.has(nodo)) return fondos.get(nodo);
      const color = leerColor(getComputedStyle(nodo).backgroundColor);
      const fondo =
        color[3] >= 1 ? color : mezclar(color, fondoDe(nodo.parentElement));
      fondos.set(nodo, fondo);
      return fondo;
    };
    // Un texto puede estar corrido afuera de su bloque, como el número al lado de un punto:
    // solo cuentan los fondos que de verdad tiene detrás.
    const fondoDeTexto = (nodo) => {
      const t = cajaDelTexto(nodo);
      const [x, y] = [t.left + t.width / 2, t.top + t.height / 2];
      const capas = [];
      for (let atras = nodo; atras; atras = atras.parentElement) {
        const color = leerColor(getComputedStyle(atras).backgroundColor);
        if (!color[3]) continue;
        const r = atras.getBoundingClientRect();
        const tapa = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        if (!tapa && ![filmina, document.body, raiz].includes(atras)) continue;
        capas.push(color);
        if (color[3] >= 1) break;
      }
      return capas.reduceRight((fondo, color) => mezclar(color, fondo), [255, 255, 255, 1]);
    };
    // En un dibujo, lo que hay detrás de un texto es la última forma que lo contiene.
    const fondoEnDibujo = (texto) => {
      const dibujo = texto.closest("svg");
      const t = texto.getBoundingClientRect();
      const [x, y] = [t.left + t.width / 2, t.top + t.height / 2];
      let fondo = fondoDe(dibujo.parentElement);
      for (const forma of dibujo.querySelectorAll("rect, circle, ellipse, polygon, path")) {
        if (forma.compareDocumentPosition(texto) & Node.DOCUMENT_POSITION_PRECEDING)
          break;
        const estilo = getComputedStyle(forma);
        const relleno = leerColor(estilo.fill);
        const opacidad = relleno[3] * estilo.fillOpacity * estilo.opacity;
        if (estilo.fill === "none" || opacidad < 0.5) continue;
        const r = forma.getBoundingClientRect();
        if (x > r.left && x < r.right && y > r.top && y < r.bottom)
          fondo = mezclar([...relleno.slice(0, 3), opacidad], fondo);
      }
      return fondo;
    };
    const opacidad = (nodo) => {
      let total = 1;
      for (; nodo && nodo !== filmina; nodo = nodo.parentElement)
        total *= Number(getComputedStyle(nodo).opacity);
      return total;
    };
    const revisar = (nodo, propiedad, color, fondo, minimo) => {
      const visto = [...color.slice(0, 3), color[3] * opacidad(nodo)];
      if (visto[3] < 0.2) return; // adornos casi transparentes
      if (contraste(mezclar(visto, fondo), fondo) >= minimo) return;
      const [r, g, b] = corregir(visto, fondo, minimo + 0.1);
      cambios.push([nodo, propiedad, `rgba(${r}, ${g}, ${b}, ${color[3]})`]);
    };

    for (const nodo of conTexto(filmina)) {
      if (nodo.closest(COLOR_PROPIO) || nodo.matches("button:disabled")) continue;
      const estilo = getComputedStyle(nodo);
      if (nodo instanceof SVGElement)
        revisar(nodo, "fill", leerColor(estilo.fill), fondoEnDibujo(nodo), TEXTO);
      else revisar(nodo, "color", leerColor(estilo.color), fondoDeTexto(nodo), TEXTO);
    }
    for (const nodo of filmina.querySelectorAll("*")) {
      if (nodo.closest(APARTE) || nodo.closest(COLOR_PROPIO)) continue;
      const estilo = getComputedStyle(nodo);
      if (nodo instanceof SVGElement) {
        if (!nodo.matches("path, line, polyline")) continue;
        if (estilo.stroke === "none" || !parseFloat(estilo.strokeWidth)) continue;
        const detras = fondoDe(nodo.closest("svg").parentElement);
        revisar(nodo, "stroke", leerColor(estilo.stroke), detras, TRAZO);
        continue;
      }
      // Bordes que marcan algo: barras de las tarjetas, subrayados de los títulos.
      for (const lado of ["top", "right", "bottom", "left"]) {
        if (parseFloat(estilo.getPropertyValue(`border-${lado}-width`)) < 3) continue;
        const propiedad = `border-${lado}-color`;
        const color = leerColor(estilo.getPropertyValue(propiedad));
        revisar(nodo, propiedad, color, fondoDe(nodo.parentElement), TRAZO);
      }
      // Barras y viñetas hechas con un bloque vacío de color.
      if (!nodo.childNodes.length && nodo.matches("div, span")) {
        const color = leerColor(estilo.backgroundColor);
        if (color[3])
          revisar(nodo, "background-color", color, fondoDe(nodo.parentElement), TRAZO);
      }
    }
    return cambios;
  }

  function pintar(filmina) {
    pintadas.get(filmina)?.deshacer();
    const colores = tanda();
    pintadas.set(filmina, colores);
    for (const [nodo, propiedad, valor] of analizarColores(filmina))
      colores.estilo(nodo, propiedad, valor);
  }

  // ── Encender, apagar y seguir los cambios de la clase ──

  // Cada filmina se prepara al mostrarse, antes de que se dibuje.
  function preparar(filmina, { deNuevo = false } = {}) {
    sinAnimaciones(() => {
      if (estado.dislexia) {
        const hecha = hechas.get(filmina);
        if (deNuevo || !hecha || hecha.juntas !== todasJuntas()) ajustar(filmina);
        else completar(filmina);
      }
      if (estado.daltonismo) pintar(filmina);
    });
    avisarDesplazamiento();
  }

  function prepararVisibles() {
    preparar(actual());
    if (!todasJuntas()) return;
    for (const filmina of filminas)
      if (estado.dislexia ? !hechas.get(filmina)?.juntas : !pintadas.has(filmina))
        preparar(filmina);
  }

  function apagar() {
    for (const filmina of filminas) {
      pintadas.get(filmina)?.deshacer();
      soltar(filmina);
    }
    pintadas.clear();
    general.deshacer();
    window.Daltonismo?.apagar();
    usarDisenoDeCelular(false);
    raiz.classList.remove(
      "lectura-dislexia",
      "lectura-opendyslexic",
      "lectura-daltonismo",
      "lectura-sin-colores",
      "lectura-suelta",
    );
  }

  // Toda la página: hay clases con el fondo o el encabezado afuera de las filminas.
  function encenderColores() {
    raiz.classList.toggle("lectura-daltonismo", Boolean(estado.daltonismo));
    raiz.classList.toggle("lectura-sin-colores", estado.daltonismo === "sin-colores");
    window.Daltonismo?.encender(estado.daltonismo, document.body);
  }

  function aplicar() {
    const vista = estado.dislexia || estado.daltonismo ? cajaDe(actual()).scrollTop : 0;
    apagar();
    raiz.classList.toggle("lectura-dislexia", estado.dislexia);
    raiz.classList.toggle("lectura-opendyslexic", pideOpenDyslexic());
    encenderColores();
    raiz.classList.toggle("lectura-suelta", haySuelta());
    if (haySuelta()) usarDisenoDeCelular(true);
    if (estado.dislexia || estado.daltonismo)
      for (const filmina of filminas) general.clase(filmina, "lectura-filmina");
    if (estado.dislexia) pintarCrema();
    // Si se acaba de elegir, puede faltar que llegue: medir de nuevo cuando esté.
    if (pideOpenDyslexic() && !document.fonts.check("20px OpenDyslexic"))
      pedirOpenDyslexic().then((letras) => letras?.flat().length && aplicar());
    prepararVisibles();
    cajaDe(actual()).scrollTop = vista;
    ubicarBoton();
    pintarPanel();
    vigia.takeRecords();
  }

  let ultima;
  const vigia = new MutationObserver(() => {
    const filmina = actual();
    const cambio = filmina !== ultima;
    ultima = filmina;
    if (estado.dislexia || estado.daltonismo) {
      prepararVisibles();
      if (cambio && !todasJuntas()) cajaDe(filmina).scrollTop = 0;
    }
    ubicarBoton();
    vigia.takeRecords();
  });

  // ── Filminas que se desplazan ──

  // Una filmina fija que entra puede tener adornos que se pasan del borde: no cuentan.
  const queda = (caja) =>
    (!caja.classList.contains("lectura-filmina") ||
      !esFija(caja) ||
      caja.classList.contains("lectura-desplaza")) &&
    caja.scrollHeight - caja.clientHeight - caja.scrollTop > 8;
  function avisarDesplazamiento() {
    const caja = cajaDe(actual());
    sigue.hidden =
      !estado.dislexia || innerWidth < 800 || imprimiendo || todasJuntas() || !queda(caja);
  }
  const bajar = (caja, sentido) =>
    caja.scrollBy({
      top: sentido * caja.clientHeight * 0.75,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  // Con flecha abajo, barra o avance de página, primero baja y después cambia de filmina.
  function teclaDesplaza(evento) {
    if (!estado.dislexia || todasJuntas()) return;
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (evento.target.closest?.("input, textarea, select, button, a, summary, dialog"))
      return;
    const [foco] = evento.composedPath();
    if (panel.contains(foco) || (sombra.contains(foco) && evento.key === " ")) return;
    const caja = cajaDe(actual());
    const baja =
      ["ArrowDown", "PageDown"].includes(evento.key) ||
      (evento.key === " " && !evento.shiftKey);
    const sube = ["ArrowUp", "PageUp"].includes(evento.key);
    if (!(baja && queda(caja)) && !(sube && caja.scrollTop > 8)) return;
    evento.preventDefault();
    evento.stopImmediatePropagation();
    bajar(caja, baja ? 1 : -1);
  }

  // ── Botón y panel ──

  // Van aparte (shadow DOM): los estilos de la clase no los cambian, ni al revés.
  const anfitrion = document.createElement("div");
  anfitrion.id = "lectura";
  const sombra = anfitrion.attachShadow({ mode: "open" });
  sombra.innerHTML = `
    <link rel="stylesheet" href="${new URL("lectura.css", RECURSOS)}">
    <style>
      :host { all: initial; position: static; }
      .boton {
        position: fixed; z-index: 90; width: 40px; height: 34px; padding: 0;
        border: 0; border-radius: 5px; background: none; color: #00008b;
        font: 700 20px/34px Arial, Helvetica, sans-serif; letter-spacing: -0.02em;
        cursor: pointer;
      }
      .boton.claro { color: #fff; }
      .boton.encendido { box-shadow: inset 0 -3px 0 currentColor; border-radius: 0; }
      .boton.suelto { background: #fff; color: #00008b; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.35); }
      .boton.suelto.encendido { border-bottom: 3px solid #00008b; line-height: 31px; }
      .boton:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
      .lectura-panel:not([hidden]) { z-index: 100; visibility: hidden; }
      .listo .lectura-panel:not([hidden]) { visibility: visible; }
      .sigue {
        position: fixed; left: 50%; z-index: 89; transform: translateX(-50%);
        padding: 0.35em 0.9em; border: 0; border-radius: 2em; background: #1f1f1f;
        color: #fff; font: 600 16px/1.3 Arial, Helvetica, sans-serif; cursor: pointer;
      }
      .sigue[hidden] { display: none; }
      @media print { :host { display: none; } }
    </style>
    <div class="todo">
      <button type="button" class="boton" title="Dislexia y daltonismo (a)"
        aria-label="Opciones para dislexia y daltonismo" aria-expanded="false"
        aria-controls="panel">Aa</button>
      <button type="button" class="sigue" hidden>↓ Sigue más abajo</button>
      <div id="panel" class="lectura-panel" role="dialog" aria-labelledby="titulo" hidden>
        <h2 id="titulo">Opciones de lectura</h2>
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
        <p role="status"></p>
      </div>
    </div>`;
  const boton = sombra.querySelector(".boton");
  const sigue = sombra.querySelector(".sigue");
  const panel = sombra.querySelector(".lectura-panel");
  const barra = datos.barra && document.querySelector(datos.barra);

  // El botón va en un hueco de la barra, sin mover los botones que ya estaban.
  const LUGAR = 48;
  let lugar;
  const rectangulos = (nodos) =>
    [...nodos].map((nodo) => nodo.getBoundingClientRect()).filter((r) => r.width);
  function buscarHueco(caja) {
    // Una barra corta, en el medio o en una punta: el botón va al lado, si no pisa el pie.
    if (caja.width <= innerWidth * 0.6) {
      const pie = rectangulos(conTexto(actual()).filter((nodo) => nodo.closest(PIES)));
      return [caja.right + 12, caja.left - LUGAR - 4].find(
        (x) =>
          x > 4 &&
          x + LUGAR < innerWidth &&
          !pie.some((r) => r.left < x + LUGAR && r.right > x && r.bottom > caja.top),
      );
    }
    const ocupados = rectangulos(
      [...barra.querySelectorAll("*")].filter(
        (nodo) =>
          nodo.matches("button, select, a, output, .progress, .dot, .dot-i") ||
          tieneTexto(nodo),
      ),
    )
      .filter((r) => r.bottom > caja.bottom - 58)
      .sort((a, b) => a.left - b.left);
    const desde = Math.max(0, caja.left) + 6;
    const huecos = [];
    let borde = desde;
    for (const r of [...ocupados, { left: Math.min(innerWidth, caja.right) - 6 }]) {
      if (r.left - borde >= LUGAR) huecos.push([borde, r.left]);
      borde = Math.max(borde, r.right);
    }
    // Si el lugar de antes sigue libre, se queda ahí.
    if (lugar && huecos.some(([a, b]) => lugar - 2 >= a && lugar + 42 <= b)) return lugar;
    const [mayor] = huecos.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
    if (!mayor) return undefined;
    return mayor[0] === desde ? mayor[1] - LUGAR : mayor[0] + 8;
  }
  // Si la barra tiene una línea de avance que ocupa todo lo que sobra, se acorta un poco.
  const avance = barra?.querySelector(":scope > .progress");
  if (avance) avance.style.marginRight = `${LUGAR}px`;
  function ubicarBoton() {
    const caja = barra?.getBoundingClientRect();
    const hayBarra = caja?.width > 0 && caja.top < innerHeight;
    const abajo = hayBarra ? innerHeight - caja.top : 4;
    sigue.style.bottom = `${abajo + 14}px`;
    panel.style.bottom = `${abajo + 10}px`;
    panel.style.maxHeight = `calc(100vh - ${abajo + 24}px)`;

    const hueco = hayBarra ? buscarHueco(caja) : undefined;
    lugar = hueco;
    const adentro = hueco !== undefined && hueco + 42 < innerWidth;
    boton.classList.toggle("suelto", !adentro);
    if (adentro) {
      const alto = Math.min(caja.height, 58);
      boton.style.cssText = `left:${hueco}px;top:${caja.bottom - alto / 2 - 17}px`;
      boton.classList.toggle("claro", luminosidad(fondoDetras()) < 0.2);
    } else {
      boton.classList.remove("claro");
      // Sin barra (la clase de Fuentes) va a la izquierda: a la derecha están las flechas.
      const lado = hayBarra ? "right" : "left";
      boton.style.cssText = `${lado}:10px;bottom:${abajo + 10}px`;
    }
  }
  // El color que tiene detrás decide si el botón es azul o blanco.
  function fondoDetras() {
    const { left, top } = boton.getBoundingClientRect();
    for (const nodo of document.elementsFromPoint(left + 20, top + 17)) {
      if (nodo === anfitrion) continue;
      const color = leerColor(getComputedStyle(nodo).backgroundColor);
      if (color[3] > 0.5) return color;
    }
    return [255, 255, 255, 1];
  }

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
    if (abrir) {
      const { left } = boton.getBoundingClientRect();
      panel.style.left = `${Math.max(12, Math.min(left - 20, innerWidth - 385))}px`;
      panel.querySelector("input").focus();
    } else if (panel.contains(sombra.activeElement)) boton.focus();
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
    aplicar();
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
  boton.addEventListener("click", () => abrirPanel());
  sigue.addEventListener("click", () => bajar(cajaDe(actual()), 1));
  // Las teclas y los toques del panel no llegan a la clase, que cambiaría de filmina. Con el
  // foco en el botón las flechas sí llegan, para poder seguir dando la clase.
  for (const tipo of ["keydown", "keyup", "touchstart", "touchend"])
    sombra.addEventListener(tipo, (evento) => {
      const pasa = !panel.contains(evento.target) && !["Enter", " "].includes(evento.key);
      if (evento.type.startsWith("touch") || !pasa) evento.stopPropagation();
    });
  sombra.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape" || panel.hidden) return;
    abrirPanel(false);
    boton.focus();
  });
  document.addEventListener("pointerdown", (evento) => {
    if (!panel.hidden && !evento.composedPath().includes(anfitrion)) abrirPanel(false);
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key.toLowerCase() !== "a") return;
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    if (evento.target.closest?.("input, textarea, select, [contenteditable]")) return;
    abrirPanel();
  });

  // ── Imprimir ──

  // Al imprimir salen todas las filminas: hay que preparar también las que no se vieron.
  addEventListener("beforeprint", () => {
    if (!estado.dislexia && !estado.daltonismo) return;
    imprimiendo = true;
    apagar();
    raiz.classList.toggle("lectura-dislexia", estado.dislexia && ANCHO > 0);
    raiz.classList.toggle("lectura-opendyslexic", pideOpenDyslexic() && ANCHO > 0);
    encenderColores();
    for (const filmina of filminas) general.clase(filmina, "lectura-filmina");
    if (estado.dislexia && ANCHO) pintarCrema();
    sinAnimaciones(() => {
      for (const filmina of filminas) {
        const esconder = mostrar(filmina);
        if (estado.dislexia && ANCHO && esFija(filmina)) ajustar(filmina);
        if (estado.daltonismo) pintar(filmina);
        esconder();
      }
    });
    vigia.takeRecords();
  });
  addEventListener("afterprint", () => {
    if (!imprimiendo) return;
    imprimiendo = false;
    aplicar();
  });

  // ── Arranque ──

  // El tamaño se decide midiendo: la tipografía tiene que haber llegado antes.
  const pideOpenDyslexic = () => estado.dislexia && estado.opendyslexic;
  const pedirOpenDyslexic = () =>
    Promise.all(
      [400, 700].map((peso) => document.fonts.load(`${peso} 20px OpenDyslexic`)),
    ).catch(() => {}); // sin conexión queda la otra letra

  async function iniciar() {
    const estilo = document.createElement("link");
    estilo.rel = "stylesheet";
    estilo.href = new URL("lectura-otras.css", RECURSOS);
    const estiloListo = new Promise((listo) => {
      estilo.onload = listo;
      estilo.onerror = listo;
    });
    // Si los colores no llegan, lo demás anda igual.
    const colorido = document.createElement("script");
    colorido.src = new URL("daltonismo.js", RECURSOS);
    const coloresListos = new Promise((listo) => {
      colorido.onload = listo;
      colorido.onerror = listo;
    }).then(() => {
      window.Daltonismo?.agregarTipos(panel);
      pintarPanel();
    });
    document.head.append(estilo, colorido);
    document.body.append(anfitrion);
    sombra.querySelector("link").onload = () =>
      sombra.querySelector(".todo").classList.add("listo");
    pintarPanel();
    ubicarBoton();
    ultima = actual();
    vigia.observe(filminas[0].parentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "hidden", "open", "aria-pressed"],
    });
    vigia.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    let espera;
    addEventListener("resize", () => {
      ubicarBoton();
      clearTimeout(espera);
      espera = setTimeout(() => {
        if ((estado.dislexia || estado.daltonismo) && !imprimiendo) aplicar();
      }, 120);
    });
    addEventListener("scroll", avisarDesplazamiento, true);
    addEventListener("keydown", teclaDesplaza, true);
    // Otras pestañas siguen el cambio.
    addEventListener("storage", ({ key }) => {
      if (key !== GUARDADO) return;
      leerGuardado();
      aplicar();
    });
    // Una imagen que carga cambia el lugar que queda en su filmina.
    document.addEventListener(
      "load",
      ({ target }) => {
        if (target.tagName !== "IMG" || !estado.dislexia) return;
        const filmina = target.closest(".lectura-filmina");
        if (filmina && filmina === actual()) preparar(filmina, { deNuevo: true });
      },
      true,
    );

    // Enseguida, para que no se vea el cambio, y otra vez con las tipografías cargadas.
    const encendido = () => estado.dislexia || estado.daltonismo;
    await Promise.all([estiloListo, coloresListos]);
    if (pideOpenDyslexic()) await pedirOpenDyslexic();
    if (encendido()) aplicar();
    await document.fonts?.ready;
    if (encendido()) aplicar();
    ubicarBoton();
  }
  iniciar();
})();

// Los colores de las clases, para cada tipo de daltonismo.
//
// Lo usan lectura.js y lectura-otras.js. Cada tipo tiene una lista corta de colores que
// esa persona distingue bien. Al encender uno, acá se mira qué tonos usa la clase, del más
// usado al menos usado, y se los cambia por los de la lista, simulando cómo los ve esa
// persona para que no queden dos parecidos. Lo que era más claro o más oscuro lo sigue
// siendo, y los grises quedan como estaban. Al apagarlo vuelve todo a los colores
// originales. El contraste lo revisa después cada uno de los otros dos.
//
// Para cambiar los colores de un tipo alcanza con tocar su lista: los dos primeros van
// para los dos tonos más usados de la clase. Cada color es [tono, intensidad], con el tono
// de oklch: 20 rojo, 55 naranja, 95 amarillo, 150 verde, 195 turquesa, 255 azul.

window.Daltonismo = (() => {
  const TIPOS = {
    "rojo-verde": {
      nombre: "Rojo y verde",
      detalle:
        "Deuteranopía y protanopía: se confunden el rojo y el verde. Es el más común.",
      simula: ["deuteranopia", "protanopia"],
      colores: [
        [255, 0.18],
        [62, 0.17],
        [95, 0.16],
        [225, 0.11],
        [265, 0.05],
      ],
    },
    "azul-amarillo": {
      nombre: "Azul y amarillo",
      detalle:
        "Tritanopía: se confunden el azul con el verde, y el amarillo con el rosa.",
      simula: ["tritanopia"],
      colores: [
        [18, 0.19],
        [195, 0.12],
        [15, 0.1],
        [195, 0.06],
      ],
    },
    "sin-colores": {
      nombre: "Sin colores",
      detalle: "Acromatopsia: solo se ven claros y oscuros.",
      simula: ["acromatopsia"],
      colores: [[0, 0]],
    },
  };
  // Cómo se ve cada color, en RGB lineal. Machado, Oliveira y Fernandes (2009).
  const SIMULAR = {
    deuteranopia: [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.01182, 0.04294, 0.968881],
    ],
    protanopia: [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
    tritanopia: [
      [1.255528, -0.076749, -0.178779],
      [-0.078411, 0.930809, 0.147602],
      [0.004733, 0.691367, 0.3039],
    ],
    acromatopsia: [
      [0.2126, 0.7152, 0.0722],
      [0.2126, 0.7152, 0.0722],
      [0.2126, 0.7152, 0.0722],
    ],
  };
  const COMUN = "rojo-verde";

  // Acá el color es parte del ejercicio, o es de los botones y no de la clase.
  const APARTE =
    ".ink-red, .ink-blue, .ink-green, .card-shape, .card-shape *, .lectura-boton";
  const REGLAS_APARTE = /\.(ink-(red|blue|green)|color-\d|card-shape|lectura-)/;
  const HOJAS_APARTE = /\/recursos\/clase\/(?!base\.css)/;

  // ── De RGB a OKLCH y al revés ──

  const lineal = (v) =>
    (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const curva = (v) =>
    255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

  function aOklab([r, g, b]) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  function aOklch(color) {
    const [claridad, x, y] = aOklab(color.map(lineal));
    return [claridad, Math.hypot(x, y), ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360];
  }

  function aRgb(claridad, intensidad, tono) {
    const x = intensidad * Math.cos((tono * Math.PI) / 180);
    const y = intensidad * Math.sin((tono * Math.PI) / 180);
    const l = (claridad + 0.3963377774 * x + 0.2158037573 * y) ** 3;
    const m = (claridad - 0.1055613458 * x - 0.0638541728 * y) ** 3;
    const s = (claridad - 0.0894841775 * x - 1.291485548 * y) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }

  // No todos los tonos existen igual de intensos en pantalla: se baja hasta que exista.
  function enPantalla(claridad, intensidad, tono) {
    let rgb;
    for (let c = intensidad; c >= 0; c -= 0.005) {
      rgb = aRgb(claridad, c, tono);
      if (rgb.every((v) => v > -0.002 && v < 1.002)) break;
    }
    return rgb.map((v) => Math.round(curva(Math.min(1, Math.max(0, v)))));
  }

  const distancia = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

  // ── Qué tonos usa la clase ──

  const GRIS = 0.012; // por debajo de esta intensidad se ve gris
  const leer = (texto) => {
    const n = texto.match(/[\d.]+/g)?.map(Number);
    if (!n || n.length < 3 || n[3] === 0) return null;
    return texto.startsWith("color(srgb")
      ? n.slice(0, 3).map((v) => v * 255)
      : n.slice(0, 3);
  };

  let tonos; // los tonos originales, del más usado al menos usado
  let usados; // y cada color, con lo que pinta (fondo, texto o trazo) y en qué filminas
  function mirarTonos(donde) {
    const pesos = new Map();
    usados = new Map();
    for (const nodo of donde.querySelectorAll("*")) {
      if (nodo.closest("script, style, aside.notes") || nodo.closest(APARTE)) continue;
      const estilo = getComputedStyle(nodo);
      const enDibujo = nodo instanceof SVGElement;
      const texto = [...nodo.childNodes].some(
        (hijo) => hijo.nodeType === 3 && hijo.data.trim(),
      );
      const vistos = [["fondo", estilo.backgroundColor]];
      if (texto) vistos.push(["texto", enDibujo ? estilo.fill : estilo.color]);
      else if (enDibujo) vistos.push(["fondo", estilo.fill], ["trazo", estilo.stroke]);
      for (const lado of ["top", "left", "bottom"])
        if (parseFloat(estilo.getPropertyValue(`border-${lado}-width`)) >= 2)
          vistos.push(["trazo", estilo.getPropertyValue(`border-${lado}-color`)]);
      const filmina = nodo.closest("section, .slide");
      for (const [pinta, escrito] of vistos) {
        const color = leer(escrito);
        if (!color) continue;
        if (!usados.has(pinta + escrito))
          usados.set(pinta + escrito, { color, pinta, filminas: new Set() });
        usados.get(pinta + escrito).filminas.add(filmina);
        const [, intensidad, tono] = aOklch(color);
        if (intensidad < 0.05) continue;
        pesos.set(tono, (pesos.get(tono) ?? 0) + intensidad);
      }
    }
    const grupos = [];
    for (const [tono, peso] of [...pesos].sort((a, b) => b[1] - a[1])) {
      const grupo = grupos.find((otro) => distancia(otro.tono, tono) < 27);
      if (grupo) grupo.peso += peso;
      else grupos.push({ tono, peso });
    }
    return grupos.sort((a, b) => b.peso - a.peso).map(({ tono }) => tono);
  }

  // ── Cambiar un color ──

  let tipo = null;
  let lista = []; // por cada tono de la clase, el que lo reemplaza: [tono, intensidad, aclara]

  const cercano = (tono) =>
    tonos.reduce((a, b) => (distancia(b, tono) < distancia(a, tono) ? b : a));

  function reemplazar([claridad, intensidad], [nuevo, fuerza, aclara]) {
    // Los extremos casi no se mueven: un fondo claro sigue claro y uno oscuro, oscuro.
    const margen = Math.min(
      1,
      Math.max(0, Math.min(claridad - 0.25, 0.92 - claridad) / 0.15),
    );
    const tope = Math.max(0.84, claridad);
    return enPantalla(
      Math.min(tope, Math.max(0.15, claridad + aclara * margen)),
      Math.min(fuerza, intensidad * (intensidad < 0.05 ? 1.2 : 1.7)),
      nuevo,
    );
  }

  // Un fondo rosa muy pálido casi no tiene color, pero al lado del blanco se nota.
  const esGris = ([claridad, intensidad]) => intensidad < (claridad > 0.9 ? 0.004 : GRIS);

  function convertir(color) {
    if (!tipo) return color;
    const visto = aOklch(color);
    if (esGris(visto)) return color;
    return reemplazar(visto, lista[tonos.indexOf(cercano(visto[2]))]);
  }

  // Cada tono, del más usado al menos usado, toma el color de la lista que menos se
  // confunde con los demás. Si hace falta, también se aclara o se oscurece.
  const PASOS = [0, 0.06, -0.06, 0.12, -0.12];
  const PARECIDOS = 0.065; // a menos de esta distancia, dos colores cuestan de distinguir
  const lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  function elegirColores() {
    const { colores, simula } = TIPOS[tipo];
    const comoSeVe = (color) => {
      const rgb = color.map(lineal);
      return simula.map((cual) =>
        aOklab(
          SIMULAR[cual].map((fila) =>
            Math.min(
              1,
              Math.max(
                0,
                fila.reduce((suma, v, i) => suma + v * rgb[i], 0),
              ),
            ),
          ),
        ),
      );
    };
    // Después se corrige el contraste: un texto termina bien oscuro sobre claro, o bien
    // claro sobre oscuro, y una línea un poco menos.
    const conContraste = (color, { pinta, visto }) => {
      if (pinta === "fondo") return color;
      const [claridad, intensidad, tono] = aOklch(color);
      const [oscuro, claro] = pinta === "texto" ? [0.54, 0.64] : [0.64, 0.5];
      const queda =
        visto[0] < 0.62 ? Math.min(oscuro, claridad) : Math.max(claro, claridad);
      return queda === claridad ? color : enPantalla(queda, intensidad, tono);
    };

    const grises = [];
    const grupos = tonos.map(() => []);
    for (const { color, pinta, filminas } of usados.values()) {
      const visto = aOklch(color);
      const uno = { pinta, filminas, visto, original: aOklab(color.map(lineal)) };
      if (esGris(visto))
        grises.push({ ...uno, queda: comoSeVe(conContraste(color, uno)) });
      else grupos[tonos.indexOf(cercano(visto[2]))].push(uno);
    }

    // Dos colores importan según en cuántas filminas están juntos, si ya eran distintos.
    const juntos = (uno, otro) =>
      uno.pinta === otro.pinta && lejos(uno.original, otro.original) > 0.13
        ? [...uno.filminas].filter((filmina) => otro.filminas.has(filmina)).length
        : 0;

    const puestos = grupos.map(() => []);
    const elegir = (grupo, i) => {
      const otros = [grises, ...puestos.filter((_, j) => j !== i)].flat();
      const pesos = grupo.map((uno) => otros.map((otro) => juntos(uno, otro)));
      // Del tercero en adelante se prefiere el que más se parece al original: lo que era
      // celeste sigue celeste. Y uno que no esté usado.
      const posibles =
        i < 2 && colores[i]
          ? [colores[i]]
          : [...colores].sort(
              (a, b) => distancia(a[0], tonos[i]) - distancia(b[0], tonos[i]),
            );
      let mejor;
      for (const [nuevo, fuerza] of posibles) {
        const repetido = lista.some(
          (otro, j) => j !== i && distancia(otro[0], nuevo) < 20,
        );
        for (const aclara of PASOS) {
          const color = [nuevo, fuerza, aclara];
          const quedan = grupo.map((uno) => ({
            ...uno,
            queda: comoSeVe(conContraste(reemplazar(uno.visto, color), uno)),
          }));
          let costo = repetido ? 0.5 : 0;
          quedan.forEach((uno, a) =>
            otros.forEach((otro, b) => {
              if (!pesos[a][b]) return;
              const cerca = Math.min(...uno.queda.map((v, k) => lejos(v, otro.queda[k])));
              costo += pesos[a][b] * Math.max(0, 1 - cerca / PARECIDOS);
            }),
          );
          if (!mejor || costo < mejor.costo - 0.01) mejor = { costo, color, quedan };
        }
      }
      lista[i] = mejor.color;
      puestos[i] = mejor.quedan;
    };
    // La segunda vuelta acomoda los primeros, que se eligieron sin conocer a los demás.
    lista = [];
    grupos.forEach(elegir);
    grupos.forEach(elegir);
  }

  const COLORES =
    /url\((?:"[^"]*"|'[^']*'|[^)]*)\)|#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)/gi;
  const muestra = document.createElement("i");
  const conocidos = new Map();
  function traducir(texto) {
    return texto.replace(COLORES, (escrito) => {
      if (/^url/i.test(escrito)) return escrito;
      if (!conocidos.has(escrito)) {
        muestra.style.color = "";
        muestra.style.color = escrito;
        const n = muestra.style.color.match(/[\d.]+/g)?.map(Number);
        let sale = escrito;
        if (n?.length >= 3) {
          const nuevo = convertir(n.slice(0, 3));
          if (nuevo.some((v, i) => v !== n[i]))
            sale =
              n.length > 3
                ? `rgba(${nuevo.join(", ")}, ${n[3]})`
                : `rgb(${nuevo.join(", ")})`;
        }
        conocidos.set(escrito, sale);
      }
      return conocidos.get(escrito);
    });
  }

  // ── Encender y apagar ──

  let vuelta = []; // cómo deshacer cada cambio

  // De a una propiedad: el texto entero de una regla pierde los "background: var(--color)".
  function pintarEstilo(estilo) {
    const vistas = new Set();
    for (const propiedad of [...estilo]) {
      // "border: 2px solid var(--color)" no deja leer border-top-color, pero sí border.
      let nombre = propiedad;
      while (!estilo.getPropertyValue(nombre) && nombre.includes("-"))
        nombre = nombre.slice(0, nombre.lastIndexOf("-"));
      const antes = estilo.getPropertyValue(nombre);
      if (!antes || vistas.has(nombre)) continue;
      vistas.add(nombre);
      const nuevo = traducir(antes);
      if (nuevo === antes) continue;
      const prioridad = estilo.getPropertyPriority(nombre);
      estilo.setProperty(nombre, nuevo, prioridad);
      vuelta.push(() => estilo.setProperty(nombre, antes, prioridad));
    }
  }

  function pintarReglas(reglas) {
    for (const regla of reglas) {
      if (regla.style && !REGLAS_APARTE.test(regla.selectorText ?? ""))
        pintarEstilo(regla.style);
      if (regla.cssRules) pintarReglas(regla.cssRules);
    }
  }

  function pintarNodos(donde) {
    for (const nodo of donde.querySelectorAll(
      "[style], [fill], [stroke], [stop-color]",
    )) {
      if (nodo.closest(APARTE)) continue;
      for (const nombre of ["fill", "stroke", "stop-color"]) {
        const antes = nodo.getAttribute(nombre);
        if (!antes) continue;
        const nuevo = traducir(antes);
        if (nuevo === antes) continue;
        nodo.setAttribute(nombre, nuevo);
        vuelta.push(() => nodo.setAttribute(nombre, antes));
      }
      const antes = nodo.getAttribute("style");
      if (!antes) continue;
      const nuevo = traducir(antes);
      if (nuevo === antes) continue;
      const propiedades = [...nodo.style].map((propiedad) => [
        propiedad,
        nodo.style.getPropertyValue(propiedad),
        nodo.style.getPropertyPriority(propiedad),
      ]);
      nodo.setAttribute("style", nuevo);
      const puesto = nodo.getAttribute("style");
      vuelta.push(() => {
        if (nodo.getAttribute("style") === puesto) nodo.setAttribute("style", antes);
        // La clase lo tocó mientras tanto: se reponen solo los colores.
        else
          for (const [propiedad, valor, prioridad] of propiedades)
            if (traducir(valor) !== valor)
              nodo.style.setProperty(propiedad, valor, prioridad);
      });
    }
  }

  function encender(cual, donde) {
    apagar();
    if (!cual) return;
    // Una sola vez por clase: si no, los colores podrían cambiar de lugar en el medio.
    if (!tonos?.length) tonos = mirarTonos(donde);
    if (!tonos.length) return;
    tipo = Object.hasOwn(TIPOS, cual) ? cual : COMUN;
    elegirColores();
    for (const hoja of document.styleSheets) {
      if (HOJAS_APARTE.test(hoja.href ?? "")) continue;
      let reglas;
      try {
        reglas = hoja.cssRules;
      } catch {
        continue; // las de otro sitio, como las tipografías, no se pueden leer
      }
      pintarReglas(reglas);
    }
    pintarNodos(donde);
  }

  function apagar() {
    for (const deshacer of vuelta.reverse()) deshacer();
    vuelta = [];
    tipo = null;
    conocidos.clear();
  }

  // ── El panel ──

  // Debajo de la casilla de daltonismo, para elegir el tipo.
  function agregarTipos(panel) {
    const grupo = document.createElement("div");
    grupo.className = "lectura-tipos";
    grupo.setAttribute("role", "radiogroup");
    grupo.setAttribute("aria-label", "Tipo de daltonismo");
    grupo.innerHTML = Object.entries(TIPOS)
      .map(
        ([valor, { nombre, detalle }]) => `
        <label class="lectura-extra">
          <input type="radio" name="tipo" value="${valor}">
          <strong>${nombre}</strong>
          <small>${detalle}</small>
        </label>`,
      )
      .join("");
    panel.querySelector("[name=daltonismo]").closest("label").after(grupo);
  }

  return { agregarTipos, apagar, convertir, encender };
})();

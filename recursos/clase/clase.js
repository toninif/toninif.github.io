// Motor común de todas las clases (reveal.js y sus herramientas).
// Cada clase lo carga al final del archivo. Las opciones se escriben en el <div class="reveal">:
//   data-pie="Texto del pie"      data-ancho="1280"      data-alto="720"
//   data-diagramas="neutral"      (opcional) tema de Mermaid, en lugar de los colores de la clase
//
// Atajos que resuelve por vos al escribir una filmina:
//   <img class="ampliable">                      la imagen se agranda al tocarla
//   <div class="callout callout-important">      recuadro con ícono (también note, tip, warning y caution)
//   <pre class="mermaid">                        diagrama escrito como texto (mermaid.js.org)
//   \( fórmula \)  y  \[ fórmula \]              fórmulas en LaTeX
//
// Las opciones para dislexia y daltonismo (el botón "Aa") están en lectura.js.

(() => {
  const CARPETA = new URL("reveal/", document.currentScript.src).href;
  const deck = document.querySelector(".reveal");

  const crear = (etiqueta, clase, contenido = []) => {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    nodo.append(...contenido);
    return nodo;
  };

  // ── Preparar las filminas ──

  for (const filmina of deck.querySelectorAll(".slides section")) {
    if (filmina.id !== "title-slide") filmina.classList.add("slide", "level2");
  }

  // Recuadros: agrega el ícono y separa el título, si lo hay.
  for (const recuadro of deck.querySelectorAll("div.callout")) {
    const titulo = recuadro.querySelector(":scope > .callout-title");
    const icono = crear("div", "callout-icon-container", [
      crear("i", "callout-icon"),
    ]);
    titulo?.remove();
    titulo?.prepend(icono);
    const contenido = crear("div", "callout-content", [...recuadro.childNodes]);
    if (titulo)
      recuadro.classList.add("callout-titled", "callout-style-default");
    else recuadro.classList.add("callout-style-simple");
    recuadro.append(crear("div", "callout-body", [titulo ?? icono, contenido]));
  }

  // Imágenes que se agrandan al tocarlas.
  const ampliables = [...deck.querySelectorAll("img.ampliable")];
  ampliables.forEach((imagen, i) => {
    const enlace = crear("a", "lightbox");
    enlace.href = imagen.dataset.src ?? imagen.getAttribute("src");
    enlace.dataset.gallery = `imagen-${i + 1}`;
    imagen.replaceWith(enlace);
    enlace.append(imagen);
  });

  // Pie de página.
  if (deck.dataset.pie) {
    const texto = crear("p", "", [deck.dataset.pie]);
    deck.append(crear("div", "footer footer-default", [texto]));
  }

  // Diagramas: marca los que hay que dibujar.
  const diagramas = [...deck.querySelectorAll("pre.mermaid")];
  for (const diagrama of diagramas) diagrama.classList.add("mermaid-js");

  // ── Cargar reveal.js y sus herramientas ──

  const cargar = (archivo) =>
    new Promise((listo, error) => {
      const script = document.createElement("script");
      script.src = CARPETA + archivo;
      script.async = false; // se descargan juntos y se ejecutan en este orden
      script.onload = listo;
      script.onerror = () => error(new Error(`No se pudo cargar ${archivo}`));
      document.head.append(script);
    });

  Promise.all(
    [
      "../lectura.js",
      "reveal.js",
      "pdfexport.js",
      "menu.js",
      "menu-herramientas.js",
      "chalkboard/plugin.js",
      "soporte.js",
      "notes.js",
      "search.js",
      "zoom.js",
      "math.js",
    ].map(cargar),
  ).then(iniciar);

  // Tecla, texto y acción de cada herramienta del menú lateral.
  const HERRAMIENTAS = [
    ["f", "Fullscreen", "fullscreen"],
    ["s", "Speaker View", "speakerMode"],
    ["o", "Slide Overview", "overview"],
    ["e", "PDF Export Mode", "togglePdfExport"],
    ["r", "Scroll View Mode", "toggleScrollView"],
    ["b", "Toggle Chalkboard", "toggleChalkboard"],
    ["c", "Toggle Notes Canvas", "toggleNotesCanvas"],
    ["d", "Download Drawings", "downloadDrawings"],
    ["?", "Keyboard Help", "keyboardHelp"],
  ];

  async function iniciar() {
    const items = HERRAMIENTAS.map(
      ([tecla, texto, accion], i) =>
        `<li class="slide-tool-item${i ? "" : " active"}" data-item="${i}"><a href="#" onclick="RevealMenuToolHandlers.${accion}(event)"><kbd>${tecla}</kbd> ${texto}</a></li>`,
    );

    await Lectura.antes();
    await Reveal.initialize({
      width: Number(deck.dataset.ancho ?? 1280),
      height: Number(deck.dataset.alto ?? 720),
      margin: 0.1,
      center: false,
      transition: "fade",
      backgroundTransition: "none",
      navigationMode: "linear",
      ...Lectura.configuracion(),

      controls: false,
      controlsAuto: true,
      controlsLayout: "edges",
      controlsTutorial: false,
      slideNumber: "c/t",
      hash: true,
      history: true,
      jumpToSlide: true,
      pdfSeparateFragments: false,
      previewLinksAuto: false,

      menu: {
        side: "left",
        useTextContentForMissingTitles: true,
        markers: false,
        loadIcons: false,
        openButton: true,
        custom: [
          {
            title: "Tools",
            icon: '<i class="fas fa-gear"></i>',
            content: `<ul class="slide-menu-items">${items.join("")}</ul>`,
          },
        ],
      },
      chalkboard: { buttons: true },
      math: {
        mathjax: "https://cdn.jsdelivr.net/npm/mathjax@2.7.9/MathJax.js",
        config: "TeX-AMS_HTML-full",
        tex2jax: {
          inlineMath: [["\\(", "\\)"]],
          displayMath: [["\\[", "\\]"]],
          balanceBraces: true,
          processEscapes: false,
          processRefs: true,
          processEnvironments: true,
          preview: "TeX",
          skipTags: ["script", "noscript", "style", "textarea", "pre", "code"],
          ignoreClass: "tex2jax_ignore",
          processClass: "tex2jax_process",
        },
      },
      plugins: [
        PdfExport,
        RevealMenu,
        RevealChalkboard,
        QuartoSupport,
        ...(/\\\(|\\\[/.test(deck.textContent) ? [RevealMath] : []),
        RevealNotes,
        RevealSearch,
        RevealZoom,
      ],
    });

    Lectura.iniciar();
    if (ampliables.length) activarAmpliables();
    if (diagramas.length) dibujarDiagramas();
  }

  // ── Imágenes ampliables (GLightbox) ──

  async function activarAmpliables() {
    const estilo = document.createElement("link");
    estilo.rel = "stylesheet";
    estilo.href = CARPETA + "glightbox.min.css";
    document.head.append(estilo);
    await cargar("glightbox.min.js");
    Lectura.galeria = GLightbox({
      selector: ".lightbox",
      openEffect: "zoom",
      closeEffect: "zoom",
      loop: false,
    });
  }

  // ── Diagramas (Mermaid) ──

  async function dibujarDiagramas() {
    await cargar("mermaid.min.js");
    await document.fonts?.ready;
    const tema = deck.dataset.diagramas;
    mermaid.initialize({
      startOnLoad: false,
      ...(tema ? { theme: tema } : { themeCSS: ESTILO_DIAGRAMAS }),
    });
    for (const [i, diagrama] of diagramas.entries()) {
      const { svg } = await mermaid.render(
        `diagrama-${i + 1}`,
        diagrama.textContent,
        diagrama,
      );
      const marco = crear("div", "diagrama");
      // Los párrafos vacíos dejan el mismo espacio que un párrafo de la clase.
      marco.innerHTML = `<p></p><div>${svg}</div><p></p>`;
      diagrama.replaceWith(marco);
    }
    Reveal.layout();
    Lectura.repasar();
  }

  // Colores y tipografía de los diagramas: usan las variables --mermaid-* de base.css.
  const ESTILO_DIAGRAMAS = `
    .label text { fill: var(--mermaid-fg-color) }
    .node circle, .node ellipse, .node path, .node polygon, .node rect {
      fill: var(--mermaid-node-bg-color);
      stroke: var(--mermaid-node-fg-color)
    }
    marker { fill: var(--mermaid-edge-color) !important }
    .edgeLabel .label rect { fill: #0000 }
    .label {
      color: var(--mermaid-label-fg-color);
      font-family: var(--mermaid-font-family);
      font-weight: var(--mermaid-font-weight)
    }
    .label foreignObject { line-height: normal; overflow: visible }
    .label div .edgeLabel { color: var(--mermaid-label-fg-color) }
    .edgeLabel, .edgeLabel rect, .label div .edgeLabel { background-color: var(--mermaid-label-bg-color) }
    .edgeLabel, .edgeLabel rect { fill: var(--mermaid-label-bg-color); color: var(--mermaid-edge-color) }
    .edgePath .path, .flowchart-link { stroke: var(--mermaid-edge-color) }
    .edgePath .arrowheadPath { fill: var(--mermaid-edge-color); stroke: none }
    .cluster rect { fill: var(--mermaid-fg-color--lightest); stroke: var(--mermaid-fg-color--lighter) }
    .cluster span {
      color: var(--mermaid-label-fg-color);
      font-family: var(--mermaid-font-family);
      font-weight: var(--mermaid-font-weight)
    }
    defs #flowchart-circleEnd, defs #flowchart-circleStart, defs #flowchart-crossEnd,
    defs #flowchart-crossStart, defs #flowchart-pointEnd, defs #flowchart-pointStart { stroke: none }
    .nodeLabel {
      color: var(--mermaid-label-fg-color);
      font-family: var(--mermaid-font-family);
      font-weight: var(--mermaid-font-weight)
    }`;
})();

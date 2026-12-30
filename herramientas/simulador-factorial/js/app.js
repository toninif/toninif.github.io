/* Pantalla del simulador: lee las opciones, pide los cálculos y arma cada solapa. */
(function () {
  'use strict';

  const C = window.Calculo;
  const $ = id => document.getElementById(id);
  const ALTA = 0.4; // desde acá una carga cuenta como alta
  const estado = { escenario: 'general', n: 500, k: 5, metodo: 'efa', solapa: 'correlaciones', semilla: 42, analisis: null };

  // ─── Textos y números ──────────────────────────────────────
  const numero = (x, d = 2) => (Math.abs(x) < 0.5 / 10 ** d ? 0 : x)
    .toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
  const PALABRAS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
  const cuantos = k => (k < PALABRAS.length ? PALABRAS[k] : String(k)) + (k === 1 ? ' factor' : ' factores');
  const lista = xs => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1]);
  const mayuscula = s => s[0].toUpperCase() + s.slice(1);
  const parte = () => (estado.metodo === 'pca' ? 'componente' : 'factor');

  // Verde para lo positivo, naranja para lo negativo, más oscuro cuanto más fuerte.
  function fondo(x) {
    const fuerza = Math.min(Math.abs(x), 0.9) / 0.9;
    const [r, g, b] = x >= 0 ? [45, 106, 79] : [154, 79, 18];
    const mezcla = c => Math.round(250 + (c - 250) * fuerza);
    const color = [r, g, b].map(mezcla);
    // Texto blanco o negro, el que mejor se lea sobre ese fondo.
    const [lr, lg, lb] = color.map(c => ((c / 255 + 0.055) / 1.055) ** 2.4);
    const luz = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    return `background:rgb(${color});color:${luz < 0.179 ? '#fff' : '#000'}`;
  }

  const solucion = () => estado.analisis.soluciones[estado.k - 1][estado.metodo];

  function mostrar(titular, detalle, figura) {
    $('titular').textContent = titular;
    $('detalle').textContent = detalle;
    $('figura').innerHTML = figura;
  }

  // ─── Solapa 1: correlaciones ───────────────────────────────
  function correlaciones() {
    const { R } = estado.analisis;
    const dentro = [], entre = [];
    R.forEach((f, i) => f.forEach((r, j) => {
      if (j < i) (C.PRUEBAS[i].area === C.PRUEBAS[j].area ? dentro : entre).push(r);
    }));
    const media = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
    const d = media(dentro), e = media(entre);
    const titular = d < 0.2 ? 'Las pruebas casi no se relacionan'
      : e < 0.1 ? 'Solo se relacionan las pruebas de la misma área'
        : 'Todas las pruebas se relacionan, y más las de la misma área';
    const filas = R.map((f, i) => `<tr class="${i % 3 ? '' : 'corte'}"><th scope="row">${C.PRUEBAS[i].nombre} · ${i + 1}</th>${
      f.map((r, j) => (j < i ? `<td style="${fondo(r)}">${numero(r)}</td>` : '<td></td>')).join('')}</tr>`).join('');
    mostrar(titular, `Correlación promedio dentro de un área: ${numero(d)}. Entre áreas distintas: ${numero(e)}.`,
      `<div class="desliza"><table class="correlaciones"><thead><tr><th></th>${R.map((_, j) => `<th scope="col" title="${C.PRUEBAS[j].nombre}">${j + 1}</th>`).join('')}</tr></thead><tbody>${filas}</tbody></table></div>`);
  }

  // ─── Solapa 2: cuántos factores ────────────────────────────
  function cuantosFactores() {
    const { valores, azar, sugeridos, hayRelacion, n } = estado.analisis;
    const techo = Math.ceil(valores[0]);
    const x = i => 52 + i * 47;
    const y = v => 270 - (v / techo) * 240;
    const linea = xs => xs.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v).toFixed(1)}`).join('');
    const marcas = Array.from({ length: techo + 1 }, (_, v) =>
      `<path d="M44 ${y(v)}H722" stroke="#e8dfc9"/><text x="34" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('');
    const puntos = valores.map((v, i) =>
      `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="${i < sugeridos && hayRelacion ? '#1a3d2b' : '#fff'}" stroke="#1a3d2b" stroke-width="2"><title>Factor ${i + 1}: ${numero(v)}. Al azar: ${numero(azar[i])}</title></circle><text x="${x(i)}" y="292" text-anchor="middle">${i + 1}</text>`).join('');
    let titular, detalle;
    if (!hayRelacion) {
      titular = 'No hay factores para buscar';
      detalle = 'Las pruebas no se relacionan entre sí. Los puntos quedan pegados a lo que daría el azar.';
    } else {
      titular = `${mayuscula(cuantos(sugeridos))} ${sugeridos === 1 ? 'supera' : 'superan'} lo que daría el azar`;
      detalle = sugeridos === 5
        ? 'Coincide con las cinco áreas con las que se inventaron los datos.'
        : `Los datos se inventaron con cinco áreas. Con ${n} personas, esta comparación no las distingue a todas.`;
    }
    const boton = hayRelacion && sugeridos <= C.MAXIMO_FACTORES && sugeridos !== estado.k
      ? `<button type="button" id="usar">Buscar ${cuantos(sugeridos)}</button>` : '';
    mostrar(titular, detalle, `<svg class="sedimentacion" viewBox="0 0 730 322" role="img" aria-label="Cuánto explica cada factor, comparado con datos al azar">
      ${marcas}<path d="${linea(azar)}" fill="none" stroke="#9a4f12" stroke-width="2" stroke-dasharray="6 5"/>
      <path d="${linea(valores)}" fill="none" stroke="#1a3d2b" stroke-width="2"/>${puntos}
      <text x="381" y="316" text-anchor="middle">Factor</text>
      <g transform="translate(430 34)"><path d="M0 0h34" stroke="#1a3d2b" stroke-width="2"/><circle cx="17" r="6" fill="#1a3d2b"/><text x="44" y="5">Cuánto explica cada factor</text>
      <path d="M0 26h34" stroke="#9a4f12" stroke-width="2" stroke-dasharray="6 5"/><text x="44" y="31">Lo que daría el azar</text></g></svg>${boton}`);
    if (boton) $('usar').addEventListener('click', () => { estado.k = sugeridos; dibujar(); $('panel').focus(); });
  }

  // ─── Solapa 3: cargas ──────────────────────────────────────
  // Qué pruebas junta un factor y si se parece a un área.
  function describir(cargas, j, corto) {
    const pruebas = C.PRUEBAS.filter((_, i) => Math.abs(cargas[i][j]) >= ALTA);
    const areas = [...new Set(pruebas.map(p => p.area))].map(a => (corto && C.AREAS[a].corto) || C.AREAS[a].nombre);
    let nombre;
    if (!pruebas.length) nombre = 'no junta pruebas';
    else if (pruebas.length === 1) nombre = 'una sola prueba';
    else if (areas.length === 1) nombre = '¿' + areas[0] + '?';
    else if (areas.length === C.AREAS.length) nombre = 'todas las áreas';
    else nombre = areas.length === 2 ? 'mezcla dos áreas' : 'mezcla ' + PALABRAS[areas.length] + ' áreas';
    return { pruebas: pruebas.map(p => p.nombre), areas, nombre };
  }

  function cargas() {
    const { cargas: L, inestable, varianza } = solucion();
    const factores = L[0].map((_, j) => describir(L, j, true));
    const P = parte();
    const mezclas = factores.filter(f => f.areas.length > 1);
    const pobres = factores.filter(f => f.pruebas.length < 2);
    const areasVistas = new Set(factores.flatMap(f => f.areas)).size;
    let titular;
    if (!estado.analisis.hayRelacion) titular = 'Las cargas altas son casualidad: con otra muestra cambian de lugar';
    else if (factores.length === 1) titular = mezclas.length && areasVistas === 5 ? `Un solo ${P} junta pruebas de todas las áreas` : `Un solo ${P} no alcanza para las cinco áreas`;
    else if (pobres.length) titular = `Sobran ${P === 'factor' ? 'factores' : 'componentes'}: hay ${pobres.length === 1 ? 'uno que casi no junta' : PALABRAS[pobres.length] + ' que casi no juntan'} pruebas`;
    else if (mezclas.length) titular = `Faltan ${P === 'factor' ? 'factores' : 'componentes'}: áreas distintas quedan juntas`;
    else if (areasVistas < 5) titular = `Con ${PALABRAS[factores.length]} ${P === 'factor' ? 'factores' : 'componentes'} quedan áreas afuera`;
    else titular = factores.length === 5 ? `Cada ${P} junta las pruebas de un área` : 'Un área quedó partida en dos';

    let detalle = 'El programa solo da números. El nombre se lo ponemos nosotros, mirando qué pruebas quedaron juntas.';
    if (estado.metodo === 'pca') {
      const altas = M => { const xs = M.flat().map(Math.abs).filter(x => x >= ALTA); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
      const pca = altas(L), efa = altas(estado.analisis.soluciones[estado.k - 1].efa.cargas);
      detalle = `Estos componentes resumen el ${numero(varianza * 100, 0)} % de los puntajes, incluido lo propio de cada prueba y el error.`;
      if (estado.analisis.hayRelacion && pca && efa && pca > efa) detalle += ` Por eso las cargas dan más altas que con factores comunes: ${numero(pca)} contra ${numero(efa)} en promedio.`;
    } else if (estado.analisis.hayRelacion && factores.length === 1 && areasVistas === 5) {
      detalle = 'Se parece a un factor general, pero mirá el ajuste: uno solo no alcanza para explicar por qué las pruebas de un área se parecen más entre sí.';
    } else if (inestable) detalle += ' Ojo: esta solución es inestable, una prueba quedó explicada casi por completo.';

    const cabeza = factores.map((f, j) => `<th scope="col">${mayuscula(P)} ${j + 1}<small>${estado.analisis.hayRelacion ? f.nombre : '–'}</small></th>`).join('');
    const filas = L.map((f, i) => `<tr class="${i % 3 ? '' : 'corte'}"><th scope="row">${C.PRUEBAS[i].nombre}</th>${
      f.map(x => `<td class="${Math.abs(x) >= ALTA ? 'alta' : ''}" style="${fondo(x)}">${numero(x)}</td>`).join('')}${
      i % 3 ? '' : `<td class="area" rowspan="3">${C.AREAS[C.PRUEBAS[i].area].nombre}</td>`}</tr>`).join('');
    mostrar(titular, detalle, `<div class="desliza"><table class="cargas"><thead><tr><th></th>${cabeza}<th class="area">Área de la prueba</th></tr></thead><tbody>${filas}</tbody></table></div>`);
  }

  // ─── Solapa 4: ajuste ──────────────────────────────────────
  const INDICES = {
    rmsea: { nombre: 'RMSEA', idea: 'Error del modelo. Cuanto más bajo, mejor.', techo: 0.25, bueno: 0.06, aceptable: 0.08, menosEsMejor: true, corte: 'Bueno: hasta 0,06' },
    tli: { nombre: 'TLI', idea: 'Mejora frente a no tener factores. Cuanto más alto, mejor.', techo: 1, bueno: 0.95, aceptable: 0.90, menosEsMejor: false, corte: 'Bueno: desde 0,95' }
  };

  function calificar(indice, valor) {
    const { bueno, aceptable, menosEsMejor } = INDICES[indice];
    const alcanza = limite => (menosEsMejor ? valor <= limite : valor >= limite);
    return alcanza(bueno) ? 'bueno' : alcanza(aceptable) ? 'aceptable' : 'malo';
  }

  function graficoAjuste(indice) {
    const { nombre, idea, techo, bueno, menosEsMejor, corte } = INDICES[indice];
    const valores = estado.analisis.soluciones.map(s => s.efa.ajuste[indice]);
    const y = v => 200 - (Math.max(0, Math.min(v, techo)) / techo) * 170;
    const x = i => 74 + i * 56;
    const actual = valores[estado.k - 1];
    const nota = calificar(indice, actual);
    const zona = menosEsMejor ? [y(bueno), 206 - y(bueno)] : [24, y(bueno) - 24];
    const marcas = (indice === 'rmsea' ? [0, 0.1, 0.2] : [0, 0.5, 1]).map(v =>
      `<path d="M46 ${y(v)}H380" stroke="#e8dfc9"/><text x="38" y="${y(v) + 5}" text-anchor="end">${numero(v, 1)}</text>`).join('');
    const puntos = valores.map((v, i) => {
      const elegido = i === estado.k - 1;
      return `<circle cx="${x(i)}" cy="${y(v)}" r="${elegido ? 9 : 5}" fill="${elegido ? '#1a3d2b' : '#fff'}" stroke="#1a3d2b" stroke-width="2"><title>${cuantos(i + 1)}: ${numero(v)}</title></circle><text x="${x(i)}" y="226" text-anchor="middle"${elegido ? ' font-weight="700"' : ''}>${i + 1}</text>`;
    }).join('');
    return `<div><h3>${nombre}</h3><p>${idea}</p>
      <p class="veredicto ${nota}">${{ bueno: '✓ ', aceptable: '≈ ', malo: '✗ ' }[nota]}${numero(actual)} · ajuste ${nota}</p>
      <svg viewBox="0 0 390 250" role="img" aria-label="${nombre} con uno a seis factores: ${valores.map(v => numero(v)).join(', ')}">
      <rect x="46" y="${zona[0]}" width="334" height="${zona[1]}" fill="#d5e5d3"/>${marcas}
      <text x="54" y="${y(bueno) + 18}">${corte}</text>
      <path d="${valores.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v).toFixed(1)}`).join('')}" fill="none" stroke="#1a3d2b" stroke-width="2"/>${puntos}
      <text x="214" y="246" text-anchor="middle">Factores buscados</text></svg></div>`;
  }

  function ajuste() {
    if (estado.metodo === 'pca') {
      mostrar('El PCA no tiene índices de ajuste', 'Resume los puntajes, no pone a prueba un modelo. Para ver el ajuste hay que buscar factores comunes.', botonEfa());
      return conectarEfa();
    }
    const { hayRelacion } = estado.analisis;
    const { rmsea, tli } = solucion().ajuste;
    if (!hayRelacion) {
      mostrar('Acá el ajuste no sirve para decidir',
        `El RMSEA da ${numero(rmsea)}, que parece perfecto. Pero las pruebas no se relacionan, así que no hay nada que explicar y cualquier modelo «ajusta».`,
        '<p>El TLI compara el modelo con no tener factores. Como acá no tener factores ya alcanza, el TLI pierde sentido.</p>');
      return;
    }
    const notas = [calificar('rmsea', rmsea), calificar('tli', tli)];
    const con = `Con ${cuantos(estado.k)}`;
    const titular = notas.every(n => n === 'bueno') ? `${con}, el modelo ajusta bien`
      : notas.includes('malo') ? `${con}, el modelo no ajusta bien` : `${con}, el ajuste es aceptable`;
    const primero = estado.analisis.soluciones.findIndex(s => calificar('rmsea', s.efa.ajuste.rmsea) === 'bueno' && calificar('tli', s.efa.ajuste.tli) === 'bueno') + 1;
    const detalle = primero === 0 ? 'Ninguna cantidad de factores ajusta bien en esta muestra.'
      : estado.k > primero ? `Ya ajustaba bien con ${cuantos(primero)}. Sumar más complica el modelo sin necesidad.`
        : estado.k === primero ? 'Es la menor cantidad de factores que ajusta bien en esta muestra.'
          : `Recién ajusta bien con ${cuantos(primero)}.`;
    mostrar(titular, detalle, `<div class="ajustes">${graficoAjuste('rmsea')}${graficoAjuste('tli')}</div>
      <p class="nota">Los cortes son orientativos. Los de «bueno» son los que propusieron Hu y Bentler (1999).</p>`);
  }

  // ─── Solapa 5: factor general ──────────────────────────────
  const botonEfa = () => '<button type="button" id="cambiar">Pasar a factores comunes</button>';
  function conectarEfa() {
    $('cambiar').addEventListener('click', () => {
      document.querySelector('[name="metodo"][value="efa"]').checked = true;
      estado.metodo = 'efa';
      dibujar();
      $('panel').focus();
    });
  }

  function general() {
    if (estado.metodo === 'pca') {
      mostrar('Para ver un factor general hacen falta factores comunes', 'Se busca en lo que comparten los factores entre sí.', botonEfa());
      return conectarEfa();
    }
    if (!estado.analisis.hayRelacion) {
      return mostrar('No aparece un factor general', 'Las pruebas no se relacionan entre sí. No hay áreas ni nada que compartan.', '');
    }
    const { cargas: L, jerarquia, inestable } = solucion();
    if (!jerarquia.posible) {
      return mostrar('Buscá tres factores o más', 'El factor general se ve en lo que comparten los factores entre sí. Con menos de tres no se puede estimar.', '');
    }
    const { hay, media, pesos } = jerarquia;
    const k = L[0].length;
    const alto = 60;
    const lineas = L[0].map((_, j) => `<line x1="0" y1="${k * alto / 2}" x2="100" y2="${(j + 0.5) * alto}" vector-effect="non-scaling-stroke" ${
      hay ? `stroke="#2d6a4f" stroke-width="${Math.max(1, Math.abs(pesos[j]) * 10).toFixed(1)}"` : 'stroke="#8b968f" stroke-width="1" stroke-dasharray="3 6"'}/>`).join('');
    const ramas = L[0].map((_, j) => {
      const f = describir(L, j);
      return `<div class="rama"><b>${hay ? numero(pesos[j]) : ''}</b><div><strong>Factor ${j + 1}</strong> ${f.nombre}<small>${f.pruebas.length > 5 ? f.pruebas.slice(0, 4).join(', ') + ` y ${f.pruebas.length - 4} más` : lista(f.pruebas)}</small></div></div>`;
    }).join('');
    mostrar(hay ? 'Aparece un factor general' : 'No aparece un factor general',
      hay ? `Los ${cuantos(k)} se relacionan entre sí: ${numero(media)} en promedio. Eso que comparten se resume en g. El número dice cuánto depende de g cada factor.`
        : `Hay áreas, pero casi no se relacionan entre sí: ${numero(media)} en promedio. No queda nada general para resumir.`,
      `<div class="arbol"><div class="g ${hay ? '' : 'ausente'}">g</div><svg viewBox="0 0 100 ${k * alto}" height="${k * alto}" preserveAspectRatio="none" aria-hidden="true">${lineas}</svg><div class="ramas" style="grid-auto-rows:${alto}px">${ramas}</div></div>
      ${hay ? `<p class="nota">${inestable ? 'Esta solución es inestable, tomala con cuidado. ' : ''}Que aparezca g no prueba qué es ni que sea la única explicación. Otros modelos pueden dar las mismas correlaciones.</p>` : ''}`);
  }

  // ─── Actualización ─────────────────────────────────────────
  const SOLAPAS = { correlaciones, cuantos: cuantosFactores, cargas, ajuste, general };

  function dibujar() {
    document.querySelectorAll('#numeros button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === estado.k)));
    document.querySelectorAll('[role="tab"]').forEach(b => {
      const activa = b.id === 'solapa-' + estado.solapa;
      b.setAttribute('aria-selected', String(activa));
      b.tabIndex = activa ? 0 : -1;
    });
    $('panel').setAttribute('aria-labelledby', 'solapa-' + estado.solapa);
    SOLAPAS[estado.solapa]();
  }

  function simular() {
    const R = C.correlaciones(C.simular(estado.escenario, estado.n, estado.semilla));
    estado.analisis = C.analizar(R, estado.n);
    dibujar();
  }

  // ─── Inicio ────────────────────────────────────────────────
  $('numeros').innerHTML = Array.from({ length: C.MAXIMO_FACTORES }, (_, i) => `<button type="button" aria-label="Buscar ${cuantos(i + 1)}">${i + 1}</button>`).join('');
  document.querySelectorAll('#numeros button').forEach((b, i) => b.addEventListener('click', () => { estado.k = i + 1; dibujar(); }));
  document.querySelectorAll('[name="escenario"]').forEach(o => o.addEventListener('change', () => { estado.escenario = o.value; simular(); }));
  document.querySelectorAll('[name="metodo"]').forEach(o => o.addEventListener('change', () => { estado.metodo = o.value; dibujar(); }));
  $('personas').addEventListener('change', e => { estado.n = Number(e.target.value); simular(); });
  $('otra').addEventListener('click', () => { estado.semilla = Math.floor(Math.random() * 1e9); simular(); });

  const solapas = [...document.querySelectorAll('[role="tab"]')];
  solapas.forEach((b, i) => {
    b.addEventListener('click', () => { estado.solapa = b.id.replace('solapa-', ''); dibujar(); });
    b.addEventListener('keydown', e => {
      const salto = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!salto) return;
      e.preventDefault();
      const otra = solapas[(i + salto + solapas.length) % solapas.length];
      otra.focus();
      otra.click();
    });
  });

  // Al recargar, el navegador puede conservar lo elegido: se toma de la página.
  estado.escenario = document.querySelector('[name="escenario"]:checked').value;
  estado.metodo = document.querySelector('[name="metodo"]:checked').value;
  estado.n = Number($('personas').value);
  $('aparte').hidden = window.self === window.top;
  simular();
})();

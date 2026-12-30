/* Cálculos del simulador factorial. No toca la página, así se puede probar aparte.
   Las matrices son arreglos de filas. */
(function (raiz, armar) {
  if (typeof module === 'object' && module.exports) module.exports = armar();
  else raiz.Calculo = armar();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ─── La batería inventada ──────────────────────────────────
  // Las cinco áreas son las de la clase. "peso" es cuánto depende cada
  // prueba de su área y "general" cuánto depende cada área del factor g.
  const AREAS = [
    { nombre: 'Razonamiento fluido', corto: 'Fluido', general: 0.75, pruebas: [['Analogías', 0.80], ['Completar formas', 0.84], ['Series de figuras', 0.78]] },
    { nombre: 'Razonamiento cuantitativo', corto: 'Cuantitativo', general: 0.70, pruebas: [['Operaciones', 0.82], ['Predecir valores', 0.80], ['Problemas', 0.78]] },
    { nombre: 'Conocimiento', general: 0.65, pruebas: [['Cultura general', 0.80], ['Definiciones', 0.86], ['Sinónimos', 0.80]] },
    { nombre: 'Visoespacial', general: 0.65, pruebas: [['Cubos', 0.82], ['Matrices', 0.78], ['Rotar figuras', 0.80]] },
    { nombre: 'Memoria de trabajo', corto: 'Memoria', general: 0.65, pruebas: [['Dígitos', 0.80], ['Aritmética', 0.78], ['Letras y números', 0.84]] }
  ];
  const PRUEBAS = AREAS.flatMap((area, a) => area.pruebas.map(([nombre, peso]) => ({ nombre, peso, area: a })));

  // ─── Azar con semilla ──────────────────────────────────────
  function crearAzar(semilla) {
    let s = semilla >>> 0;
    const uniforme = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return () => Math.sqrt(-2 * Math.log(1 - uniforme())) * Math.cos(2 * Math.PI * uniforme());
  }

  /* escenario: 'general' (áreas unidas por g), 'areas' (áreas sin relación
     entre sí) o 'azar' (pruebas sin ninguna relación). */
  function simular(escenario, n, semilla) {
    const normal = crearAzar(semilla);
    return Array.from({ length: n }, () => {
      const g = normal();
      const areas = AREAS.map(area => {
        const peso = escenario === 'general' ? area.general : 0;
        return peso * g + Math.sqrt(1 - peso * peso) * normal();
      });
      return PRUEBAS.map(prueba => {
        const peso = escenario === 'azar' ? 0 : prueba.peso;
        return peso * areas[prueba.area] + Math.sqrt(1 - peso * peso) * normal();
      });
    });
  }

  // ─── Álgebra ───────────────────────────────────────────────
  const identidad = p => Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => +(i === j)));
  const trasponer = A => A[0].map((_, j) => A.map(fila => fila[j]));
  const multiplicar = (A, B) => A.map(fila => B[0].map((_, j) => fila.reduce((s, x, k) => s + x * B[k][j], 0)));

  function correlaciones(datos) {
    const n = datos.length;
    const p = datos[0].length;
    const z = Array.from({ length: p }, (_, j) => {
      let media = 0;
      for (let i = 0; i < n; i++) media += datos[i][j] / n;
      const columna = new Float64Array(n);
      let suma = 0;
      for (let i = 0; i < n; i++) { columna[i] = datos[i][j] - media; suma += columna[i] ** 2; }
      const escala = Math.sqrt(suma);
      for (let i = 0; i < n; i++) columna[i] /= escala;
      return columna;
    });
    const R = identidad(p);
    for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) {
      let r = 0;
      for (let k = 0; k < n; k++) r += z[i][k] * z[j][k];
      R[i][j] = R[j][i] = r;
    }
    return R;
  }

  // Autovalores y autovectores de una matriz simétrica (Jacobi), de mayor a menor.
  function autovalores(M) {
    const p = M.length;
    const A = M.map(f => f.slice());
    const V = identidad(p);
    for (let vuelta = 0; vuelta < 100; vuelta++) {
      let fuera = 0;
      for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) fuera += A[i][j] ** 2;
      if (fuera < 1e-22) break;
      for (let i = 0; i < p - 1; i++) for (let j = i + 1; j < p; j++) {
        if (Math.abs(A[i][j]) < 1e-300) continue;
        const theta = (A[j][j] - A[i][i]) / (2 * A[i][j]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < p; k++) { const x = A[k][i], y = A[k][j]; A[k][i] = c * x - s * y; A[k][j] = s * x + c * y; }
        for (let k = 0; k < p; k++) { const x = A[i][k], y = A[j][k]; A[i][k] = c * x - s * y; A[j][k] = s * x + c * y; }
        for (let k = 0; k < p; k++) { const x = V[k][i], y = V[k][j]; V[k][i] = c * x - s * y; V[k][j] = s * x + c * y; }
      }
    }
    const orden = Array.from({ length: p }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
    return { valores: orden.map(i => A[i][i]), vectores: V.map(f => orden.map(i => f[i])) };
  }

  function invertir(M) {
    const p = M.length;
    const A = M.map((f, i) => [...f, ...identidad(p)[i]]);
    for (let c = 0; c < p; c++) {
      let mayor = c;
      for (let i = c + 1; i < p; i++) if (Math.abs(A[i][c]) > Math.abs(A[mayor][c])) mayor = i;
      [A[c], A[mayor]] = [A[mayor], A[c]];
      const d = A[c][c];
      for (let j = 0; j < 2 * p; j++) A[c][j] /= d;
      for (let i = 0; i < p; i++) if (i !== c) {
        const f = A[i][c];
        if (f) for (let j = 0; j < 2 * p; j++) A[i][j] -= f * A[c][j];
      }
    }
    return A.map(f => f.slice(p));
  }

  // ─── Componentes principales ───────────────────────────────
  function componentes(R, k) {
    const { valores, vectores } = autovalores(R);
    return vectores.map(f => f.slice(0, k).map((v, j) => v * Math.sqrt(Math.max(valores[j], 0))));
  }

  // ─── Factores comunes por máxima verosimilitud (Jöreskog) ──
  const UNICIDAD_MINIMA = 0.005;

  function factoresComunes(R, k) {
    // Con muchos factores puede quedarse en una solución intermedia: prueba dos comienzos.
    const soluciones = (k >= 4 ? [null, 0.5] : [null]).map(inicio => estimar(R, k, inicio));
    return soluciones.reduce((mejor, s) => (s.F < mejor.F - 1e-9 ? s : mejor));
  }

  function estimar(R, k, inicio) {
    const p = R.length;
    const aPsi = t => t.map(x => UNICIDAD_MINIMA + (1 - UNICIDAD_MINIMA) / (1 + Math.exp(-x)));

    function evaluar(t) {
      const psi = aPsi(t);
      const raiz = psi.map(Math.sqrt);
      const { valores, vectores } = autovalores(R.map((f, i) => f.map((r, j) => r / (raiz[i] * raiz[j]))));
      let F = 0;
      for (let j = k; j < p; j++) F += valores[j] - Math.log(Math.max(valores[j], 1e-12)) - 1;
      const cargas = vectores.map((f, i) => f.slice(0, k).map((v, j) => raiz[i] * v * Math.sqrt(Math.max(valores[j] - 1, 0))));
      const gradiente = psi.map((u, i) => {
        const h = cargas[i].reduce((s, x) => s + x * x, 0);
        const dPsi = (h + u - R[i][i]) / (u * u);
        return dPsi * (u - UNICIDAD_MINIMA) * (1 - u) / (1 - UNICIDAD_MINIMA);
      });
      return { F, cargas, psi, gradiente };
    }

    const inversa = invertir(R);
    let t = inversa.map((f, i) => {
      const u = inicio || Math.min(0.99, Math.max(0.02, (1 - 0.5 * k / p) / f[i]));
      return Math.log((u - UNICIDAD_MINIMA) / (1 - u));
    });
    let actual = evaluar(t);
    let H = identidad(p);
    for (let paso = 0; paso < 500; paso++) {
      if (Math.max(...actual.gradiente.map(Math.abs)) < 1e-7) break;
      let d = H.map(f => -f.reduce((s, h, j) => s + h * actual.gradiente[j], 0));
      let pendiente = d.reduce((s, x, i) => s + x * actual.gradiente[i], 0);
      if (pendiente >= 0) {
        H = identidad(p);
        d = actual.gradiente.map(g => -g);
        pendiente = -actual.gradiente.reduce((s, g) => s + g * g, 0);
      }
      let largo = Math.min(1, 4 / Math.max(...d.map(Math.abs)));
      let nuevo, tNuevo;
      for (let i = 0; i < 40; i++, largo /= 2) {
        tNuevo = t.map((x, j) => x + largo * d[j]);
        nuevo = evaluar(tNuevo);
        if (nuevo.F <= actual.F + 1e-4 * largo * pendiente) break;
      }
      if (!(nuevo.F <= actual.F)) break;
      const s = tNuevo.map((x, i) => x - t[i]);
      const y = nuevo.gradiente.map((g, i) => g - actual.gradiente[i]);
      const sy = s.reduce((a, x, i) => a + x * y[i], 0);
      if (sy > 1e-14) {
        const Hy = H.map(f => f.reduce((a, h, j) => a + h * y[j], 0));
        const yHy = y.reduce((a, x, i) => a + x * Hy[i], 0);
        H = H.map((f, i) => f.map((h, j) => h + (1 + yHy / sy) * s[i] * s[j] / sy - (Hy[i] * s[j] + s[i] * Hy[j]) / sy));
      }
      const mejora = actual.F - nuevo.F;
      t = tNuevo;
      actual = nuevo;
      if (mejora < 1e-13) break;
    }
    return { cargas: actual.cargas, unicidades: actual.psi, F: actual.F, inestable: actual.psi.some(u => u < 0.02) };
  }

  // ─── Rotación oblicua (oblimin directo, proyección de gradiente) ──
  // Permite que los factores se relacionen entre sí, que es lo que hace visible a g.
  function varimax(A) {
    const L = A.map(f => f.slice());
    const k = L[0].length;
    for (let vuelta = 0; vuelta < 200; vuelta++) {
      let giro = 0;
      for (let a = 0; a < k - 1; a++) for (let b = a + 1; b < k; b++) {
        let U = 0, V = 0, C = 0, D = 0;
        for (const f of L) {
          const u = f[a] ** 2 - f[b] ** 2, v = 2 * f[a] * f[b];
          U += u; V += v; C += u * u - v * v; D += 2 * u * v;
        }
        const angulo = Math.atan2(D - 2 * U * V / L.length, C - (U * U - V * V) / L.length) / 4;
        giro = Math.max(giro, Math.abs(angulo));
        const c = Math.cos(angulo), s = Math.sin(angulo);
        for (const f of L) [f[a], f[b]] = [c * f[a] + s * f[b], -s * f[a] + c * f[b]];
      }
      if (giro < 1e-9) break;
    }
    return L;
  }

  function oblimin(A) {
    const k = A[0].length;
    if (k === 1) return { cargas: A.map(f => f.slice()), relaciones: [[1]] };
    const inicio = varimax(A);
    const evaluar = T => {
      const Ti = invertir(T);
      const L = multiplicar(inicio, trasponer(Ti));
      const X = L.map(f => { const total = f.reduce((s, x) => s + x * x, 0); return f.map(x => total - x * x); });
      const f = L.reduce((s, fila, i) => s + fila.reduce((a, x, j) => a + x * x * X[i][j], 0), 0) / 4;
      const Gq = L.map((fila, i) => fila.map((x, j) => x * X[i][j]));
      const G = trasponer(multiplicar(multiplicar(trasponer(L), Gq), Ti)).map(fila => fila.map(x => -x));
      return { L, f, G };
    };
    let T = identidad(k);
    let actual = evaluar(T);
    let largo = 1;
    for (let paso = 0; paso < 2000; paso++) {
      const diag = T[0].map((_, j) => T.reduce((s, fila, i) => s + fila[j] * actual.G[i][j], 0));
      const Gp = actual.G.map((fila, i) => fila.map((x, j) => x - T[i][j] * diag[j]));
      const s2 = Gp.reduce((s, fila) => s + fila.reduce((a, x) => a + x * x, 0), 0);
      if (Math.sqrt(s2) < 1e-6) break;
      largo *= 2;
      let Tn, nuevo;
      for (let i = 0; i < 30; i++, largo /= 2) {
        const X = T.map((fila, a) => fila.map((x, b) => x - largo * Gp[a][b]));
        const norma = X[0].map((_, j) => Math.sqrt(X.reduce((s, fila) => s + fila[j] ** 2, 0)));
        Tn = X.map(fila => fila.map((x, j) => x / norma[j]));
        nuevo = evaluar(Tn);
        if (nuevo.f < actual.f - 0.5 * s2 * largo) break;
      }
      if (!(nuevo.f < actual.f)) break;
      T = Tn;
      actual = nuevo;
    }
    return { cargas: actual.L, relaciones: multiplicar(trasponer(T), T) };
  }

  // Ordena los factores según el área que más pesa y les da signo positivo.
  function ordenar({ cargas, relaciones }) {
    const k = cargas[0].length;
    const signo = cargas[0].map((_, j) => (cargas.reduce((s, f) => s + f[j], 0) < 0 ? -1 : 1));
    const pesoPorArea = cargas[0].map((_, j) => AREAS.map((_, a) =>
      cargas.reduce((s, f, i) => s + (PRUEBAS[i].area === a ? f[j] * signo[j] : 0), 0)));
    const principal = pesoPorArea.map(p => p.indexOf(Math.max(...p)));
    const orden = Array.from({ length: k }, (_, j) => j)
      .sort((a, b) => principal[a] - principal[b] || pesoPorArea[b][principal[b]] - pesoPorArea[a][principal[a]]);
    return {
      cargas: cargas.map(f => orden.map(j => f[j] * signo[j])),
      relaciones: orden.map(a => orden.map(b => relaciones[a][b] * signo[a] * signo[b]))
    };
  }

  // ─── Ajuste ────────────────────────────────────────────────
  // Probabilidad de un chi cuadrado mayor o igual (gamma incompleta).
  function colaChi2(x, gl) {
    if (x <= 0) return 1;
    const a = gl / 2, y = x / 2;
    const coef = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
    let base = a, tmp = a + 5.5;
    tmp -= (a + 0.5) * Math.log(tmp);
    const lnGamma = -tmp + Math.log(2.5066282746310005 * coef.reduce((s, c) => s + c / ++base, 1.000000000190015) / a);
    const factor = Math.exp(-y + a * Math.log(y) - lnGamma);
    if (y < a + 1) {
      let suma = 1 / a, termino = 1 / a;
      for (let i = 1; i < 1000; i++) { termino *= y / (a + i); suma += termino; if (termino < suma * 1e-14) break; }
      return Math.max(0, 1 - suma * factor);
    }
    let b = y + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a);
      b += 2;
      d = 1 / (an * d + b); c = b + an / c;
      const cambio = d * c;
      h *= cambio;
      if (Math.abs(cambio - 1) < 1e-14) break;
    }
    return factor * h;
  }

  // Sin factores: qué tan lejos están las pruebas de no tener relación (Bartlett).
  function sinFactores(R, n) {
    const p = R.length;
    const chi2 = -(n - 1 - (2 * p + 5) / 6) * autovalores(R).valores.reduce((s, v) => s + Math.log(v), 0);
    const gl = p * (p - 1) / 2;
    return { chi2, gl, p: colaChi2(chi2, gl) };
  }

  function ajuste(F, k, R, n) {
    const p = R.length;
    const gl = ((p - k) ** 2 - (p + k)) / 2;
    const chi2 = (n - 1 - (2 * p + 5) / 6 - 2 * k / 3) * F;
    const nulo = sinFactores(R, n);
    return {
      chi2, gl, p: colaChi2(chi2, gl),
      rmsea: Math.sqrt(Math.max(0, (chi2 - gl) / (gl * (n - 1)))),
      tli: (nulo.chi2 / nulo.gl - chi2 / gl) / (nulo.chi2 / nulo.gl - 1)
    };
  }

  // ─── Cuántos factores: comparación con datos al azar ───────
  const guardados = {};
  function autovaloresDelAzar(n) {
    if (!guardados[n]) {
      const muestras = Array.from({ length: 60 }, (_, i) => autovalores(correlaciones(simular('azar', n, 7919 * (i + 1)))).valores);
      guardados[n] = PRUEBAS.map((_, j) => muestras.map(m => m[j]).sort((a, b) => a - b)[56]); // percentil 95
    }
    return guardados[n];
  }

  function factoresSugeridos(valores, azar) {
    const corte = valores.findIndex((v, i) => v <= azar[i]);
    return corte === -1 ? valores.length : corte;
  }

  // ─── Factor general de segundo orden ───────────────────────
  // Hacen falta tres factores o más. Si casi no se relacionan, no hay nada general que estimar.
  const RELACION_MINIMA = 0.15;
  function jerarquia(relaciones) {
    const k = relaciones.length;
    if (k < 3) return { posible: false };
    let suma = 0;
    for (let i = 0; i < k; i++) for (let j = 0; j < i; j++) suma += relaciones[i][j];
    const media = suma / (k * (k - 1) / 2);
    if (media < RELACION_MINIMA) return { posible: true, hay: false, media };
    const { cargas } = factoresComunes(relaciones, 1);
    const signo = cargas.reduce((s, f) => s + f[0], 0) < 0 ? -1 : 1;
    return { posible: true, hay: true, media, pesos: cargas.map(f => f[0] * signo) };
  }

  // ─── Todo junto ────────────────────────────────────────────
  const MAXIMO_FACTORES = 6;
  function analizar(R, n) {
    const nulo = sinFactores(R, n);
    const { valores } = autovalores(R);
    const azar = autovaloresDelAzar(n);
    const soluciones = Array.from({ length: MAXIMO_FACTORES }, (_, i) => {
      const comunes = factoresComunes(R, i + 1);
      const efa = ordenar(oblimin(comunes.cargas));
      return {
        efa: { ...efa, inestable: comunes.inestable, ajuste: ajuste(comunes.F, i + 1, R, n), jerarquia: jerarquia(efa.relaciones) },
        pca: { ...ordenar(oblimin(componentes(R, i + 1))), varianza: valores.slice(0, i + 1).reduce((a, b) => a + b, 0) / valores.length }
      };
    });
    return { R, n, valores, azar, sugeridos: factoresSugeridos(valores, azar), hayRelacion: nulo.p < 0.01, nulo, soluciones };
  }

  return {
    AREAS, PRUEBAS, MAXIMO_FACTORES, crearAzar, simular, correlaciones, autovalores, invertir, componentes,
    factoresComunes, varimax, oblimin, ordenar, colaChi2, sinFactores, ajuste, jerarquia, analizar
  };
});

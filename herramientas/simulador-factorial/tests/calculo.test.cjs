const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calculo.js');

const analizar = (escenario, n, semilla) => C.analizar(C.correlaciones(C.simular(escenario, n, semilla)), n);
const SEMILLAS = Array.from({ length: 20 }, (_, i) => 100 + i);

test('con algo general en común, aparece g en todas las muestras de 500', () => {
  for (const s of SEMILLAS) {
    const { soluciones, hayRelacion } = analizar('general', 500, s);
    const g = soluciones[4].efa.jerarquia;
    assert.ok(hayRelacion);
    assert.equal(g.hay, true);
    assert.ok(g.pesos.every(p => p > 0.35), `pesos ${g.pesos}`);
  }
});

test('con áreas separadas hay cinco factores, pero no g', () => {
  for (const s of SEMILLAS) {
    const a = analizar('areas', 500, s);
    assert.equal(a.sugeridos, 5);
    assert.equal(a.soluciones[4].efa.jerarquia.hay, false);
  }
});

test('con cinco factores, cada uno junta las tres pruebas de un área', () => {
  for (const escenario of ['general', 'areas']) for (const s of SEMILLAS) {
    const { cargas } = analizar(escenario, 500, s).soluciones[4].efa;
    cargas.forEach((fila, i) => fila.forEach((x, j) =>
      assert.equal(Math.abs(x) >= 0.4, C.PRUEBAS[i].area === j, `${escenario} ${s} prueba ${i} factor ${j}: ${x}`)));
  }
});

test('sin relación entre pruebas, casi nunca detecta relación', () => {
  const falsas = SEMILLAS.filter(s => analizar('azar', 500, s).hayRelacion).length;
  assert.ok(falsas <= 2, `${falsas} de 20`);
});

test('con pocos factores ajusta mal y con cinco ajusta bien', () => {
  for (const s of SEMILLAS) {
    const { soluciones } = analizar('general', 500, s);
    assert.ok(soluciones[0].efa.ajuste.rmsea > 0.10);
    assert.ok(soluciones[0].efa.ajuste.tli < 0.90);
    assert.ok(soluciones[4].efa.ajuste.rmsea < 0.06);
    assert.ok(soluciones[4].efa.ajuste.tli > 0.95);
  }
});

test('PCA y factores comunes dan resultados distintos, con cargas más altas en PCA', () => {
  const { pca, efa } = analizar('general', 500, 42).soluciones[4];
  const media = L => L.reduce((s, f) => s + Math.max(...f), 0) / L.length;
  assert.ok(media(pca.cargas) > media(efa.cargas) + 0.03);
});

test('la solución reproduce las correlaciones que la originaron', () => {
  const R = C.correlaciones(C.simular('general', 1000, 5));
  const { cargas, relaciones } = C.analizar(R, 1000).soluciones[4].efa;
  R.forEach((f, i) => f.forEach((r, j) => {
    if (i === j) return;
    let hecho = 0;
    relaciones.forEach((g, a) => g.forEach((phi, b) => { hecho += cargas[i][a] * phi * cargas[j][b]; }));
    assert.ok(Math.abs(hecho - r) < 0.06, `${i},${j}: ${hecho} y ${r}`);
  }));
});

test('la probabilidad de chi cuadrado coincide con las tablas', () => {
  assert.ok(Math.abs(C.colaChi2(18.307, 10) - 0.05) < 1e-4);
  assert.ok(Math.abs(C.colaChi2(124.342, 100) - 0.05) < 1e-4);
});

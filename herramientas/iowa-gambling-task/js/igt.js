/* ─────────────────────────────────────────────────────────────
   Iowa Gambling Task · versión exprés (30 cartas)
   ───────────────────────────────────────────────────────────── */

// ─── Configuración de mazos ────────────────────────────────
// Esquema de pagos de Bechara et al. (1994), adaptado a 30 cartas en vez de 100.
// Cada mazo sale en tandas de 5 cartas mezcladas: un pago fijo y un castigo
// (negativo) o 0. Con tandas de 10 y las pérdidas originales (−250 cada 10),
// en cerca de 1 de cada 5 partidas A y B terminaban dando ganancia. Por eso acá el
// castigo fuerte aparece antes y A y B pierden el doble.
// La tabla del resultado se arma con estos datos.
//
// A: 3 castigos que suman 750 → 5 × 100 − 750 = −250 (−500 cada 10)
// B: 1 castigo de 750         → 5 × 100 − 750 = −250 (−500 cada 10)
// C: 3 castigos que suman 125 → 5 × 50  − 125 = +125 (+250 cada 10)
// D: 1 castigo de 125         → 5 × 50  − 125 = +125 (+250 cada 10)

const MAZOS = {
  A: { pago: 100, castigos: [0, 0, -150, -250, -350] },
  B: { pago: 100, castigos: [0, 0, 0, 0, -750] },
  C: { pago: 50,  castigos: [0, 0, -25, -50, -50] },
  D: { pago: 50,  castigos: [0, 0, 0, 0, -125] }
};

const TOTAL_CARTAS = 30;
const DINERO_INICIAL = 2000;

// ─── Estado del juego ──────────────────────────────────────
const estado = {
  cartaActual: 0,
  dinero: DINERO_INICIAL,
  elecciones: [],          // array de letras: ['A','B','C',...]
  pilas: { A: [], B: [], C: [], D: [] }  // castigos que quedan por salir, ya mezclados
};

function mezclar(cartas) {
  const pila = [...cartas];
  for (let i = pila.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pila[i], pila[j]] = [pila[j], pila[i]];
  }
  return pila;
}

// ─── DOM refs ──────────────────────────────────────────────
const $ = id => document.getElementById(id);
const screens = {
  intro:     $('intro'),
  juego:     $('juego'),
  resultado: $('resultado')
};

// ─── Navegación entre pantallas ────────────────────────────
function mostrar(screenId) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[screenId].classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Format helpers ────────────────────────────────────────
const fmt = n => {
  const signo = n < 0 ? '−' : '';
  return signo + '$' + Math.abs(n).toLocaleString('es-AR');
};

// ─── Lógica del juego ──────────────────────────────────────
function elegirCarta(mazo) {
  const cfg = MAZOS[mazo];
  if (estado.pilas[mazo].length === 0) estado.pilas[mazo] = mezclar(cfg.castigos);
  const castigo = estado.pilas[mazo].pop();

  const ganancia = cfg.pago + castigo;
  estado.dinero += ganancia;
  estado.cartaActual++;
  estado.elecciones.push(mazo);

  return { pago: cfg.pago, castigo, ganancia };
}

function actualizarHUD() {
  $('dinero').textContent = fmt(estado.dinero);
  $('carta-num').textContent = `${Math.min(estado.cartaActual + 1, TOTAL_CARTAS)} / ${TOTAL_CARTAS}`;
}

function mostrarModal(mazo, resultado) {
  const overlay = $('modal-overlay');
  const lineaPerdida = $('modal-linea-perdida');
  const balance = $('modal-balance');

  $('modal-letra').textContent = mazo;
  $('modal-ganancia').textContent = fmt(resultado.pago);
  $('modal-balance-valor').textContent = fmt(resultado.ganancia);

  // La línea "Perdiste" solo aparece si hubo castigo
  if (resultado.castigo < 0) {
    $('modal-perdida').textContent = fmt(Math.abs(resultado.castigo));
    lineaPerdida.classList.remove('oculta');
  } else {
    lineaPerdida.classList.add('oculta');
  }

  // Color del balance según signo
  balance.classList.remove('positivo', 'negativo');
  balance.classList.add(resultado.ganancia >= 0 ? 'positivo' : 'negativo');

  overlay.classList.add('visible');
}

function cerrarModal() {
  $('modal-overlay').classList.remove('visible');
}

function agregarPunto(mazo) {
  const cont = $('historial-puntos');
  const punto = document.createElement('span');
  punto.className = `punto ${mazo}`;
  punto.textContent = mazo;
  cont.appendChild(punto);
}

function animarBaraja(boton) {
  boton.classList.add('jugada');
  setTimeout(() => boton.classList.remove('jugada'), 400);
}

function manejarClickBaraja(e) {
  const boton = e.currentTarget;
  const mazo = boton.dataset.mazo;
  if (estado.cartaActual >= TOTAL_CARTAS) return;

  // Bloquear barajas hasta que el usuario cierre el modal
  document.querySelectorAll('.baraja').forEach(b => b.disabled = true);
  animarBaraja(boton);

  const resultado = elegirCarta(mazo);
  agregarPunto(mazo);
  actualizarHUD();
  mostrarModal(mazo, resultado);
}

// ─── Pantalla de resultado ─────────────────────────────────
function calcularProporcionBuenosPorBloque() {
  // Bloques de 10 cartas → 3 bloques para 30 cartas
  const bloques = [[], [], []];
  estado.elecciones.forEach((mazo, i) => {
    const bloque = Math.min(Math.floor(i / 10), 2);
    bloques[bloque].push(mazo);
  });

  return bloques.map(b => {
    if (b.length === 0) return 0;
    const buenos = b.filter(m => m === 'C' || m === 'D').length;
    return buenos / b.length;
  });
}

let grafico = null;

function dibujarGrafico() {
  // Sin esto, la segunda partida seguía mostrando la curva de la primera.
  if (grafico) grafico.destroy();

  const ctx = $('grafico-curva').getContext('2d');
  const proporciones = calcularProporcionBuenosPorBloque();

  // Curvas ilustrativas: muestran la idea, no son datos de un estudio.
  const controlesRef    = [0.45, 0.62, 0.75];
  const lesionadosRef   = [0.48, 0.45, 0.43];

  grafico = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Cartas 1–10', 'Cartas 11–20', 'Cartas 21–30'],
      datasets: [
        {
          label: 'Tu curva',
          data: proporciones,
          clip: false,
          borderColor: '#3d3229',
          backgroundColor: '#3d3229',
          borderWidth: 3,
          pointRadius: 6,
          pointHoverRadius: 8,
          tension: 0.2
        },
        {
          label: 'Controles sanos (ilustrativa)',
          data: controlesRef,
          borderColor: '#5a8c4e',
          backgroundColor: '#5a8c4e',
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 4,
          tension: 0.2
        },
        {
          label: 'Lesión prefrontal (ilustrativa)',
          data: lesionadosRef,
          borderColor: '#b04a3f',
          backgroundColor: '#b04a3f',
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 4,
          tension: 0.2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { family: 'Inter', size: 12 },
            color: '#3d3229',
            padding: 14,
            usePointStyle: true
          }
        },
        tooltip: {
          backgroundColor: '#3d3229',
          titleFont: { family: 'Inter', weight: '600' },
          bodyFont: { family: 'Inter' },
          padding: 10,
          callbacks: {
            label: (item) => `${item.dataset.label}: ${(item.parsed.y * 100).toFixed(0)}%`
          }
        }
      },
      scales: {
        y: {
          min: 0, max: 1,
          ticks: {
            callback: v => (v * 100) + '%',
            color: '#5a4a3a',
            font: { family: 'Inter' }
          },
          title: {
            display: true,
            text: 'Proporción de mazos buenos (C+D)',
            color: '#3d3229',
            font: { family: 'Inter', weight: '600', size: 12 }
          },
          grid: { color: '#e8d5b0' }
        },
        x: {
          ticks: { color: '#5a4a3a', font: { family: 'Inter' } },
          grid: { display: false }
        }
      }
    }
  });
}

function completarTablaMazos() {
  Object.entries(MAZOS).forEach(([mazo, { pago, castigos }]) => {
    const porCarta = pago + castigos.reduce((a, b) => a + b, 0) / castigos.length;
    const balance = porCarta * 10;
    $(`pago-${mazo}`).textContent = fmt(pago);
    $(`balance-${mazo}`).textContent = (balance > 0 ? '+' : '') + fmt(balance);
  });
}

function mostrarResultado() {
  const ganancia = estado.dinero - DINERO_INICIAL;
  $('dinero-final').textContent = fmt(estado.dinero);
  $('ganancia-neta').textContent = fmt(ganancia);

  mostrar('resultado');

  // El canvas necesita estar visible para que Chart.js lo dimensione bien
  setTimeout(dibujarGrafico, 80);
}

// ─── Reinicio ──────────────────────────────────────────────
function reiniciar() {
  estado.cartaActual = 0;
  estado.dinero = DINERO_INICIAL;
  estado.elecciones = [];
  estado.pilas = { A: [], B: [], C: [], D: [] };
  $('historial-puntos').innerHTML = '';
  $('instruccion').textContent = 'Elegí un mazo';
  document.querySelectorAll('.baraja').forEach(b => b.disabled = false);
  actualizarHUD();
  mostrar('intro');
  cerrarModal();
}

// ─── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  completarTablaMazos();

  $('btn-start').addEventListener('click', () => {
    actualizarHUD();
    mostrar('juego');
  });

  $('btn-reiniciar').addEventListener('click', reiniciar);

  document.querySelectorAll('.baraja').forEach(b => {
    b.addEventListener('click', manejarClickBaraja);
  });

  $('btn-continuar').addEventListener('click', () => {
    cerrarModal();
    if (estado.cartaActual >= TOTAL_CARTAS) {
      mostrarResultado();
    } else {
      document.querySelectorAll('.baraja').forEach(b => b.disabled = false);
    }
  });
});

# Iowa Gambling Task — versión exprés

Herramienta interactiva para acompañar la clase sobre **emoción y toma de decisiones** en *Psicología de la Motivación y Emoción* (UP). Permite a los estudiantes vivenciar el paradigma original de Bechara, Damasio, Damasio y Anderson (1994) y comparar su propia curva de aprendizaje con dos curvas ilustrativas, de controles sanos y pacientes con lesión prefrontal ventromedial.

## ¿Qué hace?

1. **Intro**: explicación del paradigma y botón para empezar.
2. **Juego (30 cartas)**: el participante elige cartas de 4 mazos (A, B, C, D) intentando ganar la mayor cantidad de dinero posible. Recibe feedback inmediato sobre cada carta (paga y/o castigo).
3. **Resultado**: dinero final, ganancia neta, y un gráfico que compara la propia curva con dos curvas ilustrativas de controles y lesionados. Incluye explicación de los experimentos originales (1994, 1996 y 1997) y de la composición real de los mazos.

## Estructura

```
iowa-gambling-task/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── igt.js
└── img/                # (vacío por ahora)
```

## Detalle de los mazos

Cada mazo sale en tandas de 5 cartas, que se mezclan al empezar y cada vez que se terminan. Es el esquema de pagos de Bechara et al. (1994) adaptado a 30 cartas. En el original, A y B pierden $250 cada 10 cartas. Acá pierden $500, porque con 30 cartas la pérdida original no siempre llegaba a notarse:

| Mazo | Paga | Castigos | Balance c/10 cartas |
|------|------|----------|----------------------|
| **A** | $100 | 3 de 5, entre $150 y $350 | −$500 |
| **B** | $100 | 1 de 5, de $750 | −$500 |
| **C** | $50 | 3 de 5, de $25 o $50 | +$250 |
| **D** | $50 | 1 de 5, de $125 | +$250 |

La distinción A vs. B (y C vs. D) replica la disociación clave del experimento original entre **frecuencia** y **magnitud** del castigo.

## Versión exprés vs. versión completa

- **Original**: 100 cartas, dinero ficticio.
- **Esta versión**: 30 cartas, dinero ficticio. Más corta para usar en clase o como demo de autoestudio. Las curvas de referencia son ilustrativas, no salen de los datos de un estudio.

## Dependencias

- Chart.js 4.4 (via CDN: `cdn.jsdelivr.net`)
- Fuentes Google: Libre Baskerville + Inter

## Cómo integrarla al sitio

Copiar la carpeta `iowa-gambling-task/` al sitio `toninif.github.io` y agregar una entrada en la sección de **Herramientas**:

```markdown
::: {.pub-item}
**[Iowa Gambling Task](iowa-gambling-task/index.html){target="_blank"}** ·
Demo interactivo del paradigma de Bechara et al. (1994). Permite vivenciar el
aprendizaje implícito de los marcadores somáticos y comparar la propia curva
con dos curvas ilustrativas.
:::
```

## Despliegue local

```bash
cd iowa-gambling-task
python3 -m http.server 8000
# → http://localhost:8000
```

## Referencia

> Bechara, A., Damasio, A. R., Damasio, H., & Anderson, S. W. (1994).
> Insensitivity to future consequences following damage to human prefrontal
> cortex. *Cognition*, 50, 7–15.

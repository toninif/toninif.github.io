# Simulador de análisis factorial

Herramienta para la clase 8 de Psicología General, en la filmina «¿Y si fueran otros factores?». Reemplaza la aplicación hecha en Shiny. Anda en el navegador, sin R ni servidor.

## Qué muestra

La computadora inventa los puntajes de 15 pruebas, tres por cada área de la clase (razonamiento fluido, razonamiento cuantitativo, conocimiento, visoespacial y memoria de trabajo). Se elige cómo son los datos:

- **Comparten algo general:** las cinco áreas dependen de un factor común, así que aparece g.
- **Áreas separadas:** hay cinco áreas, pero no se relacionan entre sí. No aparece g.
- **Sin ninguna relación:** no hay áreas ni factor general.

Después se decide cuántos factores buscar y se recorren las solapas: correlaciones, cuántos factores, qué junta cada uno, ajuste y factor general.

## Cómo calcula

- **Factores comunes (EFA):** máxima verosimilitud con rotación oblimin.
- **Componentes (PCA):** componentes principales con la misma rotación.
- **Cuántos factores:** compara los autovalores con el percentil 95 de 60 muestras al azar (análisis paralelo).
- **Ajuste:** RMSEA y TLI a partir del chi cuadrado con la corrección de Bartlett. Los cortes de «bueno» (0,06 y 0,95) son los de Hu y Bentler (1999).
- **Factor general:** factor de segundo orden sobre las relaciones entre los factores. Si la relación promedio no llega a 0,15, se informa que no aparece.

Los pesos con los que se inventan los datos están al principio de `js/calculo.js`. Son elegidos para la clase, no salen de un test real.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `js/calculo.js` | Simulación y cálculos |
| `js/app.js` | Textos, tablas y gráficos de la pantalla |
| `tests/calculo.test.cjs` | Pruebas: `node --test herramientas/simulador-factorial/tests/calculo.test.cjs` |

## Referencia

Hu, L., & Bentler, P. M. (1999). Cutoff criteria for fit indexes in covariance structure analysis: Conventional criteria versus new alternatives. *Structural Equation Modeling*, 6(1), 1–55.

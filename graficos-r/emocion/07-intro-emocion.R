# Gráficos de presentaciones/emocion/07-intro-emocion.html

library(ggplot2)
library(dplyr)

set.seed(42)

niveles_hora <- c("6 a.m.", "9 a.m.", "Mediodía", "3 p.m.",
                  "6 p.m.", "9 p.m.", "Medianoche", "3 a.m.")

# Patrones base (Watson, Clark & Tellegen, 1988)
ap_base <- c(19.5, 22.6, 26.3, 27.1, 27.0, 26.6, 22.8, 20.6)
an_base <- c(17.3, 16.4, 15.9, 16.0, 15.8, 16.0, 16.1, 16.7)

datos <- data.frame(
  hora = factor(rep(niveles_hora, 4), levels = niveles_hora),
  estudio = rep(c("Estudio I", "Estudio II"), each = 8, times = 2),
  afecto = rep(c("Afecto positivo", "Afecto negativo"), each = 16),
  puntuacion = c(
    ap_base + rnorm(8, 0, 0.3),
    ap_base - 0.6 + rnorm(8, 0, 0.3),
    an_base + rnorm(8, 0, 0.15),
    an_base - 0.1 + rnorm(8, 0, 0.15)
  )
)

grafico <- ggplot(datos, aes(x = hora, y = puntuacion,
                  color = afecto, linetype = estudio, group = interaction(afecto, estudio))) +
  geom_line(linewidth = 0.9) +
  geom_point(size = 2.4) +
  scale_color_manual(values = c("Afecto positivo" = "#c9a96e",
                                "Afecto negativo" = "#3d3229")) +
  scale_y_continuous(limits = c(14, 30), breaks = seq(14, 30, 2)) +
  labs(x = NULL, y = "Puntuación PANAS",
       color = NULL, linetype = NULL) +
  theme_minimal(base_family = "sans", base_size = 13) +
  theme(
    legend.position = "right",
    legend.box = "vertical",
    legend.spacing.y = unit(0.1, "cm"),
    panel.grid.minor = element_blank(),
    panel.grid.major.x = element_blank(),
    axis.text.x = element_text(size = 11),
    axis.title.y = element_text(margin = margin(r = 10))
  )

ggsave("presentaciones/emocion/img/graficos/07-afecto-por-hora.png", grafico,
       width = 9, height = 4.2, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
grafico_daltonismo <- ggplot(datos, aes(x = hora, y = puntuacion, color = afecto,
                  shape = afecto, linetype = estudio, group = interaction(afecto, estudio))) +
  geom_line(linewidth = 1) +
  geom_point(size = 3) +
  annotate("text", x = 4.5, y = 28.8, label = "Afecto positivo", size = 4.6, fontface = "bold") +
  annotate("text", x = 4.5, y = 17.6, label = "Afecto negativo", size = 4.6, fontface = "bold") +
  scale_color_manual(values = c("Afecto positivo" = "#a8661a",
                                "Afecto negativo" = "#3d3229")) +
  scale_shape_manual(values = c("Afecto positivo" = 16, "Afecto negativo" = 17)) +
  scale_y_continuous(limits = c(14, 30), breaks = seq(14, 30, 2)) +
  labs(x = NULL, y = "Puntuación PANAS",
       color = NULL, shape = NULL, linetype = NULL) +
  theme_minimal(base_family = "sans", base_size = 13) +
  theme(
    legend.position = "right",
    legend.box = "vertical",
    legend.key.width = unit(1.3, "cm"),
    panel.grid.minor = element_blank(),
    panel.grid.major.x = element_blank(),
    axis.text = element_text(color = "#1f1f1f"),
    axis.title.y = element_text(margin = margin(r = 10))
  )

ggsave("presentaciones/emocion/img/graficos/07-afecto-por-hora-daltonismo.png",
       grafico_daltonismo, width = 9, height = 4.2, dpi = 192, device = png, bg = "white")

library(tidyr)

datos <- tibble(
  edad = c(23,19,24,19,23,22,22,38,22,21,23,43,31,20,21,23,23,28,35,29,
           24,23,25,23,52,22,23,52,19,22,23,27,21,55,30,28,24,19,51,22,
           27,33,23,18,21,26,26,28,23,30,26,46,33,21,22,52,26),
  PA = c(3.88,4.50,2.25,1.50,3.00,2.25,3.75,2.88,3.75,2.00,2.25,2.25,2.50,3.75,4.38,3.50,3.00,4.13,2.50,3.50,
         3.63,3.88,2.50,3.88,3.50,1.63,3.75,3.75,2.63,2.63,4.00,2.75,3.38,2.88,3.13,2.13,2.88,3.75,3.13,3.50,
         2.50,4.38,2.50,2.63,3.13,3.63,3.63,4.75,3.75,3.88,3.25,3.25,2.50,3.38,2.00,3.75,4.50),
  `NA` = c(1.60,1.60,1.70,1.10,1.80,1.40,1.60,1.20,1.90,1.80,1.00,1.50,1.70,1.60,1.20,2.10,1.20,1.50,1.60,1.90,
           1.30,1.30,1.10,1.30,2.30,1.50,1.60,1.30,1.30,1.10,1.00,1.40,1.70,2.40,3.40,1.60,1.10,1.90,1.30,2.30,
           2.10,1.50,1.70,2.40,2.50,1.70,1.00,1.50,1.10,1.30,2.00,1.00,2.80,2.50,2.10,2.10,1.60)
)

# Pasamos a formato largo
datos_long <- datos |>
  pivot_longer(cols = c(PA, `NA`),
               names_to = "afecto",
               values_to = "puntaje") |>
  mutate(afecto = recode(afecto,
                         PA = "Afecto positivo",
                         `NA` = "Afecto negativo"),
         afecto = factor(afecto, levels = c("Afecto positivo", "Afecto negativo")))

# Gráfico
grafico <- ggplot(datos_long, aes(x = edad, y = puntaje, color = afecto, fill = afecto)) +
  geom_point(alpha = 0.6, size = 2.5) +
  geom_smooth(method = "lm", se = TRUE, alpha = 0.15, linewidth = 1) +
  scale_color_manual(values = c("Afecto positivo" = "#2E86AB",
                                "Afecto negativo" = "#C1292E")) +
  scale_fill_manual(values = c("Afecto positivo" = "#2E86AB",
                               "Afecto negativo" = "#C1292E")) +
  labs(
    title = "Afecto positivo y negativo por la tarde/noche",
    x = "Edad",
    y = "Puntaje promedio",
    color = NULL, fill = NULL
  ) +
  theme_minimal(base_size = 13) +
  theme(
    legend.position = "top",
    panel.grid.minor = element_blank(),
    plot.title = element_text(face = "bold")
  )

ggsave("presentaciones/emocion/img/graficos/07-afecto-por-edad.png", grafico,
       width = 9, height = 4.2, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
grafico_daltonismo <- ggplot(datos_long, aes(x = edad, y = puntaje, color = afecto,
                             fill = afecto, shape = afecto, linetype = afecto)) +
  geom_point(size = 2.5, stroke = 1) +
  geom_smooth(method = "lm", se = TRUE, alpha = 0.15, linewidth = 1.2) +
  annotate("text", x = 55.6, y = c(3.7, 1.75), hjust = 0, lineheight = 0.95,
           label = c("Afecto\npositivo", "Afecto\nnegativo"), size = 4.4, fontface = "bold") +
  scale_color_manual(values = c("Afecto positivo" = "#0b5fa5",
                                "Afecto negativo" = "#a63f00")) +
  scale_fill_manual(values = c("Afecto positivo" = "#0b5fa5",
                               "Afecto negativo" = "#a63f00")) +
  scale_shape_manual(values = c("Afecto positivo" = 16, "Afecto negativo" = 2)) +
  scale_linetype_manual(values = c("Afecto positivo" = "solid", "Afecto negativo" = "42")) +
  scale_x_continuous(limits = c(18, 61), breaks = seq(20, 50, 10)) +
  labs(
    title = "Afecto positivo y negativo por la tarde/noche",
    x = "Edad",
    y = "Puntaje promedio",
    color = NULL, fill = NULL, shape = NULL, linetype = NULL
  ) +
  theme_minimal(base_size = 13) +
  theme(
    legend.position = "top",
    legend.key.width = unit(1.4, "cm"),
    panel.grid.minor = element_blank(),
    axis.text = element_text(color = "#1f1f1f"),
    plot.title = element_text(face = "bold")
  )

ggsave("presentaciones/emocion/img/graficos/07-afecto-por-edad-daltonismo.png",
       grafico_daltonismo, width = 9, height = 4.2, dpi = 192, device = png, bg = "white")

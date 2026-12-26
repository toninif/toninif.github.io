# Gráficos de presentaciones/emocion/09-teorias-emocion.html

library(tidyverse)

set.seed(123)

n_participantes <- 60

medias_esperadas <- tribble(
  ~frecuencia, ~estimulo, ~media_esperada,
  
  0,  "Palabras sin sentido", 2.65,
  1,  "Palabras sin sentido", 2.85,
  2,  "Palabras sin sentido", 3.35,
  5,  "Palabras sin sentido", 4.05,
  10, "Palabras sin sentido", 5.05,
  25, "Palabras sin sentido", 5.45,
  
  0,  "Caracteres chinos", 2.70,
  1,  "Caracteres chinos", 2.95,
  2,  "Caracteres chinos", 3.40,
  5,  "Caracteres chinos", 3.95,
  10, "Caracteres chinos", 5.15,
  25, "Caracteres chinos", 5.35,
  
  0,  "Fotografías", 2.60,
  1,  "Fotografías", 2.80,
  2,  "Fotografías", 3.15,
  5,  "Fotografías", 3.70,
  10, "Fotografías", 4.90,
  25, "Fotografías", 5.10
)

datos <- expand_grid(
  id = 1:n_participantes,
  frecuencia = c(0, 1, 2, 5, 10, 25),
  estimulo = c(
    "Palabras sin sentido",
    "Caracteres chinos",
    "Fotografías"
  )
) %>%
  left_join(
    medias_esperadas,
    by = c("frecuencia", "estimulo")
  ) %>%
  mutate(
    evaluacion = rnorm(n(), mean = media_esperada, sd = 0.50),
    evaluacion = pmin(pmax(evaluacion, 1), 7)
  )

resumen <- datos %>%
  group_by(frecuencia, estimulo) %>%
  summarise(
    n = sum(!is.na(evaluacion)),
    media = mean(evaluacion, na.rm = TRUE),
    sd = sd(evaluacion, na.rm = TRUE),
    se = sd / sqrt(n),
    ic95 = qt(.975, df = n - 1) * se,
    li = media - ic95,
    ls = media + ic95,
    .groups = "drop"
  )

grafico <- ggplot() +
  geom_point(
    data = datos,
    aes(
      x = frecuencia,
      y = evaluacion,
      color = estimulo
    ),
    alpha = .15,
    size = 1.6,
    position = position_jitter(width = .25, height = 0)
  ) +
  geom_errorbar(
    data = resumen,
    aes(
      x = frecuencia,
      ymin = li,
      ymax = ls,
      color = estimulo
    ),
    width = .35,
    linewidth = .6
  ) +
  geom_line(
    data = resumen,
    aes(
      x = frecuencia,
      y = media,
      group = estimulo,
      color = estimulo
    ),
    linewidth = .95
  ) +
  geom_point(
    data = resumen,
    aes(
      x = frecuencia,
      y = media,
      color = estimulo
    ),
    size = 2.9
  ) +
  scale_x_continuous(
    breaks = c(0, 1, 2, 5, 10, 25)
  ) +
  scale_y_continuous(
    limits = c(1, 6),
    breaks = 1:6
  ) +
  labs(
    x = "Frecuencia de exposición",
    y = "Preferencia",
    color = "Tipo de estímulo"
  ) +
  theme_classic(base_size = 13) +
  theme(
    legend.position = "top",
    legend.title = element_text(size = 11),
    legend.text = element_text(size = 10),
    axis.title = element_text(size = 12),
    axis.text = element_text(size = 11)
  )

ggsave("presentaciones/emocion/img/graficos/09-mera-exposicion.png", grafico,
       width = 10, height = 5, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
# Las tres curvas casi se tocan: va una al lado de la otra, cada una con su nombre.
grafico_daltonismo <- ggplot(resumen, aes(x = frecuencia, y = media)) +
  geom_point(
    data = datos,
    aes(y = evaluacion),
    color = "#3d3229",
    alpha = .13,
    size = 1.4,
    position = position_jitter(width = .25, height = 0)
  ) +
  geom_errorbar(aes(ymin = li, ymax = ls), width = .9, linewidth = .7, color = "#1f1f1f") +
  geom_line(linewidth = 1.1, color = "#1f1f1f") +
  geom_point(size = 3, color = "#1f1f1f") +
  facet_wrap(~estimulo) +
  scale_x_continuous(breaks = c(0, 5, 10, 25)) +
  scale_y_continuous(
    limits = c(1, 6),
    breaks = 1:6
  ) +
  labs(
    x = "Frecuencia de exposición",
    y = "Preferencia"
  ) +
  theme_classic(base_size = 13) +
  theme(
    strip.background = element_blank(),
    strip.text = element_text(size = 13, face = "bold"),
    panel.grid.major.y = element_line(color = "#d9d9d9", linewidth = .3),
    panel.spacing = unit(0.7, "cm"),
    axis.title = element_text(size = 12),
    axis.text = element_text(size = 11, color = "#1f1f1f")
  )

ggsave("presentaciones/emocion/img/graficos/09-mera-exposicion-daltonismo.png",
       grafico_daltonismo, width = 10, height = 5, dpi = 192, device = png, bg = "white")

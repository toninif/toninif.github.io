# Gráficos de presentaciones/emocion/10-memoria-emocional.html

library(ggplot2)

datos_recuerdos <- data.frame(
  tarea = factor(rep(c("Directa", "Indirecta"), each = 2),
                 levels = c("Directa", "Indirecta")),
  grupo = factor(rep(c("Amnésico", "Normal"), times = 2),
                 levels = c("Amnésico", "Normal")),
  prop  = c(0.35, 0.71, 0.55, 0.62)
)

grafico <- ggplot(datos_recuerdos, aes(x = tarea, y = prop, fill = grupo)) +
  geom_col(position = position_dodge(width = 0.75), width = 0.65) +
  scale_fill_manual(values = c("Amnésico" = "#a09585", "Normal" = "#c9a96e")) +
  scale_y_continuous(
    limits = c(0, 0.8),
    breaks = seq(0, 0.8, 0.2),
    expand = expansion(mult = c(0, 0.02))
  ) +
  labs(
    x = "Tipo de tarea",
    y = "Proporción de recuerdos",
    fill = "Grupo"
  ) +
  theme_minimal(base_size = 13) +
  theme(
    plot.title = element_text(size = 14, face = "bold", color = "#3d3229",
                              margin = margin(b = 15)),
    axis.title.x = element_text(margin = margin(t = 10), color = "#3d3229"),
    axis.title.y = element_text(margin = margin(r = 10), color = "#3d3229"),
    axis.text = element_text(color = "#2a2a2a"),
    panel.grid.major.x = element_blank(),
    panel.grid.minor = element_blank(),
    panel.grid.major.y = element_line(color = "#e8d5b0", linewidth = 0.3),
    legend.position = "right",
    legend.title = element_text(face = "bold", color = "#3d3229"),
    legend.text = element_text(color = "#2a2a2a")
  )

ggsave("presentaciones/emocion/img/graficos/10-recuerdos-amnesia.png", grafico,
       width = 8, height = 4, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
# Barras claras y oscuras, con el nombre del grupo encima.
grafico_daltonismo <- ggplot(datos_recuerdos, aes(x = tarea, y = prop, fill = grupo)) +
  geom_col(position = position_dodge(width = 0.75), width = 0.65,
           color = "#3d3229", linewidth = 0.8) +
  geom_text(aes(label = grupo), position = position_dodge(width = 0.75),
            vjust = -0.6, size = 4.4, fontface = "bold", color = "#2a2a2a") +
  scale_fill_manual(values = c("Amnésico" = "#f3e6cc", "Normal" = "#7a5a22")) +
  scale_y_continuous(
    limits = c(0, 0.8),
    breaks = seq(0, 0.8, 0.2),
    expand = expansion(mult = c(0, 0.02))
  ) +
  labs(
    x = "Tipo de tarea",
    y = "Proporción de recuerdos",
    fill = "Grupo"
  ) +
  theme_minimal(base_size = 13) +
  theme(
    axis.title.x = element_text(margin = margin(t = 10), color = "#3d3229"),
    axis.title.y = element_text(margin = margin(r = 10), color = "#3d3229"),
    axis.text = element_text(color = "#2a2a2a"),
    panel.grid.major.x = element_blank(),
    panel.grid.minor = element_blank(),
    panel.grid.major.y = element_line(color = "#d9d0c0", linewidth = 0.3),
    legend.position = "right",
    legend.title = element_text(face = "bold", color = "#3d3229"),
    legend.text = element_text(color = "#2a2a2a")
  )

ggsave("presentaciones/emocion/img/graficos/10-recuerdos-amnesia-daltonismo.png",
       grafico_daltonismo, width = 8, height = 4, dpi = 192, device = png, bg = "white")

# Datos: errores por intento, en tres días sucesivos
datos_espejo <- data.frame(
  intento = rep(1:10, times = 3),
  dia     = factor(rep(c("1", "2", "3"), each = 10),
                   levels = c("1", "2", "3")),
  errores = c(
    29, 29, 23, 28, 26, 25, 27, 21, 27, 27,   # Día 1
    20, 22, 24, 18, 20, 24, 25, 16, 20, 21,   # Día 2
    14,  6, 15, 14,  6, 10,  9, 14,  9, 13    # Día 3
  )
)

grafico <- ggplot(datos_espejo, aes(x = intento, y = errores, color = dia, group = dia)) +
  geom_line(linewidth = 0.9) +
  geom_point(size = 2.4) +
  scale_color_manual(values = c("1" = "#a09585",
                                "2" = "#c9a96e",
                                "3" = "#3d3229")) +
  scale_x_continuous(breaks = seq(2.5, 10, 2.5)) +
  scale_y_continuous(limits = c(0, 30), breaks = seq(0, 30, 10)) +
  labs(
    x = "Cantidad de intentos",
    y = "Cantidad de errores",
    color = "Día"
  ) +
  theme_minimal(base_size = 13) +
  theme(
    plot.title = element_text(size = 14, face = "bold", color = "#3d3229",
                              margin = margin(b = 15)),
    axis.title.x = element_text(margin = margin(t = 10), color = "#3d3229"),
    axis.title.y = element_text(margin = margin(r = 10), color = "#3d3229"),
    axis.text = element_text(color = "#2a2a2a"),
    panel.grid.minor = element_blank(),
    panel.grid.major = element_line(color = "#e8d5b0", linewidth = 0.3),
    legend.position = "right",
    legend.title = element_text(face = "bold", color = "#3d3229"),
    legend.text = element_text(color = "#2a2a2a")
  )

ggsave("presentaciones/emocion/img/graficos/10-dibujo-en-espejo.png", grafico,
       width = 8, height = 4.2, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
grafico_daltonismo <- ggplot(datos_espejo, aes(x = intento, y = errores, color = dia,
                               shape = dia, linetype = dia, group = dia)) +
  geom_line(linewidth = 1) +
  geom_point(size = 3) +
  geom_text(data = subset(datos_espejo, intento == 10), aes(label = paste("Día", dia)),
            hjust = 0, nudge_x = 0.3, size = 4.6, fontface = "bold", color = "#2a2a2a") +
  scale_color_manual(values = c("1" = "#6f6558",
                                "2" = "#a8661a",
                                "3" = "#2a211a")) +
  scale_shape_manual(values = c("1" = 15, "2" = 17, "3" = 16)) +
  scale_linetype_manual(values = c("1" = "22", "2" = "62", "3" = "solid")) +
  scale_x_continuous(breaks = seq(2.5, 10, 2.5), limits = c(1, 11.3)) +
  scale_y_continuous(limits = c(0, 30), breaks = seq(0, 30, 10)) +
  labs(
    x = "Cantidad de intentos",
    y = "Cantidad de errores"
  ) +
  theme_minimal(base_size = 13) +
  theme(
    axis.title.x = element_text(margin = margin(t = 10), color = "#3d3229"),
    axis.title.y = element_text(margin = margin(r = 10), color = "#3d3229"),
    axis.text = element_text(color = "#2a2a2a"),
    panel.grid.minor = element_blank(),
    panel.grid.major = element_line(color = "#d9d0c0", linewidth = 0.3),
    legend.position = "none"
  )

ggsave("presentaciones/emocion/img/graficos/10-dibujo-en-espejo-daltonismo.png",
       grafico_daltonismo, width = 8, height = 4.2, dpi = 192, device = png, bg = "white")

# Gráficos de presentaciones/emocion/12-clase-estres.html

library(ggplot2)

marron <- "#3d3229"; dorado <- "#c9a96e"; crema <- "#faf7f2"
gris   <- "#a09585"; borde  <- "#e8d5b0"

pts <- data.frame(
  x = c(0, 0.4, 0.8, 1.2, 1.6, 2.2, 2.8, 3.4, 4.2, 5.0, 5.8, 6.5, 7.2, 8.0, 8.8, 9.5, 10),
  y = c(1.0, 0.7, 0.55, 0.7, 1.3, 1.85, 2.0, 1.9, 1.6, 1.45, 1.5, 1.55, 1.45, 1.2, 0.85, 0.45, 0.2)
)
curva <- as.data.frame(spline(pts$x, pts$y, n = 500))

grafico <- ggplot(curva, aes(x, y)) +
  annotate("rect", xmin = 7.2, xmax = 10, ymin = -Inf, ymax = Inf,
           fill = marron, alpha = 0.05) +
  geom_hline(yintercept = 1.0, linetype = "dashed", color = gris, linewidth = 0.7) +
  geom_vline(xintercept = c(3.4, 7.2), color = borde, linewidth = 0.7) +
  geom_vline(xintercept = 1.2, linetype = "dotted", color = gris, linewidth = 0.5) +
  geom_line(color = marron, linewidth = 1.9, lineend = "round") +
  annotate("text", x = 1.7, y = 2.32, label = "ALARMA",
           fontface = "bold", color = marron, size = 4.4) +
  annotate("text", x = 5.3, y = 2.32, label = "RESISTENCIA",
           fontface = "bold", color = marron, size = 4.4) +
  annotate("text", x = 8.6, y = 2.32, label = "AGOTAMIENTO",
           fontface = "bold", color = marron, size = 4.4) +
  annotate("text", x = 0.85, y = 0.28, label = "choque",
           color = gris, size = 3, hjust = 1) +
  annotate("text", x = 1.55, y = 0.28, label = "contra-choque",
           color = gris, size = 3, hjust = 0) +
  scale_y_continuous(breaks = c(0.45, 1.0, 1.85),
                     labels = c("Baja", "Normal", "Alta"),
                     limits = c(0.15, 2.45)) +
  scale_x_continuous(breaks = NULL, limits = c(-0.1, 10.1),
                     expand = expansion(mult = c(0.01, 0.01))) +
  labs(x = "Tiempo  →", y = "Resistencia al estrés") +
  theme_minimal(base_size = 15) +
  theme(
    panel.grid = element_blank(),
    axis.text.y = element_text(color = marron, face = "bold"),
    axis.text.x = element_blank(),
    axis.title = element_text(color = marron),
    axis.title.x = element_text(hjust = 1, size = 12),
    plot.background = element_rect(fill = crema, color = NA),
    panel.background = element_rect(fill = crema, color = NA),
    plot.margin = margin(8, 14, 6, 8)
  )

ggsave("presentaciones/emocion/img/graficos/12-adaptacion-general.png", grafico,
       width = 10.5, height = 4.6, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
# El mismo gráfico, con las líneas y los textos grises más oscuros.
grafico_daltonismo <- ggplot(curva, aes(x, y)) +
  annotate("rect", xmin = 7.2, xmax = 10, ymin = -Inf, ymax = Inf,
           fill = marron, alpha = 0.09) +
  geom_hline(yintercept = 1.0, linetype = "dashed", color = "#5f564a", linewidth = 0.8) +
  geom_vline(xintercept = c(3.4, 7.2), color = "#7a6d5a", linewidth = 0.8) +
  geom_vline(xintercept = 1.2, linetype = "dotted", color = "#5f564a", linewidth = 0.8) +
  geom_line(color = marron, linewidth = 1.9, lineend = "round") +
  annotate("text", x = c(1.7, 5.3, 8.6), y = 2.32,
           label = c("ALARMA", "RESISTENCIA", "AGOTAMIENTO"),
           fontface = "bold", color = marron, size = 4.4) +
  annotate("text", x = 0.95, y = 0.28, label = "choque",
           color = marron, size = 4, hjust = 1) +
  annotate("text", x = 1.4, y = 0.28, label = "contra-choque",
           color = marron, size = 4, hjust = 0) +
  scale_y_continuous(breaks = c(0.45, 1.0, 1.85),
                     labels = c("Baja", "Normal", "Alta"),
                     limits = c(0.15, 2.45)) +
  scale_x_continuous(breaks = NULL, limits = c(-0.1, 10.1),
                     expand = expansion(mult = c(0.01, 0.01))) +
  labs(x = "Tiempo  →", y = "Resistencia al estrés") +
  grafico$theme

ggsave("presentaciones/emocion/img/graficos/12-adaptacion-general-daltonismo.png",
       grafico_daltonismo, width = 10.5, height = 4.6, dpi = 192, device = png, bg = "white")

# Gráficos de presentaciones/psico_general/05-clase-motivacion-emocion.html

library(ggplot2)
df <- data.frame(
  x = c(1, 2, 3, 4, 5),
  y = c(1, 4, 6, 4, 1),
  label = c("Baja", "", "Moderada", "", "Alta")
)
grafico <- ggplot(df, aes(x = x, y = y)) +
  geom_line(color = "#1a3d2b", linewidth = 1.4) +
  geom_point(color = "#52b788", size = 4) +
  annotate("text", x = 3, y = 6.6, label = "Rendimiento óptimo",
           fontface = "italic", size = 4.5, color = "#2d6a4f") +
  scale_x_continuous(breaks = 1:5, labels = df$label) +
  scale_y_continuous(limits = c(0, 7.2)) +
  labs(x = "Nivel de activación", y = "Rendimiento") +
  theme_minimal(base_size = 13) +
  theme(
    panel.grid.minor = element_blank(),
    panel.grid.major.x = element_blank(),
    axis.text.y = element_blank(),
    axis.title.x = element_text(face = "bold", margin = margin(t = 8)),
    axis.title.y = element_text(face = "bold"),
    plot.background = element_rect(fill = "#f5f0e8", color = NA),
    panel.background = element_rect(fill = "#f5f0e8", color = NA)
  )

ggsave("presentaciones/psico_general/img/graficos/05-activacion-rendimiento.png", grafico,
       width = 8, height = 3.5, dpi = 192, device = png, bg = "white")

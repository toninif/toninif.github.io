# Gráficos de presentaciones/psico_general/10-desarrollo.html

library(ggplot2)

edad <- seq(10, 30, by = 1)
# Curva tipo explosión léxica: lento hasta ~18m, despegue posterior
vocab <- 10 / (1 + exp(-0.45 * (edad - 19)))
vocab <- vocab^2 * 6
df <- data.frame(edad = edad, vocab = vocab)

grafico <- ggplot(df, aes(x = edad, y = vocab)) +
  geom_line(linewidth = 1.8, color = "#2d6a4f") +
  geom_vline(xintercept = 18, linetype = "dashed",
             color = "#b5651d", linewidth = 0.7) +
  annotate("text", x = 18, y = max(vocab) * 0.92,
           label = "~18 meses", hjust = -0.1,
           color = "#b5651d", size = 4.5, fontface = "italic") +
  labs(x = "Edad (meses)", y = "Palabras (aprox.)") +
  theme_minimal(base_size = 14) +
  theme(
    panel.grid.minor = element_blank(),
    panel.grid.major = element_line(color = "#e8dfc9"),
    axis.title = element_text(color = "#3d5247"),
    axis.text = element_text(color = "#3d5247"),
    plot.background = element_rect(fill = "#f5f0e8", color = NA),
    panel.background = element_rect(fill = "#f5f0e8", color = NA)
  )

ggsave("presentaciones/psico_general/img/graficos/10-explosion-lexica.png", grafico,
       width = 9, height = 3.6, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
grafico_daltonismo <- ggplot(df, aes(x = edad, y = vocab)) +
  geom_line(linewidth = 1.8, color = "#1a3d2b") +
  geom_vline(xintercept = 18, linetype = "dashed",
             color = "#7a3e0a", linewidth = 0.9) +
  annotate("text", x = 18, y = max(vocab) * 0.92,
           label = "~18 meses", hjust = -0.1,
           color = "#7a3e0a", size = 5, fontface = "bold") +
  labs(x = "Edad (meses)", y = "Palabras (aprox.)") +
  grafico$theme

ggsave("presentaciones/psico_general/img/graficos/10-explosion-lexica-daltonismo.png",
       grafico_daltonismo, width = 9, height = 3.6, dpi = 192, device = png, bg = "white")

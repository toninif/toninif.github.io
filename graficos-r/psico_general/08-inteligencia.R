# Gráficos de presentaciones/psico_general/08-inteligencia.html
#
# Segunda versión de img/ci2.png, para la opción de daltonismo de la clase
# (data-daltonismo). La imagen original se hizo aparte. Esta dibuja las mismas dos
# curvas con trazos distintos y el nombre al lado.

library(ggplot2)

grupos <- data.frame(grupo = c("Hombres", "Mujeres"), sigma = c(16.2, 13.2))
curvas <- merge(data.frame(ci = seq(40, 160, 0.5)), grupos)
curvas$densidad <- dnorm(curvas$ci, 100, curvas$sigma)

grafico_daltonismo <- ggplot(curvas, aes(x = ci, y = densidad)) +
  geom_ribbon(data = subset(curvas, ci >= 85 & ci <= 115),
              aes(ymin = 0, ymax = densidad, group = grupo), fill = "#1f1f1f", alpha = 0.12) +
  geom_vline(xintercept = 100, linetype = "dashed", linewidth = 0.8, color = "#1f1f1f") +
  geom_line(aes(linetype = grupo, color = grupo), linewidth = 1.4) +
  annotate("text", x = 109, y = 0.0278, hjust = 0, label = "Mujeres (σ = 13.2)",
           size = 5, fontface = "bold", color = "#1f1f1f") +
  annotate("text", x = 122, y = 0.0118, hjust = 0, label = "Hombres (σ = 16.2)",
           size = 5, fontface = "bold", color = "#1f1f1f") +
  annotate("text", x = 98, y = 0.0325, hjust = 1, label = "Media (CI = 100)",
           size = 4.6, color = "#1f1f1f") +
  scale_color_manual(values = c("Hombres" = "#0b5fa5", "Mujeres" = "#a63f00")) +
  scale_linetype_manual(values = c("Hombres" = "solid", "Mujeres" = "62")) +
  scale_x_continuous(breaks = seq(40, 160, 10)) +
  scale_y_continuous(limits = c(0, 0.034), expand = expansion(mult = c(0, 0.01))) +
  labs(x = NULL, y = NULL) +
  theme_minimal(base_size = 14) +
  theme(
    legend.position = "none",
    axis.text.y = element_blank(),
    axis.text.x = element_text(color = "#1f1f1f"),
    axis.line.x = element_line(color = "#1f1f1f"),
    panel.grid.minor = element_blank(),
    panel.grid.major.y = element_blank()
  )

ggsave("presentaciones/psico_general/img/ci2-daltonismo.png", grafico_daltonismo,
       width = 7.9, height = 4.75, dpi = 192, device = png, bg = "white")

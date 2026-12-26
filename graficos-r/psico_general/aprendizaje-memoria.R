# Gráficos de presentaciones/psico_general/aprendizaje-memoria.html

library(ggplot2)
library(dplyr)

# Datos simulados del experimento de Tolman
set.seed(42)

dias <- 1:17

# G1: Siempre reforzada - aprende rápido y se estabiliza bajo
g1 <- c(20, 16, 13, 10, 8, 6, 5, 4.5, 4, 3.5, 3, 3, 3, 3, 3, 3, 3) + 
      rnorm(17, 0, 0.4)

# G2: Nunca reforzada - mejora muy poco, queda alto
g2 <- c(22, 22, 21, 22, 20, 21, 20, 21, 20, 21, 20, 21, 20, 21, 20, 21, 20) + 
      rnorm(17, 0, 0.6)

# G3: Sin reforzar hasta día 11, luego cae abruptamente como G1
g3 <- c(21, 21, 20, 21, 20, 21, 20, 21, 20, 21, 20,   # días 1-11
        12, 7, 4.5, 3.5, 3, 3) +                       # días 12-17
      rnorm(17, 0, 0.5)

datos_tolman <- data.frame(
  dia = rep(dias, 3),
  tiempo = c(g1, g2, g3),
  grupo = factor(rep(c("G1 · Siempre reforzada",
                       "G2 · Nunca reforzada",
                       "G3 · Reforzada desde día 11"),
                     each = 17),
                 levels = c("G2 · Nunca reforzada",
                            "G1 · Siempre reforzada",
                            "G3 · Reforzada desde día 11"))
)

# Colores bien separados (verde oscuro, gris y verde vivo) y, además, forma
# de punto y tipo de línea distintos para que G1 y G3 se distingan aun donde
# se superponen (días 15 a 17) o al proyectar con poco contraste.
colores <- c("G1 · Siempre reforzada"        = "#1a3d2b",
             "G2 · Nunca reforzada"          = "#8a938d",
             "G3 · Reforzada desde día 11"   = "#52b788")
formas  <- c("G1 · Siempre reforzada"        = 16,
             "G2 · Nunca reforzada"          = 15,
             "G3 · Reforzada desde día 11"   = 17)
lineas  <- c("G1 · Siempre reforzada"        = "solid",
             "G2 · Nunca reforzada"          = "solid",
             "G3 · Reforzada desde día 11"   = "22")

grafico <- ggplot(datos_tolman, aes(x = dia, y = tiempo, color = grupo,
                         shape = grupo, linetype = grupo)) +
  # Línea vertical marcando el inicio del reforzamiento en G3
  geom_vline(xintercept = 11, linetype = "dashed",
             color = "red", linewidth = 0.95) +
  annotate("text", x = 11.2, y = 24,
           label = "Inicio del reforzamiento\nen el Grupo 3",
           hjust = 0, size = 3.2, color = "#3d5247",
           fontface = "italic") +
  geom_line(linewidth = 1.1) +
  geom_point(size = 2.8) +
  scale_color_manual(values = colores) +
  scale_shape_manual(values = formas) +
  scale_linetype_manual(values = lineas) +
  scale_x_continuous(breaks = seq(1, 17, 2)) +
  scale_y_continuous(limits = c(0, 26), breaks = seq(0, 25, 5)) +
  labs(
    x = "Día",
    y = "Tiempo de salida (minutos)",
    color = NULL, shape = NULL, linetype = NULL
  ) +
  theme_minimal(base_size = 13) +
  theme(
    text = element_text(family = "Source Sans 3"),
    plot.title = element_text(family = "Playfair Display",
                              face = "bold", size = 15,
                              color = "#1a3d2b"),
    plot.subtitle = element_text(color = "#3d5247", size = 11,
                                 margin = margin(b = 12)),
    legend.position = "bottom",
    legend.text = element_text(size = 10),
    legend.key.width = unit(1.6, "cm"),
    panel.grid.minor = element_blank(),
    panel.grid.major = element_line(color = "#e8dfc9"),
    axis.title = element_text(color = "#3d5247"),
    axis.text = element_text(color = "#3d5247")
  )

ggsave("presentaciones/psico_general/img/graficos/06-tolman.png", grafico,
       width = 9, height = 5, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
# Los mismos trazos, más oscuros y con el nombre al lado de cada línea.
nombres <- data.frame(
  dia = c(5.2, 3.2, 12.6),
  tiempo = c(5.2, 23.6, 13.6),
  grupo = c("G1 · Siempre reforzada", "G2 · Nunca reforzada", "G3 · Reforzada desde día 11"),
  hjust = c(1, 0, 0)
)

grafico_daltonismo <- grafico +
  geom_label(data = nombres, aes(label = grupo, hjust = hjust), size = 4, fontface = "bold",
             color = "#1f1f1f", label.size = 0, fill = "white", show.legend = FALSE) +
  scale_color_manual(values = c("G1 · Siempre reforzada"        = "#12291d",
                                "G2 · Nunca reforzada"          = "#5f6863",
                                "G3 · Reforzada desde día 11"   = "#0b5fa5"))

ggsave("presentaciones/psico_general/img/graficos/06-tolman-daltonismo.png",
       grafico_daltonismo, width = 9, height = 5, dpi = 192, device = png, bg = "white")

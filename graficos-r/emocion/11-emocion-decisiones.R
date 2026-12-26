# Gráficos de presentaciones/emocion/11-emocion-decisiones.html

library(ggplot2)
library(dplyr)

# Paleta del curso
marron       <- "#3d3229"
dorado       <- "#c9a96e"
dorado_claro <- "#e8d5a8"
crema        <- "#faf7f2"
gris_calido  <- "#a09585"

# Tema base reutilizable
theme_emocion <- function(base_size = 13) {
  theme_minimal(base_size = base_size, base_family = "Inter") +
    theme(
      plot.title       = element_text(family = "Libre Baskerville",
                                      face   = "bold",
                                      size   = rel(1.15),
                                      color  = marron),
      plot.subtitle    = element_text(color = gris_calido,
                                      size  = rel(0.85),
                                      margin = margin(b = 10)),
      axis.title       = element_text(color = marron, face = "bold"),
      axis.text        = element_text(color = marron),
      panel.grid.major = element_line(color = "#e8e0d2"),
      panel.grid.minor = element_blank(),
      legend.title     = element_text(face = "bold", color = marron),
      legend.text      = element_text(color = marron),
      plot.background  = element_rect(fill = "white", color = NA),
      panel.background = element_rect(fill = "white", color = NA)
    )
}

# ── Exp 1: SCR ante estímulos emocionales y neutros ────────────
df_exp1 <- data.frame(
  grupo   = rep(c("Control", "Lesión no frontal", "Lesión prefrontal"),
                each = 2),
  estimulo = rep(c("Emocional", "Neutro"), 3),
  scr      = c(1.2, 0.3, 1.1, 0.4, 0.4, 0.3),
  error    = c(0.15, 0.12, 0.13, 0.10, 0.08, 0.09)
)

df_exp1$grupo <- factor(df_exp1$grupo,
  levels = c("Control", "Lesión no frontal", "Lesión prefrontal"))

p1 <- ggplot(df_exp1, aes(x = grupo, y = scr, fill = estimulo)) +
  geom_col(position = position_dodge(0.8), width = 0.7) +
  geom_errorbar(aes(ymin = scr - error, ymax = scr + error),
                position = position_dodge(0.8), width = 0.2,
                color = marron) +
  geom_text(aes(label = scr),
            position = position_dodge(0.8),
            vjust = -2.2, size = 4, color = marron, fontface = "bold") +
  scale_fill_manual(values = c("Emocional" = marron, "Neutro" = dorado)) +
  labs(
    title    = "Respuesta galvánica ante estímulos emocionales y neutros",
    subtitle = "Comparación entre grupos: control, lesión no frontal y prefrontal",
    x = NULL, y = "SCR (microsiemens)", fill = "Tipo de estímulo"
  ) +
  ylim(0, 1.5) +
  theme_emocion()

ggsave("presentaciones/emocion/img/graficos/11-scr-emocional.png", p1,
       width = 10, height = 5, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo):
# barras oscuras y claras con borde, y el nombre escrito en cada barra.
theme_daltonismo <- function() {
  theme_emocion() +
    theme(plot.subtitle = element_text(color = "#5f564a"),
          panel.grid.major = element_line(color = "#d9d0c0"))
}

p1_daltonismo <- ggplot(df_exp1, aes(x = grupo, y = scr, fill = estimulo)) +
  geom_col(position = position_dodge(0.8), width = 0.7, color = marron, linewidth = 0.8) +
  geom_errorbar(aes(ymin = scr - error, ymax = scr + error),
                position = position_dodge(0.8), width = 0.22,
                color = "white", linewidth = 2.2) +
  geom_errorbar(aes(ymin = scr - error, ymax = scr + error),
                position = position_dodge(0.8), width = 0.2,
                color = marron, linewidth = 0.7) +
  geom_text(aes(label = scr, y = scr + error),
            position = position_dodge(0.8),
            vjust = -0.6, size = 4, color = marron, fontface = "bold") +
  geom_text(aes(label = estimulo, y = 0.05, color = estimulo),
            position = position_dodge(0.8), size = 4.2, show.legend = FALSE) +
  scale_fill_manual(values = c("Emocional" = marron, "Neutro" = "#f3e6cc")) +
  scale_color_manual(values = c("Emocional" = "white", "Neutro" = marron)) +
  labs(
    title    = "Respuesta galvánica ante estímulos emocionales y neutros",
    subtitle = "Comparación entre grupos: control, lesión no frontal y prefrontal",
    x = NULL, y = "SCR (microsiemens)", fill = "Tipo de estímulo"
  ) +
  ylim(0, 1.5) +
  theme_daltonismo()

ggsave("presentaciones/emocion/img/graficos/11-scr-emocional-daltonismo.png",
       p1_daltonismo, width = 10, height = 5, dpi = 192, device = png, bg = "white")

# ── Exp 2: IGT — proporción de elecciones por bloque ───────────
df_exp2 <- data.frame(
  bloque     = rep(1:5, 4),
  grupo      = rep(c("Control", "Control",
                     "Lesión prefrontal", "Lesión prefrontal"),
                   each = 5),
  tipo_mazo  = rep(c("Buenos (C+D)", "Malos (A+B)",
                     "Buenos (C+D)", "Malos (A+B)"),
                   each = 5),
  proporcion = c(0.41, 0.60, 0.67, 0.83, 0.86,   # control buenos
                 0.61, 0.40, 0.30, 0.17, 0.14,   # control malos
                 0.46, 0.46, 0.45, 0.46, 0.43,   # lesion buenos
                 0.54, 0.46, 0.50, 0.52, 0.57)   # lesion malos
)

p2 <- ggplot(df_exp2,
             aes(x = bloque, y = proporcion,
                 color = grupo, linetype = tipo_mazo,
                 group = interaction(grupo, tipo_mazo))) +
  geom_line(linewidth = 1.2) +
  geom_point(size = 3) +
  scale_color_manual(values = c("Control" = marron,
                                "Lesión prefrontal" = dorado)) +
  scale_linetype_manual(values = c("Buenos (C+D)" = "solid",
                                   "Malos (A+B)"  = "dashed")) +
  scale_x_continuous(breaks = 1:5,
                     labels = paste("Bloque", 1:5)) +
  labs(
    title    = "Iowa Gambling Task: proporción de elecciones por bloque",
    subtitle = "Mazos ventajosos (C+D) vs. desventajosos (A+B)",
    x = NULL, y = "Proporción de elecciones",
    color = "Grupo", linetype = "Tipo de mazo"
  ) +
  ylim(0.10, 0.95) +
  theme_emocion()

ggsave("presentaciones/emocion/img/graficos/11-igt-proporciones.png", p2,
       width = 10, height = 5, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
p2_daltonismo <- ggplot(df_exp2,
             aes(x = bloque, y = proporcion,
                 color = grupo, shape = grupo, linetype = tipo_mazo,
                 group = interaction(grupo, tipo_mazo))) +
  geom_line(linewidth = 1.2) +
  geom_point(size = 3.6) +
  geom_text(data = subset(df_exp2, bloque == 5),
            aes(label = paste0(grupo, ":\n", tolower(tipo_mazo) |>
                                 sub(pattern = "\\(c\\+d\\)", replacement = "(C+D)") |>
                                 sub(pattern = "\\(a\\+b\\)", replacement = "(A+B)"))),
            hjust = 0, nudge_x = 0.1, size = 4, lineheight = 0.95,
            color = marron, fontface = "bold") +
  scale_color_manual(values = c("Control" = marron,
                                "Lesión prefrontal" = "#a8661a")) +
  scale_shape_manual(values = c("Control" = 16, "Lesión prefrontal" = 17)) +
  scale_linetype_manual(values = c("Buenos (C+D)" = "solid",
                                   "Malos (A+B)"  = "dashed")) +
  scale_x_continuous(breaks = 1:5, limits = c(1, 6.1),
                     labels = paste("Bloque", 1:5)) +
  labs(
    title    = "Iowa Gambling Task: proporción de elecciones por bloque",
    subtitle = "Mazos ventajosos (C+D) vs. desventajosos (A+B)",
    x = NULL, y = "Proporción de elecciones"
  ) +
  ylim(0.10, 0.95) +
  theme_daltonismo() +
  theme(legend.position = "none")

ggsave("presentaciones/emocion/img/graficos/11-igt-proporciones-daltonismo.png",
       p2_daltonismo, width = 10, height = 5, dpi = 192, device = png, bg = "white")

# ── Exp 3: SCR anticipatoria antes de elegir carta ─────────────
df_exp3 <- data.frame(
  tipo_mazo = rep(c("Buenos (C+D)", "Malos (A+B)"), 2),
  grupo     = rep(c("Control", "Lesión prefrontal"), each = 2),
  scr       = c(0.12, 0.38, 0.13, 0.15)
)

df_exp3$tipo_mazo <- factor(df_exp3$tipo_mazo,
  levels = c("Buenos (C+D)", "Malos (A+B)"))

p3 <- ggplot(df_exp3, aes(x = tipo_mazo, y = scr, fill = grupo)) +
  geom_col(position = position_dodge(0.75), width = 0.65) +
  geom_text(aes(label = scr),
            position = position_dodge(0.75),
            vjust = -0.5, size = 4.5,
            color = marron, fontface = "bold") +
  scale_fill_manual(values = c("Control" = marron,
                               "Lesión prefrontal" = dorado)) +
  labs(
    title    = "SCR anticipatoria antes de elegir carta",
    subtitle = "Señal somática que precede a la decisión consciente",
    x = "Tipo de mazo", y = "Respuesta galvánica anticipatoria",
    fill = "Grupo"
  ) +
  ylim(0, 0.45) +
  theme_emocion()

ggsave("presentaciones/emocion/img/graficos/11-scr-anticipatoria.png", p3,
       width = 10, height = 5, dpi = 192, device = png, bg = "white")

# Segunda versión, para la opción de daltonismo de la clase (data-daltonismo)
p3_daltonismo <- ggplot(df_exp3, aes(x = tipo_mazo, y = scr, fill = grupo)) +
  geom_col(position = position_dodge(0.75), width = 0.65, color = marron, linewidth = 0.8) +
  geom_text(aes(label = scr),
            position = position_dodge(0.75),
            vjust = -0.5, size = 4.5,
            color = marron, fontface = "bold") +
  geom_text(aes(label = sub(" ", "\n", grupo), y = 0.03, color = grupo),
            position = position_dodge(0.75), size = 4.2, lineheight = 0.95,
            show.legend = FALSE) +
  scale_fill_manual(values = c("Control" = marron,
                               "Lesión prefrontal" = "#f3e6cc")) +
  scale_color_manual(values = c("Control" = "white", "Lesión prefrontal" = marron)) +
  labs(
    title    = "SCR anticipatoria antes de elegir carta",
    subtitle = "Señal somática que precede a la decisión consciente",
    x = "Tipo de mazo", y = "Respuesta galvánica anticipatoria",
    fill = "Grupo"
  ) +
  ylim(0, 0.45) +
  theme_daltonismo()

ggsave("presentaciones/emocion/img/graficos/11-scr-anticipatoria-daltonismo.png",
       p3_daltonismo, width = 10, height = 5, dpi = 192, device = png, bg = "white")

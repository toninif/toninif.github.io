# Gráficos de presentaciones/emocion/03-teorias-motivacion.html
#
# Segunda versión de img/corr_atrb.png, para la opción de daltonismo de la clase
# (data-daltonismo). La imagen original se hizo aparte. Esta se calcula con los mismos
# datos y muestra cada estudio por separado, con barras claras y oscuras.

library(ggplot2)
library(dplyr)
library(tidyr)
library(haven)

archivos <- expand_grid(estudio = 1:2, modalidad = c("Online", "Tradicional")) |>
  mutate(archivo = paste0("presentaciones/emocion/datos/Study_", estudio, "_",
                          recode(modalidad, Tradicional = "Traditional"), "_Students.sav"))

emociones <- c(emo_10 = "Aburrimiento", emo_11 = "Ansiedad", emo_2 = "Culpa",
               emo_3 = "Desesperanza", emo_13 = "Disfrute", emo_1 = "Esperanza",
               emo_4 = "Orgullo", emo_7 = "Vergüenza")

medias <- archivos |>
  rowwise() |>
  reframe(
    estudio = paste("Estudio", estudio),
    modalidad = modalidad,
    zap_labels(read_sav(archivo)) |>
      summarise(across(all_of(names(emociones)), \(x) mean(x, na.rm = TRUE)))
  ) |>
  pivot_longer(starts_with("emo_"), names_to = "emocion", values_to = "media") |>
  mutate(emocion = emociones[emocion])

grafico_daltonismo <- ggplot(medias, aes(x = emocion, y = media, fill = modalidad)) +
  geom_col(position = position_dodge(0.8), width = 0.72, color = "#3d3229", linewidth = 0.7) +
  geom_text(aes(label = sprintf("%.1f", media)), position = position_dodge(0.8),
            vjust = -0.5, size = 3.6, color = "#1f1f1f") +
  facet_wrap(~estudio, ncol = 1) +
  scale_fill_manual(values = c("Online" = "#f3e6cc", "Tradicional" = "#3d3229")) +
  scale_y_continuous(limits = c(0, 9), breaks = seq(0, 8, 2), expand = expansion(mult = c(0, 0))) +
  labs(x = NULL, y = "Media (1–10)", fill = NULL) +
  theme_minimal(base_size = 13) +
  theme(
    legend.position = "top",
    legend.text = element_text(size = 13),
    strip.text = element_text(size = 13, face = "bold", hjust = 0),
    axis.text = element_text(color = "#1f1f1f"),
    axis.text.x = element_text(size = 12),
    panel.grid.minor = element_blank(),
    panel.grid.major.x = element_blank()
  )

ggsave("presentaciones/emocion/img/corr_atrb-daltonismo.png", grafico_daltonismo,
       width = 10, height = 5, dpi = 192, device = png, bg = "white")

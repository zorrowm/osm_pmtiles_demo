import { layers, namedFlavor } from "@protomaps/basemaps";
import type { StyleSpecification } from "maplibre-gl";
import type { MapTheme, PmtilesConfig } from "@/models/pmtiles";

export function buildStyle(
  sourceKey: string,
  theme: MapTheme,
  language: string,
  config: PmtilesConfig,
): StyleSpecification {
  return {
    version: 8,
    glyphs: config.glyphsUrl,
    sprite: `${config.spriteBaseUrl.replace(/\/$/, "")}/${theme === "dark" || theme === "black" ? "dark" : "light"}`,
    sources: {
      protomaps: {
        type: "vector",
        url: `pmtiles://${sourceKey}`,
        attribution:
          '<a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      },
    },
    layers: layers("protomaps", namedFlavor(theme), { lang: language }),
  } as StyleSpecification;
}

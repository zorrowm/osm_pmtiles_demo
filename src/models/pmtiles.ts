export type MapTheme = "light" | "dark" | "white" | "grayscale" | "black";
export type LoadPhase = "empty" | "loading" | "ready" | "partial" | "error";
export type SourceRequest = { kind: "url"; url: string } | { kind: "file"; file: File };
export type StyleRequest = SourceRequest;
export interface PmtilesConfig {
  defaultUrl: string;
  demoProxyUrl?: string;
  glyphsUrl: string;
  spriteBaseUrl: string;
  defaultTheme: MapTheme;
  defaultLanguage: string;
  initialCenter: [number, number];
  initialZoom: number;
  requestTimeoutMs: number;
}
export interface ArchiveInfo {
  name: string;
  kind: "url" | "file";
  bounds: [number, number, number, number];
  minZoom: number;
  maxZoom: number;
  tileType: number;
  metadata: Record<string, unknown>;
}
export type MapCommand =
  | {
      type:
        | "fit"
        | "zoomIn"
        | "zoomOut"
        | "north"
        | "home"
        | "fullscreen"
        | "geolocate"
        | "projection";
    }
  | { type: "locate"; coordinates: [number, number] };

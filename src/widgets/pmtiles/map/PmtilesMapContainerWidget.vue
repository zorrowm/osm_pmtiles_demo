<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from "vue";
import {
  Map as LibreMap,
  AttributionControl,
  ScaleControl,
  GeolocateControl,
  Marker,
  addProtocol,
  removeProtocol,
  setWorkerUrl,
  type StyleSpecification,
} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { Protocol, TileType } from "pmtiles";
import { Global } from "xframelib";
import { OnEventHandler, OffEventHandler } from "@/events";
import { PMTILES_COMMAND } from "@/events/modules/PmtilesEvent";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
import type { MapCommand } from "@/models/pmtiles";
import { buildStyle } from "./style";
import { createArchive, explainError } from "./archive";
import { loadCustomStyle, prepareCustomStyle } from "./customStyle";

const store = usePmtilesStore();
const container = useTemplateRef<HTMLDivElement>("mapContainer");
const protocol = new Protocol();
let map: LibreMap | undefined;
let candidate: ReturnType<typeof createArchive> | undefined;
let active: ReturnType<typeof createArchive> | undefined;
let activeCustomStyle: StyleSpecification | null = null;
let sequence = 0;
let disposed = false;
let observer: ResizeObserver | undefined;
let marker: Marker | undefined;
let geolocate: GeolocateControl | undefined;
let frame = 0;
let renderTimeout: ReturnType<typeof setTimeout> | undefined;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function fit() {
  if (!map || !store.archive) return;
  const [west, south, east, north] = store.archive.bounds;
  map.fitBounds(
    [
      [west, Math.max(-85, south)],
      [east < west ? east + 360 : east, Math.min(85, north)],
    ],
    { padding: 64, maxZoom: store.archive.maxZoom, duration: reducedMotion() ? 0 : 500 },
  );
}
function applyStyle() {
  if (!map || !active) return;
  const style =
    activeCustomStyle ?? buildStyle(active.key, store.theme, store.language, store.config);
  store.styleJson = JSON.stringify(style, null, 2);
  store.error = "";
  store.detail = "";
  store.phase = "loading";
  map.setStyle(style, { diff: false });
  clearTimeout(renderTimeout);
  renderTimeout = setTimeout(() => {
    if (store.phase === "loading")
      store.report("底图资源仍未完成加载，可检查字体、图标和瓦片服务后重试。", "", true);
  }, store.config.requestTimeoutMs);
}
async function load() {
  if (!map || !store.request) return;
  const current = ++sequence;
  const request = store.request;
  const styleRequest = store.styleRequest;
  const targetId = store.requestedStyleSourceId;
  candidate?.controller.abort();
  candidate = undefined;
  clearTimeout(renderTimeout);
  store.phase = "loading";
  store.error = "";
  store.detail = "";
  let next: ReturnType<typeof createArchive> | undefined;
  try {
    const transportUrl =
      request.kind === "url" && request.url === store.config.defaultUrl
        ? store.config.demoProxyUrl
        : undefined;
    next = createArchive(request, store.config.requestTimeoutMs, transportUrl);
    candidate = next;
    const header = await next.archive.getHeader();
    if (current !== sequence || disposed) return;
    if (header.tileType !== TileType.Mvt)
      throw new Error("此文件不是 MVT 矢量底图，目前仅支持矢量 PMTiles。");
    const bounds: [number, number, number, number] = [
      header.minLon,
      header.minLat,
      header.maxLon,
      header.maxLat,
    ];
    if (!bounds.every(Number.isFinite) || header.minLat > header.maxLat)
      throw new Error("PMTiles 文件中的地理范围无效。");
    let metadata: Record<string, unknown> = {};
    let metadataWarning = "";
    try {
      const value = await next.archive.getMetadata();
      if (value && typeof value === "object" && !Array.isArray(value))
        metadata = value as Record<string, unknown>;
    } catch (cause) {
      metadataWarning = explainError(cause);
    }
    if (current !== sequence || disposed) return;
    let customStyle: StyleSpecification | null = null;
    let customStyleName = "";
    if (styleRequest) {
      const loaded = await loadCustomStyle(
        styleRequest,
        next.controller.signal,
        store.config.requestTimeoutMs,
      );
      const prepared = prepareCustomStyle(loaded.value, next.key, loaded.baseUrl, targetId);
      customStyle = prepared.style;
      customStyleName = loaded.name;
    }
    if (current !== sequence || disposed) return;
    // 新文件验证完成后才替换地图，避免失败输入破坏当前可用底图。
    active?.controller.abort();
    if (active) protocol.tiles.delete(active.key);
    protocol.add(next.archive);
    active = next;
    activeCustomStyle = customStyle;
    store.customStyleName = customStyleName;
    candidate = undefined;
    store.archive = {
      kind: request.kind,
      name: request.kind === "file" ? request.file.name : next.key,
      bounds,
      minZoom: header.minZoom,
      maxZoom: header.maxZoom,
      tileType: header.tileType,
      metadata,
    };
    applyStyle();
    const vectorLayers = metadata.vector_layers;
    if (metadataWarning) store.report("底图可读取，但元数据加载失败。", metadataWarning, true);
    else if (
      !customStyle &&
      Array.isArray(vectorLayers) &&
      !vectorLayers.some(
        (layer) => layer && typeof layer === "object" && "id" in layer && layer.id === "earth",
      )
    ) {
      store.report(
        "此数据需要配套样式，请通过“配套样式”加载对应的 style.json。",
        "未发现 Protomaps earth 源图层。",
        true,
      );
    }
    // 全球默认数据保留中国视角；本地文件和手动更换的数据自动适配。
    if (request.kind === "file" || request.url !== store.config.defaultUrl) fit();
  } catch (cause) {
    if (current === sequence && !disposed) {
      candidate = undefined;
      store.report(explainError(cause), cause instanceof Error ? cause.message : String(cause));
    }
    next?.controller.abort();
  }
}
function commandHandler(payload: unknown) {
  if (!map) return;
  const command = payload as MapCommand;
  const options = { duration: reducedMotion() ? 0 : 400 };
  switch (command.type) {
    case "fit":
      fit();
      break;
    case "zoomIn":
      map.zoomIn(options);
      break;
    case "zoomOut":
      map.zoomOut(options);
      break;
    case "north":
      map.resetNorthPitch(options);
      break;
    case "home":
      map.flyTo({
        center: store.config.initialCenter,
        zoom: store.config.initialZoom,
        pitch: 0,
        bearing: 0,
        ...options,
      });
      break;
    case "locate":
      marker?.remove();
      marker = new Marker({ color: "#a66512" }).setLngLat(command.coordinates).addTo(map);
      map.flyTo({ center: command.coordinates, zoom: Math.max(map.getZoom(), 11), ...options });
      break;
    case "geolocate":
      geolocate?.trigger();
      break;
    case "projection":
      store.globe = !store.globe;
      map.setProjection({ type: store.globe ? "globe" : "mercator" });
      break;
    case "fullscreen":
      if (document.fullscreenElement) void document.exitFullscreen();
      else
        void document.documentElement
          .requestFullscreen()
          .catch(() => Global.Message.warn("浏览器未允许全屏显示。"));
      break;
  }
}
function onOnline() {
  store.online = navigator.onLine;
}
watch(
  () => store.requestId,
  () => {
    void load();
  },
);
watch([() => store.theme, () => store.language], () => {
  if (!activeCustomStyle && !candidate) applyStyle();
});
watch(
  () => store.tileBoundaries,
  (value) => {
    if (map) map.showTileBoundaries = value;
  },
);
watch(
  () => store.collisionBoxes,
  (value) => {
    if (map) map.showCollisionBoxes = value;
  },
);

onMounted(() => {
  if (!container.value) return;
  try {
    setWorkerUrl(workerUrl);
    addProtocol("pmtiles", protocol.tile);
    map = new LibreMap({
      container: container.value,
      attributionControl: false,
      center: store.config.initialCenter,
      zoom: store.config.initialZoom,
      style: {
        version: 8,
        sources: {},
        layers: [{ id: "empty", type: "background", paint: { "background-color": "#e8ede9" } }],
      },
      locale: {
        "ScaleControl.Meters": "米",
        "ScaleControl.Kilometers": "千米",
        "AttributionControl.ToggleAttribution": "地图版权",
        "GeolocateControl.FindMyLocation": "定位到我的位置",
        "GeolocateControl.LocationNotAvailable": "无法获取位置",
      },
    });
    // MapLibre 实例由本 Widget 唯一持有和释放，不进入深层响应式状态。
    Global.XMap = map;
    map.addControl(new AttributionControl({ compact: false }), "bottom-right");
    map.addControl(new ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");
    geolocate = new GeolocateControl({
      positionOptions: { enableHighAccuracy: true, timeout: 10000 },
      trackUserLocation: false,
    });
    map.addControl(geolocate);
    geolocate.on("error", (event: { code: number }) =>
      Global.Message.warn(
        event.code === 1
          ? "未获得位置权限，请使用经纬度定位。"
          : "无法获取当前位置，请检查定位服务或输入经纬度。",
      ),
    );
    map.on("error", (event) => {
      if (!disposed && active && !candidate)
        store.report(
          "部分地图资源加载失败，请检查瓦片、字体或图标服务。",
          event.error.message,
          true,
        );
    });
    map.on("idle", () => {
      if (store.phase === "loading" && active && !candidate && !store.error) store.phase = "ready";
    });
    map.on("moveend", () => {
      if (map) store.zoom = map.getZoom();
    });
    map.on("mousemove", (event) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        store.coordinates = [event.lngLat.lng, event.lngLat.lat];
        frame = 0;
      });
    });
    map.on("style.load", () => {
      map?.setProjection({ type: store.globe ? "globe" : "mercator" });
    });
    observer = new ResizeObserver(() => map?.resize());
    observer.observe(container.value);
    store.mapReady = true;
    OnEventHandler(PMTILES_COMMAND, commandHandler);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOnline);
    store.load({ kind: "url", url: store.url });
  } catch (cause) {
    store.report("地图初始化失败，请确认浏览器支持 WebGL。", String(cause));
  }
});
onUnmounted(() => {
  disposed = true;
  sequence++;
  candidate?.controller.abort();
  active?.controller.abort();
  clearTimeout(renderTimeout);
  cancelAnimationFrame(frame);
  observer?.disconnect();
  OffEventHandler(PMTILES_COMMAND, commandHandler);
  window.removeEventListener("online", onOnline);
  window.removeEventListener("offline", onOnline);
  marker?.remove();
  if (Global.XMap === map) Global.XMap = undefined;
  map?.remove();
  protocol.tiles.clear();
  removeProtocol("pmtiles");
  store.mapReady = false;
});
</script>

<template><div ref="mapContainer" class="pmtiles-map" aria-label="PMTiles 交互地图" /></template>

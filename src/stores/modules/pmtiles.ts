import { computed, shallowRef } from "vue";
import { defineStore } from "pinia";
import { Global } from "xframelib";
import type {
  ArchiveInfo,
  LoadPhase,
  MapTheme,
  PmtilesConfig,
  SourceRequest,
  StyleRequest,
} from "@/models/pmtiles";

export const usePmtilesStore = defineStore("pmtiles", () => {
  const config = Global.Config.Pmtiles as PmtilesConfig;
  const url = shallowRef(config.defaultUrl);
  const theme = shallowRef<MapTheme>(config.defaultTheme);
  const language = shallowRef(config.defaultLanguage);
  const request = shallowRef<SourceRequest | null>(null);
  const requestId = shallowRef(0);
  const phase = shallowRef<LoadPhase>("empty");
  const archive = shallowRef<ArchiveInfo | null>(null);
  const error = shallowRef("");
  const detail = shallowRef("");
  const styleJson = shallowRef("");
  const styleUrl = shallowRef("");
  const styleSourceId = shallowRef("");
  const styleRequest = shallowRef<StyleRequest | null>(null);
  const requestedStyleSourceId = shallowRef("");
  const customStyleName = shallowRef("");
  const inspectorOpen = shallowRef(false);
  const inspectorTab = shallowRef("metadata");
  const tileBoundaries = shallowRef(false);
  const collisionBoxes = shallowRef(false);
  const online = shallowRef(navigator.onLine);
  const mapReady = shallowRef(false);
  const globe = shallowRef(false);
  const zoom = shallowRef(config.initialZoom);
  const coordinates = shallowRef<[number, number]>(config.initialCenter);
  const busy = computed(() => phase.value === "loading");
  const statusLabel = computed(
    () =>
      ({
        empty: "等待加载",
        loading: "正在加载",
        ready: "地图已就绪",
        partial: "部分资源未加载",
        error: "加载失败",
      })[phase.value],
  );
  function load(source: SourceRequest, style = styleRequest.value, sourceId = styleSourceId.value) {
    request.value = source;
    styleRequest.value = style;
    requestedStyleSourceId.value = sourceId.trim();
    requestId.value++;
  }
  function showInspector(tab = "metadata") {
    inspectorTab.value = tab;
    inspectorOpen.value = true;
  }
  function report(message: string, cause = "", partial = false) {
    error.value = message;
    detail.value = cause;
    phase.value = partial && archive.value ? "partial" : "error";
  }
  return {
    config,
    url,
    theme,
    language,
    request,
    requestId,
    phase,
    archive,
    error,
    detail,
    styleJson,
    styleUrl,
    styleSourceId,
    styleRequest,
    requestedStyleSourceId,
    customStyleName,
    inspectorOpen,
    inspectorTab,
    tileBoundaries,
    collisionBoxes,
    online,
    mapReady,
    globe,
    zoom,
    coordinates,
    busy,
    statusLabel,
    load,
    showInspector,
    report,
  };
});

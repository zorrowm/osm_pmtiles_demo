<script setup lang="ts">
defineOptions({ inheritAttrs: false });
import { onMounted, onUnmounted, shallowRef } from "vue";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
const store = usePmtilesStore();
const dragging = shallowRef(false);
let depth = 0;
function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}
function enter(event: DragEvent) {
  if (hasFiles(event)) {
    event.preventDefault();
    depth++;
    dragging.value = true;
  }
}
function over(event: DragEvent) {
  if (hasFiles(event)) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  }
}
function leave(event: DragEvent) {
  if (hasFiles(event)) {
    depth = Math.max(0, depth - 1);
    dragging.value = depth > 0;
  }
}
function reset() {
  depth = 0;
  dragging.value = false;
}
function drop(event: DragEvent) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  reset();
  const files = event.dataTransfer?.files;
  if (!files?.length) return;
  if (files.length !== 1) {
    store.report("请一次拖入一个 PMTiles 文件。");
    return;
  }
  const file = files[0]!;
  if (!file.name.toLowerCase().endsWith(".pmtiles")) {
    store.report("请拖入 .pmtiles 格式的底图文件。");
    return;
  }
  if (!store.mapReady) {
    store.report("地图尚未就绪，请稍后重试。");
    return;
  }
  store.load({ kind: "file", file });
}
onMounted(() => {
  window.addEventListener("dragenter", enter);
  window.addEventListener("dragover", over);
  window.addEventListener("dragleave", leave);
  window.addEventListener("drop", drop);
  window.addEventListener("blur", reset);
});
onUnmounted(() => {
  window.removeEventListener("dragenter", enter);
  window.removeEventListener("dragover", over);
  window.removeEventListener("dragleave", leave);
  window.removeEventListener("drop", drop);
  window.removeEventListener("blur", reset);
});
</script>

<template>
  <div v-if="dragging" class="drop-overlay" aria-live="polite">
    <div>
      <q-icon name="upload_file" size="48px" />
      <h2>松开以预览底图</h2>
      <p>本地 PMTiles 文件仅在浏览器中读取，不会上传</p>
    </div>
  </div>
  <div class="map-notifications" aria-live="polite">
    <div v-if="store.busy" class="map-loading floating-panel">
      <q-spinner size="20px" color="primary" /><span>正在读取底图与样式资源…</span>
    </div>
    <div v-if="!store.online" class="map-notice floating-panel">
      <q-icon name="wifi_off" /><span>网络已断开，在线瓦片和字体可能不可用。</span>
    </div>
    <div v-if="store.error" class="map-notice floating-panel" role="alert">
      <q-icon name="error_outline" />
      <div>
        <strong>{{ store.error }}</strong>
        <div class="notice-actions">
          <q-btn
            flat
            dense
            label="重试"
            :disable="!store.request || !store.mapReady"
            @click="store.request && store.load(store.request)"
          /><q-btn flat dense label="查看详情" @click="store.showInspector('settings')" />
          <q-btn
            v-if="store.archive && !store.customStyleName"
            flat
            dense
            label="配套样式"
            @click="store.showInspector('style')"
          />
        </div>
      </div>
    </div>
  </div>
</template>

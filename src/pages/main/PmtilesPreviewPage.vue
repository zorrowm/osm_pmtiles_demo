<script setup lang="ts">
import { onUnmounted, watch } from "vue";
import { LayoutContainer, type LayoutManager } from "xframelib";
import widgetConfig from "@/settings/widgetSetting";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
const store = usePmtilesStore();
const configs = widgetConfig.get("pmtilesLayout") ?? [];
let manager: LayoutManager | undefined;
function syncInspector() {
  if (store.inspectorOpen) manager?.loadWidget("PmtilesInspectorWidget");
  else manager?.unloadWidget("PmtilesInspectorWidget");
}
function onLoaded(event: { layoutManager: LayoutManager }) {
  manager = event.layoutManager;
  syncInspector();
}
watch(() => store.inspectorOpen, syncInspector);
onUnmounted(() => {
  manager = undefined;
});
</script>

<template>
  <main class="pmtiles-workspace">
    <LayoutContainer
      layout-i-d="pmtilesLayout"
      :widget-config="configs"
      @container-loaded="onLoaded"
    />
  </main>
</template>

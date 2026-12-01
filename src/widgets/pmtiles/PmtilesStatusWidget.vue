<script setup lang="ts">
import { computed } from "vue";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
const store = usePmtilesStore();
const dataVersion = computed(() => String(store.archive?.metadata.version ?? "—"));
const dataDate = computed(() =>
  String(store.archive?.metadata["planetiler:osm:osmosisreplicationtime"] ?? "").slice(0, 10),
);
</script>

<template>
  <footer class="workspace-status">
    <span class="status-indicator" :data-phase="store.phase"><i />{{ store.statusLabel }}</span>
    <span class="status-source" :title="store.archive?.name">{{
      store.archive ? String(store.archive.metadata.name || store.archive.name) : "尚未加载数据"
    }}</span>
    <span class="status-version"
      >数据 {{ dataVersion }}<template v-if="dataDate"> · {{ dataDate }}</template></span
    >
    <span class="status-spacer" />
    <span class="status-coordinate"
      >{{ store.coordinates[0].toFixed(5) }}, {{ store.coordinates[1].toFixed(5) }}</span
    >
    <span class="status-zoom">Z {{ store.zoom.toFixed(2) }}</span>
    <q-btn
      flat
      dense
      icon="data_object"
      label="样式 JSON"
      class="status-json"
      @click="store.showInspector('style')"
    />
  </footer>
</template>

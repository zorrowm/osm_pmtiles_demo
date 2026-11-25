<script setup lang="ts">
import { usePmtilesStore } from "@/stores/modules/pmtiles";
import { sendMapCommand } from "@/events/modules/PmtilesEvent";
import type { MapCommand } from "@/models/pmtiles";
const store = usePmtilesStore();
const tools: { icon: string; label: string; command: MapCommand["type"] }[] = [
  { icon: "add", label: "放大", command: "zoomIn" },
  { icon: "remove", label: "缩小", command: "zoomOut" },
  { icon: "navigation", label: "恢复正北与俯视", command: "north" },
  { icon: "public", label: "切换平面 / 地球", command: "projection" },
  { icon: "my_location", label: "定位到我的位置", command: "geolocate" },
  { icon: "home", label: "初始视角", command: "home" },
  { icon: "fullscreen", label: "全屏", command: "fullscreen" },
];
function run(command: MapCommand["type"]) {
  if (command !== "locate") sendMapCommand({ type: command });
}
</script>

<template>
  <nav class="map-controls floating-panel" aria-label="地图导航工具">
    <q-btn
      v-for="tool in tools"
      :key="tool.command"
      flat
      :icon="tool.icon"
      :aria-label="tool.label"
      :disable="!store.mapReady"
      :class="{ 'is-active': tool.command === 'projection' && store.globe }"
      @click="run(tool.command)"
      ><q-tooltip anchor="center left" self="center right">{{ tool.label }}</q-tooltip></q-btn
    >
  </nav>
</template>

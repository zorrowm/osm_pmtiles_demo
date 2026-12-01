<script setup lang="ts">
import { useTemplateRef } from "vue";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
import { sendMapCommand } from "@/events/modules/PmtilesEvent";
const store = usePmtilesStore();
const fileInput = useTemplateRef<HTMLInputElement>("fileInput");
const themes = [
  { label: "浅色", value: "light" },
  { label: "深色", value: "dark" },
  { label: "纯白", value: "white" },
  { label: "灰度", value: "grayscale" },
  { label: "纯黑", value: "black" },
];
const languages = [
  { label: "简体中文", value: "zh-Hans" },
  { label: "繁體中文", value: "zh-Hant" },
  { label: "English", value: "en" },
];
function loadUrl() {
  store.load({ kind: "url", url: store.url });
}
function openFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) store.load({ kind: "file", file });
  input.value = "";
}
</script>

<template>
  <header class="workspace-toolbar">
    <div class="brand">
      <q-icon name="layers" size="26px" />
      <div><strong>底图工作台</strong><span>PMTiles Explorer</span></div>
    </div>
    <form class="source-form" @submit.prevent="loadUrl">
      <q-input
        v-model="store.url"
        outlined
        dense
        class="url-input"
        aria-label="PMTiles 在线地址"
        placeholder="输入 PMTiles 地址"
        :disable="!store.mapReady"
      >
        <template #prepend><q-icon name="link" size="19px" /></template>
      </q-input>
      <q-btn
        type="submit"
        unelevated
        color="primary"
        label="加载"
        icon="arrow_forward"
        :loading="store.busy"
        :disable="!store.mapReady"
      />
      <q-btn
        flat
        icon="folder_open"
        aria-label="打开本地 PMTiles 文件"
        class="file-button"
        @click="fileInput?.click()"
        ><q-tooltip>打开本地 PMTiles 文件</q-tooltip></q-btn
      >
      <input
        ref="fileInput"
        type="file"
        accept=".pmtiles"
        class="sr-only"
        aria-label="选择本地 PMTiles 文件"
        @change="openFile"
      />
      <q-btn
        flat
        icon="palette"
        aria-label="加载配套样式"
        :class="{ 'is-active': store.customStyleName }"
        @click="store.showInspector('style')"
        ><q-tooltip
          >配套样式 · {{ store.customStyleName || "当前使用 Protomaps 默认样式" }}</q-tooltip
        ></q-btn
      >
    </form>
    <div class="toolbar-options">
      <q-btn
        flat
        dense
        no-caps
        icon="fit_screen"
        label="适配范围"
        :disable="!store.archive || store.busy"
        @click="sendMapCommand({ type: 'fit' })"
      />
      <div class="toolbar-separator" />
      <q-select
        v-model="store.theme"
        :options="themes"
        emit-value
        map-options
        dense
        outlined
        aria-label="底图风格"
        class="theme-select"
        :disable="Boolean(store.customStyleName)"
      />
      <q-select
        v-model="store.language"
        :options="languages"
        emit-value
        map-options
        dense
        outlined
        aria-label="地图标注语言"
        class="language-select"
        :disable="Boolean(store.customStyleName)"
      />
      <q-btn
        flat
        icon="tune"
        aria-label="打开诊断与设置"
        :class="{ 'is-active': store.inspectorOpen }"
        @click="store.inspectorOpen = !store.inspectorOpen"
        ><q-tooltip>诊断与设置</q-tooltip></q-btn
      >
    </div>
  </header>
</template>

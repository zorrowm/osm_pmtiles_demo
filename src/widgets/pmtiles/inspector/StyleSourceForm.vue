<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { storeToRefs } from "pinia";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
const store = usePmtilesStore();
const { styleUrl, styleSourceId, request, busy, styleRequest, customStyleName, error } =
  storeToRefs(store);
const styleFileInput = useTemplateRef<HTMLInputElement>("styleFileInput");
const isLocalStyle = computed(() => store.styleRequest?.kind === "file");
function loadStyleUrl() {
  if (store.request && store.styleUrl.trim())
    store.load(store.request, { kind: "url", url: store.styleUrl.trim() });
}
function openStyleFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file && store.request) {
    store.styleUrl = "";
    store.load(store.request, { kind: "file", file });
  }
  input.value = "";
}
function restoreStyle() {
  if (!store.request) return;
  store.styleUrl = "";
  store.styleSourceId = "";
  store.load(store.request, null);
}
</script>

<template>
  <h3>配套样式</h3>
  <p class="section-description">
    自定义数据请加载对应的 MapLibre style.json。样式中的矢量源将绑定到当前
    PMTiles，保留原有图层与配色。
  </p>
  <form class="style-source-form" @submit.prevent="loadStyleUrl">
    <q-input
      v-model="styleUrl"
      outlined
      dense
      label="style.json 地址"
      placeholder="https://example.com/style.json"
      :disable="!request || busy"
    />
    <q-input
      v-model="styleSourceId"
      outlined
      dense
      label="替换的数据源 ID（可选）"
      hint="仅有一个矢量源时自动选择；多个源时填写 sources 中的名称。"
      :disable="!request || busy"
    />
    <div class="style-import-actions">
      <q-btn
        type="submit"
        unelevated
        color="primary"
        label="应用样式"
        :disable="!request || !styleUrl.trim() || busy"
      />
      <q-btn
        outline
        icon="upload_file"
        label="打开 JSON"
        :disable="!request || busy"
        @click="styleFileInput?.click()"
      />
      <q-btn
        flat
        label="恢复默认"
        :disable="!request || !styleRequest || busy"
        @click="restoreStyle"
      />
    </div>
    <input
      ref="styleFileInput"
      type="file"
      accept=".json,application/json"
      class="sr-only"
      aria-label="选择本地样式 JSON"
      @change="openStyleFile"
    />
  </form>
  <p class="section-description" role="status">
    当前样式：{{ customStyleName || "Protomaps 默认样式" }}
    <template v-if="customStyleName">。主题和语言由配套样式控制。</template>
  </p>
  <p v-if="!request" class="section-description">请先在顶部加载 PMTiles 数据。</p>
  <p v-if="isLocalStyle" class="local-style-note">
    本地 JSON
    仅在浏览器读取。其相对资源地址以应用地址为基准，建议使用完整的字体、图标地址；在线样式则以
    style.json 地址为基准。
  </p>
  <div v-if="error" class="diagnostic-error" role="alert">{{ error }}</div>
</template>

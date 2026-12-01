<script setup lang="ts">
import { computed, onMounted, onUnmounted, useTemplateRef } from "vue";
import { copyToClipboard, Notify } from "quasar";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
import StyleSourceForm from "./inspector/StyleSourceForm.vue";
const store = usePmtilesStore();
const closeButton = useTemplateRef<{ $el: HTMLElement }>("closeButton");
let previousFocus: HTMLElement | null = null;
const metadataJson = computed(() => JSON.stringify(store.archive?.metadata ?? {}, null, 2));
const boundsLabel = computed(() =>
  store.archive?.bounds.map((value) => value.toFixed(4)).join(", "),
);
async function copyStyle() {
  try {
    await copyToClipboard(store.styleJson);
    Notify.create({ type: "positive", message: "样式 JSON 已复制", position: "top" });
  } catch {
    Notify.create({
      type: "warning",
      message: "复制失败，请手动选择并复制文本。",
      position: "top",
    });
  }
}
function downloadStyle() {
  const blob = new Blob([store.styleJson], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "basemap-style.json";
  link.click();
  URL.revokeObjectURL(url);
}
function keydown(event: KeyboardEvent) {
  if (event.key === "Escape") store.inspectorOpen = false;
}
onMounted(() => {
  previousFocus = document.activeElement as HTMLElement;
  closeButton.value?.$el.focus();
  window.addEventListener("keydown", keydown);
});
onUnmounted(() => {
  window.removeEventListener("keydown", keydown);
  previousFocus?.focus();
});
</script>

<template>
  <aside class="inspector-panel floating-panel" aria-label="底图诊断与设置">
    <header class="inspector-header">
      <div>
        <h2>底图诊断</h2>
        <p>数据、样式与渲染设置</p>
      </div>
      <q-btn
        ref="closeButton"
        flat
        round
        dense
        icon="close"
        aria-label="关闭诊断面板"
        @click="store.inspectorOpen = false"
      />
    </header>
    <q-tabs v-model="store.inspectorTab" dense active-color="primary" align="left" no-caps
      ><q-tab name="metadata" label="数据概览" /><q-tab name="style" label="样式 JSON" /><q-tab
        name="settings"
        label="渲染设置"
    /></q-tabs>
    <div class="inspector-content">
      <section v-if="store.inspectorTab === 'metadata'">
        <template v-if="store.archive">
          <h3>当前数据源</h3>
          <p class="source-name">{{ store.archive.name }}</p>
          <dl class="metadata-list">
            <dt>读取方式</dt>
            <dd>
              {{ store.archive.kind === "file" ? "本地文件 · 未上传" : "在线 URL · 按需读取" }}
            </dd>
            <dt>瓦片类型</dt>
            <dd>MVT 矢量瓦片</dd>
            <dt>缩放范围</dt>
            <dd>{{ store.archive.minZoom }} — {{ store.archive.maxZoom }}</dd>
            <dt>地理范围</dt>
            <dd>{{ boundsLabel }}</dd>
          </dl>
          <h3>原始元数据</h3>
          <pre class="json-view" tabindex="0">{{ metadataJson }}</pre>
        </template>
        <div v-else class="inspector-empty">
          <q-icon name="map" size="40px" />
          <p>加载底图后，查看范围、版本与元数据。</p>
        </div>
      </section>
      <section v-if="store.inspectorTab === 'style'">
        <StyleSourceForm />
        <h3>当前样式 JSON</h3>
        <p class="section-description">当前地图使用的 MapLibre Style Specification。</p>
        <p v-if="store.archive?.kind === 'file'" class="local-style-note">
          样式引用浏览器中的临时本地文件。部署前，请将 source URL 替换为可访问的 PMTiles 地址。
        </p>
        <div class="json-actions">
          <q-btn
            outline
            dense
            icon="content_copy"
            label="复制"
            :disable="!store.styleJson"
            @click="copyStyle"
          /><q-btn
            flat
            dense
            icon="download"
            label="下载 JSON"
            :disable="!store.styleJson"
            @click="downloadStyle"
          />
        </div>
        <pre class="json-view style-json" tabindex="0">{{
          store.styleJson || "尚未生成样式，请先加载底图。"
        }}</pre>
      </section>
      <section v-if="store.inspectorTab === 'settings'">
        <h3>地图调试</h3>
        <q-toggle v-model="store.tileBoundaries" label="显示瓦片边界" color="primary" /><q-toggle
          v-model="store.collisionBoxes"
          label="显示标注碰撞框"
          color="primary"
        />
        <h3>资源配置</h3>
        <p class="section-description">
          字体与图标地址由 SysConfig.js 配置。地图标注字体与界面字体分别加载。
        </p>
        <dl class="metadata-list">
          <dt>字体资源</dt>
          <dd class="resource-url">{{ store.config.glyphsUrl }}</dd>
          <dt>图标资源</dt>
          <dd class="resource-url">{{ store.config.spriteBaseUrl }}</dd>
          <dt>样式版本</dt>
          <dd>@protomaps/basemaps 5.7.2</dd>
        </dl>
        <h3>最近错误</h3>
        <div v-if="store.error" class="diagnostic-error">
          <strong>{{ store.error }}</strong>
          <pre>{{ store.detail }}</pre>
        </div>
        <p v-else class="section-description">暂无错误</p>
      </section>
    </div>
  </aside>
</template>

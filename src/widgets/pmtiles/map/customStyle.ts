import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import type { StyleSpecification } from "maplibre-gl";
import type { StyleRequest } from "@/models/pmtiles";
import { validateUrl } from "./validation";

/** 样式和归档共享切换取消信号，在线资源按最终响应地址解析相对路径。 */
export async function loadCustomStyle(request: StyleRequest, signal: AbortSignal, timeout: number) {
  let baseUrl = document.baseURI;
  let value: unknown;
  const combined = AbortSignal.any([signal, AbortSignal.timeout(timeout)]);
  combined.throwIfAborted();
  try {
    if (request.kind === "file") {
      value = JSON.parse(await request.file.text());
    } else {
      const url = validateUrl(request.url, baseUrl);
      const response = await fetch(url, { signal: combined });
      if (!response.ok) throw new Error(`样式请求失败（HTTP ${response.status}）。`);
      baseUrl = response.url || url;
      value = await response.json();
    }
  } catch (cause) {
    if (cause instanceof SyntaxError)
      throw new Error("样式文件不是有效的 JSON，请检查 style.json。");
    throw cause;
  }
  combined.throwIfAborted();
  return { value, baseUrl, name: request.kind === "file" ? request.file.name : request.url };
}

/** 保留 source id 与 source-layer，仅将指定矢量源绑定到当前 PMTiles。 */
export function prepareCustomStyle(value: unknown, key: string, baseUrl: string, targetId = "") {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("请选择 MapLibre version 8 样式 JSON。");
  const style = structuredClone(value) as StyleSpecification;
  if (
    style.version !== 8 ||
    !style.sources ||
    typeof style.sources !== "object" ||
    Array.isArray(style.sources) ||
    !Array.isArray(style.layers)
  )
    throw new Error("样式必须为 MapLibre version 8，且包含 sources 和 layers。");
  const vectorIds = Object.entries(style.sources)
    .filter(([, source]) => source?.type === "vector")
    .map(([id]) => id);
  if (!vectorIds.length) throw new Error("样式中没有可绑定 PMTiles 的 vector 数据源。");
  if (!targetId && vectorIds.length > 1)
    throw new Error(`样式包含多个矢量数据源，请填写要替换的源 ID：${vectorIds.join("、")}。`);
  const sourceId = targetId || vectorIds[0]!;
  if (!vectorIds.includes(sourceId)) throw new Error(`样式中不存在矢量数据源“${sourceId}”。`);
  const source = style.sources[sourceId]!;
  if (source.type !== "vector") throw new Error("请选择 vector 类型的数据源。");
  // 范围、缩放与 XYZ scheme 改由 PMTiles 的 TileJSON 提供，防止旧数据源限制新档案。
  const { attribution, promoteId, volatile: isVolatile } = source;
  style.sources[sourceId] = {
    type: "vector",
    url: `pmtiles://${key}`,
    ...(attribution !== undefined ? { attribution } : {}),
    ...(promoteId !== undefined ? { promoteId } : {}),
    ...(isVolatile !== undefined ? { volatile: isVolatile } : {}),
  };

  // URL() 会编码模板括号；MapLibre 需要保留原始 {fontstack}/{z} 等占位符。
  const absolute = (url: string) =>
    /^[a-z][a-z\d+.-]*:/i.test(url)
      ? url
      : new URL(url, baseUrl).href.replace(/%7B/gi, "{").replace(/%7D/gi, "}");
  if (style.glyphs) style.glyphs = absolute(style.glyphs);
  if (typeof style.sprite === "string") style.sprite = absolute(style.sprite);
  else if (Array.isArray(style.sprite))
    style.sprite = style.sprite.map((sprite) => ({ ...sprite, url: absolute(sprite.url) }));
  for (const entry of Object.values(style.sources)) {
    if (!entry || typeof entry !== "object") continue;
    if ("url" in entry && typeof entry.url === "string") entry.url = absolute(entry.url);
    if ("tiles" in entry && Array.isArray(entry.tiles)) entry.tiles = entry.tiles.map(absolute);
    if (entry.type === "geojson" && typeof entry.data === "string")
      entry.data = absolute(entry.data);
    if (entry.type === "video") entry.urls = entry.urls.map(absolute);
  }
  const errors = validateStyleMin(style);
  if (errors.length)
    throw new Error(`样式校验失败：${errors.map((error) => error.message).join("；")}`);
  return { style, sourceId };
}

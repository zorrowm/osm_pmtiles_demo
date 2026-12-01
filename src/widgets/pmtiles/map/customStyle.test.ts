import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCustomStyle, prepareCustomStyle } from "./customStyle";

const example = () => ({
  version: 8,
  glyphs: "./fonts/{fontstack}/{range}.pbf",
  sprite: "./sprites/icons",
  sources: { custom: { type: "vector", tiles: ["./tiles/{z}/{x}/{y}.pbf"], scheme: "tms" } },
  layers: [
    {
      id: "roads",
      type: "line",
      source: "custom",
      "source-layer": "public.roads",
      paint: { "line-color": "#ff0000" },
    },
  ],
});
afterEach(() => vi.unstubAllGlobals());

describe("配套 MapLibre 样式", () => {
  it("绑定自定义 PMTiles，保留源名称、图层和绘制规则，并清除原瓦片入口", () => {
    const original = example();
    const { style, sourceId } = prepareCustomStyle(
      original,
      "local-test.pmtiles",
      "https://example.com/maps/style.json",
    );
    expect(sourceId).toBe("custom");
    expect(style.sources.custom).toEqual({ type: "vector", url: "pmtiles://local-test.pmtiles" });
    expect(style.layers).toEqual(original.layers);
    expect(original.sources.custom.tiles).toBeDefined();
    expect(style.glyphs).toBe("https://example.com/maps/fonts/{fontstack}/{range}.pbf");
    expect(style.sprite).toBe("https://example.com/maps/sprites/icons");
  });
  it("多个矢量源要求明确指定，仅替换选中的源", () => {
    const input = example();
    Object.assign(input.sources, { overlay: { type: "vector", url: "./overlay.json" } });
    expect(() => prepareCustomStyle(input, "a", "https://example.com/style.json")).toThrow(
      "多个矢量数据源",
    );
    const { style } = prepareCustomStyle(input, "a", "https://example.com/style.json", "custom");
    expect(style.sources.overlay).toMatchObject({ url: "https://example.com/overlay.json" });
    expect(() =>
      prepareCustomStyle(input, "a", "https://example.com/style.json", "missing"),
    ).toThrow("missing");
  });
  it("支持多个 sprite 与其他类型的数据源，保留绝对资源地址", () => {
    const input = { ...example(), sprite: [{ id: "icons", url: "../sprites/dark" }] };
    Object.assign(input.sources, { places: { type: "geojson", data: "./places.json" } });
    input.glyphs = "https://fonts.example.com/{fontstack}/{range}.pbf";
    const { style } = prepareCustomStyle(input, "a", "https://example.com/maps/style.json");
    expect(style.sprite).toEqual([{ id: "icons", url: "https://example.com/sprites/dark" }]);
    expect(style.sources.places).toMatchObject({ data: "https://example.com/maps/places.json" });
    expect(style.glyphs).toBe(input.glyphs);
  });
  it("拒绝错误版本、缺失图层、无矢量源与无效绘制规则", () => {
    for (const value of [
      null,
      {},
      { ...example(), version: 7 },
      { ...example(), layers: null },
      { ...example(), sources: {} },
    ]) {
      expect(() => prepareCustomStyle(value, "a", "https://example.com/style.json")).toThrow();
    }
    const input = example();
    input.layers[0]!.paint["line-color"] = "invalid-color";
    expect(() => prepareCustomStyle(input, "a", "https://example.com/style.json")).toThrow(
      "样式校验失败",
    );
  });
  it("在线样式以重定向后的 URL 解析相对资源", async () => {
    vi.stubGlobal("document", { baseURI: "https://app.example.com/" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        url: "https://cdn.example.com/maps/style.json",
        json: async () => example(),
      }),
    );
    const loaded = await loadCustomStyle(
      { kind: "url", url: "https://example.com/style.json" },
      new AbortController().signal,
      1000,
    );
    expect(loaded.baseUrl).toBe("https://cdn.example.com/maps/style.json");
  });
  it("本地 JSON 可读取；HTTP 和 JSON 错误给出明确提示", async () => {
    vi.stubGlobal("document", { baseURI: "https://app.example.com/" });
    const loaded = await loadCustomStyle(
      { kind: "file", file: new File([JSON.stringify(example())], "style.json") },
      new AbortController().signal,
      1000,
    );
    expect(loaded.name).toBe("style.json");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(
      loadCustomStyle({ kind: "url", url: "./style.json" }, new AbortController().signal, 1000),
    ).rejects.toThrow("样式请求失败（HTTP 404）");
    await expect(
      loadCustomStyle(
        { kind: "file", file: new File(["{"], "style.json") },
        new AbortController().signal,
        1000,
      ),
    ).rejects.toThrow("有效的 JSON");
  });
  it("切换取消信号传递给在线样式请求", async () => {
    vi.stubGlobal("document", { baseURI: "https://app.example.com/" });
    let requestSignal: AbortSignal | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url, options) =>
          new Promise((_resolve, reject) => {
            requestSignal = options.signal;
            requestSignal!.addEventListener("abort", () => reject(requestSignal!.reason));
          }),
      ),
    );
    const controller = new AbortController();
    const pending = loadCustomStyle({ kind: "url", url: "./style.json" }, controller.signal, 1000);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(requestSignal?.aborted).toBe(true);
  });
});

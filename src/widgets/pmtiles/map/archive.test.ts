import { afterEach, describe, expect, it, vi } from "vitest";
import { createArchive } from "./archive";
// 本地二进制测试档案生成器，不参与应用构建。
import { makeTestArchive } from "../../../../scripts/test-archive.mjs";

afterEach(() => vi.unstubAllGlobals());
describe("PMTiles 文件读取与生命周期", () => {
  it("真实解码本地文件头、元数据和 z0 瓦片", async () => {
    const source = createArchive(
      { kind: "file", file: new File([makeTestArchive()], "map.pmtiles") },
      1000,
    );
    const header = await source.archive.getHeader();
    expect([header.specVersion, header.minLon, header.maxLat, header.tileType]).toEqual([
      3, -180, 85, 1,
    ]);
    expect(await source.archive.getMetadata()).toMatchObject({
      name: "本地测试底图",
      version: "test-v3",
    });
    expect((await source.archive.getZxy(0, 0, 0))?.data.byteLength).toBeGreaterThan(0);
  });
  it("同名文件不会共享协议 key 和缓存", async () => {
    const a = createArchive(
      { kind: "file", file: new File([makeTestArchive("档案甲")], "map.pmtiles") },
      1000,
    );
    const b = createArchive(
      { kind: "file", file: new File([makeTestArchive("档案乙")], "map.pmtiles") },
      1000,
    );
    expect(a.key).not.toBe(b.key);
    expect(await a.archive.getMetadata()).toMatchObject({ name: "档案甲" });
    expect(await b.archive.getMetadata()).toMatchObject({ name: "档案乙" });
  });
  it("取消归档读取会传递到头部网络请求", async () => {
    vi.stubGlobal("document", { baseURI: "http://localhost/" });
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
    const source = createArchive({ kind: "url", url: "https://example.com/a.pmtiles" }, 1000);
    const pending = source.archive.getHeader();
    source.controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(requestSignal?.aborted).toBe(true);
  });
});

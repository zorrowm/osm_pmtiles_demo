import { FetchSource, FileSource, PMTiles, type Source, type RangeResponse } from "pmtiles";
import type { SourceRequest } from "@/models/pmtiles";
import { validateUrl } from "./validation";

/** 为文件提供独立标识，并让头部、元数据、瓦片请求都服从超时和切换取消。 */
export function createArchive(request: SourceRequest, timeout: number, transportUrl?: string) {
  const controller = new AbortController();
  const source: Source =
    request.kind === "file"
      ? new FileSource(request.file)
      : new FetchSource(validateUrl(transportUrl || request.url, document.baseURI));
  const key = request.kind === "file" ? `local-${crypto.randomUUID()}.pmtiles` : source.getKey();
  const scopedSource: Source = {
    getKey: () => key,
    async getBytes(offset, length, signal, etag): Promise<RangeResponse> {
      const combined = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(timeout),
        ...(signal ? [signal] : []),
      ]);
      combined.throwIfAborted();
      const result = await source.getBytes(offset, length, combined, etag);
      combined.throwIfAborted();
      return result;
    },
  };
  return { archive: new PMTiles(scopedSource), controller, key };
}

export function explainError(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : String(cause);
  if (/timeout|timed out/i.test(message)) return "请求超时，请检查网络连接或更换数据地址。";
  if (/404/.test(message)) return "找不到底图文件，请检查地址是否正确。";
  if (/403|401/.test(message)) return "没有权限访问此底图，请检查资源访问权限。";
  if (/range|206|content-length/i.test(message))
    return "服务器未正确支持字节范围请求，请检查 Range 与跨域配置。";
  if (/fetch|network|load failed/i.test(message))
    return "无法访问底图资源，请检查网络、跨域（CORS）与服务地址。";
  if (/magic|version|invalid|header|out of bounds/i.test(message))
    return "文件不是受支持的 PMTiles，或文件内容已损坏。";
  return message;
}

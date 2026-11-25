import { describe, expect, it } from "vitest";
import { parseCoordinates, validateUrl } from "./validation";

describe("定位输入", () => {
  it("接受中文分隔符、空格、零点和边界坐标", () => {
    expect(parseCoordinates("116.391，39.907")).toEqual([116.391, 39.907]);
    expect(parseCoordinates("0 0")).toEqual([0, 0]);
    expect(parseCoordinates("-180, 90")).toEqual([-180, 90]);
  });
  it.each(["", "116,", ",39", "181 30", "120 -91", "abc,20", "20,30,40", "Infinity 0"])(
    "拒绝非法坐标 %s",
    (value) => {
      expect(() => parseCoordinates(value)).toThrow();
    },
  );
});
describe("PMTiles URL", () => {
  it("正确处理部署子目录和带签名查询参数的地址", () => {
    expect(validateUrl("./basemap/v4.pmtiles", "https://example.com/maps/")).toBe(
      "https://example.com/maps/basemap/v4.pmtiles",
    );
    expect(validateUrl("https://example.com/archive?key=a%2Fb", "https://localhost/")).toBe(
      "https://example.com/archive?key=a%2Fb",
    );
  });
  it.each([
    "",
    "javascript:alert(1)",
    "file:///map.pmtiles",
    "https://user:password@example.com/map.pmtiles",
  ])("拒绝无效或不支持的 URL %s", (value) => {
    expect(() => validateUrl(value, "https://localhost/")).toThrow();
  });
});

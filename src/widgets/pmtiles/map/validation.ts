export function validateUrl(value: string, base: string): string {
  if (!value.trim()) throw new Error("请输入 PMTiles 地址，或打开本地文件。");
  const url = new URL(value.trim(), base);
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("仅支持 HTTP / HTTPS 地址，本地文件请使用“打开文件”。");
  if (url.username || url.password) throw new Error("请使用不含用户名与密码的资源地址。");
  return url.href;
}
export function parseCoordinates(input: string): [number, number] {
  const values = input.trim().split(/[,，\s]+/);
  const [longitude, latitude] = values.map(Number);
  if (
    values.length !== 2 ||
    values.some((value) => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude! < -180 ||
    longitude! > 180 ||
    latitude! < -90 ||
    latitude! > 90
  ) {
    throw new Error("请输入有效经纬度，例如 116.391, 39.907；经度 ±180，纬度 ±90。");
  }
  return [longitude!, latitude!];
}

// 一枚 z0 MVT 的独立 PMTiles v3 测试档案，不包含第三方数据。
export function makeTestArchive(name = '本地测试底图') {
  const layer = Buffer.from([0x0a, 5, ...Buffer.from('earth'), 0x28, 0x80, 0x20, 0x78, 2]);
  const tile = Buffer.from([0x1a, layer.length, ...layer]);
  const directory = Buffer.from([1, 0, 1, tile.length, 1]);
  const metadata = Buffer.from(JSON.stringify({ name, version: 'test-v3', vector_layers: [{ id: 'earth', fields: {} }] }));
  const header = Buffer.alloc(127);
  header.write('PMTiles'); header[7] = 3;
  const metadataOffset = 127 + directory.length;
  const tileOffset = metadataOffset + metadata.length;
  const values = { 8: 127, 16: directory.length, 24: metadataOffset, 32: metadata.length, 40: tileOffset, 48: 0, 56: tileOffset, 64: tile.length, 72: 1, 80: 1, 88: 1 };
  for (const [offset, value] of Object.entries(values)) header.writeBigUInt64LE(BigInt(value), Number(offset));
  header[96] = 1; header[97] = 1; header[98] = 1; header[99] = 1;
  header[100] = 0; header[101] = 0;
  header.writeInt32LE(-1800000000, 102); header.writeInt32LE(-850000000, 106);
  header.writeInt32LE(1800000000, 110); header.writeInt32LE(850000000, 114);
  return Buffer.concat([header, directory, metadata, tile]);
}

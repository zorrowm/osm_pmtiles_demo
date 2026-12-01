# PMTiles 底图工作台

基于 **Vue 3 + Quasar CLI / Vite + xframelib Widget + MapLibre GL + PMTiles + Protomaps** 的中文底图预览与调试应用。

## 运行

需要 Node.js 22.12+、pnpm。

```powershell
pnpm.cmd install
pnpm.cmd exec quasar prepare
pnpm.cmd dev
```

打开 http://localhost:9000 。默认加载 https://latest.protomaps.com/v4.pmtiles ，支持在线地址、本地文件选择与拖放。

```powershell
pnpm.cmd typecheck
pnpm.cmd lint:check
pnpm.cmd test
pnpm.cmd build
pnpm.cmd start
```

构建产物在 `dist/spa`。`pnpm.cmd start` 默认在 http://localhost:9001 提供构建预览，并为默认演示源提供固定地址的 Range 转发。Hash 路由支持静态部署。

## 使用

- 顶部输入 URL 并加载，文件夹按钮打开本地文件，或把一个 `.pmtiles` 文件拖入页面。
- 自定义数据加载后，点击顶部调色板按钮（“配套样式”），填写对应的 `style.json` URL 并“应用样式”，或“打开 JSON”选择本地样式。也可从诊断面板的“样式 JSON”页进入。
- 样式只有一个 `vector` 源时自动绑定当前 PMTiles；有多个矢量源时，在“替换的数据源 ID”中填写 `sources` 下需要替换的名称，其他源保持原样。样式的 `source-layer` 必须与 PMTiles 元数据中的图层名称匹配。
- 配套样式启用后，更换 PMTiles 会继续使用该样式；主题和语言由该样式控制。“恢复默认”重新启用 Protomaps 样式与主题、语言选择。样式读取或校验失败时保留当前地图及已应用样式。
- 在线样式的相对字体、图标与其他数据源地址按最终 `style.json` URL（包含重定向）解析。本地 JSON 中相对地址以应用地址为基准，建议改用完整资源地址。本地 PMTiles 和本地 JSON 均不会上传。
- “适配范围”使用文件头范围定位；主题选择支持浅色、深色、纯白、灰度、纯黑。
- 标注默认简体中文，地图实际名称取决于底图中可用的语言字段。
- 左上角输入 `116.391, 39.907`（经度在前），按 Enter 定位。
- 右侧提供缩放、正北、平面 / 地球投影、浏览器定位、初始视角、全屏。
- 诊断面板包含元数据、样式 JSON 复制 / 下载、瓦片边界、标注碰撞框与资源错误。
- 本地文件不会上传；其导出样式中的临时 source URL 需替换后才能部署使用。

## 配置与资源

运行时配置集中在 `public/SysConfig.js`，业务配置放在 `Pmtiles` 字段：默认 URL、glyphsUrl、spriteBaseUrl、初始视角与请求超时；`UI` 仅保留 xframelib 所需的站点标题和日志开关。不要把私密凭据放入公开前端配置。

远程 PMTiles 服务器必须支持 HTTP Range 与 CORS；在线样式及其引用资源也须允许跨域访问。全量下载不是本应用的工作方式。支持 MVT 矢量 PMTiles，默认使用 Protomaps 样式，其他 schema 可加载对应的 MapLibre version 8 样式；栅格 PMTiles 不受支持。

验证时默认公共演示源未返回 CORS 头，因此 `Pmtiles.demoProxyUrl` 配置了同源转发路径。Quasar 开发服务和 `scripts/serve.mjs` 均只转发到固定的 `latest.protomaps.com/v4.pmtiles`。直接静态部署时，应提供对应反向代理，或将 `demoProxyUrl` 设为空字符串并将默认 URL 改为支持 CORS 的 PMTiles 服务。子目录部署请同步配置同一路径下的代理。生产预览转发限制单次字节范围，禁止整库下载与任意上游代理。

界面使用系统中文字体。地图 glyphs 默认来自 basemaps-assets，Sprite 按浅 / 深主题匹配；本地 PMTiles 不等于完整离线。离线部署须同时提供字体、图标及其配置地址。

`src/settings/widgetSetting/pmtiles.ts` 通过模板的平铺聚合机制注册独立 Widgets。首版为匿名公共工具，以独立布局明确加载其配置，不引入后台登录权限链。状态位于 `src/stores/modules/pmtiles.ts`，地图命令位于 `src/events/modules/PmtilesEvent.ts`。地图容器不加载模板中的 Cesium / OpenLayers / 二三维联动示例。

参考：`D:/OpenSource/basemaps` 与 `D:/个人/ZorrowmGithub/vue-widget-quasar-clivite-template前端开发模板`。使用 Protomaps 样式生成包 5.7.2，未复制其 Solid 应用。

## 归属与许可证

地图中保留 **Protomaps © OpenStreetMap** 归属。底图数据受 ODbL 等上游数据许可约束。Protomaps 样式设计为 CC0，代码 BSD-3-Clause，详见 `THIRD_PARTY_NOTICES.md` 与依赖包许可证。部署和再分发时继续保留对应声明。

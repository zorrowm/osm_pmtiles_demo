# 实施与验收

## 范围

中文底图预览调试，URL / 本地文件，五种 Protomaps 风格、标注语言、坐标定位、浏览器定位、全屏、地球投影、元数据、JSON 导出、瓦片边界和标注碰撞框。

## 架构

pmtilesLayout → LayoutContainer → settings/widgetSetting/pmtiles.ts 中动态注册的 Widgets。地图为 centerBack，工具、搜索、诊断和文件拖放为 centerFront，顶部工具栏和底部状态栏分别为 top / bottom。只读状态与交互选项放 Pinia；命令走带命名空间的事件总线。地图及本地文件独立于 Vue 深层响应式代理。

## 阶段

1. 模板工程与 Widget 注册。
2. 可取消、超时、并发防覆盖的 PMTiles 读取与 MapLibre 渲染。
3. Protomaps 风格、中文标注、字体与 Sprite 配置。
4. 中文 UI、坐标定位、诊断和本地文件。
5. 类型、格式、单元、生产构建和浏览器验证。

## 验收矩阵

- 默认全球 PMTiles 能显示中国初始视角，归属可见。
- URL 和本地 PMTiles 可以加载；适配 header bounds；本地文件不上传。
- 有效坐标定位，非法经纬度明确提示。
- 主题与语言切换后保留当前视角与调试开关。
- 加载失败支持中文提示、重试与诊断；失败输入不替换原有有效底图。
- 快速连续切换数据不让旧请求覆盖新结果。
- 同名本地文件获得独立 key。
- 卸载停止请求、事件、Observer、地图实例与协议。
- 手机 390px、平板、桌面无横向溢出，透明覆盖层不拦截地图操作。
- typecheck、lint:check、test、build 通过。

完整离线资源包、城市搜索、在线样式版本浏览不属于首版。离线部署须自行提供中文 glyphs、Sprite 与 PMTiles HTTP Range 服务。

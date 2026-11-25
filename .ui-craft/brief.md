# PMTiles 底图工作台

面向 GIS 开发人员的底图预览与调试工具。用户已确认浅色中文界面、地图占主体、紧凑工具栏、诊断抽屉、系统中文字体；首版支持 URL 和本地 PMTiles，坐标定位，城市搜索后续配置。

采用 xframelib Widget + Quasar CLI + MapLibre + PMTiles + Protomaps。Widget 独立注册，以 Pinia 共享状态、事件总线发送地图命令。地图实例由地图 Widget 唯一创建与销毁。

地图样式参考 D:/OpenSource/basemaps；模板来自 D:/个人/ZorrowmGithub/vue-widget-quasar-clivite-template前端开发模板。保留模板 index.html、public/css 与完整 SysConfig 初始化行为。只在当前工作区开发。

视觉：白色中性工具栏、琥珀色主操作；系统中文字体；工具界面字体与地图 glyphs 分开配置。低强度动效，支持减少动画。

const SysConfig = {
  Pmtiles: {
    defaultUrl: "https://latest.protomaps.com/v4.pmtiles",
    demoProxyUrl: "./basemap/v4.pmtiles",
    glyphsUrl: "https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf",
    spriteBaseUrl: "https://protomaps.github.io/basemaps-assets/sprites/v4",
    defaultTheme: "light",
    defaultLanguage: "zh-Hans",
    initialCenter: [105, 32],
    initialZoom: 3.2,
    requestTimeoutMs: 20000,
  },
  UI: {
    SiteTitle: "PMTiles 底图工作台",
    ProductLog: false,
  },
  ServiceURL: {
    LoginAuthURL:"",
  }
};

globalThis.SysConfig = SysConfig;
document.title = SysConfig.UI.SiteTitle;

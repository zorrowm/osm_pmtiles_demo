import { defineConfig } from "#q-app";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig(() => ({
  boot: ["initXframe"],
  css: ["pmtiles.scss"],
  extras: ["material-icons"],
  build: {
    target: { browser: "baseline-widely-available", node: "node22" },
    typescript: { strict: true, vueShim: true },
    vueRouterMode: "hash",
    publicPath: "./",
    vitePlugins: [["vite-plugin-xframelib", {}]],
    extendViteConf(viteConf) {
      viteConf.plugins?.push(...nodePolyfills({ include: ["path", "stream", "util"] }));
    },
  },
  devServer: {
    port: 9000,
    open: false,
    proxy: {
      "/basemap/v4.pmtiles": {
        target: "https://latest.protomaps.com",
        changeOrigin: true,
        rewrite: () => "/v4.pmtiles",
      },
    },
  },
  framework: { lang: "zh-CN", plugins: ["Notify"] },
}));

import type { RouteRecordRaw } from "vue-router";
export default [
  {
    path: "/",
    name: "pmtiles",
    component: () => import("@/pages/main/PmtilesPreviewPage.vue"),
    meta: { title: "PMTiles 底图工作台" },
  },
] satisfies RouteRecordRaw[];

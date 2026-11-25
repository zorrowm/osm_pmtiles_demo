import { defineRouter } from "#q-app";
import { createRouter, createWebHashHistory } from "vue-router";
import pmtilesRoutes from "./main/modules/pmtiles";

export default defineRouter(() =>
  createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes: [...pmtilesRoutes, { path: "/:pathMatch(.*)*", redirect: "/" }],
  }),
);

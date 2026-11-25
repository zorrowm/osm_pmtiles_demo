import { globFilterLayoutWidgetConfig } from "xframelib";
import type { IWidgetConfig } from "xframelib";
const modules = import.meta.glob("./*.ts", { eager: true, import: "default" });
export default globFilterLayoutWidgetConfig(modules, import.meta.env.PROD) as Map<
  string,
  IWidgetConfig[]
>;

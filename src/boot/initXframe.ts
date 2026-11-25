import "xframelib/dist/index.css";
import { defineBoot } from "#q-app";
import { Notify } from "quasar";
import { init } from "xframelib";

export default defineBoot(async () => {
  // 模板 HTML 异步加载 SysConfig；在初始化框架前等待脚本完成。
  if (!(globalThis as Record<string, unknown>).SysConfig) {
    const script = document.querySelector<HTMLScriptElement>('script[src^="SysConfig.js"]');
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error("运行时配置加载超时，请刷新页面")),
        15000,
      );
      const finish = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      script?.addEventListener("load", finish, { once: true });
      script?.addEventListener(
        "error",
        () => {
          window.clearTimeout(timeout);
          reject(new Error("无法读取 SysConfig.js"));
        },
        { once: true },
      );
    });
  }
  const notify = (type: string) => (message: string) =>
    Notify.create({ type, message, position: "top", timeout: 4000 });
  init(
    {
      info: notify("info"),
      success: notify("positive"),
      warning: notify("warning"),
      warn: notify("warning"),
      error: notify("negative"),
    },
    "osm-pmtiles-demo-0.1",
    "osm-pmtiles-demo",
  );
});

import { Global, type Handler } from "xframelib";
export function OnEventHandler(event: string, handler: Handler) {
  Global.EventBus.on(event, handler);
}
export function OffEventHandler(event: string, handler: Handler) {
  Global.EventBus.off(event, handler);
}
export function EmitMsg(event: string, data: unknown) {
  Global.EventBus.emit(event, data);
}

import { EmitMsg } from "@/events";
import type { MapCommand } from "@/models/pmtiles";
export const PMTILES_COMMAND = "pmtilesLayout:command";
export function sendMapCommand(command: MapCommand) {
  EmitMsg(PMTILES_COMMAND, command);
}

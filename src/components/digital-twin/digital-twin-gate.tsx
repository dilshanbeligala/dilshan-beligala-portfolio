import { statSync } from "node:fs";
import { join } from "node:path";
import { DigitalTwin } from "./digital-twin";

export function DigitalTwinGate() {
  // Preview the new character without changing the existing production hologram.
  const flag = process.env.DIGITAL_TWIN_ENABLED;
  if (flag === "false" || (flag !== "true" && process.env.VERCEL_ENV !== "preview")) return null;
  const asset = statSync(join(process.cwd(), "public", "models", "dilshan-character.glb"), { throwIfNoEntry: false });
  if (!asset?.isFile() || asset.size <= 0 || asset.size > 5 * 1024 * 1024) return null;
  return <DigitalTwin />;
}

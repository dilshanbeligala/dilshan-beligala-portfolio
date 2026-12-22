import { DigitalTwin } from "./digital-twin";

export function DigitalTwinGate() {
  return process.env.DIGITAL_TWIN_ENABLED === "false" ? null : <DigitalTwin />;
}

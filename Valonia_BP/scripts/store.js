// Small JSON persistence layer over world dynamic properties.
import { world } from "@minecraft/server";

const PREFIX = "valonia:";

export function loadJSON(key, fallback) {
  try {
    const raw = world.getDynamicProperty(PREFIX + key);
    if (typeof raw !== "string") return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    world.setDynamicProperty(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

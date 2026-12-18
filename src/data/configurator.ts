/**
 * Configurator helpers: shareable URL query state <-> catalogue build.
 *
 * Query schema (all optional, unknown values fall back to defaults):
 *   ?model=one|cargo&color=obsidian|titanium|olive|chalk&battery=standard|extended&addons=rack,lights,lock
 */

import {
  ADD_ONS,
  DEFAULT_BATTERY_ID,
  DEFAULT_BIKE_ID,
  DEFAULT_COLOR_ID,
  type AddOnId,
  type BatteryId,
  type BikeId,
  type BuildConfig,
  type FrameColorId,
} from "@/data/bikes";

export const MODEL_PARAM: Record<BikeId, string> = {
  "noir-one": "one",
  "noir-cargo": "cargo",
};

export const COLOR_PARAM: Record<FrameColorId, string> = {
  "matte-obsidian": "obsidian",
  "raw-titanium": "titanium",
  "deep-olive": "olive",
  "chalk-white": "chalk",
};

export const BATTERY_PARAM: Record<BatteryId, string> = {
  "battery-standard": "standard",
  "battery-extended": "extended",
};

export const ADD_ON_PARAM: Record<AddOnId, string> = {
  "pannier-rack": "rack",
  "lights-pro": "lights",
  "smart-lock": "lock",
};

/** Short uppercase codes used in the build summary, e.g. `NOIR-ONE · OBS · EXT · +2`. */
const MODEL_CODE: Record<BikeId, string> = { "noir-one": "NOIR-ONE", "noir-cargo": "NOIR-CARGO" };
const COLOR_CODE: Record<FrameColorId, string> = {
  "matte-obsidian": "OBS",
  "raw-titanium": "TIT",
  "deep-olive": "OLV",
  "chalk-white": "CHK",
};
const BATTERY_CODE: Record<BatteryId, string> = { "battery-standard": "STD", "battery-extended": "EXT" };

export const DEFAULT_BUILD: Readonly<BuildConfig> = Object.freeze({
  bikeId: DEFAULT_BIKE_ID,
  colorId: DEFAULT_COLOR_ID,
  batteryId: DEFAULT_BATTERY_ID,
  addOnIds: [],
});

function invert<K extends string>(map: Record<K, string>): Map<string, K> {
  return new Map((Object.entries(map) as [K, string][]).map(([id, param]) => [param, id]));
}

const MODEL_BY_PARAM = invert(MODEL_PARAM);
const COLOR_BY_PARAM = invert(COLOR_PARAM);
const BATTERY_BY_PARAM = invert(BATTERY_PARAM);
const ADD_ON_BY_PARAM = invert(ADD_ON_PARAM);

/** Minimal read-only interface satisfied by both `URLSearchParams` and Next's `ReadonlyURLSearchParams`. */
export interface QueryReader {
  get(name: string): string | null;
}

function readParam(query: QueryReader, name: string): string {
  return (query.get(name) ?? "").trim().toLowerCase();
}

/** Keeps add-ons in catalogue order and removes duplicates. */
export function normalizeAddOnIds(ids: Iterable<AddOnId>): AddOnId[] {
  const set = new Set(ids);
  return ADD_ONS.map((a) => a.id).filter((id) => set.has(id));
}

/** Parses untrusted query params into a valid build, falling back to defaults per field. */
export function parseBuildQuery(query: QueryReader): BuildConfig {
  const addOnIds: AddOnId[] = [];
  for (const token of readParam(query, "addons").split(",")) {
    const id = ADD_ON_BY_PARAM.get(token.trim());
    if (id) addOnIds.push(id);
  }
  return {
    bikeId: MODEL_BY_PARAM.get(readParam(query, "model")) ?? DEFAULT_BUILD.bikeId,
    colorId: COLOR_BY_PARAM.get(readParam(query, "color")) ?? DEFAULT_BUILD.colorId,
    batteryId: BATTERY_BY_PARAM.get(readParam(query, "battery")) ?? DEFAULT_BUILD.batteryId,
    addOnIds: normalizeAddOnIds(addOnIds),
  };
}

/** Serialises a build into a query string (without the leading `?`). */
export function serializeBuildQuery(build: BuildConfig): string {
  const params = new URLSearchParams();
  params.set("model", MODEL_PARAM[build.bikeId]);
  params.set("color", COLOR_PARAM[build.colorId]);
  params.set("battery", BATTERY_PARAM[build.batteryId]);
  const addOns = normalizeAddOnIds(build.addOnIds);
  if (addOns.length > 0) params.set("addons", addOns.map((id) => ADD_ON_PARAM[id]).join(","));
  // Keep commas readable in shared links (`rack,lights` rather than `rack%2Clights`).
  return params.toString().replace(/%2C/gi, ",");
}

/** Human-readable build summary code, e.g. `NOIR-ONE · OBS · EXT · +2`. */
export function getBuildCode(build: BuildConfig): string {
  const parts = [MODEL_CODE[build.bikeId], COLOR_CODE[build.colorId], BATTERY_CODE[build.batteryId]];
  if (build.addOnIds.length > 0) parts.push(`+${build.addOnIds.length}`);
  return parts.join(" · ");
}

/** Short spec line shown beneath each accessory in the configurator. */
export const ADD_ON_SPEC: Record<AddOnId, string> = {
  "pannier-rack": "25 kg load capacity",
  "lights-pro": "900 lm auto-beam + brake sensor",
  "smart-lock": "Keyless proximity rear wheel lock",
};

/** One-line model descriptor for the model selector. */
export const MODEL_DESCRIPTOR: Record<BikeId, string> = {
  "noir-one": "Lightweight belt-drive city commuter.",
  "noir-cargo": "Long-tail hauler for kids & groceries.",
};

export const ESTIMATED_DELIVERY = "3–4 weeks";
export const DEPOSIT_EUR = 150;

/**
 * Velo Noir — core product catalogue.
 * Fictional brand & sample data for a concept showcase.
 */

export type BikeId = "noir-one" | "noir-cargo";

export type FrameColorId = "matte-obsidian" | "raw-titanium" | "deep-olive" | "chalk-white";

export type BatteryId = "battery-standard" | "battery-extended";

export type AddOnId = "pannier-rack" | "lights-pro" | "smart-lock";

export interface BikeSpecs {
  /** Base weight in kilograms (standard battery, no add-ons). */
  weightKg: number;
  /** Range in kilometres with the standard battery. */
  rangeStandardKm: number;
  /** Range in kilometres with the extended battery. */
  rangeExtendedKm: number;
  /** Continuous motor power in watts (EU-legal 250W). */
  motorWatts: number;
  motorType: string;
  /** Peak torque in newton-metres. */
  torqueNm: number;
  drivetrain: string;
  wheels: string;
  /** Assisted top speed in km/h (EU pedelec limit). */
  topSpeedKmh: number;
  /** Maximum total payload in kilograms (rider + cargo). */
  maxPayloadKg: number;
  /** Full charge time (0–100%) of the standard battery, in hours. */
  chargeHours: number;
}

export interface Bike {
  id: BikeId;
  name: string;
  tagline: string;
  description: string;
  /** Base price in whole euros. */
  basePrice: number;
  specs: BikeSpecs;
}

export interface FrameColor {
  id: FrameColorId;
  name: string;
  hex: string;
}

export interface BatteryOption {
  id: BatteryId;
  name: string;
  rangeKm: number;
  /** Price delta in whole euros. */
  price: number;
  /** Weight delta in kilograms. */
  weightKg: number;
}

export interface AddOn {
  id: AddOnId;
  name: string;
  description: string;
  /** Price delta in whole euros. */
  price: number;
  /** Weight delta in kilograms. */
  weightKg: number;
}

export const BIKES: readonly Bike[] = [
  {
    id: "noir-one",
    name: "Noir One",
    tagline: "The city commuter, distilled.",
    description:
      "A single-speed carbon belt-drive commuter with a silent rear hub motor, integrated battery and zero-maintenance drivetrain.",
    basePrice: 2490,
    specs: {
      weightKg: 18.2,
      rangeStandardKm: 70,
      rangeExtendedKm: 110,
      motorWatts: 250,
      motorType: "Rear hub motor",
      torqueNm: 45,
      drivetrain: "Carbon belt drive",
      wheels: '28" matte wheels',
      topSpeedKmh: 25,
      maxPayloadKg: 120,
      chargeHours: 3.5,
    },
  },
  {
    id: "noir-cargo",
    name: "Noir Cargo",
    tagline: "Groceries, kids, everything.",
    description:
      "A compact long-tail cargo bike with a high-torque hub motor, reinforced frame and wide urban tyres for heavy everyday loads.",
    basePrice: 3190,
    specs: {
      weightKg: 24.6,
      rangeStandardKm: 65,
      rangeExtendedKm: 105,
      motorWatts: 250,
      motorType: "High-torque hub motor",
      torqueNm: 65,
      drivetrain: "Carbon belt drive",
      wheels: '26" wide urban tires',
      topSpeedKmh: 25,
      maxPayloadKg: 160,
      chargeHours: 4,
    },
  },
] as const;

export const FRAME_COLORS: readonly FrameColor[] = [
  { id: "matte-obsidian", name: "Matte Obsidian", hex: "#222228" },
  { id: "raw-titanium", name: "Raw Titanium", hex: "#9A9CA3" },
  { id: "deep-olive", name: "Deep Olive", hex: "#44503E" },
  { id: "chalk-white", name: "Chalk White", hex: "#E7E5DF" },
] as const;

export const BATTERY_OPTIONS: readonly BatteryOption[] = [
  { id: "battery-standard", name: "Standard 70km", rangeKm: 70, price: 0, weightKg: 0 },
  { id: "battery-extended", name: "Extended 110km", rangeKm: 110, price: 340, weightKg: 1.4 },
] as const;

export const ADD_ONS: readonly AddOn[] = [
  {
    id: "pannier-rack",
    name: "Rear Pannier Rack",
    description: "Powder-coated aluminium rack, 25 kg rated, integrated into the rear dropouts.",
    price: 140,
    weightKg: 0.9,
  },
  {
    id: "lights-pro",
    name: "Integrated Lights Pro",
    description: "StVZO-approved 80 lux front beam and frame-flush rear light, powered by the main battery.",
    price: 180,
    weightKg: 0.3,
  },
  {
    id: "smart-lock",
    name: "Smart Frame Lock",
    description: "Bluetooth frame lock with automatic motor immobiliser and app unlock.",
    price: 110,
    weightKg: 0.7,
  },
] as const;

export const DEFAULT_BIKE_ID: BikeId = "noir-one";
export const DEFAULT_COLOR_ID: FrameColorId = "matte-obsidian";
export const DEFAULT_BATTERY_ID: BatteryId = "battery-standard";

export function getBike(id: BikeId): Bike {
  const bike = BIKES.find((b) => b.id === id);
  if (!bike) throw new Error(`Unknown bike id: ${id}`);
  return bike;
}

export function getFrameColor(id: FrameColorId): FrameColor {
  const color = FRAME_COLORS.find((c) => c.id === id);
  if (!color) throw new Error(`Unknown frame color id: ${id}`);
  return color;
}

export function getBattery(id: BatteryId): BatteryOption {
  const battery = BATTERY_OPTIONS.find((b) => b.id === id);
  if (!battery) throw new Error(`Unknown battery id: ${id}`);
  return battery;
}

export function getAddOn(id: AddOnId): AddOn {
  const addOn = ADD_ONS.find((a) => a.id === id);
  if (!addOn) throw new Error(`Unknown add-on id: ${id}`);
  return addOn;
}

/** A fully specified build. */
export interface BuildConfig {
  bikeId: BikeId;
  colorId: FrameColorId;
  batteryId: BatteryId;
  addOnIds: AddOnId[];
}

/** Unit price of a build in whole euros. */
export function getBuildPrice(build: BuildConfig): number {
  const base = getBike(build.bikeId).basePrice;
  const battery = getBattery(build.batteryId).price;
  const addOns = build.addOnIds.reduce((sum, id) => sum + getAddOn(id).price, 0);
  return base + battery + addOns;
}

/** Total weight of a build in kilograms, rounded to one decimal. */
export function getBuildWeight(build: BuildConfig): number {
  const base = getBike(build.bikeId).specs.weightKg;
  const battery = getBattery(build.batteryId).weightKg;
  const addOns = build.addOnIds.reduce((sum, id) => sum + getAddOn(id).weightKg, 0);
  return Math.round((base + battery + addOns) * 10) / 10;
}

/** Range of a build in kilometres for its chosen battery. */
export function getBuildRange(build: BuildConfig): number {
  const { specs } = getBike(build.bikeId);
  return build.batteryId === "battery-extended" ? specs.rangeExtendedKm : specs.rangeStandardKm;
}

const euroFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** Formats whole euros, e.g. 2490 -> "€2,490". */
export function formatEuro(amount: number): string {
  return euroFormatter.format(amount);
}

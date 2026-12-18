/**
 * Velo Noir — European test-ride studios.
 * Fictional addresses & deterministic sample availability for January 2027.
 */

export type StudioId = "paris-marais" | "lyon-confluence" | "bordeaux-chartrons" | "amsterdam-noord";

/** 0 = Sunday … 6 = Saturday (matches `Date.prototype.getUTCDay`). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface OpeningHours {
  /** Days of the week the studio is open. */
  days: readonly Weekday[];
  /** Opening time, 24h "HH:MM". */
  open: string;
  /** Closing time, 24h "HH:MM". */
  close: string;
}

export interface Studio {
  id: StudioId;
  name: string;
  city: string;
  country: string;
  address: {
    street: string;
    postalCode: string;
    city: string;
    country: string;
  };
  phone: string;
  email: string;
  /** Human-readable hours summary. */
  hoursLabel: string;
  hours: OpeningHours;
  timezone: string;
  /** ISO dates in January 2027 on which every slot is already booked. */
  fullDates: readonly string[];
}

export type DayStatus = "available" | "full" | "closed";

export interface TestRideSlot {
  /** 24h start time, e.g. "10:00". */
  time: string;
  /** Test bikes of the requested model still free for this slot (0 = fully booked). */
  bikesLeft: number;
}

export interface TestRideDay {
  /** ISO date, e.g. "2027-01-14". */
  date: string;
  /** 1–31. */
  day: number;
  weekday: Weekday;
  status: DayStatus;
}

export const STUDIOS: readonly Studio[] = [
  {
    id: "paris-marais",
    name: "Paris Marais",
    city: "Paris",
    country: "France",
    address: { street: "28 Rue des Francs-Bourgeois", postalCode: "75003", city: "Paris", country: "France" },
    phone: "+33 1 84 60 27 10",
    email: "paris@velonoir.example",
    hoursLabel: "Tue–Sun 10:00–18:30",
    hours: { days: [0, 2, 3, 4, 5, 6], open: "10:00", close: "18:30" },
    timezone: "Europe/Paris",
    fullDates: ["2027-01-09", "2027-01-23"],
  },
  {
    id: "lyon-confluence",
    name: "Lyon Confluence",
    city: "Lyon",
    country: "France",
    address: { street: "14 Quai Antoine Riboud", postalCode: "69002", city: "Lyon", country: "France" },
    phone: "+33 4 28 29 51 40",
    email: "lyon@velonoir.example",
    hoursLabel: "Tue–Sun 10:00–18:30",
    hours: { days: [0, 2, 3, 4, 5, 6], open: "10:00", close: "18:30" },
    timezone: "Europe/Paris",
    fullDates: ["2027-01-16", "2027-01-30"],
  },
  {
    id: "bordeaux-chartrons",
    name: "Bordeaux Chartrons",
    city: "Bordeaux",
    country: "France",
    address: { street: "62 Quai des Chartrons", postalCode: "33000", city: "Bordeaux", country: "France" },
    phone: "+33 5 35 54 18 62",
    email: "bordeaux@velonoir.example",
    hoursLabel: "Tue–Sun 10:00–18:30",
    hours: { days: [0, 2, 3, 4, 5, 6], open: "10:00", close: "18:30" },
    timezone: "Europe/Paris",
    fullDates: ["2027-01-10", "2027-01-24"],
  },
  {
    id: "amsterdam-noord",
    name: "Amsterdam Noord",
    city: "Amsterdam",
    country: "Netherlands",
    address: { street: "NDSM-Plein 18", postalCode: "1033 WC", city: "Amsterdam", country: "Netherlands" },
    phone: "+31 20 808 41 73",
    email: "amsterdam@velonoir.example",
    hoursLabel: "Tue–Sun 10:00–18:30",
    hours: { days: [0, 2, 3, 4, 5, 6], open: "10:00", close: "18:30" },
    timezone: "Europe/Amsterdam",
    fullDates: ["2027-01-02", "2027-01-16"],
  },
] as const;

export function getStudio(id: StudioId): Studio {
  const studio = STUDIOS.find((s) => s.id === id);
  if (!studio) throw new Error(`Unknown studio id: ${id}`);
  return studio;
}

/** One-line postal address, e.g. "28 Rue des Francs-Bourgeois, 75003 Paris". */
export function formatStudioAddress(studio: Studio): string {
  const { street, postalCode, city } = studio.address;
  return `${street}, ${postalCode} ${city}`;
}

/** Test rides last 45 minutes. */
export const TEST_RIDE_DURATION_MIN = 45;

/** Fixed daily start times for a 45-minute test ride. */
export const SLOT_TIMES = ["10:00", "11:30", "14:00", "16:00", "17:30"] as const;

/** Test bikes per model available in each studio per slot. */
export const BIKES_PER_SLOT = 3;

export const AVAILABILITY_YEAR = 2027;
/** 0-based month index (0 = January). */
export const AVAILABILITY_MONTH = 0;
export const AVAILABILITY_MONTH_LABEL = "January 2027";

/** Public holidays in January 2027 on which every studio is closed. */
const CLOSED_DATES: ReadonlySet<string> = new Set(["2027-01-01"]);

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Stable, platform-independent hash (FNV-1a 32-bit). Used so availability
 * is identical on every build/render — no `Math.random`, no clock.
 */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Returns "HH:MM" + 45 minutes, e.g. "10:00" -> "10:45". */
export function getSlotEnd(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const end = h * 60 + m + TEST_RIDE_DURATION_MIN;
  return `${pad2(Math.floor(end / 60))}:${pad2(end % 60)}`;
}

/**
 * Deterministic January 2027 calendar for a studio. Pure function of its
 * inputs (uses only `Date.UTC`), so server HTML and client render always match.
 */
export function getJanuaryCalendar(studioId: StudioId): TestRideDay[] {
  const studio = getStudio(studioId);
  const full = new Set(studio.fullDates);
  const daysInMonth = new Date(Date.UTC(AVAILABILITY_YEAR, AVAILABILITY_MONTH + 1, 0)).getUTCDate();
  const days: TestRideDay[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${AVAILABILITY_YEAR}-${pad2(AVAILABILITY_MONTH + 1)}-${pad2(day)}`;
    const weekday = new Date(Date.UTC(AVAILABILITY_YEAR, AVAILABILITY_MONTH, day)).getUTCDay() as Weekday;
    const open = studio.hours.days.includes(weekday) && !CLOSED_DATES.has(date);
    const status: DayStatus = !open ? "closed" : full.has(date) ? "full" : "available";
    days.push({ date, day, weekday, status });
  }

  return days;
}

/**
 * Remaining test bikes of `bikeId` for each slot on `date`.
 * Roughly one slot in five is already fully booked; full/closed days return 0 everywhere.
 */
export function getSlotsForDate(studioId: StudioId, date: string, bikeId: string): TestRideSlot[] {
  const day = getJanuaryCalendar(studioId).find((d) => d.date === date);
  const bookable = day?.status === "available";
  return SLOT_TIMES.map((time) => {
    if (!bookable) return { time, bikesLeft: 0 };
    const roll = hash(`${studioId}|${date}|${time}|${bikeId}`) % 10;
    // 0–1 -> booked out, 2–4 -> 1 left, 5–7 -> 2 left, 8–9 -> all 3 left.
    const bikesLeft = roll < 2 ? 0 : roll < 5 ? 1 : roll < 8 ? 2 : BIKES_PER_SLOT;
    return { time, bikesLeft };
  });
}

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
}

export interface TestRideSlot {
  /** ISO date, e.g. "2027-01-14". */
  date: string;
  /** 24h start time, e.g. "10:00". */
  time: string;
  available: boolean;
}

export interface TestRideDay {
  date: string;
  weekday: Weekday;
  open: boolean;
  slots: TestRideSlot[];
}

export const STUDIOS: readonly Studio[] = [
  {
    id: "paris-marais",
    name: "Paris Marais",
    city: "Paris",
    country: "France",
    address: { street: "38 Rue de Bretagne", postalCode: "75003", city: "Paris", country: "France" },
    phone: "+33 1 84 60 27 10",
    email: "paris@velonoir.example",
    hoursLabel: "Tue–Sat 10:00–19:00",
    hours: { days: [2, 3, 4, 5, 6], open: "10:00", close: "19:00" },
    timezone: "Europe/Paris",
  },
  {
    id: "lyon-confluence",
    name: "Lyon Confluence",
    city: "Lyon",
    country: "France",
    address: { street: "12 Quai Rambaud", postalCode: "69002", city: "Lyon", country: "France" },
    phone: "+33 4 28 29 51 40",
    email: "lyon@velonoir.example",
    hoursLabel: "Wed–Sat 10:00–18:00",
    hours: { days: [3, 4, 5, 6], open: "10:00", close: "18:00" },
    timezone: "Europe/Paris",
  },
  {
    id: "bordeaux-chartrons",
    name: "Bordeaux Chartrons",
    city: "Bordeaux",
    country: "France",
    address: { street: "57 Rue Notre-Dame", postalCode: "33000", city: "Bordeaux", country: "France" },
    phone: "+33 5 35 54 18 62",
    email: "bordeaux@velonoir.example",
    hoursLabel: "Tue–Sat 10:30–18:30",
    hours: { days: [2, 3, 4, 5, 6], open: "10:30", close: "18:30" },
    timezone: "Europe/Paris",
  },
  {
    id: "amsterdam-noord",
    name: "Amsterdam Noord",
    city: "Amsterdam",
    country: "Netherlands",
    address: { street: "NDSM-Plein 21", postalCode: "1033 WB", city: "Amsterdam", country: "Netherlands" },
    phone: "+31 20 808 41 73",
    email: "amsterdam@velonoir.example",
    hoursLabel: "Mon–Sat 09:30–18:00",
    hours: { days: [1, 2, 3, 4, 5, 6], open: "09:30", close: "18:00" },
    timezone: "Europe/Amsterdam",
  },
] as const;

export function getStudio(id: StudioId): Studio {
  const studio = STUDIOS.find((s) => s.id === id);
  if (!studio) throw new Error(`Unknown studio id: ${id}`);
  return studio;
}

/** Test rides are 45 minutes, booked on a 60-minute grid. */
export const TEST_RIDE_DURATION_MIN = 45;

export const AVAILABILITY_YEAR = 2027;
/** 0-based month index (0 = January). */
export const AVAILABILITY_MONTH = 0;

/** Public holidays in January 2027 on which every studio is closed. */
const CLOSED_DATES: ReadonlySet<string> = new Set(["2027-01-01"]);

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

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

/** All hourly start times a studio offers on an open day. */
export function getSlotTimes(studio: Studio): string[] {
  const open = toMinutes(studio.hours.open);
  const close = toMinutes(studio.hours.close);
  const times: string[] = [];
  for (let t = open; t + TEST_RIDE_DURATION_MIN <= close; t += 60) {
    times.push(toHHMM(t));
  }
  return times;
}

/**
 * Deterministic January 2027 test-ride calendar for a studio.
 * Roughly a third of slots are pre-booked; Saturdays are busier.
 */
export function getJanuaryAvailability(studioId: StudioId): TestRideDay[] {
  const studio = getStudio(studioId);
  const slotTimes = getSlotTimes(studio);
  const daysInMonth = new Date(Date.UTC(AVAILABILITY_YEAR, AVAILABILITY_MONTH + 1, 0)).getUTCDate();
  const days: TestRideDay[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${AVAILABILITY_YEAR}-${pad2(AVAILABILITY_MONTH + 1)}-${pad2(day)}`;
    const weekday = new Date(Date.UTC(AVAILABILITY_YEAR, AVAILABILITY_MONTH, day)).getUTCDay() as Weekday;
    const open = studio.hours.days.includes(weekday) && !CLOSED_DATES.has(date);
    const bookedThreshold = weekday === 6 ? 55 : 30; // % of slots already taken

    const slots: TestRideSlot[] = open
      ? slotTimes.map((time) => ({
          date,
          time,
          available: hash(`${studio.id}|${date}|${time}`) % 100 >= bookedThreshold,
        }))
      : [];

    days.push({ date, weekday, open, slots });
  }

  return days;
}

/** Convenience: number of free slots for a studio on a given ISO date. */
export function countAvailableSlots(studioId: StudioId, date: string): number {
  const day = getJanuaryAvailability(studioId).find((d) => d.date === date);
  return day ? day.slots.filter((s) => s.available).length : 0;
}

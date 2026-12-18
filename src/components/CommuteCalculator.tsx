"use client";

import { useId, useState, type CSSProperties } from "react";
import { BIKES, formatEuro } from "@/data/bikes";
import styles from "./CommuteCalculator.module.css";

export type CommuteMode = "car" | "transit" | "rideshare";

interface ModeProfile {
  label: string;
  /** Variable cost per km, €. */
  perKm: number;
  /** Fixed cost per trip (one way), € — parking share, booking fee, ticket. */
  perTrip: number;
  /** Monthly cap, € (e.g. an unlimited transit pass). */
  monthlyCap?: number;
  /** Average door-to-door urban speed, km/h. */
  speedKmh: number;
  /** Fixed overhead per one-way trip (parking, waiting, walking), minutes. */
  overheadMin: number;
  /** Tailpipe + grid emissions per km, kg CO₂. */
  co2PerKm: number;
}

/** Indicative European urban averages — sample figures for a concept showcase. */
export const MODES: Record<CommuteMode, ModeProfile> = {
  car: { label: "City Car", perKm: 0.28, perTrip: 1.5, speedKmh: 18, overheadMin: 8, co2PerKm: 0.17 },
  transit: {
    label: "Public Transit",
    perKm: 0,
    perTrip: 2.15,
    monthlyCap: 86,
    speedKmh: 17,
    overheadMin: 10,
    co2PerKm: 0.035,
  },
  rideshare: { label: "Rideshare", perKm: 1.2, perTrip: 2.5, speedKmh: 20, overheadMin: 6, co2PerKm: 0.19 },
};

const EBIKE = { speedKmh: 21, overheadMin: 2, co2PerKm: 0.005, maintenancePerMonth: 5, energyPerKm: 0.0025 };

/** Working weeks per year (excludes ~6 weeks of leave & public holidays). */
const WORK_WEEKS_PER_YEAR = 46;

export interface CommuteInput {
  distanceKm: number;
  mode: CommuteMode;
  daysPerWeek: number;
}

export interface CommuteResult {
  modeCost: number;
  bikeCost: number;
  monthlySavings: number;
  hoursSaved: number;
  co2KgPerYear: number;
  /** Months to recover the Noir One base price; `null` if never. */
  paybackMonths: number | null;
}

export function calculateCommute({ distanceKm, mode, daysPerWeek }: CommuteInput, bikePrice: number): CommuteResult {
  const m = MODES[mode];
  const daysPerMonth = (daysPerWeek * WORK_WEEKS_PER_YEAR) / 12;
  const tripsPerMonth = daysPerMonth * 2;
  const kmPerMonth = distanceKm * daysPerMonth;

  const rawModeCost = kmPerMonth * m.perKm + tripsPerMonth * m.perTrip;
  const modeCost = m.monthlyCap ? Math.min(rawModeCost, m.monthlyCap) : rawModeCost;
  const bikeCost = EBIKE.maintenancePerMonth + kmPerMonth * EBIKE.energyPerKm;
  const monthlySavings = Math.max(0, modeCost - bikeCost);

  const minutes = (speed: number, overhead: number) => (kmPerMonth / speed) * 60 + tripsPerMonth * overhead;
  const hoursSaved = Math.max(0, (minutes(m.speedKmh, m.overheadMin) - minutes(EBIKE.speedKmh, EBIKE.overheadMin)) / 60);

  const co2KgPerYear = Math.max(0, kmPerMonth * 12 * (m.co2PerKm - EBIKE.co2PerKm));
  const paybackMonths = monthlySavings > 0 ? Math.ceil(bikePrice / monthlySavings) : null;

  return { modeCost, bikeCost, monthlySavings, hoursSaved, co2KgPerYear, paybackMonths };
}

const DISTANCE_MIN = 4;
const DISTANCE_MAX = 40;
const DAYS_OPTIONS = [3, 4, 5] as const;
const MODE_IDS = Object.keys(MODES) as CommuteMode[];

const intFmt = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 0 });
const oneDecFmt = new Intl.NumberFormat("en-IE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function CommuteCalculator() {
  const [distanceKm, setDistanceKm] = useState(14);
  const [mode, setMode] = useState<CommuteMode>("car");
  const [daysPerWeek, setDaysPerWeek] = useState(5);

  const distanceId = useId();
  const modeLabelId = useId();
  const daysLabelId = useId();

  const noirOne = BIKES[0];
  const r = calculateCommute({ distanceKm, mode, daysPerWeek }, noirOne.basePrice);
  const barMax = Math.max(r.modeCost, r.bikeCost, 1);
  const pct = (n: number) => `${Math.max(1.5, (n / barMax) * 100).toFixed(1)}%`;
  const progress = ((distanceKm - DISTANCE_MIN) / (DISTANCE_MAX - DISTANCE_MIN)) * 100;

  return (
    <section id="savings" className={styles.section} aria-labelledby="savings-title">
      <div className="container">
        <header className={styles.head}>
          <p className="eyebrow">Commute savings</p>
          <h2 id="savings-title" className={styles.title}>
            What your commute really costs.
          </h2>
        </header>

        <div className={styles.panel}>
          <div className={styles.controls}>
            <div className={styles.field}>
              <div className={styles.fieldHead}>
                <label htmlFor={distanceId} className={styles.label}>
                  Daily round trip
                </label>
                <output htmlFor={distanceId} className={styles.readout}>
                  {distanceKm} km
                </output>
              </div>
              <input
                id={distanceId}
                type="range"
                min={DISTANCE_MIN}
                max={DISTANCE_MAX}
                step={1}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                aria-valuetext={`${distanceKm} kilometres`}
                className={styles.range}
                style={{ "--progress": `${progress}%` } as CSSProperties}
              />
              <div className={styles.scale} aria-hidden="true">
                <span>{DISTANCE_MIN} km</span>
                <span>{DISTANCE_MAX} km</span>
              </div>
            </div>

            <div className={styles.field}>
              <p id={modeLabelId} className={styles.label}>
                Current commute
              </p>
              <div className={styles.segmented} role="group" aria-labelledby={modeLabelId}>
                {MODE_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={mode === id}
                    className={styles.segment}
                    onClick={() => setMode(id)}
                  >
                    {MODES[id].label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.field}>
              <p id={daysLabelId} className={styles.label}>
                Days per week
              </p>
              <div className={styles.segmented} role="group" aria-labelledby={daysLabelId}>
                {DAYS_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={daysPerWeek === d}
                    className={styles.segment}
                    onClick={() => setDaysPerWeek(d)}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>

            <p className={styles.note}>
              Indicative European urban averages: fuel, parking share, tickets and fares vs. charging + servicing on a
              Noir One ({formatEuro(noirOne.basePrice)}).
            </p>
          </div>

          <div className={styles.output}>
            <dl className={styles.counters} aria-live="polite">
              <div className={`${styles.counter} ${styles.counterPrimary}`}>
                <dt>Monthly savings</dt>
                <dd>
                  €{intFmt.format(r.monthlySavings)}
                  <small>/mo</small>
                </dd>
              </div>
              <div className={styles.counter}>
                <dt>Time reclaimed</dt>
                <dd>
                  {oneDecFmt.format(r.hoursSaved)}
                  <small>hrs/mo</small>
                </dd>
              </div>
              <div className={styles.counter}>
                <dt>CO₂ avoided</dt>
                <dd>
                  {intFmt.format(r.co2KgPerYear)}
                  <small>kg/yr</small>
                </dd>
              </div>
              <div className={styles.counter}>
                <dt>Payback estimate</dt>
                <dd>
                  {r.paybackMonths === null ? "—" : r.paybackMonths}
                  <small>{r.paybackMonths === null ? "no payback" : r.paybackMonths === 1 ? "month" : "months"}</small>
                </dd>
              </div>
            </dl>

            <div className={styles.bars}>
              <p className={styles.barsTitle}>Monthly running cost</p>
              <div className={styles.barRow}>
                <div className={styles.barMeta}>
                  <span>{MODES[mode].label}</span>
                  <span className={styles.barValue}>€{oneDecFmt.format(r.modeCost)}</span>
                </div>
                <div className={styles.track} aria-hidden="true">
                  <div className={`${styles.bar} ${styles.barMode}`} style={{ width: pct(r.modeCost) }} />
                </div>
              </div>
              <div className={styles.barRow}>
                <div className={styles.barMeta}>
                  <span>Velo Noir · electricity + maintenance</span>
                  <span className={styles.barValue}>€{oneDecFmt.format(r.bikeCost)}</span>
                </div>
                <div className={styles.track} aria-hidden="true">
                  <div className={`${styles.bar} ${styles.barBike}`} style={{ width: pct(r.bikeCost) }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

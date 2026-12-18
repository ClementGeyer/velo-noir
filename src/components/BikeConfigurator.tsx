"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import BikeShowcaseSvg, { FRAME_COLOR_TO_SVG } from "@/components/BikeShowcaseSvg";
import { useReservation } from "@/context/ReservationContext";
import {
  ADD_ONS,
  BATTERY_OPTIONS,
  BIKES,
  FRAME_COLORS,
  formatEuro,
  getBattery,
  getBike,
  getBuildPrice,
  getBuildRange,
  getBuildWeight,
  type AddOnId,
  type BatteryId,
  type BikeId,
  type BuildConfig,
  type FrameColorId,
} from "@/data/bikes";
import {
  ADD_ON_SPEC,
  DEFAULT_BUILD,
  DEPOSIT_EUR,
  ESTIMATED_DELIVERY,
  MODEL_DESCRIPTOR,
  getBuildCode,
  normalizeAddOnIds,
  parseBuildQuery,
  serializeBuildQuery,
} from "@/data/configurator";
import styles from "./BikeConfigurator.module.css";

const FEEDBACK_MS = 2500;

const formatKg = (kg: number) => kg.toFixed(1);
const formatDelta = (kg: number) => `+${kg.toFixed(1)} kg`;

function cloneDefault(): BuildConfig {
  return { ...DEFAULT_BUILD, addOnIds: [] };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (e.g. permissions denied, insecure context).
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Auto-clearing status message (used for copy / add feedback). */
function useTransientMessage(): [string, (message: string) => void] {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = useCallback((next: string) => {
    window.clearTimeout(timer.current);
    setMessage(next);
    timer.current = window.setTimeout(() => setMessage(""), FEEDBACK_MS);
  }, []);
  return [message, show];
}

/* -------------------------------------------------------------------------- */
/*                                    View                                    */
/* -------------------------------------------------------------------------- */

interface ConfiguratorViewProps {
  initialBuild: BuildConfig;
  /**
   * `true` while the URL has not been read yet (static prerender fallback).
   * Disables actions and URL syncing so a shared link is never overwritten.
   */
  pending?: boolean;
}

function ConfiguratorView({ initialBuild, pending = false }: ConfiguratorViewProps) {
  const [build, setBuild] = useState<BuildConfig>(initialBuild);
  const [copyMessage, showCopyMessage] = useTransientMessage();
  const [addMessage, showAddMessage] = useTransientMessage();
  const { addItem, openDrawer } = useReservation();
  const uid = useId();

  const bike = getBike(build.bikeId);
  const battery = getBattery(build.batteryId);
  const selectedAddOns = ADD_ONS.filter((a) => build.addOnIds.includes(a.id));
  const total = getBuildPrice(build);
  const weight = getBuildWeight(build);
  const range = getBuildRange(build);
  const code = getBuildCode(build);
  const query = useMemo(() => serializeBuildQuery(build), [build]);
  const summaryRef = useRef<HTMLElement>(null);
  const [summaryInView, setSummaryInView] = useState(false);

  // The compact sticky dock is only needed while the full summary card is off-screen.
  useEffect(() => {
    const node = summaryRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setSummaryInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Mirror state into the URL without triggering navigation or a re-render.
  useEffect(() => {
    if (pending) return;
    const { pathname, search, hash } = window.location;
    const next = `?${query}`;
    if (search === next) return;
    window.history.replaceState(window.history.state, "", `${pathname}${next}${hash}`);
  }, [query, pending]);

  const setModel = (bikeId: BikeId) => setBuild((b) => ({ ...b, bikeId }));
  const setColor = (colorId: FrameColorId) => setBuild((b) => ({ ...b, colorId }));
  const setBattery = (batteryId: BatteryId) => setBuild((b) => ({ ...b, batteryId }));
  const toggleAddOn = (id: AddOnId, on: boolean) =>
    setBuild((b) => ({
      ...b,
      addOnIds: normalizeAddOnIds(on ? [...b.addOnIds, id] : b.addOnIds.filter((x) => x !== id)),
    }));

  const handleCopy = async () => {
    const ok = await copyText(window.location.href);
    showCopyMessage(ok ? "Copied build link" : "Copy failed — copy the address bar URL");
  };

  const handleReset = () => {
    setBuild(cloneDefault());
    showCopyMessage("");
  };

  const handleAdd = () => {
    addItem(build);
    showAddMessage(`Added ${bike.name} · ${code} to your reservation`);
    openDrawer();
  };

  const name = (field: string) => `${uid}-${field}`;

  return (
    <div className={styles.layout} aria-busy={pending || undefined}>
      {/* ------------------------------ Preview ------------------------------ */}
      <div className={styles.stageCol}>
        <div className={styles.stage}>
          <figure className={styles.stageFrame}>
            <BikeShowcaseSvg
              model={build.bikeId === "noir-cargo" ? "cargo" : "one"}
              color={FRAME_COLOR_TO_SVG[build.colorId]}
              battery={build.batteryId === "battery-extended" ? "extended" : "standard"}
              rearRack={build.addOnIds.includes("pannier-rack")}
              lightsPro={build.addOnIds.includes("lights-pro")}
              frameLock={build.addOnIds.includes("smart-lock")}
            />
            <figcaption className={styles.stageCaption}>
              <span className="mono">{bike.name}</span>
              <span className="mono">{getFrameColorName(build.colorId)}</span>
            </figcaption>
          </figure>

          <dl className={`${styles.telemetry} tabular-nums`} aria-live="polite" aria-atomic="true">
            <div className={styles.metric}>
              <dt>Total weight</dt>
              <dd>
                {formatKg(weight)}
                <small>kg</small>
              </dd>
            </div>
            <div className={styles.metric}>
              <dt>Est. range</dt>
              <dd>
                {range}
                <small>km</small>
              </dd>
            </div>
            <div className={styles.metric}>
              <dt>Est. delivery</dt>
              <dd>{ESTIMATED_DELIVERY}</dd>
            </div>
            <div className={`${styles.metric} ${styles.metricWide}`}>
              <dt>Build code</dt>
              <dd className={styles.code}>{code}</dd>
            </div>
          </dl>

          <div className={styles.stageActions}>
            <button type="button" className={styles.hairlineButton} onClick={handleCopy} disabled={pending}>
              <CopyIcon />
              Copy Build Link
            </button>
            <button type="button" className={styles.hairlineButton} onClick={handleReset} disabled={pending}>
              Reset Build
            </button>
            <p className={styles.feedback} role="status" aria-live="polite">
              {copyMessage}
            </p>
          </div>
        </div>
      </div>

      {/* ------------------------------ Controls ----------------------------- */}
      <div className={styles.panel}>
        <fieldset className={styles.group} disabled={pending}>
          <legend className={styles.legend}>
            <span className={styles.step}>01</span> Model
          </legend>
          <div className={styles.modelGrid}>
            {BIKES.map((b) => {
              const checked = build.bikeId === b.id;
              return (
                <label key={b.id} className={styles.option} data-checked={checked || undefined}>
                  <input
                    type="radio"
                    className={styles.input}
                    name={name("model")}
                    value={b.id}
                    checked={checked}
                    onChange={() => setModel(b.id)}
                  />
                  <span className={styles.optionHead}>
                    <span className={styles.optionTitle}>{b.name}</span>
                    <span className={styles.optionPrice}>{formatEuro(b.basePrice)}</span>
                  </span>
                  <span className={styles.optionMeta}>{MODEL_DESCRIPTOR[b.id]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className={styles.group} disabled={pending}>
          <legend className={styles.legend}>
            <span className={styles.step}>02</span> Frame color
          </legend>
          <div className={styles.swatchGrid}>
            {FRAME_COLORS.map((c) => {
              const checked = build.colorId === c.id;
              return (
                <label key={c.id} className={`${styles.option} ${styles.swatch}`} data-checked={checked || undefined}>
                  <input
                    type="radio"
                    className={styles.input}
                    name={name("color")}
                    value={c.id}
                    checked={checked}
                    onChange={() => setColor(c.id)}
                  />
                  <span className={styles.swatchDot} style={{ backgroundColor: c.hex }} aria-hidden="true" />
                  <span className={styles.swatchName}>{c.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className={styles.group} disabled={pending}>
          <legend className={styles.legend}>
            <span className={styles.step}>03</span> Battery pack
          </legend>
          <div className={styles.stack}>
            {BATTERY_OPTIONS.map((opt) => {
              const checked = build.batteryId === opt.id;
              const modelRange = getBuildRange({ ...build, batteryId: opt.id });
              return (
                <label key={opt.id} className={styles.option} data-checked={checked || undefined}>
                  <input
                    type="radio"
                    className={styles.input}
                    name={name("battery")}
                    value={opt.id}
                    checked={checked}
                    onChange={() => setBattery(opt.id)}
                  />
                  <span className={styles.optionHead}>
                    <span className={styles.optionTitle}>{opt.name.replace(/(\d)km/, "$1 km")}</span>
                    <span className={styles.optionPrice}>
                      {opt.price === 0 ? "Included" : `+${formatEuro(opt.price)} · ${formatDelta(opt.weightKg)}`}
                    </span>
                  </span>
                  <span className={styles.optionMeta}>
                    {modelRange} km on {bike.name}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className={styles.group} disabled={pending}>
          <legend className={styles.legend}>
            <span className={styles.step}>04</span> Hardware accessories
          </legend>
          <div className={styles.rows}>
            {ADD_ONS.map((a) => {
              const checked = build.addOnIds.includes(a.id);
              return (
                <label key={a.id} className={styles.row} data-checked={checked || undefined}>
                  <input
                    type="checkbox"
                    className={styles.input}
                    name={name("addons")}
                    value={a.id}
                    checked={checked}
                    onChange={(e) => toggleAddOn(a.id, e.currentTarget.checked)}
                  />
                  <span className={styles.check} aria-hidden="true">
                    <svg viewBox="0 0 16 16" width="12" height="12">
                      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </span>
                  <span className={styles.rowBody}>
                    <span className={styles.optionTitle}>{a.name}</span>
                    <span className={styles.optionMeta}>{ADD_ON_SPEC[a.id]}</span>
                  </span>
                  <span className={styles.rowPrice}>
                    +{formatEuro(a.price)}
                    <small>{formatDelta(a.weightKg)}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <section ref={summaryRef} className={styles.summary} aria-labelledby={name("summary")}>
          <h2 id={name("summary")} className={styles.legend}>
            <span className={styles.step}>05</span> Your build
          </h2>
          <dl className={`${styles.lines} mono`}>
            <div className={styles.line}>
              <dt>{bike.name}</dt>
              <dd>{formatEuro(bike.basePrice)}</dd>
            </div>
            <div className={styles.line}>
              <dt>{battery.name.replace(/(\d)km/, "$1 km")} battery</dt>
              <dd>{battery.price === 0 ? "Included" : `+${formatEuro(battery.price)}`}</dd>
            </div>
            {selectedAddOns.map((a) => (
              <div key={a.id} className={styles.line}>
                <dt>{a.name}</dt>
                <dd>+{formatEuro(a.price)}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.total}>
            <span>Total</span>
            <output className={`${styles.totalValue} tabular-nums`} aria-live="polite">
              {formatEuro(total)}
            </output>
          </div>
          <p className={styles.deposit}>{formatEuro(DEPOSIT_EUR)} refundable deposit today</p>
          <button type="button" className={styles.primary} onClick={handleAdd} disabled={pending}>
            Add to Reservation
          </button>
          <p className={styles.feedback} role="status" aria-live="polite">
            {addMessage}
          </p>
        </section>

        <div className={styles.dock} data-hidden={summaryInView || undefined} inert={summaryInView}>
          <div className={styles.dockTotal}>
            <span>Total</span>
            <span className={`${styles.dockValue} tabular-nums`}>{formatEuro(total)}</span>
          </div>
          <button type="button" className={styles.dockButton} onClick={handleAdd} disabled={pending}>
            Add to Reservation
          </button>
        </div>
      </div>
    </div>
  );
}

function getFrameColorName(id: FrameColorId): string {
  return FRAME_COLORS.find((c) => c.id === id)?.name ?? "";
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <rect x="5" y="5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M11 3.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*                         URL-hydrated entry point                           */
/* -------------------------------------------------------------------------- */

function ConfiguratorFromUrl() {
  const searchParams = useSearchParams();
  // Read once on mount; afterwards local state is the source of truth and is
  // mirrored back to the URL with `history.replaceState`.
  const [initialBuild] = useState(() => parseBuildQuery(searchParams));
  return <ConfiguratorView initialBuild={initialBuild} />;
}

/**
 * Interactive bike configurator. `useSearchParams()` is wrapped in `<Suspense>`
 * so the page can be statically exported; the prerendered fallback shows the
 * default build until the client reads the query string.
 */
export default function BikeConfigurator() {
  return (
    <Suspense fallback={<ConfiguratorView initialBuild={DEFAULT_BUILD} pending />}>
      <ConfiguratorFromUrl />
    </Suspense>
  );
}

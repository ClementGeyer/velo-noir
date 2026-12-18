"use client";

import Link from "next/link";
import { useId, useState } from "react";
import BikeShowcaseSvg, { FRAME_COLOR_TO_SVG } from "@/components/BikeShowcaseSvg";
import { DEFAULT_COLOR_ID, FRAME_COLORS, type FrameColorId } from "@/data/bikes";
import styles from "./HeroSection.module.css";

const TELEMETRY = [
  { value: "18.2", unit: "kg", label: "Weight" },
  { prefix: "Up to", value: "110", unit: "km", label: "Range" },
  { value: "25", unit: "km/h", label: "Assisted" },
  { value: "3.5", unit: "hrs", label: "Full Charge" },
] as const satisfies readonly { prefix?: string; value: string; unit: string; label: string }[];

export default function HeroSection() {
  const [colorId, setColorId] = useState<FrameColorId>(DEFAULT_COLOR_ID);
  const swatchLabelId = useId();
  const activeColor = FRAME_COLORS.find((c) => c.id === colorId) ?? FRAME_COLORS[0];

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Urban Electric Mobility · Designed in Paris</p>
          <h1 id="hero-title" className={styles.title}>
            Silent speed for the city.
          </h1>
          <p className={styles.lead}>
            Precision-welded aluminum frames, carbon belt drive, and integrated 110&nbsp;km range. Built for daily
            European commutes without noise or maintenance.
          </p>
          <div className={styles.actions}>
            <Link href="/configure/" className={styles.primary}>
              Configure Noir One
            </Link>
            <Link href="/test-ride/" className={styles.secondary}>
              Book a Test Ride
            </Link>
          </div>
        </div>

        <div className={styles.stage}>
          <BikeShowcaseSvg model="one" color={FRAME_COLOR_TO_SVG[colorId]} lightsPro className={styles.bike} />

          <div className={styles.swatchBar}>
            <p id={swatchLabelId} className={styles.swatchLabel}>
              <span>Frame</span>
              <span className={styles.swatchName} aria-live="polite">
                {activeColor.name}
              </span>
            </p>
            <div className={styles.swatches} role="group" aria-labelledby={swatchLabelId}>
              {FRAME_COLORS.map((c) => {
                const active = c.id === colorId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={styles.swatch}
                    aria-pressed={active}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => setColorId(c.id)}
                  >
                    <span className={styles.chip} style={{ backgroundColor: c.hex }} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <dl className={styles.telemetry}>
          {TELEMETRY.map((t) => (
            <div key={t.label} className={styles.stat}>
              <dt className={styles.statLabel}>{t.label}</dt>
              <dd className={styles.statValue}>
                {"prefix" in t && <span className={styles.statPrefix}>{t.prefix}</span>}
                {t.value}
                <small>{t.unit}</small>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

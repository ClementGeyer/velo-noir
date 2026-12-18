import type { Metadata } from "next";
import Link from "next/link";
import { BIKES, FRAME_COLORS, formatEuro } from "@/data/bikes";
import styles from "../placeholder.module.css";

export const metadata: Metadata = {
  title: "Configure",
  description: "Configure your Velo Noir — choose a model, frame color, battery and add-ons.",
};

export default function ConfigurePage() {
  return (
    <section className={styles.section} aria-labelledby="configure-title">
      <div className={`container ${styles.inner}`}>
        <p className="eyebrow">Configurator</p>
        <h1 id="configure-title" className={styles.title}>
          Build your <em>Noir</em>.
        </h1>
        <p className={styles.lead}>
          {BIKES.length} models, {FRAME_COLORS.length} frame colors, two batteries. Starting at{" "}
          <span className="mono">{formatEuro(Math.min(...BIKES.map((b) => b.basePrice)))}</span>. The interactive
          configurator is on its way.
        </p>
        <div className={styles.actions}>
          <Link href="/test-ride/" className={styles.secondary}>
            Try one first
          </Link>
        </div>
      </div>
    </section>
  );
}

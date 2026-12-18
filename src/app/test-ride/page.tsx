import type { Metadata } from "next";
import Link from "next/link";
import { STUDIOS } from "@/data/studios";
import styles from "../placeholder.module.css";

export const metadata: Metadata = {
  title: "Test Ride",
  description: "Book a free 45-minute test ride at a Velo Noir studio in Paris, Lyon, Bordeaux or Amsterdam.",
};

export default function TestRidePage() {
  return (
    <section className={styles.section} aria-labelledby="test-ride-title">
      <div className={`container ${styles.inner}`}>
        <p className="eyebrow">Test ride</p>
        <h1 id="test-ride-title" className={styles.title}>
          Feel it <em>before</em> you buy.
        </h1>
        <p className={styles.lead}>
          Free 45-minute rides at {STUDIOS.length} studios: {STUDIOS.map((s) => s.city).join(", ")}. Online booking
          opens shortly.
        </p>
        <div className={styles.actions}>
          <Link href="/configure/" className={styles.primary}>
            Configure instead
          </Link>
        </div>
      </div>
    </section>
  );
}

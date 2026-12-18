import type { Metadata } from "next";
import TestRideBooking from "@/components/TestRideBooking";
import { STUDIOS } from "@/data/studios";
import styles from "../configure/page.module.css";

export const metadata: Metadata = {
  title: "Test Ride",
  description: "Book a free 45-minute test ride at a Velo Noir studio in Paris, Lyon, Bordeaux or Amsterdam.",
};

export default function TestRidePage() {
  return (
    <section className={styles.section} aria-labelledby="test-ride-title">
      <div className="container">
        <header className={styles.head}>
          <p className="eyebrow">Test ride</p>
          <h1 id="test-ride-title" className={styles.title}>
            Feel it <em>before</em> you buy.
          </h1>
          <p className={styles.lead}>
            Free 45-minute rides at {STUDIOS.length} studios — {STUDIOS.map((s) => s.city).join(", ")}. Pick a studio,
            a bike and a slot; we&apos;ll have it set up for your height.
          </p>
        </header>
        <TestRideBooking />
      </div>
    </section>
  );
}

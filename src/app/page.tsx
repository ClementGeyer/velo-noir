import Link from "next/link";
import { BIKES, formatEuro } from "@/data/bikes";
import styles from "./placeholder.module.css";

export default function HomePage() {
  const [noirOne] = BIKES;

  return (
    <section className={styles.section} aria-labelledby="home-title">
      <div className={`container ${styles.inner}`}>
        <p className="eyebrow">Urban electric bikes — 2027 line-up</p>
        <h1 id="home-title" className={styles.title}>
          Ride quiet. <em>Arrive charged.</em>
        </h1>
        <p className={styles.lead}>
          Industrial-grade e-bikes for the city. Carbon belt drive, silent hub motor and a battery that disappears
          into the frame.
        </p>
        <div className={styles.actions}>
          <Link href="/configure/" className={styles.primary}>
            Configure yours
          </Link>
          <Link href="/test-ride/" className={styles.secondary}>
            Book a test ride
          </Link>
        </div>

        <dl className={styles.telemetry}>
          <div className={styles.stat}>
            <dt className="eyebrow">From</dt>
            <dd className={styles.statValue}>{formatEuro(noirOne.basePrice)}</dd>
          </div>
          <div className={styles.stat}>
            <dt className="eyebrow">Range</dt>
            <dd className={styles.statValue}>
              {noirOne.specs.rangeExtendedKm}
              <small>km</small>
            </dd>
          </div>
          <div className={styles.stat}>
            <dt className="eyebrow">Weight</dt>
            <dd className={styles.statValue}>
              {noirOne.specs.weightKg.toFixed(1)}
              <small>kg</small>
            </dd>
          </div>
          <div className={styles.stat}>
            <dt className="eyebrow">Torque</dt>
            <dd className={styles.statValue}>
              {noirOne.specs.torqueNm}
              <small>Nm</small>
            </dd>
          </div>
        </dl>

        <div id="models" className={styles.anchor}>
          <p className="eyebrow">Models</p>
          <h2>{BIKES.map((b) => b.name).join(" / ")}</h2>
          <p>Full model showcase coming next.</p>
        </div>

        <div id="savings" className={styles.anchor}>
          <p className="eyebrow">Savings</p>
          <h2>Ditch the car, keep the change.</h2>
          <p>Savings calculator coming next.</p>
        </div>
      </div>
    </section>
  );
}

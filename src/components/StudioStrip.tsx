import Link from "next/link";
import { STUDIOS } from "@/data/studios";
import styles from "./StudioStrip.module.css";

export default function StudioStrip() {
  return (
    <section className={styles.section} aria-labelledby="studios-title">
      <div className={`container ${styles.inner}`}>
        <h2 id="studios-title" className={styles.label}>
          Test-ride studios
        </h2>
        <ul className={styles.list}>
          {STUDIOS.map((s) => (
            <li key={s.id} className={styles.item}>
              <span className={styles.dot} aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ul>
        <Link href="/test-ride/" className={styles.link}>
          Book a Test Ride <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

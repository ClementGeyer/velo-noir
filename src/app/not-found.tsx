import type { Metadata } from "next";
import Link from "next/link";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This route doesn't exist.",
};

export default function NotFound() {
  return (
    <section className={styles.section} aria-labelledby="not-found-title">
      <div className={`container ${styles.inner}`}>
        <p className={`${styles.code} mono`} aria-hidden="true">
          404
        </p>
        <div className={styles.readout}>
          <p className="eyebrow">
            <span className={styles.dot} aria-hidden="true" /> Signal lost
          </p>
          <h1 id="not-found-title" className={styles.title}>
            Off the map.
          </h1>
          <p className={styles.lead}>The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
          <div className={styles.actions}>
            <Link href="/" className={styles.primary}>
              Back to home
            </Link>
            <Link href="/configure/" className={styles.secondary}>
              Configure a bike
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

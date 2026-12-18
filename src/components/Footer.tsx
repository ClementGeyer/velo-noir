import Link from "next/link";
import { BIKES, formatEuro } from "@/data/bikes";
import { STUDIOS } from "@/data/studios";
import styles from "./Footer.module.css";

const CONTACT_EMAIL = "hello@velonoir.example";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Link href="/" className={styles.wordmark} aria-label="Velo Noir — home">
            VELO NOIR
          </Link>
          <p className={styles.tagline}>Urban electric bikes. Engineered quiet, built to last.</p>
        </div>

        <nav className={styles.column} aria-labelledby="footer-models">
          <h2 id="footer-models" className="eyebrow">
            Models
          </h2>
          <ul className={styles.list}>
            {BIKES.map((bike) => (
              <li key={bike.id}>
                <Link href="/#models" className={styles.link}>
                  <span>{bike.name}</span>
                  <span className={`${styles.meta} mono`}>from {formatEuro(bike.basePrice)}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/configure/" className={styles.link}>
                Configure
              </Link>
            </li>
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-studios">
          <h2 id="footer-studios" className="eyebrow">
            Studios
          </h2>
          <ul className={styles.list}>
            {STUDIOS.map((studio) => (
              <li key={studio.id}>
                <Link href="/test-ride/" className={styles.link}>
                  <span>{studio.city}</span>
                  <span className={styles.meta}>{studio.name.replace(`${studio.city} `, "")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-labelledby="footer-support">
          <h2 id="footer-support" className="eyebrow">
            Support
          </h2>
          <ul className={styles.list}>
            <li>
              <Link href="/test-ride/" className={styles.link}>
                Book a test ride
              </Link>
            </li>
            <li>
              <Link href="/#savings" className={styles.link}>
                Savings calculator
              </Link>
            </li>
            <li>
              <span className={styles.text}>2-year frame &amp; motor warranty</span>
            </li>
            <li>
              <span className={styles.text}>Free 30-day returns</span>
            </li>
          </ul>
        </nav>

        <div className={styles.column}>
          <h2 className="eyebrow">Contact</h2>
          <ul className={styles.list}>
            <li>
              <a href={`mailto:${CONTACT_EMAIL}`} className={`${styles.link} ${styles.email}`}>
                {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              <span className={styles.text}>Mon–Sat, 09:30–18:00 CET</span>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={`container ${styles.bottomInner}`}>
          <p className="mono">© 2026 Velo Noir</p>
          <p className={styles.note}>Concept showcase built with Next.js — fictional brand &amp; sample data.</p>
        </div>
      </div>
    </footer>
  );
}

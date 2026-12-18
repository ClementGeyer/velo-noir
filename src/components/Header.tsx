"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useReservation } from "@/context/ReservationContext";
import styles from "./Header.module.css";

interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Models", href: "/#models" },
  { label: "Savings", href: "/#savings" },
  { label: "Configure", href: "/configure/" },
  { label: "Test Ride", href: "/test-ride/" },
];

function isCurrent(pathname: string | null, href: string): boolean {
  if (!pathname || href.includes("#")) return false;
  const normalize = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  return normalize(pathname) === normalize(href);
}

export default function Header() {
  const pathname = usePathname();
  const { itemCount, openDrawer } = useReservation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  const closeMenu = () => setMenuOpen(false);

  // Close the mobile menu on Escape and when the viewport grows to desktop.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onChange);
    };
  }, [menuOpen]);

  const reserveLabel = `Reserve (${itemCount})`;

  return (
    <header className={styles.header} data-menu-open={menuOpen || undefined}>
      <div className={`container ${styles.bar}`}>
        <Link href="/" className={styles.wordmark} aria-label="Velo Noir — home" onClick={closeMenu}>
          VELO NOIR
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          <ul className={styles.navList}>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={styles.navLink}
                  aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.reserveButton}
            onClick={() => {
              closeMenu();
              openDrawer();
            }}
            aria-label={`${reserveLabel} — view reserved builds`}
            aria-haspopup="dialog"
          >
            <span>Reserve</span>
            <span className={`${styles.count} tabular-nums`} aria-hidden="true">
              ({itemCount})
            </span>
          </button>
          <Link href="/configure/" className={styles.cta}>
            Configure
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className={styles.menuIcon} aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      <div id={menuId} className={styles.mobilePanel} data-open={menuOpen || undefined} inert={!menuOpen}>
        <nav aria-label="Mobile">
          <ul className={`container ${styles.mobileList}`}>
            {NAV_ITEMS.map((item, index) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={styles.mobileLink}
                  aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                  onClick={closeMenu}
                >
                  <span className="mono" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {item.label}
                </Link>
              </li>
            ))}
            <li className={styles.mobileCtaItem}>
              <Link href="/configure/" className={`${styles.cta} ${styles.mobileCta}`} onClick={closeMenu}>
                Configure your Noir
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

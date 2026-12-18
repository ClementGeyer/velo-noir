"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  MAX_QUANTITY_PER_ITEM,
  useReservation,
  type ReservationItem,
} from "@/context/ReservationContext";
import { formatEuro, getAddOn, getBattery, getBike, getFrameColor } from "@/data/bikes";
import styles from "./CartDrawer.module.css";

/** Refundable reservation deposit per bike, in whole euros. */
export const RESERVATION_DEPOSIT_EUR = 150;
export const DELIVERY_WINDOW = "3–4 weeks";
export const RESERVATION_REFERENCE = "VN-ORDER-2027-814";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ConfirmedReservation {
  items: readonly ReservationItem[];
  bikeCount: number;
  subtotal: number;
  deposit: number;
}

function describeItem(item: ReservationItem) {
  const bike = getBike(item.bikeId);
  const color = getFrameColor(item.colorId);
  const battery = getBattery(item.batteryId);
  const addOns = item.addOnIds.map((id) => getAddOn(id).name);
  return { bike, color, battery, addOns };
}

export default function CartDrawer() {
  const { items, isDrawerOpen, closeDrawer, updateQuantity, removeItem, clearItems, totalPrice, itemCount } =
    useReservation();
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const deposit = itemCount * RESERVATION_DEPOSIT_EUR;

  /** Closing from the confirmation view completes the flow: clear the cart too. */
  const handleClose = useCallback(() => {
    if (confirmed) {
      clearItems();
      setConfirmed(null);
    }
    closeDrawer();
  }, [confirmed, clearItems, closeDrawer]);

  // Focus management + scroll lock + Escape while open.
  useEffect(() => {
    if (!isDrawerOpen) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    headingRef.current?.focus();

    return () => {
      root.style.overflow = previousOverflow;
      const target = returnFocusRef.current;
      if (target && target.isConnected) target.focus();
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, handleClose]);

  // Move focus to the new view's heading when switching to/from confirmation.
  useEffect(() => {
    if (isDrawerOpen) headingRef.current?.focus();
  }, [confirmed, isDrawerOpen]);

  /** Keep Tab / Shift+Tab inside the dialog. */
  const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === headingRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleComplete = () => {
    setConfirmed({ items, bikeCount: itemCount, subtotal: totalPrice, deposit });
  };

  const handleClearAndClose = () => {
    clearItems();
    setConfirmed(null);
    closeDrawer();
  };

  if (!isDrawerOpen) return null;

  return (
    <div className={styles.root}>
      <div className={styles.backdrop} onClick={handleClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={trapFocus}
      >
        <div className={styles.head}>
          <div>
            <p className="eyebrow">{confirmed ? "Confirmed" : "Reservation"}</p>
            <h2 id={titleId} ref={headingRef} tabIndex={-1} className={styles.title}>
              {confirmed ? "You’re on the list." : `Your builds (${itemCount})`}
            </h2>
          </div>
          <button type="button" className={styles.close} onClick={handleClose} aria-label="Close reservation drawer">
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {confirmed ? (
          <ConfirmationView confirmed={confirmed} onClearAndClose={handleClearAndClose} />
        ) : items.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No bikes reserved yet</p>
            <p className={styles.muted}>
              Configure a Noir One or Noir Cargo and add it here to hold your build with a refundable deposit.
            </p>
            <Link href="/configure/" className={styles.primary} onClick={closeDrawer}>
              Configure your Noir
            </Link>
          </div>
        ) : (
          <>
            <ul className={styles.list} aria-label="Reserved builds">
              {items.map((item) => (
                <CartLine
                  key={item.id}
                  item={item}
                  onQuantity={(q) => updateQuantity(item.id, q)}
                  onRemove={() => removeItem(item.id)}
                />
              ))}
            </ul>

            <div className={styles.summary}>
              <dl className={styles.totals}>
                <div className={styles.totalRow}>
                  <dt>Subtotal</dt>
                  <dd className="mono">{formatEuro(totalPrice)}</dd>
                </div>
                <div className={styles.totalRow}>
                  <dt>
                    {formatEuro(RESERVATION_DEPOSIT_EUR)} refundable reservation deposit
                    <span className={styles.muted}> × {itemCount}</span>
                  </dt>
                  <dd className="mono">{formatEuro(deposit)}</dd>
                </div>
                <div className={styles.totalRow}>
                  <dt>Estimated delivery</dt>
                  <dd className="mono">{DELIVERY_WINDOW}</dd>
                </div>
                <div className={`${styles.totalRow} ${styles.dueRow}`}>
                  <dt>Due today</dt>
                  <dd className="mono" aria-live="polite">
                    {formatEuro(deposit)}
                  </dd>
                </div>
              </dl>
              <button type="button" className={styles.primary} onClick={handleComplete}>
                Complete Mock Reservation
              </button>
              <p className={styles.note}>Simulated checkout — no payment is charged.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CartLine({
  item,
  onQuantity,
  onRemove,
}: {
  item: ReservationItem;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { bike, color, battery, addOns } = describeItem(item);
  const label = `${bike.name}, ${color.name}`;

  return (
    <li className={styles.line}>
      <span className={styles.swatch} style={{ background: color.hex }} aria-hidden="true" />
      <div className={styles.lineBody}>
        <div className={styles.lineHead}>
          <p className={styles.lineTitle}>{bike.name}</p>
          <p className={`mono ${styles.linePrice}`}>{formatEuro(item.unitPrice)}</p>
        </div>
        <p className={styles.lineMeta}>
          {color.name} · {battery.name.replace(/(\d)km/, "$1 km")} battery
        </p>
        <p className={styles.lineMeta}>{addOns.length > 0 ? addOns.join(", ") : "No add-ons"}</p>

        <div className={styles.lineActions}>
          <div className={styles.stepper} role="group" aria-label={`Quantity for ${label}`}>
            <button
              type="button"
              className={styles.stepButton}
              onClick={() => onQuantity(item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label={`Decrease quantity of ${label}`}
            >
              −
            </button>
            <output className={`mono ${styles.stepValue}`} aria-live="polite" aria-label={`Quantity ${item.quantity}`}>
              {item.quantity}
            </output>
            <button
              type="button"
              className={styles.stepButton}
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={item.quantity >= MAX_QUANTITY_PER_ITEM}
              aria-label={`Increase quantity of ${label}`}
            >
              +
            </button>
          </div>
          <button type="button" className={styles.remove} onClick={onRemove} aria-label={`Remove ${label}`}>
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

function ConfirmationView({
  confirmed,
  onClearAndClose,
}: {
  confirmed: ConfirmedReservation;
  onClearAndClose: () => void;
}) {
  return (
    <div className={styles.confirm}>
      <div className={styles.reference}>
        <span className="eyebrow">Reference</span>
        <span className={`mono ${styles.referenceCode}`}>{RESERVATION_REFERENCE}</span>
      </div>

      <ul className={styles.confirmList} aria-label="Reserved bikes">
        {confirmed.items.map((item) => {
          const { bike, color, battery } = describeItem(item);
          return (
            <li key={item.id} className={styles.confirmItem}>
              <span className={styles.swatchSmall} style={{ background: color.hex }} aria-hidden="true" />
              <span className={styles.confirmName}>
                {item.quantity} × {bike.name}
                <span className={styles.muted}>
                  {" "}
                  · {color.name} · {battery.name.replace(/(\d)km/, "$1 km")}
                </span>
              </span>
              <span className="mono">{formatEuro(item.unitPrice * item.quantity)}</span>
            </li>
          );
        })}
      </ul>

      <dl className={styles.totals}>
        <div className={styles.totalRow}>
          <dt>Bikes reserved</dt>
          <dd className="mono">{confirmed.bikeCount}</dd>
        </div>
        <div className={styles.totalRow}>
          <dt>Build total</dt>
          <dd className="mono">{formatEuro(confirmed.subtotal)}</dd>
        </div>
        <div className={`${styles.totalRow} ${styles.dueRow}`}>
          <dt>Refundable deposit</dt>
          <dd className="mono">{formatEuro(confirmed.deposit)}</dd>
        </div>
        <div className={styles.totalRow}>
          <dt>Estimated delivery</dt>
          <dd className="mono">{DELIVERY_WINDOW}</dd>
        </div>
      </dl>

      <p className={styles.notice} role="note">
        Simulated reservation — no payment is charged.
      </p>

      <button type="button" className={styles.primary} onClick={onClearAndClose}>
        Clear &amp; Close
      </button>
    </div>
  );
}

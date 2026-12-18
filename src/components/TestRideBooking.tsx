"use client";

import {
  type RefObject,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { BIKES, type BikeId } from "@/data/bikes";
import {
  AVAILABILITY_MONTH_LABEL,
  BIKES_PER_SLOT,
  STUDIOS,
  TEST_RIDE_DURATION_MIN,
  formatStudioAddress,
  getJanuaryCalendar,
  getSlotEnd,
  getSlotsForDate,
  getStudio,
  type StudioId,
  type TestRideDay,
} from "@/data/studios";
import styles from "./TestRideBooking.module.css";

/* -------------------------------------------------------------------------- */
/*                                    Data                                    */
/* -------------------------------------------------------------------------- */

export const TEST_RIDE_REFERENCE = "VN-RIDE-2027-309";

type HeightBandId = "160-172" | "173-184" | "185-198";

interface HeightBand {
  id: HeightBandId;
  label: string;
  /** Saddle height preset in cm (BB centre to saddle top), per model. */
  saddleCm: Record<BikeId, number>;
}

const HEIGHT_BANDS: readonly HeightBand[] = [
  { id: "160-172", label: "160–172 cm", saddleCm: { "noir-one": 72, "noir-cargo": 70 } },
  { id: "173-184", label: "173–184 cm", saddleCm: { "noir-one": 78, "noir-cargo": 76 } },
  { id: "185-198", label: "185–198 cm", saddleCm: { "noir-one": 84, "noir-cargo": 82 } },
];

const MODEL_NOTE: Record<BikeId, string> = {
  "noir-one": "Belt-drive commuter · 18.2 kg",
  "noir-cargo": "Long-tail cargo · 160 kg payload",
};

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
/** Monday-first column headers (European calendar). */
const WEEK_HEADERS = [
  { short: "Mon", long: "Monday" },
  { short: "Tue", long: "Tuesday" },
  { short: "Wed", long: "Wednesday" },
  { short: "Thu", long: "Thursday" },
  { short: "Fri", long: "Friday" },
  { short: "Sat", long: "Saturday" },
  { short: "Sun", long: "Sunday" },
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s().-]{6,20}$/;
const NOTES_MAX = 400;

function formatLongDate(day: TestRideDay): string {
  return `${WEEKDAY_NAMES[day.weekday]} ${day.day} January 2027`;
}

function getHeightBand(id: HeightBandId): HeightBand {
  const band = HEIGHT_BANDS.find((b) => b.id === id);
  if (!band) throw new Error(`Unknown height band: ${id}`);
  return band;
}

function getBikeName(id: BikeId): string {
  return BIKES.find((b) => b.id === id)?.name ?? id;
}

/* -------------------------------------------------------------------------- */
/*                                 Validation                                 */
/* -------------------------------------------------------------------------- */

interface Details {
  name: string;
  email: string;
  phone: string;
  notes: string;
}

type DetailField = keyof Details;
type FieldErrors = Partial<Record<DetailField, string>>;

const EMPTY_DETAILS: Details = { name: "", email: "", phone: "", notes: "" };

function validateDetails(d: Details): FieldErrors {
  const errors: FieldErrors = {};
  const name = d.name.trim();
  if (!name) errors.name = "Enter your full name.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";

  const email = d.email.trim();
  if (!email) errors.email = "Enter your email so we can send the booking details.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email, e.g. name@example.com.";

  const phone = d.phone.trim();
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = "Use digits, spaces and an optional leading +.";

  if (d.notes.length > NOTES_MAX) errors.notes = `Keep notes under ${NOTES_MAX} characters.`;
  return errors;
}

interface Booking {
  studioId: StudioId;
  bikeId: BikeId;
  heightBandId: HeightBandId;
  date: string;
  time: string;
  details: Details;
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export default function TestRideBooking() {
  const uid = useId();
  const [studioId, setStudioId] = useState<StudioId | null>(null);
  const [bikeId, setBikeId] = useState<BikeId>("noir-one");
  const [heightBandId, setHeightBandId] = useState<HeightBandId | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const [touched, setTouched] = useState<Partial<Record<DetailField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const studioRef = useRef<HTMLFieldSetElement>(null);
  const heightRef = useRef<HTMLFieldSetElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLFieldSetElement>(null);
  const fieldRefs = useRef<Partial<Record<DetailField, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);

  const calendar = useMemo(() => (studioId ? getJanuaryCalendar(studioId) : null), [studioId]);
  const selectedDay = calendar && date ? (calendar.find((d) => d.date === date) ?? null) : null;
  const slots = useMemo(
    () => (studioId && date ? getSlotsForDate(studioId, date, bikeId) : []),
    [studioId, date, bikeId],
  );
  // A slot can become unavailable when the model changes — derive instead of syncing state.
  const time = selectedTime && slots.some((s) => s.time === selectedTime && s.bikesLeft > 0) ? selectedTime : null;

  const studio = studioId ? getStudio(studioId) : null;
  const heightBand = heightBandId ? getHeightBand(heightBandId) : null;
  const detailErrors = validateDetails(details);
  const stepErrors = {
    studio: studioId ? undefined : "Choose a studio.",
    height: heightBandId ? undefined : "Choose your height band.",
    date: date ? undefined : studioId ? "Choose an available date." : "Choose a studio first to see dates.",
    time: time ? undefined : date ? "Choose a time slot." : "Choose a date to see time slots.",
  };

  const showError = (field: DetailField) => (submitted || touched[field] ? detailErrors[field] : undefined);

  const chooseStudio = (id: StudioId) => {
    if (id === studioId) return;
    setStudioId(id);
    setDate(null);
    setSelectedTime(null);
  };

  const chooseDate = (iso: string) => {
    if (iso === date) return;
    setDate(iso);
    setSelectedTime(null);
  };

  const updateDetail = (field: DetailField, value: string) => setDetails((d) => ({ ...d, [field]: value }));
  const touch = (field: DetailField) => setTouched((t) => (t[field] ? t : { ...t, [field]: true }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (!studioId) return studioRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    if (!heightBandId) return heightRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    if (!date) return dateRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
    if (!time) return slotRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
    const firstInvalid = (Object.keys(EMPTY_DETAILS) as DetailField[]).find((f) => detailErrors[f]);
    if (firstInvalid) return fieldRefs.current[firstInvalid]?.focus();

    setBooking({
      studioId,
      bikeId,
      heightBandId,
      date,
      time,
      details: {
        name: details.name.trim(),
        email: details.email.trim(),
        phone: details.phone.trim(),
        notes: details.notes.trim(),
      },
    });
    // Focus the confirmation heading once it has rendered.
    requestAnimationFrame(() => {
      confirmHeadingRef.current?.focus();
      confirmHeadingRef.current?.scrollIntoView({ block: "start" });
    });
  };

  const resetAll = () => {
    setStudioId(null);
    setBikeId("noir-one");
    setHeightBandId(null);
    setDate(null);
    setSelectedTime(null);
    setDetails(EMPTY_DETAILS);
    setTouched({});
    setSubmitted(false);
    setBooking(null);
  };

  if (booking) {
    return <ConfirmationCard booking={booking} headingRef={confirmHeadingRef} onReset={resetAll} />;
  }

  const name = (field: string) => `${uid}-${field}`;
  const errorId = (field: string) => `${uid}-${field}-error`;

  return (
    <div className={styles.layout}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Book a test ride">
        {/* ------------------------------ Step 1 ------------------------------ */}
        <fieldset
          ref={studioRef}
          className={styles.step}
          aria-describedby={submitted && stepErrors.studio ? errorId("studio") : undefined}
        >
          <legend className={styles.legend}>
            <span className={styles.stepIndex}>01</span> Choose a studio
          </legend>
          <div className={styles.studioGrid}>
            {STUDIOS.map((s) => {
              const checked = s.id === studioId;
              return (
                <label key={s.id} className={styles.card} data-checked={checked || undefined}>
                  <input
                    type="radio"
                    className={styles.input}
                    name={name("studio")}
                    value={s.id}
                    checked={checked}
                    onChange={() => chooseStudio(s.id)}
                  />
                  <span className={styles.cardTitle}>{s.name}</span>
                  <span className={styles.cardMeta}>{formatStudioAddress(s)}</span>
                  <span className={`mono ${styles.cardHours}`}>{s.hoursLabel}</span>
                </label>
              );
            })}
          </div>
          {submitted && stepErrors.studio && (
            <p id={errorId("studio")} className={styles.error}>
              {stepErrors.studio}
            </p>
          )}
        </fieldset>

        {/* ------------------------------ Step 2 ------------------------------ */}
        <div className={styles.step} role="group" aria-labelledby={name("step2")}>
          <p id={name("step2")} className={styles.legend}>
            <span className={styles.stepIndex}>02</span> Bike &amp; rider setup
          </p>
          <fieldset className={styles.subgroup}>
            <legend className={styles.sublegend}>Model</legend>
            <div className={styles.toggle}>
              {BIKES.map((b) => {
                const checked = b.id === bikeId;
                return (
                  <label key={b.id} className={styles.toggleOption} data-checked={checked || undefined}>
                    <input
                      type="radio"
                      className={styles.input}
                      name={name("model")}
                      value={b.id}
                      checked={checked}
                      onChange={() => setBikeId(b.id)}
                    />
                    <span className={styles.cardTitle}>{b.name}</span>
                    <span className={styles.cardMeta}>{MODEL_NOTE[b.id]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset
            ref={heightRef}
            className={styles.subgroup}
            aria-describedby={submitted && stepErrors.height ? errorId("height") : undefined}
          >
            <legend className={styles.sublegend}>Rider height</legend>
            <div className={styles.bands}>
              {HEIGHT_BANDS.map((band) => {
                const checked = band.id === heightBandId;
                return (
                  <label key={band.id} className={styles.band} data-checked={checked || undefined}>
                    <input
                      type="radio"
                      className={styles.input}
                      name={name("height")}
                      value={band.id}
                      checked={checked}
                      onChange={() => setHeightBandId(band.id)}
                    />
                    <span className="mono">{band.label}</span>
                  </label>
                );
              })}
            </div>
            <p className={styles.hint}>We pre-set the saddle height before you arrive.</p>
            {submitted && stepErrors.height && (
              <p id={errorId("height")} className={styles.error}>
                {stepErrors.height}
              </p>
            )}
          </fieldset>
        </div>

        {/* ------------------------------ Step 3 ------------------------------ */}
        <div className={styles.step} role="group" aria-labelledby={name("step3")}>
          <p id={name("step3")} className={styles.legend}>
            <span className={styles.stepIndex}>03</span> Date &amp; time
          </p>

          <div ref={dateRef}>
            {calendar ? (
              <Calendar
                days={calendar}
                selected={date}
                onSelect={chooseDate}
                describedBy={submitted && stepErrors.date ? errorId("date") : undefined}
              />
            ) : (
              <p className={styles.placeholder}>Choose a studio to see January 2027 availability.</p>
            )}
            {submitted && studioId && stepErrors.date && (
              <p id={errorId("date")} className={styles.error}>
                {stepErrors.date}
              </p>
            )}
          </div>

          {selectedDay && (
            <fieldset
              ref={slotRef}
              className={styles.subgroup}
              aria-describedby={submitted && stepErrors.time ? errorId("time") : undefined}
            >
              <legend className={styles.sublegend}>
                {TEST_RIDE_DURATION_MIN}-minute rides · {formatLongDate(selectedDay)}
              </legend>
              <div className={styles.slots}>
                {slots.map((slot) => {
                  const checked = slot.time === time;
                  const disabled = slot.bikesLeft === 0;
                  return (
                    <label
                      key={slot.time}
                      className={styles.slot}
                      data-checked={checked || undefined}
                      data-disabled={disabled || undefined}
                    >
                      <input
                        type="radio"
                        className={styles.input}
                        name={name("slot")}
                        value={slot.time}
                        checked={checked}
                        disabled={disabled}
                        onChange={() => setSelectedTime(slot.time)}
                      />
                      <span className={`mono ${styles.slotTime}`}>{slot.time}</span>
                      <span className={styles.slotMeta}>
                        {disabled
                          ? "Fully booked"
                          : `${slot.bikesLeft} of ${BIKES_PER_SLOT} ${getBikeName(bikeId)} left`}
                      </span>
                    </label>
                  );
                })}
              </div>
              {slots.every((s) => s.bikesLeft === 0) && (
                <p className={styles.hint}>No {getBikeName(bikeId)} left this day — try another date or model.</p>
              )}
              {submitted && stepErrors.time && (
                <p id={errorId("time")} className={styles.error}>
                  {stepErrors.time}
                </p>
              )}
            </fieldset>
          )}
        </div>

        {/* ------------------------------ Step 4 ------------------------------ */}
        <fieldset className={styles.step}>
          <legend className={styles.legend}>
            <span className={styles.stepIndex}>04</span> Your details
          </legend>
          <div className={styles.fields}>
            <TextField
              id={name("name")}
              label="Full name"
              autoComplete="name"
              value={details.name}
              error={showError("name")}
              required
              inputRef={(el) => {
                fieldRefs.current.name = el;
              }}
              onChange={(v) => updateDetail("name", v)}
              onBlur={() => touch("name")}
            />
            <TextField
              id={name("email")}
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={details.email}
              error={showError("email")}
              required
              inputRef={(el) => {
                fieldRefs.current.email = el;
              }}
              onChange={(v) => updateDetail("email", v)}
              onBlur={() => touch("email")}
            />
            <TextField
              id={name("phone")}
              label="Phone"
              optional
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={details.phone}
              error={showError("phone")}
              inputRef={(el) => {
                fieldRefs.current.phone = el;
              }}
              onChange={(v) => updateDetail("phone", v)}
              onBlur={() => touch("phone")}
            />
            <TextField
              id={name("notes")}
              label="Notes"
              optional
              multiline
              hint={`${details.notes.length}/${NOTES_MAX}`}
              value={details.notes}
              error={showError("notes")}
              inputRef={(el) => {
                fieldRefs.current.notes = el;
              }}
              onChange={(v) => updateDetail("notes", v)}
              onBlur={() => touch("notes")}
            />
          </div>
        </fieldset>

        <div className={styles.submitRow}>
          <button type="submit" className={styles.primary}>
            Confirm test ride
          </button>
          <p className={styles.hint}>Free · {TEST_RIDE_DURATION_MIN} minutes · Simulated booking, no charge.</p>
        </div>
      </form>

      {/* ------------------------------ Summary ------------------------------ */}
      <aside className={styles.summaryCol} aria-labelledby={name("summary-title")}>
        <div className={styles.summary}>
          <p className="eyebrow">Live booking summary</p>
          <h2 id={name("summary-title")} className={styles.summaryTitle}>
            Your test ride
          </h2>
          <dl className={styles.summaryList}>
            <SummaryRow label="Studio" value={studio?.name} detail={studio ? formatStudioAddress(studio) : undefined} />
            <SummaryRow
              label="Bike"
              value={getBikeName(bikeId)}
              detail={heightBand ? `Saddle height preset ${heightBand.saddleCm[bikeId]} cm` : undefined}
            />
            <SummaryRow label="Rider height" value={heightBand?.label} />
            <SummaryRow label="Date" value={selectedDay ? formatLongDate(selectedDay) : undefined} />
            <SummaryRow label="Time" value={time ? `${time}–${getSlotEnd(time)}` : undefined} />
            <SummaryRow label="Price" value="Free" />
          </dl>
          <p className={styles.summaryNote}>Simulated studio booking — no charge applies.</p>
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Calendar                                  */
/* -------------------------------------------------------------------------- */

function Calendar({
  days,
  selected,
  onSelect,
  describedBy,
}: {
  days: readonly TestRideDay[];
  selected: string | null;
  onSelect: (iso: string) => void;
  describedBy?: string;
}) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const firstAvailable = days.findIndex((d) => d.status === "available");
  const selectedIndex = selected ? days.findIndex((d) => d.date === selected) : -1;
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const tabbableIndex = focusIndex ?? (selectedIndex >= 0 ? selectedIndex : Math.max(0, firstAvailable));

  // Monday-first offset: JS weekday 0 = Sunday -> column 6.
  const leading = (days[0].weekday + 6) % 7;
  const cells: (TestRideDay | null)[] = [...Array<null>(leading).fill(null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (TestRideDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const moveFocus = (index: number) => {
    const next = Math.min(days.length - 1, Math.max(0, index));
    setFocusIndex(next);
    buttonRefs.current[next]?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in delta) {
      event.preventDefault();
      moveFocus(index + delta[event.key]);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(index - ((days[index].weekday + 6) % 7));
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(index + (6 - ((days[index].weekday + 6) % 7)));
    }
  };

  return (
    <div className={styles.calendar}>
      <div className={styles.calendarHead}>
        <p id={titleId} className={styles.calendarTitle}>
          {AVAILABILITY_MONTH_LABEL}
        </p>
        <ul className={styles.legendList} aria-label="Calendar legend">
          <li>
            <span className={styles.dotAvailable} aria-hidden="true" /> Available
          </li>
          <li>
            <span className={styles.dotFull} aria-hidden="true" /> Full
          </li>
          <li>
            <span className={styles.dotClosed} aria-hidden="true" /> Closed
          </li>
        </ul>
      </div>
      <table className={styles.grid} aria-labelledby={titleId} aria-describedby={describedBy}>
        <thead>
          <tr>
            {WEEK_HEADERS.map((h) => (
              <th key={h.short} scope="col" abbr={h.long}>
                {h.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((day, di) => {
                if (!day) return <td key={`empty-${wi}-${di}`} />;
                const index = day.day - 1;
                const isSelected = day.date === selected;
                const isAvailable = day.status === "available";
                const statusLabel =
                  day.status === "available" ? "available" : day.status === "full" ? "fully booked" : "closed";
                return (
                  <td key={day.date}>
                    <button
                      ref={(el) => {
                        buttonRefs.current[index] = el;
                      }}
                      type="button"
                      className={styles.day}
                      data-status={day.status}
                      data-selected={isSelected || undefined}
                      tabIndex={index === tabbableIndex ? 0 : -1}
                      aria-pressed={isAvailable ? isSelected : undefined}
                      aria-disabled={!isAvailable || undefined}
                      aria-label={`${formatLongDate(day)}, ${statusLabel}`}
                      onClick={() => {
                        setFocusIndex(index);
                        if (isAvailable) onSelect(day.date);
                      }}
                      onKeyDown={(e) => onKeyDown(e, index)}
                    >
                      <span className="mono">{day.day}</span>
                      {day.status === "full" && <span className={styles.dayTag}>Full</span>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.hint}>Use arrow keys to move between dates. Closed Mondays.</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Form helpers                                */
/* -------------------------------------------------------------------------- */

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  multiline?: boolean;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel";
  inputRef: (el: HTMLInputElement | HTMLTextAreaElement | null) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function TextField({
  id,
  label,
  value,
  error,
  hint,
  required,
  optional,
  multiline,
  type = "text",
  autoComplete,
  inputMode,
  inputRef,
  onChange,
  onBlur,
}: TextFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const shared = {
    id,
    value,
    className: styles.control,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy,
    "aria-required": required || undefined,
    onBlur,
  };

  return (
    <div className={styles.field} data-wide={multiline || undefined}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {optional && <span className={styles.optional}> (optional)</span>}
      </label>
      {multiline ? (
        <textarea {...shared} ref={inputRef} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...shared}
          ref={inputRef}
          type={type}
          autoComplete={autoComplete}
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && (
        <span id={hintId} className={`mono ${styles.counter}`}>
          {hint}
        </span>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

function SummaryRow({ label, value, detail }: { label: string; value?: string; detail?: string }) {
  return (
    <div className={styles.summaryRow}>
      <dt>{label}</dt>
      <dd data-empty={!value || undefined}>
        {value ?? "—"}
        {detail && <span className={styles.summaryDetail}>{detail}</span>}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Confirmation                                */
/* -------------------------------------------------------------------------- */

function ConfirmationCard({
  booking,
  headingRef,
  onReset,
}: {
  booking: Booking;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onReset: () => void;
}) {
  const studio = getStudio(booking.studioId);
  const band = getHeightBand(booking.heightBandId);
  const day = getJanuaryCalendar(booking.studioId).find((d) => d.date === booking.date);

  return (
    <section className={styles.confirmation} aria-labelledby="test-ride-confirmed">
      <p className="eyebrow">Booking confirmed</p>
      <h2 id="test-ride-confirmed" ref={headingRef} tabIndex={-1} className={styles.confirmTitle}>
        See you in {studio.city}, {booking.details.name.split(/\s+/)[0]}.
      </h2>

      <div className={styles.reference}>
        <span className="eyebrow">Booking reference</span>
        <span className={`mono ${styles.referenceCode}`}>{TEST_RIDE_REFERENCE}</span>
      </div>

      <dl className={styles.summaryList}>
        <SummaryRow label="Studio" value={studio.name} detail={formatStudioAddress(studio)} />
        <SummaryRow
          label="Bike"
          value={getBikeName(booking.bikeId)}
          detail={`Saddle height preset ${band.saddleCm[booking.bikeId]} cm · rider ${band.label}`}
        />
        <SummaryRow label="Date" value={day ? formatLongDate(day) : booking.date} />
        <SummaryRow label="Time" value={`${booking.time}–${getSlotEnd(booking.time)} (${TEST_RIDE_DURATION_MIN} min)`} />
        <SummaryRow label="Confirmation sent to" value={booking.details.email} />
      </dl>

      <p className={styles.notice} role="note">
        Simulated studio booking — no charge applies.
      </p>

      <button type="button" className={styles.primary} onClick={onReset}>
        Book Another Ride
      </button>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useId, useState } from "react";
import BikeShowcaseSvg, { type BikeColor, type BikeModel } from "@/components/BikeShowcaseSvg";
import { BIKES, formatEuro, type Bike, type BikeId } from "@/data/bikes";
import styles from "./ModelComparison.module.css";

interface CardMeta {
  model: BikeModel;
  color: BikeColor;
  category: string;
}

const CARD_META: Record<BikeId, CardMeta> = {
  "noir-one": { model: "one", color: "obsidian", category: "Urban Commuter" },
  "noir-cargo": { model: "cargo", color: "titanium", category: "City Utility" },
};

const tiresShort = (bike: Bike) => bike.specs.wheels.replace(/\s.*$/, "");

function cardSpecs(bike: Bike) {
  const { specs } = bike;
  return [
    { label: "Weight", value: `${specs.weightKg.toFixed(1)} kg` },
    { label: "Range", value: `${specs.rangeExtendedKm} km` },
    { label: "Torque", value: `${specs.torqueNm} Nm` },
    bike.id === "noir-cargo"
      ? { label: "Payload", value: `${specs.maxPayloadKg} kg` }
      : { label: "Wheels", value: tiresShort(bike) },
  ];
}

const MATRIX_ROWS: { label: string; value: (bike: Bike) => string }[] = [
  { label: "Weight", value: (b) => `${b.specs.weightKg.toFixed(1)} kg` },
  { label: "Motor & Torque", value: (b) => `${b.specs.motorWatts}W ${b.specs.motorType.toLowerCase()} · ${b.specs.torqueNm} Nm` },
  { label: "Range (Std / Ext)", value: (b) => `${b.specs.rangeStandardKm} / ${b.specs.rangeExtendedKm} km` },
  { label: "Max Payload", value: (b) => `${b.specs.maxPayloadKg} kg` },
  { label: "Drivetrain", value: (b) => b.specs.drivetrain },
  { label: "Tires", value: (b) => b.specs.wheels },
  { label: "Charging Time", value: (b) => `${b.specs.chargeHours} hrs` },
  { label: "Base Price", value: (b) => formatEuro(b.basePrice) },
];

export default function ModelComparison() {
  const [expanded, setExpanded] = useState(false);
  const matrixId = useId();

  return (
    <section id="models" className={styles.section} aria-labelledby="models-title">
      <div className="container">
        <header className={styles.head}>
          <div>
            <p className="eyebrow">Model line-up</p>
            <h2 id="models-title" className={styles.title}>
              Two frames. One quiet drivetrain.
            </h2>
          </div>
          <p className={styles.intro}>
            Same carbon belt drive, same 250W silent hub motor, same integrated battery. Pick the frame that fits
            your city.
          </p>
        </header>

        <ul className={styles.cards}>
          {BIKES.map((bike) => {
            const meta = CARD_META[bike.id];
            return (
              <li key={bike.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <p className={styles.category}>{meta.category}</p>
                    <h3 className={styles.name}>{bike.name}</h3>
                  </div>
                  <p className={styles.price}>
                    <span>from</span> {formatEuro(bike.basePrice)}
                  </p>
                </div>

                <div className={styles.preview}>
                  <BikeShowcaseSvg model={meta.model} color={meta.color} />
                </div>

                <dl className={styles.specs}>
                  {cardSpecs(bike).map((s) => (
                    <div key={s.label} className={styles.spec}>
                      <dt>{s.label}</dt>
                      <dd>{s.value}</dd>
                    </div>
                  ))}
                </dl>

                <Link
                  href={`/configure/?model=${meta.model}`}
                  className={styles.configure}
                  aria-label={`Configure ${bike.name}`}
                >
                  Configure <span aria-hidden="true">→</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.compare}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            aria-controls={matrixId}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Hide Full Specs" : "Compare Full Specs"}
            <span className={styles.toggleIcon} aria-hidden="true">
              {expanded ? "−" : "+"}
            </span>
          </button>

          <div id={matrixId} className={styles.matrixWrap} hidden={!expanded}>
            <table className={styles.matrix}>
              <caption className="visually-hidden">Noir One and Noir Cargo full specification comparison</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">Specification</span>
                  </th>
                  {BIKES.map((b) => (
                    <th key={b.id} scope="col">
                      {b.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX_ROWS.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {BIKES.map((b) => (
                      <td key={b.id}>{row.value(b)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

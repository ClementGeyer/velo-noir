import type { Metadata } from "next";
import BikeConfigurator from "@/components/BikeConfigurator";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Configure",
  description:
    "Configure your Velo Noir — choose a model, frame color, battery and accessories, see live weight, range and price, and share your exact build.",
};

export default function ConfigurePage() {
  return (
    <section className={styles.section} aria-labelledby="configure-title">
      <div className="container">
        <header className={styles.head}>
          <p className="eyebrow">Configurator</p>
          <h1 id="configure-title" className={styles.title}>
            Build your <em>Noir</em>.
          </h1>
          <p className={styles.lead}>
            Pick a frame, a finish and a battery, add the hardware you need — weight, range and price update live.
            Every build has its own link.
          </p>
        </header>
        <BikeConfigurator />
      </div>
    </section>
  );
}

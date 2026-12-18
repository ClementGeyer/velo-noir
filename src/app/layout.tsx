import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { ReservationProvider } from "@/context/ReservationContext";
import "@/styles/globals.css";

const spaceGrotesk = Space_Grotesk({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

const inter = Inter({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const jetBrainsMono = JetBrains_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

const SITE_NAME = "Velo Noir";
const SITE_DESCRIPTION =
  "Velo Noir builds quiet, industrial-grade urban e-bikes. Noir One and Noir Cargo — carbon belt drive, 250W hub motor, up to 110 km range. Configure yours or book a test ride in Paris, Lyon, Bordeaux or Amsterdam.";

export const metadata: Metadata = {
  title: {
    default: "Velo Noir — Urban Electric Bikes",
    template: "%s — Velo Noir",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["electric bike", "e-bike", "urban e-bike", "cargo bike", "belt drive", "Velo Noir"],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "Velo Noir — Urban Electric Bikes",
    description: SITE_DESCRIPTION,
    locale: "en_GB",
  },
  twitter: {
    card: "summary",
    title: "Velo Noir — Urban Electric Bikes",
    description: SITE_DESCRIPTION,
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0D",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetBrainsMono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ReservationProvider>
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </ReservationProvider>
      </body>
    </html>
  );
}

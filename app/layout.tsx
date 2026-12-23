import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono, Manrope } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { MotionBoot } from "@/components/visual/motion-boot";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "MineCore — Power Your Crypto Mining Journey",
    template: "%s · MineCore",
  },
  description:
    "MineCore owns and operates professional mining hardware and rents hashrate capacity through fixed-term contracts. Review estimated outputs, contracts and risk disclosures before renting.",
  applicationName: "MineCore",
  appleWebApp: {
    capable: true,
    title: "MineCore",
    statusBarStyle: "black-translucent",
  },
  keywords: ["mining power rental", "hashrate", "mining contracts", "MineCore"],
  openGraph: {
    title: "MineCore — Power Your Crypto Mining Journey",
    description:
      "Fixed-term mining capacity contracts on professionally managed hardware. Estimated outputs are illustrative and not guaranteed.",
    type: "website",
    siteName: "MineCore",
  },
  twitter: {
    card: "summary_large_image",
    title: "MineCore — Power Your Crypto Mining Journey",
    description: "Fixed-term mining capacity contracts on professionally managed hardware.",
  },
};

export const viewport: Viewport = {
  themeColor: "#091B2E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${instrument.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var c=localStorage.getItem("mc-theme");var m=window.matchMedia("(prefers-color-scheme: dark)").matches;var r=c==="light"||c==="dark"?c:(m?"dark":"light");document.documentElement.dataset.mcTheme=r;document.documentElement.style.colorScheme=r;}catch(e){}})();',
          }}
        />
        <ThemeProvider>
          <MotionBoot />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

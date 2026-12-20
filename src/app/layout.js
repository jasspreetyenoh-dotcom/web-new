import { Caveat, Inter } from "next/font/google";
import GlobalDock from "@/components/GlobalDock";
import ClickSpark from "@/components/ClickSpark";
import { SITE_URL } from "@/lib/marketingMetadata";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});

// Handwritten font for small "running" text accents (e.g. Join as Creative).
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-script",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "YENOH | We Build Brands That Grow",
  description: "YENOH is a creative studio in Amritsar for content, advertising, websites and apps.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${caveat.variable}`}>
      <body>
        <ClickSpark sparkColor="#F6C000" sparkSize={3} sparkRadius={14} sparkCount={6} duration={385}>
          {children}
          <GlobalDock />
        </ClickSpark>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Baloo_Da_2, Hind_Siliguri } from "next/font/google";
import { NightSky } from "@/components/night-sky";
import { SoundToggle } from "@/components/sound-toggle";
import "./globals.css";

// Baloo Da 2 is a variable font; headings use it via --font-heading.
const balooDa2 = Baloo_Da_2({
  variable: "--font-baloo-da-2",
  subsets: ["bengali", "latin"],
  display: "swap",
});

// Hind Siliguri is the body face; weights cover normal, medium, semibold and bold.
const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "উইশ বক্স ২০২৭",
  description: "বন্ধুকে পাঠাও নতুন বছরের উইশ — একটু খেলার ছলে।",
};

export const viewport: Viewport = {
  themeColor: "#1B1147",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${balooDa2.variable} ${hindSiliguri.variable}`}>
      <body className="antialiased">
        <NightSky />
        <div className="fixed right-3 top-3 z-40 sm:right-4 sm:top-4">
          <SoundToggle />
        </div>
        <div className="page-shell">{children}</div>
      </body>
    </html>
  );
}

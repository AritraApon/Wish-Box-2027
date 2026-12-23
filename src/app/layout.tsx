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
        <div className="page-shell">
          <div className="mb-1 flex justify-end sm:mb-2">
            <SoundToggle />
          </div>
          {children}
          <footer className="mt-5 pb-2 pt-3 text-center text-sm leading-relaxed text-milk/60 sm:mt-6 sm:pt-4">
            Made by{" "}
            <a
              href="https://aritro-mazumdar-protfolio-one.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-milk/80 underline decoration-milk/30 underline-offset-4 transition-colors hover:text-marigold hover:decoration-marigold/60"
            >
              Aritro Mazumdar
            </a>
          </footer>
        </div>
      </body>
    </html>
  );
}

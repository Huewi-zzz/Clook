import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono" ,
  weight: ["400", "500", "600"],
});

export const metadata = {
  title: "Clook — Campus Lost & Found Smart Matcher",
  description:
    "Tap the clues you remember, rank items with real Cosine Similarity math, and claim what's yours at the right desk.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body suppressHydrationWarning className="antialiased selection:bg-[#7C5CFA]/40 selection:text-[#F8F7FF]">
        {children}
      </body>
    </html>
  );
}
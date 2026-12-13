import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";
import { AppSerwist } from "@/components/app-serwist";
import { Toaster } from "@/components/ui/toaster";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Game Alesha — Bermain & Belajar untuk Balita",
  description:
    "Kumpulan permainan balita: menggambar & mewarnai, berhitung 1–10, belajar huruf A–Z, membaca kata, menyamakan gambar, dan susun kucing — dengan suara Bahasa Indonesia. Bisa diinstal dan jalan offline.",
  keywords: [
    "mewarnai",
    "menggambar",
    "berhitung",
    "belajar huruf",
    "alfabet",
    "membaca",
    "anak",
    "balita",
    "belajar warna",
    "belajar angka",
  ],
  applicationName: "Game Alesha",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Game Alesha",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#FFF6DE",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${fredoka.variable} antialiased bg-background text-foreground font-sans`}
      >
        <AppSerwist>
          {children}
          <Toaster />
        </AppSerwist>
      </body>
    </html>
  );
}

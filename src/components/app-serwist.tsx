"use client";

import { useEffect, type ReactNode } from "react";
import { SerwistProvider } from "@serwist/next/react";
import { Capacitor } from "@capacitor/core";

/**
 * Service worker hanya untuk build web. Pemeriksaan platform dilakukan di
 * komponen klien ini, bukan di server layout, karena saat static export
 * `Capacitor.isNativePlatform()` selalu false dan nilai itu ikut ter-hidrasi.
 */
export function AppSerwist({ children }: { children: ReactNode }) {
  const native = Capacitor.isNativePlatform();

  // Build lama mendaftarkan service worker di WebView (nilai disable dihitung
  // saat prerender, selalu false). MainActivity sudah menghapus penyimpanan SW
  // sebelum WebView hidup; ini jaring kedua bila registrasi masih tersisa.
  useEffect(() => {
    if (!native) return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
        .catch(() => {
          /* WebView tidak mendukung service worker */
        });
    }
    if ("caches" in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .catch(() => {
          /* cache storage tidak tersedia */
        });
    }
  }, [native]);

  return (
    <SerwistProvider
      swUrl="/sw.js"
      disable={process.env.NODE_ENV === "development" || native}
    >
      {children}
    </SerwistProvider>
  );
}

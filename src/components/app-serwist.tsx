"use client";

import type { ReactNode } from "react";
import { SerwistProvider } from "@serwist/next/react";
import { Capacitor } from "@capacitor/core";

/**
 * Service worker hanya untuk build web. Pemeriksaan platform dilakukan di
 * komponen klien ini, bukan di server layout, karena saat static export
 * `Capacitor.isNativePlatform()` selalu false dan nilai itu ikut ter-hidrasi.
 */
export function AppSerwist({ children }: { children: ReactNode }) {
  return (
    <SerwistProvider
      swUrl="/sw.js"
      disable={process.env.NODE_ENV === "development" || Capacitor.isNativePlatform()}
    >
      {children}
    </SerwistProvider>
  );
}

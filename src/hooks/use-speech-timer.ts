"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Satu timer ucapan per game: jadwal baru membatalkan jadwal lama, dan timer
 * tidak pernah tertinggal saat layar ditutup. Isi ucapannya tetap milik game
 * yang memakainya.
 */
export function useSpeechTimer() {
  const timer = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const schedule = useCallback(
    (delayMs: number, run: () => void) => {
      cancel();
      timer.current = window.setTimeout(() => {
        timer.current = null;
        run();
      }, delayMs);
    },
    [cancel]
  );

  useEffect(() => cancel, [cancel]);

  return { schedule, cancel };
}

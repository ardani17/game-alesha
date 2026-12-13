"use client";

import { useCallback, useState } from "react";
import { clickSound, isMuted, setMuted } from "@/lib/sounds";
import { stopVoice } from "@/lib/tts";

/**
 * Satu status mute global untuk semua game. Layar baru membaca status dari
 * modul suara, jadi ikon dan efek suara tidak pernah berbeda.
 */
export function useMuted(onUnmute: () => void = clickSound) {
  const [muted, setMutedUi] = useState(isMuted);

  const toggle = useCallback(() => {
    const next = !isMuted();
    setMuted(next);
    setMutedUi(next);
    if (next) stopVoice();
    else onUnmute();
  }, [onUnmute]);

  return { muted, toggle };
}

"use client";

import { useCallback, useState, type RefObject } from "react";
import type { SparkleBurst } from "@/components/confetti";

/** Star burst terkoordinat dari container; dipakai Berhitung, Menyamakan, Menggambar. */
export function useSparkleBursts<T extends HTMLElement>(
  containerRef: RefObject<T | null>
) {
  const [bursts, setBursts] = useState<SparkleBurst[]>([]);

  const addSparkle = useCallback(
    (clientX: number, clientY: number, color: string) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const id = Date.now() + Math.random();
      setBursts((b) => [
        ...b.slice(-8),
        { id, x: clientX - rect.left, y: clientY - rect.top, color },
      ]);
      window.setTimeout(() => {
        setBursts((b) => b.filter((s) => s.id !== id));
      }, 620);
    },
    [containerRef]
  );

  return { bursts, addSparkle };
}

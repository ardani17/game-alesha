// Penyimpanan karya Mewarnai & Gambar Bebas. Semua pembacaan localStorage
// divalidasi di sini supaya perubahan format tidak menyentuh komponen
// interaksi (pointer, undo, canvas).

/** saved crayon work per page: a downscaled PNG snapshot + completed regions */
export interface PaintSave {
  img: string | null;
  done: string[];
}
export type PaintStore = Record<string, PaintSave>;

interface DrawingStore {
  paints: PaintStore;
  draw: string | null;
}

const STORE_KEY = "yuk-mewarnai-v2";
const LEGACY_STORE_KEY = "yuk-mewarnai-v1";
const PNG_DATA_URL = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

/** stored PNG, but only when it has the expected shape */
function readPngDataUrl(value: unknown): string | null {
  return typeof value === "string" && PNG_DATA_URL.test(value) ? value : null;
}

/** one saved page, but only when the stored value has the expected shape */
function readPaintSave(value: unknown): PaintSave | null {
  if (!value || typeof value !== "object") return null;
  const img = "img" in value ? value.img : undefined;
  const done = "done" in value ? value.done : undefined;
  return {
    img: readPngDataUrl(img),
    done: Array.isArray(done)
      ? done.filter((id): id is string => typeof id === "string")
      : [],
  };
}

export function loadDrawingStore(): DrawingStore {
  if (typeof window === "undefined") return { paints: {}, draw: null };
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const storedPaints =
        parsed && typeof parsed === "object" && "paints" in parsed
          ? parsed.paints
          : undefined;
      const storedDraw =
        parsed && typeof parsed === "object" && "draw" in parsed
          ? parsed.draw
          : undefined;
      const paints: PaintStore = {};
      if (storedPaints && typeof storedPaints === "object") {
        for (const [id, save] of Object.entries(storedPaints)) {
          const clean = readPaintSave(save);
          if (clean) paints[id] = clean;
        }
      }
      return {
        paints,
        draw: readPngDataUrl(storedDraw),
      };
    }
    // the v1 store kept only the free-draw picture + solid region fills;
    // the crayon engine migrates those fills on first mount
    const legacy = window.localStorage.getItem(LEGACY_STORE_KEY);
    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);
      const draw =
        parsed && typeof parsed === "object" && "draw" in parsed
          ? parsed.draw
          : undefined;
      return {
        paints: {},
        draw: readPngDataUrl(draw),
      };
    }
    return { paints: {}, draw: null };
  } catch {
    return { paints: {}, draw: null };
  }
}

/** persist crayon paintings + free-draw canvas so a reload never destroys the child's work */
export function saveDrawingStore(paints: PaintStore, draw: string | null) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ paints, draw }));
  } catch {
    /* storage full or unavailable: ignore */
  }
}

/** v1 instant-fill data: pageId -> shapeId -> hex color */
export function loadLegacyFills(): Record<string, Record<string, string>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LEGACY_STORE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    const storedFills =
      parsed && typeof parsed === "object" && "fills" in parsed
        ? parsed.fills
        : undefined;
    if (!storedFills || typeof storedFills !== "object") return {};
    const out: Record<string, Record<string, string>> = {};
    for (const [pageId, fills] of Object.entries(storedFills)) {
      if (!fills || typeof fills !== "object") continue;
      const clean: Record<string, string> = {};
      for (const [id, color] of Object.entries(fills)) {
        if (
          typeof color === "string" &&
          /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)
        ) {
          clean[id] = color;
        }
      }
      if (Object.keys(clean).length > 0) out[pageId] = clean;
    }
    return out;
  } catch {
    return {};
  }
}

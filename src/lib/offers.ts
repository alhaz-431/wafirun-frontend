export type OfferPosition = "LEFT" | "RIGHT" | "BOTH" | "POPUP";

export interface OfferCardItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  categorySlug?: string;
  discountPercent?: number;
  position: OfferPosition;
  ctaLabel?: string;
  isEvergreen?: boolean;
  startsAt?: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm or ISO
  endsAt?: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm or ISO
  createdAt?: string; // Optional backend timestamp fallback
  durationHours?: number; // Optional flash duration in hours
  isActive: boolean;
}

export interface OfferCountdown {
  expired: boolean;
  isEvergreen: boolean;
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHoursCeil: number;
  shortLabel: string; // e.g. "2d 5h" or "9h 40m" or "45m 10s"
  banglaLabel: string; // e.g. "আর ২ দিন ৫ ঘণ্টা বাকি"
}

export const OFFERS_STORAGE_KEY = "wafiran_offers_v1";
export const DELETED_OFFERS_KEY = "wafiran_deleted_offer_ids_v1";
const DISMISSED_POPUP_SESSION_KEY = "wafiran_dismissed_popup_offers_v1";

export function readOffersFromStorage(): OfferCardItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeOffersToStorage(offers: OfferCardItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(offers));
    window.dispatchEvent(new Event("wafiran-offers-updated"));
  } catch {
    // ignore storage errors
  }
}

function parseStartDateMs(startsAt: string): number {
  const trimmed = startsAt.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T00:00:00`).getTime();
  }
  return new Date(trimmed).getTime();
}

function parseEndDateMs(endsAt: string): number {
  const trimmed = endsAt.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59`).getTime();
  }
  return new Date(trimmed).getTime();
}

export function getOfferStartMs(offer: OfferCardItem): number | null {
  const rawStart = offer.startsAt || offer.createdAt;
  if (!rawStart) return null;
  const ms = parseStartDateMs(rawStart);
  return Number.isNaN(ms) ? null : ms;
}

export function getOfferEndMs(offer: OfferCardItem): number | null {
  if (offer.isEvergreen) return null;

  // Priority 1: explicit/backend endsAt (ISO timestamp or date)
  if (offer.endsAt) {
    const ms = parseEndDateMs(offer.endsAt);
    if (!Number.isNaN(ms)) return ms;
  }

  // Priority 2: fallback durationHours calculated from startsAt or createdAt
  if (typeof offer.durationHours === "number" && offer.durationHours > 0) {
    const startMs = getOfferStartMs(offer);
    if (startMs !== null) {
      return startMs + offer.durationHours * 60 * 60 * 1000;
    }
  }

  return null;
}

function isOfferWithinDateRange(offer: OfferCardItem, currentMs: number): boolean {
  if (offer.isEvergreen) return true;

  const startMs = offer.startsAt ? getOfferStartMs(offer) : null;
  if (startMs !== null && currentMs < startMs) return false;

  const endMs = getOfferEndMs(offer);
  if (endMs !== null && currentMs > endMs) return false;

  return true;
}

export function getOfferCountdown(
  offer?: OfferCardItem | null,
  now = new Date()
): OfferCountdown {
  if (!offer) {
    return {
      expired: true,
      isEvergreen: false,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalHoursCeil: 0,
      shortLabel: "",
      banglaLabel: "",
    };
  }

  if (offer.isEvergreen) {
    return {
      expired: false,
      isEvergreen: true,
      totalMs: Number.POSITIVE_INFINITY,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalHoursCeil: 0,
      shortLabel: "Always On",
      banglaLabel: "সারা বছর চালু",
    };
  }

  const endMs = getOfferEndMs(offer);
  if (endMs === null) {
    return {
      expired: false,
      isEvergreen: false,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalHoursCeil: 0,
      shortLabel: "",
      banglaLabel: "",
    };
  }

  const diff = Math.max(0, endMs - now.getTime());
  if (diff <= 0) {
    return {
      expired: true,
      isEvergreen: false,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalHoursCeil: 0,
      shortLabel: "Expired",
      banglaLabel: "অফার শেষ",
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const totalHoursCeil = Math.ceil(diff / (1000 * 60 * 60));

  const shortLabel =
    days > 0
      ? `${days}d ${hours}h`
      : hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m ${seconds}s`;

  const banglaLabel =
    days > 0
      ? `আর ${days} দিন ${hours} ঘণ্টা বাকি`
      : hours > 0
      ? `আর ${hours} ঘণ্টা ${minutes} মি. বাকি`
      : `আর ${minutes} মিনিট বাকি`;

  return {
    expired: false,
    isEvergreen: false,
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    totalHoursCeil,
    shortLabel,
    banglaLabel,
  };
}

export function getActiveOffersForPosition(
  offers: OfferCardItem[],
  position: OfferPosition,
  now = new Date()
): OfferCardItem[] {
  const currentMs = now.getTime();

  return offers.filter((offer) => {
    if (!offer.isActive) return false;

    if (position === "LEFT" || position === "RIGHT") {
      if (offer.position !== position && offer.position !== "BOTH") {
        return false;
      }
    } else if (offer.position !== position) {
      return false;
    }

    return isOfferWithinDateRange(offer, currentMs);
  });
}

export function getActiveOffersForSide(
  offers: OfferCardItem[],
  side: "LEFT" | "RIGHT",
  now = new Date()
): OfferCardItem[] {
  return getActiveOffersForPosition(offers, side, now);
}

function normalizeSlug(value?: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/_/g, "-");
}

export function getActiveOfferForCategory(
  offers: OfferCardItem[],
  productCategory?: string,
  productCategorySlug?: string,
  now = new Date()
): OfferCardItem | null {
  const currentMs = now.getTime();
  const prodSlug = normalizeSlug(productCategorySlug || productCategory);
  const prodName = String(productCategory || "").trim().toLowerCase();

  if (!prodSlug && !prodName) return null;

  const matched = offers.filter((offer) => {
    if (!offer.isActive) return false;
    if (!offer.categorySlug) return false;
    if (!isOfferWithinDateRange(offer, currentMs)) return false;

    const offerSlug = normalizeSlug(offer.categorySlug);
    const offerRaw = offer.categorySlug.trim().toLowerCase();

    return (
      offerSlug === prodSlug ||
      offerRaw === prodName ||
      (prodName.length > 0 && prodName.includes(offerRaw))
    );
  });

  if (matched.length === 0) return null;

  return matched.sort(
    (a, b) => getOfferDiscountPercent(b) - getOfferDiscountPercent(a)
  )[0];
}

export function getOfferDiscountPercent(offer?: OfferCardItem | null): number {
  if (!offer) return 0;

  const num = Number(offer.discountPercent);
  if (!Number.isNaN(num) && num > 0 && num <= 95) return num;

  const banglaMap: Record<string, string> = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  const normalized = String(offer.badge || "").replace(
    /[০-৯]/g,
    (ch) => banglaMap[ch] ?? ch
  );
  const match = normalized.match(/(\d{1,2})\s*%/);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed > 0 && parsed <= 95) return parsed;
  }

  return 0;
}

export function calculateDiscountedPrice(
  basePrice: number,
  discountPercent: number
): number {
  const price = Number(basePrice) || 0;
  const pct = Number(discountPercent) || 0;
  if (price <= 0 || pct <= 0) return Math.max(0, price);
  return Math.max(0, Math.round(price - (price * pct) / 100));
}

export function readDismissedPopupIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(DISMISSED_POPUP_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function dismissPopupOfferInSession(offerId: string): void {
  if (typeof window === "undefined" || !offerId) return;
  try {
    const current = new Set(readDismissedPopupIds());
    current.add(String(offerId));
    sessionStorage.setItem(
      DISMISSED_POPUP_SESSION_KEY,
      JSON.stringify(Array.from(current))
    );
  } catch {
    // ignore storage errors
  }
}
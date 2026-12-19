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
  startsAt?: string;
  endsAt?: string;
  isActive: boolean;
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

function isOfferWithinDateRange(offer: OfferCardItem, currentMs: number): boolean {
  if (offer.isEvergreen) return true;

  if (offer.startsAt) {
    const startMs = new Date(offer.startsAt).getTime();
    if (!Number.isNaN(startMs) && currentMs < startMs) return false;
  }

  if (offer.endsAt) {
    const endMs = new Date(`${offer.endsAt}T23:59:59`).getTime();
    if (!Number.isNaN(endMs) && currentMs > endMs) return false;
  }

  return true;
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
    (a, b) => (b.discountPercent || 0) - (a.discountPercent || 0)
  )[0];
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
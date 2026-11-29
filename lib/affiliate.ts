const PARTNER_TAG = "gvlog46-22";

const AMAZON_IMAGE_HOSTS = [
  "m.media-amazon.com",
  "images-fe.ssl-images-amazon.com",
  "images-na.ssl-images-amazon.com",
  "images-eu.ssl-images-amazon.com",
  "images-amazon.com",
] as const;

export function isValidAsin(asin: string): boolean {
  return /^[A-Z0-9]{10}$/i.test(String(asin || ""));
}

export function affiliateUrl(asin: string): string {
  const id = String(asin || "").toUpperCase();
  if (!isValidAsin(id)) return "";
  return `https://www.amazon.co.jp/dp/${id}?tag=${encodeURIComponent(PARTNER_TAG)}`;
}

/** True for /dp/ASIN or /gp/product/ASIN paths only (never /s? search). */
export function isProductDetailPath(pathname: string): boolean {
  return /^\/(?:dp|gp\/product)\/[A-Z0-9]{10}(?:\/|$)/i.test(
    String(pathname || "")
  );
}

/** Only https Amazon JP product-detail URLs may land in the LP. */
export function safeAmazonUrl(url: string): string {
  try {
    const u = new URL(String(url || ""), "https://www.amazon.co.jp");
    if (u.protocol !== "https:") return "";
    if (u.hostname !== "www.amazon.co.jp" && u.hostname !== "amazon.co.jp") {
      return "";
    }
    if (!isProductDetailPath(u.pathname)) return "";
    return u.href;
  } catch {
    return "";
  }
}

/** Only https Amazon product-image CDNs (prefer /images/I/). */
export function safeImageUrl(url: string): string {
  try {
    const u = new URL(String(url || ""));
    if (u.protocol !== "https:") return "";
    const host = u.hostname.toLowerCase();
    const ok = AMAZON_IMAGE_HOSTS.some(
      (h) => host === h || host.endsWith(`.${h}`)
    );
    if (!ok) return "";
    if (!/^\/images\/I\//i.test(u.pathname)) return "";
    return u.href;
  } catch {
    return "";
  }
}

export function productUrl(p: { url?: string; asin?: string }): string {
  const fromData = safeAmazonUrl(String(p.url || ""));
  if (fromData) return fromData;
  const asin = String(p.asin || "").toUpperCase();
  return affiliateUrl(asin);
}

export function formatYen(n: number): string {
  return Number(n || 0).toLocaleString("ja-JP");
}

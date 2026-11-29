import raw from "@/data/products.json";
import type { Product, ProductsPayload } from "@/lib/types";

const payload = raw as ProductsPayload;

export const CHECKED_AT: string = payload.checked_at;
export const PRODUCTS: Product[] = payload.products;

export const SITE_URL = "https://gadlog-sale-lp.vercel.app";
export const SITE_TITLE = "GADGETLOG セールまとめ";
export const SITE_DESCRIPTION =
  "GADGETLOGが確認したガジェットのセール情報をまとめるページ";

export const CURRENT_SALE = {
  name: "Amazonブラックフライデー2026",
  period: "先行〜11/29 · 本セール 11/30–12/7",
} as const;

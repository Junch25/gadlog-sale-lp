#!/usr/bin/env node
/**
 * GADGETLOG sale LP — Creators API deal updater
 *
 * Searches Amazon.co.jp for gadget/PC sale-ish items, merges NEW ASINs into
 * data/products.json (dedupe by ASIN), updates checked_at, and never wipes
 * the existing list. Next.js App Router reads that JSON at build/runtime.
 *
 * Env (required for live API; dry-run without them):
 *   CREATORS_CREDENTIAL_ID
 *   CREATORS_CREDENTIAL_SECRET
 *   CREATORS_CREDENTIAL_VERSION   e.g. 3.3 (FE LWA) or 2.3 (FE Cognito)
 *   CREATORS_PARTNER_TAG         default: gvlog46-22
 *   CREATORS_MARKETPLACE         default: www.amazon.co.jp
 *
 * Flags:
 *   --dry-run     Force mock data / no API calls; write sample under docs/
 *   --max-new=N   Max new products to add this run (default 80)
 *   --max-total=N Soft cap after merge (default 500). Never drops below the
 *                 existing catalog size — existing ASINs are always kept.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "products.json");

const PARTNER_TAG = process.env.CREATORS_PARTNER_TAG || "gvlog46-22";
const MARKETPLACE = process.env.CREATORS_MARKETPLACE || "www.amazon.co.jp";
const ARGS = new Set(process.argv.slice(2));
const DRY_RUN =
  ARGS.has("--dry-run") ||
  !process.env.CREATORS_CREDENTIAL_ID ||
  !process.env.CREATORS_CREDENTIAL_SECRET ||
  !process.env.CREATORS_CREDENTIAL_VERSION;

function argNum(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`${name}=`));
  if (!hit) return fallback;
  const n = Number(hit.split("=")[1]);
  return Number.isFinite(n) ? n : fallback;
}

const MAX_NEW = argNum("--max-new", 80);
const MAX_TOTAL = argNum("--max-total", 500);

/**
 * Search queries aimed at gadget / PC sale coverage on amazon.co.jp.
 * Prefs: list all sale items in PC parts + PC peripherals (not a curated subset).
 * Creators SearchItems is keyword-scoped (not a full Amazon-wide sale dump).
 */
const SEARCHES = [
  // Storage
  { keywords: "SSD M.2 NVMe セール", searchIndex: "Computers", category: "ストレージ" },
  { keywords: "ポータブルSSD セール", searchIndex: "Computers", category: "ストレージ" },
  { keywords: "外付けHDD セール", searchIndex: "Computers", category: "ストレージ" },
  { keywords: "microSD メモリーカード セール", searchIndex: "Computers", category: "ストレージ" },
  { keywords: "NAS ネットワークストレージ", searchIndex: "Computers", category: "ストレージ" },
  // PC parts
  { keywords: "グラフィックボード セール", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "CPU プロセッサー セール", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "マザーボード セール", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "DDR5 メモリ セール", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "PC電源 ユニット 80PLUS", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "CPUクーラー 水冷", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "PCケース ATX", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "拡張カード PCIe Wi-Fi", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "サウンドカード PCIe", searchIndex: "Computers", category: "PCパーツ" },
  { keywords: "USB拡張カード PCIe", searchIndex: "Computers", category: "PCパーツ" },
  // PC peripherals
  { keywords: "ゲーミングモニター 144Hz", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "ゲーミングキーボード マウス", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "トラックボール マウス", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "Webカメラ マイク USB", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "USBハブ Type-C", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "キャプチャーボード", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "PCスピーカー USB", searchIndex: "Computers", category: "PC周辺" },
  { keywords: "光学ドライブ 外付け", searchIndex: "Computers", category: "PC周辺" },
  // Audio (incl. headsets)
  { keywords: "ワイヤレスイヤホン セール", searchIndex: "Electronics", category: "オーディオ" },
  { keywords: "Echo Dot", searchIndex: "Electronics", category: "オーディオ" },
  { keywords: "ゲーミングヘッドセット", searchIndex: "Electronics", category: "オーディオ" },
  { keywords: "ワイヤレスヘッドセット USB", searchIndex: "Electronics", category: "オーディオ" },
  { keywords: "PCスピーカー 2.1ch", searchIndex: "Electronics", category: "オーディオ" },
  // Power / media / phone
  { keywords: "モバイルバッテリー Anker", searchIndex: "Electronics", category: "電源" },
  { keywords: "USB-C GaN 充電器", searchIndex: "Electronics", category: "電源" },
  { keywords: "電源タップ セール", searchIndex: "Electronics", category: "電源タップ" },
  { keywords: "OAタップ 雷ガード", searchIndex: "Electronics", category: "電源タップ" },
  { keywords: "USB 電源タップ", searchIndex: "Electronics", category: "電源タップ" },
  { keywords: "Fire TV Stick", searchIndex: "Electronics", category: "映像・読書" },
  { keywords: "Kindle Paperwhite", searchIndex: "Electronics", category: "映像・読書" },
  { keywords: "iPhone SIMフリー", searchIndex: "Electronics", category: "スマートフォン" },
  // Wearables
  { keywords: "スマートウォッチ セール", searchIndex: "Electronics", category: "ウェアラブル" },
  { keywords: "フィットネストラッカー バンド", searchIndex: "Electronics", category: "ウェアラブル" },
  // Tablet / laptop / printer
  { keywords: "Android タブレット セール", searchIndex: "Electronics", category: "タブレット" },
  { keywords: "iPad タブレット", searchIndex: "Electronics", category: "タブレット" },
  { keywords: "ノートPC セール", searchIndex: "Computers", category: "ノートPC" },
  { keywords: "ノートパソコン Core i5", searchIndex: "Electronics", category: "ノートPC" },
  { keywords: "インクジェットプリンタ セール", searchIndex: "Computers", category: "プリンタ" },
  { keywords: "レーザープリンタ モノクロ", searchIndex: "Computers", category: "プリンタ" },
];

const NOTE_BY_CATEGORY = {
  オーディオ: "通勤・作業中のながら聴き向け",
  ストレージ: "PCやゲーム機の拡張予定がある人向け",
  PCパーツ: "自作・換装を検討している人向け",
  PC周辺: "デスク周りの不便を減らしたい人へ",
  "映像・読書": "家での配信視聴・読書向け",
  電源: "旅行・外出の備えに",
  電源タップ: "デスク周りのコンセント不足を解消したい人へ",
  スマートフォン: "機種変更を検討している人向け。条件は要確認",
  ウェアラブル: "日常使いの健康・通知チェック向け",
  タブレット: "持ち運び閲覧・軽い作業向け",
  ノートPC: "外出先や据え置きの作業用PC検討向け",
  プリンタ: "書類・写真の印刷が必要な人向け",
};

const SKIP_TITLE_RE =
  /(ケース|カバー|フィルム|イヤーピース|ケーブルのみ|交換用|互換|シール|ステッカー|保護シート)/i;

function jstCheckedAt(d = new Date()) {
  const fmt = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.year}年${Number(parts.month)}月${Number(parts.day)}日 ${parts.hour}:${parts.minute}`;
}

function isValidAsin(asin) {
  return /^[A-Z0-9]{10}$/i.test(String(asin || ""));
}

function affiliateUrl(asin) {
  const id = String(asin || "").toUpperCase();
  if (!isValidAsin(id)) {
    throw new Error(`Refusing affiliate URL for invalid ASIN: ${asin}`);
  }
  const tag = encodeURIComponent(PARTNER_TAG);
  return `https://www.amazon.co.jp/dp/${id}?tag=${tag}`;
}

/** True for /dp/ASIN or /gp/product/ASIN paths only (never /s? search). */
function isProductDetailPath(pathname) {
  return /^\/(?:dp|gp\/product)\/[A-Z0-9]{10}(?:\/|$)/i.test(String(pathname || ""));
}

/** Only https Amazon JP product-detail URLs may land in the LP. */
function safeAmazonUrl(url) {
  try {
    const u = new URL(String(url || ""), "https://www.amazon.co.jp");
    if (u.protocol !== "https:") return "";
    if (u.hostname !== "www.amazon.co.jp" && u.hostname !== "amazon.co.jp") return "";
    if (!isProductDetailPath(u.pathname)) return "";
    return u.href;
  } catch {
    return "";
  }
}

const AMAZON_IMAGE_HOSTS = new Set([
  "m.media-amazon.com",
  "images-fe.ssl-images-amazon.com",
  "images-na.ssl-images-amazon.com",
  "images-eu.ssl-images-amazon.com",
  "images-amazon.com",
]);

/** Only https Amazon product-image CDNs (never arbitrary hosts). */
function safeImageUrl(url) {
  try {
    const u = new URL(String(url || ""));
    if (u.protocol !== "https:") return "";
    const host = u.hostname.toLowerCase();
    if (![...AMAZON_IMAGE_HOSTS].some((h) => host === h || host.endsWith(`.${h}`))) {
      return "";
    }
    if (!/^\/images\/I\//i.test(u.pathname)) return "";
    return u.href;
  } catch {
    return "";
  }
}

/** ASIN P/ CDN stubs are often 1×1 GIFs — do not invent image URLs without Creators. */
function asinImageUrl() {
  return "";
}

function extractImageUrl(item) {
  const primary =
    item?.images?.primary ||
    item?.Images?.Primary ||
    item?.images?.Primary ||
    {};
  const candidates = [
    primary.large?.url,
    primary.large?.URL,
    primary.Large?.URL,
    primary.Large?.url,
    primary.medium?.url,
    primary.medium?.URL,
    primary.Medium?.URL,
    primary.Medium?.url,
    primary.small?.url,
    primary.small?.URL,
    primary.Small?.URL,
    primary.Small?.url,
  ];
  for (const c of candidates) {
    const ok = safeImageUrl(c);
    if (ok) return ok;
  }
  return "";
}

function roundDiscount(before, now) {
  if (!before || before <= now) return 0;
  return Math.round((1 - now / before) * 100);
}

function moneyToYen(money) {
  if (!money) return null;
  const raw = money.money ?? money.amount ?? money.Amount ?? money;
  if (typeof raw === "number") return Math.round(raw);
  if (typeof raw === "string") {
    const n = Number(raw.replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? Math.round(n) : null;
  }
  if (typeof raw === "object" && raw !== null) {
    const a = raw.amount ?? raw.Amount ?? raw.value;
    if (a != null) return Math.round(Number(a));
  }
  return null;
}

function extractOfferPrices(item) {
  const listings =
    item?.offersV2?.listings ||
    item?.OffersV2?.Listings ||
    item?.offersV2?.Listings ||
    [];
  const listing = listings[0] || {};
  const priceObj = listing.price || listing.Price || {};
  // Creators API: savingBasis is nested under listings.price (not a separate resource).
  const price =
    moneyToYen(priceObj) ||
    moneyToYen(priceObj.money) ||
    moneyToYen(listing.price) ||
    moneyToYen(listing.Price);
  const savingBasis =
    moneyToYen(priceObj.savingBasis) ||
    moneyToYen(priceObj.savingBasis?.money) ||
    moneyToYen(listing.savingBasis) ||
    moneyToYen(listing.SavingBasis) ||
    moneyToYen(listing.savingBasis?.money);
  const savingsAmount =
    moneyToYen(priceObj.savings) ||
    moneyToYen(priceObj.savings?.money) ||
    moneyToYen(listing.savings) ||
    moneyToYen(listing.Savings);
  let before = savingBasis;
  let now = price;
  if (now != null && before == null && savingsAmount != null) {
    before = now + savingsAmount;
  }
  return { price_now: now, price_before: before };
}

function titleOf(item) {
  return (
    item?.itemInfo?.title?.displayValue ||
    item?.ItemInfo?.Title?.DisplayValue ||
    item?.itemInfo?.title?.DisplayValue ||
    ""
  ).trim();
}

function asinOf(item) {
  return item?.asin || item?.ASIN || "";
}

function shortName(title) {
  let t = title.replace(/\s+/g, " ").trim();
  t = t.split(/[|｜]/)[0].trim();
  if (t.length > 48) t = t.slice(0, 47) + "…";
  return t;
}

function noteFor(category) {
  const base = NOTE_BY_CATEGORY[category] || "ガジェット検討中の人向け";
  return base.length > 40 ? base.slice(0, 40) : base;
}

function mapItem(item, categoryHint) {
  const asin = String(asinOf(item) || "").toUpperCase();
  const title = titleOf(item);
  if (!isValidAsin(asin) || !title) return null;
  if (SKIP_TITLE_RE.test(title)) return null;
  const { price_now, price_before } = extractOfferPrices(item);
  if (price_now == null || price_now <= 0) return null;
  const before = price_before && price_before > price_now ? price_before : null;
  if (!before) return null;
  const discount = roundDiscount(before, price_now);
  if (discount < 10) return null;
  const category = categoryHint || "PC周辺";
  const image = extractImageUrl(item) || asinImageUrl();
  return {
    category,
    name: shortName(title),
    price_before: before,
    price_now,
    discount,
    note: noteFor(category),
    url: affiliateUrl(asin),
    image,
    asin,
    status: "",
  };
}

function extractAsinFromUrl(url) {
  if (!url) return "";
  const m = String(url).match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
  return m ? m[1].toUpperCase() : "";
}

function normalizeProduct(p) {
  const asin = (p.asin || extractAsinFromUrl(p.url) || "").toUpperCase();
  const url = isValidAsin(asin) ? affiliateUrl(asin) : safeAmazonUrl(p.url);
  if (!p.name || !url || !isValidAsin(asin || extractAsinFromUrl(url))) {
    return null;
  }
  const id = (asin || extractAsinFromUrl(url)).toUpperCase();
  const image = safeImageUrl(p.image) || asinImageUrl();
  return {
    category: String(p.category || ""),
    name: String(p.name || ""),
    price_before: Number(p.price_before) || 0,
    price_now: Number(p.price_now) || 0,
    discount: Number(p.discount) || 0,
    note: String(p.note || ""),
    url: affiliateUrl(id),
    image,
    status: String(p.status || ""),
    asin: id,
  };
}

function parseProductsFromData(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const list = Array.isArray(raw) ? raw : raw.products;
  const checked_at = Array.isArray(raw) ? "" : String(raw.checked_at || "");
  if (!Array.isArray(list)) throw new Error("products.json must contain a products array");
  const kept = [];
  for (const p of list) {
    const n = normalizeProduct(p);
    if (!n) {
      console.warn(
        `Dropping product without product-detail ASIN URL: ${p.name || "(unnamed)"} (${p.url || "no url"})`
      );
      continue;
    }
    kept.push(n);
  }
  return { products: kept, checked_at };
}

function serializePayload(products, checkedAt) {
  const normalized = products.map((p) => {
    const asin = (p.asin || extractAsinFromUrl(p.url) || "").toUpperCase();
    if (!isValidAsin(asin)) {
      throw new Error(
        `Refusing to serialize product without ASIN (search URLs are not allowed): ${p.name}`
      );
    }
    const url = affiliateUrl(asin);
    if (!safeAmazonUrl(url)) {
      throw new Error(`Refusing to serialize product without safe Amazon URL: ${p.name}`);
    }
    return {
      category: String(p.category || ""),
      name: String(p.name || ""),
      price_before: Number(p.price_before) || 0,
      price_now: Number(p.price_now) || 0,
      discount: Number(p.discount) || 0,
      note: String(p.note || ""),
      url,
      image: safeImageUrl(p.image) || asinImageUrl(),
      status: String(p.status || ""),
      asin,
    };
  });
  return {
    checked_at: checkedAt,
    products: normalized,
  };
}

function mockItems() {
  return [
    {
      asin: "B0DRYRUN01",
      itemInfo: { title: { displayValue: "【DRY-RUN】Mock Wireless Earbuds ANC" } },
      images: {
        primary: {
          medium: {
            url: "https://m.media-amazon.com/images/P/B0DRYRUN01.01._SCLZZZZZZZ_SX500_.jpg",
          },
        },
      },
      offersV2: {
        listings: [
          {
            price: { amount: 4990 },
            savingBasis: { amount: 8990 },
          },
        ],
      },
      _category: "オーディオ",
    },
    {
      asin: "B0DRYRUN02",
      itemInfo: { title: { displayValue: "【DRY-RUN】Mock USB-C GaN Charger 65W" } },
      images: {
        primary: {
          medium: {
            url: "https://m.media-amazon.com/images/P/B0DRYRUN02.01._SCLZZZZZZZ_SX500_.jpg",
          },
        },
      },
      offersV2: {
        listings: [
          {
            price: { amount: 2690 },
            savingBasis: { amount: 3990 },
          },
        ],
      },
      _category: "電源",
    },
  ];
}

async function createApi() {
  const { ApiClient, DefaultApi } = require("amazon-creator-api-sdk");
  const client = new ApiClient();
  client.credentialId = process.env.CREATORS_CREDENTIAL_ID;
  client.credentialSecret = process.env.CREATORS_CREDENTIAL_SECRET;
  client.version = process.env.CREATORS_CREDENTIAL_VERSION;
  return new DefaultApi(client);
}

async function searchLive(api) {
  const { SearchItemsRequestContent } = require("amazon-creator-api-sdk");
  const found = [];
  for (const q of SEARCHES) {
    const req = new SearchItemsRequestContent();
    req.partnerTag = PARTNER_TAG;
    req.keywords = q.keywords;
    req.searchIndex = q.searchIndex;
    req.itemCount = 10;
    req.resources = [
      "itemInfo.title",
      "offersV2.listings.price",
      "offersV2.listings.dealDetails",
      "images.primary.large",
      "images.primary.medium",
    ];
    try {
      const res = await api.searchItems(MARKETPLACE, {
        searchItemsRequestContent: req,
      });
      const items =
        res?.searchResult?.items ||
        res?.SearchResult?.Items ||
        res?.data?.searchResult?.items ||
        [];
      for (const item of items) {
        item._category = q.category;
        found.push(item);
      }
    } catch (err) {
      console.warn(`SearchItems failed for "${q.keywords}":`, err.message || err);
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  return found;
}

async function refreshExisting(api, products) {
  const asins = products.map((p) => p.asin).filter(Boolean);
  if (!asins.length) return products;
  const { GetItemsRequestContent } = require("amazon-creator-api-sdk");
  const updated = [...products];
  for (let i = 0; i < asins.length; i += 10) {
    const chunk = asins.slice(i, i + 10);
    const req = new GetItemsRequestContent();
    req.partnerTag = PARTNER_TAG;
    req.itemIds = chunk;
    req.resources = [
      "itemInfo.title",
      "offersV2.listings.price",
      "offersV2.listings.dealDetails",
      "images.primary.large",
      "images.primary.medium",
    ];
    try {
      const res = await api.getItems(MARKETPLACE, req);
      const items =
        res?.itemsResult?.items ||
        res?.ItemsResult?.Items ||
        res?.data?.itemsResult?.items ||
        [];
      for (const item of items) {
        const asin = asinOf(item);
        const idx = updated.findIndex((p) => p.asin === asin);
        if (idx < 0) continue;
        const { price_now, price_before } = extractOfferPrices(item);
        if (price_now == null) continue;
        const before =
          price_before && price_before > price_now
            ? price_before
            : updated[idx].price_before;
        const image =
          extractImageUrl(item) ||
          safeImageUrl(updated[idx].image) ||
          asinImageUrl();
        updated[idx] = {
          ...updated[idx],
          price_now,
          price_before: before,
          discount: roundDiscount(before, price_now),
          url: affiliateUrl(asin),
          image,
        };
      }
    } catch (err) {
      console.warn("GetItems refresh failed:", err.message || err);
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  return updated;
}

function mergeProducts(existing, candidates) {
  const byAsin = new Map();
  for (const p of existing) {
    const a = (p.asin || extractAsinFromUrl(p.url) || "").toUpperCase();
    if (a) byAsin.set(a, { ...p, asin: a });
  }
  const added = [];
  for (const c of candidates) {
    const a = (c.asin || "").toUpperCase();
    if (!a || byAsin.has(a)) continue;
    byAsin.set(a, c);
    added.push(c);
    if (added.length >= MAX_NEW) break;
  }
  const merged = [];
  const seen = new Set();
  for (const p of existing) {
    const a = (p.asin || extractAsinFromUrl(p.url) || "").toUpperCase();
    const cur = a && byAsin.get(a) ? byAsin.get(a) : p;
    const key = a || cur.name;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(cur);
  }
  for (const a of added) {
    if (seen.has(a.asin)) continue;
    merged.push(a);
    seen.add(a.asin);
  }
  const floor = existing.length;
  const cap = Math.max(MAX_TOTAL, floor);
  if (merged.length > cap) {
    const keptExisting = merged.slice(0, floor);
    const room = Math.max(0, cap - keptExisting.length);
    const extras = merged.slice(floor, floor + room);
    const keptAsins = new Set(extras.map((p) => p.asin));
    return {
      merged: [...keptExisting, ...extras],
      added: added.filter((p) => keptAsins.has(p.asin)),
    };
  }
  return { merged, added };
}

async function main() {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Missing deal data file: ${DATA_PATH}`);
  }
  let { products: existing } = parseProductsFromData(DATA_PATH);

  console.log(`Mode: ${DRY_RUN ? "DRY-RUN (no live Creators API)" : "LIVE"}`);
  console.log(`Existing products: ${existing.length}`);
  console.log(`Partner tag: ${PARTNER_TAG} / marketplace: ${MARKETPLACE}`);
  console.log(`Data file: ${DATA_PATH}`);

  let rawItems;
  if (DRY_RUN) {
    rawItems = mockItems();
  } else {
    const api = await createApi();
    existing = await refreshExisting(api, existing);
    rawItems = await searchLive(api);
  }

  const candidates = [];
  for (const item of rawItems) {
    const mapped = mapItem(item, item._category);
    if (mapped) candidates.push(mapped);
  }
  candidates.sort((a, b) => b.discount - a.discount);

  const { merged, added } = mergeProducts(existing, candidates);
  const checkedLabel = jstCheckedAt();

  const report = {
    mode: DRY_RUN ? "dry-run" : "live",
    checked_at: checkedLabel,
    partner_tag: PARTNER_TAG,
    marketplace: MARKETPLACE,
    existing_count: existing.length,
    candidates: candidates.length,
    added: added.map((p) => ({
      asin: p.asin,
      name: p.name,
      price_before: p.price_before,
      price_now: p.price_now,
      discount: p.discount,
      category: p.category,
      url: p.url,
      image: p.image || "",
    })),
    total_after: merged.length,
    with_image: merged.filter((p) => Boolean(p.image)).length,
    wrote_data: !DRY_RUN,
    data_path: "data/products.json",
    note:
      "Products are MERGED (deduped by ASIN) into data/products.json. Existing cards are always kept (MAX_TOTAL never truncates below existing size); new ASINs appended up to --max-new. Design/copy rules: no absolute performance claims; prices always show checked_at. Image URLs come from Creators images.primary.large/medium. Dry-run does not modify data/products.json. Coverage is Creators keyword searches in scoped categories — not every Amazon.jp sale ASIN. Vercel rebuilds via GitHub continuous deploy when this file is pushed to main.",
  };

  const docsDir = path.join(ROOT, "docs");
  fs.mkdirSync(docsDir, { recursive: true });
  const samplePath = path.join(docsDir, "dry-run-sample.json");

  if (DRY_RUN) {
    fs.writeFileSync(samplePath, JSON.stringify(report, null, 2) + "\n");
    console.log(`Wrote ${samplePath}`);
    console.log(JSON.stringify(report, null, 2));
    console.log(
      "\nDry-run used mock ASINs and did not modify data/products.json. Set CREATORS_* secrets and re-run without --dry-run for live data."
    );
    return;
  }

  const payload = serializePayload(merged, checkedLabel);
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(payload, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

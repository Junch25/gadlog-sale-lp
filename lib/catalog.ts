import type { BrandDef, Product, SortMode } from "@/lib/types";

export const CATEGORY_ORDER = [
  "ストレージ",
  "PCパーツ",
  "PC周辺",
  "オーディオ",
  "電源",
  "電源タップ",
  "映像・読書",
  "ウェアラブル",
  "スマートフォン",
  "タブレット",
  "ノートPC",
  "プリンタ",
] as const;

export const ALL_BRANDS: BrandDef[] = [
  { id: "asus", label: "ASUS", match: ["asus"] },
  { id: "sandisk", label: "SanDisk", match: ["sandisk"] },
  { id: "msi", label: "MSI", match: ["msi"] },
  {
    id: "wd",
    label: "WD",
    match: ["wd", "western digital", "ウエスタンデジタル"],
  },
  {
    id: "iodata",
    label: "IODATA",
    match: ["iodata", "i-o data", "アイ・オー"],
  },
  { id: "razer", label: "Razer", match: ["razer"] },
  { id: "corsair", label: "Corsair", match: ["corsair"] },
  { id: "asrock", label: "ASRock", match: ["asrock"] },
  { id: "anker", label: "Anker", match: ["anker", "soundcore"] },
  { id: "kioxia", label: "キオクシア", match: ["キオクシア", "kioxia"] },
  { id: "dell", label: "Dell", match: ["dell"] },
  {
    id: "logicool",
    label: "Logicool",
    match: ["logicool", "logitech"],
  },
  { id: "buffalo", label: "Buffalo", match: ["buffalo", "バッファロー"] },
  { id: "lexar", label: "Lexar", match: ["lexar"] },
];

export function normalizeQuery(str: string): string {
  return String(str || "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildCategories(products: Product[]): string[] {
  const categorySet = new Set(products.map((p) => p.category));
  return [
    "すべて",
    ...CATEGORY_ORDER.filter((c) => categorySet.has(c)),
    ...Array.from(categorySet).filter(
      (c) => !(CATEGORY_ORDER as readonly string[]).includes(c)
    ),
  ];
}

export function categoryCounts(
  products: Product[]
): Record<string, number> {
  return products.reduce(
    (acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );
}

export function brandsPresent(products: Product[]): BrandDef[] {
  return ALL_BRANDS.filter((b) =>
    products.some((p) => {
      const n = normalizeQuery(p.name);
      return b.match.some((m) => n.includes(normalizeQuery(m)));
    })
  );
}

export function matchesSearch(p: Product, q: string): boolean {
  if (!q) return true;
  const hay = normalizeQuery([p.name, p.category, p.note || ""].join(" "));
  return q.split(" ").every((token) => token && hay.includes(token));
}

export function matchesBrand(
  p: Product,
  brandId: string,
  brands: BrandDef[]
): boolean {
  if (!brandId) return true;
  const brand = brands.find((b) => b.id === brandId);
  if (!brand) return true;
  const n = normalizeQuery(p.name);
  return brand.match.some((m) => n.includes(normalizeQuery(m)));
}

export type FilterState = {
  category: string;
  brand: string;
  sort: SortMode;
  search: string;
  priceMax: number;
  discountMin: number;
};

export function filterAndSort(
  products: Product[],
  state: FilterState,
  brands: BrandDef[]
): Product[] {
  let list = products.map((p, i) => ({ ...p, _i: i }));
  if (state.category !== "すべて") {
    list = list.filter((p) => p.category === state.category);
  }
  const q = normalizeQuery(state.search);
  if (q) {
    list = list.filter((p) => matchesSearch(p, q));
  }
  if (state.priceMax > 0) {
    list = list.filter((p) => p.price_now <= state.priceMax);
  }
  if (state.discountMin > 0) {
    list = list.filter((p) => p.discount >= state.discountMin);
  }
  if (state.brand) {
    list = list.filter((p) => matchesBrand(p, state.brand, brands));
  }
  switch (state.sort) {
    case "price-asc":
      list.sort((a, b) => a.price_now - b.price_now);
      break;
    case "price-desc":
      list.sort((a, b) => b.price_now - a.price_now);
      break;
    case "discount-desc":
      list.sort((a, b) => b.discount - a.discount);
      break;
    case "discount-asc":
      list.sort((a, b) => a.discount - b.discount);
      break;
    default:
      list.sort((a, b) => a._i - b._i);
  }
  return list.map(({ _i: _unused, ...rest }) => rest);
}

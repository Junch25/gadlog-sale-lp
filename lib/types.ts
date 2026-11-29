export type Product = {
  category: string;
  name: string;
  price_before: number;
  price_now: number;
  discount: number;
  note: string;
  url: string;
  image: string;
  status: string;
  asin: string;
};

export type ProductsPayload = {
  checked_at: string;
  products: Product[];
};

export type BrandDef = {
  id: string;
  label: string;
  match: string[];
};

export type SortMode =
  | "default"
  | "price-asc"
  | "price-desc"
  | "discount-desc"
  | "discount-asc";

"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import {
  brandsPresent,
  buildCategories,
  categoryCounts,
  filterAndSort,
} from "@/lib/catalog";
import type { Product, SortMode } from "@/lib/types";

type Props = {
  products: Product[];
  checkedAt: string;
};

export function ProductCatalog({ products, checkedAt }: Props) {
  const categories = useMemo(() => buildCategories(products), [products]);
  const counts = useMemo(() => categoryCounts(products), [products]);
  const brands = useMemo(() => brandsPresent(products), [products]);

  const [category, setCategory] = useState("すべて");
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState<SortMode>("default");
  const [search, setSearch] = useState("");
  const [priceMax, setPriceMax] = useState(0);
  const [discountMin, setDiscountMin] = useState(0);

  const list = useMemo(
    () =>
      filterAndSort(
        products,
        { category, brand, sort, search, priceMax, discountMin },
        brands
      ),
    [products, category, brand, sort, search, priceMax, discountMin, brands]
  );

  const shown = list.length.toLocaleString("ja-JP");
  const total = products.length.toLocaleString("ja-JP");
  const countLabel =
    list.length === products.length ? (
      <>
        全<strong>{total}</strong>件
      </>
    ) : (
      <>
        <strong>{shown}</strong>件表示（全{total}件）
      </>
    );

  return (
    <section id="current-sale" aria-labelledby="sale-heading">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="section-label">Deals</span>
            <h2 id="sale-heading">ピックアップ</h2>
          </div>
          <p className="checked-at">
            価格は{checkedAt} 確認時点のものです
          </p>
        </div>

        <div className="controls">
          <div className="search-row">
            <label htmlFor="search">検索</label>
            <input
              id="search"
              className="search-input"
              type="search"
              inputMode="search"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="商品名・カテゴリで検索（例: SSD、マウス）"
              aria-label="商品名・カテゴリで検索"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div
            className="filter-row"
            role="group"
            aria-label="カテゴリ絞り込み"
          >
            {categories.map((cat) => {
              const n =
                cat === "すべて" ? products.length : counts[cat] || 0;
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`chip${active ? " active" : ""}`}
                  aria-pressed={active}
                  aria-label={`${cat} ${n}件`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                  <span className="chip-count" aria-hidden="true">
                    {n}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="result-count" aria-live="polite">
            {countLabel}
          </p>

          <details className="more-filters">
            <summary className="more-filters-summary">絞り込み</summary>
            <div className="more-filters-body">
              <div className="extra-filters">
                <div className="filter-field">
                  <label htmlFor="price-max">価格</label>
                  <select
                    id="price-max"
                    className="filter-select"
                    aria-label="価格の上限"
                    value={priceMax || ""}
                    onChange={(e) =>
                      setPriceMax(Number(e.target.value) || 0)
                    }
                  >
                    <option value="">指定なし</option>
                    <option value="5000">〜5,000円</option>
                    <option value="10000">〜10,000円</option>
                    <option value="30000">〜30,000円</option>
                    <option value="50000">〜50,000円</option>
                    <option value="100000">〜100,000円</option>
                  </select>
                </div>
                <div className="filter-field">
                  <label htmlFor="discount-min">値引率</label>
                  <select
                    id="discount-min"
                    className="filter-select"
                    aria-label="最低値引率"
                    value={discountMin}
                    onChange={(e) =>
                      setDiscountMin(Number(e.target.value) || 0)
                    }
                  >
                    <option value="0">指定なし</option>
                    <option value="10">10%以上</option>
                    <option value="20">20%以上</option>
                    <option value="30">30%以上</option>
                    <option value="40">40%以上</option>
                    <option value="50">50%以上</option>
                  </select>
                </div>
                <div className="sort-row">
                  <label htmlFor="sort">並び替え</label>
                  <select
                    id="sort"
                    className="sort-select"
                    aria-label="並び替え"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortMode)}
                  >
                    <option value="default">おすすめ順</option>
                    <option value="price-asc">価格が安い順</option>
                    <option value="price-desc">価格が高い順</option>
                    <option value="discount-desc">値引率が高い順</option>
                    <option value="discount-asc">値引率が低い順</option>
                  </select>
                </div>
              </div>

              {brands.length > 0 ? (
                <div
                  className="brand-row"
                  role="group"
                  aria-label="ブランド絞り込み"
                >
                  <button
                    type="button"
                    className={`chip${!brand ? " active" : ""}`}
                    aria-pressed={!brand}
                    onClick={() => setBrand("")}
                  >
                    ブランド:すべて
                  </button>
                  {brands.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`chip${brand === b.id ? " active" : ""}`}
                      aria-pressed={brand === b.id}
                      onClick={() => setBrand(b.id)}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </details>
        </div>

        <div className="cards" aria-live="polite">
          {list.length === 0 ? (
            <p className="empty">
              該当する商品がありません。検索語やフィルターを変えてみてください。
            </p>
          ) : (
            list.map((p, idx) => (
              <ProductCard
                key={p.asin || `${p.name}-${idx}`}
                product={p}
                priority={idx < 6}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

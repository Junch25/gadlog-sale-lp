"use client";

import { useEffect, useRef, useState } from "react";
import { formatYen, productUrl, safeImageUrl } from "@/lib/affiliate";
import type { Product } from "@/lib/types";

type Props = {
  product: Product;
  priority?: boolean;
};

export function ProductCard({ product, priority = false }: Props) {
  const ended = product.status === "終了";
  const href = productUrl(product);
  const imgSrc = safeImageUrl(product.image);
  const [fallback, setFallback] = useState(!imgSrc);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFallback(!imgSrc);
  }, [imgSrc]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !imgSrc) return;
    const fail = () => setFallback(true);
    const check = () => {
      if (img.naturalWidth < 8 || img.naturalHeight < 8) fail();
    };
    img.addEventListener("error", fail);
    img.addEventListener("load", check);
    if (img.complete) {
      if (img.naturalWidth === 0) fail();
      else check();
    }
    return () => {
      img.removeEventListener("error", fail);
      img.removeEventListener("load", check);
    };
  }, [imgSrc]);

  const mediaClass = fallback ? "card-media is-fallback" : "card-media";

  return (
    <article className="card">
      <div className={mediaClass}>
        <div className="card-media-shot" aria-hidden={fallback || undefined}>
          {imgSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- Amazon CDN + referrerpolicy needs plain img
            <img
              ref={imgRef}
              src={imgSrc}
              alt=""
              width={500}
              height={500}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              referrerPolicy="no-referrer"
            />
          ) : null}
        </div>
        <span className="card-media-fallback" aria-hidden="true">
          GADGET
        </span>
      </div>
      <div className="card-body">
        <div className="card-top">
          <span className="card-cat">{product.category}</span>
          <span className="badge">
            {ended ? "終了" : `${product.discount}%オフ`}
          </span>
        </div>
        <h3 className="card-name">{product.name}</h3>
        <div className="prices">
          <span className="price-before">
            {formatYen(product.price_before)}円
          </span>
          <span className="price-now">
            {formatYen(product.price_now)}
            <span>円</span>
          </span>
        </div>
        <p className="card-note">{product.note}</p>
        {href ? (
          <a
            className="btn-amazon"
            href={href}
            target="_blank"
            rel="noopener noreferrer sponsored"
            referrerPolicy="no-referrer-when-downgrade"
          >
            Amazonで見る
          </a>
        ) : (
          <span className="btn-amazon" aria-disabled="true">
            リンク未設定
          </span>
        )}
      </div>
    </article>
  );
}

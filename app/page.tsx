import { AnnualSection } from "@/components/AnnualSection";
import { HowToSection } from "@/components/HowToSection";
import { ProductCatalog } from "@/components/ProductCatalog";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CHECKED_AT, PRODUCTS } from "@/lib/products";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <ProductCatalog products={PRODUCTS} checkedAt={CHECKED_AT} />
        <HowToSection />
        <AnnualSection />
      </main>
      <SiteFooter />
    </>
  );
}

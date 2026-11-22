import { useEffect, useState } from "react";
import ProductCard from "../ui/ProductCard";
import { ProductGridSkeleton } from "../ui/Loading";
import type { Product } from "../../data/products";
import { getCatalogProducts } from "../../services/catalogService";
import ScrollReveal from "../ui/ScrollReveal";

export default function OurCombos() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCatalogProducts({ combos: true })
      .then((combos) => setProducts(combos))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load combo products."))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && !error && products.length === 0) return null;

  return (
    <ScrollReveal>
      <section aria-labelledby="home-combos-heading" className="mx-auto max-w-[1400px] px-4 py-8 sm:py-10 lg:px-8">
        <div className="mb-8 text-center sm:mb-10">
          <h2 id="home-combos-heading" className="text-2xl font-medium sm:text-3xl md:text-4xl">Our Combos</h2>
          <p className="mt-2 text-muted">Discover our handpicked product combos</p>
        </div>
        {loading ? <ProductGridSkeleton count={4} /> : error ? <p role="alert" className="text-center text-red-700">{error}</p> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>
    </ScrollReveal>
  );
}

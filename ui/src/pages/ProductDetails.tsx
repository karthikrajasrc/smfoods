import { Check, Minus, Plus } from "lucide-react";
import { MdOutlineShoppingCart } from "react-icons/md";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductCard from "../components/ui/ProductCard";
import { ImageWithLoader, LoadingState, ProductGridSkeleton } from "../components/ui/Loading";
import { useCart } from "../context/CartContext";
import ScrollReveal from "../components/ui/ScrollReveal";
import { cartLineId, formatPrice, type Product } from "../data/products";
import { getCatalogProducts } from "../services/catalogService";

function formatPackageSize(size?: number, unit?: string) {
  if (size === undefined || unit === undefined) return "Standard size";
  const formattedUnit = unit === "L" ? (size > 1 ? "LTRS" : "LTR") : unit.toUpperCase();
  return `${size} ${formattedUnit}`;
}

export default function ProductDetails() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { add, items: cartItems, setQuantity: setCartQuantity } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [relatedError, setRelatedError] = useState("");
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getCatalogProducts({ slug })
      .then((products) => {
        if (!active) return;
        const found = products[0] ?? null;
        setProduct(found);
        const availableVariant = found?.variants
          ?.filter((variant) => variant.stock > 0)
          .sort((a, b) => a.price - b.price)[0];
        setSelectedVariantId(availableVariant?.id ?? found?.variants?.[0]?.id ?? "");
        setSelectedImage(0);
        setQuantity(1);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load this product.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    setRelatedLoading(true);
    setRelatedError("");
    getCatalogProducts({ category: product.category, excludeSlug: product.slug, limit: 4 })
      .then((products) => {
        if (active) setRelatedProducts(products.slice(0, 4));
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setRelatedProducts([]);
        setRelatedError(cause instanceof Error ? cause.message : "Could not load related products.");
      })
      .finally(() => {
        if (active) setRelatedLoading(false);
      });
    return () => { active = false; };
  }, [product]);

  const selectedVariant = useMemo(
    () => product?.variants?.find((variant) => variant.id === selectedVariantId),
    [product, selectedVariantId],
  );
  const images = product?.images?.length ? product.images : product ? [product.image] : [];
  const stock = selectedVariant?.stock ?? product?.stock ?? 0;
  const price = selectedVariant?.price ?? product?.price ?? 0;
  const compareAtPrice = selectedVariant?.compareAtPrice ?? product?.compareAtPrice;
  const soldOut = stock < 1;
  const cartProduct = product ? {
    ...product,
    variantId: selectedVariant?.id,
    packageSize: selectedVariant?.size ?? product.packageSize,
    packageUnit: selectedVariant?.unit ?? product.packageUnit,
    packageLabel: selectedVariant?.label,
    price,
    compareAtPrice,
    stock,
    soldOut: false,
  } : null;
  const lineId = cartProduct ? cartLineId(cartProduct) : "";
  const cartItem = cartItems.find((item) => cartLineId(item.product) === lineId);
  const addedToCart = Boolean(cartItem);
  const displayedQuantity = cartItem?.quantity ?? quantity;
  const maxQuantity = Math.min(stock, 50);

  function addToCart(goToCheckout: boolean) {
    if (!product || soldOut || (product.variants?.length && !selectedVariant)) return;
    if (cartProduct && !cartItem) add(cartProduct, quantity);
    if (goToCheckout) {
      navigate("/checkout");
      return;
    }
  }

  if (loading) return <LoadingState label="Loading product…" className="min-h-[50vh]" />;
  if (error) return <p role="alert" className="mx-auto max-w-7xl px-4 py-20 text-center text-red-700">{error}</p>;
  if (!product) return <section className="mx-auto max-w-7xl px-4 py-20 text-center"><h1 className="text-3xl font-semibold">Product not found</h1><Link to="/products" className="mt-5 inline-block text-paddy underline">Browse all products</Link></section>;

  return (
    <main className="mx-auto max-w-[1500px] px-4 py-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-sm text-muted">
        <Link to="/" className="hover:text-paddy">Home</Link><span aria-hidden="true">›</span>
        <Link to={`/products?category=${encodeURIComponent(product.category)}`} className="text-ghee hover:underline">{product.categoryName ?? product.category}</Link>
        <span aria-hidden="true">›</span><span className="truncate text-ink">{product.name}</span>
      </nav>

      <ScrollReveal>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(380px,0.9fr)] lg:gap-16">
        <section aria-label="Product images" className={images.length > 1 ? "grid content-start gap-4 sm:grid-cols-[88px_minmax(0,1fr)]" : "block"}>
          {images.length > 1 && <div className="order-2 flex gap-3 overflow-x-auto sm:order-1 sm:flex-col">
            {images.map((image, index) => ({ image, index })).filter(({ index }) => index !== selectedImage).map(({ image, index }) => <button key={`${image}-${index}`} type="button" onClick={() => setSelectedImage(index)} aria-label={`View product image ${index + 1}`} aria-pressed={false} className="h-20 w-20 shrink-0 overflow-hidden border-2 border-transparent sm:h-24 sm:w-full">
              <ImageWithLoader src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>)}
          </div>}
          <div className={`aspect-square overflow-hidden bg-brand-soft ${images.length > 1 ? "order-1 sm:order-2 sm:aspect-[1.05/1]" : ""}`}>
            <ImageWithLoader src={images[selectedImage] ?? product.image} alt={product.name} className="h-full w-full object-contain" />
          </div>
        </section>

        <section className="py-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-semibold md:text-4xl">{product.name}</h1>
              <div className="mt-3 flex items-baseline gap-3">
                {compareAtPrice && compareAtPrice > price && <s className="text-lg text-muted">{formatPrice(compareAtPrice)}</s>}
                <p className="text-2xl font-semibold text-ghee">{formatPrice(price)}</p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-y border-line py-6">
            {product.variants?.length ? <>
              <p className="text-xs font-semibold uppercase tracking-widest">Size</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {product.variants.map((variant) => <button key={variant.id} type="button" disabled={variant.stock < 1} aria-pressed={selectedVariantId === variant.id} onClick={() => { setSelectedVariantId(variant.id); setQuantity(1); }} className={`min-w-24 border px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${selectedVariantId === variant.id ? "border-ink bg-white" : "border-line hover:border-ink"}`}>
                  {variant.label ?? formatPackageSize(variant.size, variant.unit)}
                </button>)}
              </div>
            </> : <p className="text-sm text-muted">{product.packageSize && product.packageUnit ? formatPackageSize(product.packageSize, product.packageUnit) : "Standard size"}</p>}

            <div className="mt-6 flex items-center gap-3 text-sm">
              {soldOut
                ? <span className="font-semibold text-red-700">Sold out</span>
                : stock <= 10
                  ? <span className="font-semibold text-red-600">Only {stock} left in stock</span>
                  : <span className="text-muted">In stock</span>}
            </div>

            <div className="mt-6 flex flex-wrap gap-4">
              <div className="flex h-14 items-center border border-line bg-white">
                <button
                  type="button"
                  disabled={displayedQuantity <= 1}
                  onClick={() => addedToCart
                    ? setCartQuantity(lineId, displayedQuantity - 1)
                    : setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Decrease quantity"
                  className="grid h-full w-12 place-items-center disabled:opacity-40"
                ><Minus size={16} /></button>
                <span aria-live="polite" className="min-w-10 text-center">{displayedQuantity}</span>
                <button
                  type="button"
                  disabled={displayedQuantity >= maxQuantity}
                  onClick={() => addedToCart
                    ? setCartQuantity(lineId, displayedQuantity + 1)
                    : setQuantity((value) => Math.min(maxQuantity, value + 1))}
                  aria-label="Increase quantity"
                  className="grid h-full w-12 place-items-center disabled:opacity-40"
                ><Plus size={16} /></button>
              </div>
              <button
                type="button"
                disabled={soldOut || addedToCart}
                onClick={() => addToCart(false)}
                aria-live="polite"
                className={`flex h-10 min-h-0 flex-1 items-center justify-center gap-1.5 px-2 text-xs font-bold uppercase tracking-wide text-white transition-colors disabled:cursor-not-allowed disabled:opacity-100 sm:h-11 sm:px-3 sm:text-sm ${addedToCart ? "bg-paddy" : "bg-amber-500 hover:bg-amber-600 disabled:opacity-50"}`}
              >
                {addedToCart ? <Check size={15} /> : <MdOutlineShoppingCart size={15} />}
                {addedToCart ? "Added to cart" : "Add to cart"}
              </button>
            </div>
            <button type="button" disabled={soldOut} onClick={() => addToCart(true)} className="mt-5 min-h-14 w-full bg-ghee px-6 font-bold uppercase tracking-widest text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50">Buy it now</button>
          </div>
        </section>
      </div>
      </ScrollReveal>
      <ScrollReveal>
      <div className="mt-10 grid items-stretch gap-8 md:mt-12 md:grid-cols-2">
        <section aria-labelledby="product-description" className="rounded-2xl border border-line bg-white p-5 shadow-md md:p-8">
          <h2 id="product-description" className="text-xl font-semibold">Description</h2>
          {product.description
            ? <p className="mt-4 whitespace-pre-line leading-relaxed text-ink/90">{product.description}</p>
            : <p className="mt-4 text-ink/90">No description available.</p>}
        </section>
        <section aria-labelledby="related-products-heading" className="rounded-2xl border border-line bg-white p-5 shadow-md md:p-8">
          <h2 id="related-products-heading" className="text-xl font-semibold">Related products</h2>
          {relatedLoading ? (
            <div className="mt-5"><ProductGridSkeleton count={4} /></div>
          ) : relatedError ? (
            <p role="alert" className="mt-4 text-sm text-red-700">{relatedError}</p>
          ) : relatedProducts.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-4">
              {relatedProducts.map((relatedProduct) => <ProductCard key={relatedProduct.id} product={relatedProduct} />)}
            </div>
          ) : (
            <p className="mt-4 text-ink/90">No related products are available in this category yet.</p>
          )}
        </section>
      </div>
      </ScrollReveal>
    </main>
  );
}

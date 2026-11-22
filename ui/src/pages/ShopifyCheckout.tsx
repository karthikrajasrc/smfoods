import { useState } from "react";
import { Link } from "react-router-dom";
import ScrollReveal from "../components/ui/ScrollReveal";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";
import { isShopifyConfigured, isShopifyPartiallyConfigured } from "../services/shopify/shopifyClient";

const checkoutHosts = new Set([
  import.meta.env.VITE_SHOPIFY_STORE_DOMAIN?.trim().toLowerCase(),
  "smfoods.org",
].filter((host): host is string => Boolean(host)));

function validateCheckoutUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Shopify returned an invalid checkout URL.");
  }
  const isCheckoutPath = /^\/(?:checkouts?\/|cart\/c\/)[^/]+(?:\/|$)/i.test(url.pathname);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !checkoutHosts.has(url.hostname.toLowerCase()) ||
    !isCheckoutPath
  ) {
    throw new Error("Shopify returned an invalid checkout URL.");
  }
  return url;
}

export default function ShopifyCheckout() {
  const { items, total, syncShopifyCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setBusy(true);
    setError("");
    try {
      const cart = await syncShopifyCart();
      if (!cart) throw new Error("Your cart is empty.");
      if (cart.cost.totalAmount.currencyCode !== "INR") {
        throw new Error(`The Shopify cart is in ${cart.cost.totalAmount.currencyCode}, but this storefront currently displays prices in INR. Checkout is paused to avoid a misleading total.`);
      }
      const checkoutUrl = validateCheckoutUrl(cart.checkoutUrl);
      window.location.assign(checkoutUrl.toString());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start Shopify checkout.");
      setBusy(false);
    }
  }

  if (isShopifyPartiallyConfigured) {
    return <p role="alert" className="mx-auto max-w-2xl px-4 py-16 text-center text-red-700">
      Shopify checkout is unavailable because its Storefront API configuration is incomplete.
    </p>;
  }

  if (!isShopifyConfigured) {
    return <p role="alert" className="mx-auto max-w-2xl px-4 py-16 text-center text-red-700">
      Shopify checkout is unavailable. Configure the public Shopify Storefront API settings.
    </p>;
  }

  if (items.length === 0) {
    return (
      <ScrollReveal><section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-bold text-paddy">Your cart is empty</h1>
        <Link to="/products" className="mt-8 inline-flex rounded bg-paddy px-6 py-3 font-semibold text-white">Browse products</Link>
      </section></ScrollReveal>
    );
  }

  return (
    <ScrollReveal>
      <section className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_0.8fr]">
        <div>
          <h1 className="font-display text-4xl font-bold text-paddy">Secure checkout</h1>
          <p className="mt-2 text-muted">Shopify will confirm your latest prices, shipping options, and payment at checkout.</p>
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-white p-6 shadow-md">
          <h2 className="text-xl font-semibold">Order summary</h2>
          <ul className="mt-4 space-y-3">
            {items.map(({ product, quantity, lineTotal }) => (
              <li key={`${product.id}:${product.variantId ?? "default"}`} className="flex justify-between gap-4 text-sm">
                <span className="min-w-0 break-words">{product.name}{product.packageLabel ? ` (${product.packageLabel})` : product.packageSize && product.packageUnit ? ` (${product.packageSize} ${product.packageUnit})` : ""} × {quantity}</span>
                <span className="shrink-0">{formatPrice(lineTotal ?? product.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex justify-between border-t border-line pt-4 font-bold"><span>Subtotal</span><span>{formatPrice(total)}</span></p>
          {error && <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <Link to="/cart" className="mt-5 inline-block text-sm text-paddy underline">Return to cart</Link>
          <button type="button" disabled={busy} onClick={() => void checkout()} className="mt-6 flex min-h-14 w-full items-center justify-center rounded-xl bg-paddy px-5 py-3 font-semibold uppercase tracking-wide text-white shadow-sm transition-colors hover:bg-paddy-soft disabled:opacity-60">
            {busy ? "Preparing Shopify checkout…" : "Continue to Shopify checkout"}
          </button>
        </aside>
      </section>
    </ScrollReveal>
  );
}

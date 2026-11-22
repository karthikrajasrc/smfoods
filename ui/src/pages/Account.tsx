import ScrollReveal from "../components/ui/ScrollReveal";
import { useShopifyCustomerAccountUrl } from "../hooks/useShopifyCustomerAccountUrl";

export default function Account() {
  const { url, loading, error } = useShopifyCustomerAccountUrl();

  return (
    <ScrollReveal>
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-4xl font-bold text-paddy">Your Shopify account</h1>
        <p className="mt-4 leading-7 text-muted">
          Sign in or create an account on Shopify to manage your profile, addresses, and order history.
        </p>
        {loading && <p role="status" className="mt-6 text-muted">Loading Shopify customer accounts…</p>}
        {error && <p role="alert" className="mt-6 rounded bg-red-50 p-4 text-red-800">{error}</p>}
        {url && (
          <a href={url} className="mt-7 inline-flex rounded-xl bg-paddy px-6 py-3 font-semibold text-white hover:bg-paddy-soft">
            Continue to Shopify customer accounts
          </a>
        )}
        <p className="mt-6 text-sm text-muted">
          Shopify handles sign-in and customer data. This storefront does not store passwords or create a separate customer account.
        </p>
      </section>
    </ScrollReveal>
  );
}

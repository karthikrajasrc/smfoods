import ScrollReveal from "../components/ui/ScrollReveal";

export default function Admin() {
  return (
    <ScrollReveal>
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-4xl font-bold text-paddy">Manage your store</h1>
        <p className="mt-4 leading-7 text-muted">
          Shopify Admin is the management system for products, collections and category images, inventory, banners, orders, discounts, checkout, and store settings.
        </p>
        <a
          href="https://admin.shopify.com"
          target="_blank"
          rel="noreferrer"
          className="mt-7 inline-flex rounded-xl bg-paddy px-6 py-3 font-semibold text-white hover:bg-paddy-soft"
        >
          Open Shopify Admin
        </a>
        <p className="mt-5 text-sm text-muted">
          Sign in through Shopify. This storefront has no Admin API credentials and cannot make privileged store changes.
        </p>
      </section>
    </ScrollReveal>
  );
}

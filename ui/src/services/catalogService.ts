import type { Product } from "../data/products";
import { getCollections } from "./shopify/collectionService";
import { assertShopifyConfiguration, isShopifyConfigured } from "./shopify/shopifyClient";
import { getFeaturedProducts, getProductByHandle, getProducts, getProductsByCollection } from "./shopify/productService";

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  iconImage?: string;
  iconAltText?: string;
}

export async function getCatalogCategories(): Promise<CatalogCategory[]> {
  assertShopifyConfiguration();
  if (!isShopifyConfigured) {
    throw new Error("Shopify Storefront API is not configured. Set the public Shopify storefront environment variables.");
  }
  const collections = await getCollections();
  return collections
    .filter(({ handle }) => !["all-products", "frontpage"].includes(handle))
    .map(({ id, title, handle, imageUrl, imageAltText }) => ({
      id,
      name: title,
      slug: handle,
      iconImage: imageUrl,
      iconAltText: imageAltText,
    }));
}

export async function getCatalogProducts(options: {
  category?: string;
  slug?: string;
  excludeSlug?: string;
  featured?: boolean;
  combos?: boolean;
  limit?: number;
} = {}): Promise<Product[]> {
  assertShopifyConfiguration();
  if (!isShopifyConfigured) {
    throw new Error("Shopify Storefront API is not configured. Set the public Shopify storefront environment variables.");
  }

  if (options.slug) {
    const product = await getProductByHandle(options.slug);
    return product ? [product] : [];
  }
  let products: Product[];
  if (options.combos) {
    products = await getProductsByCollection("combo");
  } else if (options.featured) {
    products = await getFeaturedProducts();
  } else {
    products = options.category
      ? await getProductsByCollection(options.category)
      : await getProducts();
  }
  if (options.excludeSlug) products = products.filter(({ slug }) => slug !== options.excludeSlug);
  if (options.featured) products = products.filter(({ featured }) => featured);
  return options.limit === undefined ? products : products.slice(0, options.limit);
}

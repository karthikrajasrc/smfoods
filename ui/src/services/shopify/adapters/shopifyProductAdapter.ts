import type { Product, ProductVariant, PackageUnit } from "../../../data/products";

export interface ShopifyImage {
  url: string;
  altText: string | null;
}

export interface ShopifyMoney {
  amount: string;
  currencyCode: string;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: ShopifyMoney;
  compareAtPrice: ShopifyMoney | null;
  image: ShopifyImage | null;
  selectedOptions: Array<{ name: string; value: string }>;
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  availableForSale: boolean;
  tags: string[];
  featuredImage: ShopifyImage | null;
  images: { nodes: ShopifyImage[] };
  variants: {
    nodes: ShopifyVariant[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
  collections: { nodes: Array<{ handle: string; title: string }> };
}

function moneyAmount(money: ShopifyMoney | null | undefined) {
  if (!money) return undefined;
  if (money.currencyCode !== "INR") {
    throw new Error(`Shopify returned ${money.currencyCode} pricing, but this storefront formats prices in INR.`);
  }
  const amount = Number(money.amount);
  if (!Number.isFinite(amount)) throw new Error("Shopify returned an invalid product price.");
  return amount;
}

function descriptionText(html: string) {
  const documentNode = new DOMParser().parseFromString(html, "text/html");
  return documentNode.body.textContent?.trim() ?? "";
}

function parsePackageSize(title: string): { size?: number; unit?: PackageUnit } {
  const match = title.match(/(\d+(?:\.\d+)?)\s*(kilograms?|kg|grams?|g|litres?|liters?|ltr|l|milliliters?|millilitres?|ml)\b/i);
  if (!match) return {};
  const unit = match[2].toLowerCase();
  if (unit.startsWith("kilo") || unit === "kg") return { size: Number(match[1]), unit: "kg" };
  if (unit.startsWith("gram") || unit === "g") return { size: Number(match[1]), unit: "g" };
  if (unit.startsWith("milli")) return { size: Number(match[1]), unit: "ml" };
  return {
    size: Number(match[1]),
    unit: "L",
  };
}

function adaptVariant(variant: ShopifyVariant): ProductVariant {
  const price = moneyAmount(variant.price);
  if (price === undefined) throw new Error(`Shopify variant "${variant.title}" has no price.`);
  const sizeOption = variant.selectedOptions.find(({ name }) => /size|weight|volume|package/i.test(name));
  const sizeValue = sizeOption?.value;
  const size = parsePackageSize(sizeValue ?? variant.title);
  return {
    id: variant.id,
    label: sizeValue ?? (variant.title === "Default Title" ? undefined : variant.title),
    ...size,
    price,
    compareAtPrice: moneyAmount(variant.compareAtPrice),
    stock: variant.availableForSale ? 50 : 0,
  };
}

export function adaptShopifyProduct(shopifyProduct: ShopifyProduct): Product {
  const variants = shopifyProduct.variants.nodes.map(adaptVariant);
  if (!variants.length) throw new Error(`Shopify product "${shopifyProduct.title}" has no purchasable variants.`);
  const purchasableVariants = variants.filter((variant) => variant.stock > 0);
  const startingVariant = purchasableVariants.length
    ? [...purchasableVariants].sort((a, b) => a.price - b.price)[0]
    : variants[0];
  const imageUrls = shopifyProduct.images.nodes.map(({ url }) => url);
  const image = shopifyProduct.featuredImage?.url ?? imageUrls[0] ?? "";
  const collections = shopifyProduct.collections.nodes;
  const collection = collections.find(({ handle }) => !["all-products", "frontpage"].includes(handle))
    ?? collections.find(({ handle }) => handle === "all-products");

  return {
    id: shopifyProduct.id,
    slug: shopifyProduct.handle,
    name: shopifyProduct.title,
    description: descriptionText(shopifyProduct.descriptionHtml),
    category: collection?.handle ?? "all",
    categoryName: collection?.title,
    price: startingVariant?.price ?? 0,
    compareAtPrice: startingVariant?.compareAtPrice,
    images: imageUrls.length ? imageUrls : image ? [image] : [],
    variants: variants.length > 1 ? variants : undefined,
    defaultVariantId: variants.length === 1 ? variants[0].id : undefined,
    packageSize: variants.length === 1 ? variants[0].size : undefined,
    packageUnit: variants.length === 1 ? variants[0].unit : undefined,
    image,
    stock: purchasableVariants.length ? 50 : 0,
    soldOut: purchasableVariants.length === 0,
    featured: shopifyProduct.tags.some((tag) => tag.toLowerCase() === "featured"),
  };
}

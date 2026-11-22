export type Category = string;
export type PackageUnit = "kg" | "g" | "L" | "ml";

export interface ProductVariant {
  id: string;
  size?: number;
  unit?: PackageUnit;
  label?: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  categoryName?: string;
  price: number;
  compareAtPrice?: number;
  images?: string[];
  variants?: ProductVariant[];
  variantId?: string;
  defaultVariantId?: string;
  packageSize?: number;
  packageUnit?: "kg" | "g" | "L" | "ml";
  packageLabel?: string;
  image: string;
  soldOut?: boolean;
  stock?: number;
  description?: string;
  featured?: boolean;
}

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const discountPercent = (p: Product) =>
  p.compareAtPrice ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;

export function cartLineId(product: Product) {
  return `${product.id}:${product.variantId ?? "default"}`;
}

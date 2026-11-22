import { adaptShopifyProduct, type ShopifyProduct } from "./adapters/shopifyProductAdapter";
import { shopifyRequest } from "./shopifyClient";
import type { Product } from "../../data/products";

const productFields = `
  id
  handle
  title
  descriptionHtml
  availableForSale
  tags
  featuredImage { url altText }
  images(first: 20) { nodes { url altText } }
  variants(first: 20) {
    nodes {
      id
      title
      availableForSale
      price { amount currencyCode }
      compareAtPrice { amount currencyCode }
      image { url altText }
      selectedOptions { name value }
    }
    pageInfo { hasNextPage endCursor }
  }
  collections(first: 10) { nodes { handle title } }
`;

interface ProductConnection {
  products: {
    nodes: ShopifyProduct[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface ProductByHandle {
  product: ShopifyProduct | null;
}

interface ProductVariantsResponse {
  product: {
    variants: ShopifyProduct["variants"];
  } | null;
}

const PRODUCTS_QUERY = `
  query Products($first: Int!, $after: String, $query: String) {
    products(first: $first, after: $after, sortKey: TITLE, query: $query) {
      nodes { ${productFields} }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const PRODUCT_BY_HANDLE_QUERY = `
  query ProductByHandle($handle: String!) {
    product(handle: $handle) { ${productFields} }
  }
`;

const COLLECTION_PRODUCTS_QUERY = `
  query CollectionProducts($handle: String!, $first: Int!, $after: String) {
    collection(handle: $handle) {
      products(first: $first, after: $after, sortKey: TITLE) {
        nodes { ${productFields} }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`;

const PRODUCT_VARIANTS_QUERY = `
  query ProductVariants($id: ID!, $first: Int!, $after: String) {
    product(id: $id) {
      variants(first: $first, after: $after) {
        nodes {
          id
          title
          availableForSale
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          image { url altText }
          selectedOptions { name value }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`;

async function fetchRemainingVariants(product: ShopifyProduct) {
  let { hasNextPage, endCursor } = product.variants.pageInfo;
  while (hasNextPage) {
    if (!endCursor) throw new Error(`Shopify variant pagination returned no cursor for "${product.title}".`);
    const data = await shopifyRequest<ProductVariantsResponse>(PRODUCT_VARIANTS_QUERY, {
      id: product.id,
      first: 100,
      after: endCursor,
    });
    if (!data.product) throw new Error(`Shopify product "${product.title}" disappeared during variant pagination.`);
    const page = data.product.variants;
    if (page.pageInfo.hasNextPage && (!page.pageInfo.endCursor || page.pageInfo.endCursor === endCursor)) {
      throw new Error(`Shopify variant pagination returned no new cursor for "${product.title}".`);
    }
    product.variants.nodes.push(...page.nodes);
    hasNextPage = page.pageInfo.hasNextPage;
    endCursor = page.pageInfo.endCursor;
  }
}

async function completeVariantPages(products: ShopifyProduct[]) {
  const pending = products.filter(({ variants }) => variants.pageInfo.hasNextPage);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(4, pending.length) }, async () => {
    while (nextIndex < pending.length) {
      const product = pending[nextIndex];
      nextIndex += 1;
      await fetchRemainingVariants(product);
    }
  });
  await Promise.all(workers);
}

async function fetchProductPages(searchQuery: string | null = null) {
  const products: ShopifyProduct[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data: ProductConnection = await shopifyRequest<ProductConnection>(PRODUCTS_QUERY, {
      first: 50,
      after,
      query: searchQuery,
    });
    products.push(...data.products.nodes);
    hasNextPage = data.products.pageInfo.hasNextPage;
    const endCursor = data.products.pageInfo.endCursor;
    if (hasNextPage && (!endCursor || endCursor === after)) {
      throw new Error("Shopify product pagination returned no new cursor.");
    }
    after = endCursor;
  }
  await completeVariantPages(products);
  return products;
}

export async function getProducts(): Promise<Product[]> {
  const products = await fetchProductPages();
  return products.map(adaptShopifyProduct);
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const products = await fetchProductPages("tag:featured");
  return products
    .filter(({ tags }) => tags.some((tag) => tag.toLowerCase() === "featured"))
    .map(adaptShopifyProduct);
}

export async function getProductByHandle(handle: string): Promise<Product | null> {
  const data = await shopifyRequest<ProductByHandle>(PRODUCT_BY_HANDLE_QUERY, { handle });
  if (data.product) await completeVariantPages([data.product]);
  return data.product ? adaptShopifyProduct(data.product) : null;
}

export async function getProductsByCollection(handle: string): Promise<Product[]> {
  interface CollectionProductsResponse {
    collection: {
      products: {
        nodes: ShopifyProduct[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } | null;
  }

  const products: ShopifyProduct[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data: CollectionProductsResponse = await shopifyRequest<CollectionProductsResponse>(
      COLLECTION_PRODUCTS_QUERY,
      { handle, first: 250, after },
    );
    if (!data.collection) return [];
    products.push(...data.collection.products.nodes);
    hasNextPage = data.collection.products.pageInfo.hasNextPage;
    const endCursor = data.collection.products.pageInfo.endCursor;
    if (hasNextPage && (!endCursor || endCursor === after)) {
      throw new Error("Shopify collection pagination returned no new cursor.");
    }
    after = endCursor;
  }
  await completeVariantPages(products);
  return products.map(adaptShopifyProduct);
}

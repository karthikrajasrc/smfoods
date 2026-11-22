interface ShopifyEnvironment {
  storeDomain: string;
  storefrontAccessToken: string;
  apiVersion: string;
}

interface GraphQLError {
  message: string;
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLError[];
}

const environment = import.meta.env;
const shopifyEnvironment: ShopifyEnvironment = {
  storeDomain: (environment.VITE_SHOPIFY_STORE_DOMAIN ?? "").trim(),
  storefrontAccessToken: (environment.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN ?? "").trim(),
  apiVersion: (environment.VITE_SHOPIFY_API_VERSION ?? "").trim(),
};

const configuredValues = Object.values(shopifyEnvironment);
export const isShopifyConfigured = configuredValues.every(Boolean);
const hasAnyShopifyValue = configuredValues.some(Boolean);
export const isShopifyPartiallyConfigured = hasAnyShopifyValue && !isShopifyConfigured;

export function assertShopifyConfiguration() {
  if (isShopifyPartiallyConfigured) {
    throw new Error("Shopify Storefront API settings are incomplete. Configure the store domain, public Storefront access token, and API version.");
  }
}

function getShopifyEndpoint() {
  assertShopifyConfiguration();
  if (!isShopifyConfigured) {
    throw new Error("Shopify Storefront API settings are incomplete. Configure the store domain, public Storefront access token, and API version.");
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/.test(shopifyEnvironment.storeDomain)) {
    throw new Error("VITE_SHOPIFY_STORE_DOMAIN must be a Shopify .myshopify.com domain.");
  }
  if (!/^\d{4}-\d{2}$/.test(shopifyEnvironment.apiVersion)) {
    throw new Error("VITE_SHOPIFY_API_VERSION must be a supported Shopify version in YYYY-MM format.");
  }
  return `https://${shopifyEnvironment.storeDomain}/api/${shopifyEnvironment.apiVersion}/graphql.json`;
}

export async function shopifyRequest<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(getShopifyEndpoint(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": shopifyEnvironment.storefrontAccessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  const result = await response.json() as GraphQLResponse<T>;
  if (!response.ok) {
    throw new Error(`Shopify Storefront API request failed (${response.status}).`);
  }
  if (result.errors?.length) {
    throw new Error(`Shopify Storefront API error: ${result.errors.map(({ message }) => message).join("; ")}`);
  }
  if (!result.data) {
    throw new Error("Shopify Storefront API returned no data.");
  }
  return result.data;
}

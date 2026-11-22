import { shopifyRequest } from "./shopifyClient";

export type ShopifyPolicyKey = "privacyPolicy" | "refundPolicy" | "shippingPolicy" | "termsOfService";

export interface ShopifyPolicy {
  title: string;
  body: string;
  url: string;
}

interface StoreSettingsResponse {
  shop: {
    customerAccountUrl: string | null;
    primaryDomain: { url: string };
    privacyPolicy: ShopifyPolicy | null;
    refundPolicy: ShopifyPolicy | null;
    shippingPolicy: ShopifyPolicy | null;
    termsOfService: ShopifyPolicy | null;
  };
}

const STORE_SETTINGS_QUERY = `
  query GetStoreSettings {
    shop {
      customerAccountUrl
      primaryDomain {
        url
      }
      privacyPolicy {
        title
        body
        url
      }
      refundPolicy {
        title
        body
        url
      }
      shippingPolicy {
        title
        body
        url
      }
      termsOfService {
        title
        body
        url
      }
    }
  }
`;

async function getStoreSettings() {
  const { shop } = await shopifyRequest<StoreSettingsResponse>(STORE_SETTINGS_QUERY);
  return shop;
}

function requireHttpsUrl(value: string, label: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Shopify did not return a valid ${label} URL.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`Shopify returned a non-HTTPS ${label} URL.`);
  }
  return url;
}

export async function getShopifyCustomerAccountUrl(): Promise<string> {
  const shop = await getStoreSettings();
  const accountUrl = shop.customerAccountUrl
    ? requireHttpsUrl(shop.customerAccountUrl, "customer account")
    : new URL("/account", requireHttpsUrl(shop.primaryDomain.url, "storefront").origin);

  if (accountUrl.origin === window.location.origin) {
    throw new Error("Shopify returned the storefront URL instead of a hosted customer account URL. Configure Shopify customer accounts and a separate customer account domain.");
  }
  return accountUrl.toString();
}

export async function getShopifyPolicy(key: ShopifyPolicyKey): Promise<ShopifyPolicy | null> {
  const shop = await getStoreSettings();
  return shop[key];
}

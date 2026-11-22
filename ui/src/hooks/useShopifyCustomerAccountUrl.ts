import { useEffect, useState } from "react";
import { getShopifyCustomerAccountUrl } from "../services/shopify/storeService";

export function useShopifyCustomerAccountUrl() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getShopifyCustomerAccountUrl()
      .then((accountUrl) => {
        if (active) setUrl(accountUrl);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load Shopify customer accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return { url, loading, error };
}

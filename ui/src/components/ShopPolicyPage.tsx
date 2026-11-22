import { useEffect, useState } from "react";
import ScrollReveal from "./ui/ScrollReveal";
import { getShopifyPolicy, type ShopifyPolicyKey } from "../services/shopify/storeService";

function policyBodyToText(body: string) {
  const withParagraphBreaks = body
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)>/gi, "$&\n");
  const parsed = new DOMParser().parseFromString(withParagraphBreaks, "text/html");
  return (parsed.body.textContent ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ShopPolicyPage({
  policyKey,
  fallbackTitle,
}: {
  policyKey: ShopifyPolicyKey;
  fallbackTitle: string;
}) {
  const [policy, setPolicy] = useState<Awaited<ReturnType<typeof getShopifyPolicy>>>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getShopifyPolicy(policyKey)
      .then((result) => {
        if (active) setPolicy(result);
      })
      .catch((cause: unknown) => {
        console.error(`Could not load Shopify ${fallbackTitle.toLowerCase()}:`, cause);
        if (active) setError(cause instanceof Error ? cause.message : `Could not load the Shopify ${fallbackTitle.toLowerCase()}.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [fallbackTitle, policyKey]);

  return (
    <ScrollReveal>
      <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <header className="border-b border-line pb-8">
          <h1 className="font-display text-4xl font-bold text-paddy sm:text-5xl">{policy?.title || fallbackTitle}</h1>
        </header>
        {loading && <p role="status" className="mt-8 text-muted">Loading policy from Shopify…</p>}
        {error && <p role="alert" className="mt-8 rounded bg-red-50 p-4 text-red-800">{error}</p>}
        {!loading && !error && !policy && (
          <p role="status" className="mt-8 rounded border border-line bg-white p-4 text-muted">
            This policy is not configured in Shopify yet. Add it under Shopify Admin → Settings → Policies.
          </p>
        )}
        {policy && (
          <div className="mt-8 whitespace-pre-line leading-7 text-[#3b3326]">
            {policyBodyToText(policy.body)}
          </div>
        )}
      </article>
    </ScrollReveal>
  );
}

import { shopifyRequest } from "./shopifyClient";

export interface HomepageBanner {
  id: string;
  title: string;
  desktopImage: string;
  mobileImage: string;
  redirectUrl?: string;
  position: number;
}

interface ShopifyMetaobjectField {
  key: string;
  value: string | null;
  reference: {
    image?: {
      url: string;
      altText: string | null;
      width: number | null;
      height: number | null;
    } | null;
  } | null;
}

interface HomepageBannerResponse {
  metaobjects: {
    nodes: Array<{
      id: string;
      handle: string;
      fields: ShopifyMetaobjectField[];
    }>;
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
  };
}

const HOMEPAGE_BANNERS_QUERY = `
  query GetHomepageBanners($after: String) {
    metaobjects(type: "homepage_banner", first: 50, after: $after) {
      nodes {
        id
        handle
        fields {
          key
          value
          reference {
            ... on MediaImage {
              image {
                url
                altText
                width
                height
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

function getFieldValue(fields: ShopifyMetaobjectField[], key: string) {
  return fields.find((field) => field.key === key)?.value?.trim() ?? "";
}

function getFieldImage(fields: ShopifyMetaobjectField[], key: string) {
  return fields.find((field) => field.key === key)?.reference?.image?.url?.trim() ?? "";
}

function getRedirectUrl(value: string): string | undefined {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export async function getHomepageBanners(): Promise<HomepageBanner[]> {
  const entries: HomepageBannerResponse["metaobjects"]["nodes"] = [];
  let after: string | null = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const data: HomepageBannerResponse = await shopifyRequest<HomepageBannerResponse>(
      HOMEPAGE_BANNERS_QUERY,
      { after },
    );
    entries.push(...data.metaobjects.nodes);
    hasNextPage = data.metaobjects.pageInfo.hasNextPage;
    const endCursor: string | null = data.metaobjects.pageInfo.endCursor;
    if (hasNextPage && (!endCursor || endCursor === after)) {
      throw new Error("Shopify banner pagination returned no new cursor.");
    }
    after = endCursor;
  }

  return entries
    .filter((entry) => getFieldValue(entry.fields, "is_active").toLowerCase() === "true")
    .map((entry) => {
      const desktopImage = getFieldImage(entry.fields, "desktop_image");
      const mobileImage = getFieldImage(entry.fields, "mobile_image");
      const position = getFieldValue(entry.fields, "position");
      return {
        id: entry.id || entry.handle,
        title: getFieldValue(entry.fields, "title") || "SM Foods promotional banner",
        desktopImage: desktopImage || mobileImage,
        mobileImage: mobileImage || desktopImage,
        redirectUrl: getRedirectUrl(getFieldValue(entry.fields, "redirect_url")),
        position: position ? Number(position) : Number.NaN,
      };
    })
    .filter(({ desktopImage, mobileImage }) => Boolean(desktopImage || mobileImage))
    .sort((a, b) => {
      const aPosition = Number.isFinite(a.position) ? a.position : Number.MAX_SAFE_INTEGER;
      const bPosition = Number.isFinite(b.position) ? b.position : Number.MAX_SAFE_INTEGER;
      return aPosition - bPosition;
    });
}

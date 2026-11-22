import { shopifyRequest } from "./shopifyClient";

export interface SocialMediaInformation {
  facebook: string;
  instagram: string;
}

interface MetaobjectField {
  key: string;
  value: string | null;
}

interface SocialMediaInformationResponse {
  metaobjects: {
    nodes: Array<{ fields: MetaobjectField[] }>;
  };
}

const SOCIAL_MEDIA_INFORMATION_QUERY = `
  query GetSocialMediaInformation {
    metaobjects(type: "social_media_info", first: 10) {
      nodes {
        fields {
          key
          value
        }
      }
    }
  }
`;

const emptySocialMedia: SocialMediaInformation = { facebook: "", instagram: "" };

function getFieldValue(fields: MetaobjectField[], key: string) {
  return fields.find((field) => field.key === key)?.value?.trim() ?? "";
}

function getOptionalHttpsUrl(value: string, fieldName: string) {
  if (!value) return "";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Shopify returned an invalid ${fieldName} URL.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`Shopify returned a non-HTTPS ${fieldName} URL.`);
  }
  return url.toString();
}

export async function getSocialMediaInformation(): Promise<SocialMediaInformation> {
  const data = await shopifyRequest<SocialMediaInformationResponse>(SOCIAL_MEDIA_INFORMATION_QUERY);
  const entry = data.metaobjects.nodes.find(({ fields }) => fields.length > 0);
  if (!entry) return emptySocialMedia;

  return {
    instagram: getOptionalHttpsUrl(
      getFieldValue(entry.fields, "instagram_url"),
      "Instagram",
    ),
    facebook: getOptionalHttpsUrl(
      getFieldValue(entry.fields, "facebook_url"),
      "Facebook",
    ),
  };
}

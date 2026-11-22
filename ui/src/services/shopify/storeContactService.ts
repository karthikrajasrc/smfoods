import { shopifyRequest } from "./shopifyClient";

export interface StoreContact {
  phone: string;
  email: string;
  address: string;
  facebook: string;
  instagram: string;
}

interface StoreContactResponse {
  metaobject: StoreContactMetaobject | null;
}

interface StoreContactMetaobject {
  fields: Array<{ key: string; value: string | null }>;
}

const STORE_CONTACT_QUERY = `
  query GetStoreContact {
    metaobject(handle: "store-contact", type: "store_contact") {
      fields {
        key
        value
      }
    }
  }
`;

function getFieldValue(fields: StoreContactMetaobject["fields"], key: string) {
  return fields.find((field) => field.key === key)?.value?.trim() ?? "";
}

function getOptionalHttpsUrl(value: string, fieldName: string) {
  if (!value) return "";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`The Shopify store contact ${fieldName} URL is invalid.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`The Shopify store contact ${fieldName} URL must use HTTPS.`);
  }
  return url.toString();
}

export async function getStoreContact(): Promise<StoreContact> {
  const { metaobject } = await shopifyRequest<StoreContactResponse>(STORE_CONTACT_QUERY);
  if (!metaobject) {
    throw new Error('Shopify contact details are not configured. Create a storefront-accessible "store_contact" metaobject with the handle "store-contact".');
  }

  const contact: StoreContact = {
    phone: getFieldValue(metaobject.fields, "phone"),
    email: getFieldValue(metaobject.fields, "email"),
    address: getFieldValue(metaobject.fields, "address"),
    facebook: getOptionalHttpsUrl(getFieldValue(metaobject.fields, "facebook"), "Facebook"),
    instagram: getOptionalHttpsUrl(getFieldValue(metaobject.fields, "instagram"), "Instagram"),
  };
  if (!contact.phone && !contact.email && !contact.address) {
    throw new Error('The Shopify "store-contact" metaobject must include a phone, email, or address.');
  }
  if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
    throw new Error('The email in Shopify\'s "store-contact" metaobject is invalid.');
  }
  return contact;
}

import { shopifyRequest } from "./shopifyClient";

export interface ContactInformation {
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
}

interface MetaobjectField {
  key: string;
  value: string | null;
}

interface ContactInformationResponse {
  metaobjects: {
    nodes: Array<{ fields: MetaobjectField[] }>;
  };
}

const CONTACT_INFORMATION_QUERY = `
  query GetContactInformation {
    metaobjects(type: "contact_information", first: 10) {
      nodes {
        fields {
          key
          value
        }
      }
    }
  }
`;

const emptyContact: ContactInformation = { email: "", phone: "", whatsapp: "", address: "" };

function getFieldValue(fields: MetaobjectField[], key: string) {
  return fields.find((field) => field.key === key)?.value?.trim() ?? "";
}

export async function getContactInformation(): Promise<ContactInformation> {
  const data = await shopifyRequest<ContactInformationResponse>(CONTACT_INFORMATION_QUERY);
  const entry = data.metaobjects.nodes.find(({ fields }) => fields.length > 0);
  if (!entry) return emptyContact;

  const contact: ContactInformation = {
    email: getFieldValue(entry.fields, "email"),
    phone: getFieldValue(entry.fields, "phone"),
    whatsapp: getFieldValue(entry.fields, "whatsapp"),
    address: getFieldValue(entry.fields, "address"),
  };
  if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
    throw new Error("Shopify returned an invalid contact email.");
  }
  return contact;
}

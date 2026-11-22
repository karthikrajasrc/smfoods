import { shopifyRequest } from "./shopifyClient";

export interface CatalogCollection {
  id: string;
  title: string;
  handle: string;
  imageUrl?: string;
  imageAltText?: string;
}

interface CollectionConnection {
  collections: {
    nodes: Array<{
      id: string;
      handle: string;
      title: string;
      image: { url: string; altText: string | null } | null;
    }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

const COLLECTIONS_QUERY = `
  query Collections($first: Int!, $after: String) {
    collections(first: $first, after: $after, sortKey: TITLE) {
      nodes { id handle title image { url altText } }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

export async function getCollections(): Promise<CatalogCollection[]> {
  const collections: CatalogCollection[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data: CollectionConnection = await shopifyRequest<CollectionConnection>(
      COLLECTIONS_QUERY,
      { first: 250, after },
    );
    collections.push(...data.collections.nodes.map((collection) => ({
      id: collection.id,
      title: collection.title,
      handle: collection.handle,
      imageUrl: collection.image?.url,
      imageAltText: collection.image?.altText ?? undefined,
    })));
    hasNextPage = data.collections.pageInfo.hasNextPage;
    const endCursor = data.collections.pageInfo.endCursor;
    if (hasNextPage && (!endCursor || endCursor === after)) {
      throw new Error("Shopify collection pagination returned no new cursor.");
    }
    after = endCursor;
  }
  return collections;
}

import type { Product } from "../../data/products";
import { shopifyRequest } from "./shopifyClient";

const cartIdStorageKey = "smfoods-shopify-cart-id";

export interface ShopifyCartLineInput {
  merchandiseId: string;
  quantity: number;
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: { amount: string; currencyCode: string };
    totalAmount: { amount: string; currencyCode: string };
  };
  lines: {
    nodes: Array<{
      id: string;
      quantity: number;
      cost: {
        totalAmount: { amount: string; currencyCode: string };
      };
      merchandise: {
        id: string;
        title: string;
        price: { amount: string; currencyCode: string };
        compareAtPrice: { amount: string; currencyCode: string } | null;
        product: {
          title: string;
          handle: string;
          featuredImage: { url: string; altText: string | null } | null;
        };
      };
    }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface CartPayload {
  cart: ShopifyCart | null;
  userErrors: Array<{ field: string[] | null; message: string }>;
}

const cartFields = `
  id
  checkoutUrl
  totalQuantity
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
  }
  lines(first: 100) {
    nodes {
      id
      quantity
      cost { totalAmount { amount currencyCode } }
      merchandise {
        ... on ProductVariant {
          id
          title
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          product {
            title
            handle
            featuredImage { url altText }
          }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
`;

function raiseCartErrors(userErrors: CartPayload["userErrors"]) {
  if (userErrors.length) {
    throw new Error(userErrors.map(({ message }) => message).join("; "));
  }
}

function storeCartId(id: string) {
  localStorage.setItem(cartIdStorageKey, id);
}

export function getStoredCartId() {
  return localStorage.getItem(cartIdStorageKey);
}

export function clearStoredCartId() {
  localStorage.removeItem(cartIdStorageKey);
}

export async function createCart(lines: ShopifyCartLineInput[]): Promise<ShopifyCart> {
  if (lines.length < 1) throw new Error("Cannot create a Shopify cart without products.");
  const data = await shopifyRequest<{ cartCreate: CartPayload }>(`
    mutation CreateCart($input: CartInput!) {
      cartCreate(input: $input) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }
  `, { input: { lines } });
  raiseCartErrors(data.cartCreate.userErrors);
  if (!data.cartCreate.cart) throw new Error("Shopify did not return a cart.");
  storeCartId(data.cartCreate.cart.id);
  return data.cartCreate.cart;
}

export async function getCart(cartId = getStoredCartId()): Promise<ShopifyCart | null> {
  if (!cartId) return null;
  const lines: ShopifyCart["lines"]["nodes"] = [];
  let firstCart: ShopifyCart | null = null;
  let after: string | null = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const data: { cart: ShopifyCart | null } = await shopifyRequest<{ cart: ShopifyCart | null }>(`
      query Cart($id: ID!, $after: String) {
        cart(id: $id) {
          id
          checkoutUrl
          totalQuantity
          cost {
            subtotalAmount { amount currencyCode }
            totalAmount { amount currencyCode }
          }
          lines(first: 100, after: $after) {
            nodes {
              id
              quantity
              cost { totalAmount { amount currencyCode } }
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  price { amount currencyCode }
                  compareAtPrice { amount currencyCode }
                  product {
                    title
                    handle
                    featuredImage { url altText }
                  }
                }
              }
            }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    `, { id: cartId, after });
    if (!data.cart) {
      clearStoredCartId();
      return null;
    }

    firstCart ??= data.cart;
    lines.push(...data.cart.lines.nodes);
    hasNextPage = data.cart.lines.pageInfo.hasNextPage;
    after = data.cart.lines.pageInfo.endCursor;
    if (hasNextPage && !after) throw new Error("Shopify cart pagination returned no cursor.");
  }

  if (!firstCart) throw new Error("Shopify did not return a cart.");
  return {
    ...firstCart,
    lines: {
      ...firstCart.lines,
      nodes: lines,
      pageInfo: { hasNextPage: false, endCursor: after },
    },
  };
}

export async function addCartLines(lines: ShopifyCartLineInput[], cartId = getStoredCartId()) {
  if (!cartId) return createCart(lines);
  const data = await shopifyRequest<{ cartLinesAdd: CartPayload }>(`
    mutation AddCartLines($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }
  `, { cartId, lines });
  raiseCartErrors(data.cartLinesAdd.userErrors);
  if (!data.cartLinesAdd.cart) throw new Error("Shopify did not return the updated cart.");
  storeCartId(data.cartLinesAdd.cart.id);
  return data.cartLinesAdd.cart;
}

export async function updateCartLines(
  lines: Array<{ id: string; quantity: number }>,
  cartId = getStoredCartId(),
) {
  if (!cartId) throw new Error("No saved Shopify cart is available to update.");
  const data = await shopifyRequest<{ cartLinesUpdate: CartPayload }>(`
    mutation UpdateCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }
  `, { cartId, lines });
  raiseCartErrors(data.cartLinesUpdate.userErrors);
  if (!data.cartLinesUpdate.cart) throw new Error("Shopify did not return the updated cart.");
  return data.cartLinesUpdate.cart;
}

export async function removeCartLines(lineIds: string[], cartId = getStoredCartId()) {
  if (!cartId) throw new Error("No saved Shopify cart is available to update.");
  const data = await shopifyRequest<{ cartLinesRemove: CartPayload }>(`
    mutation RemoveCartLines($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }
  `, { cartId, lineIds });
  raiseCartErrors(data.cartLinesRemove.userErrors);
  if (!data.cartLinesRemove.cart) throw new Error("Shopify did not return the updated cart.");
  return data.cartLinesRemove.cart;
}

export async function synchronizeCart(items: Array<{ product: Product; quantity: number }>) {
  const lines = items.map(({ product, quantity }) => {
    const merchandiseId = product.variantId ?? product.defaultVariantId;
    if (!merchandiseId?.startsWith("gid://shopify/ProductVariant/")) {
      throw new Error(`"${product.name}" is missing a Shopify variant. Remove it from the cart and add it again.`);
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new Error(`"${product.name}" has an invalid quantity.`);
    }
    return { merchandiseId, quantity };
  });

  const existingCart = await getCart();
  if (!lines.length) {
    if (existingCart?.lines.nodes.length) {
      await removeCartLines(existingCart.lines.nodes.map(({ id }) => id), existingCart.id);
    }
    clearStoredCartId();
    return null;
  }
  if (!existingCart) return createCart(lines);

  const wanted = new Map(lines.map((line) => [line.merchandiseId, line.quantity]));
  const current = new Map<string, { id: string; quantity: number }>();
  for (const line of existingCart.lines.nodes) {
    const merchandise = line.merchandise;
    if (merchandise.id) current.set(merchandise.id, { id: line.id, quantity: line.quantity });
  }

  const toRemove = [...current.entries()]
    .filter(([merchandiseId]) => !wanted.has(merchandiseId))
    .map(([, line]) => line.id);
  if (toRemove.length) await removeCartLines(toRemove, existingCart.id);

  const toUpdate = [...wanted.entries()]
    .flatMap(([merchandiseId, quantity]) => {
      const currentLine = current.get(merchandiseId);
      return currentLine && currentLine.quantity !== quantity
        ? [{ id: currentLine.id, quantity }]
        : [];
    });
  if (toUpdate.length) await updateCartLines(toUpdate, existingCart.id);

  const toAdd = [...wanted.entries()]
    .filter(([merchandiseId]) => !current.has(merchandiseId))
    .map(([merchandiseId, quantity]) => ({ merchandiseId, quantity }));
  if (toAdd.length) return addCartLines(toAdd, existingCart.id);

  const updatedCart = await getCart(existingCart.id);
  if (!updatedCart) throw new Error("The Shopify cart expired while it was being updated. Please try again.");
  return updatedCart;
}

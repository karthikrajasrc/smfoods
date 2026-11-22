import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cartLineId, type Product } from "../data/products";
import { synchronizeCart, type ShopifyCart } from "../services/shopify/cartService";
import { isShopifyConfigured } from "../services/shopify/shopifyClient";

export interface CartItem {
  product: Product;
  quantity: number;
  lineTotal?: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  shopifyError: string | null;
  syncShopifyCart: () => Promise<ShopifyCart | null>;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "smfoods-cart";

function cartSnapshotKey(items: CartItem[]) {
  return items
    .map(({ product, quantity }) => `${cartLineId(product)}:${quantity}`)
    .sort()
    .join("|");
}

function readCart(): CartItem[] {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error("Stored cart is not a list.");
    return parsed.filter((item): item is CartItem =>
      typeof item?.product?.id === "string" &&
      typeof item?.product?.name === "string" &&
      typeof item?.product?.price === "number" &&
      Number.isInteger(item?.quantity) &&
      item.quantity > 0
    );
  } catch (error) {
    console.warn("Could not restore saved cart; starting with an empty cart.", error);
    localStorage.removeItem(storageKey);
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readCart);
  const [shopifyError, setShopifyError] = useState<string | null>(null);
  const [shopifySnapshot, setShopifySnapshot] = useState<{ key: string; cart: ShopifyCart | null } | null>(null);
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve());
  const previousItems = useRef(items);
  const latestItems = useRef(items);
  latestItems.current = items;

  function queueShopifySync(snapshot: CartItem[]) {
    const snapshotKey = cartSnapshotKey(snapshot);
    const task = syncQueue.current.then(async () => {
      const cart = await synchronizeCart(snapshot);
      if (cart) {
        const amounts = [
          cart.cost.subtotalAmount,
          cart.cost.totalAmount,
          ...cart.lines.nodes.flatMap(({ cost, merchandise }) => [
            cost.totalAmount,
            merchandise.price,
            ...(merchandise.compareAtPrice ? [merchandise.compareAtPrice] : []),
          ]),
        ];
        const invalidCurrency = amounts.find(({ currencyCode }) => currencyCode !== "INR");
        if (invalidCurrency) {
          throw new Error(`The Shopify cart is in ${invalidCurrency.currencyCode}, but the storefront supports INR checkout only.`);
        }
        if (amounts.some(({ amount }) => !Number.isFinite(Number(amount)))) {
          throw new Error("Shopify returned an invalid cart amount.");
        }
      }
      if (snapshotKey === cartSnapshotKey(latestItems.current)) {
        setShopifySnapshot(cart ? { key: snapshotKey, cart } : { key: snapshotKey, cart: null });
      }
      return cart;
    });
    syncQueue.current = task.catch(() => undefined);
    return task;
  }

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    const hadItems = previousItems.current.length > 0;
    previousItems.current = items;
    if (!isShopifyConfigured || (!items.length && !hadItems)) return;

    const snapshot = items;
    const sync = queueShopifySync(snapshot);
    setShopifyError(null);
    void sync.catch((cause: unknown) => {
      setShopifyError(cause instanceof Error ? cause.message : "Could not synchronize your Shopify cart.");
    });
  }, [items]);

  const currentKey = cartSnapshotKey(items);
  const currentShopifyCart = shopifySnapshot?.key === currentKey ? shopifySnapshot.cart : null;
  const currentShopifyLines = new Map(
    currentShopifyCart?.lines.nodes.map((line) => [line.merchandise.id, line]) ?? [],
  );
  const displayItems = isShopifyConfigured ? items.map((item) => {
    const variantId = item.product.variantId ?? item.product.defaultVariantId;
    const line = variantId ? currentShopifyLines.get(variantId) : undefined;
    if (!line) return item;
    const image = line.merchandise.product.featuredImage?.url;
    return {
      ...item,
      product: {
        ...item.product,
        name: line.merchandise.product.title,
        slug: line.merchandise.product.handle,
        price: Number(line.merchandise.price.amount),
        compareAtPrice: line.merchandise.compareAtPrice
          ? Number(line.merchandise.compareAtPrice.amount)
          : undefined,
        image: image ?? item.product.image,
        images: image
          ? [image, ...(item.product.images ?? []).filter((url) => url !== image)]
          : item.product.images,
      },
      quantity: line.quantity,
      lineTotal: Number(line.cost.totalAmount.amount),
    };
  }) : [];
  const value = useMemo<CartContextValue>(() => ({
    items: displayItems,
    count: isShopifyConfigured ? currentShopifyCart?.totalQuantity ?? items.reduce((sum, item) => sum + item.quantity, 0) : 0,
    total: isShopifyConfigured
      ? currentShopifyCart
        ? Number(currentShopifyCart.cost.subtotalAmount.amount)
        : items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
      : 0,
    shopifyError,
    syncShopifyCart() {
      if (!isShopifyConfigured) throw new Error("Shopify Storefront API settings are incomplete.");
      setShopifyError(null);
      return queueShopifySync(items);
    },
    add(product, quantity = 1) {
      setItems((current) => {
        const key = cartLineId(product);
        const existing = current.find((item) => cartLineId(item.product) === key);
        const maxQuantity = Math.min(50, product.stock ?? 50);
        if (existing) {
          return current.map((item) => cartLineId(item.product) === key
            ? { product, quantity: Math.min(maxQuantity, item.quantity + quantity) }
            : item);
        }
        return [...current, { product, quantity: Math.min(maxQuantity, quantity) }];
      });
    },
    setQuantity(productId, quantity) {
      setItems((current) => {
        const item = current.find(({ product }) => cartLineId(product) === productId);
        if (quantity < 1) {
          return current.filter(({ product }) => cartLineId(product) !== productId);
        }
        const maxQuantity = Math.min(50, item?.product.stock ?? 50);
        return current.map((cartItem) => cartLineId(cartItem.product) === productId
          ? { ...cartItem, quantity: Math.min(maxQuantity, quantity) }
          : cartItem);
      });
    },
    remove(productId) {
      setItems((current) => current.filter((item) => cartLineId(item.product) !== productId));
    },
    clear() {
      setItems([]);
    },
  }), [currentShopifyCart, displayItems, items, shopifyError]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}

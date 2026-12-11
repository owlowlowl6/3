"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  quantity: number;
};

type AddItemResult = { success: true } | { success: false; message: string };

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isHydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">) => AddItemResult;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "shz-storefront-cart";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const validItems = parsed.filter(
            (item): item is CartItem =>
              item !== null &&
              typeof item === "object" &&
              typeof item.productId === "string" &&\n              typeof item.variantId === "string" &&\n              typeof item.size === "string" &&
              typeof item.slug === "string" &&
              typeof item.name === "string" &&
              Number.isFinite(item.price) &&
              Number.isInteger(item.stock) &&
              item.stock >= 0 &&
              (item.imageUrl === null || typeof item.imageUrl === "string") &&
              Number.isInteger(item.quantity) &&
              item.quantity > 0 &&
              item.quantity <= item.stock,
          );
          setItems(validItems);
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (isHydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, isHydrated]);

  const addItem = useCallback((product: Omit<CartItem, "quantity">): AddItemResult => {
    if (product.stock < 1) {
      return { success: false, message: "This product is out of stock." };
    }

    const existing = items.find((item) => item.variantId === product.variantId);
    if (existing && existing.quantity >= product.stock) {
      return { success: false, message: "You have reached the available stock for this product." };
    }

    setItems((current) => {
      const found = current.find((item) => item.variantId === product.variantId);
      if (found) {
        return current.map((item) =>
          item.productId === product.productId
            ? { ...item, stock: product.stock, quantity: Math.min(item.quantity + 1, product.stock) }
            : item,
        );
      }
      return [...current, { ...product, quantity: 1 }];
    });

    return { success: true };
  }, [items]);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(quantity, item.stock) }
          : item,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.price * item.quantity, 0),
    isHydrated,
    addItem,
    setQuantity,
    removeItem,
    clearCart,
  }), [items, isHydrated, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}

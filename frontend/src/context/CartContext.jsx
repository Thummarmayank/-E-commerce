import { createContext, useContext, useMemo, useState } from "react";

const CartContext = createContext(null);

const loadCart = () => {
  try {
    const saved = localStorage.getItem("mern_shop_cart");
    return saved ? JSON.parse(saved) : [];
  } catch (_error) {
    localStorage.removeItem("mern_shop_cart");
    return [];
  }
};

const parseQty = (value) => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
};

const parseStock = (value) => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
};

function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);

  const persist = (nextItems) => {
    setItems(nextItems);
    localStorage.setItem("mern_shop_cart", JSON.stringify(nextItems));
  };

  const addToCart = (product, qty = 1) => {
    const parsedQty = parseQty(qty);
    const availableStock = parseStock(product.countInStock);

    if (availableStock < 1) {
      return;
    }

    const existing = items.find((item) => item.product === product._id);

    if (existing) {
      const nextItems = items.map((item) => {
        if (item.product !== product._id) {
          return item;
        }

        return {
          ...item,
          qty: Math.min(item.qty + parsedQty, availableStock),
          countInStock: availableStock,
        };
      });

      persist(nextItems);
      return;
    }

    const nextItems = [
      ...items,
      {
        product: product._id,
        title: product.title,
        image: product.image,
        price: product.price,
        qty: Math.min(parsedQty, availableStock),
        countInStock: availableStock,
      },
    ];
    persist(nextItems);
  };

  const updateQty = (productId, qty, stockLimit) => {
    const parsedQty = parseQty(qty);

    const nextItems = items.map((item) => {
      if (item.product !== productId) {
        return item;
      }

      const knownStock = parseStock(stockLimit ?? item.countInStock);
      const boundedQty = knownStock > 0 ? Math.min(parsedQty, knownStock) : parsedQty;

      return {
        ...item,
        qty: boundedQty,
        ...(knownStock > 0 ? { countInStock: knownStock } : {}),
      };
    });

    persist(nextItems);
  };

  const removeFromCart = (productId) => {
    const nextItems = items.filter((item) => item.product !== productId);
    persist(nextItems);
  };

  const clearCart = () => persist([]);

  const replaceCart = (nextItems) => persist(Array.isArray(nextItems) ? nextItems : []);

  const subtotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);

  const value = useMemo(
    () => ({
      items,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      replaceCart,
      subtotal,
    }),
    [items, subtotal]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
};

export { CartProvider, useCart };

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type Cart } from './api';
import { useAuth } from './auth';

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  add: (productId: number, quantity?: number) => Promise<void>;
  update: (productId: number, quantity: number) => Promise<void>;
  remove: (productId: number) => Promise<void>;
  clear: () => Promise<void>;
}

const emptyCart: Cart = { items: [], total: 0, count: 0 };
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(emptyCart);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      setCart(await api.cart());
    } catch (err) {
      setCart(emptyCart);
      setError((err as Error).message || 'Não foi possível carregar o carrinho.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(async (productId: number, quantity = 1) => {
    setCart(await api.addToCart(productId, quantity));
  }, []);

  const update = useCallback(async (productId: number, quantity: number) => {
    setCart(await api.updateCart(productId, quantity));
  }, []);

  const remove = useCallback(async (productId: number) => {
    setCart(await api.removeFromCart(productId));
  }, []);

  const clear = useCallback(async () => {
    setCart(await api.clearCart());
  }, []);

  const value = useMemo(() => ({ cart, loading, error, refresh, add, update, remove, clear }), [cart, loading, error, refresh, add, update, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart deve ser usado dentro de CartProvider');
  return context;
}

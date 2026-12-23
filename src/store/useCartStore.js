import { create } from 'zustand';
import productsData from '../data/products.json'; // Fallback local si Supabase no está disponible
import { fetchPublicProducts } from '../lib/products';

const useCartStore = create((set) => ({
  cart: [],
  products: [],
  isLoading: false,
  isCartOpen: false,

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),

  // Obtener productos desde Supabase (con fallback a JSON local)
  fetchProducts: async () => {
    set({ isLoading: true });
    try {
      const remoteProducts = await fetchPublicProducts();
      if (remoteProducts && remoteProducts.length > 0) {
        set({ products: remoteProducts, isLoading: false });
        return;
      }
      set({ products: productsData, isLoading: false });
    } catch (error) {
      console.warn('No se pudo cargar el catálogo desde Supabase, usando respaldo local:', error);
      set({ products: productsData, isLoading: false });
    }
  },

  // Añadir al carrito
  addToCart: (product, quantity = 1) => {
    set((state) => {
      const existingItem = state.cart.find((item) => item.id === product.id);
      if (existingItem) {
        return {
          cart: state.cart.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
          ),
        };
      }
      return { cart: [...state.cart, { ...product, quantity }] };
    });
  },

  // Actualizar cantidad específica
  updateQuantity: (productId, quantity) => {
    set((state) => ({
      cart: quantity <= 0
        ? state.cart.filter((item) => item.id !== productId)
        : state.cart.map((item) => item.id === productId ? { ...item, quantity } : item)
    }));
  },

  // Eliminar del carrito
  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.id !== productId),
    }));
  },

  // Vaciar carrito
  clearCart: () => set({ cart: [] }),
}));

export default useCartStore;

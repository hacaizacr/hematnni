import { create } from 'zustand';
import productsData from '../data/products.json';
import { fetchPublicProducts } from '../lib/products';

const CACHE_KEY = 'hematnni_catalog_cache_v1';

function getInitialProducts() {
  if (typeof window !== 'undefined') {
    if (Array.isArray(window.__INITIAL_PRODUCTS__) && window.__INITIAL_PRODUCTS__.length > 0) {
      return window.__INITIAL_PRODUCTS__;
    }
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignorar restricciones de almacenamiento en Safari ITP
    }
  }
  return productsData;
}

function getInitialSlugFromLocation() {
  if (typeof window === 'undefined') return null;
  if (typeof window.__INITIAL_SLUG__ === 'string' && window.__INITIAL_SLUG__) {
    return window.__INITIAL_SLUG__.toLowerCase();
  }
  const pathname = window.location.pathname.replace(/\/+$/, '');
  const match = pathname.match(/^\/vapes\/([^/]+)$/i);
  return match ? decodeURIComponent(match[1]).toLowerCase() : null;
}

const useCartStore = create((set, get) => ({
  cart: [],
  products: getInitialProducts(),
  activeProductSlug: getInitialSlugFromLocation(),
  isLoading: false,
  isCartOpen: false,

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),

  setActiveProductSlug: (slug) => set({ activeProductSlug: slug ? slug.toLowerCase() : null }),

  navigateToProduct: (slug) => {
    if (!slug || typeof window === 'undefined') return;
    const cleanSlug = slug.toLowerCase();
    const targetPath = `/vapes/${encodeURIComponent(cleanSlug)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    set({ activeProductSlug: cleanSlug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  navigateHome: (hash = '') => {
    if (typeof window === 'undefined') return;
    const targetUrl = hash ? `/${hash.startsWith('#') ? hash : `#${hash}`}` : '/';
    if (window.location.pathname !== '/' || (hash && window.location.hash !== hash)) {
      window.history.pushState({}, '', targetUrl);
    }
    set({ activeProductSlug: null });
    if (hash) {
      const id = hash.replace(/^#/, '');
      window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  // Sincronizar catálogo en vivo desde Supabase y actualizar caché de sesión
  fetchProducts: async () => {
    if (get().products.length === 0) {
      set({ isLoading: true });
    }
    try {
      const remoteProducts = await fetchPublicProducts();
      if (remoteProducts && remoteProducts.length > 0) {
        set({ products: remoteProducts, isLoading: false });
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(remoteProducts));
        } catch {
          // Ignorar errores de cuota o Safari ITP
        }
        return;
      }
      if (get().products.length === 0) {
        set({ products: productsData, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.warn('No se pudo sincronizar con Supabase, manteniendo catálogo disponible:', error);
      if (get().products.length === 0) {
        set({ products: productsData, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    }
  },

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

  updateQuantity: (productId, quantity) => {
    set((state) => ({
      cart:
        quantity <= 0
          ? state.cart.filter((item) => item.id !== productId)
          : state.cart.map((item) => (item.id === productId ? { ...item, quantity } : item)),
    }));
  },

  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.id !== productId),
    }));
  },

  clearCart: () => set({ cart: [] }),
}));

export default useCartStore;

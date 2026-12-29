import React, { Suspense, lazy, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TrustBadges from './components/TrustBadges';
import ProductCarousel from './components/ProductCarousel';
import ProductSpotlight from './components/ProductSpotlight';
import Education from './components/Education';
import Shipping from './components/Shipping';
import FAQ from './components/FAQ';
import Wholesale from './components/Wholesale';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import AgeGate from './components/AgeGate';
import WebServicesCTA from './components/WebServicesCTA';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import ErrorBoundary from './components/ErrorBoundary';
import useCartStore from './store/useCartStore';
import { slugify } from './lib/products';
import { getCatalogStats } from './utils/catalogStats';

const AdminPage = lazy(() => import('./components/AdminPage'));

function App() {
  const { products, activeProductSlug, setActiveProductSlug } = useCartStore();

  useEffect(() => {
    const onPopState = () => {
      const pathname = window.location.pathname.replace(/\/+$/, '');
      const match = pathname.match(/^\/vapes\/([^/]+)$/i);
      setActiveProductSlug(match ? decodeURIComponent(match[1]).toLowerCase() : null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setActiveProductSlug]);

  const isAdminRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin';

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <Helmet>
          <title>Admin | Hematnni</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#070b14] flex items-center justify-center text-white">
              <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <AdminPage />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const displayProducts = products.filter((p) => p.type !== 'Repuesto' && p.isActive !== false);
  const stats = getCatalogStats(products);

  const spotlightProduct = activeProductSlug
    ? displayProducts.find(
        (p) => (p.slug || slugify(p.name)).toLowerCase() === activeProductSlug
      ) || null
    : null;

  const pageTitle = spotlightProduct
    ? `Vape ${spotlightProduct.name}${spotlightProduct.puffs ? ` ${spotlightProduct.puffs}` : ''} en Quito a $${Number(spotlightProduct.price).toFixed(2)} | Hematnni`
    : `Vapes y Vapers en Quito desde $${stats.minPriceLabel} | Hematnni - Tienda y Delivery`;

  const pageDescription = spotlightProduct
    ? `Compra Vape ${spotlightProduct.name} original${spotlightProduct.puffs ? ` de ${spotlightProduct.puffs}` : ''} en Quito por $${Number(spotlightProduct.price).toFixed(2)}. ${spotlightProduct.shortDescription ? `${spotlightProduct.shortDescription}. ` : ''}Delivery el mismo día en Quito (Norte, Sur y Valles) y envíos a todo Ecuador.`
    : `Tienda de vapes originales y vapers desechables en Quito (Norte, Sur, Valle de los Chillos y Cumbayá) desde $${stats.minPriceLabel}. Venta unitaria y al por mayor con delivery el mismo día y envíos a todo Ecuador.`;

  const canonicalUrl = spotlightProduct
    ? `https://www.hematnni.com/vapes/${encodeURIComponent(spotlightProduct.slug || slugify(spotlightProduct.name))}`
    : 'https://www.hematnni.com/';

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#070b14] text-white selection:bg-yellow-500/30">
        <Helmet>
          <title>{pageTitle}</title>
          <meta name="description" content={pageDescription} />
          <link rel="canonical" href={canonicalUrl} />
        </Helmet>
        <Navbar />

        <main>
          {spotlightProduct ? (
            <ProductSpotlight product={spotlightProduct} />
          ) : (
            <>
              <Hero />
              <TrustBadges />
            </>
          )}
          <ProductCarousel spotlightSlug={spotlightProduct ? (spotlightProduct.slug || slugify(spotlightProduct.name)) : null} />
          <Wholesale />
          <Shipping />
          <Education />
          <FAQ />
          <WebServicesCTA />
        </main>
        <Footer />
        <FloatingWhatsApp />
        <CartDrawer />
        <AgeGate />
      </div>
    </ErrorBoundary>
  );
}

export default App;

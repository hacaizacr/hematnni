import React, { Suspense, lazy } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TrustBadges from './components/TrustBadges';
import ProductCarousel from './components/ProductCarousel';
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

const AdminPage = lazy(() => import('./components/AdminPage'));

function App() {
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

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#070b14] text-white selection:bg-yellow-500/30">
        <Helmet>
          <title>Vapes y Vapers en Quito desde $7 | Hematnni - Delivery y Mayorista</title>
          <meta name="description" content="Tienda de vapes originales y vapers desechables en Quito (Norte, Sur y Valles). Lost Mary, Dummy Vape, WeFume, Nimbox y más. Venta unitaria y al por mayor con envío el mismo día a todo Ecuador." />
        </Helmet>
        <AgeGate />
        <Navbar />

        <main>
          <Hero />
          <TrustBadges />
          <ProductCarousel />
          <Wholesale />
          <Shipping />
          <Education />
          <FAQ />
          <WebServicesCTA />
        </main>
        <Footer />
        <FloatingWhatsApp />
        <CartDrawer />
      </div>
    </ErrorBoundary>
  );
}

export default App;

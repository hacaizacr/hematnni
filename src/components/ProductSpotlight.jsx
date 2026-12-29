import React from 'react';
import {
  ShoppingCart,
  Plus,
  ChevronRight,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Zap,
  MessageCircle,
  Tag,
} from 'lucide-react';
import useCartStore from '../store/useCartStore';
import { GRADIENT_OPTIONS, slugify } from '../lib/products';

const gradientCardMap = Object.fromEntries(GRADIENT_OPTIONS.map((g) => [g.key, g.cardClass]));
const gradientBadgeMap = Object.fromEntries(GRADIENT_OPTIONS.map((g) => [g.key, g.badgeClass]));

const ProductSpotlight = ({ product }) => {
  const { addToCart, openCart, navigateHome } = useCartStore();
  const phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER || '593999227426';

  const isModular = product.type === 'Modular (Base)';
  const essencePrice = product.essencePrice != null ? Number(product.essencePrice) : 8;
  const isEquipoDisponible =
    product.isEquipoDisponible !== undefined ? product.isEquipoDisponible : !product.isAgotado;
  const isEsenciaDisponible =
    product.isEsenciaDisponible !== undefined ? product.isEsenciaDisponible : true;

  const displayPrice = Number.isFinite(Number(product.price)) ? Number(product.price) : 0;
  const cardGradientClass =
    gradientCardMap[product.imagePlaceholder] || 'bg-gradient-to-br from-blue-500 to-purple-500';
  const badgeGradientClasses =
    gradientBadgeMap[product.imagePlaceholder] || 'from-blue-500 to-purple-500';

  const hasWholesaleTiers =
    product.priceTier10 != null || product.priceTier30 != null || product.priceTier50 != null;

  const handleBuyBase = () => {
    addToCart(product, 1);
    openCart();
  };

  const handleBuyEssence = () => {
    const baseSlug = product.slug || slugify(product.name);
    const essenceId = `esencia-${baseSlug}`;
    const essenceName = `Recarga de Sabor (${product.name})`;
    const essenceImage = product.essenceImage || `/assets/vapes/${essenceId}.webp`;
    addToCart(
      {
        id: essenceId,
        slug: essenceId,
        name: essenceName,
        price: essencePrice,
        priceTier10: product.essencePriceTier10 ?? null,
        priceTier30: product.essencePriceTier30 ?? null,
        priceTier50: product.essencePriceTier50 ?? null,
        image: essenceImage,
      },
      1
    );
    openCart();
  };

  const handleDirectWhatsApp = () => {
    const msg = `Hola Hematnni, me interesa pedir el vape ${product.name}${product.puffs ? ` (${product.puffs})` : ''} de $${displayPrice.toFixed(2)}. ¿Qué sabores tienen disponibles para entrega en Quito?`;
    window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleGoHome = (e, hash = '') => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateHome(hash);
  };

  return (
    <section className="relative pt-28 pb-16 lg:pt-32 lg:pb-24 overflow-hidden border-b border-white/10">
      {/* Resplandor ambiental */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 lg:w-96 lg:h-96 bg-orange-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Breadcrumb SEO y botón volver */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-gray-400">
            <a
              href="/"
              onClick={(e) => handleGoHome(e)}
              className="hover:text-white transition-colors"
            >
              Inicio
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-gray-600 shrink-0" />
            <a
              href="/#catalogo"
              onClick={(e) => handleGoHome(e, '#catalogo')}
              className="hover:text-white transition-colors"
            >
              Vapes en Quito
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-gray-600 shrink-0" />
            <span translate="no" className="text-orange-400 font-semibold notranslate">
              {product.name}
            </span>
          </nav>

          <a
            href="/#catalogo"
            onClick={(e) => handleGoHome(e, '#catalogo')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 rounded-full transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ver todo el catálogo
          </a>
        </div>

        {/* Grid principal del producto */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Columna Visual */}
          <div className="lg:col-span-5">
            <div
              className={`relative aspect-square w-full max-w-md mx-auto rounded-3xl flex items-center justify-center overflow-hidden border border-white/15 shadow-2xl p-8 ${cardGradientClass}`}
            >
              {product.puffs && (
                <span
                  className={`absolute top-4 right-4 z-20 px-3.5 py-1 rounded-full text-xs font-bold text-white shadow-lg bg-gradient-to-r ${badgeGradientClasses}`}
                >
                  {product.puffs}
                </span>
              )}
              <span className="absolute top-4 left-4 z-20 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold text-gray-200 bg-black/50 backdrop-blur-md border border-white/10">
                {product.type}
              </span>

              {product.image ? (
                <img
                  src={product.image}
                  alt={`Vape ${product.name} ${product.puffs || ''} original en Quito - Hematnni`}
                  width="420"
                  height="420"
                  fetchPriority="high"
                  className="h-full w-auto object-contain relative z-10 drop-shadow-[0_20px_35px_rgba(0,0,0,0.55)]"
                />
              ) : (
                <span translate="no" className="text-white text-2xl font-black notranslate">
                  {product.name}
                </span>
              )}
            </div>
          </div>

          {/* Columna de Información y Compra */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-orange-500/30 text-orange-400 text-xs font-semibold mb-3">
                {isModular ? 'Sistema Modular Recargable' : 'Vape Original Sellado'} · Quito y Ecuador
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                Vape{' '}
                <span
                  translate="no"
                  className="notranslate text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400"
                >
                  {product.name}
                </span>{' '}
                {product.puffs ? `(${product.puffs})` : ''} en Quito
              </h1>

              {product.shortDescription && (
                <p className="text-base sm:text-lg font-semibold text-white/90 mt-2">
                  {product.shortDescription}
                </p>
              )}

              <p className="text-gray-300 text-sm sm:text-base leading-relaxed mt-3">
                {product.description ||
                  `Dispositivo original ${product.name} con código QR de autenticidad, disponible con entrega rápida el mismo día en Quito (Norte, Sur y Valles) y envíos nacionales vía Servientrega.`}
              </p>
            </div>

            {/* Bloque de Precio y Disponibilidad */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider text-gray-400 font-semibold block">
                    Precio unitario
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-white">
                    ${displayPrice.toFixed(2)}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                    isEquipoDisponible
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/15 border-red-500/30 text-red-300'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isEquipoDisponible ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                    }`}
                  />
                  {isEquipoDisponible ? 'En stock · Entrega hoy en Quito' : 'Temporalmente agotado'}
                </span>
              </div>

              {/* Escalas mayoristas automáticas desde Supabase */}
              {hasWholesaleTiers && (
                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400 uppercase tracking-wider mb-2.5">
                    <Tag className="w-3.5 h-3.5" />
                    Precios al por mayor (combinando marcas en el carrito)
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {product.priceTier10 != null && (
                      <div className="bg-black/30 border border-white/10 rounded-xl p-2.5 text-center">
                        <span className="block text-[11px] text-gray-400">10+ unidades</span>
                        <span className="text-sm sm:text-base font-bold text-white">
                          ${Number(product.priceTier10).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {product.priceTier30 != null && (
                      <div className="bg-black/30 border border-white/10 rounded-xl p-2.5 text-center">
                        <span className="block text-[11px] text-gray-400">30+ unidades</span>
                        <span className="text-sm sm:text-base font-bold text-white">
                          ${Number(product.priceTier30).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {product.priceTier50 != null && (
                      <div className="bg-black/30 border border-orange-500/30 rounded-xl p-2.5 text-center">
                        <span className="block text-[11px] text-orange-300">50+ unidades</span>
                        <span className="text-sm sm:text-base font-bold text-yellow-400">
                          ${Number(product.priceTier50).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Botones de Acción */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleBuyBase}
                  disabled={!isEquipoDisponible}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base shadow-lg transition-all ${
                    !isEquipoDisponible
                      ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-yellow-600 to-orange-500 hover:from-yellow-500 hover:to-orange-400 text-white hover:scale-[1.01] active:scale-95'
                  }`}
                >
                  <ShoppingCart className="w-5 h-5 shrink-0" />
                  {!isEquipoDisponible ? 'Equipo Agotado' : 'Agregar al Carrito'}
                </button>

                {isModular && (
                  <button
                    type="button"
                    onClick={handleBuyEssence}
                    disabled={!isEsenciaDisponible}
                    className={`inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-semibold text-sm border transition-all ${
                      !isEsenciaDisponible
                        ? 'bg-neutral-800/50 text-neutral-500 border-transparent cursor-not-allowed'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    Añadir Esencia (+${essencePrice.toFixed(2)})
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDirectWhatsApp}
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-bold text-sm bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] transition-all"
                >
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  Consultar Sabores
                </button>
              </div>
            </div>

            {/* Garantías locales */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-300">
              <div className="flex items-center gap-2.5 bg-white/[0.03] border border-white/5 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-yellow-500 shrink-0" />
                <span>Original sellado con QR</span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/[0.03] border border-white/5 rounded-xl p-3">
                <Zap className="w-4 h-4 text-orange-400 shrink-0" />
                <span>Delivery hoy en Quito</span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/[0.03] border border-white/5 rounded-xl p-3">
                <Truck className="w-4 h-4 text-yellow-400 shrink-0" />
                <span>Envíos por Servientrega</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductSpotlight;

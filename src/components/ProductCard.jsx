import React from 'react';
import { ShoppingCart, Plus } from 'lucide-react';
import useCartStore from '../store/useCartStore';
import { GRADIENT_OPTIONS, slugify } from '../lib/products';

const gradientCardMap = Object.fromEntries(GRADIENT_OPTIONS.map((g) => [g.key, g.cardClass]));
const gradientBadgeMap = Object.fromEntries(GRADIENT_OPTIONS.map((g) => [g.key, g.badgeClass]));

const ProductCard = ({ product, previewMode = false }) => {
  const { addToCart, openCart, navigateToProduct } = useCartStore();

  const productSlug = product.slug || slugify(product.name);
  const productHref = `/vapes/${encodeURIComponent(productSlug)}`;
  const essencePrice = product.essencePrice != null ? Number(product.essencePrice) : 8;

  const handleOpenProductPage = (e) => {
    if (previewMode) {
      e.preventDefault();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (productSlug) {
      navigateToProduct(productSlug);
    }
  };

  const handleBuyBase = () => {
    if (previewMode) return;
    addToCart(product, 1);
    openCart();
  };

  const handleBuyWithEssence = () => {
    if (previewMode) return;
    const baseSlug = productSlug;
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

  const isModular = product.type === 'Modular (Base)';
  const cardGradientClass =
    gradientCardMap[product.imagePlaceholder] || 'bg-gradient-to-br from-blue-500 to-purple-500';
  const badgeGradientClasses =
    gradientBadgeMap[product.imagePlaceholder] || 'from-blue-500 to-purple-500';
  const isEquipoDisponible =
    product.isEquipoDisponible !== undefined ? product.isEquipoDisponible : !product.isAgotado;
  const isEsenciaDisponible =
    product.isEsenciaDisponible !== undefined ? product.isEsenciaDisponible : true;

  const isVisualmenteAgotado = !isEquipoDisponible && (!isModular || !isEsenciaDisponible);
  const displayPrice = Number.isFinite(Number(product.price)) ? Number(product.price) : 0;

  const imageBoxContent = (
    <>
      {product.image ? (
        <img
          src={product.image}
          alt={`Vape ${product.name}${product.puffs ? ` ${product.puffs}` : ''} en Quito, ${product.shortDescription ? product.shortDescription.toLowerCase() : 'original sellado'}`}
          width="200"
          height="200"
          loading="lazy"
          className="h-full w-auto object-contain relative z-10 drop-shadow-2xl group-hover:scale-110 transition-transform duration-500"
        />
      ) : (
        <div className="relative z-10 flex items-center justify-center h-full w-full">
          <span
            translate="no"
            className="text-white/90 text-xs font-bold -rotate-90 whitespace-nowrap drop-shadow-md notranslate"
          >
            {product.name || 'Vista previa'}
          </span>
        </div>
      )}

      {isVisualmenteAgotado && (
        <>
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[3px] z-20" />
          <div className="absolute inset-0 flex items-center justify-center z-30">
            <span className="bg-neutral-900/80 border border-white/10 rounded-full px-4 py-1.5 text-xs font-bold text-white tracking-widest uppercase">
              Agotado
            </span>
          </div>
        </>
      )}
    </>
  );

  return (
    <div
      className={`relative group w-full bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl sm:rounded-3xl p-3 sm:p-6 overflow-hidden transition-all duration-300 flex flex-col h-full min-h-[300px] sm:min-h-[460px] ${
        isVisualmenteAgotado ? 'opacity-50' : 'hover:bg-white/10'
      }`}
    >
      {/* Badge de Puffs */}
      <div className="absolute top-2 right-2 sm:top-4 sm:right-4 z-10 pointer-events-none">
        <span
          className={`inline-block px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-white shadow-lg bg-gradient-to-r ${badgeGradientClasses}`}
        >
          {product.puffs || '—'}
        </span>
      </div>

      {/* Type Badge */}
      <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-10 hidden sm:block pointer-events-none">
        <span className="inline-block px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-bold text-gray-300 bg-black/40 backdrop-blur-md border border-white/10">
          {product.type}
        </span>
      </div>

      {/* Imagen con enlace SEO rastreable hacia /vapes/:slug */}
      {previewMode ? (
        <div
          className={`relative aspect-square w-full mt-6 sm:mt-8 mb-3 sm:mb-6 rounded-xl sm:rounded-2xl flex items-center justify-center overflow-hidden border border-white/10 shadow-lg shrink-0 ${cardGradientClass}`}
        >
          {imageBoxContent}
        </div>
      ) : (
        <a
          href={productHref}
          onClick={handleOpenProductPage}
          aria-label={`Ver detalles de Vape ${product.name} en Quito`}
          className={`relative aspect-square w-full mt-6 sm:mt-8 mb-3 sm:mb-6 rounded-xl sm:rounded-2xl flex items-center justify-center overflow-hidden border border-white/10 shadow-lg group-hover:border-white/20 transition-all shrink-0 ${cardGradientClass}`}
        >
          {imageBoxContent}
        </a>
      )}

      {/* Contenido */}
      <div className="flex flex-col flex-grow">
        <h3
          translate="no"
          className="text-sm sm:text-xl font-bold text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-yellow-400 group-hover:to-orange-400 transition-all notranslate line-clamp-1"
        >
          {previewMode ? (
            product.name || 'Nombre del producto'
          ) : (
            <a href={productHref} onClick={handleOpenProductPage} className="hover:underline">
              {product.name || 'Nombre del producto'}
            </a>
          )}
        </h3>
        <p className="text-xs sm:text-sm font-semibold text-white/80 mt-0.5 sm:mt-1 mb-1 sm:mb-2 line-clamp-1">
          {product.shortDescription || 'Descripción corta'}
        </p>
        <p className="hidden sm:block text-sm text-gray-400 line-clamp-3 mb-4">
          {product.description || 'Descripción detallada del producto.'}
        </p>

        <div className="mb-3 sm:mb-6 mt-1 sm:mt-0">
          <span className="text-lg sm:text-3xl font-black text-white">
            ${displayPrice.toFixed(2)}
          </span>
        </div>

        {/* Botones de Compra */}
        <div className="mt-auto flex flex-col gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleBuyBase}
            disabled={!isEquipoDisponible}
            className={`w-full flex items-center justify-center py-2 sm:py-3 rounded-lg sm:rounded-xl font-bold shadow-lg transition-all text-xs sm:text-base ${
              !isEquipoDisponible
                ? 'bg-neutral-800 text-neutral-500 border-none cursor-not-allowed pointer-events-none'
                : 'bg-gradient-to-r from-yellow-600 to-orange-500 hover:from-yellow-500 hover:to-orange-400 text-white hover:shadow-orange-500/30 hover:scale-[1.02] active:scale-95'
            }`}
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 shrink-0" />
            <span>{!isEquipoDisponible ? 'Agotado' : 'Agregar'}</span>
          </button>

          {isModular && (
            <button
              type="button"
              onClick={handleBuyWithEssence}
              disabled={!isEsenciaDisponible}
              className={`w-full flex items-center justify-center py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-sm font-medium border transition-all ${
                !isEsenciaDisponible
                  ? 'bg-neutral-800/50 text-neutral-500 border-transparent cursor-not-allowed pointer-events-none'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20 hover:scale-[1.02] active:scale-95'
              }`}
            >
              <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 shrink-0" />
              <span className="hidden sm:inline">Añadir Esencia (+${essencePrice.toFixed(2)})</span>
              <span className="sm:hidden">
                Esencia (+${essencePrice % 1 === 0 ? essencePrice.toFixed(0) : essencePrice.toFixed(2)})
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;

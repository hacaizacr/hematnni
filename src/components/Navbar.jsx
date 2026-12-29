import React, { useState } from 'react';
import { Menu, X, ShoppingCart } from 'lucide-react';
import useCartStore from '../store/useCartStore';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { cart, toggleCart, activeProductSlug, navigateHome } = useCartStore();
  
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const handleNavClick = (e, hash = '') => {
    setIsOpen(false);
    if (!activeProductSlug) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateHome(hash);
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-black/30 backdrop-blur-md border-b border-white/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex-shrink-0">
            <a href="/" onClick={(e) => handleNavClick(e)} aria-label="Hematnni Inicio">
              <img 
                src="/assets/brand/logo-horizontal-opt.webp" 
                alt="Hematnni - Tienda de Vapes en Quito" 
                width="160"
                height="40"
                className="h-12 lg:h-16 w-auto" 
                fetchPriority="high" 
              />
            </a>
          </div>
          
          {/* Desktop Menu */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-6 lg:space-x-8">
              <a href="/#inicio" onClick={(e) => handleNavClick(e, '#inicio')} className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                Inicio
              </a>
              <a href="/#catalogo" onClick={(e) => handleNavClick(e, '#catalogo')} className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                Catálogo
              </a>
              <a href="/#mayorista" onClick={(e) => handleNavClick(e, '#mayorista')} className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                Mayoristas
              </a>
              <a href="/#envios" onClick={(e) => handleNavClick(e, '#envios')} className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                Envíos
              </a>
              <a href="/#faq" onClick={(e) => handleNavClick(e, '#faq')} className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors">
                FAQ
              </a>
              
              <button 
                onClick={toggleCart}
                className="relative text-gray-300 hover:text-white p-2 transition-colors focus:outline-none"
                aria-label="Abrir carrito"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartItemCount > 0 && (
                  <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-[10px] font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/4 bg-orange-500 rounded-full shadow-lg">
                    {cartItemCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Right Section (Cart + Menu) */}
          <div className="md:hidden flex items-center gap-2">
            <button 
              onClick={toggleCart}
              className="relative text-gray-300 hover:text-white p-2 transition-colors focus:outline-none"
              aria-label="Abrir carrito"
            >
              <ShoppingCart className="w-6 h-6" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-orange-500 rounded-full shadow-lg">
                  {cartItemCount}
                </span>
              )}
            </button>
            
            <button 
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
              className="text-gray-300 hover:text-white p-2 focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="md:hidden bg-slate-900 border-b border-white/10">
          <div className="px-4 pt-2 pb-4 space-y-1 sm:px-3">
            <a href="/#inicio" onClick={(e) => handleNavClick(e, '#inicio')} className="text-gray-300 hover:text-white block px-3 py-3 rounded-md text-base font-medium">Inicio</a>
            <a href="/#catalogo" onClick={(e) => handleNavClick(e, '#catalogo')} className="text-gray-300 hover:text-white block px-3 py-3 rounded-md text-base font-medium">Catálogo</a>
            <a href="/#mayorista" onClick={(e) => handleNavClick(e, '#mayorista')} className="text-gray-300 hover:text-white block px-3 py-3 rounded-md text-base font-medium">Mayoristas</a>
            <a href="/#envios" onClick={(e) => handleNavClick(e, '#envios')} className="text-gray-300 hover:text-white block px-3 py-3 rounded-md text-base font-medium">Zonas de Envío</a>
            <a href="/#faq" onClick={(e) => handleNavClick(e, '#faq')} className="text-gray-300 hover:text-white block px-3 py-3 rounded-md text-base font-medium">Preguntas Frecuentes</a>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

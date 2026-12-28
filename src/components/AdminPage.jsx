import React, { useState, useEffect, useCallback } from 'react';
import {
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  X,
  Image as ImageIcon,
  Lock,
  ChevronDown,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  GRADIENT_OPTIONS,
  PRODUCT_TYPES,
  slugify,
  fetchAdminProducts,
  mapClientFormToDb,
  uploadProductImage,
} from '../lib/products';
import { optimizeImageToWebP, formatFileSize } from '../utils/imageOptimizer';
import ProductCard from './ProductCard';

const EMPTY_FORM = {
  id: null,
  slug: '',
  name: '',
  shortDescription: '',
  description: '',
  puffs: '',
  price: '',
  priceTier10: '',
  priceTier30: '',
  priceTier50: '',
  type: 'All-in-One',
  imagePlaceholder: 'gradient-black-orange',
  image: '',
  essencePrice: '8.00',
  essencePriceTier10: '',
  essencePriceTier30: '',
  essencePriceTier50: '',
  essenceImage: '',
  isActive: true,
  isEquipoDisponible: true,
  isEsenciaDisponible: true,
  sortOrder: 0,
};

const AdminPage = () => {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [verifiedUserId, setVerifiedUserId] = useState(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Products state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Editor modal / drawer state
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingEssence, setUploadingEssence] = useState(false);
  const [mainUploadInfo, setMainUploadInfo] = useState(null);
  const [essenceUploadInfo, setEssenceUploadInfo] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const showMessage = useCallback((type, text) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  }, []);

  const checkAdminRole = useCallback(async (userId) => {
    if (!supabase || !userId) return false;
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error verificando permisos de administrador:', error);
      return false;
    }
    return Boolean(data);
  }, []);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const list = await fetchAdminProducts();
      setProducts(list);
    } catch (error) {
      showMessage('error', `Error cargando productos: ${error.message}`);
    } finally {
      setLoadingProducts(false);
    }
  }, [showMessage]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;

    const init = async () => {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(currentSession);
      setAuthChecking(false);
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const currentUserId = session?.user?.id || null;

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;

    if (!currentUserId) {
      setVerifiedUserId(null);
      setIsAuthorizedAdmin(false);
      setProducts([]);
      return;
    }

    const verifyAndLoad = async () => {
      const ok = await checkAdminRole(currentUserId);
      if (cancelled) return;
      setIsAuthorizedAdmin(ok);
      setVerifiedUserId(currentUserId);
      if (ok) {
        loadProducts();
      }
    };

    verifyAndLoad();

    return () => {
      cancelled = true;
    };
  }, [currentUserId, checkAdminRole, loadProducts]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setLoginError('Correo o contraseña incorrectos.');
      }
    } catch {
      setLoginError('No se pudo iniciar sesión. Intenta nuevamente.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setEditing(false);
    setForm(EMPTY_FORM);
  };

  const openNewProduct = () => {
    const nextOrder = products.length > 0
      ? Math.max(...products.map((p) => Number(p.sortOrder) || 0)) + 1
      : 1;
    setForm({ ...EMPTY_FORM, sortOrder: nextOrder });
    setMainUploadInfo(null);
    setEssenceUploadInfo(null);
    setEditing(true);
  };

  const openEditProduct = (product) => {
    setForm({
      id: product.id,
      slug: product.slug || '',
      name: product.name || '',
      shortDescription: product.shortDescription || '',
      description: product.description || '',
      puffs: product.puffs || '',
      price: product.price != null ? String(product.price) : '',
      priceTier10: product.priceTier10 != null ? String(product.priceTier10) : '',
      priceTier30: product.priceTier30 != null ? String(product.priceTier30) : '',
      priceTier50: product.priceTier50 != null ? String(product.priceTier50) : '',
      type: product.type || 'All-in-One',
      imagePlaceholder: product.imagePlaceholder || 'gradient-black-orange',
      image: product.image || '',
      essencePrice: product.essencePrice != null ? String(product.essencePrice) : '8.00',
      essencePriceTier10: product.essencePriceTier10 != null ? String(product.essencePriceTier10) : '',
      essencePriceTier30: product.essencePriceTier30 != null ? String(product.essencePriceTier30) : '',
      essencePriceTier50: product.essencePriceTier50 != null ? String(product.essencePriceTier50) : '',
      essenceImage: product.essenceImage || '',
      isActive: product.isActive !== false,
      isEquipoDisponible: product.isEquipoDisponible !== false,
      isEsenciaDisponible: product.isEsenciaDisponible !== false,
      sortOrder: Number(product.sortOrder) || 0,
    });
    setMainUploadInfo(null);
    setEssenceUploadInfo(null);
    setEditing(true);
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'name' && !prev.id) {
        next.slug = slugify(value);
      }
      return next;
    });
  };

  const handleImageUpload = async (event, target) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const isEssence = target === 'essence';
    if (isEssence) setUploadingEssence(true);
    else setUploadingMain(true);

    try {
      const optimized = await optimizeImageToWebP(file, { maxSize: 900, quality: 0.86 });
      const prefix = isEssence
        ? `esencia-${form.slug || form.name || 'producto'}`
        : (form.slug || form.name || 'producto');

      const publicUrl = await uploadProductImage(optimized.blob, prefix);
      const info = {
        original: formatFileSize(optimized.originalSize),
        optimized: formatFileSize(optimized.optimizedSize),
        dimensions: `${optimized.width}×${optimized.height}px`,
        hasTransparency: optimized.hasTransparency,
      };

      if (isEssence) {
        setForm((prev) => ({ ...prev, essenceImage: publicUrl }));
        setEssenceUploadInfo(info);
      } else {
        setForm((prev) => ({ ...prev, image: publicUrl }));
        setMainUploadInfo(info);
      }

      if (!optimized.hasTransparency) {
        showMessage('error', 'Imagen subida, pero no se detectó fondo transparente. Revisa la vista previa antes de guardar.');
      } else {
        showMessage('success', `Imagen optimizada (${info.original} → ${info.optimized}) y subida.`);
      }
    } catch (error) {
      showMessage('error', error.message || 'Error subiendo la imagen.');
    } finally {
      if (isEssence) setUploadingEssence(false);
      else setUploadingMain(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showMessage('error', 'El nombre del producto es obligatorio.');
      return;
    }
    if (!form.price || Number(form.price) < 0) {
      showMessage('error', 'Ingresa un precio válido.');
      return;
    }
    const payload = mapClientFormToDb(form);
    if (!payload.slug) {
      showMessage('error', 'El identificador (slug) no puede estar vacío.');
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', form.id);
        if (error) throw error;
        showMessage('success', `Producto "${payload.name}" actualizado.`);
      } else {
        const { error } = await supabase
          .from('products')
          .insert(payload);
        if (error) throw error;
        showMessage('success', `Producto "${payload.name}" creado.`);
      }
      setEditing(false);
      setForm(EMPTY_FORM);
      await loadProducts();
    } catch (error) {
      if (error.code === '23505') {
        showMessage('error', 'Ya existe un producto con ese identificador (slug). Cámbialo e intenta de nuevo.');
      } else {
        showMessage('error', `No se pudo guardar: ${error.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (product, fieldDb, nextValue) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ [fieldDb]: nextValue })
        .eq('id', product.id);
      if (error) throw error;
      await loadProducts();
    } catch (error) {
      showMessage('error', `Error actualizando "${product.name}": ${error.message}`);
    }
  };

  const handleMove = async (index, direction) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= products.length) return;
    const current = products[index];
    const target = products[swapIndex];
    const currentOrder = current.sortOrder ?? index + 1;
    const targetOrder = target.sortOrder ?? swapIndex + 1;

    try {
      const [resA, resB] = await Promise.all([
        supabase.from('products').update({ sort_order: targetOrder }).eq('id', current.id),
        supabase.from('products').update({ sort_order: currentOrder }).eq('id', target.id),
      ]);
      if (resA.error) throw resA.error;
      if (resB.error) throw resB.error;
      await loadProducts();
    } catch (error) {
      showMessage('error', `No se pudo cambiar el orden: ${error.message}`);
    }
  };

  useEffect(() => {
    if (!productToDelete || deleting) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setProductToDelete(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [productToDelete, deleting]);

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productToDelete.id);
      if (error) throw error;
      showMessage('success', `Producto "${productToDelete.name}" eliminado.`);
      setProductToDelete(null);
      await loadProducts();
    } catch (error) {
      showMessage('error', `Error eliminando "${productToDelete.name}": ${error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleHideInsteadOfDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', productToDelete.id);
      if (error) throw error;
      showMessage('success', `Producto "${productToDelete.name}" ocultado de la tienda.`);
      setProductToDelete(null);
      await loadProducts();
    } catch (error) {
      showMessage('error', `Error ocultando "${productToDelete.name}": ${error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  // --- Pantalla si faltan env vars ---
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Falta configurar Supabase</h1>
          <p className="text-gray-400 text-sm mb-6">
            Agrega <code className="text-orange-400">VITE_SUPABASE_URL</code> y{' '}
            <code className="text-orange-400">VITE_SUPABASE_PUBLISHABLE_KEY</code> en{' '}
            <code>.env.local</code> (y en Vercel) para activar el panel de administración.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold"
          >
            Volver a la tienda
          </a>
        </div>
      </div>
    );
  }

  // --- Verificando sesión o permisos de administrador ---
  const isVerifyingRole = Boolean(currentUserId && verifiedUserId !== currentUserId);
  if (authChecking || isVerifyingRole) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // --- Pantalla de Login ---
  if (!session) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
          <div className="flex flex-col items-center mb-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-orange-400" />
            </div>
            <h1 className="text-2xl font-black">Panel Admin · Hematnni</h1>
            <p className="text-sm text-gray-400 mt-1">
              Inicia sesión para gestionar productos, precios e imágenes.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5" htmlFor="admin-email">
                Correo electrónico
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-white"
                placeholder="Ingresa tu correo"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5" htmlFor="admin-password">
                Contraseña
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-white"
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-yellow-600 to-orange-500 hover:from-yellow-500 hover:to-orange-400 disabled:opacity-50 transition-all shadow-lg"
            >
              {loginLoading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <a href="/" className="text-xs text-gray-400 hover:text-white transition-colors">
              ← Volver a la tienda
            </a>
          </div>
        </div>
      </div>
    );
  }

  // --- Sesión iniciada pero sin permisos en admin_users ---
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Acceso no autorizado</h1>
          <p className="text-gray-400 text-sm mb-6">
            La cuenta <strong className="text-white">{session.user.email}</strong> no está registrada como administradora.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  // --- Datos para vista previa en vivo ---
  const previewProduct = {
    id: form.id || 'preview',
    slug: form.slug || slugify(form.name),
    name: form.name,
    shortDescription: form.shortDescription,
    description: form.description,
    puffs: form.puffs,
    price: form.price === '' ? 0 : Number(form.price),
    type: form.type,
    imagePlaceholder: form.imagePlaceholder,
    image: form.image,
    essencePrice: form.essencePrice === '' ? 8 : Number(form.essencePrice),
    isEquipoDisponible: form.isEquipoDisponible,
    isEsenciaDisponible: form.isEsenciaDisponible,
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-white">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#070b14]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
              Panel Admin · Hematnni
            </h1>
            <p className="text-xs text-gray-400">{session.user.email}</p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-medium"
            >
              <ExternalLink className="w-4 h-4" />
              Ver tienda
            </a>
            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-600 to-orange-500 hover:from-yellow-500 hover:to-orange-400 text-xs sm:text-sm font-bold shadow-lg"
            >
              <Plus className="w-4 h-4" />
              Nuevo producto
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-xs sm:text-sm text-gray-300 hover:text-red-300"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Mensaje de estado */}
        {feedback && (
          <div
            className={`mb-6 p-4 rounded-xl border flex items-center gap-3 text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Guía paso a paso minimalista */}
        <section className="mb-8 rounded-2xl bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="flex items-center gap-2.5 text-left group"
              aria-expanded={showGuide}
            >
              <span className="inline-block w-2 h-2 rounded-full bg-orange-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  Guía para subir imágenes
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                      showGuide ? 'rotate-180' : ''
                    }`}
                  />
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  6 pasos para imágenes nítidas y sin fondo · conversión automática a WebP.
                </p>
              </div>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-xs font-semibold text-orange-300">
              {products.length} {products.length === 1 ? 'producto' : 'productos'}
            </span>
          </div>

          {showGuide && (
            <ol className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">01</span>
                <div>
                  <p className="text-xs font-semibold text-white">Descargar imagen</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    Busca y descarga la foto del vape desde Google.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">02</span>
                <div>
                  <p className="text-xs font-semibold text-white">Subir nitidez en Upscayl</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    Mejora la resolución y exporta en <strong className="text-gray-200">PNG</strong> para no perder calidad.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">03</span>
                <div>
                  <p className="text-xs font-semibold text-white">Remover el fondo</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    Usa la imagen mejorada en{' '}
                    <a
                      href="https://www.remove.bg/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-orange-300 hover:underline"
                    >
                      remove.bg
                    </a>{' '}
                    o Adobe Express.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">04</span>
                <div>
                  <p className="text-xs font-semibold text-white">Centrar en Canva</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    Lienzo <strong className="text-gray-200">1:1</strong> (800×800 o 1000×1000 px) y descarga en PNG (aunque salga con fondo blanco).
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">05</span>
                <div>
                  <p className="text-xs font-semibold text-white">
                    Limpiar fondo en{' '}
                    <a
                      href="https://www.photopea.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-orange-300 hover:underline"
                    >
                      Photopea
                    </a>
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    Magic Wand (<strong className="text-gray-200">W</strong>) en lo blanco → <strong className="text-gray-200">Supr/Delete</strong> → <em className="not-italic text-gray-300">File → Export as → PNG</em> transparente.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3.5 rounded-xl bg-black/30 border border-white/5">
                <span className="font-mono text-xs font-bold text-orange-400 mt-0.5 shrink-0">06</span>
                <div>
                  <p className="text-xs font-semibold text-white">Subir al Panel Admin</p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                    En <strong className="text-gray-200">+ Nuevo producto</strong> o editar; se comprime y convierte a <strong className="text-gray-200">WebP</strong> automáticamente.
                  </p>
                </div>
              </li>
            </ol>
          )}
        </section>

        {/* Lista de productos */}
        {loadingProducts ? (
          <div className="py-16 flex justify-center">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {products.map((product, index) => (
              <div
                key={product.id}
                className={`bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-4 transition-colors ${
                  !product.isActive ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-16 h-16 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-contain p-1" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-gray-500" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-white truncate">{product.name}</h3>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                        {product.type}
                      </span>
                      {!product.isActive && (
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-700 text-gray-300">
                          Oculto
                        </span>
                      )}
                      {!product.isEquipoDisponible && (
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
                          Agotado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {product.puffs} · <strong className="text-yellow-400">${Number(product.price).toFixed(2)}</strong>
                      {product.priceTier10 != null && ` · 10+: $${Number(product.priceTier10).toFixed(2)}`}
                      {product.priceTier30 != null && ` · 30+: $${Number(product.priceTier30).toFixed(2)}`}
                      {product.priceTier50 != null && ` · 50+: $${Number(product.priceTier50).toFixed(2)}`}
                    </p>
                  </div>
                </div>

                {/* Acciones rápidas */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickToggle(product, 'is_equipo_disponible', !product.isEquipoDisponible)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      product.isEquipoDisponible
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-500/25'
                    }`}
                  >
                    {product.isEquipoDisponible ? 'En stock' : 'Agotado'}
                  </button>

                  {product.type === 'Modular (Base)' && (
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(product, 'is_esencia_disponible', !product.isEsenciaDisponible)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        product.isEsenciaDisponible
                          ? 'bg-orange-500/15 border-orange-500/30 text-orange-300 hover:bg-orange-500/25'
                          : 'bg-neutral-800 border-white/10 text-gray-400 hover:bg-neutral-700'
                      }`}
                    >
                      {product.isEsenciaDisponible ? 'Esencia OK' : 'Esencia agotada'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleQuickToggle(product, 'is_active', !product.isActive)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-300"
                    title={product.isActive ? 'Ocultar de la tienda' : 'Mostrar en la tienda'}
                  >
                    {product.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  <div className="flex items-center border border-white/10 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0}
                      className="p-2 bg-white/5 hover:bg-white/15 disabled:opacity-30"
                      title="Subir orden"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === products.length - 1}
                      className="p-2 bg-white/5 hover:bg-white/15 disabled:opacity-30 border-l border-white/10"
                      title="Bajar orden"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditProduct(product)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-yellow-500/20 border border-white/10 text-yellow-400"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setProductToDelete(product)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 text-red-400"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal de creación / edición con vista previa en vivo */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 sm:p-6">
          <div className="w-full max-w-5xl bg-[#0b1120] border border-white/10 rounded-3xl shadow-2xl my-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h2 className="text-lg font-bold">
                {form.id ? `Editar: ${form.name}` : 'Nuevo producto'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Formulario */}
              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      placeholder="Ej. Nimbox"
                      className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 mb-1">
                      <Lock className="w-3 h-3" />
                      Slug (automático, solo lectura)
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={form.slug}
                      placeholder="Se genera con el nombre"
                      title="Identificador interno bloqueado para proteger la base de datos."
                      className="w-full px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm font-mono text-gray-500 cursor-not-allowed select-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-6">
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Tipo</label>
                    <select
                      value={form.type}
                      onChange={(e) => handleFieldChange('type', e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                    >
                      {PRODUCT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type === 'All-in-One'
                            ? 'All-in-One (sin esencia)'
                            : type === 'Modular (Base)'
                              ? 'Modular (con esencia)'
                              : 'Repuesto (solo esencia)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Puffs</label>
                    <input
                      type="text"
                      value={form.puffs}
                      onChange={(e) => handleFieldChange('puffs', e.target.value)}
                      placeholder="25,000 puffs"
                      className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Orden</label>
                    <input
                      type="number"
                      value={form.sortOrder}
                      onChange={(e) => handleFieldChange('sortOrder', e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                    />
                  </div>
                </div>

                {/* Interruptor claro para habilitar / deshabilitar esencia */}
                <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div>
                    <p className="text-sm font-bold text-white">
                      ¿Incluye opción de esencia / recarga?
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Actívalo para mostrar el botón de &quot;Añadir Esencia&quot; en la tarjeta (equipo modular).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.type === 'Modular (Base)'}
                    onClick={() =>
                      handleFieldChange(
                        'type',
                        form.type === 'Modular (Base)' ? 'All-in-One' : 'Modular (Base)'
                      )
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      form.type === 'Modular (Base)' ? 'bg-orange-500' : 'bg-white/20'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        form.type === 'Modular (Base)' ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Descripción corta</label>
                  <input
                    type="text"
                    value={form.shortDescription}
                    onChange={(e) => handleFieldChange('shortDescription', e.target.value)}
                    placeholder="Tecnología de vanguardia"
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Descripción completa</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    placeholder="Describe los puntos fuertes del equipo..."
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm resize-none"
                  />
                </div>

                {/* Precios */}
                <div>
                  <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-2">
                    Precios (USD)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">Unitario *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={form.price}
                        onChange={(e) => handleFieldChange('price', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">Mayoreo 10+</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.priceTier10}
                        onChange={(e) => handleFieldChange('priceTier10', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">Mayoreo 30+</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.priceTier30}
                        onChange={(e) => handleFieldChange('priceTier30', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">Mayoreo 50+</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.priceTier50}
                        onChange={(e) => handleFieldChange('priceTier50', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-orange-500 focus:outline-none text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Imagen principal */}
                <div>
                  <label className="block text-xs font-bold text-orange-400 uppercase tracking-wider mb-2">
                    Imagen del equipo
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer border transition-colors ${
                      uploadingMain
                        ? 'bg-white/5 border-white/10 text-gray-400 pointer-events-none'
                        : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                    }`}>
                      <Upload className="w-4 h-4" />
                      {uploadingMain ? 'Optimizando y subiendo...' : 'Subir imagen (PNG/WebP/JPG)'}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, 'main')}
                      />
                    </label>
                    {form.image && (
                      <span className="text-[11px] text-gray-400 truncate max-w-[260px]" title={form.image}>
                        {form.image}
                      </span>
                    )}
                  </div>
                  {!form.name.trim() && (
                    <p className="text-[11px] text-gray-400 mt-1.5">
                      Tip: escribe primero el nombre del producto para que la foto se guarde con un nombre ordenado automáticamente.
                    </p>
                  )}
                  {mainUploadInfo && (
                    <p className={`text-xs mt-2 ${mainUploadInfo.hasTransparency ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {mainUploadInfo.hasTransparency
                        ? `✓ Optimizada: ${mainUploadInfo.original} → ${mainUploadInfo.optimized} (${mainUploadInfo.dimensions}, fondo transparente detectado)`
                        : `⚠ No se detectó fondo transparente (${mainUploadInfo.optimized}, ${mainUploadInfo.dimensions}). Si se ve un recuadro blanco, sube un PNG/WebP sin fondo.`}
                    </p>
                  )}
                </div>

                {/* Configuración extra si es Modular */}
                {form.type === 'Modular (Base)' && (
                  <div className="p-4 rounded-2xl bg-orange-500/5 border border-orange-500/20 space-y-4">
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                      Configuración de Esencia / Recarga
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">Precio</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.essencePrice}
                          onChange={(e) => handleFieldChange('essencePrice', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">10+</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.essencePriceTier10}
                          onChange={(e) => handleFieldChange('essencePriceTier10', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">30+</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.essencePriceTier30}
                          onChange={(e) => handleFieldChange('essencePriceTier30', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">50+</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.essencePriceTier50}
                          onChange={(e) => handleFieldChange('essencePriceTier50', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer bg-white/10 hover:bg-white/20 border border-white/20">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingEssence ? 'Subiendo...' : 'Subir foto de esencia'}
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e, 'essence')}
                        />
                      </label>
                      {form.essenceImage && (
                        <img
                          src={form.essenceImage}
                          alt="Esencia"
                          className="w-10 h-10 object-contain rounded-lg bg-black/40 border border-white/10 p-0.5"
                        />
                      )}
                    </div>
                    {essenceUploadInfo && (
                      <p className={`text-xs ${essenceUploadInfo.hasTransparency ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {essenceUploadInfo.hasTransparency
                          ? `✓ Esencia optimizada: ${essenceUploadInfo.original} → ${essenceUploadInfo.optimized}`
                          : '⚠ Sin transparencia detectada en la imagen de la esencia.'}
                      </p>
                    )}
                  </div>
                )}

                {/* Selector visual de degradado */}
                <div>
                  <label className="block text-xs font-bold text-orange-400 uppercase tracking-wider mb-2">
                    Degradado de fondo
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {GRADIENT_OPTIONS.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => handleFieldChange('imagePlaceholder', option.key)}
                        title={option.label}
                        className={`h-9 rounded-xl ${option.cardClass} border-2 transition-all ${
                          form.imagePlaceholder === option.key
                            ? 'border-white scale-105 shadow-lg'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Estados */}
                <div className="flex flex-wrap gap-4 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => handleFieldChange('isActive', e.target.checked)}
                      className="rounded accent-orange-500 w-4 h-4"
                    />
                    Visible en catálogo
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isEquipoDisponible}
                      onChange={(e) => handleFieldChange('isEquipoDisponible', e.target.checked)}
                      className="rounded accent-orange-500 w-4 h-4"
                    />
                    Equipo disponible
                  </label>
                  {form.type === 'Modular (Base)' && (
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isEsenciaDisponible}
                        onChange={(e) => handleFieldChange('isEsenciaDisponible', e.target.checked)}
                        className="rounded accent-orange-500 w-4 h-4"
                      />
                      Esencia disponible
                    </label>
                  )}
                </div>
              </div>

              {/* Columna derecha: Vista previa en vivo */}
              <div className="lg:col-span-5 flex flex-col">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  Vista previa real en tienda
                </p>
                <div className="max-w-[300px] w-full mx-auto">
                  <ProductCard product={previewProduct} previewMode />
                </div>

                <div className="mt-auto pt-8 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-medium text-gray-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingMain || uploadingEssence}
                    className="px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-yellow-600 to-orange-500 hover:from-yellow-500 hover:to-orange-400 disabled:opacity-50 shadow-lg"
                  >
                    {saving ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear producto'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!deleting) setProductToDelete(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="w-full max-w-md bg-[#0b1120] border border-white/10 rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div className="min-w-0">
                <h2 id="delete-modal-title" className="text-lg font-bold text-white">
                  ¿Eliminar «{productToDelete.name}»?
                </h2>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                  Esta acción borrará el producto definitivamente del catálogo y no se puede deshacer.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-black/30 border border-white/5 mb-6">
              <div className="w-12 h-12 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                {productToDelete.image ? (
                  <img src={productToDelete.image} alt={productToDelete.name} className="w-full h-full object-contain p-1" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-gray-500" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{productToDelete.name}</p>
                <p className="text-xs text-gray-400">
                  {productToDelete.puffs} · ${Number(productToDelete.price).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {productToDelete.isActive && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleHideInsteadOfDelete}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 disabled:opacity-50 transition-colors"
                >
                  <EyeOff className="w-4 h-4" />
                  Ocultar en su lugar (recomendado)
                </button>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setProductToDelete(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 disabled:opacity-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20"
                >
                  {deleting ? 'Eliminando...' : 'Eliminar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;

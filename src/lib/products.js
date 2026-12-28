import { supabase, isSupabaseConfigured } from './supabase';

export const GRADIENT_OPTIONS = [
  { key: 'gradient-blue-red', label: 'Azul / Rojo', cardClass: 'bg-gradient-to-br from-blue-500 to-red-500', badgeClass: 'from-blue-500 to-red-500' },
  { key: 'gradient-black-blue', label: 'Negro / Azul', cardClass: 'bg-gradient-to-br from-gray-900 to-blue-800', badgeClass: 'from-slate-800 to-blue-600' },
  { key: 'gradient-pink-purple', label: 'Rosa / Morado', cardClass: 'bg-gradient-to-br from-pink-500 to-purple-500', badgeClass: 'from-pink-500 to-purple-500' },
  { key: 'gradient-black-red', label: 'Negro / Rojo', cardClass: 'bg-gradient-to-br from-gray-900 to-red-600', badgeClass: 'from-slate-900 to-red-600' },
  { key: 'gradient-purple-blue', label: 'Morado / Azul', cardClass: 'bg-gradient-to-br from-purple-500 to-blue-500', badgeClass: 'from-purple-500 to-blue-500' },
  { key: 'gradient-yellow-pink', label: 'Amarillo / Rosa', cardClass: 'bg-gradient-to-br from-yellow-400 to-pink-500', badgeClass: 'from-yellow-400 to-pink-500' },
  { key: 'gradient-cyan-black', label: 'Cian / Negro', cardClass: 'bg-gradient-to-br from-cyan-400 to-gray-900', badgeClass: 'from-cyan-400 to-slate-900' },
  { key: 'gradient-green-yellow', label: 'Esmeralda / Amarillo', cardClass: 'bg-gradient-to-br from-emerald-400 to-yellow-400', badgeClass: 'from-emerald-400 to-yellow-400' },
  { key: 'gradient-black-orange', label: 'Negro / Naranja', cardClass: 'bg-gradient-to-br from-gray-900 to-orange-500', badgeClass: 'from-slate-900 to-orange-500' },
  { key: 'gradient-orange-white', label: 'Naranja / Claro', cardClass: 'bg-gradient-to-br from-orange-500 to-gray-200', badgeClass: 'from-orange-500 to-gray-200' },
  { key: 'gradient-white-green', label: 'Claro / Esmeralda', cardClass: 'bg-gradient-to-br from-gray-200 to-emerald-500', badgeClass: 'from-gray-200 to-emerald-500' },
  { key: 'gradient-purple-orange', label: 'Morado / Naranja', cardClass: 'bg-gradient-to-br from-purple-600 to-orange-500', badgeClass: 'from-purple-600 to-orange-500' },
  { key: 'gradient-purple-white', label: 'Morado / Claro', cardClass: 'bg-gradient-to-br from-purple-500 to-gray-200', badgeClass: 'from-purple-500 to-gray-200' },
  { key: 'gradient-rainbow', label: 'Arcoíris', cardClass: 'bg-gradient-to-br from-yellow-400 via-pink-500 to-cyan-400', badgeClass: 'from-yellow-400 via-pink-500 to-cyan-400' },
  { key: 'gradient-teal-black', label: 'Turquesa / Negro', cardClass: 'bg-gradient-to-br from-teal-400 to-slate-900', badgeClass: 'from-teal-400 to-slate-900' },
  { key: 'gradient-violet-dark', label: 'Violeta / Oscuro', cardClass: 'bg-gradient-to-br from-violet-600 to-gray-900', badgeClass: 'from-violet-500 to-indigo-500' },
  { key: 'gradient-gold-amber', label: 'Dorado / Ámbar', cardClass: 'bg-gradient-to-br from-amber-400 to-orange-600', badgeClass: 'from-amber-400 to-orange-600' },
  { key: 'gradient-rose-gold', label: 'Oro Rosa', cardClass: 'bg-gradient-to-br from-rose-300 to-amber-500', badgeClass: 'from-rose-400 to-amber-500' },
  { key: 'gradient-indigo-cyan', label: 'Índigo / Cian', cardClass: 'bg-gradient-to-br from-indigo-600 to-cyan-400', badgeClass: 'from-indigo-600 to-cyan-400' },
  { key: 'gradient-lime-emerald', label: 'Lima / Esmeralda', cardClass: 'bg-gradient-to-br from-lime-400 to-emerald-600', badgeClass: 'from-lime-500 to-emerald-600' },
  { key: 'gradient-crimson-violet', label: 'Carmesí / Violeta', cardClass: 'bg-gradient-to-br from-rose-600 to-violet-700', badgeClass: 'from-rose-600 to-violet-700' },
  { key: 'gradient-ice-blue', label: 'Hielo / Azul', cardClass: 'bg-gradient-to-br from-sky-300 to-blue-600', badgeClass: 'from-sky-400 to-blue-600' },
  { key: 'gradient-peach-pink', label: 'Durazno / Fucsia', cardClass: 'bg-gradient-to-br from-orange-300 to-pink-600', badgeClass: 'from-orange-400 to-pink-600' },
  { key: 'gradient-slate-silver', label: 'Grafito / Plata', cardClass: 'bg-gradient-to-br from-slate-800 to-slate-400', badgeClass: 'from-slate-700 to-slate-400' },
];

export const PRODUCT_TYPES = ['All-in-One', 'Modular (Base)', 'Repuesto'];

export const slugify = (value = '') =>
  value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

export const mapDbProductToClient = (row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  shortDescription: row.short_description || '',
  description: row.description || '',
  puffs: row.puffs || '',
  price: Number(row.price),
  priceTier10: toNumberOrNull(row.price_tier10),
  priceTier30: toNumberOrNull(row.price_tier30),
  priceTier50: toNumberOrNull(row.price_tier50),
  type: row.type,
  imagePlaceholder: row.image_placeholder || 'gradient-blue-red',
  image: row.image_url || '',
  essencePrice: row.essence_price !== null && row.essence_price !== undefined ? Number(row.essence_price) : 8.0,
  essencePriceTier10: toNumberOrNull(row.essence_price_tier10),
  essencePriceTier30: toNumberOrNull(row.essence_price_tier30),
  essencePriceTier50: toNumberOrNull(row.essence_price_tier50),
  essenceImage: row.essence_image_url || '',
  isActive: row.is_active !== false,
  isEquipoDisponible: row.is_equipo_disponible !== false,
  isEsenciaDisponible: row.is_esencia_disponible !== false,
  sortOrder: Number(row.sort_order ?? 0),
});

export const mapClientFormToDb = (form) => ({
  slug: slugify(form.slug || form.name),
  name: form.name.trim(),
  short_description: form.shortDescription.trim(),
  description: form.description.trim(),
  puffs: form.puffs.trim(),
  price: Number(form.price) || 0,
  price_tier10: toNumberOrNull(form.priceTier10),
  price_tier30: toNumberOrNull(form.priceTier30),
  price_tier50: toNumberOrNull(form.priceTier50),
  type: form.type,
  image_placeholder: form.imagePlaceholder,
  image_url: form.image?.trim() || null,
  essence_price: form.type === 'Modular (Base)' ? (toNumberOrNull(form.essencePrice) ?? 8.0) : null,
  essence_price_tier10: form.type === 'Modular (Base)' ? toNumberOrNull(form.essencePriceTier10) : null,
  essence_price_tier30: form.type === 'Modular (Base)' ? toNumberOrNull(form.essencePriceTier30) : null,
  essence_price_tier50: form.type === 'Modular (Base)' ? toNumberOrNull(form.essencePriceTier50) : null,
  essence_image_url: form.type === 'Modular (Base)' ? (form.essenceImage?.trim() || null) : null,
  is_active: Boolean(form.isActive),
  is_equipo_disponible: Boolean(form.isEquipoDisponible),
  is_esencia_disponible: Boolean(form.isEsenciaDisponible),
  sort_order: Number(form.sortOrder) || 0,
});

export async function fetchPublicProducts() {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapDbProductToClient);
}

export async function fetchAdminProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapDbProductToClient);
}

export async function uploadProductImage(blob, fileNamePrefix) {
  const safeSlug = slugify(fileNamePrefix) || 'producto';
  const path = `${safeSlug}-${Date.now()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from('vapes')
    .upload(path, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('vapes').getPublicUrl(path);
  return data.publicUrl;
}

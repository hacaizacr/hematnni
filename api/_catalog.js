import fs from 'node:fs';

const SITE_URL = 'https://www.hematnni.com';
const DEFAULT_SUPABASE_URL = 'https://bbfvjokemtcqibbgtprw.supabase.co';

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

export const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const escapeXml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const safeJsonForScript = (data) =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

export const toAbsoluteImageUrl = (imagePath) => {
  if (!imagePath) return `${SITE_URL}/assets/vapes/hero-trio.webp`;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${SITE_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

export const formatShortPrice = (num) => {
  const n = Number(num);
  if (!Number.isFinite(n)) return '7';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

export const mapDbRowToProduct = (row) => ({
  id: row.id,
  slug: row.slug || slugify(row.name),
  name: row.name,
  shortDescription: row.short_description ?? row.shortDescription ?? '',
  description: row.description || '',
  puffs: row.puffs || '',
  price: Number(row.price) || 0,
  priceTier10: toNumberOrNull(row.price_tier10 ?? row.priceTier10),
  priceTier30: toNumberOrNull(row.price_tier30 ?? row.priceTier30),
  priceTier50: toNumberOrNull(row.price_tier50 ?? row.priceTier50),
  type: row.type || 'All-in-One',
  imagePlaceholder: row.image_placeholder ?? row.imagePlaceholder ?? 'gradient-blue-red',
  image: row.image_url ?? row.image ?? '',
  essencePrice:
    row.essence_price !== null && row.essence_price !== undefined
      ? Number(row.essence_price)
      : row.essencePrice !== undefined
        ? Number(row.essencePrice)
        : 8.0,
  essencePriceTier10: toNumberOrNull(row.essence_price_tier10 ?? row.essencePriceTier10),
  essencePriceTier30: toNumberOrNull(row.essence_price_tier30 ?? row.essencePriceTier30),
  essencePriceTier50: toNumberOrNull(row.essence_price_tier50 ?? row.essencePriceTier50),
  essenceImage: row.essence_image_url ?? row.essenceImage ?? '',
  isActive: row.is_active !== false && row.isActive !== false,
  isEquipoDisponible: row.is_equipo_disponible !== false && row.isEquipoDisponible !== false,
  isEsenciaDisponible: row.is_esencia_disponible !== false && row.isEsenciaDisponible !== false,
  sortOrder: Number(row.sort_order ?? row.sortOrder ?? 0),
  updatedAt: row.updated_at || row.created_at || null,
});

function loadFallbackProducts() {
  try {
    const fallbackUrl = new URL('../src/data/products.json', import.meta.url);
    const raw = fs.readFileSync(fallbackUrl, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(mapDbRowToProduct) : [];
  } catch {
    return [];
  }
}

export async function getActiveCatalog(buildEnv = {}) {
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    buildEnv.supabaseUrl ||
    DEFAULT_SUPABASE_URL;

  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    buildEnv.supabaseKey ||
    '';

  let products = [];

  if (supabaseUrl && supabaseKey) {
    try {
      const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/products?select=*&is_active=eq.true&order=sort_order.asc,created_at.asc`;
      const response = await fetch(endpoint, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(3500),
      });

      if (response.ok) {
        const rows = await response.json();
        if (Array.isArray(rows) && rows.length > 0) {
          products = rows.map(mapDbRowToProduct);
        }
      }
    } catch (error) {
      console.warn('Fallback local activado en SSR por error de red con Supabase:', error?.message);
    }
  }

  if (products.length === 0) {
    products = loadFallbackProducts().filter((p) => p.isActive !== false);
  }

  const displayProducts = products.filter((p) => p.type !== 'Repuesto' && p.isActive !== false);
  const prices = displayProducts.map((p) => Number(p.price)).filter((n) => Number.isFinite(n) && n > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 7;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 21;

  let maxPuffsNum = 40000;
  for (const p of displayProducts) {
    const digits = Number(String(p.puffs || '').replace(/[^0-9]/g, ''));
    if (Number.isFinite(digits) && digits > maxPuffsNum) {
      maxPuffsNum = digits;
    }
  }

  const timestamps = products
    .map((p) => (p.updatedAt ? Date.parse(p.updatedAt) : NaN))
    .filter((t) => Number.isFinite(t));

  const lastModifiedDate =
    timestamps.length > 0
      ? new Date(Math.max(...timestamps)).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  return {
    products,
    displayProducts,
    stats: {
      minPrice,
      maxPrice,
      minPriceLabel: formatShortPrice(minPrice),
      maxPriceLabel: formatShortPrice(maxPrice),
      maxPuffsFormatted: maxPuffsNum.toLocaleString('en-US'),
      lastModifiedDate,
    },
  };
}

const SHIPPING_DETAILS = {
  '@type': 'OfferShippingDetails',
  shippingDestination: {
    '@type': 'DefinedRegion',
    addressCountry: 'EC',
  },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: {
      '@type': 'QuantitativeValue',
      minValue: 0,
      maxValue: 1,
      unitCode: 'DAY',
    },
    transitTime: {
      '@type': 'QuantitativeValue',
      minValue: 0,
      maxValue: 2,
      unitCode: 'DAY',
    },
  },
};

export function buildOnlineStoreEntity(stats) {
  return {
    '@type': 'OnlineStore',
    '@id': `${SITE_URL}/#organization`,
    name: 'Hematnni',
    alternateName: ['Hematnni Vapes', 'Hematnni Vapers', 'Hematnni Quito'],
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/favicon-512x512.png`,
      width: 512,
      height: 512,
    },
    image: `${SITE_URL}/assets/vapes/hero-trio.webp`,
    description: `Tienda de vapes originales, vapers desechables y dispositivos modulares en Quito, Ecuador. Venta unitaria desde $${stats.minPriceLabel} y al por mayor (10+, 30+ y 50+ unidades) con delivery el mismo día en Quito y envíos nacionales vía Servientrega.`,
    telephone: '+593999227426',
    priceRange: `$${stats.minPriceLabel} - $${stats.maxPriceLabel}`,
    currenciesAccepted: 'USD',
    paymentAccepted: 'Efectivo contra entrega, Transferencia bancaria',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Quito',
      addressRegion: 'Pichincha',
      addressCountry: 'EC',
    },
    areaServed: [
      { '@type': 'City', name: 'Quito' },
      { '@type': 'AdministrativeArea', name: 'Pichincha' },
      { '@type': 'Country', name: 'Ecuador' },
    ],
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'EC',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 3,
      returnMethod: 'https://schema.org/ReturnInStore',
      returnFees: 'https://schema.org/FreeReturn',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+593999227426',
      contactType: 'customer service',
      areaServed: 'EC',
      availableLanguage: ['es'],
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '09:00',
        closes: '22:00',
      },
    },
    sameAs: ['https://www.instagram.com/hematnni_vapers/'],
  };
}

export function buildProductEntity(product) {
  const productUrl = `${SITE_URL}/vapes/${encodeURIComponent(product.slug)}`;
  const imageUrl = toAbsoluteImageUrl(product.image);
  const priceStr = Number(product.price || 0).toFixed(2);

  return {
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.puffs ? `Vape ${product.name} (${product.puffs})` : `Vape ${product.name}`,
    url: productUrl,
    image: [imageUrl],
    description:
      product.description ||
      product.shortDescription ||
      `Vape original ${product.name} disponible en Quito con entrega el mismo día y envíos a todo Ecuador.`,
    sku: product.slug || String(product.id),
    brand: {
      '@type': 'Brand',
      name: product.name,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'USD',
      price: priceStr,
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.isEquipoDisponible
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'Hematnni',
        '@id': `${SITE_URL}/#organization`,
      },
      shippingDetails: SHIPPING_DETAILS,
    },
  };
}

export function buildFaqEntity(stats) {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#faq`,
    mainEntity: [
      {
        '@type': 'Question',
        name: '¿Cuánto cuesta un vape en Quito?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `En Hematnni encuentras vapes originales en Quito desde $${Number(stats.minPrice).toFixed(2)} hasta $${Number(stats.maxPrice).toFixed(2)} USD (equipos de 5,000 hasta ${stats.maxPuffsFormatted} puffs), además de recargas modulares. También ofrecemos descuentos automáticos al por mayor a partir de 10, 30 y 50 unidades.`,
        },
      },
      {
        '@type': 'Question',
        name: '¿Dónde comprar vapes en Quito con entrega a domicilio?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Puedes pedir directamente en el catálogo online de Hematnni (hematnni.com) o por WhatsApp al +593 99 922 7426. Atendemos de lunes a domingo hasta las 22:00 con delivery el mismo día en Quito (Norte, Sur, Valle de los Chillos y Cumbayá) y envíos nacionales vía Servientrega.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Los dispositivos son 100% originales?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Absolutamente. Todos nuestros equipos vienen sellados de fábrica y cuentan con códigos QR de verificación que puedes escanear para comprobar su autenticidad.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cuánto tiempo tarda la entrega en Quito?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Garantizamos la entrega el mismo día de tu compra para todo Quito (Norte, Sur y Valles), sujeto al horario de confirmación de tu pedido.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Realizan envíos a provincias?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sí, despachamos a nivel nacional de forma 100% segura mediante Servientrega. Recibirás tu pedido en la puerta de tu casa u oficina (aplica un pequeño recargo de envío).',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cuáles son los métodos de pago?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Aceptamos pagos en efectivo al momento de recibir tu pedido (contra entrega en Quito) y transferencias bancarias directas (Banco del Pichincha y Banco de Guayaquil).',
        },
      },
      {
        '@type': 'Question',
        name: '¿Los equipos tienen garantía?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sí, ofrecemos garantía por defectos de fábrica (como fallos en la batería interna antes de agotar los puffs o problemas de encendido). No cubre daños físicos por caídas o mal uso.',
        },
      },
    ],
  };
}

export { SITE_URL };

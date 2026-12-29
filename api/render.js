import fs from 'node:fs';
import {
  SITE_URL,
  escapeHtml,
  safeJsonForScript,
  toAbsoluteImageUrl,
  getActiveCatalog,
  buildOnlineStoreEntity,
  buildProductEntity,
  buildFaqEntity,
} from './_catalog.js';

async function loadShellTemplate() {
  try {
    const generated = await import('./_generatedShell.js');
    if (generated?.SHELL_HTML) {
      return {
        html: generated.SHELL_HTML,
        buildEnv: generated.BUILD_ENV || {},
      };
    }
  } catch {
    // Continúa a lectura desde disco si estamos en entorno local sin postbuild
  }

  for (const relPath of ['../dist/_shell.html', '../dist/index.html', '../index.html']) {
    try {
      const html = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
      return { html, buildEnv: {} };
    } catch {
      // Siguiente candidato
    }
  }

  throw new Error('No se encontró la plantilla HTML base.');
}

function extractRequestedSlug(req) {
  if (req.query?.slug) {
    return String(req.query.slug).trim().toLowerCase();
  }
  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0].replace(/\/+$/, '');
  const match = pathname.match(/^\/vapes\/([^/]+)$/i);
  return match ? decodeURIComponent(match[1]).trim().toLowerCase() : null;
}

function buildHomeSeoBlocks({ products, displayProducts, stats }) {
  const brandSample = displayProducts
    .slice(0, 5)
    .map((p) => p.name)
    .join(', ');

  const title = `Vapes y Vapers en Quito desde $${stats.minPriceLabel} | Hematnni - Tienda y Delivery`;
  const description = `Tienda de vapes originales y vapers desechables en Quito (Norte, Sur, Valle de los Chillos y Cumbayá) desde $${stats.minPriceLabel}. ${brandSample ? `${brandSample} y más. ` : ''}Venta unitaria y al por mayor con delivery el mismo día y envíos a todo Ecuador.`;
  const canonicalUrl = `${SITE_URL}/`;
  const ogImage = `${SITE_URL}/assets/vapes/hero-trio.webp`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Hematnni',
        alternateName: ['Hematnni Vapes', 'Hematnni Vapers', 'Hematnni Quito'],
        url: `${SITE_URL}/`,
        inLanguage: 'es-EC',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      buildOnlineStoreEntity(stats),
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/#catalogo`,
        name: 'Catálogo de Vapes Originales en Quito - Hematnni',
        numberOfItems: displayProducts.length,
        itemListElement: displayProducts.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductEntity(product),
        })),
      },
      buildFaqEntity(stats),
    ],
  };

  const headHtml = `
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="keywords" content="vapes quito, vapers quito, tienda de vapes quito, tienda de vapeo quito, vapes al por mayor quito, vapes desechables quito, comprar vapes quito, vapes originales ecuador, hematnni" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="geo.region" content="EC-P" />
    <meta name="geo.placename" content="Quito" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="es_EC" />
    <meta property="og:site_name" content="Hematnni" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="1003" />
    <meta property="og:image:alt" content="Tienda de vapes originales en Quito - Catálogo Hematnni" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script id="seo-jsonld" type="application/ld+json">${safeJsonForScript(jsonLd)}</script>
    <script id="initial-catalog">window.__INITIAL_PRODUCTS__=${safeJsonForScript(products)};window.__INITIAL_SLUG__=null;</script>`;

  const productLinksHtml = displayProducts
    .map(
      (p) =>
        `<li><a href="/vapes/${encodeURIComponent(p.slug)}">Vape ${escapeHtml(p.name)}${p.puffs ? ` (${escapeHtml(p.puffs)})` : ''} — $${Number(p.price).toFixed(2)} USD</a>: ${escapeHtml(p.shortDescription || p.description)}</li>`
    )
    .join('');

  const noscriptHtml = `<noscript>
      <main>
        <h1>Hematnni — Tienda de Vapes y Vapers Originales en Quito</h1>
        <p>Venta de vapes desechables y sistemas modulares 100% originales en Quito desde $${stats.minPriceLabel} hasta $${stats.maxPriceLabel} USD, con descuentos automáticos al por mayor (10+, 30+ y 50+ unidades).</p>
        <h2>Catálogo actualizado de vapes en Quito</h2>
        <ul>${productLinksHtml}</ul>
        <p>Delivery el mismo día en Quito (Zona Norte, Zona Sur, Valle de los Chillos y Cumbayá) y envíos seguros a todo Ecuador por Servientrega. Atención de lunes a domingo hasta las 22:00.</p>
        <p>Pedidos por WhatsApp: <a href="https://wa.me/593999227426">+593 99 922 7426</a> · Instagram: <a href="https://www.instagram.com/hematnni_vapers/">@hematnni_vapers</a>.</p>
      </main>
    </noscript>`;

  return { headHtml, noscriptHtml };
}

function buildProductSeoBlocks({ product, products, displayProducts, stats }) {
  const canonicalUrl = `${SITE_URL}/vapes/${encodeURIComponent(product.slug)}`;
  const priceFixed = Number(product.price).toFixed(2);
  const lowestWholesale =
    product.priceTier50 ?? product.priceTier30 ?? product.priceTier10 ?? null;
  const wholesaleHint =
    lowestWholesale != null ? ` (mayoreo desde $${Number(lowestWholesale).toFixed(2)})` : '';

  const title = `Vape ${product.name}${product.puffs ? ` ${product.puffs}` : ''} en Quito a $${priceFixed} | Hematnni`;
  const description = `Compra Vape ${product.name} original${product.puffs ? ` de ${product.puffs}` : ''} en Quito por $${priceFixed}${wholesaleHint}. ${product.shortDescription ? `${product.shortDescription}. ` : ''}Delivery el mismo día en Quito (Norte, Sur y Valles) y envíos a todo Ecuador.`;
  const ogImage = toAbsoluteImageUrl(product.image);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Hematnni',
        url: `${SITE_URL}/`,
        inLanguage: 'es-EC',
      },
      buildOnlineStoreEntity(stats),
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inicio',
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Vapes en Quito',
            item: `${SITE_URL}/#catalogo`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: canonicalUrl,
          },
        ],
      },
      buildProductEntity(product),
    ],
  };

  const headHtml = `
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="keywords" content="${escapeHtml(`vape ${product.name.toLowerCase()} quito, ${product.name.toLowerCase()} ecuador, comprar ${product.name.toLowerCase()} quito, vapes quito, hematnni`)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="geo.region" content="EC-P" />
    <meta name="geo.placename" content="Quito" />
    <meta property="og:type" content="product" />
    <meta property="og:locale" content="es_EC" />
    <meta property="og:site_name" content="Hematnni" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:alt" content="${escapeHtml(`Vape ${product.name} original en Quito - Hematnni`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script id="seo-jsonld" type="application/ld+json">${safeJsonForScript(jsonLd)}</script>
    <script id="initial-catalog">window.__INITIAL_PRODUCTS__=${safeJsonForScript(products)};window.__INITIAL_SLUG__=${safeJsonForScript(product.slug)};</script>`;

  const relatedLinksHtml = displayProducts
    .filter((p) => p.slug !== product.slug)
    .map(
      (p) =>
        `<li><a href="/vapes/${encodeURIComponent(p.slug)}">Vape ${escapeHtml(p.name)} (${escapeHtml(p.puffs)}) — $${Number(p.price).toFixed(2)}</a></li>`
    )
    .join('');

  const noscriptHtml = `<noscript>
      <main>
        <nav><a href="/">Inicio</a> / <a href="/#catalogo">Catálogo de Vapes en Quito</a> / ${escapeHtml(product.name)}</nav>
        <h1>Vape ${escapeHtml(product.name)}${product.puffs ? ` (${escapeHtml(product.puffs)})` : ''} en Quito</h1>
        <p>${escapeHtml(product.description || product.shortDescription)}</p>
        <p>Precio unitario: $${priceFixed} USD${wholesaleHint}. Estado: ${product.isEquipoDisponible ? 'Disponible para entrega inmediata en Quito' : 'Temporalmente agotado'}.</p>
        <p>Pedir por WhatsApp: <a href="https://wa.me/593999227426">+593 99 922 7426</a>. Delivery el mismo día en Quito (Norte, Sur y Valles) y envíos a todo Ecuador por Servientrega.</p>
        <h2>Otros vapes originales disponibles en Quito</h2>
        <ul>${relatedLinksHtml}</ul>
      </main>
    </noscript>`;

  return { headHtml, noscriptHtml };
}

export default async function handler(req, res) {
  try {
    const { html: shellHtml, buildEnv } = await loadShellTemplate();
    const { products, displayProducts, stats } = await getActiveCatalog(buildEnv);
    const requestedSlug = extractRequestedSlug(req);

    let seoBlocks;

    if (requestedSlug) {
      const matchedProduct = displayProducts.find(
        (p) => (p.slug || '').toLowerCase() === requestedSlug
      );

      if (!matchedProduct) {
        res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        res.writeHead(302, { Location: '/#catalogo' });
        res.end();
        return;
      }

      seoBlocks = buildProductSeoBlocks({
        product: matchedProduct,
        products,
        displayProducts,
        stats,
      });
    } else {
      const pathname = (req.url || '/').split('?')[0];
      if (pathname !== '/' && pathname !== '/index.html') {
        res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        res.writeHead(302, { Location: '/' });
        res.end();
        return;
      }

      seoBlocks = buildHomeSeoBlocks({ products, displayProducts, stats });
    }

    const renderedHtml = shellHtml
      .replace(/<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/, seoBlocks.headHtml)
      .replace(/<!-- SEO_NOSCRIPT_START -->[\s\S]*?<!-- SEO_NOSCRIPT_END -->/, seoBlocks.noscriptHtml);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=86400');
    res.status(200).send(renderedHtml);
  } catch (error) {
    console.error('Error en SSR /api/render:', error);
    res.status(500).send('Error cargando la tienda. Intenta nuevamente en unos segundos.');
  }
}

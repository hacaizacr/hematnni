import {
  SITE_URL,
  escapeXml,
  toAbsoluteImageUrl,
  getActiveCatalog,
} from './_catalog.js';

async function loadBuildEnv() {
  try {
    const generated = await import('./_generatedShell.js');
    return generated?.BUILD_ENV || {};
  } catch {
    return {};
  }
}

export default async function handler(_req, res) {
  const buildEnv = await loadBuildEnv();
  const { displayProducts, stats } = await getActiveCatalog(buildEnv);

  const homeImagesXml = displayProducts
    .filter((p) => Boolean(p.image))
    .slice(0, 20)
    .map(
      (p) => `
    <image:image>
      <image:loc>${escapeXml(toAbsoluteImageUrl(p.image))}</image:loc>
      <image:title>${escapeXml(`Vape ${p.name}${p.puffs ? ` ${p.puffs}` : ''} en Quito - Hematnni`)}</image:title>
    </image:image>`
    )
    .join('');

  const productUrlsXml = displayProducts
    .map((p) => {
      const lastmod = p.updatedAt
        ? new Date(p.updatedAt).toISOString().slice(0, 10)
        : stats.lastModifiedDate;
      const loc = `${SITE_URL}/vapes/${encodeURIComponent(p.slug)}`;
      const imgXml = p.image
        ? `
    <image:image>
      <image:loc>${escapeXml(toAbsoluteImageUrl(p.image))}</image:loc>
      <image:title>${escapeXml(`Vape ${p.name}${p.puffs ? ` (${p.puffs})` : ''} Original en Quito`)}</image:title>
    </image:image>`
        : '';

      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imgXml}
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${escapeXml(stats.lastModifiedDate)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>${homeImagesXml}
  </url>
${productUrlsXml}
</urlset>
`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).send(xml);
}

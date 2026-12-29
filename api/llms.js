import { SITE_URL, getActiveCatalog } from './_catalog.js';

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

  const productLines = displayProducts
    .map((p) => {
      const tiers = [
        p.priceTier10 != null ? `10+: $${Number(p.priceTier10).toFixed(2)}` : null,
        p.priceTier30 != null ? `30+: $${Number(p.priceTier30).toFixed(2)}` : null,
        p.priceTier50 != null ? `50+: $${Number(p.priceTier50).toFixed(2)}` : null,
      ]
        .filter(Boolean)
        .join(', ');

      const modularNote =
        p.type === 'Modular (Base)'
          ? ` | Recarga/Esencia: $${Number(p.essencePrice || 8).toFixed(2)}`
          : '';

      const stockLabel = p.isEquipoDisponible ? 'En stock' : 'Agotado';

      return `- [${p.name}${p.puffs ? ` (${p.puffs})` : ''}](${SITE_URL}/vapes/${encodeURIComponent(p.slug)}): $${Number(p.price).toFixed(2)} USD${tiers ? ` (Mayoreo ${tiers})` : ''}${modularNote} — ${stockLabel}. ${p.shortDescription || p.description}`;
    })
    .join('\n');

  const content = `# Hematnni

> Tienda online de vapes originales, vapers desechables y dispositivos modulares en Quito, Ecuador. Venta unitaria (desde $${stats.minPriceLabel} hasta $${stats.maxPriceLabel} USD) y al por mayor (10+, 30+ y 50+ unidades) con delivery el mismo día en Quito y envíos nacionales vía Servientrega. Solo para mayores de 18 años.

## Información principal
- Sitio web oficial: ${SITE_URL}/
- Pedidos y atención (WhatsApp): https://wa.me/593999227426 (+593 99 922 7426)
- Instagram oficial: https://www.instagram.com/hematnni_vapers/ (@hematnni_vapers)
- Horario de atención: Lunes a Domingo, de 09:00 a 22:00 (hora de Ecuador).
- Cobertura en Quito (entrega el mismo día): Zona Norte (Quicentro, La Carolina, Iñaquito, El Condado, Calderón), Zona Centro-Sur (Quitumbe, El Recreo, Villaflora, Chillogallo, Guamaní) y Valles (Cumbayá, Tumbaco, Valle de los Chillos, San Rafael, Conocoto).
- Envíos nacionales: Todas las provincias del Ecuador mediante Servientrega.
- Métodos de pago: Efectivo contra entrega en Quito y transferencias bancarias (Banco del Pichincha y Banco de Guayaquil).
- Garantía: Equipos 100% originales sellados de fábrica con código QR de verificación y garantía por defectos de fábrica.

## Catálogo activo en tiempo real (actualizado el ${stats.lastModifiedDate})
${productLines}

## Secciones principales
- [Catálogo completo](${SITE_URL}/#catalogo)
- [Precios mayoristas B2B (10+, 30+ y 50+ unidades)](${SITE_URL}/#mayorista)
- [Zonas de cobertura y envíos](${SITE_URL}/#envios)
- [Preguntas frecuentes](${SITE_URL}/#faq)

## Aviso legal
Este producto contiene nicotina. Prohibida su venta y distribución a menores de 18 años.
`;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).send(content);
}

export function getCatalogStats(products = []) {
  const displayProducts = (products || []).filter(
    (p) => p.type !== 'Repuesto' && p.isActive !== false
  );

  const prices = displayProducts
    .map((p) => Number(p.price))
    .filter((n) => Number.isFinite(n) && n > 0);

  const minPrice = prices.length > 0 ? Math.min(...prices) : 7;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 21;

  let maxPuffsNum = 40000;
  for (const p of displayProducts) {
    const digits = Number(String(p.puffs || '').replace(/[^0-9]/g, ''));
    if (Number.isFinite(digits) && digits > maxPuffsNum) {
      maxPuffsNum = digits;
    }
  }

  const formatShort = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  return {
    minPrice,
    maxPrice,
    minPriceLabel: formatShort(minPrice),
    maxPriceLabel: formatShort(maxPrice),
    minPriceFixed: minPrice.toFixed(2),
    maxPriceFixed: maxPrice.toFixed(2),
    maxPuffsFormatted: maxPuffsNum.toLocaleString('en-US'),
  };
}

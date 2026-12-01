/**
 * Posisi harga acuan di dalam rentang harga, sebagai offset gradient SVG
 * vertikal: 0 = tepi atas (harga tertinggi), 1 = tepi bawah (terendah).
 * `isFlat` = semua harga sama (gradient objectBoundingBox tidak tergambar).
 */
export function getBaselineSplit(prices: number[], basePrice: number) {
  const max = Math.max(...prices, basePrice);
  const min = Math.min(...prices, basePrice);
  const isFlat = max === min;
  return { offset: isFlat ? 1 : (max - basePrice) / (max - min), isFlat };
}

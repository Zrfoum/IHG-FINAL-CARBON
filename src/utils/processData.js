// ================================================================
// Process raw facility-level CSV rows into the aggregated
// dashboard DATA structure with best/baseline scenario support
// ================================================================

const RATED_TIERS = ['Leader', 'Achiever', 'Starter'];

// Category display labels
const CAT_LABELS = {
  'Fixtures & Equipment': 'Fixtures & Equipment',
  'Carpet': 'Carpet',
  'Vinyl Flooring': 'Vinyl Flooring',
  'Paint': 'Paint',
  'Casegoods': 'Casegoods',
  'Lighting': 'Lighting',
  'Bedding': 'Bedding',
  'Artwork': 'Artwork',
  'Softgoods': 'Softgoods',
  'Window Treatments': 'Window Treatments',
  'Tile': 'Tile',
  'Base': 'Base',
  'Corner Guard': 'Corner Guard',
  'Transition': 'Transition',
  'Plastic Laminate': 'Plastic Laminate',
  'Soild Surface': 'Solid Surface',
};

export function processRawData(rows) {
  // Step 1: Group by SKU + Vendor (unique product-vendor pairs)
  const skuVendorMap = {};
  for (const row of rows) {
    const key = `${row.SKU}|${row.VENDOR}`;
    if (!skuVendorMap[key]) {
      skuVendorMap[key] = {
        sku: row.SKU,
        name: row.PRODUCT_NAME,
        vendor: row.VENDOR,
        category: row.CATEGORY,
        qty: Number(row.QUANTITY) || 1,
        msapRating: row.MSAP_RATING || 'Not Rated',
        totalArea: Number(row.TOTAL_AREA) || 0,
        a3Avg: Number(row.A3_MANUFACTURING_WEIGHTED_AVG) || 0,
        a4Avg: Number(row.A4_DISTRIBUTION_WEIGHTED_AVG) || 0,
        hasMixedUom: (row.NOTES || '').includes('Mixed UOM'),
        hasData: row.FACILITY !== 'NO DATA' && !!row.FACILITY,
        facilities: [],
      };
    }
    if (row.FACILITY && row.FACILITY !== 'NO DATA') {
      skuVendorMap[key].facilities.push(row);
    }
  }

  const skuVendors = Object.values(skuVendorMap);

  // Step 2: Group by category
  const categories = {};
  for (const sv of skuVendors) {
    const cat = sv.category;
    if (!categories[cat]) {
      categories[cat] = { skuVendors: [], vendors: new Map() };
    }
    categories[cat].skuVendors.push(sv);
    if (!categories[cat].vendors.has(sv.vendor)) {
      categories[cat].vendors.set(sv.vendor, {
        vendor: sv.vendor,
        msapRating: sv.msapRating,
        isRated: RATED_TIERS.includes(sv.msapRating),
        hasData: false,
        totalA3: 0,
        totalA4: 0,
        total: 0,
        products: 0,
        hasMixedUom: false,
      });
    }
    const vInfo = categories[cat].vendors.get(sv.vendor);
    if (sv.hasData) {
      vInfo.hasData = true;
      const a3 = sv.a3Avg * sv.qty;
      const a4 = sv.a4Avg * sv.qty;
      vInfo.totalA3 += a3;
      vInfo.totalA4 += a4;
      vInfo.total += a3 + a4;
      vInfo.products += 1;
      if (sv.hasMixedUom) vInfo.hasMixedUom = true;
    }
  }

  // Step 3: For each category, determine best and baseline vendors
  const catData = {};
  for (const [cat, info] of Object.entries(categories)) {
    const allVendors = Array.from(info.vendors.values());
    const ratedWithData = allVendors.filter((v) => v.isRated && v.hasData);
    const ratedNoData = allVendors.filter((v) => v.isRated && !v.hasData).map((v) => v.vendor);
    const notRated = allVendors.filter((v) => !v.isRated).map((v) => v.vendor);

    // Unique SKUs
    const uniqueSkus = new Set(info.skuVendors.map((sv) => sv.sku));
    const skusWithData = new Set(info.skuVendors.filter((sv) => sv.hasData).map((sv) => sv.sku));
    const totalArea = info.skuVendors.reduce((s, sv) => s + sv.totalArea, 0);
    // Deduplicate area by SKU (same SKU from multiple vendors shouldn't double-count)
    const areaBySkuMap = {};
    for (const sv of info.skuVendors) {
      if (!areaBySkuMap[sv.sku]) areaBySkuMap[sv.sku] = sv.totalArea;
    }
    const catArea = Object.values(areaBySkuMap).reduce((s, a) => s + a, 0);

    let bestVendor = null;
    let baselineVendor = null;

    if (ratedWithData.length > 0) {
      // Sort by total emissions (ascending) — lowest = best
      const sorted = ratedWithData.slice().sort((a, b) => a.total - b.total);
      bestVendor = sorted[0];
      baselineVendor = sorted.length > 1 ? sorted[sorted.length - 1] : null;
    }

    // Build product list
    const products = [];
    for (const sku of uniqueSkus) {
      const svForSku = info.skuVendors.filter((sv) => sv.sku === sku);
      const prod = {
        name: svForSku[0].name,
        qty: svForSku[0].qty,
        sku,
        hasChoice: svForSku.length > 1,
        best: null,
        baseline: null,
      };

      // Find best and baseline vendor for this product
      for (const sv of svForSku) {
        if (!sv.hasData) continue;
        const entry = {
          vendor: sv.vendor,
          a3: sv.a3Avg * sv.qty,
          a4: sv.a4Avg * sv.qty,
          total: (sv.a3Avg + sv.a4Avg) * sv.qty,
          hasMixedUom: sv.hasMixedUom,
        };
        if (bestVendor && sv.vendor === bestVendor.vendor) prod.best = entry;
        if (baselineVendor && sv.vendor === baselineVendor.vendor) prod.baseline = entry;
        // If no best/baseline assigned yet, use first available
        if (!prod.best && sv.hasData) prod.best = entry;
      }
      if (!prod.baseline && prod.best) {
        prod.baseline = { vendor: 'N/A', a3: 0, a4: 0, total: 0 };
      }
      products.push(prod);
    }

    // EPD count placeholder (would come from EPD data)
    const epdCount = 0;

    catData[cat] = {
      products_with_data: skusWithData.size,
      total_products: uniqueSkus.size,
      best: bestVendor
        ? {
            total: round(bestVendor.total),
            a3: round(bestVendor.totalA3),
            a4: round(bestVendor.totalA4),
            vendor: bestVendor.vendor,
            has_mixed_uom: bestVendor.hasMixedUom,
          }
        : null,
      baseline: baselineVendor
        ? {
            total: round(baselineVendor.total),
            a3: round(baselineVendor.totalA3),
            a4: round(baselineVendor.totalA4),
            vendor: baselineVendor.vendor,
            has_mixed_uom: baselineVendor.hasMixedUom,
          }
        : bestVendor
          ? {
              total: 0,
              a3: 0,
              a4: 0,
              vendor: 'Not Rated alternatives',
              is_zero_baseline: true,
              effective_total: round(bestVendor.total),
            }
          : null,
      has_choice: ratedWithData.length > 1,
      area: round(catArea),
      rated_no_data: ratedNoData,
      not_rated: notRated,
      products,
      epd_count: epdCount,
      vendor_details: Object.fromEntries(
        allVendors.map((v) => [
          v.vendor,
          {
            is_rated: v.isRated,
            msap_rating: v.msapRating,
            has_data: v.hasData,
            total: round(v.total),
            a3: round(v.totalA3),
            a4: round(v.totalA4),
            products: v.products,
            has_mixed_uom: v.hasMixedUom,
          },
        ])
      ),
    };
  }

  // Step 4: Room-level totals
  let bestTotal = 0, bestA3 = 0, bestA4 = 0;
  let baseTotal = 0, baseA3 = 0, baseA4 = 0;
  let totalAreaRoom = 0, areaWithData = 0;
  let productsWithData = 0, totalProducts = 0;

  for (const [, cd] of Object.entries(catData)) {
    totalProducts += cd.total_products;
    productsWithData += cd.products_with_data;

    // Deduplicate area contribution
    totalAreaRoom += cd.area;
    if (cd.products_with_data > 0) areaWithData += cd.area;

    if (cd.best) {
      bestTotal += cd.best.total;
      bestA3 += cd.best.a3;
      bestA4 += cd.best.a4;
    }
    if (cd.baseline) {
      if (cd.baseline.is_zero_baseline) {
        // Use best as effective for room total
        baseTotal += cd.baseline.effective_total || 0;
        baseA3 += cd.best ? cd.best.a3 : 0;
        baseA4 += cd.best ? cd.best.a4 : 0;
      } else {
        baseTotal += cd.baseline.total;
        baseA3 += cd.baseline.a3;
        baseA4 += cd.baseline.a4;
      }
    }
  }

  const reductionPct = baseTotal > 0 ? round(((baseTotal - bestTotal) / baseTotal) * 100) : 0;

  return {
    room: {
      best: { total: round(bestTotal), a3: round(bestA3), a4: round(bestA4) },
      baseline: { total: round(baseTotal), a3: round(baseA3), a4: round(baseA4) },
      reduction_pct: reductionPct,
      coverage: { with_data: productsWithData, total: totalProducts },
      total_area: round(totalAreaRoom),
      area_with_data: round(areaWithData),
      area_coverage_pct: totalAreaRoom > 0 ? round((areaWithData / totalAreaRoom) * 100) : 0,
    },
    categories: catData,
    _meta: {
      fetchedAt: new Date().toISOString(),
      rowCount: rows.length,
    },
  };
}

function round(n, d = 2) {
  return Math.round(n * 10 ** d) / 10 ** d;
}

export function catLabel(cat) {
  return CAT_LABELS[cat] || cat;
}

export function fmt(n) {
  if (n == null || isNaN(n)) return '——';
  if (Math.abs(n) >= 100) return n.toFixed(0);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  return n.toFixed(2);
}

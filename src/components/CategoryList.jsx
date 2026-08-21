import { useState } from 'react';
import { catLabel, fmt } from '../utils/processData';

export default function CategoryList({ data, scenario }) {
  const sc = scenario;
  const cats = data.categories;

  // Sort categories by total emissions (descending), using best as reference
  const sortedCats = Object.entries(cats).sort(([, a], [, b]) => {
    const aT = a.best ? a.best.total : 0;
    const bT = b.best ? b.best.total : 0;
    return bT - aT;
  });

  return (
    <div className="category-list">
      {sortedCats.map(([cat, catData], idx) => (
        <CategoryRow key={cat} cat={cat} catData={catData} idx={idx} sc={sc} roomTotal={data.room[sc].total} />
      ))}
    </div>
  );
}

function CategoryRow({ cat, catData, idx, sc, roomTotal }) {
  const [expanded, setExpanded] = useState(false);
  const source = catData[sc] || catData.best;
  const hasAnyData = catData.best && catData.best.total > 0;
  const displayTotal = source ? source.total : 0;
  const isZeroBaseline = sc === 'baseline' && source && source.is_zero_baseline;

  // Bar widths
  const maxBar = roomTotal > 0 ? roomTotal : 1;
  const a3Pct = source ? (source.a3 / maxBar) * 100 : 0;
  const a4Pct = source ? (source.a4 / maxBar) * 100 : 0;
  const pct = displayTotal > 0 && roomTotal > 0 ? ((displayTotal / roomTotal) * 100).toFixed(1) : '';

  let displayVal;
  if (!hasAnyData) displayVal = 'No data';
  else if (isZeroBaseline) displayVal = '——';
  else displayVal = displayTotal > 0 ? `${fmt(displayTotal)} kg` : '0 kg';

  return (
    <div className={`cat-row ${expanded ? 'expanded' : ''}`}>
      <div className="cat-header" onClick={() => setExpanded(!expanded)}>
        <div className="cat-num">{idx + 1}</div>
        <div className="cat-name-area">
          <div className="cat-name">{catLabel(cat)}</div>
          <div className="cat-area">{catData.area > 0 ? `${catData.area} SF` : ''}</div>
          {catData.epd_count > 0 && (
            <div className="epd-badge">☑ {catData.epd_count} EPD{catData.epd_count > 1 ? 's' : ''}</div>
          )}
        </div>
        <div className="cat-bar-wrap">
          <div className="cat-bar-a3" style={{ width: `${a3Pct}%` }} />
          <div className="cat-bar-a4" style={{ width: `${a4Pct}%` }} />
        </div>
        <span className="cat-val">{displayVal}</span>
        <span className="cat-pct">{pct ? `${pct}%` : ''}</span>
        <span className="cat-chevron">▶</span>
      </div>
      {expanded && (
        <div className="cat-detail">
          <CategoryDetail catData={catData} sc={sc} />
        </div>
      )}
    </div>
  );
}

function CategoryDetail({ catData, sc }) {
  const bestD = catData.best;
  const baseD = catData.baseline;
  const hasAnyData = bestD && bestD.total > 0;

  if (!hasAnyData) {
    return (
      <div className="detail-empty">
        <p>No factory data available ({catData.total_products} product{catData.total_products > 1 ? 's' : ''})</p>
        <VendorStatus ratedNoData={catData.rated_no_data} notRated={catData.not_rated} />
      </div>
    );
  }

  const maxVal = Math.max(bestD?.total || 0, baseD?.total || 0, 0.001);

  return (
    <div>
      {/* Vendor comparison bars */}
      {bestD && (
        <VendorBar data={bestD} maxVal={maxVal} tag="Best" tagClass="best-tag" />
      )}
      {baseD && !baseD.is_zero_baseline && (
        <VendorBar data={baseD} maxVal={maxVal} tag="Baseline" tagClass="worst-tag" />
      )}
      {baseD?.is_zero_baseline && (
        <div className="zero-baseline-note">
          Baseline = —— : only one rated supplier has data. Best value used for room total.
        </div>
      )}

      {catData.products_with_data < catData.total_products && (
        <div className="coverage-note">
          {catData.products_with_data} of {catData.total_products} products with data
        </div>
      )}

      <VendorStatus ratedNoData={catData.rated_no_data} notRated={catData.not_rated} />

      {/* Top products */}
      <TopProducts products={catData.products} sc={sc} />
    </div>
  );
}

function VendorBar({ data, maxVal, tag, tagClass }) {
  const a3w = (data.a3 / maxVal) * 100;
  const a4w = (data.a4 / maxVal) * 100;
  return (
    <div className={`vendor-bar-row ${tagClass === 'best-tag' ? 'best-vendor' : ''}`}>
      <span className="vendor-name">
        {data.vendor}
        <span className={`vendor-tag ${tagClass}`}>{tag}</span>
        {data.has_mixed_uom && <span className="uom-warn" title="Mixed UOM data">!</span>}
      </span>
      <div className="vendor-bar-track">
        <div className="vendor-bar-a3" style={{ width: `${a3w}%` }} />
        <div className="vendor-bar-a4" style={{ width: `${a4w}%` }} />
      </div>
      <span className="vendor-bar-val">
        {data.total > 0 ? `${fmt(data.total)} kg` : '——'}
      </span>
    </div>
  );
}

function VendorStatus({ ratedNoData, notRated }) {
  if ((!ratedNoData || ratedNoData.length === 0) && (!notRated || notRated.length === 0)) return null;
  return (
    <div className="vendor-status-section">
      {ratedNoData?.length > 0 && (
        <>
          <div className="vendor-status-title">Rated — No Factory Data</div>
          {ratedNoData.map((v) => (
            <span key={v} className="vendor-pill rated-no-data">{v}</span>
          ))}
        </>
      )}
      {notRated?.length > 0 && (
        <>
          <div className="vendor-status-title" style={{ marginTop: 6 }}>Not Rated</div>
          {notRated.map((v) => (
            <span key={v} className="vendor-pill not-rated">{v}</span>
          ))}
        </>
      )}
    </div>
  );
}

function TopProducts({ products, sc }) {
  const valid = products.filter((p) => p.best || p.baseline);
  const sorted = valid
    .slice()
    .sort((a, b) => {
      const aT = a[sc]?.total || a.best?.total || 0;
      const bT = b[sc]?.total || b.best?.total || 0;
      return bT - aT;
    })
    .filter((p) => {
      const v = p[sc] || p.best;
      return v && v.total > 0;
    });

  const top = sorted.slice(0, 3);
  const remaining = sorted.length - top.length;

  if (top.length === 0) return null;

  return (
    <div className="prod-section">
      <div className="prod-title">
        Top Products {remaining > 0 ? `(${top.length} of ${sorted.length})` : ''}
      </div>
      {top.map((prod) => {
        const v = (prod[sc]?.total > 0 ? prod[sc] : prod.best) || prod.best;
        if (!v || v.total === 0) return null;
        const maxV = v.total || 0.001;
        const a3w = (v.a3 / maxV) * 100;
        const a4w = (v.a4 / maxV) * 100;
        return (
          <div key={prod.sku} className="prod-row">
            <div className="prod-name">
              {prod.name} <span className="prod-qty">× {prod.qty}</span>
            </div>
            <div className="vendor-bar-row">
              <span className="vendor-name">{v.vendor}</span>
              <div className="vendor-bar-track">
                <div className="vendor-bar-a3" style={{ width: `${a3w}%` }} />
                <div className="vendor-bar-a4" style={{ width: `${a4w}%` }} />
              </div>
              <span className="vendor-bar-val">{fmt(v.total)} kg</span>
            </div>
          </div>
        );
      })}
      {remaining > 0 && (
        <div className="no-mfg-note">+ {remaining} more product{remaining > 1 ? 's' : ''}</div>
      )}
    </div>
  );
}

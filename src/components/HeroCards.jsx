import { fmt } from '../utils/processData';

export default function HeroCards({ data, scenario }) {
  const best = data.room.best;
  const base = data.room.baseline;
  const pct = data.room.reduction_pct;

  return (
    <div className="hero">
      <HeroCard
        label="Best Rated"
        type="best"
        active={scenario === 'best'}
        total={best.total}
        a3={best.a3}
        a4={best.a4}
        badge={pct > 0 ? `▼ ${pct}% vs baseline` : null}
      />
      <HeroCard
        label="Baseline"
        type="baseline"
        active={scenario === 'baseline'}
        total={base.total}
        a3={base.a3}
        a4={base.a4}
      />
    </div>
  );
}

function HeroCard({ label, type, active, total, a3, a4, badge }) {
  const a3Pct = total > 0 ? (a3 / total) * 100 : 50;
  const a4Pct = total > 0 ? (a4 / total) * 100 : 50;

  return (
    <div className={`hero-card ${type} ${active ? 'active' : ''}`}>
      {badge && <div className="reduction-badge">{badge}</div>}
      <div className="scenario-label">{label}</div>
      <div className="hero-number">{fmt(total)}</div>
      <div className="hero-unit">kg CO₂e per guest room</div>
      <div className="hero-split">
        <div className="hero-split-item mfg">
          <div className="split-val">{fmt(a3)}</div>
          <div className="split-label">A3 Manufacturing</div>
        </div>
        <div className="hero-split-item dist">
          <div className="split-val">{fmt(a4)}</div>
          <div className="split-label">A4 Distribution</div>
        </div>
      </div>
      <div className="hero-bar">
        <div className="bar-a3" style={{ flex: a3Pct }} />
        <div className="bar-a4" style={{ flex: a4Pct }} />
      </div>
    </div>
  );
}

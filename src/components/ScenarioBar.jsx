export default function ScenarioBar({ scenario, setScenario, data }) {
  const pct = data.room.reduction_pct;
  return (
    <div className="scenario-bar">
      <span className="label">Scenario</span>
      <div className="toggle-group">
        <button
          className={`toggle-btn ${scenario === 'best' ? 'active-best' : ''}`}
          onClick={() => setScenario('best')}
        >
          Best Rated
        </button>
        <button
          className={`toggle-btn ${scenario === 'baseline' ? 'active-baseline' : ''}`}
          onClick={() => setScenario('baseline')}
        >
          Baseline
        </button>
      </div>
      <span className="scenario-desc">
        {scenario === 'best'
          ? `Lowest-emission rated vendor per category (${pct}% reduction)`
          : 'Highest-emission rated vendor per category'}
      </span>
    </div>
  );
}

import { useState } from 'react';
import { useSheetData } from './hooks/useSheetData';
import { PROJECT } from './config';
import Header from './components/Header';
import HeroCards from './components/HeroCards';
import ScenarioBar from './components/ScenarioBar';
import CategoryList from './components/CategoryList';
import Loading from './components/Loading';

export default function App() {
  const { data, loading, error, lastUpdated, refetch } = useSheetData();
  const [scenario, setScenario] = useState('best');

  if (loading) return <Loading />;
  if (error) return <div className="error-screen">
    <h2>Could not load data</h2>
    <p>{error}</p>
    <button onClick={refetch}>Retry</button>
  </div>;
  if (!data) return null;

  return (
    <div className="page">
      <Header project={PROJECT} lastUpdated={lastUpdated} />
      <ScenarioBar scenario={scenario} setScenario={setScenario} data={data} />
      <HeroCards data={data} scenario={scenario} />
      <div className="context-bar">
        <span>
          {data.room.coverage.with_data} of {data.room.coverage.total} products with factory data
          &nbsp;·&nbsp;
          {data.room.area_coverage_pct}% of area covered
          &nbsp;·&nbsp;
          {data._meta.rowCount} facility records
        </span>
      </div>
      <div className="legend-row">
        <span><span className="legend-dot" style={{ background: 'var(--a3-mfg)' }} /> A3 Manufacturing</span>
        <span><span className="legend-dot" style={{ background: 'var(--a4-dist)' }} /> A4 Distribution</span>
      </div>
      <CategoryList data={data} scenario={scenario} />
    </div>
  );
}

export default function Header({ project, lastUpdated }) {
  return (
    <header className="header">
      <div className="header-left">
        <h1>{project.name}</h1>
        <div className="sub">{project.destination} · {project.standard} · {project.version}</div>
      </div>
      <div className="header-right">
        <div className="mc-badge">
          <img src="https://mindclick.com/wp-content/uploads/2023/02/mindclick-logo.png" alt="MindClick" width="112" />
        </div>
        <div>
          {lastUpdated && `Updated ${lastUpdated.toLocaleString()}`}
          <br />Live data from Google Sheets
        </div>
      </div>
    </header>
  );
}

import { AssistantWidget } from './features/assistant/AssistantWidget';

const NAV = ['Overview', 'Body Map', 'Health Timeline', 'Follow-Ups', 'Preventive Care', 'Reports', 'Settings'];

/** Temporary app shell so the team can plug features in; demo data is fictional. */
export function App() {
  return (
    <div className="shell">
      <aside className="shell__nav">
        <div className="brand">SIGNAL</div>
        <nav>
          {NAV.map((item, i) => (
            <a key={item} href="#" className={i === 0 ? 'active' : ''}>{item}</a>
          ))}
        </nav>
      </aside>
      <main className="shell__main">
        <p className="eyebrow">Overview · fictional demo data</p>
        <h1>Good morning, Alex</h1>
        <p className="lead">Your body map, observations and follow-ups will live here.</p>
        <div className="stats">
          <div><span>Active observations</span><strong>3</strong></div>
          <div><span>Follow-ups completed</span><strong>8/10</strong></div>
          <div><span>Average sleep quality</span><strong>4/5</strong></div>
        </div>
      </main>
      <AssistantWidget />
    </div>
  );
}

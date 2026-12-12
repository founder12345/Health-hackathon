import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AssistantWidget } from './features/assistant/AssistantWidget';
import { BodyMap } from './features/body-map/BodyMap';
import './styles.css';
import './share.css';

/** Share page: interactive 3D body map + Élias in the corner. */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main className="share">
      <header className="share__head">
        <span className="share__brand">SIGNAL</span>
        <span className="share__tag">Prototype · not a medical device</span>
      </header>
      <BodyMap />
    </main>
    <AssistantWidget />
  </StrictMode>,
);

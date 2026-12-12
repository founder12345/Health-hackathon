import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AssistantWidget } from './features/assistant/AssistantWidget';
import './styles.css';

/** Standalone share page: only Élias, chat open on arrival. */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AssistantWidget defaultOpen />
  </StrictMode>,
);

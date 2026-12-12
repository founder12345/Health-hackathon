import { useEffect, useRef, useState } from 'react';
import type { BodyViewerHandle } from './bodyScene';
import { PAIRED, REGIONS, REGION_ORDER, selectionLabel, type Selection } from './regions';
import { askEliasAbout } from '../assistant/bridge';
import './body-map.css';

/** 3D body map: tap where it hurts, the area turns soft red and its pain types appear. */
// ?v= busts browsers that cached an older model; bump it whenever a .glb changes
const MODELS = { male: '/models/body.glb?v=3', female: '/models/body-female.glb?v=3' } as const;
type ModelKey = keyof typeof MODELS;

export function BodyMap() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<BodyViewerHandle | null>(null);
  const panel = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [hover, setHover] = useState<Selection | null>(null);
  const [view, setView] = useState<'front' | 'back'>('front');
  const [picked, setPicked] = useState<string[]>([]);
  const [model, setModel] = useState<ModelKey>('male');
  const selRef = useRef<Selection | null>(null);
  const viewRef = useRef<'front' | 'back'>('front');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    const debugRegions = new URLSearchParams(location.search).has('regions');
    import('./bodyScene')
      .then(({ createBodyViewer }) => {
        if (cancelled || !host.current) return;
        viewer.current = createBodyViewer(host.current, {
          debugRegions,
          modelUrl: MODELS[model],
          initialView: viewRef.current,
          onReady: () => {
            setStatus('ready');
            viewer.current?.select(selRef.current);
          },
          onError: () => setStatus('error'),
          onSelect: (sel) => {
            choose(sel);
            // on phones the panel sits under the body: bring the pain types into view
            if (sel && window.innerWidth < 900) {
              setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
            }
          },
          onHover: setHover,
        });
      })
      .catch(() => setStatus('error'));
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [model]);

  function choose(sel: Selection | null) {
    selRef.current = sel;
    setSelection(sel);
    setPicked([]);
    viewer.current?.select(sel);
  }

  function switchView(v: 'front' | 'back') {
    viewRef.current = v;
    setView(v);
    viewer.current?.setView(v);
  }

  const region = selection ? REGIONS[selection.key] : null;
  const togglePain = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function ask() {
    if (!selection || !region) return;
    const kinds = region.painTypes.filter((p) => picked.includes(p.id)).map((p) => p.label.toLowerCase());
    const where = selectionLabel(selection).toLowerCase();
    askEliasAbout(kinds.length ? `I have ${kinds.join(' and ')} in my ${where}. What should I note?` : `I have discomfort in my ${where}. What should I note?`);
  }

  return (
    <section className="bm" aria-label="Interactive body map">
      <div className="bm-stage">
        <div ref={host} className="bm-canvas" />
        {status !== 'ready' && (
          <div className="bm-status" role="status">
            {status === 'loading' ? 'Loading the body model…' : '3D is unavailable on this device — use the list below.'}
          </div>
        )}
        <div className="bm-toolbar bm-toolbar--right" role="group" aria-label="Body">
          <button className={model === 'male' ? 'on' : ''} aria-pressed={model === 'male'} onClick={() => setModel('male')}>Male</button>
          <button className={model === 'female' ? 'on' : ''} aria-pressed={model === 'female'} onClick={() => setModel('female')}>Female</button>
        </div>
        <div className="bm-toolbar" role="group" aria-label="View">
          <button className={view === 'front' ? 'on' : ''} onClick={() => switchView('front')}>Front</button>
          <button className={view === 'back' ? 'on' : ''} onClick={() => switchView('back')}>Back</button>
        </div>
        <p className="bm-hint">
          {hover ? selectionLabel(hover) : 'Drag to turn · tap where it hurts'}
        </p>
      </div>

      <aside ref={panel} className="bm-panel" aria-live="polite">
        {!region || !selection ? (
          <div className="bm-empty">
            <p className="bm-eyebrow">Body map</p>
            <h2>Where do you feel it?</h2>
            <p>Tap the area on the body. You’ll see the kinds of discomfort people often describe there, to help you put words on what you feel.</p>
          </div>
        ) : (
          <div className="bm-detail">
            <div className="bm-detail__head">
              <div>
                <p className="bm-eyebrow">Selected area</p>
                <h2>{selectionLabel(selection)}</h2>
              </div>
              <button className="bm-clear" onClick={() => choose(null)} aria-label="Clear selection">
                <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </button>
            </div>
            {region.urgent && <p className="bm-urgent">{region.urgent}</p>}
            <p className="bm-question">What does it feel like?</p>
            <ul className="bm-types">
              {region.painTypes.map((p) => (
                <li key={p.id}>
                  <button className={picked.includes(p.id) ? 'on' : ''} aria-pressed={picked.includes(p.id)} onClick={() => togglePain(p.id)}>
                    <strong>{p.label}</strong>
                    <span>{p.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="bm-ask" onClick={ask}>Ask Élias about this</button>
            <p className="bm-note">These words help you describe what you feel. They are not a diagnosis.</p>
          </div>
        )}

        <details className="bm-list">
          <summary>Choose from a list instead</summary>
          <div>
            {REGION_ORDER.flatMap<Selection>((k) =>
              PAIRED.has(k) ? [{ key: k, side: 'left' }, { key: k, side: 'right' }] : [{ key: k, side: 'center' }],
            ).map((s) => (
              <button key={`${s.key}-${s.side}`} onClick={() => {
                choose(s);
                const back = REGIONS[s.key].view === 'back';
                if (back !== (view === 'back') && REGIONS[s.key].view !== 'both') switchView(back ? 'back' : 'front');
              }}>
                {selectionLabel(s)}
              </button>
            ))}
          </div>
        </details>
      </aside>
    </section>
  );
}

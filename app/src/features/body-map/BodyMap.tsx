import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { BodyViewerHandle } from './bodyScene';
import { PAIRED, REGIONS, REGION_ORDER, type Selection } from './regions';
import {
  CATALOG_BY_ID, DEPTH, EXTENT, FREQUENCY, INTENSITY_FRAME, PROGRESSION, TEXT_ONLY_REGIONS,
  label, offeredSubregions, regionOptions,
  type Depth, type Extent, type Frequency, type IntensityFrame, type Laterality, type Progression,
} from './catalog';
import { EMERGENCY_CONTACTS, URGENT_NOTES } from './urgent';
import {
  describeForAssistant, locationLabel, newLocation, toObservation,
  type EpisodeDraft, type LocationDraft, type ObservationDraft,
} from './observation';
import { askEliasAbout } from '../assistant/bridge';
import './body-map.css';

/**
 * 3D body map: tap where it hurts, then describe it — sub-area, side, qualities, associated
 * signs. Several places can be added. Colour only marks the place being described: it never
 * means intensity, risk or urgency.
 */
// ?v= busts browsers that cached an older model; bump it whenever a .glb changes
const MODELS = { male: '/models/body.glb?v=4', female: '/models/body-female.glb?v=4' } as const;
type ModelKey = keyof typeof MODELS;

const SIDE_CHOICES: Laterality[] = ['left', 'right', 'bilateral', 'midline', 'unknown'];

export interface BodyMapProps {
  /** Called whenever the description changes: catalogue ids only, ready for the questionnaire / storage layer. */
  onChange?: (draft: ObservationDraft) => void;
}

export function BodyMap({ onChange }: BodyMapProps = {}) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<BodyViewerHandle | null>(null);
  const panel = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hover, setHover] = useState<Selection | null>(null);
  const [view, setView] = useState<'front' | 'back'>('front');
  const [model, setModel] = useState<ModelKey>('male');
  const [locations, setLocations] = useState<LocationDraft[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [episode, setEpisode] = useState<EpisodeDraft>({ triggers: [] });
  const viewRef = useRef<'front' | 'back'>('front');
  const stateRef = useRef({ locations, activeId });
  stateRef.current = { locations, activeId };

  const active = locations.find((l) => l.locationId === activeId) ?? null;

  /* ---------------------------------------------------------------- viewer */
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
            highlight(stateRef.current.locations.find((l) => l.locationId === stateRef.current.activeId) ?? null);
          },
          onError: () => setStatus('error'),
          onSelect: (sel, hint) => {
            if (!sel) { highlight(currentActive()); return; } // a tap beside the body keeps everything
            const laterality: Laterality = PAIRED.has(sel.key) ? (sel.side as Laterality) : hint?.lateral ?? 'unknown';
            placeFromMesh(sel, laterality);
            // on phones the panel sits under the body: bring the description into view
            if (window.innerWidth < 900) setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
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

  useEffect(() => {
    onChange?.(toObservation(locations, episode, `${model}-v4`));
  }, [locations, episode, model, onChange]);

  const currentActive = () => stateRef.current.locations.find((l) => l.locationId === stateRef.current.activeId) ?? null;

  function highlight(l: LocationDraft | null) {
    if (!l || !CATALOG_BY_ID[l.regionId]?.meshRegion) { viewer.current?.select(null); return; }
    viewer.current?.select({ key: l.regionId, side: l.meshSide ?? 'center' });
  }

  /* ---------------------------------------------------------------- places */
  function activate(l: LocationDraft | null) {
    setActiveId(l?.locationId ?? null);
    highlight(l);
  }

  /** A tap on the model: reopen that place if it is already listed, otherwise add it. Never removes another place (use ×). */
  function placeFromMesh(sel: Selection, laterality: Laterality) {
    const { locations: list } = stateRef.current;
    const meshSide = PAIRED.has(sel.key) ? sel.side : 'center';
    const same = list.find((l) => l.regionId === sel.key && (l.meshSide ?? 'center') === meshSide && (meshSide !== 'center' || l.laterality === laterality));
    if (same) { activate(same); return; }
    const fresh = newLocation(sel.key, laterality, meshSide);
    setLocations([...list, fresh]);
    activate(fresh);
  }

  function addPlace(regionId: string, side: 'left' | 'right' | 'center') {
    const textOnly = TEXT_ONLY_REGIONS.includes(regionId);
    const laterality: Laterality = side !== 'center' ? side : textOnly ? 'not_applicable' : 'unknown';
    const { locations: list } = stateRef.current;
    const same = list.find((l) => l.regionId === regionId && (l.meshSide ?? 'center') === side);
    if (same) { activate(same); return; }
    const fresh = newLocation(regionId, laterality, textOnly ? undefined : side);
    setLocations([...list, fresh]);
    activate(fresh);
    const r = REGIONS[regionId];
    if (r && r.view !== 'both' && (r.view === 'back') !== (viewRef.current === 'back')) switchView(r.view === 'back' ? 'back' : 'front');
  }

  function removePlace(idToRemove: string) {
    const rest = locations.filter((l) => l.locationId !== idToRemove);
    setLocations(rest);
    if (activeId === idToRemove) activate(rest[rest.length - 1] ?? null);
  }

  function update(patch: Partial<LocationDraft>) {
    if (!active) return;
    setLocations((list) => list.map((l) => (l.locationId === active.locationId ? { ...l, ...patch } : l)));
  }

  function switchView(v: 'front' | 'back') {
    viewRef.current = v;
    setView(v);
    viewer.current?.setView(v);
  }

  const toggleIn = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  function ask() {
    if (!locations.length) return;
    askEliasAbout(describeForAssistant(locations, episode));
  }

  /* ---------------------------------------------------------------- render */
  const opts = active ? regionOptions(active.regionId) : null;
  const urgentRegions = [...new Set(locations.map((l) => l.regionId))].filter((r) => URGENT_NOTES[r]);
  const episodeContexts = [...new Set(locations.flatMap((l) => regionOptions(l.regionId).contexts))];
  const moreEpisodeContexts = ['rest', 'movement', 'activity', 'touch_or_pressure', 'night_or_morning', 'breathing_or_cough', 'meals', 'urination', 'bowel_movement', 'other', 'unknown']
    .filter((c) => !episodeContexts.includes(c));

  return (
    <section className="bm" aria-label="Interactive body map">
      <div className="bm-stage">
        <div ref={host} className="bm-canvas" aria-hidden={status !== 'ready'} />
        {status !== 'ready' && (
          <div className="bm-status" role="status">
            {status === 'loading' ? 'Loading the body model…' : '3D is unavailable on this device — choose the area from the list.'}
          </div>
        )}
        <div className="bm-toolbar bm-toolbar--right" role="group" aria-label="Body">
          <button className={model === 'male' ? 'on' : ''} aria-pressed={model === 'male'} onClick={() => setModel('male')}>Male</button>
          <button className={model === 'female' ? 'on' : ''} aria-pressed={model === 'female'} onClick={() => setModel('female')}>Female</button>
        </div>
        <div className="bm-toolbar" role="group" aria-label="Turn the body">
          <button className={view === 'front' ? 'on' : ''} aria-pressed={view === 'front'} onClick={() => switchView('front')}>Front</button>
          <button className={view === 'back' ? 'on' : ''} aria-pressed={view === 'back'} onClick={() => switchView('back')}>Back</button>
        </div>
        <p className="bm-hint">
          {hover ? label(hover.key) + (hover.side !== 'center' ? ` · ${hover.side}` : '') : 'Drag or use Front / Back to turn · tap where it hurts'}
        </p>
      </div>

      <aside ref={panel} className="bm-panel" aria-label="Describe what you feel">
        {locations.length > 0 && (
          <div className="bm-places">
            <p className="bm-eyebrow">Your places · {locations.length}</p>
            <ul>
              {locations.map((l) => (
                <li key={l.locationId} className={l.locationId === activeId ? 'on' : ''}>
                  <button className="bm-place" aria-pressed={l.locationId === activeId} onClick={() => activate(l)}>{locationLabel(l)}</button>
                  <button className="bm-place__x" aria-label={`Remove ${locationLabel(l)}`} onClick={() => removePlace(l.locationId)}>
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
                  </button>
                </li>
              ))}
              <li><button className="bm-place bm-place--add" onClick={() => activate(null)}>+ Add a place</button></li>
            </ul>
          </div>
        )}

        {!active ? (
          <div className="bm-empty" aria-live="polite">
            <p className="bm-eyebrow">Body map</p>
            <h2>{locations.length ? 'Another place?' : 'Where do you feel it?'}</h2>
            <p>Tap the area on the body, or choose it from the list. You can add several places, then describe each one in your own way.</p>
            <div className="bm-offbody">
              {TEXT_ONLY_REGIONS.map((id) => (
                <button key={id} onClick={() => addPlace(id, 'center')}>{label(id)}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="bm-detail" aria-live="polite">
            <div className="bm-detail__head">
              <div>
                <p className="bm-eyebrow">Describing</p>
                <h2>{locationLabel(active)}</h2>
              </div>
            </div>

            {URGENT_NOTES[active.regionId] && <p className="bm-urgent">{URGENT_NOTES[active.regionId]}</p>}

            {offeredSubregions(active.regionId).length > 0 && (
              <Field title="Where exactly?" optional>
                <Chips options={offeredSubregions(active.regionId)} value={active.subregionId ? [active.subregionId] : []}
                  onToggle={(v) => update({ subregionId: active.subregionId === v ? undefined : v })} />
              </Field>
            )}

            <Field title="Which side of your body?">
              <Chips
                options={TEXT_ONLY_REGIONS.includes(active.regionId) ? [...SIDE_CHOICES, 'not_applicable'] : SIDE_CHOICES}
                value={[active.laterality]} onToggle={(v) => update({ laterality: v as Laterality })} />
            </Field>

            {opts && (
              <>
                <Field title="What does it feel like?" optional>
                  <Chips options={opts.qualities.length ? opts.qualities : opts.moreQualities} value={active.qualities}
                    onToggle={(v) => update({ qualities: toggleIn(active.qualities, v) })} />
                  {opts.qualities.length > 0 && (
                    <More label="Other words">
                      <Chips options={opts.moreQualities} value={active.qualities} onToggle={(v) => update({ qualities: toggleIn(active.qualities, v) })} />
                    </More>
                  )}
                  {active.qualities.includes('other_or_own_words') && (
                    <input className="bm-input" maxLength={120} placeholder="In your own words" aria-label="Describe it in your own words"
                      value={active.ownWords ?? ''} onChange={(e) => update({ ownWords: e.target.value || undefined })} />
                  )}
                </Field>

                <Field title="Anything else you notice there?" optional>
                  <Chips options={opts.symptoms.length ? opts.symptoms : opts.moreSymptoms} value={active.associatedSymptoms}
                    onToggle={(v) => update({ associatedSymptoms: toggleIn(active.associatedSymptoms, v) })} />
                  {opts.symptoms.length > 0 && (
                    <More label="Other signs">
                      <Chips options={opts.moreSymptoms} value={active.associatedSymptoms}
                        onToggle={(v) => update({ associatedSymptoms: toggleIn(active.associatedSymptoms, v) })} />
                    </More>
                  )}
                </Field>

                <Field title="Does it spread elsewhere?" optional>
                  <Chips options={['yes_spreads', 'no_spread']} labels={{ yes_spreads: 'Yes', no_spread: 'No' }}
                    value={active.radiation === undefined ? [] : [active.radiation ? 'yes_spreads' : 'no_spread']}
                    onToggle={(v) => update({ radiation: active.radiation === (v === 'yes_spreads') ? undefined : v === 'yes_spreads' })} />
                  {active.radiation && (
                    <input className="bm-input" maxLength={80} placeholder="Where to?" aria-label="Where does it spread to?"
                      value={active.radiationTo ?? ''} onChange={(e) => update({ radiationTo: e.target.value || undefined })} />
                  )}
                </Field>

                <More label="More details (optional)" block>
                  <Field title="How big is the area?">
                    <Chips options={EXTENT} value={active.extent ? [active.extent] : []}
                      onToggle={(v) => update({ extent: active.extent === v ? undefined : (v as Extent) })} />
                  </Field>
                  <Field title="How deep does it feel?">
                    <Chips options={DEPTH} value={active.depth ? [active.depth] : []}
                      onToggle={(v) => update({ depth: active.depth === v ? undefined : (v as Depth) })} />
                  </Field>
                  <Field title="How strong, from 0 to 10?">
                    <div className="bm-intensity">
                      <input type="range" min={0} max={10} step={1} aria-label="Intensity from 0 to 10"
                        value={active.reportedIntensity ?? 0}
                        onChange={(e) => update({ reportedIntensity: Number(e.target.value), intensityFrame: active.intensityFrame ?? 'current' })} />
                      <output>{active.reportedIntensity ?? '–'}</output>
                      {active.reportedIntensity !== undefined && (
                        <button className="bm-link" onClick={() => update({ reportedIntensity: undefined, intensityFrame: undefined })}>Clear</button>
                      )}
                    </div>
                    {active.reportedIntensity !== undefined && (
                      <Chips options={INTENSITY_FRAME} value={active.intensityFrame ? [active.intensityFrame] : []}
                        onToggle={(v) => update({ intensityFrame: v as IntensityFrame })} />
                    )}
                  </Field>
                  {CATALOG_BY_ID[active.regionId]?.meshRegion && <Field title="Notes">
                    <textarea className="bm-input" rows={2} maxLength={280} placeholder="Anything you want to remember" aria-label="Notes about this place"
                      value={active.notes ?? ''} onChange={(e) => update({ notes: e.target.value || undefined })} />
                  </Field>}
                </More>
              </>
            )}

            {!opts?.qualities.length && !CATALOG_BY_ID[active.regionId]?.meshRegion && (
              <Field title="In your own words" optional>
                <textarea className="bm-input" rows={2} maxLength={280} placeholder="Where and what you feel — or leave it empty" aria-label="Describe it in your own words"
                  value={active.notes ?? ''} onChange={(e) => update({ notes: e.target.value || undefined })} />
              </Field>
            )}
          </div>
        )}

        {locations.length > 0 && (
          <More label="About this discomfort (optional)" block>
            <Field title="When is it worse?">
              <Chips options={[...episodeContexts, ...moreEpisodeContexts]} value={episode.triggers}
                onToggle={(v) => setEpisode((e) => ({ ...e, triggers: toggleIn(e.triggers, v) }))} />
            </Field>
            <Field title="How often?">
              <Chips options={FREQUENCY} value={episode.frequency ? [episode.frequency] : []}
                onToggle={(v) => setEpisode((e) => ({ ...e, frequency: e.frequency === v ? undefined : (v as Frequency) }))} />
            </Field>
            <Field title="Lately it is…">
              <Chips options={PROGRESSION} value={episode.progression ? [episode.progression] : []}
                onToggle={(v) => setEpisode((e) => ({ ...e, progression: e.progression === v ? undefined : (v as Progression) }))} />
            </Field>
          </More>
        )}

        {locations.length > 0 && (
          <>
            {urgentRegions.filter((r) => r !== active?.regionId).map((r) => (
              <p key={r} className="bm-urgent">{URGENT_NOTES[r]}</p>
            ))}
            <button className="bm-ask" onClick={ask}>Ask Élias about this</button>
            <p className="bm-note">These words help you describe what you feel. They are not a diagnosis, and the colour only marks the place you are describing.</p>
          </>
        )}

        <details className="bm-list" open={status === 'error' || undefined}>
          <summary>Choose from a list instead</summary>
          <div className="bm-list__body">
            {REGION_ORDER.map((k) => (
              <div key={k} className="bm-list__row">
                <span>{label(k)}</span>
                {PAIRED.has(k) ? (
                  <>
                    <button onClick={() => addPlace(k, 'left')} aria-label={`${label(k)}, left`}>Left</button>
                    <button onClick={() => addPlace(k, 'right')} aria-label={`${label(k)}, right`}>Right</button>
                  </>
                ) : (
                  <button onClick={() => addPlace(k, 'center')} aria-label={label(k)}>Choose</button>
                )}
              </div>
            ))}
            {TEXT_ONLY_REGIONS.map((id) => (
              <div key={id} className="bm-list__row">
                <span>{label(id)}</span>
                <button onClick={() => addPlace(id, 'center')} aria-label={label(id)}>Choose</button>
              </div>
            ))}
          </div>
        </details>

        <p className="bm-sos">
          <strong>{EMERGENCY_CONTACTS.line}</strong> {EMERGENCY_CONTACTS.access}
        </p>
      </aside>
    </section>
  );
}

/* ------------------------------------------------------------------ small parts */

function Field({ title, optional, children }: { title: string; optional?: boolean; children: ReactNode }) {
  return (
    <fieldset className="bm-field">
      <legend>{title}{optional && <span> · optional</span>}</legend>
      {children}
    </fieldset>
  );
}

function Chips({ options, value, onToggle, labels }: {
  options: readonly string[]; value: readonly string[]; onToggle: (v: string) => void; labels?: Record<string, string>;
}) {
  return (
    <div className="bm-chips">
      {options.map((o) => (
        <button key={o} type="button" className={value.includes(o) ? 'on' : ''} aria-pressed={value.includes(o)} onClick={() => onToggle(o)}>
          {labels?.[o] ?? label(o)}
        </button>
      ))}
    </div>
  );
}

function More({ label: text, block, children }: { label: string; block?: boolean; children: ReactNode }) {
  return (
    <details className={block ? 'bm-more bm-more--block' : 'bm-more'}>
      <summary>{text}</summary>
      <div className="bm-more__body">{children}</div>
    </details>
  );
}

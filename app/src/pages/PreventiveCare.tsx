import { Check, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Card, cx, Field, inputCls, Modal, PageHeader, SectionTitle } from '../components/ui'
import { daysBetween, formatDate, formatMonth, isoDate, relativeDays, addDays } from '../lib/dates'
import { useStore } from '../lib/store'

const RESOURCES = [
  { title: 'Ameli — prévention et dépistages', url: 'https://www.ameli.fr/assure/sante/themes', org: 'Assurance Maladie (FR)' },
  { title: 'Santé publique France', url: 'https://www.santepubliquefrance.fr/', org: 'French public health agency' },
  { title: 'WHO — Healthy ageing', url: 'https://www.who.int/health-topics/ageing', org: 'World Health Organization' },
]

export function PreventiveCare() {
  const { state, now, dispatch, notify } = useStore()
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(isoDate(addDays(now, 14)))
  const [desc, setDesc] = useState('')

  const planned = useMemo(() => state.preventive.filter((p) => p.status === 'planned').sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)), [state.preventive])
  const done = useMemo(() => state.preventive.filter((p) => p.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')), [state.preventive])
  const byMonth = useMemo(() => {
    const m = new Map<string, typeof planned>()
    for (const p of planned) m.set(formatMonth(p.scheduledDate), [...(m.get(formatMonth(p.scheduledDate)) ?? []), p])
    return [...m.entries()]
  }, [planned])

  return (
    <div>
      <PageHeader
        title="Preventive Care"
        subtitle="Keep track of check-ups and screenings you've planned with your healthcare providers."
        action={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add action
          </Button>
        }
      />

      <div className="mb-6 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-navy-700">
        SIGNAL doesn't generate screening recommendations. Items here are recorded by you{state.isDemo ? ' (this schedule is fictional)' : ''}. Personalised recommendations would require verified, jurisdiction-specific guidelines and clinical review.
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Calendar" subtitle={`${planned.length} planned`} />
          <div className="mt-5 space-y-6">
            {byMonth.length === 0 && <p className="text-[13px] text-navy-500">Nothing planned. Add a check-up or screening you've arranged.</p>}
            {byMonth.map(([month, items]) => (
              <section key={month}>
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-navy-400">{month}</h3>
                <ul className="space-y-2">
                  {items.map((p) => {
                    const overdue = daysBetween(p.scheduledDate, now) > 0
                    return (
                      <li key={p.id} className="group flex items-center gap-3 rounded-xl border border-line p-3.5">
                        <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-canvas ring-1 ring-line">
                          <span className="text-[10px] font-semibold uppercase text-navy-400">{new Date(p.scheduledDate).toLocaleDateString('en-GB', { month: 'short' })}</span>
                          <span className="text-[15px] font-semibold leading-none tabular-nums">{new Date(p.scheduledDate).getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-medium">{p.title}</p>
                          <p className="text-[12px] text-navy-500">
                            <span className={cx(overdue && 'font-medium text-amber-600')}>{overdue ? `Was planned ${relativeDays(p.scheduledDate, now)}` : relativeDays(p.scheduledDate, now)}</span>
                            {p.description ? ` · ${p.description}` : ''}
                          </p>
                          <p className="text-[11px] text-navy-400">{p.source}</p>
                        </div>
                        <button onClick={() => dispatch({ type: 'DELETE_PREVENTIVE', id: p.id })} className="rounded-md p-1.5 text-navy-300 opacity-0 hover:bg-navy-100 hover:text-alert-600 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${p.title}`}>
                          <Trash2 size={15} />
                        </button>
                        <Button
                          size="sm"
                          onClick={() => {
                            dispatch({ type: 'TOGGLE_PREVENTIVE', id: p.id })
                            notify('Marked as done', p.title)
                          }}
                        >
                          <Check size={14} /> Done
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="Completed" subtitle={`${done.length} actions`} />
            <ul className="mt-3 space-y-2.5">
              {done.map((p) => (
                <li key={p.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-600">
                    <ShieldCheck size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px]">{p.title}</p>
                    <p className="text-[12px] text-navy-400">{formatDate(p.completedAt ?? p.scheduledDate)}</p>
                  </div>
                  <button onClick={() => dispatch({ type: 'TOGGLE_PREVENTIVE', id: p.id })} className="text-[12px] text-navy-400 hover:text-navy-900">
                    Undo
                  </button>
                </li>
              ))}
              {done.length === 0 && <p className="text-[13px] text-navy-500">None yet.</p>}
            </ul>
          </Card>
          <Card className="p-5">
            <SectionTitle title="Trusted resources" />
            <ul className="mt-3 space-y-3">
              {RESOURCES.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-[14px] font-medium text-teal-700 hover:underline">
                    {r.title}
                  </a>
                  <p className="text-[12px] text-navy-400">{r.org}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add preventive action">
        <div className="space-y-4">
          <Field label="What is it?">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Annual GP appointment" autoFocus />
          </Field>
          <Field label="Planned date">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Details" hint="optional">
            <input className={inputCls} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Where, who, what to bring" />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={() => setAdding(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!title.trim() || !date}
            onClick={() => {
              dispatch({ type: 'ADD_PREVENTIVE', action: { title: title.trim(), description: desc.trim(), scheduledDate: date, source: 'Recorded by user' } })
              notify('Added to your preventive calendar')
              setTitle('')
              setDesc('')
              setAdding(false)
            }}
          >
            Add
          </Button>
        </div>
      </Modal>
    </div>
  )
}

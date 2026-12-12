import { useState } from 'react'
import { useStore } from '../lib/store'
import { Button, cx, Modal } from './ui'

const DIMENSIONS = [
  { key: 'mobility', label: 'Mobility', q: 'How easily could you move around this week?', low: 'With difficulty', high: 'Freely' },
  { key: 'energy', label: 'Energy', q: 'How was your energy?', low: 'Very low', high: 'High' },
  { key: 'sleepQuality', label: 'Sleep quality', q: 'How well did you sleep?', low: 'Poorly', high: 'Very well' },
  { key: 'dailyFunctioning', label: 'Everyday tasks', q: 'How easily could you do everyday tasks?', low: 'With difficulty', high: 'Easily' },
  { key: 'activity', label: 'Daily activity', q: 'How active were you?', low: 'Hardly', high: 'Very active' },
] as const

type Key = (typeof DIMENSIONS)[number]['key']

export const DIMENSION_META = DIMENSIONS

export function FunctionalCheckinModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { dispatch, notify } = useStore()
  const [values, setValues] = useState<Partial<Record<Key, number>>>({})
  const complete = DIMENSIONS.every((d) => values[d.key])
  return (
    <Modal open={open} onClose={onClose} title="Functional check-in">
      <p className="text-[13px] text-navy-500">Five quick questions about the past week. Optional, and only you see the answers.</p>
      <div className="mt-5 space-y-5">
        {DIMENSIONS.map((d) => (
          <fieldset key={d.key}>
            <legend className="text-[14px] font-medium text-navy-900">{d.q}</legend>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={values[d.key] === v}
                  aria-label={`${d.label}: ${v} of 5`}
                  onClick={() => setValues((x) => ({ ...x, [d.key]: v }))}
                  className={cx('h-10 rounded-lg border text-[14px] font-medium tabular-nums transition-colors', values[d.key] === v ? 'border-teal-600 bg-teal-600 text-white' : 'border-line hover:border-line-strong')}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-navy-400">
              <span>{d.low}</span>
              <span>{d.high}</span>
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!complete}
          onClick={() => {
            dispatch({ type: 'ADD_CHECKIN', checkin: values as Record<Key, number> })
            notify('Check-in saved', 'Your functional health trends are updated.')
            setValues({})
            onClose()
          }}
        >
          Save check-in
        </Button>
      </div>
    </Modal>
  )
}

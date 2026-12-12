import { Database, Download, FlaskConical, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Card, Field, inputCls, Modal, PageHeader, SectionTitle } from '../components/ui'
import { SAFETY_LINE } from '../lib/safety'
import { isFictionalDemo } from '../lib/demo-validation'
import { useStore } from '../lib/store'

export function Settings() {
  const { state, dispatch, notify, storage } = useStore()
  const local = storage.status === 'local'
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `signal-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    notify('Export ready', 'Your records were downloaded as a JSON file.')
  }

  const importData = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isFictionalDemo(parsed)) throw new Error('bad file')
      dispatch({ type: 'IMPORT', state: parsed })
      notify('Records imported')
    } catch {
      notify('Import failed', 'Choose a valid fictional SIGNAL export. Your current demo is still here.')
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" subtitle={local ? "Fictional demo stored in this browser." : "Fictional demo stored in your isolated Supabase session."} />
      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Profile" />
          <div className="mt-4 max-w-sm">
            <Field label="Display name">
              <input className={inputCls} value={state.profile.displayName} onChange={(e) => dispatch({ type: 'SET_NAME', name: e.target.value })} placeholder="Your first name" />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Your data" subtitle="Export, import or delete everything you've recorded." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={exportData}>
              <Download size={16} /> Export my records
            </Button>
            {local && <Button onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Import fictional demo
            </Button>}
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (file) void importData(file)
            }} />
            <Button variant="ghost" className="text-alert-600" onClick={() => setConfirm(true)}>
              <Trash2 size={16} /> Delete all records
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Demo" subtitle="For presentations. All demo records are fictional." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                dispatch({ type: 'LOAD_DEMO' })
                notify('Demo profile loaded', 'Fictional data for “Alex Morgan”, 45.')
              }}
            >
              <FlaskConical size={16} /> Reset to demo data
            </Button>
            <Button onClick={() => dispatch({ type: 'RESET_CLOCK' })} disabled={state.clockOffsetDays === 0}>
              Reset simulated time
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Safety, privacy & limitations" />
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-navy-700">
            <li>{SAFETY_LINE}</li>
            <li>Summaries describe what you recorded. They never give diagnoses, probabilities of conditions, treatment advice or risk scores.</li>
            <li>The urgent-symptom screening is a prototype and has not yet been reviewed by clinicians. In an emergency call 15 or 112.</li>
            <li>This hackathon prototype is for fictional data only and has no clinical validation.</li>
            <li>We will never sell personal health information. Employers in an organisation plan would never see individual records.</li>
          </ul>
          <p className="mt-4 flex items-center gap-2 text-[12px] text-navy-400">
            <Database size={13} /> {local ? 'Browser storage' : storage.dirty ? 'Saving fictional demo records…' : 'Supabase demo session saved'}
          </p>
        </Card>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete all records?">
        <p className="text-[14px] text-navy-700">This permanently removes every observation, follow-up, check-in and preventive action in this demo session. It can't be undone. Consider exporting first.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              dispatch({ type: 'CLEAR_ALL' })
              setConfirm(false)
              notify('All records deleted')
            }}
          >
            Delete everything
          </Button>
        </div>
      </Modal>
    </div>
  )
}

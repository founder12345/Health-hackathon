import { X } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { ObservationStatus } from '../lib/types'

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const v: Record<Variant, string> = {
    primary: 'bg-navy-900 text-white hover:bg-navy-700 shadow-sm',
    secondary: 'bg-surface text-navy-900 border border-line hover:border-line-strong hover:bg-canvas',
    ghost: 'text-navy-700 hover:bg-navy-100',
    danger: 'bg-alert-600 text-white hover:bg-alert-700',
    soft: 'bg-teal-100 text-teal-700 hover:bg-teal-200',
  }
  const s = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-5 text-[15px] gap-2' }[size]
  return (
    <button
      className={cx('inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none', v[variant], s, className)}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({ className, children, as: As = 'section' }: { className?: string; children: ReactNode; as?: 'section' | 'div' | 'article' }) {
  return <As className={cx('rounded-2xl border border-line bg-surface shadow-soft', className)}>{children}</As>
}

export function SectionTitle({ title, subtitle, action, eyebrow }: { title: string; subtitle?: ReactNode; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">{eyebrow}</p>}
        <h2 className="text-[15px] font-semibold text-navy-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-navy-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-navy-900 sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[14px] text-navy-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  )
}

export const STATUS_META: Record<ObservationStatus, { label: string; dot: string; chip: string; fill: string; stroke: string }> = {
  active: { label: 'Active', dot: 'bg-amber-500', chip: 'bg-amber-100 text-amber-600', fill: '#efc77f', stroke: '#c48a2c' },
  improving: { label: 'Improving', dot: 'bg-teal-500', chip: 'bg-teal-100 text-teal-700', fill: '#8fcbc3', stroke: '#2f7f78' },
  resolved: { label: 'Resolved', dot: 'bg-sage-400', chip: 'bg-sage-100 text-sage-600', fill: '#cfdad2', stroke: '#8ea596' },
}

export function StatusPill({ status }: { status: ObservationStatus }) {
  const m = STATUS_META[status]
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium', m.chip)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  )
}

export function Chip({ selected, onClick, children, className }: { selected?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
        selected ? 'border-navy-900 bg-navy-900 text-white' : 'border-line bg-surface text-navy-700 hover:border-line-strong',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const opener = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.focus()

    const onKey = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[data-signal-dialog]')
      if (dialogs[dialogs.length - 1] !== dialog) return
      if (event.key === 'Escape') {
        event.preventDefault()
        close.current()
      }
      if (event.key !== 'Tab') return
      const available = [...dialog.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]',
      )].filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0)
      const active = document.activeElement
      const index = active instanceof HTMLElement ? available.indexOf(active) : -1
      if (index < 0 || (event.shiftKey ? index === 0 : index === available.length - 1)) {
        event.preventDefault()
        const target = (event.shiftKey ? available.at(-1) : available[0]) ?? dialog
        target.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement && opener.isConnected &&
          (document.activeElement === document.body || dialog.contains(document.activeElement))) opener.focus()
    }
  }, [open])
  if (!open) return null
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-navy-950/30 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        data-signal-dialog
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cx(
          'animate-fade-up max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-lift outline-none sm:rounded-2xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-navy-500 hover:bg-navy-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-10 text-center">
      {icon && <div className="mb-3 text-navy-300">{icon}</div>}
      <p className="text-sm font-medium text-navy-700">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] text-navy-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-medium text-navy-500">{label}</p>
      <p className="mt-1 text-[22px] font-semibold tracking-tight text-navy-900 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[12px] text-navy-400">{hint}</p>}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-navy-700">{label}</span>
      {hint && <span className="ml-1 text-[12px] text-navy-400">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

export const inputCls =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-navy-900 placeholder:text-navy-300 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100'

export function IntensityBadge({ value }: { value: number }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 rounded-md bg-navy-100 px-1.5 py-0.5 text-[12px] font-semibold tabular-nums text-navy-700">
      {value}
      <span className="text-[10px] font-medium text-navy-400">/10</span>
    </span>
  )
}

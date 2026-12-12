import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { StoreProvider } from './lib/store'
import { Overview } from './pages/Overview'

const BodyMapPage = lazy(() => import('./pages/BodyMapPage').then(({ BodyMapPage }) => ({ default: BodyMapPage })))
const FollowUps = lazy(() => import('./pages/FollowUps').then(({ FollowUps }) => ({ default: FollowUps })))
const PreventiveCare = lazy(() => import('./pages/PreventiveCare').then(({ PreventiveCare }) => ({ default: PreventiveCare })))
const Reports = lazy(() => import('./pages/Reports').then(({ Reports }) => ({ default: Reports })))
const Settings = lazy(() => import('./pages/Settings').then(({ Settings }) => ({ default: Settings })))
const Timeline = lazy(() => import('./pages/Timeline').then(({ Timeline }) => ({ default: Timeline })))

class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section role="alert" className="rounded-xl border border-line bg-surface p-5">
        <h1 className="text-xl font-semibold">This screen is unavailable</h1>
        <p className="mt-2 text-sm text-navy-600">Choose another screen or reload to try again.</p>
        <button className="mt-4 rounded-lg bg-navy-900 px-4 py-2 text-white" onClick={() => window.location.reload()}>
          Reload SIGNAL
        </button>
      </section>
    )
  }
}

function Screens() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <ScreenBoundary key={pathname}>
      <Suspense fallback={<p role="status" className="text-sm text-navy-600">Loading screen…</p>}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/body" element={<BodyMapPage />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/follow-ups" element={<FollowUps />} />
          <Route path="/preventive" element={<PreventiveCare />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Overview />} />
        </Routes>
      </Suspense>
    </ScreenBoundary>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Layout><Screens /></Layout>
      </HashRouter>
    </StoreProvider>
  )
}

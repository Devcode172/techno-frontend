import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Download, FolderUp, Moon, Server, SlidersHorizontal, Sun } from 'lucide-react'
import { Preloader } from './components/Preloader'
import { CustomCursor } from './components/CustomCursor'
import { PylonLogo } from './components/PylonLogo'
import { PageTransitionCurtain } from './components/PageTransitionCurtain'
import { HeroTelemetry } from './components/HeroTelemetry'
import { DemandForecastChart } from './components/DemandForecastChart'
import { TripRiskMatrix } from './components/TripRiskMatrix'
import { SheddingPlanGrid } from './components/SheddingPlanGrid'
import { FolderIngestModal } from './components/FolderIngestModal'
import { BackendContractModal } from './components/BackendContractModal'
import { MagneticButton } from './components/MagneticButton'
import {
  checkBackendHealth,
  generateSimulatedInference,
  runInferenceByPath,
  runModelInference,
} from './services/api'
import {
  buildSubmissionACsv,
  buildSubmissionBCsv,
  buildSubmissionCCsv,
  downloadCsv,
  evaluateStationDayReplay,
} from './utils/replayEngine'
import type { InferenceResponse } from './types/feeder'

gsap.registerPlugin(ScrollTrigger)

export function App() {
  const [cutoff, setCutoff] = useState(0.42)
  const [data, setData] = useState<InferenceResponse>(() => generateSimulatedInference(0.42))
  const [selectedStation, setSelectedStation] = useState<string>(() => data.stations[0])
  const [selectedWindow, setSelectedWindow] = useState<number>(() => data.windows[0].window_id)
  const [shedOverrides, setShedOverrides] = useState<Record<string, 0 | 1>>({})
  const [curtainActive, setCurtainActive] = useState(false)
  const [curtainLabel, setCurtainLabel] = useState('DISPATCHING TELEMETRY')
  const [ingestOpen, setIngestOpen] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)
  const [backendOnline, setBackendOnline] = useState(false)
  const [preloaderDone, setPreloaderDone] = useState(false)
  const [navScrolled, setNavScrolled] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>('light')

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') {
      root.classList.add('light')
      root.classList.remove('dark')
    } else {
      root.classList.add('dark')
      root.classList.remove('light')
    }
  }, [theme])

  const consoleRef = useRef<HTMLElement>(null)

  // Smooth scrolling via Lenis + GSAP ScrollTrigger sync
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })

    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    // Listen to scroll to toggle navbar background past hero section
    lenis.on('scroll', (e: { scroll: number }) => {
      setNavScrolled(e.scroll > 260)
    })

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])

  // Check backend health once on mount
  useEffect(() => {
    checkBackendHealth().then((res) => setBackendOnline(res.ok))
  }, [])

  // Scroll-triggered section reveals inside control room
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal-panel').forEach((el) => {
        gsap.from(el, {
          y: 36,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        })
      })
    })
    return () => ctx.revert()
  }, [])

  const triggerTransition = async (label: string, action: () => Promise<void>) => {
    setCurtainLabel(label)
    setCurtainActive(true)
    await new Promise((r) => setTimeout(r, 480))
    await action()
    setTimeout(() => setCurtainActive(false), 260)
  }

  const handleRunFiles = async (files: File[]) => {
    setIngestOpen(false)
    await triggerTransition('EXECUTING ML INFERENCE', async () => {
      const res = await runModelInference(files, cutoff)
      setData(res)
      setSelectedStation(res.stations[0])
      setSelectedWindow(res.windows[0].window_id)
      setShedOverrides({})
    })
  }

  const handleRunPath = async (folderPath: string) => {
    setIngestOpen(false)
    await triggerTransition('READING TEST DIRECTORY', async () => {
      const res = await runInferenceByPath(folderPath, cutoff)
      setData(res)
      setSelectedStation(res.stations[0])
      setSelectedWindow(res.windows[0].window_id)
      setShedOverrides({})
    })
  }

  // Apply any manual shed overrides on top of model output
  const effectiveTaskB = useMemo(() => {
    if (Object.keys(shedOverrides).length === 0) return data.task_b
    return data.task_b.map((r) => (r.row_id in shedOverrides ? { ...r, shed: shedOverrides[r.row_id] } : r))
  }, [data.task_b, shedOverrides])

  const stationFeeders = useMemo(
    () => data.feeders.filter((f) => f.grid_station === selectedStation),
    [data.feeders, selectedStation],
  )

  const activeWindowMeta = useMemo(
    () => data.windows.find((w) => w.window_id === selectedWindow) ?? data.windows[0],
    [data.windows, selectedWindow],
  )

  const stationTaskA = useMemo(
    () => data.task_a.filter((r) => r.grid_station === selectedStation && r.window_id === selectedWindow),
    [data.task_a, selectedStation, selectedWindow],
  )

  const stationTaskB = useMemo(
    () => effectiveTaskB.filter((r) => r.grid_station === selectedStation && r.window_id === selectedWindow),
    [effectiveTaskB, selectedStation, selectedWindow],
  )

  const stationSupply = useMemo(
    () => data.station_supply.filter((s) => s.grid_station === selectedStation && s.window_id === selectedWindow),
    [data.station_supply, selectedStation, selectedWindow],
  )

  const replaySummary = useMemo(
    () => evaluateStationDayReplay(stationFeeders, stationTaskB, stationSupply),
    [stationFeeders, stationTaskB, stationSupply],
  )

  const handleToggleShed = (rowId: string) => {
    const current = effectiveTaskB.find((r) => r.row_id === rowId)
    if (!current) return
    setShedOverrides((prev) => ({
      ...prev,
      [rowId]: current.shed === 1 ? 0 : 1,
    }))
  }

  const handlePreloaderComplete = useCallback(() => setPreloaderDone(true), [])

  return (
    <div className={`relative min-h-screen bg-telemetry-grid transition-colors duration-300 ${
      theme === 'light' ? 'bg-[#f6f8fb] text-[#0f172a]' : 'bg-[#07080A] text-[#F4F3EE]'
    }`}>
      {!preloaderDone && <Preloader onComplete={handlePreloaderComplete} />}
      <div className="noise-overlay" />
      <CustomCursor />
      <PageTransitionCurtain active={curtainActive} label={curtainLabel} />

      {/* Floating Glassmorphic Editorial Navbar with Scroll Transition */}
      <header className="fixed top-4 inset-x-0 z-50 px-4 md:px-10 pointer-events-none transition-all duration-300">
        <div
          className={`max-w-[1440px] mx-auto h-16 px-4 md:px-6 rounded-full flex items-center justify-between pointer-events-auto transition-all duration-300 ${
            navScrolled
              ? theme === 'light'
                ? 'bg-white/90 backdrop-blur-2xl border border-slate-200/80 shadow-[0_12px_40px_rgba(0,0,0,0.08)]'
                : 'bg-[#0E1014]/90 backdrop-blur-2xl border border-[#F4F3EE]/10 shadow-[0_12px_40px_rgba(0,0,0,0.6)]'
              : 'bg-transparent border-transparent'
          }`}
        >
          {/* Transmission Pylon Logo */}
          <a href="#" className="flex items-center group" data-cursor="HOME" aria-label="FEEDER-24 Home">
            <PylonLogo className={`w-10 h-10 transition-transform duration-300 group-hover:scale-110 ${theme === 'light' ? 'text-slate-900' : 'text-white'}`} />
          </a>

          {/* Center Quick Section Links */}
          <nav className={`hidden md:flex items-center gap-8 font-mono-tech text-sm font-medium uppercase tracking-[0.16em] ${
            theme === 'light' ? 'text-slate-600' : 'text-[#8B8F99]'
          }`}>
            <button
              type="button"
              onClick={() => consoleRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className={`hover:${theme === 'light' ? 'text-slate-950' : 'text-white'} transition-colors cursor-pointer`}
            >
              Demand
            </button>
            <button
              type="button"
              onClick={() => consoleRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className={`hover:${theme === 'light' ? 'text-slate-950' : 'text-white'} transition-colors cursor-pointer`}
            >
              Shedding
            </button>
            <button
              type="button"
              onClick={() => consoleRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className={`hover:${theme === 'light' ? 'text-slate-950' : 'text-white'} transition-colors cursor-pointer`}
            >
              Trip Risk
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              data-cursor="THEME"
              aria-label="Toggle dark/light mode"
              className={`p-2 rounded-full border transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 shadow-sm'
                  : 'bg-[#14171D]/90 border-[#F4F3EE]/12 text-[#F4F3EE] hover:bg-[#14171D]'
              }`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4 text-slate-700" /> : <Sun className="w-4 h-4 text-[#E8FF3B]" />}
            </button>

            <button
              onClick={() => setContractOpen(true)}
              data-cursor="API"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-mono-tech text-xs cursor-pointer transition-colors ${
                theme === 'light'
                  ? 'bg-white border-slate-300 text-slate-700 hover:text-slate-900 shadow-sm'
                  : 'bg-[#14171D]/90 border-[#F4F3EE]/12 text-[#8B8F99] hover:text-white'
              }`}
            >
              <Server className={`w-3.5 h-3.5 ${backendOnline ? 'text-[#10B981]' : theme === 'light' ? 'text-emerald-600' : 'text-[#E8FF3B]'}`} />
              <span className="hidden sm:inline">{backendOnline ? 'API: LIVE' : 'API SPEC'}</span>
            </button>

            <MagneticButton
              onClick={() => setIngestOpen(true)}
              cursorLabel="TEST"
              className={`inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full font-mono-tech text-xs font-bold uppercase tracking-wider cursor-pointer transition-all ${
                theme === 'light'
                  ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-md'
                  : 'bg-[#E8FF3B] text-[#07080A] hover:bg-[#f2ff75]'
              }`}
            >
              <FolderUp className="w-4 h-4" />
              <span>Load Test Folder</span>
            </MagneticButton>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <HeroTelemetry
        theme={theme}
        startAnimation={preloaderDone}
        onOpenIngest={() => setIngestOpen(true)}
        onJumpToConsole={() => consoleRef.current?.scrollIntoView({ behavior: 'smooth' })}
      />

      {/* Main Control Room Workspace */}
      <main ref={consoleRef} className="px-5 md:px-10 py-14 max-w-[1440px] mx-auto space-y-10">
        {/* Station, Window & Export Control Deck */}
        <section className={`reveal-panel relative overflow-hidden rounded-3xl p-6 md:p-7 backdrop-blur-2xl transition-colors duration-300 ${
          theme === 'light'
            ? 'bg-white/95 border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)]'
            : 'bg-[#0E1014]/90 border border-[#F4F3EE]/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]'
        }`}>
          {/* Subtle top accent gradient line */}
          <div className={`absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#E8FF3B]/60 to-transparent ${
            theme === 'light' ? 'via-emerald-500/60' : 'via-[#E8FF3B]/60'
          }`} />

          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
            {/* Left side: Station and Window Selector */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Station Pills */}
              <div className={`flex flex-wrap items-center p-1.5 rounded-2xl border transition-colors ${
                theme === 'light' ? 'bg-slate-100/90 border-slate-200' : 'bg-[#07080A]/80 border-[#F4F3EE]/10'
              }`}>
                {data.stations.map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStation(st)}
                    data-cursor="STATION"
                    className={`relative px-4 py-2 rounded-xl font-mono-tech text-xs tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                      selectedStation === st
                        ? theme === 'light'
                          ? 'bg-slate-900 text-white font-bold shadow-md'
                          : 'bg-[#E8FF3B] text-[#07080A] font-bold shadow-[0_0_20px_rgba(232,255,59,0.35)]'
                        : theme === 'light'
                          ? 'text-slate-600 hover:text-slate-950 hover:bg-white'
                          : 'text-[#8B8F99] hover:text-[#F4F3EE] hover:bg-[#14171D]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Target Window Selector */}
              <div className="relative">
                <select
                  value={selectedWindow}
                  onChange={(e) => setSelectedWindow(Number(e.target.value))}
                  data-cursor="WINDOW"
                  className={`appearance-none px-5 py-2.5 pr-10 rounded-2xl border font-mono-tech text-xs tracking-wider focus:outline-none cursor-pointer transition-colors ${
                    theme === 'light'
                      ? 'bg-slate-100/90 border-slate-200 text-slate-800 hover:border-slate-400'
                      : 'bg-[#07080A]/80 border-[#F4F3EE]/10 hover:border-[#00F0FF]/50 text-[#F4F3EE]'
                  }`}
                >
                  {data.windows.map((w) => (
                    <option key={w.window_id} value={w.window_id} className={theme === 'light' ? 'bg-white text-slate-800' : 'bg-[#0E1014] text-[#F4F3EE]'}>
                      Window #{w.window_id} — {w.target_date} {w.is_holiday ? '(Holiday)' : ''}
                    </option>
                  ))}
                </select>
                <div className={`pointer-events-none absolute inset-y-0 right-3.5 flex items-center ${theme === 'light' ? 'text-slate-500' : 'text-[#8B8F99]'}`}>
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Right side: Submission CSV Exports */}
            <div className={`flex flex-col sm:flex-row sm:items-center gap-3 xl:border-l xl:pl-6 ${
              theme === 'light' ? 'xl:border-slate-200' : 'xl:border-[#F4F3EE]/10'
            }`}>
              <button
                onClick={() => downloadCsv('submission_a.csv', buildSubmissionACsv(data.task_a, cutoff))}
                data-cursor="CSV"
                className={`group flex items-center justify-between sm:justify-start gap-2.5 px-4 py-2.5 rounded-xl border font-mono-tech text-xs transition-all cursor-pointer shadow-sm ${
                  theme === 'light'
                    ? 'bg-white border-slate-200 hover:border-rose-400 text-slate-800 hover:text-slate-950'
                    : 'bg-[#07080A]/80 border-[#F4F3EE]/10 hover:border-[#FF3B30]/60 text-[#F4F3EE] hover:text-white'
                }`}
              >
                <span>submission_a.csv</span>
                <Download className={`w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5 ${theme === 'light' ? 'text-rose-600' : 'text-[#FF3B30]'}`} />
              </button>

              <button
                onClick={() => downloadCsv('submission_b.csv', buildSubmissionBCsv(effectiveTaskB))}
                data-cursor="CSV"
                className={`group flex items-center justify-between sm:justify-start gap-2.5 px-4 py-2.5 rounded-xl border font-mono-tech text-xs transition-all cursor-pointer shadow-sm ${
                  theme === 'light'
                    ? 'bg-white border-slate-200 hover:border-sky-400 text-slate-800 hover:text-slate-950'
                    : 'bg-[#07080A]/80 border-[#F4F3EE]/10 hover:border-[#00F0FF]/60 text-[#F4F3EE] hover:text-white'
                }`}
              >
                <span>submission_b.csv</span>
                <Download className={`w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5 ${theme === 'light' ? 'text-sky-600' : 'text-[#00F0FF]'}`} />
              </button>

              <button
                onClick={() => downloadCsv('submission_c.csv', buildSubmissionCCsv(effectiveTaskB))}
                data-cursor="CSV"
                className={`group flex items-center justify-between sm:justify-start gap-2.5 px-5 py-2.5 rounded-xl font-mono-tech text-xs font-bold transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'
                    : 'bg-[#E8FF3B] text-[#07080A] hover:bg-[#f2ff75] shadow-[0_0_20px_rgba(232,255,59,0.25)]'
                }`}
              >
                <span>submission_c.csv</span>
                <Download className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Demand Forecast & Capacity Envelope */}
        <section className="reveal-panel space-y-3">
          <h2 className={`font-display text-2xl md:text-3xl font-extrabold uppercase tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
            DEMAND VS STATION CAPACITY
          </h2>
          <DemandForecastChart
            hourly={replaySummary.hourly}
            supply={stationSupply}
            station={selectedStation}
            targetDate={activeWindowMeta.target_date}
          />
        </section>

        {/* Shedding Plan & Replay Rules */}
        <section className="reveal-panel space-y-3">
          <h2 className={`font-display text-2xl md:text-3xl font-extrabold uppercase tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
            Feeder Dispatch Matrix <span className={`${theme === 'light' ? 'text-slate-500' : 'text-[#8B8F99]'} text-lg font-normal tracking-normal lowercase`}>(click cell to simulate override)</span>
          </h2>
          <SheddingPlanGrid
            feeders={stationFeeders}
            rows={stationTaskB}
            replay={replaySummary}
            hasManualEdits={Object.keys(shedOverrides).length > 0}
            onToggleShed={handleToggleShed}
            onResetEdits={() => setShedOverrides({})}
          />
        </section>

        {/* 6-Hour Block Trip Risk Matrix */}
        <section className="reveal-panel space-y-3">
          <h2 className={`font-display text-2xl md:text-3xl font-extrabold uppercase tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
            Unplanned Trip Probability Matrix
          </h2>
          <TripRiskMatrix
            feeders={stationFeeders}
            rows={stationTaskA}
            cutoff={cutoff}
            onCutoffChange={setCutoff}
          />
        </section>
      </main>

      {/* Editorial Control Room Footer */}
      <footer className="relative border-t border-[#F4F3EE]/10 bg-[#07080A]/90 backdrop-blur-xl mt-20 overflow-hidden">
        {/* Subtle accent light along top */}
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#E8FF3B]/40 to-transparent" />

        <div className="max-w-[1440px] mx-auto px-6 md:px-10 py-12 md:py-16">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-10 border-b border-[#F4F3EE]/8">
            {/* Brand */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <PylonLogo className="w-8 h-8 text-white" />
                <span className="font-display font-extrabold text-lg uppercase tracking-tight text-white">
                  FEEDER<span className="text-[#E8FF3B]">-24</span>
                </span>
              </div>
              <p className="text-sm text-[#8B8F99] max-w-lg leading-relaxed">
                Autonomous 11 kV grid dispatch and telemetry system built for Lahore Distribution Company (LDC).
                Predictive load forecasting, trip risk scoring, and rule-constrained shedding optimizer.
              </p>
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#14171D] border border-[#F4F3EE]/12 font-mono-tech text-xs text-[#8B8F99] hover:text-white transition-colors cursor-pointer"
              >
                <span>BACK TO TOP</span>
                <span>↑</span>
              </button>
            </div>
          </div>

          {/* Bottom copyright bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono-tech text-xs text-[#8B8F99]">
            <div>© 2026 LAHORE DISTRIBUTION COMPANY · ALL RIGHTS RESERVED</div>
            <div>FEEDER-24 DISPATCH ENGINE</div>
          </div>
        </div>
      </footer>

      <FolderIngestModal
        open={ingestOpen}
        cutoff={cutoff}
        onCutoffChange={setCutoff}
        onClose={() => setIngestOpen(false)}
        onRunFiles={handleRunFiles}
        onRunPath={handleRunPath}
      />

      <BackendContractModal open={contractOpen} onClose={() => setContractOpen(false)} />
    </div>
  )
}

export default App

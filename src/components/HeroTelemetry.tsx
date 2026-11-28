import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Activity, ArrowDownRight, Cpu, Zap } from 'lucide-react'
import { MagneticButton } from './MagneticButton'
import type { ModelMetrics } from '../types/feeder'

gsap.registerPlugin(ScrollTrigger)

interface HeroTelemetryProps {
  metrics: ModelMetrics
  mode: 'live-backend' | 'simulation'
  onJumpToConsole: () => void
  onOpenIngest: () => void
}

const DEMO_FEEDER_NODES = [
  { id: 'F-01', label: 'LDC-F01', type: 'CRITICAL', mw: '6.8 MW', status: 'ON', y: 26 },
  { id: 'F-02', label: 'LDC-F02', type: 'INDUSTRIAL', mw: '5.4 MW', status: 'ON', y: 66 },
  { id: 'F-03', label: 'LDC-F03', type: 'COMMERCIAL', mw: '4.2 MW', status: 'ON', y: 106 },
  { id: 'F-04', label: 'LDC-F04', type: 'RESIDENTIAL', mw: '0.0 MW', status: 'SHED', y: 146 },
  { id: 'F-05', label: 'LDC-F05', type: 'MIXED', mw: '3.9 MW', status: 'ON', y: 186 },
] as const

export function HeroTelemetry({ metrics, mode, onJumpToConsole, onOpenIngest }: HeroTelemetryProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const tickerRef = useRef<HTMLDivElement>(null)
  const card3dRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Initial staggered kinetic reveal
      gsap.from('.hero-reveal', {
        yPercent: 115,
        opacity: 0,
        duration: 1.0,
        stagger: 0.08,
        ease: 'power4.out',
        delay: 0.1,
      })

      gsap.from('.hero-fade', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        delay: 0.35,
      })

      // GSAP electricity pulse animation from Grid Station to active Feeders
      gsap.to('.power-packet', {
        strokeDashoffset: -48,
        duration: 1.1,
        repeat: -1,
        ease: 'none',
      })

      gsap.to('.grid-core-pulse', {
        scale: 1.18,
        opacity: 0.35,
        duration: 1.4,
        repeat: -1,
        yoyo: true,
        transformOrigin: 'center center',
        ease: 'sine.inOut',
      })

      // ScrollTrigger: scale & fade hero title as user scrolls into control room
      if (titleRef.current && sectionRef.current) {
        gsap.to(titleRef.current, {
          scale: 0.9,
          opacity: 0.3,
          y: -36,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
      }

      // ScrollTrigger: horizontal kinetic marquee scrub
      if (tickerRef.current && sectionRef.current) {
        gsap.to(tickerRef.current, {
          xPercent: -18,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        })
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!card3dRef.current) return
    const rect = card3dRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    gsap.to(card3dRef.current, {
      rotateY: nx * 10,
      rotateX: -ny * 10,
      transformPerspective: 1000,
      duration: 0.4,
      ease: 'power2.out',
    })
  }

  const handleCardLeave = () => {
    if (!card3dRef.current) return
    gsap.to(card3dRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.7,
      ease: 'elastic.out(1, 0.4)',
    })
  }

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[88vh] flex flex-col justify-between pt-24 pb-10 px-5 md:px-10 border-b border-[#F4F3EE]/10 overflow-hidden"
    >
      {/* Ambient radial voltage glow */}
      <div className="pointer-events-none absolute -top-32 right-[-10%] w-[540px] h-[540px] rounded-full bg-[#E8FF3B]/8 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-[-8%] w-[420px] h-[420px] rounded-full bg-[#00F0FF]/8 blur-[120px]" />

      {/* Top metadata bar */}
      <div className="hero-fade flex flex-wrap items-center justify-between gap-4 border-b border-[#F4F3EE]/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14171D] border border-[#F4F3EE]/15 font-mono-tech text-[11px] tracking-wider uppercase">
            <span
              className={`w-2 h-2 rounded-full ${mode === 'live-backend' ? 'bg-[#10B981]' : 'bg-[#E8FF3B]'} animate-pulse`}
            />
            {mode === 'live-backend' ? 'MODEL API CONNECTED' : 'SIMULATION TELEMETRY ACTIVE'}
          </span>
          <span className="font-mono-tech text-xs text-[#8B8F99] hidden sm:inline">
            LAHORE DISTRIBUTION COMPANY // 11 KV NETWORK
          </span>
        </div>
        <div className="font-mono-tech text-xs text-[#8B8F99] flex items-center gap-5">
          <span>40 FEEDERS</span>
          <span>5 GRID STATIONS</span>
          <span className="text-[#E8FF3B]">PKT (UTC+5)</span>
        </div>
      </div>

      {/* Main Split Editorial Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-8">
        <div className="lg:col-span-6 space-y-6">
          <h1
            ref={titleRef}
            className="font-display text-5xl sm:text-7xl xl:text-[5.4rem] font-extrabold leading-[0.94] uppercase"
          >
            <span className="char-mask block">
              <span className="hero-reveal inline-block">FEEDER</span>
              <span className="hero-reveal inline-block text-[#E8FF3B] ml-3">-24</span>
            </span>
            <span className="char-mask block">
              <span className="hero-reveal inline-block text-[#F4F3EE]/90">AUTONOMOUS</span>
            </span>
            <span className="char-mask block">
              <span className="hero-reveal inline-block text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] via-[#F4F3EE] to-[#E8FF3B]">
                GRID DISPATCH
              </span>
            </span>
          </h1>

          <p className="hero-fade max-w-xl text-base sm:text-lg text-[#8B8F99] leading-relaxed">
            Evening control-room engine for Lahore Distribution Company. Runs trained ML models on{' '}
            <code className="font-mono-tech text-[#F4F3EE] text-sm px-1.5 py-0.5 bg-[#14171D] rounded">data/test</code>{' '}
            windows to forecast hourly feeder demand, score 6-hour trip risk, and synthesize minimum-cost load-shedding
            schedules.
          </p>

          <div className="hero-fade flex flex-wrap items-center gap-4 pt-2">
            <MagneticButton
              onClick={onOpenIngest}
              cursorLabel="LOAD"
              className="group relative inline-flex items-center gap-3 px-7 py-4 bg-[#E8FF3B] text-[#07080A] font-semibold text-sm uppercase tracking-wider rounded-full hover:bg-[#f2ff75] transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Load Test Folder &amp; Run Models</span>
              <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </MagneticButton>

            <MagneticButton
              onClick={onJumpToConsole}
              cursorLabel="OPEN"
              className="inline-flex items-center gap-3 px-6 py-4 bg-[#14171D] text-[#F4F3EE] border border-[#F4F3EE]/15 font-mono-tech text-xs uppercase tracking-widest rounded-full hover:border-[#00F0FF]/60 transition-colors cursor-pointer"
            >
              <Activity className="w-4 h-4 text-[#00F0FF]" />
              <span>Inspect Control Room</span>
            </MagneticButton>
          </div>
        </div>

        {/* 3D Tilting Grid Station -> Feeders Live Power Distribution Diagram */}
        <div className="lg:col-span-6 hero-fade">
          <div
            ref={card3dRef}
            onMouseMove={handleCardMove}
            onMouseLeave={handleCardLeave}
            data-cursor="GRID"
            className="relative rounded-2xl bg-[#0E1014]/95 border border-[#F4F3EE]/15 p-5 md:p-6 backdrop-blur-xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#F4F3EE]/10 pb-3.5 mb-4">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-[#00F0FF]" />
                <span className="font-mono-tech text-xs uppercase tracking-widest text-[#F4F3EE]">
                  GRID STATION → 11 KV FEEDER DISPATCH
                </span>
              </div>
              <span className="font-mono-tech text-[11px] text-[#E8FF3B]">LIVE FLOW</span>
            </div>

            {/* Animated SVG: Grid Station (left) distributing electricity to 5 Feeders (right) */}
            <div className="relative rounded-xl bg-[#07080A] border border-[#F4F3EE]/10 p-3 mb-5 overflow-hidden">
              <svg viewBox="0 0 540 212" className="w-full h-auto select-none">
                <defs>
                  <filter id="glowVolt" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Grid Station Busbar Node (Left) */}
                <g transform="translate(18, 56)">
                  <circle cx="52" cy="50" r="44" fill="#00F0FF" opacity="0.12" className="grid-core-pulse" />
                  <rect
                    x="4"
                    y="12"
                    width="96"
                    height="76"
                    rx="12"
                    fill="#14171D"
                    stroke="#00F0FF"
                    strokeWidth="1.6"
                  />
                  <text
                    x="52"
                    y="38"
                    textAnchor="middle"
                    fill="#00F0FF"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="JetBrains Mono"
                  >
                    GRID STATION
                  </text>
                  <text
                    x="52"
                    y="56"
                    textAnchor="middle"
                    fill="#F4F3EE"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Inter"
                  >
                    GS-GULBERG
                  </text>
                  <text
                    x="52"
                    y="74"
                    textAnchor="middle"
                    fill="#E8FF3B"
                    fontSize="10"
                    fontFamily="JetBrains Mono"
                  >
                    132 / 11 KV
                  </text>
                </g>

                {/* Main 11kV Vertical Busbar */}
                <line x1="154" y1="26" x2="154" y2="186" stroke="#F4F3EE" strokeOpacity="0.25" strokeWidth="3" />
                <line x1="118" y1="106" x2="154" y2="106" stroke="#00F0FF" strokeWidth="2.5" />
                <line
                  x1="118"
                  y1="106"
                  x2="154"
                  y2="106"
                  stroke="#E8FF3B"
                  strokeWidth="2.5"
                  strokeDasharray="8 12"
                  className="power-packet"
                />

                {/* 5 Branching Feeders */}
                {DEMO_FEEDER_NODES.map((f) => {
                  const isShed = f.status === 'SHED'
                  const isCritical = f.type === 'CRITICAL'
                  const lineColor = isShed ? '#FF3B30' : isCritical ? '#00F0FF' : '#E8FF3B'

                  return (
                    <g key={f.id}>
                      {/* Base static 11kV line */}
                      <path
                        d={`M 154 ${f.y} C 215 ${f.y}, 235 ${f.y}, 312 ${f.y}`}
                        fill="none"
                        stroke={isShed ? 'rgba(255,59,48,0.28)' : 'rgba(244,243,238,0.16)'}
                        strokeWidth="2"
                        strokeDasharray={isShed ? '4 4' : undefined}
                      />

                      {/* Flowing electricity packets on active feeders */}
                      {!isShed && (
                        <path
                          d={`M 154 ${f.y} C 215 ${f.y}, 235 ${f.y}, 312 ${f.y}`}
                          fill="none"
                          stroke={lineColor}
                          strokeWidth="2.4"
                          strokeDasharray="10 14"
                          filter="url(#glowVolt)"
                          className="power-packet"
                        />
                      )}

                      {/* Breaker Switch Indicator */}
                      {isShed ? (
                        <g transform={`translate(226, ${f.y - 8})`}>
                          <rect width="34" height="16" rx="4" fill="#2A0F12" stroke="#FF3B30" strokeWidth="1" />
                          <text
                            x="17"
                            y="11"
                            textAnchor="middle"
                            fill="#FF3B30"
                            fontSize="8"
                            fontWeight="700"
                            fontFamily="JetBrains Mono"
                          >
                            OPEN
                          </text>
                        </g>
                      ) : (
                        <circle cx="154" cy={f.y} r="3.5" fill={lineColor} />
                      )}

                      {/* Feeder Pill Card (Right) */}
                      <g transform={`translate(314, ${f.y - 15})`}>
                        <rect
                          width="208"
                          height="30"
                          rx="7"
                          fill="#14171D"
                          stroke={isShed ? '#FF3B30' : isCritical ? '#00F0FF' : 'rgba(244,243,238,0.16)'}
                          strokeOpacity={isShed ? 0.65 : 0.9}
                          strokeWidth="1"
                        />
                        <circle cx="14" cy="15" r="3.5" fill={lineColor} />
                        <text
                          x="25"
                          y="18"
                          fill="#F4F3EE"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="JetBrains Mono"
                        >
                          {f.label}
                        </text>
                        <text
                          x="84"
                          y="18"
                          fill={isCritical ? '#00F0FF' : isShed ? '#FF3B30' : '#8B8F99'}
                          fontSize="8.5"
                          fontFamily="JetBrains Mono"
                        >
                          {f.type}
                        </text>
                        <text
                          x="196"
                          y="18"
                          textAnchor="end"
                          fill={isShed ? '#FF3B30' : '#E8FF3B'}
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="JetBrains Mono"
                        >
                          {isShed ? 'SHED' : f.mw}
                        </text>
                      </g>
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#14171D] border border-[#F4F3EE]/8">
                <div className="font-mono-tech text-[10px] text-[#8B8F99]">TRIP ROC-AUC</div>
                <div className="font-mono-tech text-lg font-bold text-[#00F0FF]">{metrics.task_a_roc_auc.toFixed(3)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#14171D] border border-[#F4F3EE]/8">
                <div className="font-mono-tech text-[10px] text-[#8B8F99]">TRIP F1</div>
                <div className="font-mono-tech text-lg font-bold text-[#F4F3EE]">{metrics.task_a_f1.toFixed(3)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#14171D] border border-[#F4F3EE]/8">
                <div className="font-mono-tech text-[10px] text-[#8B8F99]">DEMAND RMSE</div>
                <div className="font-mono-tech text-lg font-bold text-[#E8FF3B]">
                  {metrics.task_b_rmse_mw.toFixed(3)} <span className="text-[10px] font-normal">MW</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#14171D] border border-[#F4F3EE]/8">
                <div className="font-mono-tech text-[10px] text-[#8B8F99]">DEMAND R²</div>
                <div className="font-mono-tech text-lg font-bold text-[#10B981]">{metrics.task_b_r2.toFixed(3)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-scrubbed horizontal kinetic ticker */}
      <div className="overflow-hidden border-t border-[#F4F3EE]/10 pt-4">
        <div ref={tickerRef} className="whitespace-nowrap font-mono-tech text-xs tracking-[0.25em] text-[#8B8F99] uppercase">
          6H TRIP RISK CLASSIFICATION &nbsp;///&nbsp; HOURLY DEMAND REGRESSION &nbsp;///&nbsp; MIN-COST SHEDDING
          OPTIMIZER &nbsp;///&nbsp; RULES 1–6 REPLAY VERIFIED &nbsp;///&nbsp; SUBMISSION_A.CSV · SUBMISSION_B.CSV ·
          SUBMISSION_C.CSV &nbsp;///&nbsp; LAHORE DISTRIBUTION COMPANY
        </div>
      </div>
    </section>
  )
}

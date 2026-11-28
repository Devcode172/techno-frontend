import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Activity, ArrowDownRight, Zap } from 'lucide-react'
import { MagneticButton } from './MagneticButton'
import { PowerGridBackdrop } from './PowerGridBackdrop'

gsap.registerPlugin(ScrollTrigger)

interface HeroTelemetryProps {
  theme?: 'dark' | 'light'
  startAnimation?: boolean
  onJumpToConsole: () => void
  onOpenIngest: () => void
}

export function HeroTelemetry({ theme = 'dark', startAnimation = true, onJumpToConsole, onOpenIngest }: HeroTelemetryProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const tickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!startAnimation) return

    const ctx = gsap.context(() => {
      // Award-winning editorial text reveal timeline
      const introTl = gsap.timeline({ delay: 0.15 })

      // Make hero elements visible right as timeline begins
      introTl.set(['.hero-word-reveal', '.hero-desc-reveal', '.hero-btn-reveal'], {
        visibility: 'visible',
      })

      // 1. High-impact kinetic word reveal with 3D rotation, blur, and scale
      introTl.fromTo(
        '.hero-word-reveal',
        {
          yPercent: 140,
          rotateX: -45,
          scale: 0.88,
          opacity: 0,
          filter: 'blur(10px)',
        },
        {
          yPercent: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 1.25,
          stagger: 0.15,
          ease: 'power4.out',
          transformOrigin: '50% 100%',
        },
      )

      // 2. Smooth reveal of the description text
      introTl.fromTo(
        '.hero-desc-reveal',
        {
          y: 35,
          opacity: 0,
        },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power3.out',
        },
        '-=0.6',
      )

      // 3. Elastic entry of CTA buttons
      introTl.fromTo(
        '.hero-btn-reveal',
        {
          scale: 0.88,
          y: 28,
          opacity: 0,
        },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.12,
          ease: 'back.out(1.8)',
        },
        '-=0.55',
      )

      // Continuous subtle electric shimmer glow across the headline
      gsap.to('.hero-title-shimmer', {
        backgroundPosition: '200% center',
        duration: 4,
        repeat: -1,
        ease: 'linear',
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
  }, [startAnimation])

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[88vh] flex flex-col justify-between pt-24 pb-10 px-5 md:px-10 border-b border-[#F4F3EE]/10 overflow-hidden"
    >
      {/* Pure CSS + SVG + GSAP Animated Dusk Transmission Towers & Power Lines */}
      <PowerGridBackdrop theme={theme} startAnimation={startAnimation} />

      {/* Ambient radial voltage glow */}
      <div className="pointer-events-none absolute -top-32 right-[-10%] z-0 w-[540px] h-[540px] rounded-full bg-[#E8FF3B]/10 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-[-8%] z-0 w-[420px] h-[420px] rounded-full bg-[#00F0FF]/10 blur-[120px]" />

      {/* Main Editorial Hero */}
      <div className="relative z-10 max-w-4xl my-auto py-12 space-y-7">
        <h1
          ref={titleRef}
          className={`font-display text-5xl sm:text-7xl xl:text-[5.8rem] font-extrabold leading-[0.94] uppercase ${
            theme === 'light' ? 'text-slate-900 drop-shadow-sm' : 'text-[#F4F3EE]/85 drop-shadow-[0_2px_18px_rgba(7,8,10,0.65)]'
          }`}
        >
          <span className="char-mask block overflow-hidden">
            <span className="hero-word-reveal inline-block">FEEDER</span>
            <span className={`hero-word-reveal inline-block ml-3 ${theme === 'light' ? 'text-emerald-700' : 'text-[#E8FF3B]/90'}`}>-24</span>
          </span>
          <span className="char-mask block overflow-hidden">
            <span className={`hero-word-reveal inline-block ${theme === 'light' ? 'text-slate-800' : 'text-[#F4F3EE]/75'}`}>AUTONOMOUS</span>
          </span>
          <span className="char-mask block overflow-hidden">
            <span className={`hero-word-reveal inline-block hero-title-shimmer bg-clip-text text-transparent bg-[length:200%_auto] ${
              theme === 'light'
                ? 'bg-gradient-to-r from-sky-600 via-emerald-600 to-sky-600'
                : 'bg-gradient-to-r from-[#00F0FF] via-[#E8FF3B] to-[#00F0FF]'
            }`}>
              GRID DISPATCH
            </span>
          </span>
        </h1>

        <div className="hero-desc-reveal max-w-xl">
          <p className={`text-base sm:text-lg leading-relaxed ${
            theme === 'light'
              ? 'p-4 sm:p-5 rounded-2xl backdrop-blur-xs border bg-white/35 border-slate-200/40 text-slate-800 shadow-sm'
              : 'text-[#F4F3EE]/85 drop-shadow-[0_1px_12px_rgba(7,8,10,0.85)]'
          }`}>
            Evening control-room engine for Lahore Distribution Company. Runs trained ML models on{' '}
            <code className={`font-mono-tech text-sm px-1.5 py-0.5 rounded ${
              theme === 'light' ? 'text-slate-900 bg-white/80 border border-slate-300' : 'text-[#E8FF3B] bg-[#14171D]/80 border border-[#E8FF3B]/30'
            }`}>data/test</code>{' '}
            windows to forecast hourly feeder demand, score 6-hour trip risk, and synthesize minimum-cost load-shedding
            schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <div className="hero-btn-reveal">
            <MagneticButton
              onClick={onOpenIngest}
              cursorLabel="LOAD"
              className={`group relative inline-flex items-center gap-3 px-7 py-4 font-semibold text-sm uppercase tracking-wider rounded-full transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 ${
                theme === 'light'
                  ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-xl hover:shadow-2xl'
                  : 'bg-[#E8FF3B] text-[#07080A] hover:bg-[#f2ff75] shadow-[0_0_25px_rgba(232,255,59,0.35)] hover:shadow-[0_0_35px_rgba(232,255,59,0.55)]'
              }`}
            >
              <Zap className="w-4 h-4 fill-current transition-transform duration-300 group-hover:rotate-12" />
              <span>Load Test Folder &amp; Run Models</span>
              <ArrowDownRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1" />
            </MagneticButton>
          </div>

          <div className="hero-btn-reveal">
            <MagneticButton
              onClick={onJumpToConsole}
              cursorLabel="OPEN"
              className={`group inline-flex items-center gap-3 px-6 py-4 font-mono-tech text-xs uppercase tracking-widest rounded-full transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 ${
                theme === 'light'
                  ? 'bg-white/90 text-slate-800 border border-slate-300 hover:border-slate-500 shadow-sm hover:shadow-md'
                  : 'bg-[#14171D]/85 backdrop-blur-md text-[#F4F3EE] border border-[#F4F3EE]/15 hover:border-[#00F0FF]/60 hover:text-white'
              }`}
            >
              <Activity className={`w-4 h-4 transition-transform duration-300 group-hover:scale-110 ${theme === 'light' ? 'text-sky-600' : 'text-[#00F0FF]'}`} />
              <span>Inspect Control Room</span>
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Scroll-scrubbed horizontal kinetic ticker */}
      <div className={`relative z-10 overflow-hidden border-t pt-5 ${
        theme === 'light' ? 'border-slate-300' : 'border-[#F4F3EE]/15'
      }`}>
        <div
          ref={tickerRef}
          className={`flex items-center gap-12 whitespace-nowrap font-display text-sm sm:text-base md:text-lg font-bold tracking-[0.2em] uppercase ${
            theme === 'light' ? 'text-slate-900' : 'text-[#F4F3EE]/85'
          }`}
        >
          <span>11 KV AUTONOMOUS DISPATCH</span>
          <span className={theme === 'light' ? 'text-emerald-700' : 'text-[#E8FF3B]'}>40 FEEDERS · 5 GRID STATIONS</span>
          <span>HOURLY LOAD FORECASTING</span>
          <span>6-HOUR TRIP RISK SCORING</span>
          <span>MINIMUM-COST SHEDDING ENGINE</span>
          <span>LAHORE DISTRIBUTION COMPANY</span>
        </div>
      </div>
    </section>
  )
}

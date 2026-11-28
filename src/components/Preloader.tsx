import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

interface PreloaderProps {
  onComplete: () => void
}

const BOOT_STEPS = [
  'INITIALIZING 11 KV BUS TELEMETRY',
  'MOUNTING 5 GRID STATIONS // 40 FEEDERS',
  'ARMING ML INFERENCE PIPELINE',
  'SYNCHRONIZING DISPATCH CONSOLE',
]

export function Preloader({ onComplete }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const accentLayerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [stepIdx, setStepIdx] = useState(0)

  useEffect(() => {
    const counter = { val: 0 }

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete()
      },
    })

    // Smoothly animate progress 0 -> 100
    tl.to(counter, {
      val: 100,
      duration: 1.55,
      ease: 'power2.inOut',
      onUpdate: () => {
        const v = Math.round(counter.val)
        setProgress(v)
        if (barRef.current) {
          barRef.current.style.width = `${v}%`
        }
        if (v < 30) setStepIdx(0)
        else if (v < 65) setStepIdx(1)
        else if (v < 90) setStepIdx(2)
        else setStepIdx(3)
      },
    })
      // Fade out inner preloader telemetry
      .to(contentRef.current, {
        y: -24,
        opacity: 0,
        duration: 0.35,
        ease: 'power3.in',
      })
      // Dual-layer clip-path curtain wipe upward
      .to(
        rootRef.current,
        {
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
          duration: 0.65,
          ease: 'power4.inOut',
        },
        '-=0.1',
      )
      .to(
        accentLayerRef.current,
        {
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
          duration: 0.6,
          ease: 'power4.inOut',
        },
        '-=0.48',
      )
      .set([rootRef.current, accentLayerRef.current], { display: 'none' })

    return () => {
      tl.kill()
    }
  }, [onComplete])

  return (
    <>
      <div
        ref={accentLayerRef}
        style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' }}
        className="fixed inset-0 z-[94] bg-[#E8FF3B] pointer-events-none"
      />
      <div
        ref={rootRef}
        style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' }}
        className="fixed inset-0 z-[95] bg-[#07080A] bg-telemetry-grid flex flex-col justify-between p-6 md:p-12 select-none"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between font-mono-tech text-xs text-[#8B8F99]">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#E8FF3B] animate-ping" />
            <span className="tracking-[0.25em] text-[#F4F3EE]">FEEDER-24 // LDC</span>
          </div>
          <span>PKT (UTC+5)</span>
        </div>

        {/* Center kinetic counter & waveform */}
        <div ref={contentRef} className="my-auto max-w-2xl w-full mx-auto space-y-6">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-6xl sm:text-8xl font-extrabold tracking-tighter text-[#F4F3EE]">
              {String(progress).padStart(3, '0')}
              <span className="text-[#E8FF3B]">%</span>
            </span>
            <span className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#00F0FF]">
              11 KV GRID ENGINE
            </span>
          </div>

          {/* Progress rail */}
          <div className="w-full h-[2px] bg-[#F4F3EE]/12 overflow-hidden">
            <div ref={barRef} className="h-full w-0 bg-gradient-to-r from-[#00F0FF] to-[#E8FF3B]" />
          </div>

          <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#8B8F99]">
            <span>{BOOT_STEPS[stepIdx]}</span>
            <span className="text-[#E8FF3B]">READY</span>
          </div>
        </div>

        {/* Bottom signature */}
        <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#8B8F99] border-t border-[#F4F3EE]/10 pt-4">
          <span>LAHORE DISTRIBUTION COMPANY</span>
          <span>AUTONOMOUS DISPATCH MVP</span>
        </div>
      </div>
    </>
  )
}

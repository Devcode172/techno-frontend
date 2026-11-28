import { AlertTriangle, ShieldAlert } from 'lucide-react'
import type { FeederMeta, TaskARow } from '../types/feeder'

interface TripRiskMatrixProps {
  feeders: FeederMeta[]
  rows: TaskARow[]
  cutoff: number
  onCutoffChange: (val: number) => void
}

const BLOCK_LABELS = ['00:00–06:00', '06:00–12:00', '12:00–18:00', '18:00–24:00']

export function TripRiskMatrix({ feeders, rows, cutoff, onCutoffChange }: TripRiskMatrixProps) {
  const rowLookup = new Map<string, TaskARow>()
  for (const r of rows) {
    rowLookup.set(`${r.feeder_id}-${r.block}`, r)
  }

  const flaggedCount = rows.filter((r) => r.trip_prob >= cutoff).length

  return (
    <div className="rounded-2xl bg-[#0E1014] border border-[#F4F3EE]/12 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#FF3B30]">
            TRIP RISK TELEMETRY // 6-HOUR BLOCK TRIP RISK CLASSIFICATION
          </div>
          <h3 className="font-display text-xl md:text-2xl font-bold uppercase">
            Unplanned Trip Probability Matrix
          </h3>
        </div>

        {/* Live Threshold Tuner */}
        <div className="flex items-center gap-4 px-4 py-2.5 rounded-xl bg-[#14171D] border border-[#F4F3EE]/12">
          <div>
            <div className="font-mono-tech text-[10px] text-[#8B8F99] uppercase">CUT-OFF THRESHOLD</div>
            <div className="font-mono-tech text-sm font-bold text-[#E8FF3B]">
              {cutoff.toFixed(2)} <span className="text-[11px] text-[#8B8F99] font-normal">({flaggedCount} flags)</span>
            </div>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.85}
            step={0.01}
            value={cutoff}
            onChange={(e) => onCutoffChange(Number(e.target.value))}
            className="w-28 sm:w-36 accent-[#E8FF3B] cursor-pointer"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#F4F3EE]/12 font-mono-tech text-[11px] text-[#8B8F99] uppercase">
              <th className="py-3 pr-4">Feeder</th>
              <th className="py-3 px-3">Specs</th>
              <th className="py-3 px-3">Complaints (24h)</th>
              {BLOCK_LABELS.map((lbl, idx) => (
                <th key={lbl} className="py-3 px-2 text-center">
                  B{idx} ({lbl})
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F3EE]/8 font-mono-tech text-xs">
            {feeders.map((f) => {
              const b0 = rowLookup.get(`${f.feeder_id}-0`)
              const complaints = b0?.complaints_24h ?? 0
              return (
                <tr key={f.feeder_id} className="hover:bg-[#14171D]/60 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#F4F3EE]">{f.feeder_id}</span>
                      {f.critical === 1 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] text-[9px] uppercase">
                          CRIT
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#8B8F99]">{f.category}</div>
                  </td>
                  <td className="py-3 px-3 text-[11px] text-[#8B8F99]">
                    <div>{f.transformer_age_yrs}y xfmr · {f.loss_band} loss</div>
                    <div>Cap {f.rated_capacity_mw} MW · Wt {f.priority_weight}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ${
                        complaints >= 5
                          ? 'bg-[#FF3B30]/15 text-[#FF3B30]'
                          : 'bg-[#14171D] text-[#F4F3EE]'
                      }`}
                    >
                      {complaints >= 5 && <AlertTriangle className="w-3 h-3" />}
                      {complaints}
                    </span>
                  </td>
                  {[0, 1, 2, 3].map((b) => {
                    const row = rowLookup.get(`${f.feeder_id}-${b}`)
                    const prob = row?.trip_prob ?? 0
                    const flagged = prob >= cutoff
                    return (
                      <td key={b} className="py-2.5 px-2 text-center">
                        <div
                          className={`inline-flex flex-col items-center justify-center w-24 py-1.5 rounded-lg border transition-colors ${
                            flagged
                              ? 'bg-[#FF3B30]/20 border-[#FF3B30]/60 text-[#FF3B30]'
                              : prob >= cutoff * 0.75
                                ? 'bg-[#E8FF3B]/10 border-[#E8FF3B]/30 text-[#E8FF3B]'
                                : 'bg-[#14171D] border-[#F4F3EE]/8 text-[#8B8F99]'
                          }`}
                        >
                          <span className="font-bold">{(prob * 100).toFixed(1)}%</span>
                          <span className="text-[9px] uppercase tracking-wider flex items-center gap-1">
                            {flagged ? (
                              <>
                                <ShieldAlert className="w-2.5 h-2.5" /> TRIP=1
                              </>
                            ) : (
                              'TRIP=0'
                            )}
                          </span>
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import type {
  FeederMeta,
  ReplayHourBreakdown,
  StationDayReplaySummary,
  StationSupplyHour,
  TaskARow,
  TaskBRow,
} from '../types/feeder'

/**
 * Exact implementation of FEEDER-24 Task C Replay Rules:
 * 1. Unserved load cost: demand_mw * priority_weight
 * 2. Overload: if sum(served + pickup) > available_mw, breaker opens -> all feeders on station lose that hour
 * 3. Pick-up after outage: first hour back after k consecutive shed hours draws demand * (1 + 0.12 * min(k, 3))
 * 4. Critical feeders (critical = 1) may not be shed: instruction ignored + charged 30/hr
 * 5. Daily limit: > 6 hours off on target day -> 15 per extra hour
 * 6. No long outages: > 2 hours off in a row -> 15 per extra hour
 */
export function evaluateStationDayReplay(
  feeders: FeederMeta[],
  rows: TaskBRow[],
  supply: StationSupplyHour[],
): StationDayReplaySummary {
  const supplyMap = new Map(supply.map((s) => [s.hour, s]))

  // Group rows by feeder -> hour
  const feederHours = new Map<string, Map<number, TaskBRow>>()
  for (const r of rows) {
    if (!feederHours.has(r.feeder_id)) feederHours.set(r.feeder_id, new Map())
    feederHours.get(r.feeder_id)!.set(r.hour, r)
  }

  // Track consecutive shed hours (k) per feeder for pickup & rule 6
  const consecutiveShed = new Map<string, number>()
  const dailyOffCount = new Map<string, number>()
  const consecutiveOffTotal = new Map<string, number>()

  for (const f of feeders) {
    consecutiveShed.set(f.feeder_id, 0)
    dailyOffCount.set(f.feeder_id, 0)
    consecutiveOffTotal.set(f.feeder_id, 0)
  }

  const hourly: ReplayHourBreakdown[] = []
  const overload_hours: number[] = []
  let totalUnserved = 0
  let totalCritical = 0
  let totalDaily = 0
  let totalConsec = 0
  let pickup_hours_count = 0
  let shed_feeder_hours = 0

  for (let h = 0; h < 24; h++) {
    const sup = supplyMap.get(h)
    const available_mw = sup?.available_mw ?? 999

    let base_demand_mw = 0
    let pickup_extra_mw = 0
    let attempted_draw_mw = 0
    let hourCriticalPen = 0

    // First pass: determine who is commanded ON vs SHED, and pickup load
    const activeFeeders: Array<{ feeder: FeederMeta; demand: number; extra: number }> = []
    const shedFeeders: Array<{ feeder: FeederMeta; demand: number }> = []

    for (const f of feeders) {
      const row = feederHours.get(f.feeder_id)?.get(h)
      if (!row) continue
      const dem = row.demand_mw
      base_demand_mw += dem

      const commandedShed = row.shed === 1
      if (commandedShed && f.critical === 1) {
        // Rule 4: Critical feeder instruction ignored + 30/hr penalty
        hourCriticalPen += 30
      }

      const effectivelyShed = commandedShed && f.critical === 0
      if (effectivelyShed) {
        shedFeeders.push({ feeder: f, demand: dem })
        shed_feeder_hours += 1
      } else {
        const prevK = consecutiveShed.get(f.feeder_id) ?? 0
        const kCapped = Math.min(prevK, 3)
        const extra = prevK > 0 ? dem * (0.12 * kCapped) : 0
        if (prevK > 0) pickup_hours_count += 1
        pickup_extra_mw += extra
        attempted_draw_mw += dem + extra
        activeFeeders.push({ feeder: f, demand: dem, extra })
      }
    }

    // Rule 2: Overload check
    const overload_tripped = attempted_draw_mw > available_mw
    if (overload_tripped) overload_hours.push(h)

    let hourUnserved = 0
    let hourDailyPen = 0
    let hourConsecPen = 0

    if (overload_tripped) {
      // Every feeder on station loses this hour, critical included
      for (const f of feeders) {
        const row = feederHours.get(f.feeder_id)?.get(h)
        if (!row) continue
        hourUnserved += row.demand_mw * f.priority_weight

        // Rule 3 note: "Only hours you shed count towards k. An hour lost to an overload (rule 2) does not."
        const commandedShed = row.shed === 1 && f.critical === 0
        consecutiveShed.set(f.feeder_id, commandedShed ? (consecutiveShed.get(f.feeder_id) ?? 0) + 1 : 0)

        const offCount = (dailyOffCount.get(f.feeder_id) ?? 0) + 1
        dailyOffCount.set(f.feeder_id, offCount)
        if (offCount > 6) hourDailyPen += 15

        const consecOff = (consecutiveOffTotal.get(f.feeder_id) ?? 0) + 1
        consecutiveOffTotal.set(f.feeder_id, consecOff)
        if (consecOff > 2) hourConsecPen += 15
      }
    } else {
      for (const { feeder, demand } of shedFeeders) {
        hourUnserved += demand * feeder.priority_weight
        consecutiveShed.set(feeder.feeder_id, (consecutiveShed.get(feeder.feeder_id) ?? 0) + 1)

        const offCount = (dailyOffCount.get(feeder.feeder_id) ?? 0) + 1
        dailyOffCount.set(feeder.feeder_id, offCount)
        if (offCount > 6) hourDailyPen += 15

        const consecOff = (consecutiveOffTotal.get(feeder.feeder_id) ?? 0) + 1
        consecutiveOffTotal.set(feeder.feeder_id, consecOff)
        if (consecOff > 2) hourConsecPen += 15
      }

      for (const { feeder } of activeFeeders) {
        consecutiveShed.set(feeder.feeder_id, 0)
        consecutiveOffTotal.set(feeder.feeder_id, 0)
      }
    }

    totalUnserved += hourUnserved
    totalCritical += hourCriticalPen
    totalDaily += hourDailyPen
    totalConsec += hourConsecPen

    hourly.push({
      hour: h,
      available_mw,
      base_demand_mw,
      pickup_extra_mw,
      served_demand_mw: overload_tripped ? 0 : attempted_draw_mw,
      overload_tripped,
      unserved_cost: hourUnserved,
      critical_penalty: hourCriticalPen,
      daily_limit_penalty: hourDailyPen,
      consecutive_penalty: hourConsecPen,
      total_cost: hourUnserved + hourCriticalPen + hourDailyPen + hourConsecPen,
    })
  }

  return {
    total_cost: totalUnserved + totalCritical + totalDaily + totalConsec,
    unserved_cost: totalUnserved,
    critical_penalty: totalCritical,
    daily_limit_penalty: totalDaily,
    consecutive_penalty: totalConsec,
    overload_hours,
    pickup_hours_count,
    shed_feeder_hours,
    hourly,
  }
}

export function buildSubmissionACsv(rows: TaskARow[], cutoff: number): string {
  const header = 'row_id,trip_prob,trip_flag'
  const lines = rows.map((r) => {
    const flag = r.trip_prob >= cutoff ? 1 : 0
    return `${r.row_id},${r.trip_prob.toFixed(6)},${flag}`
  })
  return [header, ...lines].join('\n')
}

export function buildSubmissionBCsv(rows: TaskBRow[]): string {
  const header = 'row_id,demand_mw'
  const lines = rows.map((r) => `${r.row_id},${r.demand_mw.toFixed(4)}`)
  return [header, ...lines].join('\n')
}

export function buildSubmissionCCsv(rows: TaskBRow[]): string {
  const header = 'row_id,shed'
  const lines = rows.map((r) => `${r.row_id},${r.shed}`)
  return [header, ...lines].join('\n')
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

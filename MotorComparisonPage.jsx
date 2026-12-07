import React, { useMemo, useState } from 'react'
import { MOTORS, compute, f } from './physics'
import { partImage } from './PartImages'
import Navbar from './Navbar'
import './LandingPage.css'
import './MotorComparison.css'

/* Motory sú rovnaké ako v konfigurátore (physics.js), takže ID, výkon aj výsledky sedia všade. */
const kindLabel = (m) => (m.kind === 'ev' ? 'Elektrický' : m.fuel === '2T' ? '2-takt' : '4-takt')

/** Zachované kvôli spätnej kompatibilite importov. */
export const MOTORS_LIST = Object.entries(MOTORS).map(([id, m]) => ({ id, ...m, name: m.label, type: kindLabel(m) }))

/* Čo sa porovnáva. best: 'max' / 'min' = ktorá hodnota je najlepšia (zvýrazní sa oranžovo). */
const METRICS = [
  { key: 'kw',    label: 'Výkon',            unit: 'kW',     best: 'max', bar: true, fmt: (v) => f(v, 1) },
  { key: 'nm',    label: 'Krútiaci moment',  unit: 'Nm',     best: 'max', bar: true, fmt: (v) => f(v, 0) },
  { key: 'vMax',  label: 'Max. rýchlosť',    unit: 'km/h',   best: 'max', bar: true, fmt: (v) => f(v, 0) },
  { key: 't50',   label: '0–50 km/h',        unit: 's',      best: 'min',             fmt: (v) => f(v, 1) },
  { key: 'p2w',   label: 'Výkon / hmotnosť', unit: 'kW/t',   best: 'max', bar: true, fmt: (v) => f(v, 0) },
  { key: 'kg',    label: 'Hmotnosť motora',  unit: 'kg',     best: 'min',             fmt: (v) => f(v, 0) },
  { key: 'price', label: 'Cena motora',      unit: '€',      best: 'min',             fmt: (v) => f(v, 0) },
]

export default function MotorComparisonPage({ onBack, onSelectMotor }) {
  const [selected, setSelected] = useState(['2T_standard', 'electric'])

  const toggle = (id) =>
    setSelected((cur) => {
      if (cur.includes(id)) return cur.length === 1 ? cur : cur.filter((x) => x !== id)
      return [...cur, id]
    })

  /* hodnoty zo základnej zostavy s odporúčaným prevodom (elektro s rozšírenou batériou, aby ho nebrzdila) */
  const data = useMemo(() => {
    const out = {}
    for (const [id, m] of Object.entries(MOTORS)) {
      const r = compute({ motor: id, batteryType: 'extended' })
      out[id] = { kw: m.kw, nm: m.nm, vMax: r.vMax, t50: r.t50, p2w: (m.kw / r.mass) * 1000, kg: m.kg, price: m.price }
    }
    return out
  }, [])

  const ids = Object.keys(MOTORS).filter((id) => selected.includes(id))
  const maxAll = (key) => Math.max(...Object.values(data).map((d) => d[key] ?? 0))

  /* ktoré hodnoty sú najlepšie spomedzi vybraných motorov */
  const bestOf = (metric) => {
    if (!metric.best || ids.length < 2) return null
    const vals = ids.map((id) => data[id][metric.key]).filter((v) => v != null)
    if (vals.length < 2) return null
    return metric.best === 'max' ? Math.max(...vals) : Math.min(...vals)
  }

  return (
    <div className="lp mc">
      <Navbar onBack={onBack} page="Porovnanie motorov" />

      <main className="mc-main">
        <div className="mc-head">
          <h1>Porovnanie <span>motorov</span></h1>
          <p>Vyber motory, ktoré chceš porovnať.</p>
        </div>

        {/* výber motorov */}
        <div className="mc-cards" role="group" aria-label="Motory na porovnanie">
          {Object.entries(MOTORS).map(([id, m]) => {
            const on = selected.includes(id)
            const img = partImage('motor', id)
            return (
              <button key={id} className={`mc-card ${on ? 'is-on' : ''}`} onClick={() => toggle(id)} aria-pressed={on}>
                <span className="mc-card__img">
                  {img ? <img src={img} alt="" loading="lazy" draggable="false" /> : <span className="mc-ph" aria-hidden="true" />}
                </span>
                <span className="mc-card__txt">
                  <span className="mc-card__type">{kindLabel(m)}</span>
                  <span className="mc-card__name">{m.label}</span>
                  <span className="mc-card__meta">{f(m.kw, 0)} kW · {f(m.nm, 0)} Nm</span>
                </span>
                <span className="mc-card__tick" aria-hidden="true">{on ? '✓' : ''}</span>
              </button>
            )
          })}
        </div>

        {/* porovnávacia tabuľka */}
        <div className="mc-table-wrap">
          <table className="mc-table">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Parameter</span></th>
                {ids.map((id) => (
                  <th key={id} scope="col">
                    <span className="mc-th__type">{kindLabel(MOTORS[id])}</span>
                    <span className="mc-th__name">{MOTORS[id].label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS.map((mt) => {
                const best = bestOf(mt)
                const top = mt.bar ? maxAll(mt.key) : 0
                return (
                  <tr key={mt.key}>
                    <th scope="row">{mt.label}</th>
                    {ids.map((id) => {
                      const v = data[id][mt.key]
                      const isBest = best != null && v === best
                      return (
                        <td key={id} className={isBest ? 'is-best' : ''}>
                          <span className="mc-val">{v == null ? '—' : mt.fmt(v)}<small>{v == null ? '' : mt.unit}</small></span>
                          {mt.bar && v != null && (
                            <span className="mc-track" aria-hidden="true"><i style={{ width: `${Math.max(4, (v / top) * 100)}%` }} /></span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              <tr className="mc-actions">
                <th scope="row"><span className="sr-only">Akcia</span></th>
                {ids.map((id) => (
                  <td key={id}>
                    <button className="btn btn--solid mc-use" onClick={() => onSelectMotor?.(id)}>Použiť motor</button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mc-note">Hodnoty platia pre základnú zostavu s odporúčaným prevodom. Elektromotor je počítaný s rozšírenou batériou.</p>
      </main>
    </div>
  )
}
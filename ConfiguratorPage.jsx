import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, ContactShadows, Grid, Line, Html } from '@react-three/drei'
import { Box3, Vector3, Object3D } from 'three'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Model as Kart } from './Kart'
import { FRAME_TYPES } from './FrameTypes'
import { LIVERIES } from './Liveries'
import { partImage } from './PartImages'
import {
  APP_NAME, MOTORS, EXHAUST, TANK, BATTERY, WHEELS, BRAKES, CLUTCHES, PINIONS, SPROCKETS, PLASTIC,
  FRAME_DEFAULT, LIVERY_PRICE, C, f, compute, blockReason, applyChange, pitchRadius
} from './physics'
import Navbar from './Navbar'
import './ConfiguratorPage.css'

/* ============================================================
   DÁTA UI
   ============================================================ */
const BODY_COLORS = [
  { name: 'Červená', hex: '#ff0000' },
  { name: 'Modrá', hex: '#0055ff' },
  { name: 'Zelená', hex: '#00ff00' },
  { name: 'Žltá', hex: '#ffff00' },
  { name: 'Biela', hex: '#ffffff' },
  { name: 'Čierna', hex: '#111111' }
]
const WHEEL_COLORS = [
  { name: 'Šedá', hex: '#8a8a8a' },
  { name: 'Čierna', hex: '#111111' },
  { name: 'Biela', hex: '#f2f2f2' },
  { name: 'Červená', hex: '#d40000' }
]
const DEFAULT_BODY_COLOR = '#ff0000'
const sameColor = (a, b) => (a || '').slice(0, 7).toLowerCase() === (b || '').toLowerCase()

/* Jednotné formátovanie: desatinná čiarka všade, výkon výhradne v kW */
const fmt = (n, d = 1) => (n == null ? '—' : f(n, d))
const num = (n, d = 0) => f(n, d)
const eur = (n) => n.toLocaleString('sk-SK') + '\u00a0€'
const clamp01 = (x) => Math.max(0, Math.min(1, x))

const HOVER_MS = 650   // ako dlho treba držať kurzor na diele, kým sa objaví popis
const TIP_W = 300
const ACCENT = '#ff5f00'

const STUDIO = { keyIntensity: 3, rimIntensity: 2.2, fillIntensity: 0.5 }

/* ============================================================
   3D – TECHNICKÉ PROSTREDIE (mriežka + osi, bez podstavca)
   ============================================================ */
function Spot({ position, target, ...props }) {
  const ref = useRef()
  const tgt = useMemo(() => new Object3D(), [])
  useLayoutEffect(() => {
    tgt.position.set(...target)
    tgt.updateMatrixWorld()
    if (ref.current) ref.current.target = tgt
  }, [tgt, target[0], target[1], target[2]]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <primitive object={tgt} />
      <spotLight ref={ref} position={position} decay={0} {...props} />
    </>
  )
}

function Studio({ config }) {
  const group = useRef()
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const [dims, setDims] = useState(null)
  const fitted = useRef(false)

  /* pri zmene geometrie (kolesá, plasty, rám) model premeraj znova, aby mriežka sedela pod ním */
  useEffect(() => { setDims(null) }, [config.wheel, config.plastic, config.frameType])

  useFrame(() => {
    if (dims || !group.current) return
    const box = new Box3().setFromObject(group.current)
    if (box.isEmpty()) return
    const size = box.getSize(new Vector3())
    const c = box.getCenter(new Vector3())
    const s = Math.max(size.x, size.y, size.z)
    if (!isFinite(s) || s <= 0) return
    setDims({ s, minY: box.min.y, c: [c.x, c.y, c.z] })
  })

  useEffect(() => {
    if (!dims || !controls || fitted.current) return
    fitted.current = true
    const { s, c } = dims
    camera.position.set(c[0] + s * 0.9, c[1] + s * 0.65, c[2] + s * 1.4)
    camera.near = s / 100
    camera.far = s * 60
    camera.updateProjectionMatrix()
    controls.target.set(c[0], c[1] * 0.85, c[2])
    controls.update()
  }, [dims, controls, camera])

  useEffect(() => {
    const g = group.current
    if (!g) return
    g.traverse((o) => {
      if (/castrol|bottle|flask|fľaša|flasa/i.test(o.name || '')) o.visible = false
      if (!o.isMesh) return
      o.castShadow = true
      for (const m of [].concat(o.material || [])) {
        if (m && 'envMapIntensity' in m) m.envMapIntensity = 1.1
      }
    })
  }, [dims, config])

  const s = dims?.s ?? 100
  const [cx, , cz] = dims?.c ?? [0, 0, 0]
  const minY = dims?.minY ?? 0
  const L = s * 0.3
  const ox = cx - s * 0.85
  const oz = cz + s * 0.85

  return (
    <>
      <color attach="background" args={['#0a0a0b']} />
      <ambientLight intensity={0.12} />

      {/* neutrálne štúdiové odrazy – žiadne farebné žiary */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#000']} />
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#e6e8ea" position={[-7, 2, -3]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#e6e8ea" position={[7, 2, -3]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="ring" intensity={1} color="#ffffff" position={[0, 2, -8]} scale={4} />
      </Environment>

      {dims && (
        <>
          <Spot
            position={[cx, minY + s * 2.8, cz]} target={[cx, minY + s * 0.1, cz]}
            angle={0.6} penumbra={1} intensity={STUDIO.keyIntensity} color="#ffffff"
            castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
            shadow-camera-near={s * 0.5} shadow-camera-far={s * 6}
          />
          <Spot position={[cx - s * 1.6, minY + s * 0.9, cz - s * 1.4]} target={[cx, minY + s * 0.25, cz]} angle={0.55} penumbra={1} intensity={STUDIO.rimIntensity} color="#dfe4ea" />
          <Spot position={[cx + s * 1.6, minY + s * 0.9, cz - s * 1.4]} target={[cx, minY + s * 0.25, cz]} angle={0.55} penumbra={1} intensity={STUDIO.rimIntensity} color="#dfe4ea" />
          <Spot position={[cx, minY + s * 0.8, cz + s * 2.2]} target={[cx, minY + s * 0.2, cz]} angle={0.9} penumbra={1} intensity={STUDIO.fillIntensity} color="#ffffff" />

          {/* CAD mriežka */}
          <Grid
            position={[cx, minY - s * 0.002, cz]}
            infiniteGrid
            cellSize={s * 0.1}
            cellThickness={0.7}
            cellColor="#2b2b2f"
            sectionSize={s * 0.5}
            sectionThickness={1.2}
            sectionColor="#4b4b51"
            fadeDistance={s * 5}
            fadeStrength={1.6}
          />

          {/* súradnicové osi – X (smer prúdenia) signálnou oranžovou */}
          <Line points={[[ox, minY, oz], [ox + L, minY, oz]]} color={ACCENT} lineWidth={2} />
          <Line points={[[ox, minY, oz], [ox, minY + L, oz]]} color="#d6d6da" lineWidth={2} />
          <Line points={[[ox, minY, oz], [ox, minY, oz - L]]} color="#85858c" lineWidth={2} />
          <Html position={[ox + L * 1.12, minY, oz]} center><span className="axis axis--x">X</span></Html>
          <Html position={[ox, minY + L * 1.12, oz]} center><span className="axis">Y</span></Html>
          <Html position={[ox, minY, oz - L * 1.12]} center><span className="axis">Z</span></Html>

          <ContactShadows
            key={`${config.wheel}-${config.plastic}-${config.frameType}`}
            position={[cx, minY + s * 0.003, cz]} opacity={0.6} scale={s * 2.2}
            blur={2.4} far={s * 0.5} resolution={512} color="#000000" frames={60}
          />
        </>
      )}

      <group ref={group}>
        <Kart config={config} />
      </group>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={s * 0.9}
        maxDistance={s * 3.5}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI / 2 - 0.06}
      />
    </>
  )
}

/* ============================================================
   KOMPONENTY UI
   ============================================================ */
const Group = ({ title, accent, children }) => (
  <section className="group">
    <h3 className={`cfg__label ${accent ? 'cfg__label--accent' : ''}`}>{title}</h3>
    <div className="group__body">{children}</div>
  </section>
)

function PartTip({ tip, x, y }) {
  return (
    <div className="tip" role="tooltip" style={{ left: x, top: y, width: TIP_W }}>
      <div className="tip__head">
        <span className="tip__title">{tip.title}</span>
        {tip.price != null && <span className="tip__price">{eur(tip.price)}</span>}
      </div>
      {tip.desc && <p className="tip__desc">{tip.desc}</p>}
      {tip.rows?.length > 0 && (
        <dl className="tip__rows">
          {tip.rows.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}
    </div>
  )
}

/* Skupina volieb: karta dielu s miestom na obrázok + tooltip po dlhšom podržaní */
function Options({ items, value, onPick, cols }) {
  const [tip, setTip] = useState(null)
  const timer = useRef(null)

  const hide = () => {
    clearTimeout(timer.current)
    setTip(null)
  }
  const show = (item, el) => {
    clearTimeout(timer.current)
    if (!item.tip) return
    timer.current = setTimeout(() => {
      const r = el.getBoundingClientRect()
      const side = el.closest('.cfg__side')?.getBoundingClientRect()
      let x = (side ? side.right : r.right) + 12
      if (x + TIP_W > window.innerWidth - 8) x = Math.max(8, window.innerWidth - TIP_W - 8)
      const y = Math.max(60, Math.min(r.top, window.innerHeight - 340))
      setTip({ data: item.tip, x, y })
    }, HOVER_MS)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <div className={`opts ${cols ? `opts--${cols}` : ''}`} onMouseLeave={hide}>
      {items.map((o) => (
        <button
          key={o.id}
          className={`opt ${value === o.id ? 'is-on' : ''} ${o.hasImg ? 'opt--img' : ''}`}
          aria-pressed={value === o.id}
          onClick={() => { hide(); onPick(o.id, o.label) }}
          onMouseEnter={(e) => show(o, e.currentTarget)}
          onFocus={(e) => show(o, e.currentTarget)}
          onBlur={hide}
        >
          {o.hasImg && (
            <span className="opt__img">
              {o.img
                ? <img src={o.img} alt="" loading="lazy" draggable="false" />
                : <span className="opt__ph" aria-hidden="true" />}
            </span>
          )}
          <span className="opt__txt">
            <span className="opt__name">
              {o.color && <span className="dot" style={{ background: o.color }} />}
              {o.label}
            </span>
            {o.meta && <span className="opt__meta">{o.meta}</span>}
          </span>
        </button>
      ))}
      {tip && <PartTip tip={tip.data} x={tip.x} y={tip.y} />}
    </div>
  )
}

const Swatches = ({ colors, isOn, onPick }) => (
  <div className="swatches">
    {colors.map((c) => (
      <button
        key={c.hex}
        className={`swatch ${isOn(c.hex) ? 'is-on' : ''}`}
        style={{ background: c.hex }}
        title={c.name}
        aria-label={c.name}
        onClick={() => onPick(c.hex)}
      />
    ))}
  </div>
)

/** kind = druh dielu pre obrázok (kľúč v PartImages.js); bez neho karta nemá obrázok */
const toItems = (obj, meta, rows, kind) =>
  Object.entries(obj).map(([id, v]) => ({
    id,
    label: v.label,
    meta: meta?.(v),
    hasImg: !!kind,
    img: kind ? partImage(kind, id) : null,
    tip: { title: v.label, price: v.price, desc: v.desc, rows: rows?.(v) }
  }))

/* Telemetrický kanál */
const Tele = ({ label, value, unit, sub, pct }) => (
  <div className="tele">
    <div className="tele__top"><span>{label}</span><span>{unit}</span></div>
    <div className="tele__val">{value}</div>
    <div className="tele__bar" aria-hidden="true"><i style={{ width: `${Math.max(2, clamp01(pct) * 100)}%` }} /></div>
    <div className="tele__sub">{sub}</div>
  </div>
)

/* Celoobrazovkové varovanie pri voľbe, ktorá spôsobí kritický stav */
function CriticalAlert({ pending, onCancel, onForce }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-title" aria-describedby="alert-desc">
      <div className="alert__card">
        <div className="alert__bar">Kritický stav</div>
        <div className="alert__main">
          <div className="alert__icon" aria-hidden="true">!</div>
          <h2 id="alert-title">{pending.title}</h2>
          <p id="alert-desc" className="alert__choice">{pending.intro}</p>
          <ul className="alert__list">
            {pending.reasons.map((c) => (
              <li key={c.title}>
                <b>{c.title}</b>
                <span>{c.msg}</span>
              </li>
            ))}
          </ul>
          <div className="alert__actions">
            <button className="btn btn--ghost" autoFocus onClick={onCancel}>Zrušiť</button>
            <button className="btn btn--danger" onClick={onForce}>Napriek tomu zvoliť</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   OBJEDNÁVKA – prehľad → údaje → poďakovanie + faktúra
   ============================================================ */
const VAT = 0.23
const fmtDate = (d = new Date()) => d.toLocaleDateString('sk-SK')
const round2 = (n) => Math.round(n * 100) / 100

/* číslo objednávky: OBJ-RRRRMMDD-NNNNN */
function makeOrderNo() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  const rnd = String(Math.floor(Math.random() * 100000)).padStart(5, '0')
  return `OBJ-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${rnd}`
}

function buildLines(config, r) {
  const motorId = MOTORS[config.motor] ? config.motor : '2T_standard'
  const ev = r.motor.kind === 'ev'
  const fr = FRAME_TYPES.find((x) => x.id === (config.frameType || FRAME_TYPES[0].id)) || FRAME_TYPES[0]
  const frSpec = { ...FRAME_DEFAULT, ...fr }
  const livery = LIVERIES.find((l) => l.id === config.livery)
  const tankKey = config.tankType === 'extended' ? 'extended' : 'standard'
  const batKey = config.batteryType === 'extended' ? 'extended' : 'standard'
  const wheelKey = config.wheel === 'offroad' ? 'offroad' : 'standard'
  const brakeKey = config.brakeType === 'sport' ? 'sport' : 'standard'
  const drive = ev ? PINIONS[r.driveId] : CLUTCHES[r.driveId]
  const exKey = config.exhaust || 'exhaust_standard'

  const lines = [
    ['Motor', MOTORS[motorId]?.label, MOTORS[motorId]?.price],
    !ev && r.motor.fuel === '2T' && ['Výfuk', EXHAUST[exKey]?.label, EXHAUST[exKey]?.price],
    [ev ? 'Pastorok motora' : 'Odstredivá spojka', drive?.label, drive?.price],
    ['Rozeta', SPROCKETS[r.sprocketId]?.label, SPROCKETS[r.sprocketId]?.price],
    ['Rám', fr.label, frSpec.price],
    ev
      ? ['Batéria', BATTERY[batKey]?.label, BATTERY[batKey]?.price]
      : ['Palivová nádrž', TANK[tankKey]?.label, TANK[tankKey]?.price],
    ['Kolesá', WHEELS[wheelKey]?.label, WHEELS[wheelKey]?.price],
    ['Brzdy', BRAKES[brakeKey]?.label, BRAKES[brakeKey]?.price],
    ['Karoséria', r.plasticOn ? 'S plastom' : 'Bez plastu', r.plasticOn ? PLASTIC.on.price : 0],
    r.plasticOn && livery && ['Livery', livery.label, LIVERY_PRICE]
  ]
    .filter(Boolean)
    .map(([group, name, price]) => ({ group, name: name || '—', price: Number(price) || 0 }))

  /* rozdiel medzi súčtom dielov a celkovou cenou (montáž, základ, ...) */
  const diff = Math.round(r.price - lines.reduce((s, l) => s + l.price, 0))
  if (diff > 0) lines.push({ group: 'Montáž a ostatné', name: 'Zloženie a príprava', price: diff })
  return lines
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

/* Faktúra sa otvorí v novom okne a spustí tlač → „Uložiť ako PDF" */
function openInvoice(lines, r, meta = {}) {
  const { orderNo, customer } = meta
  const total = r.price
  const base = total / (1 + VAT)
  const vat = total - base
  const rows = lines
    .map((l) => `<tr><td>${esc(l.group)}</td><td>${esc(l.name)}</td><td class="r">${l.price > 0 ? eur(l.price) : 'v cene'}</td></tr>`)
    .join('')

  const buyer = customer
    ? `<div class="box"><div class="lbl">Odberateľ</div>
        <b>${esc(customer.firstName)} ${esc(customer.lastName)}</b><br>
        ${esc(customer.address)}<br>${esc(customer.zip)} ${esc(customer.city)}<br>${esc(customer.country)}<br>
        <span class="muted">${esc(customer.email)} · ${esc(customer.phone)}</span>
        ${customer.note ? `<br><span class="muted">Poznámka: ${esc(customer.note)}</span>` : ''}</div>`
    : ''

  const w = window.open('', '_blank')
  if (!w) return alert('Povoľ vyskakovacie okná pre stiahnutie faktúry.')
  w.document.write(`<!doctype html><html lang="sk"><head><meta charset="utf-8"><title>Faktúra ${esc(orderNo || '')} – ${esc(APP_NAME)}</title>
<style>
 *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;padding:40px;font-size:13px}
 header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #ff5f00;padding-bottom:16px}
 h1{margin:0;font-size:26px;letter-spacing:.06em;text-transform:uppercase} .muted{color:#666}
 .lbl{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#666;margin-bottom:4px}
 .boxes{display:flex;gap:24px;margin-top:24px} .box{flex:1;border:1px solid #ddd;padding:12px 14px;line-height:1.5}
 table{width:100%;border-collapse:collapse;margin-top:28px} th{text-align:left;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#666;border-bottom:1px solid #111;padding:8px 6px}
 td{padding:9px 6px;border-bottom:1px solid #ddd} .r{text-align:right;white-space:nowrap} th.r{text-align:right}
 .sum{margin:24px 0 0 auto;width:300px} .sum div{display:flex;justify-content:space-between;padding:6px 0}
 .sum .t{border-top:2px solid #111;margin-top:6px;padding-top:10px;font-size:18px;font-weight:700}
 .note{margin-top:40px;font-size:11px;color:#666}
 @media print{body{padding:0}}
</style></head><body>
<header>
 <div><h1>${esc(APP_NAME)}</h1><div class="muted">Konfigurácia motokáry</div></div>
 <div style="text-align:right"><b>${orderNo ? 'FAKTÚRA' : 'FAKTÚRA – NÁVRH'}</b>
  ${orderNo ? `<div>Číslo objednávky: <b>${esc(orderNo)}</b></div>` : ''}
  <div class="muted">Dátum vystavenia: ${fmtDate()}</div></div>
</header>
<div class="boxes">
 <div class="box"><div class="lbl">Dodávateľ</div><b>${esc(APP_NAME)}</b><br>Slovenská republika</div>
 ${buyer}
</div>
<table><thead><tr><th>Kategória</th><th>Položka</th><th class="r">Cena</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sum">
 <div><span>Základ dane</span><span>${eur(round2(base))}</span></div>
 <div><span>DPH ${Math.round(VAT * 100)} %</span><span>${eur(round2(vat))}</span></div>
 <div class="t"><span>Spolu s DPH</span><span>${eur(total)}</span></div>
</div>
<p class="note">Hmotnosť: ${fmt(r.mass, 1)} kg · Výkon: ${fmt(r.kw, 1)} kW · Max. rýchlosť: ${fmt(r.vMax, 0)} km/h.
${orderNo ? '' : 'Dokument je návrh vygenerovaný z konfigurátora, nie je daňovým dokladom.'}</p>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
</body></html>`)
  w.document.close()
}

/* ---------- formulár: validácia ---------- */
const EMPTY_FORM = {
  firstName: '', lastName: '', email: '', phone: '',
  address: '', city: '', zip: '', country: 'Slovensko', note: '', consent: false
}

function validate(v) {
  const e = {}
  if (v.firstName.trim().length < 2) e.firstName = 'Zadaj meno'
  if (v.lastName.trim().length < 2) e.lastName = 'Zadaj priezvisko'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Zadaj platný e-mail'
  if (!/^\+?[0-9\s]{9,16}$/.test(v.phone.trim())) e.phone = 'Zadaj platné telefónne číslo'
  if (v.address.trim().length < 3) e.address = 'Zadaj ulicu a číslo domu'
  if (v.city.trim().length < 2) e.city = 'Zadaj mesto'
  if (!/^\d{3}\s?\d{2}$/.test(v.zip.trim())) e.zip = 'PSČ v tvare 123 45'
  if (v.country.trim().length < 2) e.country = 'Zadaj krajinu'
  if (!v.consent) e.consent = 'Pre odoslanie je potrebný súhlas'
  return e
}

function Field({ id, label, value, onChange, onBlur, error, full, ...rest }) {
  const Tag = rest.as || 'input'
  const { as, ...props } = rest
  return (
    <div className={`field ${full ? 'field--full' : ''} ${error ? 'has-err' : ''}`}>
      <label htmlFor={id}>{label}{!props.optional && <em> *</em>}</label>
      <Tag
        id={id}
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        onBlur={() => onBlur(id)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'optional'))}
      />
      {error && <span id={`${id}-err`} className="field__err">{error}</span>}
    </div>
  )
}

/* indikátor krokov s popisom: hotové ✓, aktuálny zvýraznený, ďalšie tlmené */
const STEPS = ['Prehľad', 'Údaje', 'Hotovo']

function Stepper({ current }) {
  return (
    <ol className="stepper" aria-label="Priebeh objednávky">
      {STEPS.map((label, i) => {
        const n = i + 1
        const state = n < current ? 'is-done' : n === current ? 'is-current' : ''
        return (
          <li key={label} className={state} aria-current={n === current ? 'step' : undefined}>
            <span className="stepper__n">{n < current ? '✓' : n}</span>
            {label}
          </li>
        )
      })}
    </ol>
  )
}

function OrderFlow({ config, r, onClose, onComplete }) {
  const [step, setStep] = useState('summary') // 'summary' | 'form' | 'done'
  const [form, setForm] = useState(EMPTY_FORM)
  const [touched, setTouched] = useState({})
  const [orderNo, setOrderNo] = useState(null)
  const [customer, setCustomer] = useState(null)

  const lines = useMemo(() => buildLines(config, r), [config, r])
  const base = r.price / (1 + VAT)
  const vat = r.price - base
  const errors = useMemo(() => validate(form), [form])
  const show = (k) => (touched[k] ? errors[k] : undefined)

  /* Escape je nedeštruktívny: z formulára vráti na prehľad (údaje ostanú),
     len z prehľadu / poďakovania zavrie celý dialóg. */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (step === 'form') setStep('summary')
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, onClose])

  const change = (k, v) => setForm((p) => ({ ...p, [k]: v }))
  const blur = (k) => setTouched((p) => ({ ...p, [k]: true }))

  const submit = (e) => {
    e.preventDefault()
    if (orderNo) return                       // ochrana proti dvojitému odoslaniu
    if (Object.keys(errors).length) {
      setTouched(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, true])))
      document.getElementById(Object.keys(errors)[0])?.focus()
      return
    }
    const no = makeOrderNo()
    const cust = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
    setOrderNo(no)
    setCustomer(cust)
    setStep('done')
    onComplete?.({ orderNo: no, customer: cust, config, result: r, lines })
  }

  const stepNo = step === 'summary' ? 1 : step === 'form' ? 2 : 3

  return (
    <div className="alert" role="dialog" aria-modal="true" aria-labelledby="ord-title">
      <div className="alert__card order">
        <div className="alert__bar">Objednávka</div>
        <Stepper current={stepNo} />

        {/* ---------- KROK 1: prehľad (žiadne sťahovanie dokladov) ---------- */}
        {step === 'summary' && (
          <div className="order__main">
            <h2 id="ord-title">Skontroluj konfiguráciu</h2>

            <ul className="order__list">
              {lines.map((l) => (
                <li key={l.group}>
                  <div>
                    <small>{l.group}</small>
                    <b>{l.name}</b>
                  </div>
                  <span>{l.price > 0 ? eur(l.price) : 'v cene'}</span>
                </li>
              ))}
            </ul>

            <dl className="order__sum">
              <div><dt>Základ dane</dt><dd>{eur(round2(base))}</dd></div>
              <div><dt>DPH {Math.round(VAT * 100)} %</dt><dd>{eur(round2(vat))}</dd></div>
              <div className="order__total"><dt>Spolu s DPH</dt><dd>{eur(r.price)}</dd></div>
            </dl>

            <div className="order__meta">
              <span>{fmt(r.kw, 1)} kW</span>
              <span>{fmt(r.vMax, 0)} km/h</span>
              <span>{fmt(r.mass, 1)} kg</span>
            </div>

            <div className="alert__actions order__actions">
              <button className="btn btn--ghost" onClick={onClose}>Späť do konfigurátora</button>
              <button className="cta order__cta" onClick={() => setStep('form')}>Pokračovať na údaje →</button>
            </div>
          </div>
        )}

        {/* ---------- KROK 2: údaje ---------- */}
        {step === 'form' && (
          <form className="order__main" onSubmit={submit} noValidate>
            <h2 id="ord-title">Údaje na doručenie</h2>
            <p className="order__lead">Polia označené * sú povinné.</p>

            <div className="form">
              <Field id="firstName" label="Meno" value={form.firstName} onChange={change} onBlur={blur} error={show('firstName')} autoComplete="given-name" autoFocus />
              <Field id="lastName" label="Priezvisko" value={form.lastName} onChange={change} onBlur={blur} error={show('lastName')} autoComplete="family-name" />
              <Field id="email" label="E-mail" type="email" value={form.email} onChange={change} onBlur={blur} error={show('email')} autoComplete="email" placeholder="meno@email.sk" />
              <Field id="phone" label="Telefón" type="tel" value={form.phone} onChange={change} onBlur={blur} error={show('phone')} autoComplete="tel" placeholder="+421 900 000 000" />
              <Field id="address" label="Ulica a číslo domu" full value={form.address} onChange={change} onBlur={blur} error={show('address')} autoComplete="street-address" />
              <Field id="city" label="Mesto" value={form.city} onChange={change} onBlur={blur} error={show('city')} autoComplete="address-level2" />
              <Field id="zip" label="PSČ" value={form.zip} onChange={change} onBlur={blur} error={show('zip')} autoComplete="postal-code" inputMode="numeric" placeholder="123 45" />
              <Field id="country" label="Krajina" full value={form.country} onChange={change} onBlur={blur} error={show('country')} autoComplete="country-name" />
              <Field id="note" label="Poznámka" as="textarea" optional full value={form.note} onChange={change} onBlur={blur} placeholder="Voliteľné – napr. termín odovzdania" />

              <label className={`consent field--full ${show('consent') ? 'has-err' : ''}`} style={{ gridColumn: '1 / -1' }}>
                <input type="checkbox" checked={form.consent} onChange={(e) => change('consent', e.target.checked)} onBlur={() => blur('consent')} id="consent" />
                <span>Súhlasím so spracovaním osobných údajov na účely vybavenia objednávky a s obchodnými podmienkami. *{show('consent') && <><br /><b>{errors.consent}</b></>}</span>
              </label>

              <div className="form__recap">
                <span>Celková cena s DPH</span>
                <b>{eur(r.price)}</b>
              </div>
            </div>

            <div className="alert__actions order__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setStep('summary')}>← Späť na prehľad</button>
              <button type="submit" className="cta order__cta">Záväzne objednať · {eur(r.price)}</button>
            </div>
          </form>
        )}

        {/* ---------- KROK 3: hotovo – až TU má zmysel doklad ---------- */}
        {step === 'done' && customer && (
          <div className="order__main done">
            <div className="done__icon" aria-hidden="true">✓</div>
            <h2 id="ord-title">Ďakujeme!</h2>
            <p className="done__lead">Tvoja objednávka bola prijatá, {customer.firstName}. Potvrdenie pošleme na <b>{customer.email}</b>.</p>

            <div className="done__no">
              <span>Číslo objednávky</span>
              <b>{orderNo}</b>
            </div>

            <dl className="done__info">
              <div><dt>Dátum</dt><dd>{fmtDate()}</dd></div>
              <div><dt>Odberateľ</dt><dd>{customer.firstName} {customer.lastName}</dd></div>
              <div><dt>Adresa</dt><dd>{customer.address}, {customer.zip} {customer.city}, {customer.country}</dd></div>
              <div><dt>Telefón</dt><dd className="mono">{customer.phone}</dd></div>
              <div><dt>Počet položiek</dt><dd className="mono">{lines.length}</dd></div>
              <div><dt>Celkom s DPH</dt><dd className="mono">{eur(r.price)}</dd></div>
            </dl>

            <p className="done__note">Číslo objednávky si uschovaj – nájdeš ho aj na faktúre.</p>

            <div className="alert__actions order__actions">
              <button className="btn btn--ghost" onClick={() => openInvoice(lines, r, { orderNo, customer })}>Stiahnuť faktúru (PDF)</button>
              <button className="cta order__cta" onClick={onClose}>Zavrieť</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ============================================================
   STRÁNKA
   ============================================================ */
export default function ConfiguratorPage({ config, setConfig, onBack, onOrder }) {
  const [pending, setPending] = useState(null)
  const [specOpen, setSpecOpen] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const r = useMemo(() => compute(config), [config])

  /* farby a livery nemajú vplyv na fyziku – bez kontroly */
  const set = (key, value) => setConfig({ ...config, [key]: value })

  /* voľby s vplyvom na fyziku: kontrola, potom prípadné varovanie */
  const pick = (key) => (value, label) => {
    const reasons = blockReason(config, key, value)
    if (reasons) {
      setPending({
        title: 'Túto voľbu nie je možné bezpečne zvoliť',
        intro: <>Voľba <b>{label}</b> vytvorí kritický stav konfigurácie:</>,
        reasons,
        apply: () => setConfig(applyChange(config, key, value))
      })
      return
    }
    setConfig(applyChange(config, key, value))
  }
  const cancel = () => setPending(null)
  const force = () => {
    pending.apply()
    setPending(null)
  }

  const dangerList = r.checks.filter((c) => c.level === 'danger')
  const dangers = dangerList.length
  const warns = r.checks.filter((c) => c.level === 'warn').length
  const blocked = dangers > 0

  /* objednávka je pri kritickom probléme úplne zablokovaná – žiadna obchádzka */
  const order = () => {
    if (blocked) return
    setCheckout(true)
  }

  const motorId = MOTORS[config.motor] ? config.motor : '2T_standard'
  const is2T = r.motor.fuel === '2T'
  const ev = r.motor.kind === 'ev'
  const frameId = config.frameType || FRAME_TYPES[0].id

  const p2w = r.mass > 0 ? (r.kw / r.mass) * 1000 : 0   // kW/t
  const ratioFill = clamp01((r.ratio - 2) / 4) * 100

  const status = blocked ? 'bad' : warns > 0 ? 'warn' : 'ok'
  const statusText = blocked
    ? `Kritické: ${dangers}`
    : warns > 0 ? `Varovania: ${warns}` : 'Stav: v norme'

  return (
    <div className="cfg">
      {/* pevná spoločná navigácia; .cfg__bar len rezervuje horný riadok mriežky */}
      <div className="cfg__bar">
        <Navbar onBack={onBack} backLabel="Domov" page="Konfigurátor" />
      </div>

      {/* ============ ĽAVÝ PANEL ============ */}
      <aside className="cfg__side cfg__side--l">
        <Group title="Motor">
          <Options
            items={toItems(MOTORS, (m) => `${m.kw} kW · ${m.nm} Nm`, (m) => [
              ['Výkon', `${m.kw} kW`],
              ['Moment', `${m.nm} Nm`],
              ['Max. otáčky', `${num(m.rpm)} ot/min`],
              ['Účinnosť prenosu', `${Math.round(m.eta * 100)} %`],
              ['Hmotnosť', `${m.kg} kg`]
            ], 'motor')}
            value={motorId}
            onPick={pick('motor')}
          />
        </Group>

        {is2T && (
          <Group title="Výfuk">
            <Options
              items={toItems(EXHAUST, (e) => `+${eur(e.price)}`, (e) => [
                ['Výkon motora', `${e.power === 1 ? '±0' : '+' + Math.round((e.power - 1) * 100)} %`],
                ['Hmotnosť', `${num(e.kg, 1)} kg`]
              ], 'exhaust')}
              value={config.exhaust || 'exhaust_standard'}
              onPick={pick('exhaust')}
            />
          </Group>
        )}

        <Group title="Prevod">
          <div className="sublabel sublabel--first">{ev ? 'Pastorok motora' : 'Odstredivá spojka'}</div>
          {ev ? (
            <Options
              items={toItems(PINIONS, (p) => eur(p.price), (p) => [
                ['Počet zubov', `${p.teeth}`],
                ['Roztečný Ø', `${num(pitchRadius(p.teeth) * 2000, 1)} mm`],
                ['Sila v reťazi pri 45 Nm', `${num(MOTORS.electric.nm / pitchRadius(p.teeth))} N`],
                ['Hmotnosť', `${num(p.kg, 1)} kg`]
              ], 'pinion')}
              value={r.driveId}
              onPick={pick('pinion')}
            />
          ) : (
            <Options
              items={toItems(CLUTCHES, (c) => `${c.maxNm} Nm · ${eur(c.price)}`, (c) => [
                ['Počet zubov', `${c.teeth}`],
                ['Roztečný Ø', `${num(pitchRadius(c.teeth) * 2000, 1)} mm`],
                ['Max. moment', `${c.maxNm} Nm`],
                ['Max. otáčky', `${num(c.maxRpm)} ot/min`],
                ['Záber', `~${num(c.engage)} ot/min`],
                ['Hmotnosť', `${num(c.kg, 1)} kg`]
              ], 'clutch')}
              value={r.driveId}
              onPick={pick('clutch')}
            />
          )}

          <div className="sublabel">Rozeta</div>
          <Options
            items={toItems(SPROCKETS, (s) => eur(s.price), (s) => [
              ['Počet zubov', `${s.teeth}`],
              ['Roztečný Ø', `${num(pitchRadius(s.teeth) * 2000)} mm`],
              ['Materiál', s.mat],
              ['Prevod s vybraným pastorkom', `${num(s.teeth / r.gear1.teeth, 2)} : 1`],
              ['Hmotnosť', `${num(s.kg, 2)} kg`]
            ], 'sprocket')}
            value={r.sprocketId}
            onPick={pick('sprocket')}
            cols={3}
          />

          <div className="ratio">
            <div className="ratio__top">
              <span>Prevodový pomer</span>
              <b>{num(r.ratio, 2)} : 1</b>
            </div>
            <div className="ratio__bar" aria-hidden="true"><i style={{ width: `${ratioFill}%` }} /></div>
            <div className="ratio__meta">
              <span>{r.sprocket.teeth} / {r.gear1.teeth} zubov</span>
              <span>limit prevodu {fmt(r.vGearKmh, 0)} km/h</span>
            </div>
          </div>
        </Group>

        <Group title="Rám">
          <Options
            cols={1}
            items={FRAME_TYPES.map((fr) => {
              const spec = { ...FRAME_DEFAULT, ...fr }
              return {
                id: fr.id,
                label: fr.label,
                color: fr.color,
                meta: `${num(fr.kg, 1)} kg`,
                hasImg: true,
                img: partImage('frame', fr.id),
                tip: {
                  title: fr.label,
                  price: spec.price,
                  desc: fr.desc || 'Nosný rám podvozku. Jeho limit momentu určuje, aký výkon a prevod rám bezpečne zvládne.',
                  rows: [
                    ['Hmotnosť', `${num(fr.kg, 1)} kg`],
                    ['Limit momentu na kolesách', `${spec.wheelTorqueLimit} Nm`]
                  ]
                }
              }
            })}
            value={frameId}
            onPick={pick('frameType')}
          />
        </Group>

        <Group title={ev ? 'Batéria' : 'Palivová nádrž'}>
          {ev ? (
            <Options
              items={toItems(BATTERY, (b) => `${b.volts} V · ${b.ah} Ah`, (b) => [
                ['Napätie', `${b.volts} V`],
                ['Kapacita', `${b.ah} Ah (${num((b.volts * b.ah) / 1000, 2)} kWh)`],
                ['Max. výkon', `${num((b.volts * b.ah * b.cRate) / 1000, 1)} kW`],
                ['Hmotnosť', `${b.kg} kg`]
              ], 'battery')}
              value={config.batteryType === 'extended' ? 'extended' : 'standard'}
              onPick={pick('batteryType')}
            />
          ) : (
            <Options
              items={toItems(TANK, (t) => `${t.L[r.motor.fuel]} L`, (t) => [
                ['Objem', `${t.L[r.motor.fuel]} L`],
                ['Hmotnosť s palivom', `${num(t.kg + t.L[r.motor.fuel] * C.FUEL_DENSITY, 1)} kg`]
              ], `tank${r.motor.fuel}`)}
              value={config.tankType === 'extended' ? 'extended' : 'standard'}
              onPick={pick('tankType')}
            />
          )}
        </Group>

        <Group title="Kolesá">
          <Options
            items={toItems(WHEELS, null, (w) => [
              ['Priemer', `${num(w.r * 2000)} mm`],
              ['Grip μ', `${num(w.mu, 2)}`],
              ['Valivý odpor Crr', `${num(w.crr, 3)}`],
              ['Hmotnosť', `${w.kg} kg`]
            ], 'wheel')}
            value={config.wheel === 'offroad' ? 'offroad' : 'standard'}
            onPick={pick('wheel')}
          />
          <div className="sublabel">Farba kolies</div>
          <Swatches colors={WHEEL_COLORS} isOn={(h) => sameColor(config.wheelColor, h)} onPick={(h) => set('wheelColor', h)} />
        </Group>

        <Group title="Brzdy" accent>
          <Options
            items={toItems(BRAKES, (b) => `${num(b.force)} N`, (b) => [
              ['Brzdná sila', `${num(b.force)} N`],
              ['Brzdené nápravy', b.frontShare ? 'predná + zadná' : 'zadná'],
              ['Hmotnosť', `${num(b.kg, 1)} kg`]
            ], 'brake')}
            value={config.brakeType === 'sport' ? 'sport' : 'standard'}
            onPick={pick('brakeType')}
          />
        </Group>

        <Group title="Karoséria">
          <Options
            items={[
              {
                id: 'on', label: 'S plastom',
                tip: {
                  title: 'Kapotáž s plastmi', price: PLASTIC.on.price,
                  desc: 'Plasty znižujú odpor vzduchu a umožňujú vlastné farby a livery.',
                  rows: [['Cd', `${num(PLASTIC.on.cd, 2)}`], ['Hmotnosť', `${PLASTIC.on.kg} kg`]]
                }
              },
              {
                id: 'off', label: 'Bez plastu', meta: `Cd ${num(PLASTIC.off.cd, 2)}`,
                tip: {
                  title: 'Bez plastov', price: 0,
                  desc: 'Odhalený podvozok. Ľahšie, ale s vyšším odporom vzduchu a nižšou stabilitou pri vyššej rýchlosti.',
                  rows: [['Cd', `${num(PLASTIC.off.cd, 2)}`], ['Hmotnosť', '0 kg']]
                }
              }
            ]}
            value={r.plasticOn ? 'on' : 'off'}
            onPick={pick('plastic')}
          />

          {r.plasticOn && (
            <>
              <div className="sublabel">Livery</div>
              <div className="liveries">
                <button className={`livery ${!config.livery ? 'is-on' : ''}`} onClick={() => set('livery', null)}>Bez</button>
                {LIVERIES.map((l) => (
                  <button
                    key={l.id}
                    className={`livery ${config.livery === l.id ? 'is-on' : ''}`}
                    style={{ backgroundImage: `url(${l.src})` }}
                    title={`${l.label} (+${eur(LIVERY_PRICE)})`}
                    aria-label={l.label}
                    onClick={() => set('livery', l.id)}
                  />
                ))}
              </div>
              {!config.livery && (
                <>
                  <div className="sublabel">Farba karosérie</div>
                  <Swatches
                    colors={BODY_COLORS}
                    isOn={(h) => sameColor(config.color || DEFAULT_BODY_COLOR, h)}
                    onPick={(h) => set('color', h)}
                  />
                </>
              )}
            </>
          )}
        </Group>
      </aside>

      {/* ============ 3D VIEWPORT ============ */}
      <main className="cfg__view">
        <Canvas
          shadows
          dpr={[1, 2]}
          frameloop={checkout || pending ? 'never' : 'always'}
          camera={{ position: [0, 50, 150], fov: 36, near: 0.1, far: 5000 }}
          gl={{ antialias: true, toneMappingExposure: 1.1 }}
        >
          <Suspense fallback={null}>
            <Studio config={config} />
          </Suspense>
        </Canvas>
        <div className={`cfg__status is-${status}`}>{statusText}</div>
        <div className="cfg__hint">Ťahaj pre otočenie · koliesko pre zoom · podrž kurzor na diele pre detail</div>
      </main>

      {/* ============ PRAVÝ PANEL: TELEMETRIA + OBJEDNÁVKA ============ */}
      <aside className="cfg__side cfg__side--r">
        <div className="hud">
          <h3 className="cfg__label">Telemetria</h3>
          <div className="tele-grid">
            <Tele label="Výkon" unit="kW" value={fmt(r.kw, 1)} sub={`moment ${r.motor.nm} Nm`} pct={r.kw / 25} />
            <Tele label="Max. rýchlosť" unit="km/h" value={fmt(r.vMax, 0)} sub={`limit: ${r.vLimit}`} pct={r.vMax / 120} />
            <Tele label="0–50 km/h" unit="s" value={fmt(r.t50, 1)} sub={`0–80 km/h: ${r.t80 == null ? '—' : fmt(r.t80, 1) + ' s'}`} pct={r.t50 == null ? 0 : 1 - r.t50 / 10} />
            <Tele label="Výkon / hmotnosť" unit="kW/t" value={fmt(p2w, 0)} sub={`${fmt(r.mass, 0)} kg celkom`} pct={p2w / 150} />
          </div>

          <h3 className="cfg__label">Diagnostika</h3>
          <ul className="checks">
            {r.checks.map((c, i) => (
              <li key={i} className={c.level}>
                <i />
                <div>
                  <b>{c.level === 'danger' && <em>Kritické</em>}{c.title}</b>
                  <span>{c.msg}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="checkout">
          <div className="checkout__label">Celková cena</div>
          <div className="checkout__price">{eur(r.price)}</div>
          <button
            className="cta"
            onClick={order}
            disabled={blocked}
            aria-describedby={blocked ? 'order-block' : undefined}
          >
            {blocked ? 'Objednávka zablokovaná' : 'Objednať'}
          </button>
          {blocked && (
            <div id="order-block" className="checkout__block">
              <span>Odstráň kritické problémy:</span>
              <ul>
                {dangerList.map((c) => <li key={c.title}>{c.title}</li>)}
              </ul>
            </div>
          )}
        </div>

        <div className={`drawer ${specOpen ? 'is-open' : ''}`}>
          <button
            className="drawer__toggle"
            aria-expanded={specOpen}
            aria-controls="spec-body"
            onClick={() => setSpecOpen((o) => !o)}
          >
            <span>
              <b>Technické špecifikácie</b>
              <small>Podrobná špecifikácia hmotnosti a fyzikálny model</small>
            </span>
            <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 12l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" /></svg>
          </button>

          {specOpen && (
            <div id="spec-body" className="drawer__body">
              <div className="spec__title">Hmotnosť dielov</div>
              <ul className="mass">
                {r.parts.map(([name, kg]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <b>{fmt(kg)} kg</b>
                    <i style={{ width: `${(kg / r.mass) * 100}%` }} />
                  </li>
                ))}
                <li className="mass__total"><span>Spolu</span><b>{fmt(r.mass)} kg</b></li>
              </ul>

              <div className="spec__title">Fyzikálny model</div>
              <ul className="formulas">
                {r.formulas.map((fm) => (
                  <li key={fm.name}>
                    <div className="formulas__top">
                      <span className="formulas__name">{fm.name}</span>
                      <span className="formulas__val">{fm.val}</span>
                    </div>
                    <code>{fm.expr}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>

      {pending && <CriticalAlert pending={pending} onCancel={cancel} onForce={force} />}

      {checkout && (
        <OrderFlow
          config={config}
          r={r}
          onClose={() => setCheckout(false)}
          onComplete={(data) => onOrder?.(data)}
        />
      )}
    </div>
  )
}
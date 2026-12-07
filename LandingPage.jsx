import React, { useState, useMemo, useEffect, useRef, useLayoutEffect, Suspense } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows, Html, Grid } from '@react-three/drei'
import { Model } from './Kart'
import { FRAME_TYPES } from './FrameTypes'
import {
  APP_NAME, CLUTCHES, PINIONS, SPROCKETS, BRAKES, WHEELS, f, compute, applyChange
} from './physics'
import Navbar from './Navbar'
import './LandingPage.css'

/* ------------------------------------------------------------------ */
/*  Dáta                                                              */
/* ------------------------------------------------------------------ */
/* Všetky čísla na stránke sa počítajú rovnakým fyzikálnym modelom (physics.js) ako v konfigurátore. */

const PRESETS = [
  { id: 'sprint', name: 'SPRINT 4T',  kind: '4-takt', config: { motor: '4T' }, image: null },
  { id: 'junior', name: 'JUNIOR 2T',  kind: '2-takt', config: { motor: '2T_standard' }, image: null },
  { id: 'senior', name: 'SENIOR 2T',  kind: '2-takt', config: { motor: '2T_sport', brakeType: 'sport' }, image: null },
]

const HERO_COLOR = '#ff5f00' // farba karosérie v hero scéne (signálna oranžová)

const FEATURES = [
  { n: '01', icon: 'gauge',   title: 'Fyzika a telemetria v reálnom čase', text: 'Prepočet prevodu rozety a pastorka spojky, odhad maximálnej rýchlosti, brzdnej dráhy a pomeru kW/t po každej zmene.' },
  { n: '02', icon: 'warning', title: 'Kontrola konfliktov', text: 'Slabý rám pre výkonný motor, podimenzované brzdy alebo rozeta drhnúca o zem? Konfigurátor to zachytí skôr, než kartu postavíte.' },
  { n: '03', icon: 'cube',    title: '3D náhľad dielov', text: 'Rám, kolesá, plasty a farby v živom 3D zobrazení na technickej mriežke.' },
  { n: '04', icon: 'export',  title: 'Export špecifikácie', text: 'Finálny list parametrov a súhrnná cena zostavy jedným kliknutím. Objednávka sa odomkne až pri bezpečnej konfigurácii.' },
]

/* Ikony: inline SVG, bez knižnice. Štvorcové konce a ostré rohy podľa vizuálu stránky. */
const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
}

const ICONS = {
  gauge: (
    <svg {...ICON_PROPS}>
      <path d="M5.3 18.7A9.5 9.5 0 1 1 18.7 18.7" />
      <path d="M12 13l4.5-4.5" />
      <path d="M12 3v2.5M4.2 7.5l2 1.2M19.8 7.5l-2 1.2" />
      <path d="M10.5 18.7h3" />
    </svg>
  ),
  warning: (
    <svg {...ICON_PROPS}>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v5M12 17.5v.5" />
    </svg>
  ),
  cube: (
    <svg {...ICON_PROPS}>
      <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" />
      <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" />
    </svg>
  ),
  export: (
    <svg {...ICON_PROPS}>
      <path d="M6 2.5h8l4 4v15H6v-19Z" />
      <path d="M14 2.5v4h4" />
      <path d="M12 11v6M9.5 14.5 12 17l2.5-2.5" />
    </svg>
  ),
}

const PARTS = [
  { id: 'motors', name: 'Motory (4T / 2T / Elektro)', cat: 'Pohon', spec: '9 – 18 kW • Porovnanie a výber', actionType: 'motors' },
  { id: 'brakes', name: 'Brzdový systém', cat: 'Bezpečnosť', spec: 'Kontrola brzdnej dráhy voči rýchlosti', actionType: 'fyzika' },
  { id: 'frames', name: 'Pretekárske rámy', cat: 'Konštrukcia', spec: 'Limit momentu na kolesách', actionType: 'fyzika' },
  { id: 'wheels', name: 'Kolesá a pneumatiky', cat: 'Podvozok', spec: 'Priemer kolesa, grip a vplyv na prevod', actionType: 'fyzika' },
  { id: 'exhaust', name: 'Športové výfuky', cat: 'Výkon', spec: 'Optimalizácia výkonu a hmotnosti', actionType: 'fyzika' },
]

const idx = (obj, id) => Math.max(0, Object.keys(obj).indexOf(id))

/* ------------------------------------------------------------------ */
/*  Navigácia                                                         */
/* ------------------------------------------------------------------ */

/* Kotvy sekcií na tejto stránke (používa ich navbar aj footer). */
const NAV_LINKS = [
  { id: 'fyzika', label: 'Fyzika' },
  { id: 'funkcie', label: 'Funkcie' },
  { id: 'diely', label: 'Diely' },
]

/* ------------------------------------------------------------------ */
/*  Hero – technické prostredie: mriežka a osi, bez podstavca         */
/* ------------------------------------------------------------------ */

const KART_SIZE = 3.8 // dĺžka motokáry v 3D jednotkách (väčšie číslo = väčšia motokára)

/* Štúdio: technická mriežka pod károu (ukotvenie v priestore) + ostré biele obrysové svetlá. Bez osí a bez dekoratívnych čiar. */
function StudioSet() {
  return (
    <group>
      <Grid
        position={[0, -0.002, 0]}
        infiniteGrid
        cellSize={0.25}
        cellThickness={0.7}
        cellColor="#2b2b2f"
        sectionSize={1}
        sectionThickness={1.2}
        sectionColor="#4b4b51"
        fadeDistance={18}
        fadeStrength={1.6}
      />

      {/* obrysové svetlá (rim-lighting) */}
      <spotLight position={[-5, 2.8, -3]} angle={0.45} penumbra={0.5} intensity={5} decay={0} color="#ffffff" />
      <spotLight position={[3, 2.8, -5.5]} angle={0.45} penumbra={0.5} intensity={5} decay={0} color="#ffffff" />
      {/* jemné čelné svetlo, aby boli vidieť detaily dielov */}
      <spotLight position={[-4, 3.5, 6]} angle={0.7} penumbra={1} intensity={1.6} decay={0} color="#fff4e8" />
    </group>
  )
}

function SpinningKart({ config }) {
  const spin = useRef()
  const fit = useRef()

  // Po načítaní modelu ho zmeriame, prispôsobíme na KART_SIZE a posadíme na mriežku (y = 0).
  useLayoutEffect(() => {
    const s = spin.current
    const g = fit.current
    if (!s || !g) return
    const rot = s.rotation.y
    s.rotation.y = 0
    g.scale.setScalar(1)
    g.position.set(0, 0, 0)
    s.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(g)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    const k = KART_SIZE / (Math.max(size.x, size.z) || 1)
    g.scale.setScalar(k)
    g.position.set(-c.x * k, -box.min.y * k, -c.z * k)
    s.rotation.y = rot

    g.traverse((o) => {
      if (!o.isMesh || !o.material) return
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      o.castShadow = true
      o.receiveShadow = true
      mats.forEach((m) => { if ('envMapIntensity' in m) m.envMapIntensity = 1.2 })
    })
  }, [config.motor, config.color, config.frameType])

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.25 // menšie číslo = pomalšie
  })

  return (
    <group ref={spin}>
      <group ref={fit}>
        <Model config={config} />
      </group>
    </group>
  )
}

function Hero({ onStart, presets }) {
  const [i, setI] = useState(0)
  const n = presets.length
  const cur = presets[i]
  const curCfg = cur.config || { motor: cur.motor }
  const r = useMemo(() => compute(curCfg), [curCfg.motor, curCfg.brakeType]) // eslint-disable-line react-hooks/exhaustive-deps
  const presetKw = useMemo(() => presets.map((p) => compute(p.config || { motor: p.motor }).kw), [presets])
  const p2w = (r.kw / r.mass) * 1000
  const stats = [
    { k: 'Výkon', v: f(r.kw, 1), u: 'kW', pct: r.kw / 20 },
    { k: 'Prevod', v: f(r.ratio, 2), u: ': 1', pct: r.ratio / 6 },
    { k: 'Max. rýchlosť', v: f(r.vMax, 0), u: 'km/h', pct: r.vMax / 120 },
    { k: 'Výkon / hmotnosť', v: f(p2w, 0), u: 'kW/t', pct: p2w / 150 },
  ]

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') setI((v) => (v - 1 + n) % n)
      if (e.key === 'ArrowRight') setI((v) => (v + 1) % n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [n])

  return (
    <section className="hero" id="top">
      <div className="hero__bg" aria-hidden="true">
        {presets.map((p, k) => (
          <div key={p.id} className={`hero__slide ${k === i ? 'is-on' : ''}`}>
            {p.image ? <img src={p.image} alt="" /> : null}
          </div>
        ))}
        <div className="hero__vignette" />
      </div>

      <div className="hero__model">
        <Canvas
          shadows
          camera={{ position: [5.6, 2.6, 6.6], fov: 28 }}
          dpr={[1, 2]}
          gl={{ antialias: true, toneMappingExposure: 1.15 }}
          onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)}
        >
          <ambientLight intensity={0.25} />
          <spotLight
            position={[0, 9, 0]} angle={0.5} penumbra={1} intensity={55} color="#ffffff"
            castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-radius={6}
          />
          <Suspense fallback={<Html center><div className="loading">Načítavam 3D model…</div></Html>}>
            {/* neutrálne štúdiové softboxy – odlesky na laku */}
            <Environment resolution={512}>
              <Lightformer form="rect" intensity={4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 5, 1]} />
              <Lightformer form="rect" intensity={2} color="#e6e8ea" position={[-7, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 1.5, 1]} />
              <Lightformer form="rect" intensity={2} color="#e6e8ea" position={[7, 2, -1]} rotation-y={-Math.PI / 2} scale={[10, 1.5, 1]} />
              <Lightformer form="rect" intensity={2} position={[0, 3, -8]} scale={[12, 2, 1]} />
            </Environment>
            <StudioSet />
            <SpinningKart config={{ ...curCfg, frameType: FRAME_TYPES[0].id, color: HERO_COLOR }} />
            {/* ambient occlusion pod károu: tesný tmavý tieň + široký jemný */}
            <ContactShadows position={[0, 0.006, 0]} opacity={0.95} scale={9} blur={1.6} far={1.2} resolution={1024} color="#000000" />
            <ContactShadows position={[0, 0.004, 0]} opacity={0.5} scale={14} blur={3.8} far={3} resolution={512} color="#000000" />
          </Suspense>
        </Canvas>
      </div>

      <div className="hero__top">
        <div className="hero__eyebrow">Konfigurátor motokár</div>
        <h1>DEFINUJ SVOJU <span>RÝCHLOSŤ</span></h1>
        <p>Navrhni si profesionálnu motokáru bez kompromisov.</p>
        <div className="hero__cta">
          <button className="btn btn--solid btn--lg" onClick={onStart}>Konfigurovať</button>
        </div>
      </div>

      <div className="hero__bottom">
        <div className="selector-wrap">
          <div className="hero__label">Vyber konfiguráciu</div>
          <div className="selector" role="group" aria-label="Konfigurácie">
            {presets.map((p, k) => (
              <button key={p.id} className={k === i ? 'is-on' : ''} onClick={() => setI(k)} aria-pressed={k === i}>
                <span className="selector__idx">{String(k + 1).padStart(2, '0')}</span>
                <span className="selector__name">{p.name}</span>
                <span className="selector__meta">{p.kind} · {f(presetKw[k], 1)} kW</span>
              </button>
            ))}
          </div>
        </div>

        <dl className="hero__stats" aria-live="polite">
          {stats.map((st) => (
            <div key={st.k}>
              <dt>{st.k}</dt>
              <dd>{st.v}<small>{st.u}</small></dd>
              <i style={{ width: `${Math.min(100, Math.max(4, st.pct * 100))}%` }} />
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Fyzika – živý výpočet rovnakým modelom ako konfigurátor           */
/* ------------------------------------------------------------------ */

function Slider({ label, valueText, min, max, step = 1, value, onChange }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <label className="slider">
      <span className="slider__top"><span>{label}</span><b>{valueText}</b></span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        style={{ '--pct': `${Math.max(0, Math.min(100, pct))}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

function Cells({ label, items, value, onPick, cols }) {
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <div className={`cells ${cols ? `cells--${cols}` : ''}`} role="group" aria-label={label}>
        {items.map((o) => (
          <button key={o.id} className={value === o.id ? 'is-on' : ''} onClick={() => onPick(o.id)} aria-pressed={value === o.id}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Physics({ onStart }) {
  const [cfg, setCfg] = useState({ motor: '2T_standard', frameType: FRAME_TYPES[0].id, brakeType: 'standard', wheel: 'standard', plastic: 'on' })
  const r = useMemo(() => compute(cfg), [cfg])
  const ev = r.motor.kind === 'ev'

  const set = (key) => (v) => setCfg((o) => applyChange(o, key, v))
  const driveSet = ev ? PINIONS : CLUTCHES
  const driveKey = ev ? 'pinion' : 'clutch'
  const driveIds = Object.keys(driveSet)
  const sprocketIds = Object.keys(SPROCKETS)

  const dangers = r.checks.filter((c) => c.level === 'danger').length
  const warns = r.checks.filter((c) => c.level === 'warn').length
  const state = dangers ? 'bad' : warns ? 'warn' : 'ok'

  const setCustom = (k) => (v) => setCfg((o) => ({ ...o, custom: { ...(o.custom || {}), [k]: v } }))
  const resetTuning = () => setCfg((o) => {
    const n = { ...o }
    delete n.custom; delete n.clutch; delete n.pinion; delete n.sprocket
    return n
  })

  const toItems = (obj) => Object.entries(obj).map(([id, v]) => ({ id, label: v.label }))

  return (
    <section className="block" id="fyzika">
      <div className="label">01 / Fyzika a bezpečnosť</div>
      <div className="physics">

        {/* ĽAVÝ STĹPEC: voľby */}
        <div className="physics__intro">
          <h2>Konfigurácia<br />a komponenty</h2>
          <p>Zvoľ rám, brzdy a kolesá a dolaď prevod, otáčky, výkon a hmotnosť. Systém v reálnom čase prepočítava fyzikálne limity konštrukcie.</p>

          <div className="fields">
            <Cells label="Rám" items={FRAME_TYPES.map((fr) => ({ id: fr.id, label: fr.label }))} value={cfg.frameType} onPick={set('frameType')} cols={1} />
            <Cells label="Brzdový systém" items={toItems(BRAKES)} value={cfg.brakeType} onPick={set('brakeType')} />
            <Cells label="Kolesá" items={toItems(WHEELS)} value={cfg.wheel} onPick={set('wheel')} />
            <Cells label="Plasty" items={[{ id: 'on', label: 'S plastom' }, { id: 'off', label: 'Bez plastu' }]} value={cfg.plastic} onPick={set('plastic')} />
          </div>
        </div>

        {/* PRAVÝ STĹPEC: výsledky */}
        <div className="physics__demo">
          <div className="formula" aria-live="polite">
            <span>Prevod</span>
            <span>{r.sprocket.teeth} z.</span><i>/</i><span>{r.gear1.teeth} z.</span><i>=</i>
            <strong>{f(r.ratio, 2)}<em> : 1</em></strong>
          </div>

          <div className="readout">
            <div><span>Výkon</span><b>{f(r.kw, 1)}<small> kW</small></b></div>
            <div><span>Max. rýchlosť</span><b>{f(r.vMax, 0)}<small> km/h</small></b></div>
            <div><span>Brzdná dráha</span><b>{f(r.stopDist, 0)}<small> m</small></b></div>
            <div><span>Výkon / hmotnosť</span><b>{f((r.kw / r.mass) * 1000, 0)}<small> kW/t</small></b></div>
          </div>

          <ul className={`checks is-${state}`} role="status">
            {r.checks.map((c) => (
              <li key={c.title} className={c.level}>
                <i />
                <div><b>{c.level === 'danger' && <em>Kritické</em>}{c.title}</b><span>{c.msg}</span></div>
              </li>
            ))}
          </ul>

          <div className="controls">
            <Slider
              label="Rozeta"
              valueText={`${r.sprocket.teeth} zubov`}
              min={0} max={sprocketIds.length - 1}
              value={idx(SPROCKETS, r.sprocketId)}
              onChange={(k) => setCfg((o) => ({ ...o, sprocket: sprocketIds[k] }))}
            />
            <Slider
              label={ev ? 'Pastorok' : 'Odstredivá spojka'}
              valueText={`${r.gear1.teeth} zubov`}
              min={0} max={driveIds.length - 1}
              value={idx(driveSet, r.driveId)}
              onChange={(k) => setCfg((o) => ({ ...o, [driveKey]: driveIds[k] }))}
            />
            <Slider
              label="Otáčky"
              valueText={`${f(cfg.custom?.rpm ?? r.motor.rpm, 0)} ot/min`}
              min={3000} max={14000} step={500}
              value={cfg.custom?.rpm ?? r.motor.rpm}
              onChange={setCustom('rpm')}
            />
            <Slider
              label="Výkon"
              valueText={`${f(cfg.custom?.kw ?? r.motor.kw, 1)} kW`}
              min={4} max={25} step={0.5}
              value={cfg.custom?.kw ?? r.motor.kw}
              onChange={setCustom('kw')}
            />
            <Slider
              label="Hmotnosť"
              valueText={`${f(cfg.custom?.mass ?? r.mass, 0)} kg`}
              min={110} max={220}
              value={cfg.custom?.mass ?? Math.round(r.mass)}
              onChange={setCustom('mass')}
            />
            <button className="reset" onClick={resetTuning}>Obnoviť predvolené</button>
          </div>

          <p className="note">Model počíta s odporom vzduchu, valivým odporom, trakciou, momentom na kolesách, silou v reťazi a brzdnou dráhou z maximálnej rýchlosti.</p>
          <button className="btn btn--line" onClick={onStart}>Pokračovať v konfigurátore</button>
        </div>

      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Ostatné komponenty                                                */
/* ------------------------------------------------------------------ */

function Features() {
  return (
    <section className="block" id="funkcie">
      <div className="label">02 / Prečo konfigurátor</div>
      <ul className="rows">
        {FEATURES.map((ft) => (
          <li className="row" key={ft.n}>
            <span className="row__lead">
              <span className="row__n">{ft.n}</span>
              <span className="row__icon">{ICONS[ft.icon]}</span>
            </span>
            <h3>{ft.title}</h3>
            <p>{ft.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Parts({ onSelectPart }) {
  return (
    <section className="block" id="diely">
      <div className="label">03 / Diely</div>
      <ul className="rows rows--parts">
        {PARTS.map((p) => (
          <li key={p.id}>
            <button className="row row--btn" onClick={() => onSelectPart(p.actionType)}>
              <span className="row__n">{p.cat}</span>
              <h3>{p.name}</h3>
              <p>{p.spec}</p>
              <span className="row__go" aria-hidden="true">→</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Outro({ onStart }) {
  return (
    <section className="outro">
      <h2>POSTAV SI <span>SVOJU.</span></h2>
      <button className="btn btn--solid btn--lg" onClick={onStart}>Spustiť 3D konfigurátor</button>
    </section>
  )
}

function Footer({ links, onOpenContact }) {
  return (
    <footer className="footer">
      {/* pomaly stúpajúci oranžový „oheň“ v rozmazaní, smerom nahor do čierna */}
      <div className="footer__fire" aria-hidden="true"><i /><i /><i /><i /></div>

      <div className="footer__inner">
        <div className="footer__top">
          <div className="footer__brand">
            <div className="logo"><i />{APP_NAME}</div>
            <p>Maturitný projekt / Ročníková práca 2026</p>
          </div>

          <div className="footer__cols">
            <nav className="footer__col" aria-label="Sekcie stránky">
              <h4>Stránka</h4>
              {NAV_LINKS.map((l) => <a key={l.id} href={`#${l.id}`}>{l.label}</a>)}
            </nav>
            <nav className="footer__col" aria-label="Projekt">
              <h4>Projekt</h4>
              <a href={links.github} target="_blank" rel="noreferrer">GitHub</a>
              <a href={links.docs}>Dokumentácia</a>
              <a href="#kontakt" onClick={(e) => { e.preventDefault(); onOpenContact() }}>Kontakt</a>
            </nav>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© 2026 {APP_NAME}</span>
          <a href="#top">Späť hore ↑</a>
        </div>
      </div>
    </footer>
  )
}

export default function LandingPage({
  onStart = () => {},
  onOpenMotors = null,
  onOpenContact = () => {},
  presets = PRESETS,
  links = { github: 'https://github.com/', docs: '/docs' },
}) {
  const handlePartClick = (actionType) => {
    if (actionType === 'motors' && typeof onOpenMotors === 'function') {
      onOpenMotors()
    } else {
      document.getElementById('fyzika')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Kotvy sekcií + Kontakt (odkaz na samostatnú stránku, nie kotva)
  const navLinks = [...NAV_LINKS, { id: 'kontakt', label: 'Kontakt', onClick: onOpenContact }]

  return (
    <div className="lp">
      <Navbar links={navLinks} cta={{ label: 'Konfigurovať', onClick: onStart }} />
      <main>
        <Hero onStart={onStart} presets={presets} />
        <Physics onStart={onStart} />
        <Features />
        <Parts onSelectPart={handlePartClick} />
        <Outro onStart={onStart} />
      </main>
      <Footer links={links} onOpenContact={onOpenContact} />
    </div>
  )
}
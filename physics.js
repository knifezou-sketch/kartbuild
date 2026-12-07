import { FRAME_TYPES } from './FrameTypes'

export const APP_NAME = 'KartBuilder'

/* ============================================================
   KONŠTANTY
   POZOR: väčšina limitov a súčiniteľov je ORIENTAČNÝ ODHAD, nie meranie.
   Model nenahrádza skutočnú kontrolu káry.
   ============================================================ */
export const C = {
  G: 9.81,
  RHO: 1.225,           // hustota vzduchu [kg/m³]
  A: 0.62,              // čelná plocha kára + pilot (vzpriamený) [m²]
  DRIVER: 75,           // pilot [kg]
  REAR_LOAD: 0.6,       // podiel hmotnosti na poháňanej náprave
  K_WHEELS: 0.04,       // zotrvačnosť kolies, nápravy a pneumatík (+4 % hmotnosti)
  K_DRIVE: 0.0025,      // zotrvačnosť motora a spojky, rastie s kvadrátom prevodu: k = K_WHEELS + K_DRIVE·i²
  TIRE_SAG: 0.97,       // statický (zaťažený) polomer kolesa / geometrický polomer
  CLUTCH_SLIP: 0.6,     // ODHAD: podiel hnacej sily, ktorý prenesie preklzujúca odstredivá spojka pod otáčkami zopnutia
  FUEL_DENSITY: 0.74,   // [kg/L]
  EQUIPMENT: 13,        // sedadlo, riadenie, náprava, reťaz, pedále [kg]
  CHAIN_PITCH: 0.0127,  // rozstup reťaze 428 [m]
  CHAIN_LIMIT: 1800,    // pracovná záťaž reťaze [N] (odhad)
  CHAIN_PRICE: 45,      // reťaz [€]
  GROUND_DANGER: 0.006, // min. svetlosť rozety nad zemou [m] (so stlačenou pneumatikou)
  GROUND_WARN: 0.010,
  STOP_WARN: 60,        // brzdná dráha z vmax [m]
  STOP_DANGER: 75,
  V_WARN: 100,          // km/h – konzervatívny odporúčaný limit pre domáci rám bez prítlaku (heuristika, nie fyzikálna hranica)
  V_DANGER: 120,
  V_OPEN_WARN: 90,      // otvorený rám (bez plastov)
  V_OPEN_DANGER: 110
}

/** Formát čísla so slovenskou desatinnou čiarkou – používa sa VŠADE (UI aj texty varovaní). */
export const f = (n, d = 1) =>
  Number(n).toLocaleString('sk-SK', { minimumFractionDigits: d, maximumFractionDigits: d })

/* ============================================================
   DÁTOVÁ ŠTRUKTÚRA DIELOV
   nm = špičkový moment motora (pri nižších otáčkach ako je bod max. výkonu)
   ============================================================ */
export const MOTORS = {
  '2T_standard': {
    label: '2T Štandard', kind: 'ice', fuel: '2T', kw: 11, nm: 14, rpm: 9000, kg: 15, price: 1200, eta: 0.88,
    desc: 'Dvojtaktný motor na bežnú jazdu. Jednoduchý, ľahký a s dobrou odozvou v strednom pásme otáčok.'
  },
  '2T_sport': {
    label: '2T Šport', kind: 'ice', fuel: '2T', kw: 18, nm: 22, rpm: 10500, kg: 16, price: 2100, eta: 0.88,
    desc: 'Športový dvojtakt s vysokým výkonom a ostrým nástupom. Kladie nároky na brzdy, rám, spojku aj reťaz.'
  },
  '4T': {
    label: '4T Motor', kind: 'ice', fuel: '4T', kw: 9, nm: 17, rpm: 7000, kg: 22, price: 800, eta: 0.88,
    desc: 'Štvortaktný motor s plynulým priebehom momentu a nízkou spotrebou. Ťažší, ale nenáročný na údržbu.'
  },
  electric: {
    label: 'Elektrický', kind: 'ev', kw: 12, nm: 45, rpm: 6000, kg: 14, price: 2600, eta: 0.92,
    desc: 'Elektromotor s plným momentom od nuly. Bez spojky a výfuku, výkon však obmedzuje batéria.'
  }
}

/* Predvolený prevod pre každý motor (odstredivá spojka / pastorok + rozeta) */
const DEFAULT_DRIVE = {
  '2T_standard': { drive: 'clutch_12', sprocket: 'sprocket_60' },
  '2T_sport':    { drive: 'clutch_14', sprocket: 'sprocket_60' },
  '4T':          { drive: 'clutch_12', sprocket: 'sprocket_50' },
  electric:      { drive: 'pinion_20', sprocket: 'sprocket_44' }
}

/* Odstredivá spojka – pastorok na hriadeli motora (len spaľovacie motory) */
export const CLUTCHES = {
  clutch_12: { label: '12 zubov', teeth: 12, kg: 0.8, price: 70,  maxNm: 20, maxRpm: 10000, engage: 3600,
    desc: 'Ľahká spojka s malým pastorkom. Krátky prevod a ostrý rozjazd, no najvyššia sila v reťazi a najnižšia nosnosť.' },
  clutch_14: { label: '14 zubov', teeth: 14, kg: 0.9, price: 85,  maxNm: 26, maxRpm: 11000, engage: 3800,
    desc: 'Univerzálna spojka, vhodná aj pre športový dvojtakt. Vyvážený pomer medzi zrýchlením a maximálnou rýchlosťou.' },
  clutch_16: { label: '16 zubov', teeth: 16, kg: 1.0, price: 95,  maxNm: 26, maxRpm: 11000, engage: 4000,
    desc: 'Väčší pastorok znamená dlhší prevod, vyššiu rýchlosť a šetrnejšiu reťaz na úkor zrýchlenia.' },
  clutch_18: { label: '18 zubov', teeth: 18, kg: 1.1, price: 130, maxNm: 32, maxRpm: 12000, engage: 4200,
    desc: 'Pretekárska spojka s najvyššou nosnosťou a otáčkami. Najdlhší prevod, vhodná pre výkonné motory.' }
}

/* Pastorok motora – elektrický pohon (bez spojky) */
export const PINIONS = {
  pinion_12: { label: '12 zubov', teeth: 12, kg: 0.3, price: 25,
    desc: 'Najmenší pastorok. Veľmi krátky prevod, ale pri vysokom momente motora extrémne zaťažuje reťaz aj rám.' },
  pinion_14: { label: '14 zubov', teeth: 14, kg: 0.4, price: 28,
    desc: 'Krátky prevod pre svižný rozjazd. Reťaz je pri 45 Nm už výrazne zaťažená.' },
  pinion_17: { label: '17 zubov', teeth: 17, kg: 0.5, price: 32,
    desc: 'Stredný pastorok. Pri väčšej rozete môže prekročiť limit momentu rámu.' },
  pinion_20: { label: '20 zubov', teeth: 20, kg: 0.6, price: 38,
    desc: 'Odporúčaný pastorok pre elektromotor. Dlhší prevod šetrí reťaz aj rám.' }
}

/* Rozeta na zadnej náprave */
export const SPROCKETS = {
  sprocket_40: { label: '40 zubov', teeth: 40, kg: 0.65, price: 36, mat: 'hliník 7075',
    desc: 'Najmenšia rozeta. Veľmi dlhý prevod a veľká svetlosť nad zemou.' },
  sprocket_44: { label: '44 zubov', teeth: 44, kg: 0.75, price: 40, mat: 'hliník 7075',
    desc: 'Malá rozeta pre dlhý prevod. Odporúčaná pre elektromotor.' },
  sprocket_50: { label: '50 zubov', teeth: 50, kg: 0.95, price: 46, mat: 'hliník 7075',
    desc: 'Stredná rozeta. Odporúčaná pre 4T motor s 12-zubovou spojkou (4,17 : 1).' },
  sprocket_56: { label: '56 zubov', teeth: 56, kg: 1.15, price: 52, mat: 'hliník 7075',
    desc: 'Univerzálna rozeta. S 14-zubovou spojkou dáva prevod 4,0 : 1.' },
  sprocket_60: { label: '60 zubov', teeth: 60, kg: 1.3, price: 58, mat: 'hliník 7075',
    desc: 'Odporúčaná pre dvojtakty. S 12-zubovou spojkou dáva 5,0 : 1, so 14-zubovou 4,29 : 1.' },
  sprocket_64: { label: '64 zubov', teeth: 64, kg: 1.5, price: 66, mat: 'hliník 7075',
    desc: 'Najväčšia rozeta. Maximálne zrýchlenie, no so základnými kolesami drhne o zem.' }
}

export const EXHAUST = {
  exhaust_standard: { label: 'Štandardný', kg: 2.0, price: 150, power: 1.0,
    desc: 'Továrenský výfuk. Tichší a spoľahlivý, bez zmeny výkonu.' },
  exhaust_sport:    { label: 'Športový',   kg: 1.5, price: 350, power: 1.1,
    desc: 'Ladený rezonančný výfuk. Zvyšuje výkon aj moment o 10 % a šetrí 0,5 kg.' }
}

export const TANK = {
  standard: { label: 'Obyčajná',  kg: 1.2, price: 80,  L: { '2T': 6, '4T': 5 },
    desc: 'Základná nádrž. Nižšia hmotnosť, kratší dojazd.' },
  extended: { label: 'Rozšírená', kg: 1.8, price: 160, L: { '2T': 9, '4T': 8 },
    desc: 'Väčšia nádrž pre dlhé jazdy. Palivo pridáva hmotnosť.' }
}

export const BATTERY = {
  standard: { label: 'Obyčajná',  volts: 48, ah: 20, kg: 9,  price: 900,  cRate: 8,
    desc: 'Ľahká batéria s obmedzeným prúdom. Nedokáže naplno využiť motor, obmedzuje výkon aj moment.' },
  extended: { label: 'Rozšírená', volts: 48, ah: 40, kg: 17, price: 1700, cRate: 8,
    desc: 'Dvojnásobná kapacita a vyšší výkon. Ťažšia, ale motor beží naplno.' }
}

export const WHEELS = {
  standard: { label: 'Základné', kg: 10, price: 220, r: 0.14, mu: 1.1,  crr: 0.018,
    desc: 'Cestné pneumatiky s vysokým gripom a nízkym valivým odporom.' },
  offroad:  { label: 'Offroad',  kg: 12, price: 340, r: 0.16, mu: 0.85, crr: 0.026,
    desc: 'Väčšie terénne kolesá. Nižší grip a vyšší valivý odpor, väčšia svetlosť.' }
}

/* frontShare = podiel hmotnosti na brzdených predných kolesách (základná brzda brzdí len zadnú nápravu) */
export const BRAKES = {
  standard: { label: 'Obyčajný', kg: 3.5, price: 150, force: 900,  frontShare: 0,
    desc: 'Jeden kotúč na zadnej náprave. Postačuje pre bežnú jazdu, pri vyšších rýchlostiach má dlhú brzdnú dráhu.' },
  sport:    { label: 'Športový', kg: 4.5, price: 420, force: 1500, frontShare: 0.3,
    desc: 'Zadný aj predný kotúč. Brzdí na oboch nápravách, výrazne kratšia brzdná dráha.' }
}

/* Cd je vztiahnuté na čelnú plochu C.A. Otvorený kart s pilotom má vysoký odpor. */
export const PLASTIC = {
  on:  { kg: 5, price: 300, cd: 1.35 },
  off: { kg: 0, price: 0,   cd: 1.65 }
}
export const LIVERY_PRICE = 120

/* kg = záložná hmotnosť rámu (ODHAD), použije sa len ak rám vo FrameTypes nemá vlastné `kg` */
export const FRAME_DEFAULT = { price: 650, wheelTorqueLimit: 120, kg: 8 }

/** Pre Kart.jsx: rovnomerné zväčšenie kolesa vzhľadom na základné (offroad = 1,143×). */
export const wheelVisualScale = (config) =>
  WHEELS[config.wheel === 'offroad' ? 'offroad' : 'standard'].r / WHEELS.standard.r

/* ============================================================
   POMOCNÉ FUNKCIE
   ============================================================ */
const kmh = (v) => v * 3.6
const rpmOf = (v, ratio, r) => ((v * ratio) / r) * (60 / (2 * Math.PI))

/** Polomer rozstupovej kružnice ozubeného kolesa [m] */
export const pitchRadius = (z) => C.CHAIN_PITCH / (2 * Math.sin(Math.PI / z))

/** Zmena konfigurácie. Pri výmene motora sa prevod vráti na odporúčaný. */
export function applyChange(config, key, value) {
  const next = { ...config, [key]: value }
  if (key === 'motor') {
    delete next.clutch
    delete next.pinion
    delete next.sprocket
    delete next.custom
  }
  return next
}

function vMaxByPower(pWheel, mass, cd, crr) {
  let lo = 0, hi = 100
  for (let i = 0; i < 60; i++) {
    const v = (lo + hi) / 2
    const need = crr * mass * C.G * v + 0.5 * C.RHO * cd * C.A * v ** 3
    need < pWheel ? (lo = v) : (hi = v)
  }
  return lo
}

/**
 * Čas na dosiahnutie vTarget.
 * Pod rýchlosťou zopnutia vEngage (odstredivá spojka preklzuje) pôsobí len fLaunch,
 * nad ňou plná hnacia sila fTorque. Pre elektromotor je vEngage = 0.
 */
function timeTo(vTarget, vMax, vGear, mass, cd, crr, fTorque, fLaunch, vEngage, pWheel, fGrip, kRot) {
  if (vTarget >= vMax * 0.99) return null
  const dt = 0.02
  let v = 0, t = 0
  while (v < vTarget && t < 120) {
    const safeV = Math.max(v, 0.5)
    const fAvail = v < vEngage ? fLaunch : fTorque
    const drive = v >= vGear ? 0 : Math.min(fAvail, pWheel / safeV, fGrip)
    const res = crr * mass * C.G + 0.5 * C.RHO * cd * C.A * v * v
    const acc = (drive - res) / (mass * (1 + kRot))
    v += acc * dt
    if (v < 0) v = 0
    t += dt
  }
  return t >= 120 ? null : t
}

/* ============================================================
   VÝPOČET
   ============================================================ */
export function compute(config) {
  const motorId = MOTORS[config.motor] ? config.motor : '2T_standard'
  const baseMotor = MOTORS[motorId]
  /* voliteľné ručné doladenie (posuvníky na landing page): config.custom = { kw, rpm, mass } */
  const custom = config.custom || {}
  const kwSet = custom.kw > 0 ? custom.kw : baseMotor.kw
  const rpmSet = custom.rpm > 0 ? custom.rpm : baseMotor.rpm
  const motor = {
    ...baseMotor,
    kw: kwSet,
    rpm: rpmSet,
    nm: baseMotor.nm * (kwSet / baseMotor.kw) * (baseMotor.rpm / rpmSet) // M = P / ω
  }
  const ev = motor.kind === 'ev'
  const dflt = DEFAULT_DRIVE[motorId]

  const frame = FRAME_TYPES.find((fr) => fr.id === (config.frameType || FRAME_TYPES[0].id)) || FRAME_TYPES[0]
  const frameKgMissing = !Number.isFinite(frame.kg)
  const frameSpec = { ...FRAME_DEFAULT, ...frame, kg: frameKgMissing ? FRAME_DEFAULT.kg : frame.kg }
  const wheel = WHEELS[config.wheel === 'offroad' ? 'offroad' : 'standard']
  const brake = BRAKES[config.brakeType === 'sport' ? 'sport' : 'standard']
  const plasticOn = config.plastic !== 'off'
  const plastic = PLASTIC[plasticOn ? 'on' : 'off']
  const is2T = motor.fuel === '2T'
  const exhaust = is2T ? EXHAUST[config.exhaust] || EXHAUST.exhaust_standard : null
  const tank = ev ? null : TANK[config.tankType === 'extended' ? 'extended' : 'standard']
  const battery = ev ? BATTERY[config.batteryType === 'extended' ? 'extended' : 'standard'] : null
  const fuelL = tank ? tank.L[motor.fuel] : 0

  /* efektívny (zaťažený) polomer kolesa – JEDEN polomer pre rýchlosť, silu, otáčky aj svetlosť */
  const rEff = wheel.r * C.TIRE_SAG

  /* ---- prevod: pastorok/spojka + rozeta ---- */
  const driveSet = ev ? PINIONS : CLUTCHES
  const wantedDrive = ev ? config.pinion : config.clutch
  const driveId = driveSet[wantedDrive] ? wantedDrive : dflt.drive
  const sprocketId = SPROCKETS[config.sprocket] ? config.sprocket : dflt.sprocket
  const gear1 = driveSet[driveId]
  const sprocket = SPROCKETS[sprocketId]
  const ratio = sprocket.teeth / gear1.teeth

  /* ---- hmotnosť ---- */
  const parts = [
    ['Pilot', C.DRIVER],
    ['Podvozok (sedadlo, riadenie, náprava, reťaz)', C.EQUIPMENT],
    ['Rám', frameSpec.kg],
    ['Motor', motor.kg],
    [ev ? 'Pastorok motora' : 'Odstredivá spojka', gear1.kg],
    ['Rozeta', sprocket.kg],
    ...(exhaust ? [['Výfuk', exhaust.kg]] : []),
    ...(tank ? [['Nádrž + palivo', tank.kg + fuelL * C.FUEL_DENSITY]] : []),
    ...(battery ? [['Batéria', battery.kg]] : []),
    ['Kolesá', wheel.kg],
    ['Brzdy', brake.kg],
    ['Plasty', plastic.kg]
  ]
  const partsSum = parts.reduce((s, [, kg]) => s + kg, 0)
  const massManual = custom.mass > 0
  const mass = massManual ? custom.mass : partsSum

  /* ---- cena ---- */
  const price =
    frameSpec.price + motor.price + (exhaust?.price || 0) + (tank?.price || 0) + (battery?.price || 0) +
    gear1.price + sprocket.price + C.CHAIN_PRICE +
    wheel.price + brake.price + plastic.price + (plasticOn && config.livery ? LIVERY_PRICE : 0)

  /* ---- výkon, moment a sily ----
     Výfuk aj batéria upravujú výkon A moment, takže ich vidia všetky kontroly nižšie. */
  const exhaustPower = exhaust?.power || 1
  const kwRaw = motor.kw * exhaustPower
  const battKw = battery ? (battery.volts * battery.ah * battery.cRate) / 1000 : Infinity
  const battFactor = Math.min(1, battKw / kwRaw)          // prúdový limit obmedzuje moment približne lineárne
  const kw = Math.min(kwRaw, battKw)
  const nm = motor.nm * exhaustPower * battFactor          // efektívny špičkový moment motora [Nm]
  const nmTxt = Number.isInteger(nm) ? String(nm) : f(nm, 1)

  const pWheel = kw * 1000 * motor.eta
  const wheelTorque = nm * ratio * motor.eta               // moment na kolesách [Nm]
  const fTorque = wheelTorque / rEff                       // hnacia sila pri plnom momente [N]
  const fLaunch = ev ? fTorque : fTorque * C.CLUTCH_SLIP   // sila pri rozjazde (spojka preklzuje)
  const fGrip = wheel.mu * mass * C.G * C.REAR_LOAD

  /* ---- reťaz a rozeta ---- */
  const chainF = nm / pitchRadius(gear1.teeth)             // sila v reťazi [N]
  const clearance = rEff - (pitchRadius(sprocket.teeth) + 0.004) // svetlosť rozety nad zemou so stlačenou pneumatikou [m]

  /* ---- rýchlosť: rovnováha výkonu a odporu (valivý + aerodynamický) ---- */
  const vPower = vMaxByPower(pWheel, mass, plastic.cd, wheel.crr)
  const vGear = ((motor.rpm * 2 * Math.PI) / 60) * rEff / ratio
  const vMax = Math.min(vPower, vGear)

  /* rýchlosť, pri ktorej sa odstredivá spojka zopne */
  const vEngage = ev ? 0 : ((gear1.engage * 2 * Math.PI) / 60) * rEff / ratio

  const kRot = C.K_WHEELS + C.K_DRIVE * ratio ** 2   // ekvivalent rotujúcich hmôt závisí od prevodu
  const args = [vMax, vGear, mass, plastic.cd, wheel.crr, fTorque, fLaunch, vEngage, pWheel, fGrip, kRot]
  const t50 = timeTo(50 / 3.6, ...args)
  const t80 = timeTo(80 / 3.6, ...args)

  /* ---- brzdenie z vmax (základná brzda len zadná náprava) ---- */
  const aCap = wheel.mu * C.G * (C.REAR_LOAD + brake.frontShare)
  const aBrake = Math.min(brake.force / mass, aCap)
  const stopDist = aBrake > 0 ? (vMax ** 2) / (2 * aBrake) : 0

  const fAero = 0.5 * C.RHO * plastic.cd * C.A * vMax ** 2
  const fRoll = wheel.crr * mass * C.G
  const a0 = (Math.min(fLaunch, fGrip) - fRoll) / (mass * (1 + kRot))
  const rpmAtVmax = rpmOf(vMax, ratio, rEff)
  const vKmh = kmh(vMax)

  const formulas = [
    { name: 'Hmotnosť', expr: massManual ? `M zadaná ručne (súčet dielov by bol ${f(partsSum)} kg)` : 'M = Σ mᵢ', val: `${f(mass)} kg` },
    { name: 'Prevodový pomer', expr: `i = Z_rozeta / Z_${ev ? 'pastorok' : 'spojka'} = ${sprocket.teeth} / ${gear1.teeth}`, val: `${f(ratio, 2)} : 1` },
    { name: 'Efektívny polomer kolesa', expr: `r_eff = r·k_sag = ${f(wheel.r, 3)}·${f(C.TIRE_SAG, 2)}`, val: `${f(rEff * 1000, 0)} mm` },
    { name: 'Odpor vzduchu', expr: `F_aero = ½·ρ·Cd·A·v² = 0,5·${f(C.RHO, 3)}·${f(plastic.cd, 2)}·${f(C.A, 2)}·${f(vMax, 1)}²`, val: `${f(fAero, 0)} N` },
    { name: 'Valivý odpor', expr: `F_roll = Crr·m·g = ${f(wheel.crr, 3)}·${f(mass, 0)}·${f(C.G, 2)}`, val: `${f(fRoll, 0)} N` },
    { name: 'Výkon na kolesách', expr: `P = P_motor·η = ${f(kw)} kW·${f(motor.eta, 2)}`, val: `${f(pWheel / 1000)} kW` },
    { name: 'Moment na kolesách', expr: `T_kolesa = T·i·η = ${nmTxt}·${f(ratio, 2)}·${f(motor.eta, 2)}`, val: `${f(wheelTorque, 0)} Nm` },
    { name: 'Sila pri plnom momente', expr: `F = T·i·η / r_eff = ${nmTxt}·${f(ratio, 2)}·${f(motor.eta, 2)} / ${f(rEff, 3)}`, val: `${f(fTorque, 0)} N` },
    ...(ev ? [] : [{ name: 'Zopnutie spojky', expr: `v = n_zopnutia·2π/60 · r_eff / i, pod ním ${f(C.CLUTCH_SLIP * 100, 0)} % sily (odhad)`, val: `${f(kmh(vEngage), 0)} km/h` }]),
    { name: 'Sila v reťazi', expr: `F_reťaz = T / r_pastorok = ${nmTxt} / ${f(pitchRadius(gear1.teeth) * 1000)} mm`, val: `${f(chainF, 0)} N` },
    { name: 'Rovnováha vmax', expr: 'P = (F_roll + F_aero)·v', val: `${f(vKmh, 0)} km/h` },
    { name: 'Otáčky motora pri vmax', expr: 'n = v·i / r_eff · 60 / 2π', val: `${f(rpmAtVmax, 0)} ot/min` },
    { name: 'Brzdná dráha z vmax', expr: `s = v² / 2a, a = ${f(aBrake, 1)} m/s²`, val: `${f(stopDist, 0)} m` },
    { name: 'Zrýchlenie pri rozjazde', expr: `a = (F_rozjazd − F_odpor) / (m·(1+k_rot)), k_rot = ${f(kRot, 3)}`, val: `${f(a0 / C.G, 2)} g` }
  ]

  /* ============================================================
     BEZPEČNOSTNÉ KONTROLY (orientačné limity modelu)
     `load` = bezpečnostná miera, väčšie = horšie. Používa ju blockReason na zistenie zhoršenia.
     ============================================================ */
  const checks = []
  const add = (level, title, msg, load = null) => checks.push({ level, title, msg, load })

  if (frameKgMissing) {
    add('warn', 'Rám bez udanej hmotnosti', `Rám nemá zadanú hmotnosť, použila sa náhradná hodnota ${f(FRAME_DEFAULT.kg)} kg. Výsledky sú len orientačné.`)
  }

  const frameLoad = wheelTorque / frameSpec.wheelTorqueLimit
  if (frameLoad > 1) {
    add('danger', 'Preťaženie rámu', `Moment na kolesách ${f(wheelTorque, 0)} Nm prekračuje limit rámu ${frameSpec.wheelTorqueLimit} Nm.`, frameLoad)
  } else if (frameLoad > 0.8) {
    add('warn', 'Rám na hranici', `Rám je využitý na ${f(frameLoad * 100, 0)} % svojho limitu.`, frameLoad)
  }

  const gripDemand = fTorque / fGrip
  if (gripDemand > 1.4) {
    add('danger', 'Extrémne prekĺzavanie', `Hnacia sila je ${f(gripDemand * 100, 0)} % dostupnej trakcie. Zvoľ dlhší prevod alebo kolesá s lepším gripom.`, gripDemand)
  } else if (gripDemand > 1) {
    add('warn', 'Slabá trakcia', `Pri rozjazde kolesá prekĺzavajú (${f(gripDemand * 100, 0)} % gripu).`, gripDemand)
  }

  if (frameLoad > 0.6 && gripDemand > 1) {
    add('danger', 'Moment + prekĺzavanie na ľahkom ráme', 'Nárazové špičky momentu pri strate a obnovení gripu zvyšujú únavové zaťaženie rámu.', frameLoad * gripDemand)
  }

  /* spojka (len spaľovacie motory) */
  if (!ev) {
    const clutchLoad = nm / gear1.maxNm
    if (clutchLoad > 1) {
      add('danger', 'Spojka preklzuje', `Motor dáva ${nmTxt} Nm, spojka prenesie najviac ${gear1.maxNm} Nm. Obloženie sa prehreje a zhorí.`, clutchLoad)
    } else if (clutchLoad > 0.9) {
      add('warn', 'Spojka na hranici', `Spojka je využitá na ${f(clutchLoad * 100, 0)} % svojej nosnosti.`, clutchLoad)
    }
    if (motor.rpm > gear1.maxRpm) {
      add('danger', 'Spojka pretáča', `Motor dosahuje ${f(motor.rpm, 0)} ot/min, spojka je dimenzovaná len na ${f(gear1.maxRpm, 0)} ot/min. Hrozí roztrhnutie bubna.`, motor.rpm / gear1.maxRpm)
    }
  }

  /* reťaz */
  const chainLoad = chainF / C.CHAIN_LIMIT
  if (chainLoad > 1) {
    add('danger', 'Preťaženie reťaze', `Sila v reťazi ${f(chainF, 0)} N prekračuje pracovnú záťaž ${f(C.CHAIN_LIMIT, 0)} N. Použi väčší pastorok.`, chainLoad)
  } else if (chainLoad > 0.8) {
    add('warn', 'Reťaz na hranici', `Reťaz je využitá na ${f(chainLoad * 100, 0)} % pracovnej záťaže.`, chainLoad)
  }

  /* rozeta vs. zem */
  const groundLoad = (C.GROUND_DANGER - clearance) / C.GROUND_DANGER
  if (clearance < C.GROUND_DANGER) {
    add('danger', 'Rozeta drhne o zem', `Svetlosť rozety je ${f(clearance * 1000, 0)} mm, minimum je ${f(C.GROUND_DANGER * 1000, 0)} mm. Zvoľ menšiu rozetu alebo väčšie kolesá.`, groundLoad)
  } else if (clearance < C.GROUND_WARN) {
    add('warn', 'Rozeta nízko nad zemou', `Svetlosť rozety je iba ${f(clearance * 1000, 0)} mm, na nerovnostiach môže zachytávať.`, groundLoad)
  }

  /* ladenie prevodu (elektromotor nemá pásmo otáčok, dlhý prevod preň nie je problém) */
  if (!ev && vPower < vGear * 0.8) {
    add('warn', 'Príliš dlhý prevod', `Pri max. rýchlosti motor točí len ${f((vMax / vGear) * 100, 0)} % maximálnych otáčok a nevyužíva celý výkon.`)
  } else if (vGear < vPower * 0.8) {
    add('warn', 'Príliš krátky prevod', `Motor narazí na limit otáčok pri ${f(kmh(vGear), 0)} km/h, hoci výkon by stačil na ${f(kmh(vPower), 0)} km/h.`)
  }

  /* rýchlosť vs. podvozok bez prítlaku (konzervatívny odporúčaný limit, nie fyzikálna hranica) */
  if (vKmh > C.V_DANGER) {
    add('danger', 'Rýchlosť mimo možností podvozku', `Pri ${f(vKmh, 0)} km/h je rýchlosť nad odporúčaným limitom modelu pre kartu bez aerodynamického prítlaku.`, vKmh / C.V_DANGER)
  } else if (!plasticOn && vKmh > C.V_OPEN_DANGER) {
    add('danger', 'Otvorený rám pri vysokej rýchlosti', `Bez plastov je ${f(vKmh, 0)} km/h nad odporúčaným limitom modelu (${f(C.V_OPEN_DANGER, 0)} km/h).`, vKmh / C.V_OPEN_DANGER)
  } else if (vKmh > C.V_WARN || (!plasticOn && vKmh > C.V_OPEN_WARN)) {
    add('warn', 'Vysoká rýchlosť pre podvozok', `Pri ${f(vKmh, 0)} km/h sa kára stáva citlivá na vietor a nerovnosti.`)
  }

  /* brzdy */
  if (stopDist > C.STOP_DANGER) {
    add('danger', 'Nedostatočné brzdy', `Brzdná dráha z ${f(vKmh, 0)} km/h je ${f(stopDist, 0)} m (limit ${f(C.STOP_DANGER, 0)} m). Zvoľ športové brzdy alebo zníž rýchlosť.`, stopDist / C.STOP_DANGER)
  } else if (stopDist > C.STOP_WARN) {
    add('warn', 'Slabé brzdy', `Brzdná dráha z ${f(vKmh, 0)} km/h je ${f(stopDist, 0)} m.`, stopDist / C.STOP_DANGER)
  }

  if (battery && kwRaw > battKw) {
    add('warn', 'Batéria obmedzuje výkon aj moment', `Batéria dá max. ${f(battKw)} kW, motor je na ${f(kwRaw)} kW. Moment je znížený na ${f(battFactor * 100, 0)} %.`)
  }

  if (!checks.length) add('ok', 'Konfigurácia je v rámci orientačných limitov modelu', 'Žiadne varovania. Model používa odhadnuté limity a nenahrádza skutočnú kontrolu káry.')

  const order = { danger: 0, warn: 1, ok: 2 }
  checks.sort((a, b) => order[a.level] - order[b.level])

  return {
    motor, frame: frameSpec, wheel, brake, tank, battery, fuelL, plasticOn,
    gear1, driveId, sprocket, sprocketId, ratio, chainF, clearance,
    parts, mass, massManual, partsSum, price, kw, nmEff: nm, rEff,
    vMax: vKmh, vGearKmh: kmh(vGear), vEngageKmh: kmh(vEngage), vLimit: vGear < vPower ? 'prevod' : 'výkon',
    t50, t80, stopDist, formulas, checks
  }
}

/**
 * Vráti zoznam kritických problémov, ktoré by voľba spôsobila (alebo null):
 * nové nebezpečenstvá ALEBO zhoršenie už existujúceho (o viac ako 2 % miery zaťaženia).
 */
export function blockReason(config, key, value) {
  const dangers = (cfg) => compute(cfg).checks.filter((c) => c.level === 'danger')
  const before = new Map(dangers(config).map((c) => [c.title, c]))
  const fresh = dangers(applyChange(config, key, value)).filter((c) => {
    const old = before.get(c.title)
    if (!old) return true
    return c.load != null && old.load != null && c.load > old.load + 0.02
  })
  return fresh.length ? fresh : null
}

export const LEGEND = [
  { sym: 'ρ',     name: 'hustota vzduchu',             val: `${f(C.RHO, 3)} kg/m³`, src: 'štandardná atmosféra, 15 °C, hladina mora' },
  { sym: 'Cd',    name: 'súčiniteľ odporu vzduchu',    val: '1,35 / 1,65',     src: 'motokára s pilotom a plastmi / bez plastov' },
  { sym: 'A',     name: 'čelná plocha',                val: `${f(C.A, 2)} m²`, src: 'kára + vzpriamený pilot spredu' },
  { sym: 'v',     name: 'rýchlosť',                    val: 'm/s',             src: 'km/h = m/s × 3,6' },
  { sym: 'Crr',   name: 'súčiniteľ valivého odporu',   val: '0,018 / 0,026',   src: 'asfalt / offroad pneumatiky' },
  { sym: 'm, g',  name: 'hmotnosť, gravitácia',        val: `g = ${f(C.G, 2)} m/s²`, src: 'm = kára + pilot' },
  { sym: 'η',     name: 'účinnosť prenosu',            val: '0,88 / 0,92',     src: 'reťaz + spojka / menič (odhad)' },
  { sym: 'Z₁, Z₂', name: 'počet zubov spojky/pastorka a rozety', val: '12–20 / 40–64', src: 'reťaz 428, rozstup 12,7 mm' },
  { sym: 'i',     name: 'prevodový pomer',             val: 'Z₂ / Z₁',         src: 'rozeta / spojka (pastorok)' },
  { sym: 'F_reťaz', name: 'sila v reťazi',             val: `limit ${f(C.CHAIN_LIMIT, 0)} N`, src: 'T_motor / polomer pastorka (limit je odhad)' },
  { sym: 'r, r_eff', name: 'polomer kolesa',           val: '0,14 / 0,16 m',   src: 'základné / offroad; r_eff = r · 0,97 (zaťažená pneumatika)' },
  { sym: 'μ',     name: 'súčiniteľ trenia pneumatiky', val: '1,1 / 0,85',      src: 'suchý asfalt / offroad' },
  { sym: 'k_rot', name: 'rotujúce hmoty',              val: '0,04 + 0,0025·i²', src: 'zotrvačnosť kolies (4 %) a motora so spojkou (rastie s prevodom)' },
  { sym: 'k_spoj', name: 'preklz odstredivej spojky',  val: `${f(C.CLUTCH_SLIP * 100, 0)} %`, src: 'odhad sily pod otáčkami zopnutia, nameraná hodnota chýba' }
]
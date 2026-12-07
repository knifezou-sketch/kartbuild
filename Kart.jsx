import { useLayoutEffect } from 'react'
import * as THREE from 'three'
import { useGLTF, useTexture } from '@react-three/drei'
import { FRAME_TYPES } from './FrameTypes'
import { LIVERIES, LIVERY_REPEAT } from './Liveries'

const DEBUG = true // po odladení daj false

// O koľko sa zväčší batéria pri voľbe "Rozšírená" (1 = bez zmeny, 1.15 = o 15 % väčšia).
// Dá sa aj po osiach [x, y, z], napr. [1.3, 1, 1] predĺži len jeden rozmer.
const BATTERY_EXTEND_SCALE = [1.15, 1.15, 1.15]

// Materiál rámu (farba a drsnosť sa menia podľa zvoleného typu rámu)
const FRAME_MATERIAL = /^Mat_Frame_Paintable(\.\d+)?$/i
// Materiál plastov karosérie (skrýva sa pri voľbe "Bez plastu")
const PLASTIC_MATERIAL = /^Mat_Plastic_Stickers(\.\d+)?$/i

// Názvy porovnávame bez bodiek a špeciálnych znakov ('2T_sport.010' == '2T_sport010'),
// takže nezáleží na tom, ako ich Blender / three.js upraví.
const norm = (s = '') => s.replace(/[^A-Za-z0-9_]/g, '').toLowerCase()
const matches = (name, base) => {
  const n = norm(name)
  const b = norm(base)
  return n === b || n.startsWith(b + '_') // aj Názov_1, Názov_2 ...
}

// Materiály kolies, ktoré sa farbia. Pneumatiky (ostatné materiály) ostávajú čierne.
//  - základné kolesá (Wheel_Standard): wheel_color
//  - offroad kolesá (offroad_wheels): back_right, back_left, front_right, front_left
// Povolená je aj prípona z Blendera, napr. back_right.001
const WHEEL_PAINT_MATERIAL =
  /^(wheel_color|back_right|back_left|front_right|front_left)(\.\d+)?$/i

const path = (chain) => chain.map((p) => p.name).join(' > ')

// Three.js neberie 8-miestny hex (#RRGGBBAA), ktorý niekedy pridá farebný výber vo VS Code.
// Priehľadnosť zahodíme a ponecháme #RRGGBB.
const cleanHex = (c) => (typeof c === 'string' && /^#[0-9a-f]{8}$/i.test(c) ? c.slice(0, 7) : c)

export function Model({ config, ...props }) {
  const { scene } = useGLTF('/models/go_kart.glb')

  const motor = config?.motor || '2T_standard'
  const exhaust = config?.exhaust || 'exhaust_standard'
  const extended = config?.tankType === 'extended' // 'standard' | 'extended'
  const color = cleanHex(config?.color) || '#ff0000'
  const offroad = config?.wheel === 'offroad' // 'standard' | 'offroad'
  const wheelColor = cleanHex(config?.wheelColor) // hex; ak nie je zvolená, ostáva pôvodná
  const sportBrake = config?.brakeType === 'sport' // 'standard' | 'sport'
  const frameType = FRAME_TYPES.find((f) => f.id === (config?.frameType || FRAME_TYPES[0].id)) // ak nie je zvolený, použije sa prvý typ (Chrome-Moly Steel)
  const plasticOn = config?.plastic !== 'off' // 'on' | 'off'
  const batteryExtended = config?.batteryType === 'extended' // 'standard' | 'extended'

  // Livery: textúry sa načítajú raz, vybraná sa položí na plasty
  const liveryTextures = useTexture(LIVERIES.map((l) => l.src))
  const liveryIndex = LIVERIES.findIndex((l) => l.id === config?.livery)
  const liveryTexture = liveryIndex >= 0 ? liveryTextures[liveryIndex] : null

  // Nastavenie textúr pre GLB model (GLTF má obrátenú os V, preto flipY = false)
  useLayoutEffect(() => {
    liveryTextures.forEach((t) => {
      t.flipY = false
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(LIVERY_REPEAT, LIVERY_REPEAT)
      t.anisotropy = 8
      t.needsUpdate = true
    })
  }, [liveryTextures])

  useLayoutEffect(() => {
    const isStandard = motor === '2T_standard'
    const isSport = motor === '2T_sport'
    const is2T = isStandard || isSport
    const is4T = motor === '4T'
    const isElectric = motor === 'electric'

    // Batéria: "Rozšírená" = battery zväčšená o BATTERY_EXTEND_SCALE (okolo svojho stredu).
    // Pôvodná poloha a mierka sa uložia, takže prepnutie späť na "Obyčajná" ju vráti.
    const batteryNodes = []
    scene.traverse((o) => {
      if (!matches(o.name, 'battery')) return
      for (let p = o.parent; p; p = p.parent) {
        if (matches(p.name, 'battery')) return // už sa škáluje rodič
      }
      batteryNodes.push(o)
    })
    batteryNodes.forEach((node) => {
      if (!node.userData.baseScale) {
        node.userData.baseScale = node.scale.clone()
        node.userData.basePosition = node.position.clone()
      }
      node.scale.copy(node.userData.baseScale)
      node.position.copy(node.userData.basePosition)
      node.updateWorldMatrix(true, true)

      if (isElectric && batteryExtended) {
        const before = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3())
        node.scale.set(
          node.userData.baseScale.x * BATTERY_EXTEND_SCALE[0],
          node.userData.baseScale.y * BATTERY_EXTEND_SCALE[1],
          node.userData.baseScale.z * BATTERY_EXTEND_SCALE[2]
        )
        node.updateWorldMatrix(true, true)
        const after = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3())
        // posun, aby stred batérie ostal na rovnakom mieste
        if (node.parent) {
          const shift = node.parent.worldToLocal(before).sub(node.parent.worldToLocal(after))
          node.position.add(shift)
        }
        node.updateWorldMatrix(true, true)
        if (DEBUG) console.log(`[KART][BATTERY] zväčšená "${node.name}" na`, node.scale.toArray())
      }
    })

    // PRAVIDLÁ: čo je kedy viditeľné. Prvé zhodné pravidlo vyhráva, preto sú
    // konkrétnejšie názvy (napr. extend_2T_3L) pred všeobecnejšími (extend_2T).
    // Čo tu nie je uvedené, je vždy viditeľné (rám, kolesá, sedačka ...).
    const rules = [
      // Kolesá: základné Wheel_Standard alebo offroad_wheels (wheel: true = farbia sa)
      { names: ['offroad_wheels'], show: offroad, wheel: true },
      { names: ['Wheel_Standard'], show: !offroad, wheel: true },

      // Brzdy: obyčajná = brake, športová = brake_sport
      // (brake_sport musí byť pred brake, lebo 'brake' zodpovedá aj 'brake_...')
      { names: ['brake_sport'], show: sportBrake },
      { names: ['brake'], show: !sportBrake },

      // Kryt reťaze
      // (Sprocket_Cover_4T musí byť pred Sprocket_Cover, lebo 'Sprocket_Cover' zodpovedá aj 'Sprocket_Cover_...')
      { names: ['Sprocket_Cover_4T'], show: is4T },
      { names: ['Sprocket_Cover'], show: !is4T },

      // Výfuky (len 2T)
      { names: ['exhaust_standard'], show: is2T && exhaust === 'exhaust_standard' },
      { names: ['exhaust_sport'], show: is2T && exhaust === 'exhaust_sport' },

      // 2T nádrž: obyčajná = Fuel_tank, rozšírená = Fuel_tank + extend_2T
      { names: ['Fuel_tank'], show: is2T },
      { names: ['extend_2T'], show: is2T && extended },

      // 4T nádrž: obyčajná = tank, rozšírená = len tank_extend (tank sa skryje)
      // (tank_extend musí byť pred tank, lebo 'tank' zodpovedá aj 'tank_...')
      { names: ['tank_extend'], show: is4T && extended },
      { names: ['tank'], show: is4T && !extended },

      // Káble: Cable = 2T štandard a 4T, Cable_sport = 2T šport, Cable_electric = elektrický
      // (Cable_sport a Cable_electric musia byť pred Cable, lebo 'Cable' zodpovedá aj 'Cable_...')
      { names: ['Cable_electric'], show: isElectric },
      { names: ['Cable_sport'], show: isSport },
      { names: ['Cable'], show: isStandard || is4T },

      // Elektrický pohon (rozšírená batéria = tá istá batéria, len zväčšená, viď nižšie)
      { names: ['battery', 'electric_engine'], show: isElectric },

      // 2T motory
      { names: ['2T_sport'], show: isSport },
      { names: ['2T_standard'], show: isStandard },

      // 4T motor
      { names: ['engine_4T'], show: is4T },
    ]

    const findRule = (name) => rules.find((r) => r.names.some((n) => matches(name, n)))

    scene.traverse((o) => {
      if (!o.isMesh) return

      // Pravidlo hľadáme od najvyššieho rodiča po samotný mesh
      // (názov objektu z Blendera má prednosť pred názvom mesh-u)
      const chain = []
      for (let p = o; p; p = p.parent) chain.unshift(p)
      let rule
      let ruleOn
      for (const p of chain) {
        rule = findRule(p.name)
        if (rule) {
          ruleOn = p.name
          break
        }
      }
      o.visible = rule ? rule.show : true

      const meshMats = Array.isArray(o.material) ? o.material : [o.material]

      // Plasty: pri "Bez plastu" sa skryjú všetky diely s materiálom plastov (alebo objekt Plastic)
      if (
        !plasticOn &&
        (meshMats.some((m) => PLASTIC_MATERIAL.test(m?.name || '')) ||
          chain.some((p) => matches(p.name, 'Plastic')))
      ) {
        o.visible = false
      }

      // Rám: farba a drsnosť podľa typu rámu
      if (frameType) {
        meshMats.forEach((m) => {
          if (m && FRAME_MATERIAL.test(m.name || '')) {
            m.color.set(frameType.color)
            m.roughness = frameType.roughness
            if (DEBUG) console.log(`[KART][FRAME] ${frameType.label}: color ${frameType.color}, roughness ${frameType.roughness} na materiáli "${m.name}" (${path(chain)})`)
          }
        })
      }

      // Farba kolies: len viditeľné koleso, len materiály disku
      if (rule?.wheel && wheelColor) {
        meshMats.forEach((m) => {
          if (m && WHEEL_PAINT_MATERIAL.test(m.name || '')) {
            m.color.set(wheelColor)
            if (DEBUG) console.log(`[KART][WHEEL] FARBA ${wheelColor} nastavená na materiál "${m.name}" (${path(chain)})`)
          }
        })
      }

      // LADENIE: vypíše, čo kód v modeli našiel (F12 → Console)
      if (DEBUG) {
        const p = path(chain)
        if (/tank|engine|2T_|extend|Sprocket|brake|battery|electric|cable/i.test(p)) {
          console.log(
            `[KART] ${o.visible ? 'ZOBRAZENÉ' : 'skryté   '} | rule: ${ruleOn || '—'} | ${p}`
          )
        }
        if (rule?.wheel || /wheel|offroad|obj_0004|Object_4002/i.test(p)) {
          console.log(
            `[KART][WHEEL] ${o.visible ? 'ZOBRAZENÉ' : 'skryté   '} | rule: ${ruleOn || '—'} | wheelColor: ${wheelColor || 'nezvolená'} | materiály: ${meshMats
              .map((m) => `${m?.name}${m?.map ? '(textúra)' : ''}`)
              .join(', ')} | ${p}`
          )
        }
      }

      // Karoséria (aj varianty s príponou, napr. Mat_Plastic_Stickers.001):
      // s livery = textúra (farba biela, aby sa textúra nezafarbila), bez livery = pôvodná mapa + zvolená farba
      meshMats.forEach((m) => {
        if (m && PLASTIC_MATERIAL.test(m.name || '')) {
          if (m.userData.origMap === undefined) m.userData.origMap = m.map || null
          if (liveryTexture) {
            m.map = liveryTexture
            m.color.set('#ffffff')
          } else {
            m.map = m.userData.origMap
            m.color.set(color)
          }
          m.needsUpdate = true
        }
      })
    })
  }, [scene, motor, exhaust, extended, color, offroad, wheelColor, sportBrake, frameType, plasticOn, batteryExtended, liveryTexture])

  return <primitive object={scene} dispose={null} {...props} />
}

useGLTF.preload('/models/go_kart.glb')
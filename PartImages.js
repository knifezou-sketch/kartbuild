/*
  Obrázky súčiastok.
  Kľúč má tvar  'druh:id'.  Karta dielu v konfigurátore automaticky zobrazí fotku;
  bez obrázka sa ukáže prázdny rámik.

  Súbory ležia v  public/components/  – Vite ich servíruje z koreňa, preto sa
  odkazujú cestou '/components/<názov>.png' a netreba ich importovať.

  Odporúčaný formát: PNG/WebP s priehľadným alebo čiernym pozadím, pomer 4:3
  (rozeta 1:1, rám 3:2), cca 400×300 px.
*/
const img = (name) => `/components/${name}.png`

export const PART_IMAGES = {
  // --- motor ---
  'motor:2T_standard': img('2T_standard'),
  'motor:2T_sport': img('2T_sport'),
  'motor:4T': img('4T'),
  'motor:electric': img('electric'),

  // --- výfuk ---
  'exhaust:exhaust_standard': img('exhaust_standard'),
  'exhaust:exhaust_sport': img('exhaust_sport'),

  // --- odstredivá spojka / pastorok ---
  'clutch:clutch_12': img('clutch_12'),
  'clutch:clutch_14': img('clutch_14'),
  'clutch:clutch_16': img('clutch_16'),
  'clutch:clutch_18': img('clutch_18'),
  // Pastorok zatiaľ bez obrázkov:
  // 'pinion:pinion_12': ..., 'pinion:pinion_14': ..., 'pinion:pinion_17': ..., 'pinion:pinion_20': ...,

  // --- rozeta ---
  'sprocket:sprocket_40': img('40'),
  'sprocket:sprocket_44': img('44'),
  'sprocket:sprocket_50': img('50'),
  'sprocket:sprocket_56': img('56'),
  'sprocket:sprocket_60': img('60'),
  'sprocket:sprocket_64': img('64'),

  // --- rám (id z FrameTypes) ---
  // id z FrameTypes.js: steel, aluminum, carbon (názov súboru aluminium.png je s „i“)
  'frame:steel': img('chrome'),
  'frame:aluminum': img('aluminium'),
  'frame:carbon': img('carbon'),

  // --- nádrž (obrázok závisí od paliva: kľúč je 'tank2T' / 'tank4T') ---
  'tank2T:standard': img('2T_nex'),
  'tank2T:extended': img('2T_ex'),
  'tank4T:standard': img('4T_nex'),
  'tank4T:extended': img('4T_ex'),

  // --- batéria ---
  'battery:standard': img('baterry'),   // názov súboru je s preklepom (baterry.png)
  'battery:extended': img('battery_ex'),

  // --- kolesá / brzdy ---
  'wheel:standard': img('wheel'),
  'wheel:offroad': img('offroad'),
  'brake:standard': img('brake_standard'),
  'brake:sport': img('brake_sport'),
}

export const partImage = (kind, id) => PART_IMAGES[`${kind}:${id}`] || null
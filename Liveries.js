// Livery = textúra, ktorá sa položí na plasty karosérie (Mat_Plastic_Stickers).
// Obrázky patria do priečinka public/liveries/ (src začína '/liveries/...').
// Novú livery pridáš tak, že obrázok dáš do public/liveries/ a pridáš sem riadok.
export const LIVERIES = [
  { id: 'blue', label: 'Modrá', src: '/liveries/blue_li.jpg' },
  { id: 'orange', label: 'Oranžová', src: '/liveries/orange_li.jpg' },
  { id: 'red', label: 'Červená', src: '/liveries/red_li.jpg' },
]
 
// Koľkokrát sa textúra zopakuje na plastoch (1 = raz natiahnutá, 2 = 2x2 dlaždice ...)
export const LIVERY_REPEAT = 1
 
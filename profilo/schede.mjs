// Il calendario dei commit in assonometria. Stesso vestito delle altre immagini
// (svg.mjs): testo in tracciati, due temi.

import { tipografo } from './caratteri.mjs'
import { TEMI, doc, EASE, giorno } from './svg.mjs'

// ── Gli attrezzi ────────────────────────────────────────────────────────────

/** Due colori mescolati: `t` è quanto pesa il secondo. */
function mescola(a, b, t) {
  const x = parseInt(a.slice(1), 16)
  const y = parseInt(b.slice(1), 16)
  return `#${[16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t).toString(16).padStart(2, '0')).join('')}`
}

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']

// ── Il calendario ───────────────────────────────────────────────────────────

// dal giorno vuoto al più pieno, come le caselle del calendario di GitHub
const LIVELLI = {
  chiaro: ['#ebe6d8', '#cfe6f8', '#8cc3ec', '#3b9ee8', '#005c9e'],
  scuro: ['#1c1c1b', '#12324a', '#0f5a92', '#2a8ad0', '#7cc0f5'],
}

/**
 * Il calendario dell'ultimo anno in assonometria: una colonna per giorno, una
 * fila per settimana (dal lunedì), alta quanto i commit di quel giorno.
 * Si disegna dai commit e non dal calendario dei contributi di GitHub, che può
 * restare vuoto anche quando i commit ci sono. `cal` arriva da genera.mjs:
 * { giorni: [{ data, n }], totale }.
 */
export function calendario3d(nome, cal) {
  const c = TEMI[nome]
  const pal = LIVELLI[nome]
  const tp = tipografo('c')
  const W = 1200
  const H = 740
  const L = 64
  const R = W - 64
  const out = []
  const testo = (t, x, y, { size = 13, fill = c.muted, anchor, key = 'mono', tracking } = {}) => out.push(tp.riga(key, t, size, { x, y, fill, anchor, tracking }).svg)

  const giorni = cal.giorni
  const oggi = giorni.at(-1).data
  testo('il calendario · ultimi 12 mesi', L, 72, { size: 15 })
  testo(`aggiornato al ${giorno(oggi)}`, R, 72, { size: 15, anchor: 'end' })
  out.push(`<path d="M${L} 98H${R}" stroke="${c.line}"/>`)

  // le soglie dei quattro livelli: i quartili dei giorni in cui ho lavorato
  const pieni = giorni.map((d) => d.n).filter(Boolean).sort((a, b) => a - b)
  const max = pieni.at(-1) || 1
  const q = (p) => pieni[Math.min(pieni.length - 1, Math.floor(p * pieni.length))] || 1
  const soglie = [q(0.25), q(0.5), q(0.75)]
  const livello = (n) => (!n ? 0 : n <= soglie[0] ? 1 : n <= soglie[1] ? 2 : n <= soglie[2] ? 3 : 4)

  // la griglia: w è la settimana (verso destra e in basso), d il giorno, dal lunedì
  const feriale = (iso) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7
  const d0 = feriale(giorni[0].data)
  const celle = giorni.map((g, i) => ({ ...g, w: Math.floor((i + d0) / 7), d: (i + d0) % 7 }))
  const nw = celle.at(-1).w + 1
  const a = (R - L) / (nw + 7) // mezza larghezza di una casella
  const b = a * 0.42 // mezza altezza: l'assonometria è schiacciata
  const HMAX = 96
  const ox = L + 7 * a
  const oy = 232
  const punto = (w, d) => [ox + (w - d) * a, oy + (w + d) * b]
  const n1 = (n) => +n.toFixed(1)
  const ombra = nome === 'chiaro' ? '#1a1b1a' : '#000000'

  const colonne = celle
    .sort((p, s) => p.w + p.d - (s.w + s.d))
    .map((g) => {
      const [cx, cy] = punto(g.w, g.d)
      const h = g.n ? 5 + Math.sqrt(g.n / max) * (HMAX - 5) : 0
      const ka = a * 0.86
      const kb = b * 0.86
      const col = pal[livello(g.n)]
      const y = cy - h
      const tetto = `<path d="M${n1(cx)} ${n1(y - kb)}l${n1(ka)} ${n1(kb)}l${n1(-ka)} ${n1(kb)}l${n1(-ka)} ${n1(-kb)}Z" fill="${col}"/>`
      if (!g.n) return tetto
      const sx = `<path d="M${n1(cx - ka)} ${n1(y)}l${n1(ka)} ${n1(kb)}v${n1(h)}l${n1(-ka)} ${n1(-kb)}Z" fill="${mescola(col, ombra, 0.16)}"/>`
      const dx = `<path d="M${n1(cx + ka)} ${n1(y)}l${n1(-ka)} ${n1(kb)}v${n1(h)}l${n1(ka)} ${n1(-kb)}Z" fill="${mescola(col, ombra, 0.32)}"/>`
      return `<g class="col" style="--i:${g.w}">${sx}${dx}${tetto}</g>`
    })
  out.push(colonne.join(''))

  // i mesi, lungo il bordo davanti (quello della domenica)
  let mese = -1
  for (let w = 0; w < nw; w++) {
    const primo = celle.find((g) => g.w === w)
    const m = Number(primo.data.slice(5, 7)) - 1
    if (m !== mese && w < nw - 1) {
      const [x, y] = punto(w, 7.9)
      // il primo mese si scrive solo se comincia lì e se sta dentro il margine
      if ((mese !== -1 || primo.data.slice(8) <= '07') && x - tp.misura('mono', MESI[m], 13) >= L) testo(MESI[m], x, y + 12, { anchor: 'end' })
    }
    mese = m
  }

  // in alto a destra, dove l'assonometria lascia vuoto: i conti
  const attivi = pieni.length
  let record = 0
  let fila = 0
  for (const g of giorni) record = Math.max(record, (fila = g.n ? fila + 1 : 0))
  const pieno = giorni.reduce((m, g) => (g.n > m.n ? g : m), giorni[0])
  testo(cal.totale.toLocaleString('it-IT'), R, 206, { key: 'serif', size: 96, fill: c.accent, anchor: 'end', tracking: -0.03 })
  testo('commit in dodici mesi', R - 2, 244, { key: 'sans', size: 20, fill: c.fg, anchor: 'end' })
  testo(`${attivi} giorni di lavoro · la fila più lunga: ${record}`, R - 2, 274, { size: 14, anchor: 'end' })
  if (pieno.n) testo(`il giorno più pieno: ${pieno.n} commit, il ${giorno(pieno.data)}`, R - 2, 298, { size: 14, anchor: 'end' })

  // in basso a sinistra: come si legge
  const ly = H - 86
  testo('una colonna per giorno: più è alta, più commit', L, ly - 22, { size: 14 })
  testo('meno', L, ly + 12)
  let lx = L + tp.misura('mono', 'meno', 13) + 12
  pal.forEach((col) => {
    out.push(`<rect x="${lx}" y="${ly}" width="16" height="16" rx="4" fill="${col}"/>`)
    lx += 21
  })
  testo('più', lx + 7, ly + 12)

  const style = `
    .col{transform-box:fill-box;transform-origin:50% 100%;animation:sali .9s ${EASE} backwards;animation-delay:calc(150ms + var(--i) * 16ms)}
    @keyframes sali{from{transform:scaleY(0)}}
    @media (prefers-reduced-motion:reduce){.col{animation:none}}`
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `il calendario di alberto: ${cal.totale} commit in dodici mesi, ${attivi} giorni di lavoro`, tp.defs(), style, body)
}

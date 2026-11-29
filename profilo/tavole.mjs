// Le tavole del profilo. Due vestiti: quello di albertopecchini.it (carta,
// inchiostro, blu, Fraunces) per il lavoro, e quello di pzkko.it (il tema del
// profilo Discord sotto il suo velo, gg sans, Pricedown, ABC Ginto Nord) per
// la scheda di pzkko e per gli strumenti, che arrivano dal suo sito con le
// loro icone. Testo in tracciati, due temi, come le altre immagini.

import { tipografo, pulisci } from './caratteri.mjs'
import { TEMI, doc, EASE, giorno } from './svg.mjs'

const it = (n) => n.toLocaleString('it-IT')
const n1 = (n) => +n.toFixed(1)
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
const MESI_LUNGHI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
const GIORNI = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom']
const feriale = (iso) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7

// dal vuoto al più pieno, come le caselle del calendario
const LIVELLI = {
  chiaro: ['#ebe6d8', '#cfe6f8', '#8cc3ec', '#3b9ee8', '#005c9e'],
  scuro: ['#1c1c1b', '#12324a', '#0f5a92', '#2a8ad0', '#7cc0f5'],
}
// le categorie: un colore per posto in classifica, l'ultimo è «altro»
const CATEGORIE = {
  chiaro: ['#007acc', '#c4532d', '#7a5cc2', '#b07a12', '#2f9e5b', '#c9c5bb'],
  scuro: ['#2a8ad0', '#cc6440', '#8f78d6', '#b8892a', '#3fbf72', '#3a3a38'],
}
const ROSSO = { chiaro: '#c4532d', scuro: '#e0704c' }

// ── Gli attrezzi ────────────────────────────────────────────────────────────

/** Due colori mescolati: `t` è quanto pesa il secondo. */
function mescola(a, b, t) {
  const x = parseInt(a.slice(1), 16)
  const y = parseInt(b.slice(1), 16)
  return `#${[16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t).toString(16).padStart(2, '0')).join('')}`
}

/** Quanto è chiaro un colore, da 0 a 1. */
function luce(hex) {
  const x = parseInt(hex.slice(1), 16)
  return (0.2126 * ((x >> 16) & 255) + 0.7152 * ((x >> 8) & 255) + 0.0722 * (x & 255)) / 255
}

function tronca(tp, key, text, size, maxW) {
  if (tp.misura(key, text, size) <= maxW) return text
  let t = text.replace(/…$/, '')
  while (t && tp.misura(key, `${t}…`, size) > maxW) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

/** Le righe di un testo largo al massimo `maxW`; se avanza, l'ultima finisce con «…». */
function aCapo(tp, key, text, size, maxW, maxRighe = 2) {
  const righe = []
  let r = ''
  for (const w of text.split(' ')) {
    const t = r ? `${r} ${w}` : w
    if (!r || tp.misura(key, t, size) <= maxW) r = t
    else {
      righe.push(r)
      r = w
    }
  }
  if (r) righe.push(r)
  if (righe.length <= maxRighe) return righe.map((x) => tronca(tp, key, x, size, maxW))
  const tenute = righe.slice(0, maxRighe)
  tenute[maxRighe - 1] = tronca(tp, key, `${tenute[maxRighe - 1]}…`, size, maxW)
  return tenute
}

/** Il colore di un marchio, corretto se sul fondo di quel tema non si leggerebbe. */
function tinta(voce, nome, fg) {
  const proprio = nome === 'scuro' ? voce.scuro : voce.chiaro
  if (proprio) return `#${proprio}`
  const col = `#${voce.colore}`
  const l = luce(col)
  if (nome === 'scuro') return l < 0.08 ? fg : l < 0.3 ? mescola(col, '#ffffff', 0.5) : col
  return l > 0.72 ? mescola(col, '#000000', 0.42) : col
}

/** Un'icona di pzkko.it (icons.js) in un quadrato di lato `lato`. */
function icona(ICONE, chiave, x, y, lato, colore) {
  const v = ICONE[chiave]
  if (!v) return ''
  const [, d, vb, contenuto] = v
  const testa = `<svg x="${n1(x)}" y="${n1(y)}" width="${lato}" height="${lato}" viewBox="${d ? '0 0 24 24' : vb}" fill="${colore}">`
  return `${testa}${d ? `<path d="${d}"/>` : contenuto}</svg>`
}

const coloreIcona = (ICONE, chiave, nome, fg, extra = {}) => (ICONE[chiave] ? tinta({ colore: ICONE[chiave][0], ...extra }, nome, fg) : fg)

/** Barre con la cima tonda sulla linea di base. */
function barre(valori, { x0, x1, top, base, gap, colore, vuoto, cls = 'bar', colori }) {
  const out = []
  const n = valori.length
  const bw = (x1 - x0 - gap * (n - 1)) / n
  const max = Math.max(1, ...valori)
  const altezza = (v) => Math.max(5, (v / max) * (base - top))
  valori.forEach((v, i) => {
    const x = n1(x0 + i * (bw + gap))
    if (!v) {
      out.push(`<rect x="${x}" y="${base - 3}" width="${n1(bw)}" height="3" rx="1.5" fill="${vuoto}"/>`)
      return
    }
    const r = Math.min(4, bw / 2)
    out.push(`<path class="${cls}" style="--i:${i}" d="M${x} ${base}V${n1(base - altezza(v) + r)}q0 -${r} ${r} -${r}h${n1(bw - 2 * r)}q${r} 0 ${r} ${r}V${base}Z" fill="${colori ? colori(i) : colore}"/>`)
  })
  return { svg: out.join(''), bw, max, altezza, x: (i) => x0 + i * (bw + gap) + bw / 2 }
}

const ANIMA_BARRE = `
    .bar{transform-box:fill-box;transform-origin:50% 100%;animation:bar .9s ${EASE} backwards;animation-delay:calc(200ms + var(--i) * 14ms)}
    .lato{transform-box:fill-box;transform-origin:0 50%;animation:lato .9s ${EASE} backwards;animation-delay:calc(300ms + var(--i) * 60ms)}
    .su{animation:su 1s ${EASE} backwards;animation-delay:calc(var(--i) * 80ms)}
    @keyframes bar{from{transform:scaleY(0)}}
    @keyframes lato{from{transform:scaleX(0)}}
    @keyframes su{from{opacity:0;transform:translateY(16px)}}
    @media (prefers-reduced-motion:reduce){.bar,.lato,.su{animation:none}}`

// ── Il vestito di pzkko ─────────────────────────────────────────────────────

// il velo che Discord stende sui colori del tema: bianco all'80% nel tema
// chiaro, nero al 60% in quello scuro
const DISCORD = {
  chiaro: { velo: '#ffffff', forza: 0.8, fg: '#11140f', muted: '#4c5248', box: 'rgba(255,255,255,.62)', riga: 'rgba(17,20,15,.12)', pieno: '#ffffff' },
  scuro: { velo: '#000000', forza: 0.6, fg: '#f2f3f5', muted: '#b5bac1', box: 'rgba(0,0,0,.34)', riga: 'rgba(255,255,255,.12)', pieno: '#000000' },
}
const STATI_DC = { online: ['#23a55a', 'online'], idle: ['#f0b232', 'inattivo'], dnd: ['#f23f43', 'non disturbare'], offline: ['#80848e', 'offline'] }
const ATTIVITA = { 0: 'sta giocando a', 1: 'in diretta', 3: 'sta guardando', 5: 'in gara a' }

/** Il fondo delle tavole di pzkko: il bordo coi colori del tema, dentro il tema velato. */
function fondoPzkko(nome, tema, W, H, u) {
  const c = DISCORD[nome]
  const alto = mescola(tema[0], c.velo, c.forza)
  const basso = mescola(tema[1], c.velo, c.forza)
  return {
    alto,
    basso,
    defs: `<linearGradient id="${u}-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tema[0]}"/><stop offset="1" stop-color="${tema[1]}"/></linearGradient><linearGradient id="${u}-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${alto}"/><stop offset="1" stop-color="${basso}"/></linearGradient>`,
    svg: `<rect width="${W}" height="${H}" rx="30" fill="url(#${u}-t)"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="25" fill="url(#${u}-v)"/>`,
  }
}

/**
 * La scheda di pzkko com'è su pzkko.it: a sinistra il profilo (banner, foto,
 * nome in Pricedown, pronomi, badge, bio), a destra cosa succede adesso e i
 * numeri del sito. `p` arriva da pzkko.mjs (il sito), `dc` da discord.mjs
 * (Lanyard, dal vivo; può mancare). Niente ore né secondi: l'immagine cambia
 * solo quando cambia davvero qualcosa.
 */
export function schedaPzkko(nome, p, dc, dal) {
  const c = DISCORD[nome]
  const tp = tipografo('z')
  const W = 1200
  const H = 640
  const u = `pz${nome[0]}`
  const f = fondoPzkko(nome, p.profilo.tema, W, H, u)
  const out = [f.svg]
  const T = (key, t, size, x, y, o = {}) => out.push(tp.riga(key, t, size, { x, y, fill: c.fg, ...o }).svg)

  // ── a sinistra: il profilo ──
  const X = 40
  const Y = 40
  const CW = 500
  const CH = H - 80
  const BH = 188
  out.push(`<rect x="${X}" y="${Y}" width="${CW}" height="${CH}" rx="20" fill="${c.box}" stroke="${c.riga}"/>`)
  out.push(
    p.profilo.banner
      ? `<image href="${p.profilo.banner}" x="${X}" y="${Y}" width="${CW}" height="${BH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${u}-b)"/>`
      : `<rect x="${X}" y="${Y}" width="${CW}" height="${BH}" fill="url(#${u}-t)" clip-path="url(#${u}-b)"/>`,
  )
  const ax = X + 92
  const ay = Y + BH
  const ar = 60
  const anello = mescola(mescola(f.alto, f.basso, 0.35), c.pieno, nome === 'chiaro' ? 0.62 : 0.34)
  out.push(`<circle cx="${ax}" cy="${ay}" r="${ar + 8}" fill="${anello}"/>`)
  out.push(p.profilo.avatar ? `<image href="${p.profilo.avatar}" x="${ax - ar}" y="${ay - ar}" width="${ar * 2}" height="${ar * 2}" clip-path="url(#${u}-a)"/>` : `<circle cx="${ax}" cy="${ay}" r="${ar}" fill="${p.profilo.tema[1]}"/>`)
  const stato = dc?.stato || 'offline'
  const [colStato, parolaStato] = STATI_DC[stato] || STATI_DC.offline
  const sx = ax + 44
  const sy = ay + 44
  out.push(`<circle cx="${sx}" cy="${sy}" r="19" fill="${anello}"/><circle cx="${sx}" cy="${sy}" r="12.5" fill="${colStato}"/>`)
  if (stato === 'idle') out.push(`<circle cx="${sx - 5}" cy="${sy - 5}" r="7.5" fill="${anello}"/>`)
  if (stato === 'dnd') out.push(`<rect x="${sx - 7.5}" y="${sy - 2.5}" width="15" height="5" rx="2.5" fill="${anello}"/>`)
  if (stato === 'offline') out.push(`<circle cx="${sx}" cy="${sy}" r="6" fill="${anello}"/>`)

  const tx = X + 28
  const visto = dc?.nome || 'pzkko'
  T('prezzo', pulisci('prezzo', visto) || 'pzkko', 60, tx, Y + 318)
  const utente = dc?.utente || 'pzkko'
  const riga2 = tp.riga('gg', p.profilo.pronomi ? `${utente} · ${p.profilo.pronomi}` : utente, 18, { x: tx, y: Y + 350, fill: c.muted })
  out.push(riga2.svg)
  if (dc?.tag) {
    const gx = tx + riga2.width + 14
    const gw = tp.misura('ggForte', dc.tag.testo, 13) + (dc.tag.img ? 40 : 20)
    out.push(`<rect x="${n1(gx)}" y="${Y + 331}" width="${n1(gw)}" height="26" rx="7" fill="${c.box}" stroke="${c.riga}"/>`)
    if (dc.tag.img) out.push(`<image href="${dc.tag.img}" x="${n1(gx + 8)}" y="${Y + 336}" width="16" height="16"/>`)
    T('ggForte', dc.tag.testo, 13, gx + (dc.tag.img ? 30 : 10), Y + 349)
  }
  const badge = dc?.badge || []
  if (badge.length) {
    const bw = badge.length * 32 + 14
    out.push(`<rect x="${tx}" y="${Y + 372}" width="${bw}" height="36" rx="10" fill="${c.box}" stroke="${c.riga}"/>`)
    badge.forEach((b, i) => out.push(`<image href="${b.img}" x="${tx + 11 + i * 32}" y="${Y + 379}" width="22" height="22"/>`))
  }
  const bio = pulisci('gg', p.profilo.bio)
  aCapo(tp, 'gg', bio, 17, CW - 56, 4).forEach((r, i) => T('gg', r, 17, tx, Y + (badge.length ? 444 : 404) + i * 25))

  // ── a destra: adesso ──
  const RX = 580
  const RR = W - 44
  T('ggForte', 'ADESSO', 13, RX, 78, { fill: c.muted, tracking: 0.08 })
  T('ggMono', 'all’ultimo giro del profilo', 13, RR, 78, { fill: c.muted, anchor: 'end' })
  out.push(`<circle cx="${RX + 13}" cy="121" r="13" fill="${colStato}" opacity=".3" class="alone"/><circle cx="${RX + 13}" cy="121" r="8" fill="${colStato}"/>`)
  T('ginto', parolaStato, 34, RX + 40, 133)
  const dove = dc?.dove?.length ? `su ${dc.dove.join(' e ')}` : stato === 'offline' ? 'non è su discord' : 'su discord'
  T('gg', dove, 17, RX + 40, 162, { fill: c.muted })

  let y = 190
  const personale = dc?.personale ? pulisci('gg', dc.personale.testo) : ''
  if (personale) {
    const righe = aCapo(tp, 'gg', personale, 19, RR - RX - 44, 2)
    const bh = 22 + righe.length * 27
    out.push(`<rect x="${RX}" y="${y}" width="${n1(Math.max(...righe.map((r) => tp.misura('gg', r, 19))) + 44)}" height="${bh}" rx="18" fill="${c.box}" stroke="${c.riga}"/>`)
    righe.forEach((r, i) => T('gg', r, 19, RX + 22, y + 30 + i * 27))
    y += bh + 14
  }
  const fa = dc?.spotify
    ? { sopra: 'sta ascoltando', titolo: dc.spotify.canzone, sotto: dc.spotify.artista, img: dc.spotify.img }
    : dc?.gioco
      ? { sopra: ATTIVITA[dc.gioco.tipo] || 'sta facendo', titolo: dc.gioco.nome, sotto: dc.gioco.dettagli || dc.gioco.stato, img: dc.gioco.img }
      : null
  if (fa) {
    out.push(`<rect x="${RX}" y="${y}" width="${RR - RX}" height="92" rx="18" fill="${c.box}" stroke="${c.riga}"/>`)
    const ix = fa.img ? 88 : 22
    if (fa.img) out.push(`<image href="${fa.img}" x="${RX + 14}" y="${y + 14}" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="inset(0 round 12px)"/>`)
    const larg = RR - RX - ix - 22
    T('ggForte', fa.sopra.toUpperCase(), 12, RX + ix, y + 28, { fill: c.muted, tracking: 0.06 })
    T('ggForte', tronca(tp, 'ggForte', pulisci('ggForte', fa.titolo), 19, larg), 19, RX + ix, y + 53)
    if (fa.sotto) T('gg', tronca(tp, 'gg', pulisci('gg', fa.sotto), 16, larg), 16, RX + ix, y + 76, { fill: c.muted })
  }

  // ── i numeri del sito ──
  out.push(`<path d="M${RX} 404.5H${RR}" stroke="${c.riga}"/>`)
  const anni = dal ? Math.floor((Date.now() - new Date(dal)) / (365.25 * 864e5)) : null
  const cifre = [
    { v: String(p.progetti.tutti || '—'), e: 'progetti per svago', nota: p.progetti.tutti ? `${p.progetti.giochi} giochi · ${p.progetti.programmi} programmi · ${p.progetti.siti} siti` : '' },
    { v: String(p.strumenti.reduce((s, g) => s + g.voci.length, 0) || '—'), e: 'strumenti', nota: 'la lista qui sopra' },
    ...(anni ? [{ v: String(anni), e: 'anni su discord', nota: `dal ${Number(dal.slice(8, 10))} ${MESI_LUNGHI[Number(dal.slice(5, 7)) - 1]} ${dal.slice(0, 4)}` }] : []),
  ]
  const larghe = cifre.length === 3 ? [0.46, 0.25, 0.29] : cifre.map(() => 1 / cifre.length)
  cifre.forEach((s, i) => {
    const col = (RR - RX) * larghe[i]
    const x = RX + (RR - RX) * larghe.slice(0, i).reduce((a, b) => a + b, 0)
    if (i) out.push(`<path d="M${n1(x - 16)} 428V528" stroke="${c.riga}"/>`)
    T('ginto', s.v, 46, x, 474)
    T('gg', s.e, 16, x, 502)
    if (s.nota) T('ggMono', tronca(tp, 'ggMono', s.nota, 11.5, col - 22), 11.5, x, 524, { fill: c.muted })
  })

  // ── il tasto: giallo come il cartello ──
  const testoTasto = 'apri pzkko.it'
  const tw = tp.misura('ggNero', testoTasto, 18)
  const bw = tw + 76
  const by = H - 88
  const scuroTasto = '#161310'
  out.push(`<rect x="${n1(RR - bw)}" y="${by}" width="${n1(bw)}" height="48" rx="24" fill="${p.profilo.tema[0]}"/>`)
  out.push(tp.riga('ggNero', testoTasto, 18, { x: RR - bw + 26, y: by + 30, fill: scuroTasto }).svg)
  const fx = RR - 46
  out.push(`<path d="M${n1(fx)} ${by + 24}h16M${n1(fx + 10)} ${by + 18}l6 6-6 6" fill="none" stroke="${scuroTasto}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`)
  T('ggMono', 'il profilo per svago, dal vivo', 13, RX, by + 29, { fill: c.muted })

  const defs = `${f.defs}<clipPath id="${u}-b"><path d="M${X} ${Y + BH}V${Y + 20}a20 20 0 0 1 20 -20H${X + CW - 20}a20 20 0 0 1 20 20V${Y + BH}Z"/></clipPath><clipPath id="${u}-a"><circle cx="${ax}" cy="${ay}" r="${ar}"/></clipPath>${tp.defs()}`
  const style = `
    .alone{transform-box:fill-box;transform-origin:center;animation:alone 2.4s ease-out infinite}
    @keyframes alone{0%{transform:scale(.6);opacity:.5}80%,100%{transform:scale(1.7);opacity:0}}
    @media (prefers-reduced-motion:reduce){.alone{animation:none}}`
  return doc(W, H, `pzkko su pzkko.it: ${parolaStato}`, defs, style, out.join(''))
}

/**
 * Gli strumenti, presi da pzkko.it: gli stessi gruppi, gli stessi nomi, le
 * stesse icone, in pillole come i ruoli di Discord. L'altezza segue la lista.
 */
export function strumenti(nome, p) {
  const c = DISCORD[nome]
  const tp = tipografo('s')
  const W = 1200
  const L = 48
  const R = W - 48
  const u = `st${nome[0]}`
  const out = []
  const tot = p.strumenti.reduce((s, g) => s + g.voci.length, 0)
  out.push(tp.riga('ggForte', 'GLI STRUMENTI', 13, { x: L, y: 62, fill: c.muted, tracking: 0.08 }).svg)
  out.push(tp.riga('ggMono', `${tot} voci, le stesse di pzkko.it`, 13, { x: R, y: 62, fill: c.muted, anchor: 'end' }).svg)

  const PH = 38
  let y = 92
  let k = 0
  for (const g of p.strumenti) {
    const etichetta = `${g.titolo.toUpperCase()} — ${g.voci.length}`
    out.push(tp.riga('ggForte', etichetta, 12, { x: L, y: y + 12, fill: c.muted, tracking: 0.06 }).svg)
    y += 26
    let x = L
    for (const v of g.voci) {
      const tw = tp.misura('gg', v.nome, 16)
      const pw = 14 + 18 + 9 + tw + 16
      if (x + pw > R) {
        x = L
        y += PH + 8
      }
      const col = coloreIcona(p.icone, v.icona, nome, c.fg)
      out.push(
        `<g class="su" style="--i:${k++}"><rect x="${n1(x)}" y="${y}" width="${n1(pw)}" height="${PH}" rx="${PH / 2}" fill="${c.box}" stroke="${c.riga}"/>${p.icone[v.icona] ? icona(p.icone, v.icona, x + 14, y + 10, 18, col) : `<circle cx="${n1(x + 23)}" cy="${y + 19}" r="6" fill="${c.muted}"/>`}${tp.riga('gg', v.nome, 16, { x: x + 41, y: y + 25, fill: c.fg }).svg}</g>`,
      )
      x += pw + 8
    }
    y += PH + 24
  }
  const H = y + 22
  const f = fondoPzkko(nome, p.profilo.tema, W, H, u)
  const style = `
    .su{animation:su .7s ${EASE} backwards;animation-delay:calc(var(--i) * 18ms)}
    @keyframes su{from{opacity:0;transform:translateY(10px)}}
    @media (prefers-reduced-motion:reduce){.su{animation:none}}`
  return doc(W, H, `gli strumenti di pzkko: ${p.strumenti.flatMap((g) => g.voci.map((v) => v.nome)).join(', ')}`, f.defs + tp.defs(), style, f.svg + out.join(''))
}

// ── Dove trovarmi ───────────────────────────────────────────────────────────

/**
 * Una pillola per social: l'icona del marchio nel suo colore, il nome e
 * l'utente. `pieno` è il colore di fondo delle due che portano ai siti.
 */
export function pillola(nome, s, ICONE, { pieno, suPieno } = {}) {
  const c = TEMI[nome]
  const tp = tipografo('p')
  const H = 52
  const fg = pieno ? suPieno : c.fg
  const tn = tp.misura('sansForte', s.nome, 17)
  const tu = s.utente ? tp.misura('mono', s.utente, 13) : 0
  const haIcona = Boolean(ICONE[s.icona])
  const x0 = haIcona ? 50 : 22
  const W = Math.ceil(x0 + tn + (tu ? 10 + tu : 0) + (pieno ? 46 : 22))
  const fondo = pieno
    ? `<rect width="${W}" height="${H}" rx="${H / 2}" fill="${pieno}"/>`
    : `<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="${(H - 1.5) / 2}" fill="${c.card}" stroke="${nome === 'chiaro' ? 'rgba(26,27,26,.2)' : 'rgba(248,246,240,.22)'}" stroke-width="1.5"/>`
  const corpo = [
    haIcona ? icona(ICONE, s.icona, 20, 16, 20, pieno ? fg : coloreIcona(ICONE, s.icona, nome, c.fg, { scuro: s.scuro, chiaro: s.chiaro })) : '',
    tp.riga('sansForte', s.nome, 17, { x: x0, y: 32, fill: fg }).svg,
    tu ? tp.riga('mono', s.utente, 13, { x: x0 + tn + 10, y: 31.5, fill: pieno ? fg : c.muted, attrs: pieno ? 'opacity=".75"' : '' }).svg : '',
    pieno ? `<path d="M${W - 36} ${H / 2}h14M${W - 28} ${H / 2 - 6}l6 6-6 6" fill="none" stroke="${fg}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : '',
  ]
  return doc(W, H, `${s.nome}${s.utente ? ` ${s.utente}` : ''}`, tp.defs(), '', fondo + corpo.join(''))
}

// ── Il cantiere ─────────────────────────────────────────────────────────────

/**
 * Una scheda per ogni cosa in cantiere: che cos'è, il nome, due righe, con
 * cosa è fatta (le icone sono quelle di pzkko.it), dove sta e l'ultimo push.
 * `z`: { tipo, titolo, cosa, tec: [[nome, icona]], dove, push }.
 */
export function schedaCantiere(nome, z, ICONE) {
  const c = TEMI[nome]
  const tp = tipografo('k')
  const W = 592
  const H = 312
  const L = 32
  const R = W - 32
  const out = []
  const sito = z.tipo === 'sito'
  out.push(`<circle cx="${L + 5}" cy="45" r="5" fill="${sito ? c.live : c.accent}"/>`)
  out.push(tp.riga('mono', z.tipo, 13, { x: L + 20, y: 49.5, fill: c.muted }).svg)
  out.push(`<path d="M${R - 16} 52l14-14M${R - 13} 38h11v11" fill="none" stroke="${c.muted}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`)
  out.push(tp.riga('serif', tronca(tp, 'serif', z.titolo, 40, R - L), 40, { x: L, y: 108, tracking: -0.02, fill: c.fg }).svg)
  aCapo(tp, 'sans', z.cosa, 16.5, R - L, 3).forEach((r, i) => out.push(tp.riga('sans', r, 16.5, { x: L, y: 142 + i * 23, fill: c.muted }).svg))
  let x = L
  for (const [n, ic] of z.tec) {
    const tw = tp.misura('mono', n, 13)
    const ha = Boolean(ICONE[ic])
    const pw = (ha ? 34 : 14) + tw + 14
    if (x + pw > R) break
    out.push(`<rect x="${n1(x)}" y="218" width="${n1(pw)}" height="30" rx="15" fill="${c.soft}"/>`)
    if (ha) out.push(icona(ICONE, ic, x + 12, 226, 14, coloreIcona(ICONE, ic, nome, c.fg)))
    out.push(tp.riga('mono', n, 13, { x: x + (ha ? 34 : 14), y: 237.5, fill: c.fg }).svg)
    x += pw + 6
  }
  out.push(`<path d="M${L} 266.5H${R}" stroke="${c.line}"/>`)
  out.push(tp.riga('mono', tronca(tp, 'mono', z.dove, 13, R - L - 150), 13, { x: L, y: 289, fill: c.muted }).svg)
  if (z.push) out.push(tp.riga('mono', `push ${z.push}`, 13, { x: R, y: 289, fill: c.muted, anchor: 'end' }).svg)
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="24" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `${z.titolo}: ${z.cosa}`, tp.defs(), '', body)
}

// ── Cosa ho cambiato per ultimo ─────────────────────────────────────────────

/**
 * La testata di un commit: che tipo è e dove, il titolo in Fraunces, e in
 * basso da dove viene e quanto pesa (file, righe aggiunte e tolte, in
 * proporzione). `k`: { numero, parola, ambito, titolo, quando, dove, sigla,
 * file, piu, meno }.
 */
export function schedaCommit(nome, k) {
  const c = TEMI[nome]
  const tp = tipografo('m')
  const W = 1200
  const L = 56
  const R = W - 56
  const out = []
  out.push(tp.riga('serifI', k.numero, 34, { x: L, y: 70, fill: c.accent }).svg)
  let x = L + tp.misura('serifI', k.numero, 34) + 18
  const pill = (t, pieno) => {
    const w = tp.misura('mono', t, 14) + 28
    out.push(`<rect x="${n1(x + 0.5)}" y="44.5" width="${n1(w - 1)}" height="33" rx="16.5" fill="${pieno ? c.accentSoft : 'none'}" stroke="${pieno ? 'none' : c.line}"/>`)
    out.push(tp.riga('mono', t, 14, { x: x + 14, y: 66, fill: pieno ? (nome === 'chiaro' ? c.accentDeep : c.fg) : c.muted }).svg)
    x += w + 8
  }
  pill(k.parola, true)
  if (k.ambito) pill(k.ambito, false)
  out.push(tp.riga('mono', k.quando, 14, { x: R, y: 66, fill: c.muted, anchor: 'end' }).svg)

  const righe = aCapo(tp, 'serif', k.titolo, 42, R - L, 2)
  righe.forEach((r, i) => out.push(tp.riga('serif', r, 42, { x: L, y: 138 + i * 50, tracking: -0.02, fill: c.fg }).svg))
  const by = 138 + righe.length * 50 + 4
  out.push(`<path d="M${L} ${by + 0.5}H${R}" stroke="${c.line}"/>`)
  const ty = by + 38
  const sx = tp.riga('mono', k.dove, 14, { x: L, y: ty, fill: c.muted })
  out.push(sx.svg, tp.riga('mono', k.sigla, 14, { x: L + sx.width + 14, y: ty, fill: c.accent }).svg)

  // a destra: i file, e le righe in più e in meno su una barra sola
  const rosso = ROSSO[nome]
  const tMeno = `−${it(k.meno)}`
  const tPiu = `+${it(k.piu)}`
  let rx = R
  out.push(tp.riga('mono', tMeno, 16, { x: rx, y: ty, fill: rosso, anchor: 'end' }).svg)
  rx -= tp.misura('mono', tMeno, 16) + 12
  out.push(tp.riga('mono', tPiu, 16, { x: rx, y: ty, fill: c.live, anchor: 'end' }).svg)
  rx -= tp.misura('mono', tPiu, 16) + 16
  const BW = 150
  const tot = k.piu + k.meno || 1
  const wp = Math.max(k.piu ? 4 : 0, Math.min(BW - (k.meno ? 4 : 0), (k.piu / tot) * BW))
  out.push(`<clipPath id="pm-${nome}"><rect x="${n1(rx - BW)}" y="${ty - 12}" width="${BW}" height="10" rx="5"/></clipPath><g clip-path="url(#pm-${nome})"><rect x="${n1(rx - BW)}" y="${ty - 12}" width="${BW}" height="10" fill="${rosso}"/><rect class="lato" style="--i:0" x="${n1(rx - BW)}" y="${ty - 12}" width="${n1(wp)}" height="10" fill="${c.live}"/></g>`)
  rx -= BW + 16
  out.push(tp.riga('mono', `${it(k.file)} file`, 14, { x: rx, y: ty, fill: c.muted, anchor: 'end' }).svg)

  const H = ty + 34
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `${k.parola}: ${k.titolo}`, tp.defs(), ANIMA_BARRE, body)
}

// ── Le novità ───────────────────────────────────────────────────────────────

/**
 * La settimana in una riga: quanti commit, giorno per giorno, e dove sono
 * andati. `s`: { giorni: [{ data, n }] (sette), ambiti: [{ nome, n }] }.
 */
export function settimana(nome, s) {
  const c = TEMI[nome]
  const tp = tipografo('w')
  const W = 1200
  const H = 330
  const L = 56
  const R = W - 56
  const out = []
  const T = (key, t, size, x, y, o = {}) => out.push(tp.riga(key, t, size, { x, y, fill: c.muted, ...o }).svg)
  const tot = s.giorni.reduce((a, d) => a + d.n, 0)
  const attivi = s.giorni.filter((d) => d.n).length
  T('mono', 'gli ultimi 7 giorni', 15, L, 62)
  T('mono', `dal ${giorno(s.giorni[0].data)} al ${giorno(s.giorni.at(-1).data)}`, 15, R, 62, { anchor: 'end' })
  out.push(`<path d="M${L} 86.5H${R}" stroke="${c.line}"/>`)

  T('serif', it(tot), 112, L - 4, 218, { fill: c.accent, tracking: -0.03 })
  T('sans', tot === 1 ? 'commit' : 'commit', 20, L, 256, { fill: c.fg })
  T('mono', `in ${attivi} ${attivi === 1 ? 'giorno' : 'giorni'} su 7`, 14, L, 282)

  const b = barre(s.giorni.map((d) => d.n), { x0: 360, x1: 700, top: 136, base: 252, gap: 12, colore: c.accent, vuoto: c.line, colori: (i) => (i === 6 ? c.accentDeep : c.accent) })
  out.push(b.svg, `<path d="M360 252.5H700" stroke="${c.line}"/>`)
  s.giorni.forEach((d, i) => {
    T('mono', GIORNI[feriale(d.data)], 13, b.x(i), 276, { anchor: 'middle' })
    if (d.n) T('mono', String(d.n), 13, b.x(i), 252 - b.altezza(d.n) - 8, { anchor: 'middle', fill: c.fg })
  })

  const ax = 770
  const voci = s.ambiti.slice(0, 6)
  const max = Math.max(1, ...voci.map((v) => v.n))
  const lw = Math.max(0, ...voci.map((v) => tp.misura('mono', v.nome, 14)))
  voci.forEach((v, i) => {
    const y = 128 + i * 29
    T('mono', v.nome, 14, ax, y + 5, { fill: c.fg })
    const x0 = ax + lw + 16
    const w = Math.max(4, (v.n / max) * (R - x0 - 44))
    out.push(`<rect class="lato" style="--i:${i}" x="${n1(x0)}" y="${y - 6}" width="${n1(w)}" height="12" rx="6" fill="${i ? c.accentSoft : c.accent}"/>`)
    T('mono', String(v.n), 13, x0 + w + 10, y + 5)
  })
  if (!voci.length) T('sans', 'una settimana di pausa.', 18, ax, 190)

  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `gli ultimi 7 giorni: ${tot} commit`, tp.defs(), ANIMA_BARRE, body)
}

// ── I numeri ────────────────────────────────────────────────────────────────

/**
 * Il cruscotto: quattro riquadri (ognuno col suo disegno piccolo), gli ultimi
 * 30 giorni con la media, e i linguaggi in classifica. `n` arriva da
 * genera.mjs: { oggi, totale, settimane, attivi, giorniAnno, fila, record,
 * ultimi14, pieno, repository, stelle, trenta, lingue }.
 */
export function cruscotto(nome, n) {
  const c = TEMI[nome]
  const tp = tipografo('n')
  const W = 1200
  const H = 700
  const L = 56
  const R = W - 56
  const out = []
  const T = (key, t, size, x, y, o = {}) => out.push(tp.riga(key, t, size, { x, y, fill: c.muted, ...o }).svg)

  T('mono', 'i numeri · ultimi 12 mesi', 15, L, 62)
  T('mono', `aggiornati al ${giorno(n.oggi)}`, 15, R, 62, { anchor: 'end' })
  out.push(`<path d="M${L} 86.5H${R}" stroke="${c.line}"/>`)

  // ── i quattro riquadri ──
  const GAP = 16
  const TW = (R - L - GAP * 3) / 4
  const TY = 112
  const TH = 232
  const P = 22
  // la curva delle settimane, col fondo sfumato
  const curva = (x, y, w, h) => {
    const v = n.settimane
    const max = Math.max(1, ...v)
    const pts = v.map((k, i) => [x + (i / (v.length - 1)) * w, y + h - (k / max) * h])
    const d = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${n1(px)} ${n1(py)}`).join('')
    return `<path d="${d}L${n1(x + w)} ${y + h}L${x} ${y + h}Z" fill="${c.accentSoft}" opacity=".7"/><path d="${d}" fill="none" stroke="${c.accent}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${n1(pts.at(-1)[0])}" cy="${n1(pts.at(-1)[1])}" r="3.5" fill="${c.accent}"/>`
  }
  const avanzamento = (x, y, w, parte) =>
    `<rect x="${x}" y="${y}" width="${n1(w)}" height="10" rx="5" fill="${c.soft}"/><rect class="lato" style="--i:1" x="${x}" y="${y}" width="${n1(Math.max(10, w * parte))}" height="10" rx="5" fill="${c.accent}"/>`
  const puntini = (x, y, w) => {
    const passo = w / n.ultimi14.length
    return n.ultimi14.map((d, i) => `<rect x="${n1(x + i * passo)}" y="${y}" width="${n1(passo - 4)}" height="${n1(passo - 4)}" rx="3" fill="${d.n ? c.accent : c.soft}"/>`).join('')
  }
  const riquadri = [
    { e: 'commit', v: it(n.totale), nota: 'settimana per settimana', viz: (x, y, w) => curva(x, y - 6, w, 34) },
    { e: 'giorni di lavoro', v: it(n.attivi), nota: `su ${n.giorniAnno}: uno ogni ${n.attivi ? (n.giorniAnno / n.attivi).toFixed(1).replace('.', ',') : '—'}`, viz: (x, y, w) => avanzamento(x, y + 14, w, n.attivi / n.giorniAnno) },
    { e: n.fila === 1 ? 'giorno di fila' : 'giorni di fila', v: it(n.fila), nota: `il record è ${n.record}`, accento: true, viz: (x, y, w) => puntini(x, y + 10, w) },
    { e: 'commit in un giorno', v: it(n.pieno.n), nota: `il ${giorno(n.pieno.data)}`, viz: (x, y, w) => `<path d="M${x} ${y + 24.5}H${n1(x + w)}" stroke="${c.line}"/>${tp.riga('mono', `${n.repository} repository · ${n.stelle} ${n.stelle === 1 ? 'stella' : 'stelle'}`, 13, { x, y: y + 22 - 6, fill: c.muted }).svg}` },
  ]
  riquadri.forEach((q, i) => {
    const x = L + i * (TW + GAP)
    out.push(`<g class="su" style="--i:${i}"><rect x="${n1(x + 0.5)}" y="${TY + 0.5}" width="${n1(TW - 1)}" height="${TH - 1}" rx="20" fill="${c.card}" stroke="${c.line}"/>${tp.riga('serif', q.v, 84, { x: x + P - 3, y: TY + 104, tracking: -0.03, fill: q.accento ? c.accent : c.fg }).svg}${tp.riga('sans', q.e, 19, { x: x + P, y: TY + 138, fill: c.fg }).svg}${tp.riga('mono', tronca(tp, 'mono', q.nota, 12.5, TW - P * 2), 12.5, { x: x + P, y: TY + 160, fill: c.muted }).svg}${q.viz(x + P, TY + 178, TW - P * 2)}</g>`)
  })

  // ── gli ultimi 30 giorni ──
  const meta = 720
  T('mono', 'gli ultimi 30 giorni', 15, L, 404)
  const tot30 = n.trenta.reduce((s, d) => s + d.n, 0)
  T('mono', `${it(tot30)} commit · media ${(tot30 / n.trenta.length).toFixed(1).replace('.', ',')} al giorno`, 13, meta, 404, { anchor: 'end' })
  const b = barre(n.trenta.map((d) => d.n), { x0: L, x1: meta, top: 446, base: 590, gap: 5, colore: c.accent, vuoto: c.line, colori: (i) => (i === n.trenta.length - 1 ? c.accentDeep : feriale(n.trenta[i].data) > 4 ? mescola(c.accent, c.bg, 0.45) : c.accent) })
  out.push(b.svg, `<path d="M${L} 590.5H${meta}" stroke="${c.line}"/>`)
  const ym = 590 - ((tot30 / n.trenta.length) / b.max) * (590 - 446)
  if (tot30) out.push(`<path d="M${L} ${n1(ym)}H${meta}" stroke="${c.fg}" stroke-width="1" stroke-dasharray="3 5" opacity=".55"/>`)
  const im = n.trenta.findIndex((d) => d.n === b.max)
  if (b.max > 1 && im >= 0) T('mono', String(b.max), 13, b.x(im), 590 - b.altezza(b.max) - 8, { anchor: 'middle', fill: c.fg })
  T('mono', giorno(n.trenta[0].data), 13, L, 614)
  T('mono', `oggi, ${giorno(n.trenta.at(-1).data)}`, 13, meta, 614, { anchor: 'end' })
  out.push(`<rect x="${L}" y="636" width="12" height="12" rx="3" fill="${c.accent}"/>`)
  T('mono', 'feriali', 13, L + 20, 647)
  out.push(`<rect x="${L + 96}" y="636" width="12" height="12" rx="3" fill="${mescola(c.accent, c.bg, 0.45)}"/>`)
  T('mono', 'sabato e domenica', 13, L + 116, 647)

  // ── i linguaggi ──
  const lx = 776
  T('mono', 'i linguaggi, per byte di codice', 15, lx, 404)
  const tot = n.lingue.reduce((s, l) => s + l.byte, 0) || 1
  const pal = CATEGORIE[nome]
  const voci = n.lingue.slice(0, 5).map((l, i) => ({ ...l, colore: pal[i] }))
  const altro = n.lingue.slice(5).reduce((s, l) => s + l.byte, 0)
  if (altro) voci.push({ nome: 'altro', byte: altro, colore: pal[5] })
  const lw = Math.max(0, ...voci.map((v) => tp.misura('mono', v.nome.toLowerCase(), 14)))
  const max = Math.max(...voci.map((v) => v.byte), 1)
  voci.forEach((v, i) => {
    const y = 446 + i * 34
    const pct = (v.byte / tot) * 100
    T('mono', v.nome.toLowerCase(), 14, lx, y + 5, { fill: c.fg })
    const x0 = lx + lw + 16
    const w = Math.max(4, (v.byte / max) * (R - x0 - 58))
    out.push(`<rect class="lato" style="--i:${i}" x="${n1(x0)}" y="${y - 7}" width="${n1(w)}" height="14" rx="7" fill="${v.colore}"/>`)
    T('mono', `${pct < 1 ? '<1' : Math.round(pct)}%`, 13, x0 + w + 10, y + 5)
  })

  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `i numeri: ${it(n.totale)} commit in dodici mesi, ${n.attivi} giorni di lavoro, ${n.fila} di fila`, tp.defs(), ANIMA_BARRE, body)
}

// ── Quando lavoro ───────────────────────────────────────────────────────────

/**
 * Quando lavora alberto: le settimane dell'anno con la media mobile, la
 * griglia giorno per ora (ora italiana) e gli argomenti dei commit. `a`:
 * { oggi, settimane: [{ data, n }], griglia: 7 × 24, nCommit, ambiti: [{ nome, n }] }.
 */
export function attivita(nome, a) {
  const c = TEMI[nome]
  const pal = LIVELLI[nome]
  const tp = tipografo('a')
  const W = 1200
  const H = 760
  const L = 56
  const R = W - 56
  const out = []
  const T = (key, t, size, x, y, o = {}) => out.push(tp.riga(key, t, size, { x, y, fill: c.muted, ...o }).svg)

  T('mono', 'quando lavoro · ultimi 12 mesi', 15, L, 62)
  T('mono', `aggiornato al ${giorno(a.oggi)}`, 15, R, 62, { anchor: 'end' })
  out.push(`<path d="M${L} 86.5H${R}" stroke="${c.line}"/>`)

  // ── settimana per settimana, con la media di quattro settimane ──
  T('mono', 'i commit, settimana per settimana', 15, L, 130)
  out.push(`<path d="M${R - 268} 125H${R - 240}" stroke="${c.fg}" stroke-width="2" stroke-linecap="round"/>`)
  T('mono', 'la media di 4 settimane', 13, R, 130, { anchor: 'end' })
  const v = a.settimane.map((s) => s.n)
  const BASE = 320
  const sett = barre(v, { x0: L, x1: R, top: 172, base: BASE, gap: 4, colore: mescola(c.accent, c.bg, 0.5), vuoto: c.line, colori: (i) => (i === v.length - 1 ? c.accent : mescola(c.accent, c.bg, 0.5)) })
  out.push(sett.svg, `<path d="M${L} ${BASE + 0.5}H${R}" stroke="${c.line}"/>`)
  const media = v.map((_, i) => {
    const pezzo = v.slice(Math.max(0, i - 3), i + 1)
    return pezzo.reduce((s, k) => s + k, 0) / pezzo.length
  })
  out.push(`<path d="${media.map((m, i) => `${i ? 'L' : 'M'}${n1(sett.x(i))} ${n1(BASE - (m / sett.max) * (BASE - 172))}`).join('')}" fill="none" stroke="${c.fg}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`)
  let mese = Number(a.settimane[0]?.data.slice(5, 7)) - 1
  a.settimane.forEach((s, i) => {
    const m = Number(s.data.slice(5, 7)) - 1
    if (i && m !== mese && i < a.settimane.length - 2) T('mono', MESI[m], 13, sett.x(i), BASE + 24, { anchor: 'middle' })
    mese = m
  })
  const imax = v.indexOf(sett.max)
  if (sett.max > 0) T('mono', String(sett.max), 13, sett.x(imax), BASE - sett.altezza(sett.max) - 8, { anchor: 'middle', fill: c.fg })

  // ── giorno per ora ──
  const GY = 432
  T('mono', 'a che ora, in che giorno', 15, L, GY - 34)
  const gx = L + 44
  const cw = 22
  const ch = 26
  const piatta = a.griglia.flat().filter(Boolean).sort((x, y) => x - y)
  const q = (p) => piatta[Math.min(piatta.length - 1, Math.floor(p * piatta.length))] || 1
  const soglie = [q(0.25), q(0.5), q(0.75)]
  const livello = (k) => (!k ? 0 : k <= soglie[0] ? 1 : k <= soglie[1] ? 2 : k <= soglie[2] ? 3 : 4)
  a.griglia.forEach((riga, d) => {
    T('mono', GIORNI[d], 13, L, GY + d * ch + 16)
    riga.forEach((k, h) => out.push(`<rect x="${gx + h * cw}" y="${GY + d * ch}" width="${cw - 3}" height="${ch - 3}" rx="4" fill="${pal[livello(k)]}"/>`))
  })
  for (const h of [0, 6, 12, 18, 23]) T('mono', String(h), 13, gx + h * cw + (cw - 3) / 2, GY + 7 * ch + 18, { anchor: 'middle' })
  const perOra = Array.from({ length: 24 }, (_, h) => a.griglia.reduce((s, r) => s + r[h], 0))
  const picco = perOra.indexOf(Math.max(...perOra))
  const perGiorno = a.griglia.map((r) => r.reduce((s, k) => s + k, 0))
  const gmax = perGiorno.indexOf(Math.max(...perGiorno))
  const NOMI_GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
  const ly = GY + 7 * ch + 58
  T('mono', 'meno', 13, L, ly + 12)
  let px = L + tp.misura('mono', 'meno', 13) + 12
  pal.forEach((col) => {
    out.push(`<rect x="${n1(px)}" y="${ly}" width="16" height="16" rx="4" fill="${col}"/>`)
    px += 21
  })
  T('mono', 'più', 13, px + 7, ly + 12)
  if (a.nCommit) T('mono', `il picco: alle ${picco}:00, di ${NOMI_GIORNI[gmax]} · ora italiana`, 13, gx + 24 * cw - 3, ly + 12, { anchor: 'end' })

  // ── di cosa parlano i commit ──
  const ax = 690
  T('mono', 'su cosa', 15, ax, GY - 34)
  T('mono', `l’argomento di ${it(a.nCommit)} commit`, 13, R, GY - 34, { anchor: 'end' })
  const voci = a.ambiti.slice(0, 9)
  const max = Math.max(1, ...voci.map((x) => x.n))
  const lw = Math.max(0, ...voci.map((x) => tp.misura('mono', x.nome, 14)))
  voci.forEach((x, i) => {
    const y = GY + 12 + i * 28
    T('mono', x.nome, 14, ax, y + 5, { fill: c.fg })
    const x0 = ax + lw + 16
    const w = Math.max(4, (x.n / max) * (R - x0 - 48))
    out.push(`<rect class="lato" style="--i:${i}" x="${n1(x0)}" y="${y - 6}" width="${n1(w)}" height="12" rx="6" fill="${i < 3 ? c.accent : mescola(c.accent, c.bg, 0.5)}"/>`)
    T('mono', String(x.n), 13, x0 + w + 10, y + 5)
  })

  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="${c.bg}" stroke="${c.line}"/>${out.join('')}`
  return doc(W, H, `quando lavora alberto: ${a.nCommit} commit nell’ultimo anno, il picco alle ${picco}:00`, tp.defs(), ANIMA_BARRE, body)
}

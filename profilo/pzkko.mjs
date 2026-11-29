// Quello che il profilo prende da pzkko.it, a ogni giro: i caratteri (gg sans,
// gg mono, Pricedown, ABC Ginto Nord), le icone dei marchi, la lista degli
// strumenti, i social e il profilo «segnaletica» (tema, foto, banner, bio).
// Il sito è la fonte: se lì cambia una voce, qui cambia da sola. I file di
// configurazione si leggono come testo, non si eseguono.

import { registraCaratteri } from './caratteri.mjs'

const SITO = 'https://pzkko.it'
const UA = { 'user-agent': 'ygpzk-profilo' }

async function prendi(percorso, come = 'text') {
  try {
    const r = await fetch(SITO + percorso, { headers: UA, signal: AbortSignal.timeout(20000) })
    if (!r.ok) return null
    return come === 'text' ? await r.text() : Buffer.from(await r.arrayBuffer())
  } catch {
    return null
  }
}

async function immagine(percorso, tipo) {
  const b = await prendi(percorso, 'buffer')
  return b ? `data:${tipo};base64,${b.toString('base64')}` : null
}

/** Il blocco `export const NOME = [ … ]` di config.js, riga per riga. */
function blocco(testo, nome) {
  const i = testo.indexOf(`export const ${nome} = [`)
  if (i < 0) return []
  return testo.slice(i, testo.indexOf('\n]', i)).split('\n').slice(1)
}

const campo = (riga, nome) => riga.match(new RegExp(`(?:^|[^a-zA-Z])${nome}: '([^']*)'`))?.[1]

function leggiSocial(righe) {
  return righe
    .filter((r) => /^\s*\{/.test(r))
    .map((r) => ({ id: campo(r, 'key'), nome: campo(r, 'name'), utente: campo(r, 'handle'), url: campo(r, 'url'), icona: campo(r, 'icon'), scuro: campo(r, 'dark'), chiaro: campo(r, 'light') }))
    .filter((s) => s.id && s.url)
}

/** Gli strumenti a gruppi: una riga di commento apre un gruppo. */
function leggiStrumenti(righe) {
  const gruppi = []
  for (const r of righe) {
    const titolo = r.match(/^\s*\/\/\s*(.+?)\s*(?:\(.*)?$/)
    if (titolo) {
      gruppi.push({ titolo: titolo[1], voci: [] })
      continue
    }
    const voci = [...r.matchAll(/\['([^']+)',\s*'([^']+)'\]/g)].map((m) => ({ nome: m[1], icona: m[2] }))
    if (voci.length) (gruppi.at(-1) || gruppi[gruppi.push({ titolo: '', voci: [] }) - 1]).voci.push(...voci)
  }
  return gruppi.filter((g) => g.voci.length)
}

/** Tutto insieme; quello che non arriva resta null o vuoto, e chi disegna si regola. */
export async function pzkko() {
  const CARATTERI = { gg: 'ggsans-500', ggForte: 'ggsans-700', ggNero: 'ggsans-800', ggMono: 'ggmono-400', prezzo: 'dn-pricedown', ginto: 'gintonord-800' }
  const [config, icone, avatar, banner, ...woff] = await Promise.all([
    prendi('/assets/config.js'),
    prendi('/assets/icons.js'),
    immagine('/media/profilo/avatar.webp', 'image/webp'),
    immagine('/media/profilo/banner.webp', 'image/webp'),
    ...Object.values(CARATTERI).map((f) => prendi(`/fonts/${f}.woff2`, 'buffer')),
  ])
  await registraCaratteri(Object.fromEntries(Object.keys(CARATTERI).map((k, i) => [k, woff[i]])))

  let ICONE = {}
  try {
    const i = icone.indexOf('{', icone.indexOf('export const ICONS'))
    ICONE = JSON.parse(icone.slice(i, icone.lastIndexOf('}') + 1))
  } catch {}

  const c = config || ''
  const tema = c.match(/theme: \['(#[0-9a-f]{6})', '(#[0-9a-f]{6})'\]/i)
  const progetti = blocco(c, 'PROJECTS').map((r) => campo(r, 'kind')).filter(Boolean)
  return {
    icone: ICONE,
    strumenti: leggiStrumenti(blocco(c, 'TOOLS')),
    social: leggiSocial(blocco(c, 'SOCIALS')),
    personali: leggiSocial(blocco(c, 'PERSONAL_SOCIALS')),
    profilo: {
      tema: tema ? [tema[1], tema[2]] : ['#ffd21a', '#d81e1e'],
      bio: (campo(c, 'bio') || '').split(String.fromCharCode(92) + 'n').join(' ').trim(),
      pronomi: campo(c, 'pronouns') || '',
      avatar,
      banner,
    },
    progetti: { tutti: progetti.length, giochi: progetti.filter((k) => k === 'game').length, programmi: progetti.filter((k) => k === 'tool').length, siti: progetti.filter((k) => k === 'site').length },
  }
}

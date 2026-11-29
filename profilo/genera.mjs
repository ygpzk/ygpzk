// Rifà il profilo: legge GitHub, Discord e pzkko.it, ridisegna le immagini in
// immagini/ e riscrive nel README.md le parti fra <!-- nome:inizio --> e
// <!-- nome:fine -->. Il resto del README si scrive a mano e qui non si tocca.
//
//   node profilo/genera.mjs          (con GH_TOKEN o GITHUB_TOKEN, se c'è)
//
// Lo lancia la Action «profilo» più volte al giorno (quando far partire i giri a
// orario lo decide GitHub): se non è cambiato niente, non c'è niente da committare.

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { caricaCaratteri } from './caratteri.mjs'
import { commitRecenti, dettaglio, repository, calendario, automatico, storia, senzaCopie } from './github.mjs'
import { testa, tasto, TEMI } from './svg.mjs'
import { calendario3d } from './schede.mjs'
import { schedaPzkko, strumenti, pillola, schedaCantiere, schedaCommit, settimana, cruscotto, attivita } from './tavole.mjs'
import { discord, DISCORD_ID } from './discord.mjs'
import { pzkko } from './pzkko.mjs'

const LOGIN = 'ygpzk'
const REPO = `${LOGIN}/${LOGIN}`
const SITO = 'https://www.albertopecchini.it'
const PZKKO = 'https://pzkko.it'
const AP = `https://github.com/${LOGIN}/AP/tree/main/`
const radice = new URL('..', import.meta.url)
const percorso = (p) => new URL(p, radice)

// Il cantiere, a parole mie: i siti e i programmi, uno per scheda. `repo` dice
// da quale repository si legge l'ultimo push; `tec` sono [nome, icona di pzkko.it].
const CANTIERE = [
  { id: 'albertopecchini', tipo: 'sito', titolo: 'albertopecchini.it', url: SITO, repo: 'AP', dove: 'ygpzk/AP · albertopecchini.it/', cosa: 'il portfolio e il sito principale: statico, senza framework, con le pagine generate in build da dati e template.', tec: [['Vite', 'vite'], ['JavaScript', 'javascript'], ['CSS', 'css']] },
  { id: 'pzkko', tipo: 'sito', titolo: 'pzkko.it', url: PZKKO, repo: 'AP', dove: 'ygpzk/AP · pzkko.it/', cosa: 'il profilo per svago, fatto come quello di discord e dal vivo: bacheca, progetti, giochi, studio e frontiera.', tec: [['JavaScript', 'javascript'], ['Tailwind CSS', 'tailwindcss'], ['three.js', 'threejs']] },
  { id: 'donelli', tipo: 'sito', titolo: 'ing. dario donelli', url: 'https://dariodonelli.vercel.app', repo: 'dariodonelli', dove: 'ygpzk/dariodonelli', cosa: 'il sito dello studio dell’ing. Dario Donelli: l’archivio di 34 lavori con le tavole e le fotografie, in bianco e nero come la sua targa.', tec: [['React', 'react'], ['Vite', 'vite'], ['Vercel', 'vercel']] },
  { id: 'direttaos', tipo: 'programma per windows', titolo: 'diretta os', url: `${PZKKO}/direttaos/`, repo: 'AP', dove: 'ygpzk/AP · DirettaOS/', cosa: 'la regia delle sovrimpressioni per le dirette: livelli web da 1920 × 1080 accesi da un pannello sul pc.', tec: [['Node.js', 'nodejs'], ['C#', 'csharp'], ['PowerShell', 'powershell'], ['FFmpeg', 'ffmpeg']] },
  { id: 'lezionios', tipo: 'programma per windows', titolo: 'lezioni os', url: `${AP}LezioniOS`, repo: 'AP', dove: 'ygpzk/AP · LezioniOS/', cosa: 'registra la lezione, la trascrive mentre va, pulisce la lavagna e la mette in galleria. gira tutto sul pc.', tec: [['Node.js', 'nodejs'], ['Python', 'python'], ['FFmpeg', 'ffmpeg']] },
  { id: 'postaos', tipo: 'programma per windows', titolo: 'posta os', url: `${AP}PostaOS`, repo: 'AP', dove: 'ygpzk/AP · PostaOS/', cosa: 'da appunti disordinati a un’email html autosufficiente, dal terminale.', tec: [['C#', 'csharp'], ['HTML', 'html5']] },
  { id: 'puliziaos', tipo: 'programma per windows', titolo: 'pulizia os', url: `${AP}PuliziaOS`, repo: 'AP', dove: 'ygpzk/AP · PuliziaOS/', cosa: 'esamina la cartella di un progetto e riferisce cosa si può togliere, senza toccare niente.', tec: [['C#', 'csharp']] },
  { id: 'matricios', tipo: 'programma per windows', titolo: 'matrici os', url: `${AP}MatriciOS`, repo: 'AP', dove: 'ygpzk/AP · MatriciOS/', cosa: 'un terminale didattico sulle matrici: lezioni ed esercizi in un solo .exe.', tec: [['C#', 'csharp']] },
  { id: 'profilo', tipo: 'questo profilo', titolo: 'ygpzk', url: `https://github.com/${LOGIN}`, repo: LOGIN, dove: 'ygpzk/ygpzk', cosa: 'il readme che stai leggendo: si riscrive da solo, con le immagini disegnate in svg nei caratteri dei due siti.', tec: [['Node.js', 'nodejs'], ['JavaScript', 'javascript']] },
]

// I repository che nel profilo non compaiono, né nel cantiere né nei commit:
// dicono dove abito.
const NASCOSTI = new Set(['rivaltasulmincio', 'cascinafontana'])
const visibile = (repo) => !NASCOSTI.has(repo.split('/').pop())

// i nomi con cui firmo i commit: molti hanno un'email che GitHub non lega
// all'account, e senza questi nomi non li conterebbe nessuno
const NOMI = ['Alberto Pecchini', 'albertoxpecchini', 'alberto', 'ygpzk']

// i tipi dei commit (conventional commits), detti in italiano
const TIPI = {
  feat: 'novità',
  fix: 'riparazione',
  chore: 'manutenzione',
  docs: 'documenti',
  style: 'ritocco',
  refactor: 'riordino',
  perf: 'più veloce',
  test: 'prove',
  build: 'build',
  ci: 'automazione',
  revert: 'marcia indietro',
}

const fuso = { timeZone: 'Europe/Rome' }
const quando = (iso) => new Date(iso).toLocaleString('it-IT', { ...fuso, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const giornoCorto = (iso) => new Date(iso).toLocaleDateString('it-IT', { ...fuso, day: 'numeric', month: 'short' })
const romano = (iso) => new Date(iso).toLocaleString('sv-SE', fuso) // AAAA-MM-GG HH:MM:SS, ora italiana
const oggiISO = () => new Date().toLocaleDateString('sv-SE', fuso) // AAAA-MM-GG
const feriale = (g) => (new Date(`${g}T12:00:00Z`).getUTCDay() + 6) % 7
const it = (n) => n.toLocaleString('it-IT')
const pl = (n, uno, tanti) => `${it(n)} ${n === 1 ? uno : tanti}`
const md = (s) => s.replace(/([\\`*_[\]<>|])/g, '\\$1')

/** «feat(tempo): la macchina…» → { tipo, ambito, testo } */
function leggi(titolo) {
  const m = titolo.match(/^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/)
  if (m && TIPI[m[1].toLowerCase()]) return { tipo: m[1].toLowerCase(), ambito: m[2] || '', testo: m[3] }
  return { tipo: '', ambito: '', testo: titolo }
}

// lo stesso argomento scritto in due modi conta una volta; in AP, che tiene
// tante cose, un commit senza ambito va fra i «vari»
const STESSO = { pzkko: 'pzkko.it', ap: 'vari', portfolio: 'albertopecchini.it', sito: 'albertopecchini.it' }

/** Di cosa parla un commit: l'ambito fra parentesi, o il repository. */
const argomento = (c) => {
  const a = (leggi(c.titolo).ambito || c.repo.split('/')[1]).toLowerCase()
  return STESSO[a] || a
}

/** Il primo paragrafo del corpo del commit, senza le firme né gli elenchi. */
function spiegazione(corpo) {
  const p = corpo
    .split(/\n\s*\n/)
    .map((s) => s.replace(/\s*\n\s*/g, ' ').trim())
    .find((s) => s && !/^(Co-Authored-By|Signed-off-by|🤖)/i.test(s) && !/^[-*] /.test(s))
  if (!p) return ''
  return p.length > 320 ? `${p.slice(0, 317).replace(/\s+\S*$/, '')}…` : p
}

// ── Cosa ho cambiato per ultimo ─────────────────────────────────────────────

const STATI = {
  modified: { segno: '!', parola: ['modificato', 'modificati'], ordine: 0 },
  changed: { segno: '!', parola: ['modificato', 'modificati'], ordine: 0 },
  added: { segno: '+', parola: ['aggiunto', 'aggiunti'], ordine: 1 },
  copied: { segno: '+', parola: ['aggiunto', 'aggiunti'], ordine: 1 },
  renamed: { segno: '!', parola: ['spostato', 'spostati'], ordine: 2 },
  removed: { segno: '-', parola: ['rimosso', 'rimossi'], ordine: 3 },
}

const cartella = (f) => (f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : './')

function prefissoComune(nomi) {
  let p = nomi[0]?.includes('/') ? cartella(nomi[0]) : ''
  for (const n of nomi) while (p && !n.startsWith(p)) p = p.slice(0, p.slice(0, -1).lastIndexOf('/') + 1)
  return p
}

/** Le righe del blocco ```diff: i file, o la cartella se sono tanti nello stesso posto. */
function righeDiff(files, max = 14) {
  const righe = []
  const perStato = {}
  for (const f of files) (perStato[STATI[f.stato]?.ordine ?? 0] ||= []).push(f)
  for (const k of Object.keys(perStato).sort()) {
    const gruppi = new Map()
    for (const f of perStato[k]) {
      const c = cartella(f.nome)
      if (!gruppi.has(c)) gruppi.set(c, [])
      gruppi.get(c).push(f)
    }
    for (const [c, fs] of gruppi) {
      const s = STATI[fs[0].stato] || STATI.modified
      if (fs.length >= 4) {
        righe.push(`${s.segno} ${c}  (${pl(fs.length, 'file', 'file')} ${s.parola[1]})`)
        continue
      }
      for (const f of fs) {
        const conti = f.piu || f.meno ? `  +${it(f.piu)} −${it(f.meno)}` : ''
        const nome = f.stato === 'renamed' && f.prima ? `${f.prima} → ${f.nome.split('/').pop()}` : f.nome
        righe.push(`${s.segno} ${nome}${conti}`)
      }
    }
  }
  if (righe.length > max) {
    const resto = righe.length - (max - 1)
    return [...righe.slice(0, max - 1), `# … e altre ${it(resto)} righe come queste`]
  }
  return righe
}

/** «2 modificati + 12 aggiunti − 8 rimossi», nell'ordine in cui lo si dice. */
function conto(files) {
  const n = [0, 0, 0, 0]
  for (const f of files) n[(STATI[f.stato] || STATI.modified).ordine]++
  const parole = [STATI.modified, STATI.added, STATI.renamed, STATI.removed].map((s) => s.parola)
  // il primo termine va da sé, gli altri col loro segno: chi toglie fa «−»
  return (
    n
      .map((k, i) => (k ? { k, i } : null))
      .filter(Boolean)
      .map(({ k, i }, j) => `${j ? (i === 3 ? ' − ' : ' + ') : ''}${it(k)} ${parole[i][k === 1 ? 0 : 1]}`)
      .join('') || 'nessun file'
  )
}

/** Un commit: la testata disegnata (porta al commit), due righe, e i file da aprire. */
function bloccoCommit(c, i) {
  const { tipo, ambito, testo } = leggi(c.titolo)
  const s = c.stats || { additions: 0, deletions: 0 }
  const k = {
    numero: `0${i + 1}`,
    parola: TIPI[tipo] || 'commit',
    ambito,
    titolo: testo,
    quando: quando(c.data),
    dove: `${c.repo.split('/')[1]} · ${c.ramo}`,
    sigla: c.sha.slice(0, 7),
    file: c.files.length,
    piu: s.additions,
    meno: s.deletions,
  }
  const [chiaro, scuro] = ['chiaro', 'scuro'].map((t) => scrivi(`commit-${i + 1}-${t}.svg`, schedaCommit(t, k)))
  // la cartella che hanno in comune tutti i file va in testa, una volta sola
  const p = prefissoComune(c.files.flatMap((f) => [f.nome, f.prima].filter(Boolean)))
  const togli = (n) => (n && n.startsWith(p) ? n.slice(p.length) : n)
  const diff = [...(p ? [`@@ ${p} @@`] : []), ...righeDiff(c.files.map((f) => ({ ...f, nome: togli(f.nome), prima: togli(f.prima) })))]
  const spieg = spiegazione(c.corpo)
  return [
    `<a href="${c.url}">${picture(chiaro, scuro, `${k.parola}${ambito ? ` in ${ambito}` : ''}: ${testo.replace(/"/g, '')}`, 'width="100%"')}</a>`,
    '',
    ...(spieg ? [`> ${md(spieg)}`, ''] : []),
    `<details><summary><b>i file</b> · ${conto(c.files)}</summary>`,
    '',
    '```diff',
    ...diff,
    '```',
    '',
    '</details>',
  ].join('\n')
}

// ── Le novità ───────────────────────────────────────────────────────────────

/** Le ultime novità (i commit «feat»), giorno per giorno. */
function elencoNovita(commits) {
  const feat = commits.filter((c) => leggi(c.titolo).tipo === 'feat').slice(0, 8)
  const righe = []
  let giorno = ''
  for (const c of feat) {
    const g = giornoCorto(c.data)
    if (g !== giorno) righe.push(...(giorno ? [''] : []), `**${g}**`, '')
    giorno = g
    const { ambito, testo } = leggi(c.titolo)
    righe.push(`- ${ambito ? `\`${ambito}\` ` : ''}${md(testo)} · [\`${c.sha.slice(0, 7)}\`](${c.url})`)
  }
  return righe.join('\n') || '_niente di nuovo, per ora._'
}

// ── I conti ─────────────────────────────────────────────────────────────────

/** Un calendario come quello dei contributi, ma fatto coi commit (ora italiana). */
function calendarioDaCommit(commits, giorni = 365) {
  const conti = {}
  for (const c of commits) {
    const g = romano(c.data).slice(0, 10)
    conti[g] = (conti[g] || 0) + 1
  }
  const fine = new Date(`${oggiISO()}T12:00:00Z`)
  const lista = []
  for (let i = giorni - 1; i >= 0; i--) {
    const g = new Date(fine - i * 864e5).toISOString().slice(0, 10)
    lista.push({ data: g, n: conti[g] || 0 })
  }
  return { giorni: lista, totale: lista.reduce((s, d) => s + d.n, 0), cosa: 'commit' }
}

/** Settimane di sette giorni contate dalla fine: l'ultima finisce oggi. */
function settimane(giorni) {
  const lista = []
  for (let fine = giorni.length; fine > 0; fine -= 7) {
    const pezzo = giorni.slice(Math.max(0, fine - 7), fine)
    lista.unshift({ data: pezzo[0].data, n: pezzo.reduce((s, d) => s + d.n, 0) })
  }
  return lista.slice(-53)
}

function classifica(commits) {
  const conti = {}
  for (const c of commits) conti[argomento(c)] = (conti[argomento(c)] || 0) + 1
  return Object.entries(conti).map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n)
}

function calcolaNumeri(cal, repos, lingue) {
  const giorni = cal.giorni.filter((d) => d.data <= oggiISO())
  // la fila: un giorno senza commit la spezza, ma oggi conta solo se c'è già qualcosa
  let fila = 0
  for (let i = giorni.length - 1; i >= 0; i--) {
    if (giorni[i].n) fila++
    else if (i === giorni.length - 1) continue
    else break
  }
  let record = 0
  let run = 0
  for (const d of giorni) record = Math.max(record, (run = d.n ? run + 1 : 0))
  return {
    oggi: oggiISO(),
    totale: cal.totale,
    settimane: settimane(giorni).map((s) => s.n),
    attivi: giorni.filter((d) => d.n).length,
    giorniAnno: giorni.length,
    fila,
    record,
    ultimi14: giorni.slice(-14),
    pieno: giorni.reduce((m, d) => (d.n > m.n ? d : m), { n: 0, data: giorni.at(-1)?.data }),
    repository: repos.length,
    stelle: repos.reduce((s, r) => s + r.stelle, 0),
    trenta: giorni.slice(-30),
    lingue: Object.entries(lingue).map(([nome, byte]) => ({ nome, byte })).sort((a, b) => b.byte - a.byte),
  }
}

function calcolaAttivita(cal, commits) {
  const griglia = Array.from({ length: 7 }, () => Array(24).fill(0))
  for (const c of commits) {
    const r = romano(c.data)
    griglia[feriale(r.slice(0, 10))][Number(r.slice(11, 13)) % 24]++
  }
  return { oggi: oggiISO(), settimane: settimane(cal.giorni.filter((d) => d.data <= oggiISO())), griglia, nCommit: commits.length, ambiti: classifica(commits) }
}

// ── Il README ───────────────────────────────────────────────────────────────

const impronta = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8)
const scritti = new Set()

function scrivi(nome, svg) {
  mkdirSync(percorso('immagini/'), { recursive: true })
  writeFileSync(percorso(`immagini/${nome}`), svg)
  scritti.add(nome)
  return `immagini/${nome}?v=${impronta(svg)}`
}

/**
 * L'hero e la scheda di pzkko hanno dentro delle immagini (webp e png in data
 * URI): raw.githubusercontent le blocca, perché la sua Content-Security-Policy
 * non ammette `img-src data:`. Da jsDelivr invece GitHub le fa passare per
 * camo, che le ammette. L'indirizzo punta al commit in cui il file è cambiato
 * l'ultima volta, così non invecchia nelle cache; finché il file nuovo non è
 * in un commit resta quello di prima, e il giro dopo lo aggiorna.
 */
function urlTesta(file) {
  try {
    const sha = execFileSync('git', ['log', '-1', '--format=%H', '--', `immagini/${file}`], { cwd: radice, encoding: 'utf8' }).trim()
    if (sha) return `https://cdn.jsdelivr.net/gh/${REPO}@${sha.slice(0, 12)}/immagini/${file}`
  } catch {}
  return `immagini/${file}`
}

const picture = (chiaro, scuro, alt, attrs = '') =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="${scuro}"><img src="${chiaro}" alt="${alt}" ${attrs}></picture>`

function sostituisci(readme, nome, contenuto) {
  const re = new RegExp(`(<!-- ${nome}:inizio -->)[\\s\\S]*?(<!-- ${nome}:fine -->)`)
  if (!re.test(readme)) throw new Error(`nel README manca il segno <!-- ${nome}:inizio -->`)
  return readme.replace(re, (_, a, b) => `${a}\n${contenuto}\n${b}`)
}

/** Un gruppo di «dove trovarmi»: il tasto del sito, pieno, e una pillola per social. */
function gruppoSocial(gruppo, titolo, nota, sito, voci, icone) {
  const pills = [sito, ...voci].map((s) => {
    const [chiaro, scuro] = ['chiaro', 'scuro'].map((t) => scrivi(`social-${gruppo}-${s.id}-${t}.svg`, pillola(t, s, icone, s.pieno ? { pieno: s.pieno[t], suPieno: s.suPieno[t] } : {})))
    const alt = `${s.nome}${s.utente ? ` ${s.utente}` : ''}`.toLowerCase()
    return `<a href="${s.url}" title="${alt}">${picture(chiaro, scuro, alt, 'height="44"')}</a>`
  })
  return `<p><b>${titolo}</b> <sub>· ${nota}</sub></p>\n<p>\n  ${pills.join('\n  ')}\n</p>`
}

async function main() {
  await caricaCaratteri()
  const [tutti, { repos, lingue }, cal, dc, pz] = await Promise.all([commitRecenti(LOGIN), repository(LOGIN), calendario(LOGIN), discord(), pzkko()])
  // un commit portato anche sul ramo di produzione (cherry-pick) si mostra una volta
  const principali = Object.fromEntries(repos.map((r) => [r.completo, r.ramo]))
  const miei = senzaCopie(tutti.filter((c) => !automatico(c) && visibile(c.repo)), principali).sort((a, b) => new Date(b.data) - new Date(a.data))
  // l'ultimo anno di commit, da tutti i rami dei progetti che si vedono
  const anno = (await storia(LOGIN, repos.filter((r) => visibile(r.completo) && r.nome !== LOGIN), { nomi: NOMI })).filter((c) => !automatico(c))
  const daiCommit = calendarioDaCommit(anno)
  // se GitHub non conta i miei contributi contano i commit
  const calNumeri = cal.totale >= daiCommit.totale ? cal : daiCommit
  const tre = await Promise.all(miei.slice(0, 3).map(dettaglio))
  // il sito di pzkko ha risposto? Se no, le sue sezioni restano quelle di prima
  const sitoVivo = pz.strumenti.length > 0 && pz.social.length > 0
  const due = (nome, disegna) => ['chiaro', 'scuro'].map((t) => scrivi(`${nome}-${t}.svg`, disegna(t)))

  let readme = readFileSync(percorso('README.md'), 'utf8')

  // ── la testa e i tasti ──
  for (const t of Object.keys(TEMI)) scrivi(`testa-${t}.svg`, testa(t).svg)
  readme = sostituisci(readme, 'testa', `<a href="${SITO}">${picture(urlTesta('testa-chiaro.svg'), urlTesta('testa-scuro.svg'), 'alberto pecchini — siti scritti a mano, un commit alla volta', 'width="100%"')}</a>`)
  const TASTI = [
    { id: 'sito', testo: 'albertopecchini.it', url: SITO, pieno: true },
    { id: 'pzkko', testo: 'pzkko.it', url: PZKKO },
    { id: 'scrivimi', testo: 'scrivimi', url: 'mailto:pzkko@yahoo.com' },
  ]
  const tasti = TASTI.map((k) => {
    const [chiaro, scuro] = due(`tasto-${k.id}`, (t) => tasto(t, k.testo, { pieno: k.pieno }))
    return `<a href="${k.url}">${picture(chiaro, scuro, k.testo, 'height="46"')}</a>`
  })
  readme = sostituisci(readme, 'tasti', `<p align="center">\n  ${tasti.join('\n  ')}\n</p>`)

  // ── dove trovarmi: i social sono quelli scritti in pzkko.it ──
  if (sitoVivo) {
    const conChiocciola = (s) => ({ ...s, utente: s.utente && !s.utente.includes('/') ? `@${s.utente}` : s.utente })
    const blu = { chiaro: TEMI.chiaro.accent, scuro: TEMI.scuro.accent }
    const giallo = { chiaro: pz.profilo.tema[0], scuro: pz.profilo.tema[0] }
    const alberto = gruppoSocial('alberto', 'alberto pecchini', 'il lavoro, e il sito principale', { id: 'sito', nome: 'albertopecchini.it', url: SITO, pieno: blu, suPieno: { chiaro: TEMI.chiaro.onAccent, scuro: TEMI.scuro.onAccent } }, pz.personali.map(conChiocciola), pz.icone)
    const svago = gruppoSocial('pzkko', 'pzkko', 'online solo per svago, un po’ come il profilo spam di instagram', { id: 'sito', nome: 'pzkko.it', url: PZKKO, pieno: giallo, suPieno: { chiaro: '#161310', scuro: '#161310' } }, pz.social.map(conChiocciola), pz.icone)
    readme = sostituisci(readme, 'social', `${alberto}\n\n${svago}`)
  }

  // ── cosa ho cambiato per ultimo ──
  readme = sostituisci(readme, 'commit', tre.length ? tre.map(bloccoCommit).join('\n\n<br>\n\n') : '_ancora nessun commit da mostrare._')

  // ── le novità ──
  const sette = daiCommit.giorni.slice(-7)
  const diSettimana = anno.filter((c) => romano(c.data).slice(0, 10) >= sette[0].data)
  const [setChiaro, setScuro] = due('settimana', (t) => settimana(t, { giorni: sette, ambiti: classifica(diSettimana) }))
  readme = sostituisci(readme, 'novita', `${picture(setChiaro, setScuro, `gli ultimi 7 giorni: ${pl(sette.reduce((s, d) => s + d.n, 0), 'commit', 'commit')}`, 'width="100%"')}\n\n${elencoNovita(miei)}`)

  // ── il cantiere ──
  const push = Object.fromEntries(repos.map((r) => [r.nome, giornoCorto(r.push)]))
  const schede = CANTIERE.map((z) => {
    const [chiaro, scuro] = due(`cantiere-${z.id}`, (t) => schedaCantiere(t, { ...z, push: push[z.repo] }, pz.icone))
    return `<a href="${z.url}" title="${z.titolo}">${picture(chiaro, scuro, `${z.titolo} (${z.tipo}): ${z.cosa}`, 'width="49%"')}</a>`
  })
  const coppie = []
  for (let i = 0; i < schede.length; i += 2) coppie.push(`<p>\n  ${schede.slice(i, i + 2).join('\n  ')}\n</p>`)
  readme = sostituisci(readme, 'cantiere', coppie.join('\n'))

  // ── i numeri e il calendario ──
  const n = calcolaNumeri(calNumeri, repos, lingue)
  const [numChiaro, numScuro] = due('numeri', (t) => cruscotto(t, n))
  readme = sostituisci(readme, 'numeri', picture(numChiaro, numScuro, `i numeri: ${it(n.totale)} commit in dodici mesi, ${n.attivi} giorni di lavoro, ${pl(n.fila, 'giorno', 'giorni')} di fila, ${n.pieno.n} in un giorno solo`, 'width="100%"'))
  // il calendario si disegna dai commit: quello dei contributi di GitHub può restare vuoto
  const [calChiaro, calScuro] = due('calendario', (t) => calendario3d(t, daiCommit))
  readme = sostituisci(readme, 'calendario', picture(calChiaro, calScuro, `il calendario dei commit dell’ultimo anno in assonometria: ${daiCommit.totale} commit`, 'width="100%"'))

  // ── quando lavoro ──
  const a = calcolaAttivita(daiCommit, anno)
  const [attChiaro, attScuro] = due('attivita', (t) => attivita(t, a))
  readme = sostituisci(readme, 'attivita', picture(attChiaro, attScuro, `quando lavoro: ${a.nCommit} commit nell’ultimo anno, per settimana, per giorno e ora, per argomento`, 'width="100%"'))

  // ── gli strumenti e la scheda di pzkko, dal suo sito ──
  if (sitoVivo) {
    const [strChiaro, strScuro] = due('strumenti', (t) => strumenti(t, pz))
    readme = sostituisci(readme, 'strumenti', picture(strChiaro, strScuro, `gli strumenti: ${pz.strumenti.flatMap((g) => g.voci.map((v) => v.nome)).join(', ').toLowerCase()}`, 'width="100%"'))
    // la data di nascita dell'account sta scritta nell'ID (snowflake)
    const dal = dc?.dal || new Date(Number((BigInt(DISCORD_ID) >> 22n) + 1420070400000n)).toISOString().slice(0, 10)
    due('pzkko', (t) => schedaPzkko(t, pz, dc, dal))
    readme = sostituisci(readme, 'pzkko', `<a href="${PZKKO}">${picture(urlTesta('pzkko-chiaro.svg'), urlTesta('pzkko-scuro.svg'), `pzkko, dal suo sito e da discord${dc ? `: ${dc.stato}` : ''}`, 'width="100%"')}</a>`)
  }

  readme = sostituisci(readme, 'piede', `<sub>ultimo commit letto: <a href="${tre[0]?.url || '#'}"><code>${tre[0]?.sha.slice(0, 7) || '—'}</code></a> del ${tre[0] ? quando(tre[0].data) : '—'} · il profilo si rifà da solo, più volte al giorno</sub>`)
  writeFileSync(percorso('README.md'), readme)

  // via le immagini che nessuno disegna più (solo se il giro è stato completo)
  if (sitoVivo) for (const f of readdirSync(percorso('immagini/'))) if (!scritti.has(f)) rmSync(percorso(`immagini/${f}`))

  console.log(`profilo rifatto: ${tre.map((c) => c.sha.slice(0, 7)).join(', ')} · ${it(n.totale)} commit · ${n.attivi} giorni · fila ${n.fila} · discord ${dc ? dc.stato : 'non risponde'} · pzkko.it ${sitoVivo ? `${pz.strumenti.reduce((s, g) => s + g.voci.length, 0)} strumenti` : 'non risponde'}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

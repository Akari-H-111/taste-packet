import {
  CARD_PACKETS,
  PREVIEWS,
  listPreviews,
  explainPreview,
  getGateState,
  validateQueue,
} from './gate-core.js'
import { createReview } from './review.js'

const $ = (id) => document.getElementById(id)
const api = document.documentElement.dataset.delivery === 'api'
if (location.hostname.endsWith('.github.io'))
  document.querySelector('footer a').href =
    'https://github.com/Akari-H-111/taste-packet/blob/main/PROTOCOL.md'
async function load(ids, signal) {
  const response = await fetch('/api/reveals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cardIds: ids }),
    cache: 'no-store',
    signal,
  })
  if (!response.ok) throw Error('Could not open this selection. Please retry.')
  return (await response.json()).stories
}
const review = createReview(api ? { load } : {})
const byId = new Map(PREVIEWS.map((p) => [p.cardId, p]))
const packet = (id) => CARD_PACKETS.find((p) => p.id === id).bytes
const n = (id) => id.slice(-2)
const titles = {
  image: 'Single image',
  video: 'Video preview',
  audio: 'Audio preview',
  'no media': 'Text only',
}
const title = (p) => (p.layout === 'grid' ? p.media.count + ' images' : titles[p.media.type])
const icons = {
  plus: 'M12 5v14M5 12h14',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12M6 18L18 6',
  info: 'M10 5a6 6 0 1 0 .01 0M15 15l6 6M7.5 11h5M10 8.5v5',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 2.85Q12 12 12 14M12 17v.1',
  stars: 'M9 4Q10 13 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 4ZM18 2v8M14 6h8',
  sort: 'M3 6h18M6 12h12M9 18h6',
  liked: 'M12 21 3 12C-3 4 8 0 12 7C16 0 27 4 21 12Z',
  bookmarked: 'M5 3h14v18l-7-5-7 5Z',
  following: 'M9 3a4 4 0 1 0 .01 0M2 21a7 7 0 0 1 14 0M16 9l2 2 4-5',
  commented: 'M3 4h18v13H9l-6 4Z',
  closeFriend: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  queue: 'M4 4h16l2 11v5H2v-5ZM2 14h6l1 3h6l1-3h6M12 6v6M9 9l3 3 3-3',
  heat: 'M4 20v-4M9 20V9M14 20V4M19 20v-8',
}
const icon = (name, size = 18) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
for (const e of document.querySelectorAll('[data-icon]'))
  e.insertAdjacentHTML('afterbegin', icon(e.dataset.icon))
let serial = 0
function art(p) {
  const g = 'ink' + serial++,
    k = parseInt(p.paletteSeed.slice(0, 2), 16) - 8
  const [a, b, c] = [
    ['#fa8b58', '#fb4772', '#551198'],
    ['#0b2378', '#4464fb', '#69f3fe'],
    ['#063d42', '#1eab88', '#cdff72'],
    ['#ffb138', '#f96344', '#642053'],
    ['#4620ad', '#b476fe', '#fadcf8'],
  ][k]
  const sweep = Array.from({ length: 30 }, (_, i) => {
    const x = i * 12 - 74
    if (k === 1)
      return `<ellipse cx="170" cy="90" rx="${60 + i * 4}" ry="${25 + i * 2.2}" transform="rotate(${i * 3.7 - 86} 170 90)"/>`
    if (k === 2) return `<path d="M${x} 200q120 -140 0 -240 M-50 ${x}q240 120 450 -36"/>`
    if (k === 4) return `<path d="M-10 ${i * 5 + 50}Q70 ${80 + i * 6} 134 ${48 + i * 3}T330 ${50 + i * 6}"/>`
    return `<path d="M${x} 210C${x + 50} ${30 + i * 4} ${190 - i * 7} ${125 - i * 5} ${300 - i * 6} -30"/>`
  }).join('')
  return `<svg viewBox="0 0 320 174" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
  <linearGradient id="${g}" x2="1" y2=".65"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
  <radialGradient id="${g}b" cx=".26" cy=".19" r=".85"><stop stop-color="${c}"/><stop offset=".64" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs>
  <path fill="url(#${g})" d="M0 0h320v174H0z"/>
  <g transform="rotate(${k * 29 - 20} 160 87)" fill="url(#${g}b)">
  ${k === 1 || k === 4 ? '<circle cx="152" cy="89" r="69"/>' : k === 3 ? '<path d="M-40 0H360L31 174H-40Z"/>' : k === 2 ? '<circle cx="121" cy="120" r="117"/>' : '<path d="M-45 120Q80 -75 160 60T365 54V260H-45Z"/>'}
  </g><g stroke="white" stroke-width="1.1" opacity=".48" fill="none">${sweep}</g></svg>`
}
let current = PREVIEWS[0].cardId,
  active = 'All',
  byte = 13,
  note = '',
  source = ''
const labels = {
  liked: 'Liked',
  bookmarked: 'Saved',
  following: 'Following',
  commented: 'Commented',
  closeFriend: 'Close friends',
}
const fields = [
  'Palette A',
  'Palette B',
  'Palette C',
  'Palette D',
  'Emotion',
  'Velocity',
  'Grain',
  'Light',
  'Layout',
  'Density',
  'Media',
  'Text length',
  'Activity',
  'Interactions',
  'Reserved',
  'Version',
]
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const filters = {
  All: () => true,
  Visual: (p) => ['image', 'video'].includes(p.media.type),
  Saved: (p) => p.interaction.bookmarked,
  Following: (p) => p.interaction.following,
}
function inspect(id, scroll = false) {
  current = id
  const p = byId.get(id)
  $('art').innerHTML = art(p)
  $('packet-id').textContent = '#' + n(id) + ' · 16 B'
  const reasons = Object.entries(labels)
    .filter(([key]) => p.interaction[key])
    .map(([, word]) => word.toLowerCase())
  const shape = {
    grid: 'A four-image grid',
    text: 'A text post',
    'top media': 'Media above the text',
    'side media': 'Media beside the text',
  }
  $('explanation').textContent =
    shape[p.layout] + ' with ' + p.textShape + ' text. ' + reasons.map(cap).join(' · ') + '.'
  for (const b of document.querySelectorAll('.info'))
    b.setAttribute('aria-pressed', String(b.dataset.inspect === id))
  $('bytes').innerHTML = packet(id)
    .map(
      (v, i) =>
        `<button data-byte="${i}" aria-label="Byte ${i}, ${fields[i]}, ${v}">${v.toString(16).toUpperCase().padStart(2, '0')}</button>`,
    )
    .join('')
  explain(byte)
  if (scroll && innerWidth <= 850) {
    $('inspector').scrollIntoView({ block: 'start' })
    document.querySelector('#raw summary').focus()
  }
}
$('return-preview').onclick = () => {
  const target = document.querySelector('[data-card="' + current + '"]') || $('sort')
  target.scrollIntoView({ block: 'center' })
  target.focus({ preventScroll: true })
}
function explain(i) {
  byte = i
  for (const b of $('bytes').children) b.setAttribute('aria-pressed', String(+b.dataset.byte === i))
  const v = packet(current)[i],
    p = byId.get(current)
  const meaning = [
    'Visual palette seed',
    'Visual palette seed',
    'Visual palette seed',
    'Visual palette seed',
    'Motion parameter',
    'Motion speed',
    'Texture intensity',
    'Light level',
    p.layout,
    p.media.count + (p.media.count === 1 ? ' attachment' : ' attachments'),
    p.media.type,
    p.textShape + ' text',
    p.heat,
    v.toString(2).padStart(8, '0') + ' in binary',
    'Reserved',
    'Packet format v' + v,
  ]
  $('byte-help').textContent =
    'Byte ' + i + ' · ' + fields[i] + ' · ' + v + ' decimal. ' + cap(meaning[i]) + '.'
}
$('bytes').onclick = (e) => {
  const b = e.target.closest('[data-byte]')
  if (b) explain(+b.dataset.byte)
}
function renderList() {
  const visible = PREVIEWS.filter(filters[active])
  const offset = { heat: 12, short: 11 }[$('sort').value]
  if (offset)
    visible.sort((a, b) => (packet(b.cardId)[offset] - packet(a.cardId)[offset]) * (offset === 11 ? -1 : 1))
  $('preview-list').innerHTML = visible
    .map((p) => {
      const id = p.cardId
      const flags = Object.entries(labels)
        .filter(([key]) => p.interaction[key])
        .map(([key, l]) => '<span>' + icon(key, 15) + l + '</span>')
        .join('')
      return `<li class="card"><button class="art" data-inspect="${id}" aria-label="Inspect preview ${n(id)}">${art(p)}</button>
      <div><div class="meta"><span>#${n(id)}</span><span class="pip">·</span><span>${cap(p.textShape)} read</span></div>
      <h3>${title(p)}</h3><div class="flags">${flags}<span>${icon('heat', 15)}${cap(p.heat)}</span></div></div>
      <div class="actions"><button class="info" title="Inspect packet" aria-label="Inspect packet ${n(id)}" data-inspect="${id}">${icon('info', 20)}</button>
      <button class="add" data-card="${id}" aria-label="Select preview ${n(id)}"></button></div></li>`
    })
    .join('')
  $('summary').textContent =
    `${visible.length} of ${PREVIEWS.length} previews · ${getGateState().hiddenByGateCount} hidden by preferences`
  for (const b of $('filters').children) b.setAttribute('aria-pressed', String(active === b.textContent))
  inspect(visible.some((p) => p.cardId === current) ? current : visible[0].cardId)
  update()
  renderProposal()
}
function update() {
  const { selected, loading, stories, error } = review.snapshot()
  const count = selected.length
  for (const b of document.querySelectorAll('[data-card]')) {
    const on = selected.includes(b.dataset.card)
    b.setAttribute('aria-pressed', String(on))
    b.closest('li').classList.toggle('chosen', on)
    b.innerHTML = icon(on ? 'check' : 'plus', 21)
  }
  $('count').textContent = count
  $('clear').disabled = !count
  $('selected').innerHTML = count
    ? selected
        .map(
          (id) => `<div class="queueitem">${art(byId.get(id))}<span>#${n(id)} · ${title(byId.get(id))}</span>
    <button class="remove" data-remove="${id}" aria-label="Remove preview ${n(id)}">${icon('close')}</button></div>`,
        )
        .join('')
    : '<div class="empty">' + icon('queue', 31) + '<span>Select a preview with + to add it here.</span></div>'
  const text = loading
    ? 'Opening…'
    : error
      ? 'Retry'
      : stories.length
        ? 'View opened stories'
        : count
          ? 'Open ' + count + (count === 1 ? ' story' : ' stories')
          : 'Open selected'
  for (const id of ['reveal', 'reveal-mobile']) {
    $(id).textContent = text
    $(id).disabled = !count || loading
  }
  document.querySelector('.dock').hidden = !count
  document.querySelector('.dock span').textContent = error ? 'Try again' : count + ' selected'
  $('message').textContent = error ? 'Could not open your selection. Please try again.' : ''
  $('open-count').textContent = stories.length
  $('show-stories').disabled = loading
  if (!stories.length) $('stories').replaceChildren()
}
function toggle(id) {
  review.toggle(id)
  update()
}
$('preview-list').onclick = (e) => {
  const b = e.target.closest('button')
  if (b?.dataset.card) toggle(b.dataset.card)
  if (b?.dataset.inspect) inspect(b.dataset.inspect, true)
}
$('selected').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  toggle(b.dataset.remove)
  const next =
    document.querySelector('[data-card="' + b.dataset.remove + '"]') ||
    document.querySelector('[data-remove]') ||
    $('sort')
  next.focus()
}
$('clear').onclick = () => {
  const suggestion = review.snapshot().proposed
  review.clear()
  review.propose(suggestion)
  update()
  $('sort').focus()
}
$('sort').onchange = renderList
for (const name of Object.keys(filters)) {
  const b = document.createElement('button')
  b.textContent = name
  b.onclick = () => {
    active = name
    renderList()
  }
  $('filters').append(b)
}
function show(open) {
  $('inbox').hidden = open
  $('opened').hidden = !open
  $('show-inbox').setAttribute('aria-pressed', !open)
  $('show-stories').setAttribute('aria-pressed', open)
  const stories = review.snapshot().stories
  if (open) {
    $('delivery').textContent = stories.length
      ? 'Your selection, in the order you chose.'
      : 'Go back to the inbox, select previews and choose Open selected.'
    $('stories').replaceChildren()
    for (const story of stories) {
      const article = document.createElement('article')
      article.className = 'panel story'
      const h = document.createElement('h2'),
        p = document.createElement('p')
      h.textContent = story.name + '  ' + story.handle
      p.textContent = story.text
      article.append(h, p)
      if (story.image) {
        const img = document.createElement('img')
        img.alt = 'Illustrative sample attachment'
        img.src = story.image
        img.loading = 'lazy'
        article.append(img)
      }
      $('stories').append(article)
    }
    document.querySelector('#opened h1').focus()
  }
  if (!open) document.querySelector('#inbox h1').focus({ preventScroll: true })
  const skip = document.querySelector('.skip')
  skip.href = open ? '#opened' : '#inbox'
  skip.textContent = open ? 'Skip to opened stories' : 'Skip to inbox'
  window.scrollTo(0, 0)
}
$('show-inbox').onclick = $('back').onclick = () => show(false)
$('show-stories').onclick = () => show(true)
async function openStories() {
  if (!review.snapshot().stories.length) {
    const task = review.reveal()
    update()
    try {
      await task
    } catch {}
    update()
  }
  if (review.snapshot().stories.length) show(true)
}
$('reveal').onclick = $('reveal-mobile').onclick = openStories
$('mode').textContent = api
  ? 'This build requests the chosen stories together from the local application.'
  : 'This static demo requests one public file per chosen story.'
$('help').onclick = () => $('guide').showModal()
function renderProposal() {
  const ids = review.snapshot().proposed
  $('proposal').hidden = !ids.length
  $('proposal').replaceChildren()
  for (const b of document.querySelectorAll('[data-card]')) {
    const marker = b.closest('.card').querySelector('.suggested')
    if (marker) marker.remove()
    const rank = ids.indexOf(b.dataset.card)
    if (rank < 0) continue
    const tag = document.createElement('span')
    tag.className = 'suggested'
    tag.textContent = 'Pick ' + (rank + 1)
    b.closest('.card').querySelector('.meta').append(tag)
  }
  if (!ids.length) return
  const h = document.createElement('h3'),
    p = document.createElement('p')
  h.textContent = source + ' · ' + ids.map((id) => '#' + n(id)).join(' → ')
  p.textContent = note
  const dismiss = document.createElement('button')
  dismiss.textContent = 'Dismiss'
  dismiss.onclick = () => {
    review.propose([])
    renderProposal()
    $('suggest').focus()
  }
  const row = document.createElement('div')
  row.className = 'line'
  row.append(h, dismiss)
  $('proposal').append(row, p)
  const missing = ids.filter((id) => !filters[active](byId.get(id)))
  if (missing.length) {
    const all = document.createElement('button')
    all.textContent = 'Show all suggested previews'
    all.onclick = () => {
      active = 'All'
      renderList()
      document.querySelector('[data-card="' + missing[0] + '"]').focus()
    }
    $('proposal').append(all)
  }
}
function propose(ids, why, from) {
  validateQueue(ids)
  if (typeof why !== 'string' || why.length > 240) throw TypeError('Use at most 240 characters')
  review.propose(ids)
  note = why
  source = from
  renderProposal()
  return { proposedQueue: [...ids], humanReviewRequired: true, revealed: false }
}
$('suggest').onclick = () =>
  propose(
    PREVIEWS.filter(filters.Saved)
      .slice(0, 2)
      .map((p) => p.cardId),
    'These previews are bookmarked. Select each one yourself to open it.',
    'Local suggestion',
  )
renderList()

async function registerTools() {
  const context = document.modelContext ?? navigator.modelContext
  if (typeof context?.registerTool !== 'function') return
  const register = context.registerTool.bind(context)
  const noInput = { type: 'object', properties: {}, additionalProperties: false }
  await register({
    name: 'get_gate_state',
    description: 'Read the current Taste Gate state. This never reveals full content.',
    inputSchema: noInput,
    annotations: { readOnlyHint: true },
    execute: async () => getGateState(review.snapshot().proposed),
  })
  await register({
    name: 'list_previews',
    description:
      'List packet-derived previews available to the agent. Full text, author, topic, and timestamp are excluded.',
    inputSchema: {
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: PREVIEWS.length } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async ({ limit } = {}) => listPreviews(limit === undefined ? PREVIEWS.length : limit),
  })
  await register({
    name: 'explain_preview',
    description: 'Explain an available preview using only its packet-derived fields.',
    inputSchema: {
      type: 'object',
      properties: { cardId: { type: 'string' } },
      required: ['cardId'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async ({ cardId }) => explainPreview(cardId),
  })
  await register({
    name: 'set_proposed_queue',
    description:
      'Write a proposed preview queue for human review. This does not reveal content or change the human selection.',
    inputSchema: {
      type: 'object',
      properties: {
        cardIds: { type: 'array', minItems: 1, maxItems: PREVIEWS.length, items: { type: 'string' } },
        rationale: { type: 'string', maxLength: 240 },
      },
      required: ['cardIds'],
      additionalProperties: false,
    },
    execute: async ({ cardIds, rationale = '' }) => propose(cardIds, rationale, 'Agent suggestion'),
  })
  $('tool-status').textContent = 'WebMCP ready'
  $('tool-status').classList.add('ready')
}
registerTools().catch(() => {
  $('tool-status').textContent = 'Tools unavailable'
})

document.addEventListener('focusin', (event) => {
  const dock = document.querySelector('.dock')
  if (innerWidth > 850 || dock.hidden || dock.contains(event.target) || $('inbox').hidden || $('guide').open)
    return
  const bottom = event.target.getBoundingClientRect().bottom
  const limit = dock.getBoundingClientRect().top - 12
  if (bottom > limit) window.scrollBy(0, bottom - limit)
})

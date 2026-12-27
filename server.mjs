import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { validateQueue, PREVIEWS } from './Taste Gate/gate-core.js'

const publicFiles = [
  'Taste Gate/index.html',
  'Taste Gate/mark.svg',
  'Taste Gate/gate.css',
  'Taste Gate/app.js',
  'Taste Gate/gate-core.js',
  'Taste Gate/review.js',
  'PROTOCOL.md',
  'assets/demo-media.jpg',
  'xtaste-client-sdk/dist/index.js',
  ...['bitmask', 'matrix', 'decoder', 'encoder'].map((f) => 'xtaste-client-sdk/dist/core/' + f + '.js'),
]
const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.md': 'text/plain',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.css': 'text/css',
}
const read = (path) => readFileSync(new URL(path, import.meta.url))
export function createGate() {
  const assets = new Map(publicFiles.map((path) => ['/' + path, read(path)]))
  const index = '/Taste Gate/index.html'
  assets.set(
    index,
    Buffer.from(assets.get(index).toString().replace('data-delivery="static"', 'data-delivery="api"')),
  )
  const cards = JSON.parse(read('Taste Gate/content.json'))
  const records = new Map(cards.map((s) => [s.id, s]))
  if (records.size !== cards.length || PREVIEWS.some((p) => !records.has(p.cardId)))
    throw Error('Story catalogue mismatch')
  for (const card of cards)
    for (const asset of assets.values()) {
      if ([card.text, card.name, card.handle].some((field) => asset.includes(field)))
        throw Error('Story material in a preview asset')
    }
  const site = createServer(async (req, res) => {
    const send = (status, obj, type = 'application/json') => {
      const bytes = Buffer.isBuffer(obj) ? obj : Buffer.from(JSON.stringify(obj))
      res.writeHead(status, {
        'Content-Type': type + '; charset=utf-8',
        'Content-Length': bytes.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'Content-Security-Policy':
          "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      })
      res.end(bytes)
    }
    let path
    try {
      path = decodeURIComponent(req.url.split('?')[0])
    } catch {
      return send(400, { error: 'Invalid path' })
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (path === '/' || path === '/Taste Gate') {
        res.writeHead(302, { Location: '/Taste%20Gate/' })
        return res.end()
      }
      if (path === '/Taste Gate/') path = index
      return assets.has(path)
        ? send(200, assets.get(path), mime[extname(path)])
        : send(404, { error: 'Not found' })
    }
    if (req.method !== 'POST' || path !== '/api/reveals') return send(405, { error: 'Unknown operation' })
    const origin = 'http://' + req.headers.host
    if (
      req.headers.origin !== origin ||
      !['127.0.0.1', 'localhost'].some((h) => req.headers.host === h + ':' + site.address().port)
    )
      return send(403, { error: 'Use the local app' })
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
      return send(415, { error: 'JSON required' })
    let size = 0
    const chunks = []
    try {
      for await (const buf of req) {
        size += buf.length
        if (size > 4096) return send(413, { error: 'Selection too large' })
        chunks.push(buf)
      }
      const body = JSON.parse(Buffer.concat(chunks))
      if (!body || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'cardIds'))
        return send(400, { error: 'Expected cardIds only' })
      const ids = validateQueue(body.cardIds)
      send(200, { stories: ids.map((id) => records.get(id)) })
    } catch {
      if (!res.destroyed) send(400, { error: 'Invalid selection' })
    }
  })
  return site
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8911)
  createGate().listen(port, '127.0.0.1', () =>
    console.log('Taste Gate at http://127.0.0.1:' + port + '/Taste%20Gate/'),
  )
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGate } from '../server.mjs'
import { PREVIEWS } from '../Taste Gate/gate-core.js'

test('P1 public fixtures use the selected IDs, in order', async (t) => {
  const server = createGate()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const post = (data, origin = base) =>
    fetch(base + '/api/reveals', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
  const all = PREVIEWS.map((p) => p.cardId)
  for (let i = 1; i < 32; i++) {
    const cardIds = all.filter((_, j) => i & (1 << j)).reverse()
    const r = await post({ cardIds })
    assert.equal(r.status, 200)
    assert.equal(r.headers.get('cache-control'), 'no-store')
    assert.deepEqual(
      (await r.json()).stories.map((s) => s.id),
      cardIds,
    )
  }
  for (const data of [
    null,
    {},
    [],
    { cardIds: [], proposal: true },
    { cardIds: [all[0]], rationale: 'suggestion' },
    ...[[], ['gate-muted'], ['unknown'], [all[1], all[1]], [1]].map((cardIds) => ({ cardIds })),
  ])
    assert.equal((await post(data)).status, 400)
  assert.equal((await post({ cardIds: all }, 'null')).status, 403)
  assert.equal((await post({ cardIds: all, extra: 'a'.repeat(5000) })).status, 413)
  for (const file of ['content.json', 'stories/gate-01.json'])
    assert.equal((await fetch(base + '/Taste%20Gate/' + file)).status, 404)
  assert.match(await (await fetch(base)).text(), /data-delivery="api"/)
})

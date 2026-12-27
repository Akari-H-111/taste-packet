import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
const browser = await puppeteer.launch({ channel: 'chrome', headless: true })
const desktop = { width: 1280, height: 800 }
const findings = []
function check(pass, label, detail = '') {
  if (!pass) {
    findings.push(label)
    console.error('FAIL', label, detail)
  }
}
const text = (p, s) => p.$eval(s, (e) => e.innerText)
const visible = (p, s) => p.waitForSelector(s, { visible: true })
const press = async (p, s, key = 'Enter') => {
  await p.focus(s)
  await p.keyboard.press(key)
}
async function layout(p, name) {
  const cdp = await p.createCDPSession()
  await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 })
  check(await p.evaluate(() => visualViewport.scale === 2), name + ' pinch zoom')
  await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
  await cdp.detach()
  for (const width of [320, 390, 620, 640, 768, 851, 1024, 1280, 1440]) {
    await p.setViewport({
      width,
      height: width === 640 ? 400 : 800,
      deviceScaleFactor: width === 640 ? 2 : 1,
    })
    await sleep(70)
    const problems = await p.evaluate(() => {
      const out = []
      if (document.documentElement.scrollWidth > innerWidth + 1)
        out.push('page ' + document.documentElement.scrollWidth)
      for (const e of document.querySelectorAll('button,a,select,textarea,summary,h1,h2,h3')) {
        if (!e.checkVisibility()) continue
        const r = e.getBoundingClientRect(),
          key = e.id || e.getAttribute('aria-label') || e.innerText.slice(0, 20)
        if (r.left < -1 || r.right > innerWidth + 1) {
          const list = e.closest('#tools')
          if (!list || getComputedStyle(list).overflowX !== 'auto') out.push(key + ' outside')
        }
        if (e.matches('button,h1,h2,h3') && e.scrollWidth > e.clientWidth + 2)
          out.push(key + ' overflow')
      }
      return out
    })
    check(!problems.length, name + ' ' + width, problems.slice(0, 6))
  }
  await p.setViewport(desktop)
  console.log(name, '9 widths, including 640×400 at 2x, and 2x pinch')
}
async function gate(p, requests) {
  const { createGate } = await import('../server.mjs')
  const server = createGate().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  p.on('close', () => server.close())
  await p.evaluateOnNewDocument(() => {
    window.methods = {}
    Object.defineProperty(document, 'modelContext', {
      value: {
        registerTool(t) {
          window.methods[t.name] = t.execute
        },
      },
    })
  })
  const cards = '#preview-list button[data-card]'
  const chosen = (i) => '[data-card="gate-0' + i + '"]'
  const loads = () =>
    requests.filter((r) => /content.json|\/stories\/|\/api\/reveals|demo-media.jpg/.test(r.url()))
  const posted = () =>
    loads()
      .filter((r) => r.method() === 'POST')
      .map((r) => JSON.parse(r.postData()).cardIds)
  const selected = () => p.$$eval('#selected [data-remove]', (xs) => xs.map((x) => x.dataset.remove))
  await p.goto('http://127.0.0.1:' + port + '/Taste%20Gate/')
  await visible(p, cards)
  assert.equal(await p.$$eval(cards, (x) => x.length), 5)
  assert.match(await text(p, 'h1'), /inbox/i)
  assert.equal(await p.$eval('#reveal', (e) => e.disabled), true)
  await p.keyboard.press('Tab')
  check(await p.evaluate(() => document.activeElement.matches('a[href="#inbox"]')), 'skip link')
  await press(p, '#help')
  await visible(p, 'dialog[open]')
  assert.match(await text(p, 'dialog'), /local/i)
  await p.keyboard.press('Escape')
  check(await p.evaluate(() => document.activeElement.id === 'help'), 'dialog restores focus')
  await p.setViewport({ width: 568, height: 320 })
  await press(p, '[data-inspect="gate-01"]')
  assert(await p.evaluate(() => {
    const r = document.activeElement.getBoundingClientRect()
    return document.activeElement.matches('#raw summary') && r.top >= 0 && r.bottom <= innerHeight
  }))
  await press(p, '#return-preview')
  await p.setViewport(desktop)
  await p.click('#suggest')
  await visible(p, '#proposal')
  assert.deepEqual(await selected(), [])
  await press(p, '#filters button:nth-child(2)')
  await press(p, '#proposal > button')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.card), 'gate-05')
  assert.deepEqual(await selected(), [])
  await press(p, chosen(3), 'Space')
  check(
    await p.evaluate(() => document.activeElement.dataset.card === 'gate-03'),
    'keyboard retains selection focus',
  )
  const methods = await p.evaluate(async () => {
    const m = window.methods
    const list = await m.list_previews({})
    const explanation = await m.explain_preview({ cardId: list[0].cardId })
    await m.set_proposed_queue({ cardIds: ['gate-05', 'gate-01'], rationale: 'Two saved cards' })
    return [Object.keys(m).sort(), list, explanation, await m.get_gate_state({})]
  })
  assert.deepEqual(methods[0], [
    'explain_preview',
    'get_gate_state',
    'list_previews',
    'set_proposed_queue',
  ])
  assert.equal(methods[1].length, 5)
  assert(methods[2].reasons.length)
  assert.deepEqual(methods[3].proposedQueue, ['gate-05', 'gate-01'])
  assert.match(await text(p, '#proposal'), /Two saved cards/)
  assert.deepEqual(await selected(), ['gate-03'])
  await visible(p, '#proposal button')
  {
    await press(p, '#proposal button')
    assert.deepEqual(await selected(), ['gate-03'])
    assert.deepEqual(
      await p.evaluate(async () => (await window.methods.get_gate_state({})).proposedQueue),
      [],
    )
    console.log('Dismiss preserved human selection')
  }
  await p.click('#suggest')
  await p.click('#filters button:nth-child(3)')
  check(!(await p.$(chosen(3))), 'Saved filter removes unsaved')
  await p.click(chosen(1))
  await p.click('#filters button:first-child')
  await p.select('#sort', 'heat')
  assert.equal(await p.$eval(cards, (e) => e.dataset.card), 'gate-02')
  await p.click('[data-inspect="gate-02"]')
  await p.click('#raw summary')
  await press(p, '[data-byte="13"]')
  assert.match(await text(p, '#byte-help'), /33/)
  assert.equal(await p.$$eval('#bytes button', (xs) => xs.length), 16)
  const ids = ['gate-03', 'gate-01']
  assert.deepEqual(await selected(), ids)
  assert.equal(loads().length, 0)
  await layout(p, 'gate')
  let fail = true,
    hold = false,
    release,
    seen
  const sent = new Promise((resolve) => (seen = resolve))
  const pending = new Promise((resolve) => (release = resolve))
  await p.setRequestInterception(true)
  p.on('request', (r) => {
    if (fail && r.url().endsWith('/api/reveals')) {
      fail = false
      return r.respond({ status: 503, contentType: 'application/json', body: '{}' })
    }
    if (hold && r.url().endsWith('/api/reveals')) {
      seen()
      return pending.then(() => r.continue()).catch(() => {})
    }
    return r.continue()
  })
  await press(p, '#reveal')
  await p.waitForFunction(() => document.querySelector('#message').innerText.includes('try'))
  assert.deepEqual(await selected(), ids)
  assert.equal(await p.$('#stories .story'), null)
  await p.setViewport({ width: 390, height: 844 })
  await p.click('#reveal-mobile')
  await visible(p, '#stories .story')
  assert.deepEqual(posted(), [ids, ids])
  const data = JSON.parse(readFileSync(new URL('../Taste Gate/content.json', import.meta.url)))
  assert.deepEqual(
    await p.$$eval('.story p', (xs) => xs.map((x) => x.innerText)),
    ids.map((id) => data.find((x) => x.id === id).text),
  )
  await p.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0))
  check(await p.evaluate(() => document.activeElement.matches('#opened h1')), 'opened focus')
  await press(p, '#back')
  assert(await p.evaluate(() => document.activeElement.matches('#inbox h1')))
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'suggest')
  await press(p, '[data-inspect="gate-03"]')
  assert(await p.evaluate(() => document.activeElement.matches('#raw summary')))
  await press(p, '#return-preview')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.card), 'gate-03')
  await p.click('#reveal-mobile')
  await visible(p, '#stories .story')
  assert.equal(posted().length, 2)
  await p.click('#show-inbox')
  await p.click('[data-remove="gate-01"]')
  assert.equal(await p.$('#stories .story'), null)
  await p.click('#clear')
  assert.deepEqual(await selected(), [])
  assert.deepEqual(
    await p.evaluate(async () => (await window.methods.get_gate_state({})).proposedQueue),
    ['gate-01', 'gate-05'],
  )
  await p.setViewport(desktop)
  await p.click(chosen(2))
  hold = true
  await p.click('#reveal')
  await Promise.race([sent, sleep(1800)])
  try {
    assert.equal(posted().length, 3)
    assert(await p.$eval('#show-stories', (e) => e.disabled))
    await press(p, '#clear')
  } finally {
    release()
  }
  await sleep(200)
  assert.equal(await p.$('#stories .story'), null)
  assert.deepEqual(await selected(), [])
  console.log(
    'Taste Gate passed selection, proposal, filter, sort, byte, 503 retry, order, mobile, reset and cancellation',
  )
}

try {
  const p = await browser.newPage()
  const requests = []
  p.setDefaultTimeout(15000)
  await p.setViewport(desktop)
  p.on('request', (r) => requests.push(r))
  p.on('pageerror', (e) => check(false, 'page error', e.message))
  await gate(p, requests)
  await p.close()
  assert.deepEqual(findings, [])
} finally {
  await browser.close()
}

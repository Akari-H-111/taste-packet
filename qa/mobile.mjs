import puppeteer from 'puppeteer-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await puppeteer.launch({ channel: 'chrome', headless: true })
try {
  const p = await browser.newPage()
  const stories = []
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  await p.setViewport({ width: 320, height: 640 })
  await p.setRequestInterception(true)
  p.on('request', (r) => {
    const path = decodeURIComponent(new URL(r.url()).pathname)
    if (['/Taste Gate/app.js', '/Taste Gate/gate.css'].includes(path)) {
      return r.respond({
        status: 200,
        contentType: path.endsWith('.js') ? 'text/javascript' : 'text/css',
        body: readFileSync(new URL('..' + path, import.meta.url)),
      })
    }
    if (path === '/Taste Gate/' || path.startsWith('/Taste Gate/stories/')) {
      const html = path.endsWith('/')
      if (!html) stories.push(path.split('/').pop())
      return r.respond({
        status: 200,
        contentType: html ? 'text/html' : 'application/json',
        body: readFileSync(new URL('..' + path + (html ? 'index.html' : ''), import.meta.url)),
      })
    }
    if (path === '/api/reveals' || path.endsWith('content.json')) errors.push(path)
    return r.continue()
  })
  await p.goto('http://127.0.0.1:8911/Taste%20Gate/')
  await p.waitForSelector('[data-card]')
  assert.equal(await p.$eval('html', (e) => e.dataset.delivery), 'static')
  console.log('Native mode', await p.$eval('#tool-status', (e) => e.textContent))
  await p.click('[data-card="gate-05"]')
  await p.focus('[data-card="gate-03"]')
  await p.keyboard.press('Space')
  await p.focus('#sort')
  let hidden = []
  for (let i = 0; i < 28; i++) {
    await p.keyboard.press('Tab')
    const hit = await p.evaluate(() => {
      const e = document.activeElement,
        r = e.getBoundingClientRect()
      if (e === document.body) return 'end'
      const middle = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!e.contains(middle))
        return [
          e.id || e.getAttribute('aria-label') || e.tagName,
          middle?.closest('.dock') ? 'dock' : 'offscreen',
        ]
    })
    if (hit === 'end') break
    if (hit) hidden.push(hit)
  }
  console.log('Tab stops with covered centers', hidden)
  await p.click('#filters button:nth-child(3)')
  await p.focus('[data-remove="gate-03"]')
  await p.keyboard.press('Enter')
  const focus = await p.evaluate(() => document.activeElement.tagName)
  console.log('After removing filtered card', focus)
  await p.click('#filters button:first-child')
  await p.focus('[data-card="gate-03"]')
  await p.keyboard.press('Space')
  assert.deepEqual(stories, [])
  await p.click('#reveal-mobile')
  await p.waitForSelector('#stories .story')
  assert.deepEqual(stories.sort(), ['gate-03.json', 'gate-05.json'])
  assert.deepEqual(await p.$$eval('.story h2', (xs) => xs.map((e) => e.innerText.split('@').pop())), [
    'sanaiqbal',
    'noraaoki',
  ])
  assert.deepEqual(errors, [])
  console.log('Static selected files and rendered order passed')
  if (hidden.length || focus === 'BODY') process.exitCode = 1
} finally {
  await browser.close()
}

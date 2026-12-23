const { spawn } = require('node:child_process')
const path = require('node:path')
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const root = path.resolve(process.argv[2] || 'artifacts/pqrs-monitor-windows-amd64')
const child = spawn(path.join(root, 'pqrs-monitor.exe'), [], {
  windowsHide: true,
  env: { ...process.env, PQRS_NO_BROWSER: '1', PQRS_DATA_DIR: path.resolve('.cache/qa-' + Date.now()) },
})
const ready = new Promise((resolve, reject) => {
  child.stdout.once('data', resolve)
  child.once('exit', (code) => reject(Error('local server ended ' + code)))
  child.once('error', reject)
})
async function test() {
  let browser
  try {
    await ready
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const page = await browser.newPage({ viewport: { width: 1200, height: 920 } })
    page.setDefaultTimeout(10000)
    await page.goto('http://127.0.0.1:8787/')
    await page.getByRole('button', { name: 'Activar medición' }).waitFor()
    await page.screenshot({ path: 'output/admin.png', fullPage: true })
    assert(await page.getByRole('button', { name: /Preparar PQRS/ }).isDisabled())
    const blocked = await page.request.get('http://127.0.0.1:8787/api/status')
    assert.equal(blocked.status(), 403)
    const status = await (
      await page.request.get('http://127.0.0.1:8787/api/status', { headers: { 'X-PQRS': 'local' } })
    ).json()
    assert(status.targets.length === 3 && status.enabled === false)
    console.log('PASS: Windows binary, localhost dashboard, no automatic probes, denied missing local header')
    if (process.env.PQRS_TEST_LAN === '1' && status.addresses.length) {
      const pairing = page.waitForResponse((res) => res.url().includes('/api/pair'))
      await page.getByRole('button', { name: 'Generar QR temporal' }).click()
      const response = await pairing
      assert.equal(response.status(), 200)
      const data = await response.json()
      assert(data.url.includes('#pair='))
      const guest = await browser.newPage({
        viewport: { width: 390, height: 800 },
        isMobile: true,
        hasTouch: true,
      })
      const guestURL = new URL(data.url)
      const secret = guestURL.hash.slice(6)
      const responseGuest = guest.waitForResponse((res) => res.url().endsWith('/api/summary'))
      await guest.goto(data.url)
      assert.equal((await responseGuest).status(), 200)
      await guest.getByRole('heading', { name: /Resumen de/ }).waitFor({ timeout: 5000 })
      assert(!guest.url().includes('#pair'))
      const replay = await guest.request.post(guestURL.origin + '/api/summary', {
        headers: { Origin: guestURL.origin, 'X-PQRS': 'local', 'X-Pair': secret },
      })
      assert.equal(replay.status(), 403)
      console.log('PASS: real LAN ephemeral access and one-time redemption from this machine')
    }
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const intervals = ['ok', 'down', 'unknown', 'foreign', 'review', 'micro', 'partial'].map((status, i) => ({
      start: new Date(Date.UTC(2026, 4, 11, 8 + i) - (status === 'partial' ? 3570000 : 0)).toISOString(),
      end: new Date(Date.UTC(2026, 4, 11, 8 + i) + (status === 'micro' ? 30000 : 3600000)).toISOString(),
      status,
    }))
    await phone.route('http://127.0.0.1:8788/**', async (route) => {
      const p = new URL(route.request().url()).pathname
      if (p === '/api/summary') return route.fulfill({ json: { month: '2026-05', intervals } })
      return route.fulfill({ response: await page.request.get('http://127.0.0.1:8787' + p) })
    })
    phone.setDefaultTimeout(12000)
    await phone.goto('http://127.0.0.1:8788/#pair=test-only')
    await phone.getByRole('button', { name: 'Preparar PQRS (1)' }).waitFor({ timeout: 6000 })
    await phone.screenshot({ path: 'output/summary.png', fullPage: true })
    await phone.getByText(/Router inaccesible/).click()
    await phone.getByRole('button', { name: 'Preparar PQRS (2)' }).click()
    await phone.locator('.operator', { has: phone.getByRole('radio', { name: 'ETB' }) }).click()
    await phone.getByRole('button', { name: 'Continuar' }).click()
    assert(await phone.getByText('Caída 1 · Medida por el monitor').isVisible())
    assert(await phone.getByText('Caída 2 · Registro manual').isVisible())
    assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    console.log('PASS: synthetic month excludes uncertain periods; router incident becomes manual by choice')
  } finally {
    child.kill()
    await browser?.close()
  }
}
test().catch((e) => {
  console.error(
    String(e.message)
      .replace(/#pair=[^"\s]+/g, '#pair=***')
      .replace(/192\.168\.\d+\.\d+/g, '[LAN]')
      .slice(0, 350),
  )
  process.exitCode = 1
})

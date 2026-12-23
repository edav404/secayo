const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 960 } })
    const url = process.argv[2] || 'http://127.0.0.1:5173'
    await desktop.goto(url, { waitUntil: 'networkidle' })
    await desktop.screenshot({ path: 'output/desktop.png', fullPage: true })
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: 'es-CO',
      permissions: ['clipboard-read', 'clipboard-write'],
      timezoneId: 'America/Bogota',
    })
    const page = await phone.newPage()
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('request', (req) => {
      if (req.url().startsWith('http') && !req.url().startsWith(url)) issues.push('external')
    })
    page.setDefaultTimeout(12000)
    await page.goto(url, { waitUntil: 'networkidle' })
    const shot = async (name) => {
      await page.screenshot({ path: 'output/' + name + '.png', fullPage: true })
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + name,
      )
    }
    const btn = (name) => page.getByRole('button', { name, exact: true })
    const click = async (name) => btn(name).click()
    await shot('mobile')
    await click('Ayuda')
    await click('Entendido')
    await click('Monitor')
    await shot('install')
    await click('Volver a la PQRS')
    await click('Leer los documentos de mi operador')
    await page.locator('summary', { has: page.getByAltText('ETB') }).click()
    assert(await page.getByRole('link', { name: 'Guía de PQR' }).isVisible())
    await shot('documents')
    await click('Volver a la PQRS')
    await page.locator('.operator', { has: page.getByRole('radio', { name: 'Claro' }) }).click()
    await click('Continuar')
    await page.getByLabel('Inicio 1').fill('2026-01-16T13:00')
    await page.getByLabel('Sigue caído').uncheck()
    await page.getByLabel('Fin 1').fill('2026-01-16T16:00')
    await page.locator('summary', { hasText: '¿Cuándo aplica la compensación?' }).click()
    assert(await page.getByText('más de 2 horas y media en un mismo mes').isVisible())
    await shot('dates')
    await click('Continuar')
    assert.equal(await page.getByRole('checkbox', { name: 'Restablecimiento del servicio' }).isChecked(), false)
    await shot('requests')
    await click('Continuar')
    for (const [label, v] of Object.entries({
      'Nombre completo': 'Persona Ficticia',
      'Número de documento': '0000',
      'Correo de notificación': 'test@example.org',
      Teléfono: '3000000000',
      Municipio: 'Medellín',
      'Dirección del servicio': 'Calle de Prueba',
    }))
      await page.getByLabel(label).fill(v)
    await page.getByLabel('Tipo de documento').selectOption('CE')
    await shot('owner')
    await click('Generar PQRS')
    const draft = page.getByLabel('Vista previa editable')
    assert((await draft.inputValue()).includes('[COMPLETAR]'))
    assert((await draft.inputValue()).includes('documento CE 0000'))
    await draft.fill('CAMBIO MANUAL\n' + (await draft.inputValue()))
    assert(
      (await btn('Descargar PDF').isDisabled()) &&
        (await btn('Copiar carta').isDisabled()) &&
        (await btn('Copiar para chat').isDisabled()),
    )
    await page.getByLabel('Fecha de radicación').fill('2026-01-16')
    assert(await btn('Descargar .ics').isDisabled())
    await page.getByRole('checkbox').check()
    await click('Copiar carta')
    const full = await page.evaluate(() => navigator.clipboard.readText())
    assert(full.startsWith('CAMBIO MANUAL'))
    await click('Copiar para chat')
    assert((await page.evaluate(() => navigator.clipboard.readText())).length < full.length)
    for (const [label, file] of [
      ['Descargar PDF', 'letter.pdf'],
      ['Descargar .ics', 'event.ics'],
    ]) {
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 12000 }), click(label)])
      await download.saveAs('output/' + file)
    }
    assert(fs.readFileSync('output/event.ics', 'utf8').includes('BEGIN:VALARM'))
    assert(fs.readFileSync('output/letter.pdf', 'utf8').startsWith('%PDF'))
    await shot('result')
    await click('Leer contrato y procedimiento de PQR')
    assert(await page.getByRole('link', { name: 'Contrato único de servicios fijos' }).isVisible())
    assert.equal(await page.locator('details[open]').count(), 1)
    await click('Volver a la PQRS')
    assert((await draft.inputValue()).startsWith('CAMBIO MANUAL'))
    await click('Mensaje para chat')
    await draft.fill('Edición')
    assert(await btn('Descargar PDF').isDisabled())
    await page.setViewportSize({ width: 320, height: 640 })
    await shot('small')
    assert.deepEqual(issues, [])
    console.log('PASS: desktop, mobile wizard, consent, edited copy, chat, PDF, ICS, no third-party requests')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

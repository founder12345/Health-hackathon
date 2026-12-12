import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.SIGNAL_TEST_URL ?? 'http://127.0.0.1:3000/'
const remote = process.env.SIGNAL_TEST_REMOTE === 'true'
const browser = await chromium.launch({
  executablePath: process.env.SIGNAL_CHROMIUM_PATH || undefined,
  headless: true,
  args: ['--no-sandbox'],
})
const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const go = (route = '') => page.goto(new URL(`#/${route}`, base).toString())
const button = (name, root = page) => root.getByRole('button', { name, exact: true })
const present = (locator) => locator.waitFor({ timeout: 20000 })
async function saved() {
  if (remote) {
    await go('settings')
    await present(page.getByText('Supabase demo session saved', { exact: true }))
  }
}

try {
  await go()
  await present(page.getByRole('heading', { name: /Good .*Alex Morgan/ }))
  await present(page.getByText('Recurring concerns', { exact: true }))
  const resolvedCount = async () => {
    const label = page.getByText('Resolved observations', { exact: true })
    await present(label)
    return Number(await label.locator('..').locator('p').last().innerText())
  }
  const resolvedAtStart = await resolvedCount()
  await page.getByLabel('Chart period').selectOption('monthly')
  await page.getByLabel('Chart period').selectOption('yearly')
  await page.getByLabel('Chart period').selectOption('weekly')
  if (remote) {
    await button('Generate AI summary').click()
    await present(page.getByText('AI unavailable · Descriptive summary', { exact: true }))

    let summaryRequests = 0
    const aiFixture = '**/functions/v1/summarize'
    await page.route(aiFixture, async (route) => {
      summaryRequests++
      await route.fulfill({
        status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: { source: 'ai', revision: route.request().postDataJSON().revision, summary: 'Fictional provider fixture.' },
      })
    })
    await button('Generate AI summary').click()
    await present(page.getByText('Fictional provider fixture.', { exact: true }))
    await go('reports')
    await button('Generate AI summary').click()
    await present(page.getByText('Fictional provider fixture.', { exact: true }))
    assert.equal(summaryRequests, 1)
    await page.unroute(aiFixture)
  } else {
    await present(page.getByText('AI unavailable · Descriptive summary', { exact: true }))
    await go('settings')
    await page.locator('input[type="file"]').setInputFiles({
      name: 'invalid-demo.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"isDemo":true,"observations":[null]}'),
    })
    await present(page.getByText('Import failed', { exact: true }))
    await go()
    await present(page.getByRole('heading', { name: /Good .*Alex Morgan/ }))
  }

  await go('body')
  await page.getByRole('button', { name: /^Lower back/ }).click()
  await present(page.getByRole('heading', { name: 'Lower back', exact: true }))
  const launch = button('Add observation')
  const modal = page.getByRole('dialog')
  await launch.focus()
  await page.keyboard.press('Enter')
  await present(modal)
  await page.keyboard.press('Tab')
  assert.equal(await modal.getByRole('button', { name: 'Close', exact: true }).evaluate((el) => el === document.activeElement), true)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await button('None of these — continue', modal).evaluate((el) => el === document.activeElement), true)
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })
  assert.equal(await launch.evaluate((el) => el === document.activeElement), true)
  await launch.click()
  await button('None of these — continue', modal).click()
  assert.equal(await button('Continue', modal).isDisabled(), true)
  await button('Ache', modal).click()
  await modal.getByPlaceholder(/In your own words/).fill('Fictional demo journey observation')
  await button('Continue', modal).click()
  await button('Today', modal).click()
  await button('Continue', modal).click()
  await button('Comes and goes', modal).click()
  await button('Continue', modal).click()
  await modal.getByText('Not at all', { exact: true }).click()
  await button('Continue', modal).click()
  await button('Not yet', modal).click()
  await button('Continue', modal).click()
  await button('Tomorrow', modal).click()
  await button('Save observation', modal).click()
  await present(page.getByText(/Fictional demo journey observation/))
  await saved()

  await go('timeline')
  await present(page.getByText('Fictional demo journey observation', { exact: true }))
  await page.reload()
  await present(page.getByText('Fictional demo journey observation', { exact: true }))
  assert.equal(await page.getByText('Fictional demo journey observation', { exact: true }).count(), 1)

  await go('follow-ups')
  await button('Simulate 3 days').click()
  const dueDescription = page.getByText('Fictional demo journey observation', { exact: true })
  await dueDescription.locator('../..').getByRole('button', { name: 'Check in', exact: true }).click()
  const followUp = page.getByRole('dialog')
  await button('Resolved', followUp).click()
  await button('Save check-in', followUp).click()
  await present(page.getByText('Follow-up recorded', { exact: true }))
  await saved()
  await go()
  assert.equal(await resolvedCount(), resolvedAtStart + 1)
  await go('timeline')
  await page.getByText('Fictional demo journey observation', { exact: true }).click()
  const details = page.getByRole('dialog')
  await present(details.getByText('Follow-up · Resolved', { exact: true }))
  await details.getByRole('button', { name: 'Close', exact: true }).click()

  await go('reports')
  await present(page.getByRole('heading', { name: 'Patient-reported health history' }))
  await present(page.getByText('Fictional demo journey observation', { exact: false }))
  await page.getByPlaceholder('Add your own question').fill('What details were useful to record?')
  await page.getByPlaceholder('Add your own question').press('Enter')
  await present(page.locator('.print-sheet').getByText('What details were useful to record?', { exact: true }))
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.getByRole('button', { name: /Print \/ save as PDF/ }).isVisible(), false)
  assert.equal(await page.locator('.print-sheet').isVisible(), true)
  await page.emulateMedia({ media: 'screen' })
  await saved()

  await page.setViewportSize({ width: 390, height: 844 })
  await go('reports')
  await present(page.getByRole('heading', { name: 'Patient-reported health history' }))
  const overflow = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth, viewport: window.innerWidth,
    offenders: [...document.querySelectorAll('body *')].filter((element) => {
      const box = element.getBoundingClientRect()
      return box.right > window.innerWidth + 3 && box.width > 4
    }).slice(0, 8).map((element) => [element.tagName, element.className]),
  }))
  assert.ok(overflow.page <= overflow.viewport, JSON.stringify(overflow))
  await go('settings')
  await button('Delete all records').click()
  await button('Delete everything').click()
  await saved()
  await go()
  await present(page.getByText('Your health memory starts here', { exact: true }))
  await go('settings')
  await button('Reset to demo data').click()
  await saved()
  await go()
  await present(page.getByRole('heading', { name: /Good .*Alex Morgan/ }))
  if (remote) {
    await page.route('**/rest/v1/rpc/read_signal_demo', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600))
      await route.fulfill({
        status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: { revision: 1, observations: [] },
      })
    })
    await page.reload()
    await present(page.getByText('Loading fictional demo records…', { exact: true }))
    await present(page.getByText('The demo database is unavailable.', { exact: true }))
    await page.unroute('**/rest/v1/rpc/read_signal_demo')
    await button('Use browser demo').click()
    await present(page.getByRole('heading', { name: /Good .*Alex Morgan/ }))
  }
  assert.deepEqual(errors, [])
  if (process.env.SIGNAL_TEST_PRODUCTION === 'true') {
    const fresh = await browser.newPage()
    await fresh.route('**/assets/Reports-*.js', (route) => route.abort())
    await fresh.goto(base)
    await present(fresh.getByRole('heading', { name: /Good .*Alex Morgan/ }))
    await fresh.getByRole('link', { name: 'Reports', exact: true }).click()
    await present(fresh.getByRole('heading', { name: 'This screen is unavailable' }))
    await fresh.getByRole('link', { name: 'Overview', exact: true }).click()
    await present(fresh.getByRole('heading', { name: /Good .*Alex Morgan/ }))
  }
  console.log(`Browser journey passed (${remote ? 'Supabase' : 'browser storage'}), including refresh, print, mobile, and scoped reset.`)
} finally {
  await browser.close()
}

import { expect, test } from '@playwright/test'

test('real backend routes, alternatives and responsive schematic map', async ({
  page,
}, testInfo) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByText('146 stations')).toBeVisible()
  await expect(
    page.getByText('Map tiles unavailable. MRT connections and journeys are still shown.'),
  ).toBeVisible()
  const map = page.getByLabel('Interactive Singapore MRT map')
  await expect(map.locator('.leaflet-overlay-pane path').first()).toBeVisible()
  const first = page.getByRole('combobox', { name: 'Starting station for person 1' })
  await first.fill('Pasir Ris')
  await page.getByRole('option', { name: /Pasir Ris/ }).click()
  const second = page.getByRole('combobox', { name: 'Starting station for person 2' })
  await second.fill('Punggol Coast')
  await second.press('Enter')
  await expect(second).toHaveValue('Punggol Coast')
  await page.getByRole('radio', { name: /Balanced/ }).check()
  await page.getByRole('button', { name: 'Find meeting points' }).click()
  const results = page.getByRole('region', { name: 'Meeting recommendations' })
  await expect(results).toBeVisible()
  await expect(results.getByRole('button', { name: /score/ })).toHaveCount(5)
  const firstDestination = await results.getByRole('heading', { level: 2 }).textContent()
  await expect(map.getByText(`Meet at ${firstDestination}`, { exact: true })).toBeVisible()
  await results.getByRole('button', { name: /score/ }).nth(1).click()
  const newDestination = await results.getByRole('heading', { level: 2 }).textContent()
  expect(newDestination).not.toBe(firstDestination)
  await expect(map.getByText(`Meet at ${newDestination}`, { exact: true })).toBeVisible()
  await results.getByText('View route').first().click()
  await expect(results.locator('.leg').first()).toBeVisible()
  await map.scrollIntoViewIfNeeded()
  const zoomIn = map.getByRole('button', { name: 'Zoom in' })
  const rail = map.locator('.leaflet-overlay-pane path[stroke="#1767b0"]').first()
  const initialPath = await rail.getAttribute('d')
  await zoomIn.click()
  await expect.poll(() => rail.getAttribute('d')).not.toBe(initialPath)
  await expect(map.locator('.leaflet-zoom-anim')).toHaveCount(0)
  const pane = map.locator('.leaflet-map-pane')
  const before = await pane.getAttribute('style')
  const box = await map.boundingBox()
  if (!box) throw new Error('map not visible')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  if (testInfo.project.name === 'mobile') {
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let step = 1; step <= 8; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + step * 6, y: y + step * 4 }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await session.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 50, y + 30, { steps: 8 })
    await page.mouse.up()
  }
  await expect.poll(() => pane.getAttribute('style')).not.toBe(before)
  await map.getByRole('button', { name: 'Fit map to journeys' }).click()
  await expect(map.getByText(`Meet at ${newDestination}`, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.screenshot({ path: testInfo.outputPath('planner.png'), fullPage: true })
  await page.getByRole('radio', { name: /Fairest/ }).check()
  await expect(results).toHaveCount(0)
  await page.getByRole('button', { name: 'Find meeting points' }).click()
  await expect(results.getByRole('button', { name: /longest/ })).toHaveCount(5)
  await page.getByRole('radio', { name: /Most efficient/ }).check()
  await expect(results).toHaveCount(0)
  await page.getByRole('button', { name: 'Find meeting points' }).click()
  await expect(results.getByRole('button', { name: /combined/ })).toHaveCount(5)
})

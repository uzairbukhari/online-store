import { expect, test } from '@playwright/test'

import { removeStore, seedStore, type TestStore } from '../helpers/seedStore'

test.describe('Storefront', () => {
  let store: TestStore

  test.beforeAll(async () => {
    store = await seedStore()
  })
  test.afterAll(async () => {
    if (store) await removeStore(store)
  })

  test('search finds products by name', async ({ page }) => {
    await page.goto(`${store.url}/products`)
    await page.getByRole('button', { name: 'Search products' }).click()
    await page.getByRole('searchbox', { name: 'Search products' }).fill('canvas')
    const panel = page.locator('dialog[open]')
    await expect(panel.getByRole('link', { name: /Canvas Tote/ })).toBeVisible()
    await expect(panel.getByRole('link', { name: /Leather Belt/ })).toHaveCount(0)
  })

  test('a shopper can order with cash on delivery', async ({ page }) => {
    await page.goto(`${store.url}/products/canvas-tote`)
    await page.getByRole('button', { name: 'Sand' }).first().click()
    await page.getByRole('button', { name: 'Add to cart' }).first().click()
    await page.locator('dialog[open]').getByRole('link', { name: 'Check out' }).click()
    await expect(page).toHaveURL(/\/checkout$/)

    const placeOrder = page.locator('aside').getByRole('button', { name: /Place order/ })
    await placeOrder.click()
    await expect(page.getByText('Enter your full name')).toBeVisible()

    await page.getByLabel('Full name').fill('Test Shopper')
    await page.getByLabel('Phone number').fill('+971 50 123 4567')
    await page.getByLabel('Street address').fill('1 Test Street')
    await page.getByLabel('City').fill('Dubai')
    const country = page.getByLabel('Country')
    if (!(await country.inputValue())) await country.fill('United Arab Emirates')
    await placeOrder.click()

    await expect(page).toHaveURL(/\/order\//)
    await expect(page.getByText('Canvas Tote')).toBeVisible()
    await expect(page.getByText(/AED\s*140/).first()).toBeVisible()
  })
})

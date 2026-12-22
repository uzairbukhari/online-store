import { expect, test, type Page } from '@playwright/test'

import { login } from '../helpers/login'
import { removeStore, seedStore, type TestStore } from '../helpers/seedStore'

test.describe('Admin panel', () => {
  let store: TestStore
  let page: Page

  test.beforeAll(async ({ browser }) => {
    store = await seedStore()
    page = await browser.newPage()
    await login(page, store.user)
  })
  test.afterAll(async () => {
    if (store) await removeStore(store)
  })

  test('home shows what needs doing', async () => {
    await expect(page.getByRole('heading', { name: 'Waiting to be confirmed' })).toBeVisible()
    await expect(page.getByText('Leather Belt')).toBeVisible()
  })

  test('the products list shows only this store', async () => {
    await page.goto('/admin/collections/products')
    await expect(page.getByRole('link', { name: 'Canvas Tote' })).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(2)
  })

  test('the command palette opens a product', async () => {
    await page.goto('/admin')
    await page.getByRole('button', { name: 'Search' }).first().click()
    await page.keyboard.type('canvas')
    await expect(page.getByRole('option', { name: /Canvas Tote/ })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/collections\/products\/\d+/)
    await expect(page.locator('#field-title')).toHaveValue('Canvas Tote')
  })

  test('store admins cannot open the new store page', async () => {
    await page.goto('/admin/new-store')
    await expect(page.getByRole('button', { name: 'Create store' })).toHaveCount(0)
  })
})

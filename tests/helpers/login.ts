import { expect, type Page } from '@playwright/test'

// Signs in through the login page, like a store owner would.
export async function login(page: Page, user: { email: string; password: string }): Promise<void> {
  await page.goto('/admin/login')
  await page.fill('#field-email', user.email)
  await page.fill('#field-password', user.password)
  await page.click('button[type="submit"]')
  await expect(page.getByRole('heading', { level: 1, name: 'End to End Store' })).toBeVisible()
}

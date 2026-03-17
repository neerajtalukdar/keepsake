import { test, expect } from '@playwright/test'

const TEST_USER_A = {
  email: `test-a-${Date.now()}@example.com`,
  password: 'testpassword123',
  name: 'Alice',
}

const TEST_USER_B = {
  email: `test-b-${Date.now()}@example.com`,
  password: 'testpassword123',
  name: 'Bob',
}

test.describe('Full Keepsake Flow', () => {
  test('landing page renders', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Keepsake')).toBeVisible()
    await expect(page.getByText('Get started')).toBeVisible()
  })

  test('signup, create couple, add memory, view detail', async ({ page }) => {
    // Signup
    await page.goto('/signup')
    await page.getByLabel('Name').fill(TEST_USER_A.name)
    await page.getByLabel('Email').fill(TEST_USER_A.email)
    await page.getByLabel('Password').fill(TEST_USER_A.password)
    await page.getByRole('button', { name: 'Sign up' }).click()

    // Should land on onboarding
    await expect(page).toHaveURL('/onboarding', { timeout: 10000 })

    // Create couple
    await page.getByText('Create a new space').click()
    await page.getByText('Create space').click()

    // Should redirect to timeline
    await expect(page).toHaveURL('/timeline', { timeout: 10000 })
    await expect(page.getByText('No memories yet')).toBeVisible()

    // Add a memory
    await page.getByText('Add').click()
    await expect(page).toHaveURL('/add')
    await page.getByLabel('Title').fill('Our first test memory')
    await page.getByLabel('Description').fill('Testing the app')
    await page.getByRole('button', { name: 'Save memory' }).click()

    // Should return to timeline with the memory
    await expect(page).toHaveURL('/timeline', { timeout: 10000 })
    await expect(page.getByText('Our first test memory')).toBeVisible()

    // Click memory card to view detail
    await page.getByText('Our first test memory').click()
    await expect(page.getByText('Testing the app')).toBeVisible()

    // Author should see edit/delete buttons
    await expect(page.getByText('Edit')).toBeVisible()
    await expect(page.getByText('Delete')).toBeVisible()
  })
})

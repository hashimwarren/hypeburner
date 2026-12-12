import { expect, test } from '@playwright/test'

test('mobile reader retries a failed signup without affecting the other form', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const requests: unknown[] = []
  await page.route('**/api/newsletter', async (route) => {
    requests.push(route.request().postDataJSON())
    if (requests.length === 1) return route.abort('failed')
    await route.fulfill({ json: { ok: true, message: 'Subscribed successfully.' } })
  })
  await page.goto('/')
  const email = page.locator('#home-newsletter-email-bottom')
  const signup = page.locator('.hb-bottom')
  await email.fill('reader@example.com')
  await email.press('Enter')
  await expect(signup.getByRole('alert')).toContainText('try again')
  await expect(email).toHaveValue('reader@example.com')
  await expect(email).toHaveAttribute('aria-invalid', 'false')
  await signup.getByRole('button', { name: 'Subscribe' }).click()
  await expect(signup.getByRole('status')).toHaveText('Subscribed successfully.')
  await expect(email).toHaveValue('')
  await expect(page.locator('.hb-hero [role="status"]')).toHaveCount(0)
  expect(requests).toEqual([{ email: 'reader@example.com' }, { email: 'reader@example.com' }])
  await email.fill('another@example.com')
  await expect(signup.getByRole('status')).toHaveCount(0)
})

test('services inquiry validates, preserves the draft on failure, then clears after retry', async ({ page }) => {
  const requests: unknown[] = []
  await page.route('**/api/contact', async (route) => {
    requests.push(route.request().postDataJSON())
    if (requests.length === 1) {
      return route.fulfill({ status: 503, json: { message: 'Please try again later.' } })
    }
    await route.fulfill({ json: { message: 'Email sent successfully!' } })
  })
  await page.goto('/')
  await page.locator('header').first().getByRole('link', { name: 'Work With Me' }).click()
  await expect(page).toHaveURL(/\/about\/?$/)
  const form = page.locator('form').filter({ has: page.locator('#message') })
  const submit = form.getByRole('button', { name: 'Send Message' })
  const name = form.getByLabel('Name', { exact: false })
  const email = form.getByLabel('Email', { exact: false })
  const message = form.getByLabel('Message', { exact: false })
  await submit.click()
  await expect(form.getByRole('alert')).toHaveCount(3)
  const draft = { name: 'Test Reader', email: 'reader@example.com', message: 'Can we discuss a launch?' }
  await name.fill(draft.name)
  await email.fill(draft.email)
  await message.fill('Short')
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('at least 10 characters')
  expect(requests).toHaveLength(0)
  await message.fill(draft.message)
  await submit.click()
  await expect(form.getByRole('alert')).toHaveText('Please try again later.')
  await expect(message).toHaveValue(draft.message)
  await submit.click()
  await expect(form.getByRole('status')).toContainText('sent successfully')
  expect(requests).toEqual([draft, draft])
  for (const field of [name, email, message]) await expect(field).toHaveValue('')
  await name.fill('Next reader')
  await expect(form.getByRole('status')).toHaveCount(0)
})

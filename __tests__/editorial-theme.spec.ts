import { expect, test, type Locator } from '@playwright/test'

async function controlStyle(control: Locator) {
  await expect(control).toBeVisible()
  return control.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      color: style.color,
      radius: style.borderRadius,
      height: style.height,
    }
  })
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of [375, 1280]) {
    test(`shared signup and contact styles at ${width}px in ${theme} mode`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ colorScheme: theme })
      await page.goto('/')
      await expect(page.locator('html')).toHaveClass(new RegExp('\\b' + theme + '\\b'))
      const button = await controlStyle(page.locator('.hb-hero button[type="submit"]'))
      const input = await controlStyle(page.locator('#home-newsletter-email-top'))
      expect(button.background).toBe(theme === 'dark' ? 'rgb(255, 114, 75)' : 'rgb(250, 68, 26)')
      await page.locator('article h3 a').first().click()
      const signup = page.locator('article form').filter({ has: page.locator('#post-newsletter-email') })
      expect(await controlStyle(signup.locator('button[type="submit"]'))).toEqual(button)
      expect(await controlStyle(signup.locator('input'))).toEqual(input)
      await page.goto('/about')
      expect(await controlStyle(page.getByRole('button', { name: 'Send Message' }))).toEqual(button)
      expect(await controlStyle(page.locator('#email'))).toEqual(input)
    })
  }
}

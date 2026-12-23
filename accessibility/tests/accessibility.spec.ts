import { test, expect } from '../../automation/fixtures/test.fixture';
import AxeBuilder from '@axe-core/playwright';

test.describe('Automated Accessibility Testing (WCAG 2.1 Level AA) @a11y', () => {

  test('A11Y-01: Homepage WCAG 2.1 AA audit', async ({ page }) => {
    await page.goto('/');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });

  test('A11Y-02: Customer Login Page WCAG 2.1 AA audit', async ({ page }) => {
    await page.goto('/login');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });

  test('A11Y-03: Product Details Page WCAG 2.1 AA audit', async ({ page }) => {
    await page.goto('/build-your-own-computer');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });

  test('A11Y-04: Shopping Cart Page WCAG 2.1 AA audit', async ({ page }) => {
    await page.goto('/cart');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });

  test('A11Y-05: One-Page Checkout WCAG 2.1 AA audit', async ({ page }) => {
    // Add item first so checkout doesn't redirect
    await page.goto('/');
    const added = page.waitForResponse(response => response.url().includes('/addproducttocart/') && response.ok());
    await page.locator('.product-box-add-to-cart-button').first().click();
    await added;
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole('heading', { name: 'Checkout', exact: true })).toBeVisible();
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });

});

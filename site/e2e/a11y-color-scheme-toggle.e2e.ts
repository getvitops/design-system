/**
 * `<wc-color-scheme-toggle>`'s forms in a real browser: which one a container query shows (no
 * happy-dom test can evaluate one), that the dropdown is operable from the keyboard, and that its
 * focus indicator survives forced-colors. The dropdown's real control is a transparent `<select>`,
 * so the visible ring is drawn on its wrapper — an `outline`, which forced-colors keeps, and not
 * the `box-shadow` it zeroes.
 *
 * The toggle is injected rather than read from the docs header: that header folds its links away
 * below 48rem, which is exactly the width the dropdown is for.
 */
import { expect, test, type Page } from '@playwright/test';

const toggle = (page: Page) => page.locator('#scheme-under-test');

/** Put a toggle first in the body, so one Tab from the page start reaches it. */
async function mountToggle(page: Page, attrs: string): Promise<void> {
  await page.goto('/patterns');
  await page.evaluate(async (a) => {
    await customElements.whenDefined('wc-color-scheme-toggle');
    document.querySelectorAll('wc-color-scheme-toggle').forEach((el) => el.remove());
    document.body.insertAdjacentHTML(
      'afterbegin',
      `<wc-color-scheme-toggle id="scheme-under-test" ${a}></wc-color-scheme-toggle>`,
    );
  }, attrs);
  await expect(toggle(page)).toBeVisible();
}

test.describe('variant="auto"', () => {
  test('is a dropdown in a narrow container, and only that is in the accessibility tree', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await mountToggle(page, 'variant="auto"');
    await expect(toggle(page).getByRole('combobox', { name: 'Color scheme' })).toBeVisible();
    await expect(toggle(page).getByRole('button', { name: 'Dark' })).toHaveCount(0);
  });

  test('is the button group in a wide container', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mountToggle(page, 'variant="auto"');
    await expect(toggle(page).getByRole('button', { name: 'Dark' })).toBeVisible();
    await expect(toggle(page).getByRole('combobox')).toHaveCount(0);
  });

  test('keeps its icon-only buttons named', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mountToggle(page, 'labels="hidden"');
    for (const name of ['System', 'Light', 'Dark']) {
      await expect(toggle(page).getByRole('button', { name })).toBeVisible();
    }
  });
});

test.describe('dropdown', () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test('opens from the keyboard, arrow keys move through it and Enter applies the choice', async ({
    page,
  }) => {
    await mountToggle(page, 'variant="menu"');
    const select = toggle(page).getByRole('combobox', { name: 'Color scheme' });
    await select.focus();
    await expect(select).toBeFocused();
    // Space opens the picker in every engine; a closed native select's arrow keys differ
    // (Chromium's `base-select` picker opens on them, a classic one changes value in place).
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(select).toHaveValue('dark');
  });

  test('selecting a value applies it, and the trigger icon follows', async ({ page }) => {
    await mountToggle(page, 'variant="menu"');
    await toggle(page).getByRole('combobox').selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const icon = await toggle(page).evaluate(
      (el) => el.shadowRoot!.querySelector('.toggle__menu .toggle__icon')!.className,
    );
    expect(icon).toContain('toggle__icon--dark');
  });

  for (const forcedColors of ['none', 'active'] as const) {
    test(`keyboard focus draws a real outline on the trigger (forced-colors: ${forcedColors})`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors });
      await mountToggle(page, 'variant="menu"');
      // Tab in, not `.focus()`: `:focus-visible` is what the ring keys off.
      await page.keyboard.press('Tab');
      await expect(toggle(page).getByRole('combobox')).toBeFocused();
      const outline = await toggle(page).evaluate((el) => {
        const s = getComputedStyle(el.shadowRoot!.querySelector('.toggle__menu')!);
        return { style: s.outlineStyle, width: s.outlineWidth };
      });
      expect(outline.style).not.toBe('none');
      expect(outline.width).not.toBe('0px');
    });
  }
});

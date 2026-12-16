import { Page } from '@playwright/test';

/** Describes the visible screen (path, title, headings, fields, buttons) to make selector failures actionable. No URL query, no values. */
export async function describeScreen(page: Page): Promise<string> {
  const here = new URL(page.url());
  const info = await page.evaluate(() => {
    const visible = (el: Element) => !!(el as HTMLElement).offsetParent;
    const label = (el: Element) =>
      el.getAttribute('aria-label') ||
      (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) ||
      el.closest('lightning-input, lightning-combobox, lightning-textarea, lightning-lookup')?.getAttribute('label') ||
      el.getAttribute('name') || el.getAttribute('placeholder') || '';
    const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
    return {
      headings: [...document.querySelectorAll('h1,h2,h3')].filter(visible).map((e) => clean(e.textContent ?? '')).filter(Boolean).slice(0, 10),
      fields: [...document.querySelectorAll('input,textarea,select,[role=combobox]')].filter(visible)
        .map((e) => `${e.tagName.toLowerCase()}[${clean(label(e))}]`).slice(0, 30),
      buttons: [...document.querySelectorAll('button,[role=button]')].filter(visible).map((e) => clean(e.textContent || e.getAttribute('aria-label') || '')).filter(Boolean).slice(0, 25),
    };
  });
  return `${here.origin}${here.pathname} (title: "${await page.title()}") headings=${JSON.stringify(info.headings)} fields=${JSON.stringify(info.fields)} buttons=${JSON.stringify(info.buttons)}`;
}

import { chromium } from 'playwright';

const browser = await chromium.launch();
console.log(`Playwright Chromium ${browser.version()}`);
const page = await browser.newPage();
const withoutClerk = process.env.WITHOUT_CLERK === '1';

let releaseClerk;
const holdClerk = new Promise((resolve) => {
  releaseClerk = resolve;
});
const clerkRequest = 'https://clerk-hydration-repro.invalid/**';

await page.route(clerkRequest, async (route) => {
  await holdClerk;
  await route.abort('failed');
});

try {
  const requested = withoutClerk ? null : page.waitForRequest(clerkRequest);
  await page.goto('http://127.0.0.1:4321/', { waitUntil: 'commit' });
  const counter = page.getByRole('button', { name: /Count:/ });

  if (withoutClerk) {
    // Verify that this same island hydrates when the integration is removed.
    await page.locator('astro-island:not([ssr])').waitFor({ state: 'attached' });
    await counter.click();
    console.log(`Without Clerk: ${await counter.innerText()}`);
  } else {
    const request = await requested;
    await counter.click();
    console.log(`While Clerk requests are pending: ${await counter.innerText()}`);

    const failed = page.waitForEvent('requestfailed', (candidate) => candidate === request);
    const startupError = page.waitForEvent('pageerror');
    releaseClerk();
    const [, error] = await Promise.all([failed, startupError]);
    console.log(`Browser error: ${error.message}`);
    await counter.click();
    console.log(`After Clerk requests fail: ${await counter.innerText()}`);
  }
} finally {
  releaseClerk();
  await browser.close();
}

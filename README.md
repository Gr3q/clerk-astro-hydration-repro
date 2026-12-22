# Clerk Astro hydration reproduction

Astro 7.4.2 and `@clerk/astro` 4.2.1. The only island is a React counter with `client:load`. It never imports Clerk or reads auth state.

## Manual reproduction

```sh
pnpm install --frozen-lockfile
cp .env.example .env
```

Set `PUBLIC_CLERK_PUBLISHABLE_KEY` in `.env` to the `pk_test_…` key from the **API Keys** page of a Clerk development instance. This static repro does not need a secret key or a signed-in user.

```sh
pnpm build
pnpm preview
```

1. Open <http://127.0.0.1:4321/> in Chrome with DevTools open. In **Network**, enable **Disable cache** and reload. With no blocking enabled, confirm that `clerk.browser.js` loads successfully and that clicking **Count: 0** changes it to **Count: 1**.
2. In **Network**, right-click the ClerkJS request and choose **Block request domain** in the [**Request conditions**](https://developer.chrome.com/docs/devtools/network-request-blocking) menu. This blocks your development instance’s script host, leaving localhost reachable. Keep DevTools open and reload the page.
3. Wait until the Clerk requests show `(blocked:devtools)` in the **Network** panel, then click **Count: 0**.

**Expected:** The counter hydrates independently of Clerk and changes to **Count: 1**.

**Actual:** The counter stays at **Count: 0**. The Console reports a ClerkJS or Clerk UI load error. The built page assigns Clerk’s `before-hydration` module to the counter island even though the island does not use Clerk.

This depends on which of Clerk’s two startup scripts runs first. If the counter responds, leave the Clerk block in place. In the **Network** panel, right-click the site’s `/_astro/page.*.js` request and choose **Throttle request**. Set a custom latency of **3000 ms** for just that request. Reload, wait for the requests to settle, and click again. This delays Clerk’s page-level startup so its `before-hydration` startup runs first.

### Control: build without Clerk

In a second terminal, rebuild without the integration:

```sh
WITHOUT_CLERK=1 pnpm build
```

Keep preview running, reload the page, and click the button. It changes to **Count: 1**.

## Optional Playwright reproduction

Build in Playwright mode and start preview if it isn’t already running:

```sh
pnpm build --mode playwright
pnpm exec playwright install chromium
pnpm preview
```

In a second terminal:

```sh
pnpm reproduce
```

Playwright mode uses `.env.playwright` with a synthetic key and a reserved `.invalid` hostname instead of the development key. The script intercepts the requests, holds them open for the first click, then aborts them before the second click. The counter stays at **Count: 0** both times; it should count both clicks.

To test with Clerk UI prefetch disabled, run `PREFETCH_CLERK_UI=0 pnpm build --mode playwright` followed by `pnpm reproduce`. The blockage can still occur with only the ClerkJS request held and aborted. In this variant it did not occur on every run.

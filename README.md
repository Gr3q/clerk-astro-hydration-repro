# Clerk Astro hydration reproduction

Astro 7.4.2 and `@clerk/astro` 4.2.1. The only island is a React counter with `client:load`. It never imports Clerk or reads auth state.

```sh
pnpm install --frozen-lockfile
cp .env.example .env
pnpm exec playwright install chromium
pnpm build
pnpm preview
```

In a second terminal:

```sh
pnpm reproduce
```

The script holds requests to the synthetic Clerk host open, clicks the counter, then aborts those requests and clicks again. It uses a reserved `.invalid` hostname and does not require a Clerk account, a real publishable key, or a secret key.

Expected: `Count: 1` while the requests are pending, then `Count: 2` after they fail.

Observed: `Count: 0` both times, with a Clerk script-load error in the browser. The blocked asset error may mention either ClerkJS or Clerk UI. The built page assigns Clerk’s `before-hydration` module to the counter island, so the island can fail to start even though it has no dependency on auth.

## Control

Rebuild with the integration disabled (the running preview serves the new build), then run the same counter check:

```sh
WITHOUT_CLERK=1 pnpm build
WITHOUT_CLERK=1 pnpm reproduce
```

Expected and observed: `Without Clerk: Count: 1`.

To test with Clerk UI prefetch disabled, run `PREFETCH_CLERK_UI=0 pnpm build` followed by `pnpm reproduce`. The blockage can still occur with only the ClerkJS request held and aborted. In this variant it did not occur on every run.

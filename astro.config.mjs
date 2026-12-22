import react from '@astrojs/react';
import clerk from '@clerk/astro';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [
    react(),
    ...(process.env.WITHOUT_CLERK === '1'
      ? []
      : [clerk(process.env.PREFETCH_CLERK_UI === '0' ? { prefetchUI: false } : {})]),
  ],
});

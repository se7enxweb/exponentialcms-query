// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with this file). Each stands for something your own application has.
import type { ExponentialClient } from '@exponentialcms/client';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` of @exponentialcms/client makes it. */
  const client: ExponentialClient;
  /** The Web Request a route of your framework received. */
  const request: Request;
  /** The address of your site, `https://www.example.com`. */
  const url: string;
  /** Next.js `revalidateTag` (next/cache), or the purge function of your own cache. */
  function revalidateTag(tag: string): void;
}

export {};

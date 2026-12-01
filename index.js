/**
 * Host half of the Persian language pack.
 *
 * The browser half lives in `client.js`, discovered through this package's
 * `dsh.client` manifest. This host plugin only makes the package a Loader row
 * whose client bundle joins the browser graph; it registers nothing model-facing.
 */

/** Plugin name shown in Loader diagnostics. */
export const name = 'locale-fa'

/** Mount the bundle row; all behavior is owned by the browser half. */
export function apply() {}

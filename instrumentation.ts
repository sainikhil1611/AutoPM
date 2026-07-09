/**
 * Next.js instrumentation hook — runs once when the server process starts
 * (both `next dev` and `next start`/standalone `node server.js`), before
 * any request is served. See https://nextjs.org/docs/app/guides/instrumentation
 *
 * Used here to validate required environment variables up front so a
 * misconfigured deployment fails loudly at startup with a clear message,
 * instead of failing later with a confusing error from deep inside a
 * request handler (or, worse, an Auth0/Mongo call that silently no-ops).
 */
export async function register() {
  // Only run in the Node.js runtime (this file is also evaluated for the
  // Edge runtime, where process.env access / process.exit behave differently
  // and none of these checks are meaningful).
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  // Vars without which the app cannot function for any user, regardless of
  // which optional integrations (Jira/Reddit/Google Drive/Tavily) they use.
  const required = [
    "MONGODB_URI",
    "GOOGLE_API_KEY",
    "AUTH0_DOMAIN",
    "AUTH0_CLIENT_ID",
    "AUTH0_CLIENT_SECRET",
    "AUTH0_SECRET",
    "APP_BASE_URL",
    "AUTH0_HOOK_SECRET",
  ];

  const missing = required.filter((k) => !process.env[k]);
  if (missing.length > 0) {
    console.error(
      `Missing required environment variables: ${missing.join(", ")}\n` +
        "Copy .env.example to .env and fill in the values.",
    );
    process.exit(1);
  }
}

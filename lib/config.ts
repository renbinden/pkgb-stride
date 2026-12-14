import "server-only"

export type PayPalMode = "stub" | "demo" | "sandbox" | "live"

const production = process.env.NODE_ENV === "production"

export function requireEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`The ${name} environment variable is not set`)
  return value
}

export function payPalMode(): PayPalMode {
  const mode = process.env.PAYPAL_MODE || (production ? undefined : "stub")
  if (
    mode !== "stub" &&
    mode !== "demo" &&
    mode !== "sandbox" &&
    mode !== "live"
  ) {
    throw new Error("PAYPAL_MODE must be stub, demo, sandbox or live")
  }
  // Otherwise anyone could get real tickets without paying
  if (mode === "stub" && production) {
    throw new Error("PAYPAL_MODE=stub can't be used in production")
  }
  return mode
}

/** Fake payments that never store, email or issue anything. Safe to deploy. */
export function isDemo() {
  return payPalMode() === "demo"
}

/** Accounts need a database, so demo mode has none. */
export function authEnabled() {
  // Not isDemo(), which throws when misconfigured and would take down every
  // page through proxy.ts
  return process.env.PAYPAL_MODE !== "demo" && Boolean(process.env.AUTH0_DOMAIN)
}

export function siteUrl(path: string) {
  const base = production
    ? requireEnv("SITE_URL")
    : process.env.SITE_URL || "http://localhost:3000"
  return new URL(path, base).toString()
}

/** Fails before anyone is charged, rather than after. */
export function assertCheckoutConfigured() {
  if (isDemo()) return
  siteUrl("/")
  if (payPalMode() === "stub") return
  requireEnv("DATABASE_URL")
  requireEnv("RESEND_API_KEY")
  requireEnv("EMAIL_FROM")
}

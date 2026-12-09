import "server-only"

export type PayPalMode = "stub" | "sandbox" | "live"

const production = process.env.NODE_ENV === "production"

export function requireEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`The ${name} environment variable is not set`)
  return value
}

export function payPalMode(): PayPalMode {
  const mode = process.env.PAYPAL_MODE || (production ? undefined : "stub")
  if (mode !== "stub" && mode !== "sandbox" && mode !== "live") {
    throw new Error("PAYPAL_MODE must be stub, sandbox or live")
  }
  // Otherwise anyone could get real tickets without paying
  if (mode === "stub" && production) {
    throw new Error("PAYPAL_MODE=stub can't be used in production")
  }
  return mode
}

export function siteUrl(path: string) {
  const base = production
    ? requireEnv("SITE_URL")
    : process.env.SITE_URL || "http://localhost:3000"
  return new URL(path, base).toString()
}

/** Fails before anyone is charged, rather than after. */
export function assertCheckoutConfigured() {
  siteUrl("/")
  if (payPalMode() === "stub") return
  requireEnv("DATABASE_URL")
  requireEnv("RESEND_API_KEY")
  requireEnv("EMAIL_FROM")
}

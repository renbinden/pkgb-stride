import "server-only"

import { payPalMode } from "@/lib/config"
import { payPalClient } from "@/lib/paypal/client"
import { payPalStub } from "@/lib/paypal/stub"
import type { PayPal } from "@/lib/paypal/types"

export function getPayPal(): PayPal {
  return payPalMode() === "stub" ? payPalStub : payPalClient
}

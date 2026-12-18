import "server-only"

import { getStore, type OrderStatus } from "@/lib/db"
import type { Payment } from "@/lib/paypal/types"

/** Updates an order to match what PayPal says about its payment. */
export async function applyPayment(
  order: { id: string; totalPence: number },
  payment: Payment
) {
  let status: OrderStatus
  switch (payment.status) {
    case "completed": {
      const matches =
        payment.amountPence === order.totalPence && payment.currency === "GBP"
      if (!matches) console.error(`Payment mismatch for order ${order.id}`)
      status = matches ? "paid" : "review"
      break
    }
    case "pending":
      status = "payment_pending"
      break
    case "declined":
    case "not_approved":
      status = "pending"
      break
    case "other":
      console.error(`Unexpected payment state for order ${order.id}`)
      status = "review"
  }
  await getStore().setStatus(order.id, status, payment)
}

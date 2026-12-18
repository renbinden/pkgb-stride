import { NextResponse, type NextRequest } from "next/server"

import { siteUrl } from "@/lib/config"
import { getStore } from "@/lib/db"
import { sendTickets } from "@/lib/email/send-tickets"
import { getPayPal } from "@/lib/paypal"
import { applyPayment } from "@/lib/paypal/apply-payment"

/** PayPal sends buyers here once they've approved the payment. Safe to reload. */
export async function GET(request: NextRequest) {
  const redirect = (path: string) => NextResponse.redirect(siteUrl(path), 303)

  const token = request.nextUrl.searchParams.get("token")
  if (!token) return redirect("/checkout")

  const store = getStore()
  let order = await store.getOrderByPayPalId(token)
  if (!order) return redirect("/checkout")
  const complete = `/checkout/complete?order=${order.id}`

  if (!["paid", "review", "cancelled"].includes(order.status)) {
    const payPal = getPayPal()
    let payment
    try {
      if (order.status === "payment_pending") {
        payment = await payPal.getOrder(token)
      } else {
        await store.setStatus(order.id, "capturing")
        payment = await payPal.captureOrder(token)
      }
    } catch (error) {
      // The buyer may have been charged, so leave the status for a retry
      console.error(`Couldn't confirm payment for order ${order.id}:`, error)
      return redirect(`${complete}&retry=${encodeURIComponent(token)}`)
    }

    await applyPayment(order, payment)
    if (payment.status === "declined" || payment.status === "not_approved") {
      return redirect(
        `/checkout/cancelled?token=${encodeURIComponent(token)}&reason=${payment.status}`
      )
    }
    order = (await store.getOrder(order.id)) ?? order
  }

  if (order.status === "paid") {
    try {
      await sendTickets(order)
    } catch (error) {
      console.error(`Couldn't email tickets for order ${order.id}:`, error)
      return redirect(`${complete}&retry=${encodeURIComponent(token)}`)
    }
  }
  if (order.status === "payment_pending") {
    return redirect(`${complete}&retry=${encodeURIComponent(token)}`)
  }
  return redirect(complete)
}

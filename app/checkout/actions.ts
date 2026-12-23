"use server"

import { randomUUID } from "node:crypto"
import { z } from "zod"

import { getSessionUser } from "@/lib/auth0"
import { getTickets } from "@/lib/catalogue"
import { assertCheckoutConfigured, isDemo } from "@/lib/config"
import { getStore, type Attendee } from "@/lib/db"
import { encodeDemoOrder } from "@/lib/demo"
import { getPayPal } from "@/lib/paypal"
import { validateAnswers } from "@/lib/registration"
import { ticketCode } from "@/lib/ticket-code"
import {
  MAX_PEOPLE,
  applyAllDaysSpectatorPrice,
  totalPence,
  validSelection,
} from "@/lib/tickets"

const checkoutSchema = z.object({
  email: z.email().max(254),
  agreedToRules: z.literal(true),
  payment: z.enum(["paypal", "door"]),
  people: z
    .array(
      z.object({
        ticketIds: z.array(z.string().max(50)).max(10),
        answers: z.record(
          z.string().max(50),
          z.union([z.string().max(2000), z.array(z.string().max(50)).max(20)])
        ),
      })
    )
    .min(1)
    .max(MAX_PEOPLE),
})

export type CheckoutInput = z.infer<typeof checkoutSchema>

export async function startCheckout(
  input: CheckoutInput
): Promise<{ url: string } | { error: string }> {
  const parsed = checkoutSchema.safeParse(input)
  if (!parsed.success) {
    return { error: "Some of your details aren't valid. Please check them." }
  }
  const { email, people, payment } = parsed.data
  const payOnDoor = payment === "door"

  try {
    assertCheckoutConfigured()

    const available = new Map((await getTickets()).map((t) => [t.id, t]))
    const attendees: Attendee[] = []
    for (const person of people) {
      const tickets = person.ticketIds.flatMap((id) => available.get(id) ?? [])
      if (
        tickets.length !== person.ticketIds.length ||
        !validSelection(tickets)
      ) {
        return {
          error:
            "Some of those tickets aren't available. Please choose them again.",
        }
      }
      const answers = validateAnswers(tickets, person.answers)
      if (!answers) {
        return { error: "Some questions still need a valid answer." }
      }
      attendees.push({
        badgeName: answers["badge-name"] as string,
        answers,
        tickets: applyAllDaysSpectatorPrice(tickets).map((ticket) => ({
          code: ticketCode(),
          productId: ticket.id,
          name: ticket.name,
          pricePence: ticket.pricePence,
        })),
      })
    }

    const tickets = attendees.flatMap((attendee) => attendee.tickets)

    if (isDemo()) {
      const order = encodeDemoOrder({
        email,
        totalPence: totalPence(tickets),
        payOnDoor,
        attendees: attendees.map(({ badgeName, tickets }) => ({
          badgeName,
          tickets: tickets.map(({ name, pricePence }) => ({
            name,
            pricePence,
          })),
        })),
      })
      return {
        url: `/checkout/demo${payOnDoor ? "/complete" : ""}?order=${order}`,
      }
    }
    const items = new Map<
      string,
      (typeof tickets)[number] & { quantity: number }
    >()
    for (const ticket of tickets) {
      const quantity = items.get(ticket.productId)?.quantity ?? 0
      const undiscounted = available.get(ticket.productId) ?? ticket
      items.set(ticket.productId, {
        ...ticket,
        pricePence: undiscounted.pricePence,
        quantity: quantity + 1,
      })
    }

    const store = getStore()
    await store.deleteAbandonedOrders()

    const sessionUser = await getSessionUser()
    const userId = sessionUser && (await store.syncUser(sessionUser)).id

    const id = randomUUID()
    const total = totalPence(tickets)
    await store.createOrder({
      id,
      email,
      userId,
      status: payOnDoor ? "pay_on_door" : "pending",
      totalPence: total,
      attendees,
    })
    if (payOnDoor) return { url: `/checkout/complete?order=${id}` }
    try {
      const { paypalOrderId, approveUrl } = await getPayPal().createOrder({
        id,
        totalPence: total,
        items: [...items.values()],
      })
      await store.setPayPalOrder(id, paypalOrderId, approveUrl)
      return { url: approveUrl }
    } catch (error) {
      await store.deleteOrder(id)
      throw error
    }
  } catch (error) {
    console.error("Checkout failed:", error)
    return {
      error: payOnDoor
        ? "We couldn't place your order. Please try again."
        : "We couldn't start your payment. You haven't been charged, so please try again.",
    }
  }
}

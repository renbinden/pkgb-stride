"use server"

import { z } from "zod"

import { getSessionUser } from "@/lib/auth0"
import { getTickets } from "@/lib/catalogue"
import { getStore, type StaffOrder } from "@/lib/db"
import { sendTickets } from "@/lib/email/send-tickets"
import { getPayPal } from "@/lib/paypal"
import { applyPayment } from "@/lib/paypal/apply-payment"
import type { Permission } from "@/lib/permissions"
import {
  pruneTournaments,
  validateAnswers,
  type Answers,
} from "@/lib/registration"
import {
  boughtTickets,
  formatPrice,
  applyAllDaysSpectatorPrice,
  ticketConfig,
  validSelection,
} from "@/lib/tickets"

export type FixResult = { ok: boolean; message: string }

type Fix = FixResult & {
  /** What to record in the order's history, if anything changed. */
  log?: string
}

const failed = (message: string): Fix => ({ ok: false, message })

async function fix(
  permission: Permission,
  orderId: string,
  run: (order: StaffOrder, permissions: Permission[]) => Promise<Fix>
): Promise<FixResult> {
  const user = await getSessionUser()
  if (!user?.permissions.includes(permission)) {
    return failed("You don't have permission to do that. Try logging in again.")
  }
  const store = getStore()
  const order = await store.getStaffOrder(String(orderId))
  if (!order) return failed("That order no longer exists.")

  const { log, ok, message } = await run(order, user.permissions)
  if (log) {
    const staffId = (await store.syncUser(user)).id
    await store.logStaffAction({ orderId: order.id, staffId, action: log })
  }
  return { ok, message }
}

/** Emails the tickets if the order's paid, and describes what happened. */
async function emailTickets(
  orderId: string,
  done: string,
  again = false
): Promise<FixResult> {
  const order = await getStore().getOrder(orderId)
  if (order?.status !== "paid") return { ok: true, message: done }
  if (order.attendees.every(({ transferred }) => transferred)) {
    return {
      ok: true,
      message: `${done} Nothing was emailed, as every ticket has been transferred.`,
    }
  }
  if (order.emailSentAt && !again) return { ok: true, message: done }
  try {
    await sendTickets(order, { again })
    return { ok: true, message: `${done} Tickets emailed to ${order.email}.` }
  } catch (error) {
    console.error(`Couldn't email tickets for order ${orderId}:`, error)
    return failed(`${done} But the tickets couldn't be emailed.`)
  }
}

export async function changeEmail(orderId: string, form: FormData) {
  return fix("manage-orders", orderId, async (order) => {
    const parsed = z
      .email()
      .max(254)
      .safeParse(String(form.get("email")).trim())
    if (!parsed.success) return failed("Enter a valid email address.")
    const email = parsed.data
    if (email.toLowerCase() === order.email.toLowerCase()) {
      return failed("That's already the order's email address.")
    }
    if (!(await getStore().changeOrderEmail(order.id, email))) {
      return failed("A cancelled order can't be changed.")
    }
    return {
      ...(await emailTickets(order.id, "Email address changed.")),
      log: `Changed the email from ${order.email} to ${email}`,
    }
  })
}

export async function resendTickets(orderId: string) {
  return fix("manage-orders", orderId, async (order) => {
    if (order.status !== "paid") return failed("This order isn't paid.")
    const result = await emailTickets(order.id, "Done.", true)
    return {
      ...result,
      log: result.ok ? `Emailed the tickets to ${order.email}` : undefined,
    }
  })
}

export async function recheckPayment(orderId: string) {
  return fix("mark-paid", orderId, async (order) => {
    if (
      !order.payPalOrderId ||
      order.status === "paid" ||
      order.status === "cancelled"
    ) {
      return failed("There's no unfinished PayPal payment to check.")
    }
    let payment
    try {
      payment = await getPayPal().getOrder(order.payPalOrderId)
    } catch (error) {
      console.error(`Couldn't recheck order ${order.id}:`, error)
      return failed("We couldn't reach PayPal. Try again in a moment.")
    }
    await applyPayment(order, payment)
    const log = `Rechecked with PayPal: ${payment.status.replace("_", " ")}`
    const updated = await getStore().getOrder(order.id)
    switch (updated?.status) {
      case "paid":
        return {
          ...(await emailTickets(order.id, "PayPal has the payment.")),
          log,
        }
      case "payment_pending":
        return { ok: true, message: "PayPal is still processing it.", log }
      case "review":
        return {
          ...failed(
            `The payment doesn't match. PayPal has ${
              payment.amountPence === undefined
                ? "an unknown amount"
                : `${payment.currency} ${(payment.amountPence / 100).toFixed(2)}`
            }, and the order is ${formatPrice(order.totalPence)}.`
          ),
          log,
        }
      default:
        return {
          ...failed(
            "PayPal has no completed payment. They haven't been charged."
          ),
          log,
        }
    }
  })
}

export async function acceptPayment(orderId: string) {
  return fix("mark-paid", orderId, async (order) => {
    if (order.status !== "review") {
      return failed("This payment doesn't need accepting.")
    }
    await getStore().setStatus(order.id, "paid")
    return {
      ...(await emailTickets(order.id, "Payment accepted.")),
      log: "Accepted a payment that didn't match",
    }
  })
}

export async function undoMarkPaid(orderId: string) {
  return fix("mark-paid", orderId, async (order) => {
    if (!(await getStore().undoMarkPaid(order.id))) {
      return failed(
        "Only orders marked as paid by staff can be undone, and not once tickets are transferred or checked in."
      )
    }
    return {
      ok: true,
      message: "The order is unpaid again.",
      log: "Undid marking as paid",
    }
  })
}

export async function cancelOrder(orderId: string) {
  return fix("cancel-orders", orderId, async (order) => {
    if (!(await getStore().cancelOrder(order.id))) {
      return failed("This order can't be cancelled.")
    }
    return {
      ok: true,
      message: order.payPalOrderId
        ? "Order cancelled. Refund it in PayPal if you haven't already."
        : "Order cancelled.",
      log: "Cancelled the order",
    }
  })
}

export async function restoreOrder(orderId: string) {
  return fix("cancel-orders", orderId, async (order) => {
    if (!(await getStore().restoreOrder(order.id))) {
      return failed("This order isn't cancelled.")
    }
    return {
      ok: true,
      message: "Order restored. Its tickets work again.",
      log: "Restored the order",
    }
  })
}

export async function changeTicket(
  orderId: string,
  code: string,
  form: FormData
) {
  return fix("manage-orders", orderId, async (order) => {
    if (order.status !== "paid" && order.status !== "pay_on_door") {
      return failed("This order's tickets can't be changed.")
    }
    const attendee = order.attendees.find(({ tickets }) =>
      tickets.some((ticket) => ticket.code === code)
    )
    const old = attendee?.tickets.find((ticket) => ticket.code === code)
    if (!attendee || !old) return failed("That ticket isn't on this order.")
    if (old.checkedInAt) {
      return failed("That ticket is checked in. Undo the check-in first.")
    }
    const ticket = (await getTickets()).find(
      ({ id }) => id === form.get("ticket")
    )
    if (!ticket || ticket.id === old.productId) {
      return failed("Choose a different ticket.")
    }
    if (order.status === "paid" && ticket.pricePence !== old.pricePence) {
      return failed("A paid ticket can only change to one of the same price.")
    }
    const tickets = boughtTickets(
      attendee.tickets.map((other) =>
        other.code === code
          ? { productId: ticket.id, name: ticket.name }
          : other
      )
    )
    if (!validSelection(tickets)) {
      return failed(`${attendee.badgeName} already has a ticket for that day.`)
    }

    const repricedByCode = new Map<string, number>()
    const alreadyPaid = order.status === "paid"
    if (!alreadyPaid) {
      const priced = applyAllDaysSpectatorPrice(
        attendee.tickets.flatMap((other) => {
          const id = other.code === code ? ticket.id : other.productId
          const config = ticketConfig[id]
          return config ? [{ ...config, code: other.code }] : []
        })
      )
      for (const other of priced) {
        repricedByCode.set(other.code, other.pricePence)
      }
    }
    const pricePence = repricedByCode.get(code) ?? ticket.pricePence
    repricedByCode.delete(code)

    const store = getStore()
    const changed = await store.changeTicket(
      code,
      { productId: ticket.id, name: ticket.name, pricePence },
      repricedByCode
    )
    if (!changed) return failed("That ticket can't be changed.")
    const answers = pruneTournaments(tickets, attendee.answers)
    await store.setAnswers(attendee.id, answers)
    const incomplete = !validateAnswers(tickets, answers)
    return {
      ok: !incomplete,
      message: `Changed to ${ticket.name}. The barcode stays the same.${
        incomplete
          ? ` ${attendee.badgeName} now needs new answers, such as their tournaments.`
          : ""
      }`,
      log: `Changed ${attendee.badgeName}'s ticket from ${old.name} to ${ticket.name}`,
    }
  })
}

const answersSchema = z.record(
  z.string().max(50),
  z.union([z.string().max(2000), z.array(z.string().max(50)).max(20)])
)

export async function editAnswers(
  orderId: string,
  attendeeId: string,
  input: Answers
): Promise<{ error?: string }> {
  const result = await fix(
    "manage-orders",
    orderId,
    async (order, permissions) => {
      const attendee = order.attendees.find(({ id }) => id === attendeeId)
      const parsed = answersSchema.safeParse(input)
      if (!attendee || !parsed.success) return failed("Those aren't valid.")

      const merged = { ...parsed.data }
      // They weren't shown it, so a blank doesn't mean it should be removed
      if (
        !permissions.includes("view-accessibility") &&
        !merged.accessibility &&
        attendee.answers.accessibility
      ) {
        merged.accessibility = attendee.answers.accessibility
      }
      const answers = validateAnswers(boughtTickets(attendee.tickets), merged)
      if (!answers) return failed("Some questions still need a valid answer.")
      if (!(await getStore().setAnswers(attendee.id, answers))) {
        return failed("Those answers can't be changed.")
      }
      return {
        ok: true,
        message: "Answers saved.",
        log: `Edited ${attendee.badgeName}'s answers`,
      }
    }
  )
  return result.ok ? {} : { error: result.message }
}

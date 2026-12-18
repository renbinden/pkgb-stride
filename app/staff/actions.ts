"use server"

import { z } from "zod"

import { getSessionUser } from "@/lib/auth0"
import { getStore, type DeskPerson } from "@/lib/db"
import { sendTickets } from "@/lib/email/send-tickets"
import { sendTransfer } from "@/lib/email/send-transfer"
import type { Permission } from "@/lib/permissions"
import { formatPrice, isForToday } from "@/lib/tickets"

export type DeskResult = {
  ok: boolean
  message: string
  people: DeskPerson[]
}

const MAX_QUERY_LENGTH = 254

async function staffId(permission: Permission) {
  const user = await getSessionUser()
  if (!user?.permissions.includes(permission)) return null
  return (await getStore().syncUser(user)).id
}

const notAllowed: DeskResult = {
  ok: false,
  message: "You don't have permission to do that. Try logging in again.",
  people: [],
}

/** Accepts codes typed without the hyphen. */
function parseCode(query: string) {
  const match = /^S27-?([2-9A-HJ-NP-Z]{10})$/.exec(query.toUpperCase())
  return match && `S27-${match[1]}`
}

/** Checks in a scanned ticket code, or searches for anything else. */
export async function scan(input: string): Promise<DeskResult> {
  const staff = await staffId("check-in")
  if (!staff) return notAllowed
  const query = String(input).trim().slice(0, MAX_QUERY_LENGTH)
  if (!query) return { ok: false, message: "Nothing was entered.", people: [] }

  const code = parseCode(query)
  if (code) return checkInCode(code, staff, false)

  const people = await getStore().searchAttendees(query)
  return {
    ok: people.length > 0,
    message:
      people.length === 0
        ? `No ticket or person found for “${query}”.`
        : `${people.length} ${people.length === 1 ? "person" : "people"} found for “${query}”.`,
    people,
  }
}

async function checkInCode(
  code: string,
  staff: string,
  anyDay: boolean
): Promise<DeskResult> {
  const store = getStore()
  const people = await store.searchAttendees(code)
  const ticket = people
    .flatMap(({ tickets }) => tickets)
    .find((t) => t.code === code)
  if (!ticket && people.length > 0) {
    const { badgeName, transferredTo, buyerEmail } = people[0]
    return {
      ok: false,
      message: `Old barcode: this ticket now belongs to ${badgeName} (${transferredTo ?? buyerEmail}). Ask for the new one.`,
      people,
    }
  }
  if (!ticket) {
    const [order] = await store.searchOrders(code)
    const reason = order?.status === "cancelled" ? "Cancelled" : "Unknown"
    return { ok: false, message: `${reason} ticket: ${code}`, people: [] }
  }
  const [{ badgeName, paid, orderId }] = people
  const warn = (message: string) => ({ ok: false, message, people })

  if (!paid) return warn(`Not paid: ${badgeName}, ${ticket.name}`)
  if (ticket.checkedInAt) {
    return warn(`Already checked in: ${badgeName}, ${ticket.name}`)
  }
  if (!anyDay && !isForToday(ticket.productId)) {
    return warn(`Not for today: ${badgeName}, ${ticket.name}`)
  }
  const checkedIn = await store.checkInTicket(code, staff)
  if (checkedIn) {
    await store.logStaffAction({
      orderId,
      staffId: staff,
      action: `Checked in ${badgeName}, ${ticket.name}`,
    })
  }
  const updated = await store.searchAttendees(code)
  return {
    ok: checkedIn,
    message: `${checkedIn ? "Checked in" : "Already checked in"}: ${badgeName}, ${ticket.name}`,
    people: updated,
  }
}

/** For staff to let someone in on a different day from their ticket. */
export async function checkInAnyDay(code: string): Promise<DeskResult> {
  const staff = await staffId("check-in")
  return staff ? checkInCode(String(code), staff, true) : notAllowed
}

export async function undoCheckIn(code: string): Promise<DeskResult> {
  const staff = await staffId("check-in")
  if (!staff) return notAllowed
  const store = getStore()
  const undone = await store.undoCheckIn(String(code))
  const people = await store.searchAttendees(String(code))
  if (undone && people[0]) {
    await store.logStaffAction({
      orderId: people[0].orderId,
      staffId: staff,
      action: `Undid check-in of ${code}`,
    })
  }
  return {
    ok: undone,
    message: undone ? `Check-in undone: ${code}` : `${code} wasn't checked in.`,
    people,
  }
}

/** Also resends the tickets of an order whose email failed. */
export async function markPaid(orderId: string): Promise<DeskResult> {
  const staff = await staffId("mark-paid")
  if (!staff) return notAllowed
  const store = getStore()
  const id = String(orderId)
  const before = await store.getOrder(id)
  if (!before || !["pay_on_door", "paid"].includes(before.status)) {
    return {
      ok: false,
      message: "That order can't be marked paid.",
      people: [],
    }
  }
  if (await store.markOrderPaid(id, staff)) {
    await store.logStaffAction({
      orderId: id,
      staffId: staff,
      action: `Marked as paid (${formatPrice(before.totalPence)})`,
    })
  }

  let emailed = true
  try {
    const order = await store.getOrder(id)
    if (order) await sendTickets(order)
  } catch (error) {
    console.error(`Couldn't email tickets for order ${id}:`, error)
    emailed = false
  }
  return {
    ok: emailed,
    message: emailed
      ? `Paid, and tickets emailed to ${before.email}.`
      : "Paid, but the tickets couldn't be emailed. You can still check people in.",
    people: await store.searchAttendees(id),
  }
}

/** Fixes a transfer to the wrong person. A null email returns the tickets. */
export async function correctTransfer(
  attendeeId: string,
  orderId: string,
  newEmail: string | null
): Promise<DeskResult> {
  const staff = await staffId("correct-transfers")
  if (!staff) return notAllowed
  const store = getStore()
  const person = (await store.searchAttendees(String(orderId))).find(
    ({ id }) => id === attendeeId
  )
  if (!person?.transferredTo) {
    return {
      ok: false,
      message: "Those tickets haven't been transferred.",
      people: person ? [person] : [],
    }
  }
  const warn = (message: string) => ({ ok: false, message, people: [person] })

  let email: string | null = null
  if (newEmail !== null) {
    const parsed = z.email().max(254).safeParse(newEmail.trim().toLowerCase())
    if (!parsed.success) return warn("Enter a valid email address.")
    email = parsed.data
  }
  if (email === person.transferredTo.toLowerCase()) {
    return warn(`The tickets already belong to ${email}.`)
  }
  if (email === person.buyerEmail.toLowerCase()) email = null

  const corrected = await store.correctTransfer({
    attendeeId: person.id,
    email,
    staffId: staff,
  })
  if (!corrected) return warn("Those tickets haven't been transferred.")

  const to = email ?? person.buyerEmail
  await store.logStaffAction({
    orderId: person.orderId,
    staffId: staff,
    action: `Moved ${person.badgeName}'s tickets from ${person.transferredTo} to ${to}`,
  })
  let emailed = true
  try {
    await sendTransfer({
      attendeeId: person.id,
      from: email ? person.buyerEmail : null,
      to,
    })
  } catch (error) {
    console.error("Couldn't email about a corrected transfer:", error)
    emailed = false
  }
  const message = email
    ? `Tickets moved to ${to}.`
    : `Tickets returned to ${to}.`
  return {
    ok: emailed,
    message: emailed
      ? `${message} We've emailed them.`
      : `${message} We couldn't email them, so please let them know.`,
    people: (await store.searchAttendees(person.orderId)).filter(
      ({ id }) => id === person.id
    ),
  }
}

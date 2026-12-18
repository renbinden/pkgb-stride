import type { StaffOrder } from "@/lib/db"
import { validateAnswers } from "@/lib/registration"
import { boughtTickets } from "@/lib/tickets"

/** What looks wrong with an order, and what staff can do about it. */
export function orderProblems(order: StaffOrder): string[] {
  const problems: string[] = []

  switch (order.status) {
    case "pending":
      problems.push(
        "Never paid. The buyer didn't finish paying with PayPal. It's deleted after 7 days. If they say they paid, recheck with PayPal."
      )
      break
    case "capturing":
      problems.push(
        "The payment was interrupted, so we don't know if it worked. Recheck with PayPal."
      )
      break
    case "payment_pending":
      problems.push(
        "PayPal is still processing the payment. Recheck with PayPal to see if it's finished."
      )
      break
    case "review":
      problems.push(
        "The payment didn't match the order. Compare it in PayPal, then accept it, or refund it there and cancel the order."
      )
      break
    case "cancelled":
      return ["This order is cancelled, so its tickets don't work."]
  }

  if (order.status === "paid" || order.status === "pay_on_door") {
    if (
      order.status === "paid" &&
      !order.emailSentAt &&
      order.attendees.some(({ transferredTo }) => !transferredTo)
    ) {
      problems.push("The tickets haven't been emailed. Email them again.")
    }
    if (order.buyerAccount === "unverified") {
      problems.push(
        `${order.email} has an account, but hasn't verified the email address, so the order doesn't show in it. Ask them to verify it and log in again.`
      )
    }
    for (const attendee of order.attendees) {
      const { badgeName, transferredTo, holderAccount, tickets } = attendee
      if (transferredTo && holderAccount === "none") {
        problems.push(
          `${badgeName}: ${transferredTo} hasn't made an account yet, so can't see these tickets. Check the address for typos.`
        )
      }
      if (transferredTo && holderAccount === "unverified") {
        problems.push(
          `${badgeName}: ${transferredTo} has an account, but hasn't verified the email address, so can't see these tickets.`
        )
      }
      if (!validateAnswers(boughtTickets(tickets), attendee.answers)) {
        problems.push(
          `${badgeName}: some answers are missing for their tickets, such as their tournaments. Edit their answers.`
        )
      }
    }
  }
  return problems
}

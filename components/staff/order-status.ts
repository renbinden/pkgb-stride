import type { OrderStatus } from "@/lib/db"

export const statusLabels: Record<OrderStatus, string> = {
  pending: "Never paid",
  capturing: "Payment interrupted",
  payment_pending: "Payment processing",
  paid: "Paid",
  review: "Payment needs checking",
  pay_on_door: "Paying on the door",
  cancelled: "Cancelled",
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
})

export function formatDate(date: Date) {
  return dateFormat.format(date)
}

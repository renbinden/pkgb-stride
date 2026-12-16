import "server-only"

import type { Response } from "@/lib/db"
import { answerFields } from "@/lib/registration"

export function responseTable(responses: Response[]) {
  const fields = answerFields()
  const header = [
    "Order",
    "Payment",
    "Ticket codes",
    "Tickets",
    "Buyer email",
    "Transferred to",
    ...fields.map(({ title }) => title),
  ]
  const rows = responses.map((response) => [
    response.orderId,
    response.paid ? "Paid" : "Unpaid",
    response.tickets.map(({ code }) => code).join("; "),
    response.tickets.map(({ name }) => name).join("; "),
    response.buyerEmail,
    response.transferredTo ?? "",
    ...fields.map(({ id }) => {
      const answer = response.answers[id] ?? ""
      return Array.isArray(answer) ? answer.join("; ") : answer
    }),
  ])
  return { header, rows }
}

function csvCell(value: string) {
  // Spreadsheets run cells starting with these as formulas, and answers are
  // written by the public
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function toCsv({ header, rows }: ReturnType<typeof responseTable>) {
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")
}

import "server-only"

import type { Response } from "@/lib/db"
import type { Permission } from "@/lib/permissions"
import { answerFields, dayNames, tournaments } from "@/lib/registration"
import { ticketConfig } from "@/lib/tickets"

export type ResponseFilter = { day?: string; tournament?: string }

/** Ignores anything that isn't a real day or tournament. */
export function parseFilter(
  params: Record<string, string | string[] | undefined>
): ResponseFilter {
  return {
    day: Object.keys(dayNames).find((day) => day === params.day),
    tournament: tournaments.find(({ id }) => id === params.tournament)?.id,
  }
}

export function filterResponses(
  responses: Response[],
  { day, tournament }: ResponseFilter
) {
  return responses.filter(
    ({ tickets, answers }) =>
      (!day ||
        tickets.some(({ productId }) =>
          ticketConfig[productId]?.days.some((d) => d === day)
        )) &&
      (!tournament || (answers.tournaments ?? []).includes(tournament))
  )
}

export function responseTable(
  responses: Response[],
  permissions: Permission[]
) {
  const fields = answerFields().filter(
    ({ id }) =>
      id !== "accessibility" || permissions.includes("view-accessibility")
  )
  const header = [
    "Order",
    "Payment",
    "Ticket codes",
    "Tickets",
    "Buyer email",
    "Transferred to",
    "Checked in",
    ...fields.map(({ title }) => title),
  ]
  const rows = responses.map((response) => [
    response.orderId,
    response.paid ? "Paid" : "Unpaid",
    response.tickets.map(({ code }) => code).join("; "),
    response.tickets.map(({ name }) => name).join("; "),
    response.buyerEmail,
    response.transferredTo ?? "",
    response.tickets
      .filter(({ checkedInAt }) => checkedInAt)
      .map(({ name }) => name)
      .join("; "),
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

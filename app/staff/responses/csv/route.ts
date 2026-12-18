import { getSessionUser } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import {
  filterResponses,
  parseFilter,
  responseTable,
  toCsv,
} from "@/lib/responses"

export async function GET(request: Request) {
  const user = await getSessionUser()
  if (!user?.permissions.includes("export-signups"))
    return new Response("Not found", { status: 404 })

  const filter = parseFilter(
    Object.fromEntries(new URL(request.url).searchParams)
  )
  const responses = filterResponses(await getStore().listResponses(), filter)
  const csv = toCsv(responseTable(responses, user.permissions))
  const date = new Date().toISOString().slice(0, 10)
  const filename = `${["stride-signups", filter.day, filter.tournament, date].filter(Boolean).join("-")}.csv`
  // The BOM makes Excel read the file as UTF-8
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  })
}

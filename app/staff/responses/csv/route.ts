import { getSessionUser } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { responseTable, toCsv } from "@/lib/responses"

export async function GET() {
  const user = await getSessionUser()
  if (!user?.isStaff) return new Response("Not found", { status: 404 })

  const csv = toCsv(responseTable(await getStore().listPaidResponses()))
  const date = new Date().toISOString().slice(0, 10)
  // The BOM makes Excel read the file as UTF-8
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="stride-responses-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  })
}

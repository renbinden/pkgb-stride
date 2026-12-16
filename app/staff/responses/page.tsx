import type { Metadata } from "next"

import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { buttonVariants } from "@/components/ui/button"
import { requireStaff } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { responseTable } from "@/lib/responses"

export const metadata: Metadata = {
  title: "Responses | Stride 2027",
  robots: { index: false },
}

export default async function ResponsesPage() {
  await requireStaff("/staff/responses")
  const responses = await getStore().listResponses()
  const unpaid = responses.filter(({ paid }) => !paid).length
  const { header, rows } = responseTable(responses)

  return (
    <CheckoutShell title="Responses" wide>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          {responses.length} {responses.length === 1 ? "person" : "people"}
          {unpaid > 0 && `, ${unpaid} unpaid`}
        </p>
        <a href="/staff/responses/csv" className={buttonVariants()}>
          Export CSV
        </a>
      </div>
      <div className="overflow-x-auto">
        <table className="text-left text-sm">
          <thead>
            <tr>
              {header.map((title) => (
                <th
                  key={title}
                  className="min-w-40 border-b p-2 align-bottom font-semibold"
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b align-top">
                {row.map((cell, column) => (
                  <td
                    key={column}
                    className="p-2 break-words whitespace-pre-wrap"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CheckoutShell>
  )
}

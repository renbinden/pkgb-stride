import type { Metadata } from "next"

import { StaffNav } from "@/components/staff/staff-nav"
import { CheckoutShell } from "@/components/tickets/checkout-shell"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { requirePermission } from "@/lib/auth0"
import { getStore } from "@/lib/db"
import { dayNames, tournaments } from "@/lib/registration"
import { filterResponses, parseFilter, responseTable } from "@/lib/responses"

export const metadata: Metadata = {
  title: "Signups | Stride 2027",
  robots: { index: false },
}

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string
  name: string
  value?: string
  options: { value: string; label: string }[]
}) {
  const items = [{ value: "", label: "All" }, ...options]
  const id = `filter-${name}`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{label}</label>
      <Select
        // Remounted so it follows the address when the filter is cleared
        key={value}
        name={name}
        items={items}
        defaultValue={value ?? ""}
      >
        <SelectTrigger id={id} className="w-full min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export default async function ResponsesPage({
  searchParams,
}: PageProps<"/staff/responses">) {
  const { permissions } = await requirePermission(
    "view-signups",
    "/staff/responses"
  )
  const filter = parseFilter(await searchParams)
  const responses = filterResponses(await getStore().listResponses(), filter)
  const unpaid = responses.filter(({ paid }) => !paid).length
  const { header, rows } = responseTable(responses, permissions)
  const orderPage = permissions.includes("manage-orders")
    ? "/staff/orders/"
    : permissions.includes("check-in") && "/staff/check-in?order="
  const query = new URLSearchParams(
    Object.entries(filter).filter(([, value]) => value) as [string, string][]
  )

  return (
    <CheckoutShell title="Signups" wide>
      <StaffNav permissions={permissions} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <form className="flex flex-wrap items-end gap-3">
          <FilterSelect
            label="Day"
            name="day"
            value={filter.day}
            options={Object.entries(dayNames).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <FilterSelect
            label="Tournament"
            name="tournament"
            value={filter.tournament}
            options={tournaments.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
          />
          <Button type="submit" variant="outline">
            Filter
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {permissions.includes("export-signups") && (
            <a
              href={`/staff/responses/csv?${query}`}
              className={buttonVariants()}
            >
              Export CSV
            </a>
          )}
        </div>
      </div>
      <p>
        {responses.length} {responses.length === 1 ? "person" : "people"}
        {unpaid > 0 && `, ${unpaid} unpaid`}
      </p>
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
                    {column === 0 && orderPage ? (
                      <a
                        href={orderPage + cell}
                        className="underline underline-offset-4"
                      >
                        {cell}
                      </a>
                    ) : (
                      cell
                    )}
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

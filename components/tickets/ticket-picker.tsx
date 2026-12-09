"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { saveBasket, type Basket } from "@/components/tickets/basket"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  formatPrice,
  MAX_PEOPLE,
  ticketsClash,
  totalPence,
  type Ticket,
} from "@/lib/tickets"

export function TicketPicker({ tickets }: { tickets: Ticket[] }) {
  const router = useRouter()
  const [people, setPeople] = useState<{ key: number; ids: string[] }[]>([
    { key: 0, ids: [] },
  ])

  const find = (ids: string[]) => tickets.filter(({ id }) => ids.includes(id))
  const total = totalPence(people.flatMap(({ ids }) => find(ids)))
  const ready = people.every(({ ids }) => ids.length > 0)

  function toggle(key: number, id: string) {
    setPeople((current) =>
      current.map((person) =>
        person.key !== key
          ? person
          : {
              key,
              ids: person.ids.includes(id)
                ? person.ids.filter((other) => other !== id)
                : [...person.ids, id],
            }
      )
    )
  }

  function checkout() {
    const basket: Basket = people.map(({ ids }) => ids)
    saveBasket(basket)
    router.push("/checkout")
  }

  return (
    <div className="flex flex-col gap-6">
      {people.map(({ key, ids }, index) => (
        <fieldset key={key} className="min-w-0">
          <legend className="sr-only">Tickets for person {index + 1}</legend>
          {people.length > 1 && (
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold" aria-hidden="true">
                Person {index + 1}
              </span>
              <Button
                variant="ghost"
                size="xs"
                aria-label={`Remove person ${index + 1}`}
                onClick={() =>
                  setPeople(people.filter((person) => person.key !== key))
                }
              >
                Remove
              </Button>
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {tickets.map((ticket) => {
              const checked = ids.includes(ticket.id)
              const clash = find(ids).some((t) => ticketsClash(t, ticket))
              return (
                <label
                  key={ticket.id}
                  className="flex cursor-pointer gap-3 border border-input p-3 hover:bg-muted/50 has-checked:border-foreground has-checked:bg-muted/50 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={checked}
                    disabled={clash && !checked}
                    onCheckedChange={() => toggle(key, ticket.id)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2 font-semibold">
                      <span>{ticket.name}</span>
                      <span>{formatPrice(ticket.pricePence)}</span>
                    </span>
                    <span className="block text-muted-foreground">
                      {ticket.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      <p className="text-muted-foreground">
        Each person can have one ticket per day.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
        <p className="text-base font-semibold" aria-live="polite">
          Total: {formatPrice(total)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={people.length >= MAX_PEOPLE}
            onClick={() =>
              setPeople([
                ...people,
                { key: Math.max(...people.map((p) => p.key)) + 1, ids: [] },
              ])
            }
          >
            Add person
          </Button>
          <Button disabled={!ready} onClick={checkout}>
            Checkout
          </Button>
        </div>
      </div>
    </div>
  )
}

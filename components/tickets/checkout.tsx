"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { startCheckout, type CheckoutInput } from "@/app/checkout/actions"
import { parseBasket, useStoredBasket } from "@/components/tickets/basket"
import { PersonQuestionnaire } from "@/components/tickets/person-questionnaire"
import { RequiredMark } from "@/components/tickets/required-mark"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { REQUIRED_NOTE, type Answers } from "@/lib/registration"
import {
  formatPrice,
  MAX_PEOPLE,
  applyAllDaysSpectatorPrice,
  totalPence,
  validSelection,
  type Ticket,
} from "@/lib/tickets"

export function Checkout({
  tickets,
  defaultEmail = "",
  profile = {},
}: {
  tickets: Ticket[]
  defaultEmail?: string
  profile?: Answers
}) {
  const stored = useStoredBasket()
  if (stored === null) return <p>Loading…</p>

  const people = parseBasket(stored).map((ids) =>
    applyAllDaysSpectatorPrice(tickets.filter(({ id }) => ids.includes(id)))
  )
  if (
    people.length === 0 ||
    people.length > MAX_PEOPLE ||
    !people.every(validSelection)
  ) {
    return (
      <>
        <p>You haven&apos;t chosen any tickets yet.</p>
        <Link
          href="/#tickets"
          className={buttonVariants({ className: "self-start" })}
        >
          Choose tickets
        </Link>
      </>
    )
  }
  return (
    <CheckoutSteps
      people={people}
      defaultEmail={defaultEmail}
      profile={profile}
    />
  )
}

// Steps: email address, then one per person, then review
function CheckoutSteps({
  people: initialPeople,
  defaultEmail,
  profile,
}: {
  people: Ticket[][]
  defaultEmail: string
  profile: Answers
}) {
  const [people] = useState(initialPeople)
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState(defaultEmail)
  const hasProfile = Object.keys(profile).length > 0
  // Which person the profile belongs to, or -1 if they're only buying for others
  const [self, setSelf] = useState(hasProfile ? 0 : -1)
  const [entered, setEntered] = useState<Answers[]>(() =>
    people.map(() => ({}))
  )
  const answers = entered.map((person, index) =>
    index === self ? { ...profile, ...person } : person
  )
  const [reviewed, setReviewed] = useState(false)
  const [agreedToRules, setAgreedToRules] = useState(false)
  const [rulesError, setRulesError] = useState(false)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState<CheckoutInput["payment"] | null>(
    null
  )
  const heading = useRef<HTMLHeadingElement>(null)
  const rulesCheckbox = useRef<HTMLElement>(null)
  const previousStep = useRef(step)
  const reviewStep = people.length + 1
  const playerCount = people.filter((tickets) =>
    tickets.some(({ kind }) => kind === "play")
  ).length

  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    // Coming back from PayPal with the browser's back button
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSubmitting(null)
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [])

  /** Once everything's been filled in, edits go straight back to the review. */
  function advance(next: number) {
    if (next === reviewStep) setReviewed(true)
    setStep(reviewed ? reviewStep : next)
  }

  function personName(index: number) {
    const name = answers[index]["badge-name"]
    return step === reviewStep && name ? String(name) : `Person ${index + 1}`
  }

  async function placeOrder(payment: CheckoutInput["payment"]) {
    if (!agreedToRules) {
      setRulesError(true)
      rulesCheckbox.current?.focus()
      return
    }
    setSubmitting(payment)
    setError("")
    try {
      const result = await startCheckout({
        email: email.trim(),
        agreedToRules,
        payment,
        people: people.map((tickets, index) => ({
          ticketIds: tickets.map(({ id }) => id),
          answers: answers[index],
        })),
      })
      if ("url" in result) {
        window.location.assign(result.url)
        return
      }
      setError(result.error)
    } catch {
      setError("Something went wrong. You haven't been charged.")
    }
    setSubmitting(null)
  }

  const selfItems = [
    ...people.map((tickets, index) => ({
      value: index,
      label: `Person ${index + 1}: ${tickets.map(({ name }) => name).join(", ")}`,
    })),
    { value: -1, label: "None, they're for other people" },
  ]

  let title = "Review your order"
  if (step === 0) title = "Where should we send your tickets?"
  else if (step < reviewStep) {
    title = `${personName(step - 1)}: ${people[step - 1].map(({ name }) => name).join(", ")}`
  }

  return (
    <>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-heading text-base font-semibold outline-none"
      >
        {title}
      </h2>

      <form
        hidden={step !== 0}
        className={step === 0 ? "flex flex-col gap-6" : undefined}
        onSubmit={(event) => {
          event.preventDefault()
          advance(1)
        }}
      >
        <p className="text-muted-foreground">{REQUIRED_NOTE}</p>
        <label className="flex flex-col gap-2">
          <span>
            Email address
            <RequiredMark />
          </span>
          <input
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className="h-11 border-b border-input bg-transparent text-base outline-none focus-visible:border-ring"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {hasProfile && (
          <div className="flex flex-col gap-2">
            <label htmlFor="own-tickets">Which tickets are yours?</label>
            <span id="own-tickets-help" className="text-muted-foreground">
              We&apos;ll use your profile so you don&apos;t have to answer
              everything again.
            </span>
            <Select
              items={selfItems}
              value={self}
              onValueChange={(value) => {
                if (value !== null) setSelf(value)
              }}
            >
              <SelectTrigger
                id="own-tickets"
                aria-describedby="own-tickets-help"
                className="w-full text-base"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {selfItems.map(({ value, label }) => (
                  <SelectItem
                    key={value}
                    value={value}
                    className="*:whitespace-normal"
                  >
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <Button type="submit" className="self-end">
          Continue
        </Button>
      </form>

      {/* Kept mounted so that going back doesn't lose progress */}
      {people.map((tickets, index) => (
        <div key={index} hidden={step !== index + 1}>
          <PersonQuestionnaire
            // Starts again when the profile starts or stops hiding questions
            key={String(index === self && !reviewed)}
            profile={index === self && !reviewed ? profile : undefined}
            tickets={tickets}
            answers={answers[index]}
            onAnswer={(id, answer) =>
              setEntered((current) =>
                current.map((person, i) =>
                  i === index ? { ...person, [id]: answer } : person
                )
              )
            }
            onDone={() => advance(index + 2)}
          >
            <Button
              variant="link"
              className="self-start px-0 text-muted-foreground"
              onClick={() => setStep(index)}
            >
              {index === 0 ? "Back to email" : `Back to person ${index}`}
            </Button>
          </PersonQuestionnaire>
        </div>
      ))}

      {step === reviewStep && (
        <>
          <p className="break-words">
            If you pay now, tickets will be emailed to {email}. If you pay on
            the door, you&apos;ll get an order reference to bring with you.
          </p>
          <ul className="flex flex-col gap-4">
            {people.map((tickets, index) => (
              <li key={index}>
                <div className="flex items-center justify-between gap-4">
                  <span className="min-w-0 font-semibold break-words">
                    {personName(index)}
                  </span>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={submitting !== null}
                    aria-label={`Edit ${personName(index)}`}
                    onClick={() => setStep(index + 1)}
                  >
                    Edit
                  </Button>
                </div>
                {tickets.map((ticket) => (
                  <p key={ticket.id} className="flex justify-between gap-4">
                    <span>{ticket.name}</span>
                    <span>{formatPrice(ticket.pricePence)}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t pt-4 text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(totalPence(people.flat()))}</span>
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Checkbox
                ref={rulesCheckbox}
                id="agree-to-rules"
                required
                disabled={submitting !== null}
                checked={agreedToRules}
                aria-invalid={rulesError}
                aria-describedby={rulesError ? "rules-error" : undefined}
                onCheckedChange={(checked) => {
                  setAgreedToRules(checked)
                  setRulesError(false)
                }}
              />
              <label htmlFor="agree-to-rules">
                {playerCount > 1
                  ? "All players included in this order have read and agree to the"
                  : "I have read and agree to the"}{" "}
                <a
                  href="/info#rules-general"
                  target="_blank"
                  rel="noopener"
                  className="underline underline-offset-4"
                >
                  rules
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </label>
            </div>
            {rulesError && (
              <p id="rules-error" role="alert" className="text-destructive">
                Agree to the rules to continue.
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              variant="outline"
              disabled={submitting !== null}
              onClick={() => setStep(0)}
            >
              Change email
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={submitting !== null}
                onClick={() => placeOrder("door")}
              >
                {submitting === "door" ? "Please wait…" : "Pay on the door"}
              </Button>
              <Button
                disabled={submitting !== null}
                onClick={() => placeOrder("paypal")}
              >
                {submitting === "paypal" ? "Please wait…" : "Pay with PayPal"}
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

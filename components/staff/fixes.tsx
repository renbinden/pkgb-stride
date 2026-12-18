"use client"

import { useRouter } from "next/navigation"
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { FixResult } from "@/app/staff/orders/actions"
import { CorrectTransfer } from "@/components/staff/correct-transfer"
import { ResultMessage } from "@/components/staff/result-message"
import { Button } from "@/components/ui/button"

type Run = (action: () => Promise<FixResult>) => Promise<void>

const FixContext = createContext<{ run: Run; pending: boolean }>({
  run: async () => {},
  pending: false,
})

/** Shows results here, as the control that was used often disappears. */
export function Fixes({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [result, setResult] = useState<FixResult | null>(null)
  const [pending, setPending] = useState(false)
  const message = useRef<HTMLDivElement>(null)

  const run: Run = async (action) => {
    setPending(true)
    try {
      const { ok, message } = await action()
      setResult({ ok, message })
    } catch {
      setResult({
        ok: false,
        message:
          "Something went wrong. Check the order below before trying again.",
      })
    }
    setPending(false)
    router.refresh()
    message.current?.scrollIntoView({ block: "center" })
  }

  return (
    <FixContext value={{ run, pending }}>
      <div ref={message} aria-live="assertive">
        {result && <ResultMessage {...result} />}
      </div>
      {children}
    </FixContext>
  )
}

export function FixButton({
  action,
  confirm,
  children,
}: {
  action: () => Promise<FixResult>
  confirm?: string
  children: ReactNode
}) {
  const { run, pending } = useContext(FixContext)
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm || window.confirm(confirm)) run(() => action())
      }}
    >
      {children}
    </Button>
  )
}

export function FixForm({
  action,
  confirm,
  label,
  children,
}: {
  action: (form: FormData) => Promise<FixResult>
  confirm?: string
  label: string
  children: ReactNode
}) {
  const { run, pending } = useContext(FixContext)
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        if (!confirm || window.confirm(confirm)) run(() => action(form))
      }}
    >
      {children}
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {label}
      </Button>
    </form>
  )
}

export function FixTransfer({
  from,
  buyerEmail,
  action,
}: {
  from: string
  buyerEmail: string
  action: (email: string | null) => Promise<FixResult>
}) {
  const { run, pending } = useContext(FixContext)
  return (
    <CorrectTransfer
      key={from}
      from={from}
      buyerEmail={buyerEmail}
      disabled={pending}
      onCorrect={(email) => run(() => action(email))}
    />
  )
}

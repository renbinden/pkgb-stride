import { CheckCircleIcon, WarningIcon } from "@phosphor-icons/react"
import { cn } from "cn"

export function ResultMessage({
  ok,
  message,
}: {
  ok: boolean
  message: string
}) {
  const Icon = ok ? CheckCircleIcon : WarningIcon
  return (
    <p
      className={cn(
        "flex items-center gap-3 border-2 p-4 text-lg font-semibold",
        ok
          ? "border-chart-1 text-chart-1"
          : "border-destructive text-destructive"
      )}
    >
      <Icon aria-hidden="true" className="size-7 shrink-0" />
      <span className="min-w-0 wrap-anywhere">{message}</span>
    </p>
  )
}

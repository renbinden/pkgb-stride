import { SignInIcon, SignOutIcon, UserIcon } from "@phosphor-icons/react"

import { buttonVariants } from "@/components/ui/button"
import type { Account } from "@/hooks/use-account"

const iconLinkStyle = buttonVariants({ variant: "outline", size: "icon" })

export function AccountLink({ state }: Pick<Account, "state">) {
  if (state === "loading" || state === "disabled") return null
  if (state === "logged-out") {
    return (
      <a
        href="/auth/login?returnTo=/account"
        className={buttonVariants({ variant: "outline" })}
      >
        <SignInIcon className="size-5" aria-hidden="true" />
        <span className="max-md:sr-only">Log in</span>
      </a>
    )
  }
  return (
    <>
      <a
        href="/account"
        aria-label="Account"
        title="Account"
        className={iconLinkStyle}
      >
        <UserIcon className="size-5" aria-hidden="true" />
      </a>
      <a
        href="/auth/logout"
        aria-label="Log out"
        title="Log out"
        className={iconLinkStyle}
      >
        <SignOutIcon className="size-5" aria-hidden="true" />
      </a>
    </>
  )
}

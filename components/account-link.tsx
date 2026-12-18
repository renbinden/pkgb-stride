"use client"

import { SignInIcon, UserIcon } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { buttonVariants } from "@/components/ui/button"

type State = "loading" | "disabled" | "logged-out" | "logged-in"

export function AccountLink() {
  const [state, setState] = useState<State>("loading")

  useEffect(() => {
    fetch("/auth/profile")
      .then((res) => {
        if (res.status === 200) setState("logged-in")
        else if (res.status === 204) setState("logged-out")
        else setState("disabled")
      })
      .catch(() => setState("disabled"))
  }, [])

  if (state === "loading" || state === "disabled") return null
  const loggedIn = state === "logged-in"
  const Icon = loggedIn ? UserIcon : SignInIcon
  return (
    <a
      href={loggedIn ? "/account" : "/auth/login?returnTo=/account"}
      className={buttonVariants({ variant: "outline" })}
    >
      <Icon className="size-5" aria-hidden="true" />
      <span className="max-md:sr-only">{loggedIn ? "Account" : "Log in"}</span>
    </a>
  )
}

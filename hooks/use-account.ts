"use client"

import { useEffect, useState } from "react"

import { permissionsFor, ROLES_CLAIM, type Permission } from "@/lib/permissions"

export type Account =
  | { state: "loading" | "disabled" | "logged-out" }
  | { state: "logged-in"; permissions: Permission[] }

async function fetchAccount(): Promise<Account> {
  const res = await fetch("/auth/profile")
  if (res.status === 204) return { state: "logged-out" }
  if (res.status !== 200) return { state: "disabled" }
  const user = await res.json()
  return {
    state: "logged-in",
    permissions: permissionsFor(user[ROLES_CLAIM] ?? []),
  }
}

export function useAccount(): Account {
  const [account, setAccount] = useState<Account>({ state: "loading" })

  useEffect(() => {
    fetchAccount()
      .then(setAccount)
      .catch(() => setAccount({ state: "disabled" }))
  }, [])

  return account
}

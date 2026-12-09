"use client"

import { useSyncExternalStore } from "react"

const KEY = "stride-basket"

/** Each person's ticket IDs. Form answers are deliberately never stored. */
export type Basket = string[][]

export function saveBasket(basket: Basket) {
  sessionStorage.setItem(KEY, JSON.stringify(basket))
}

export function clearBasket() {
  sessionStorage.removeItem(KEY)
}

export function parseBasket(value: string): Basket {
  try {
    const basket: unknown = JSON.parse(value)
    if (!Array.isArray(basket)) return []
    return basket.map((ids) =>
      Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : []
    )
  } catch {
    return []
  }
}

const subscribe = () => () => {}

/** The stored basket as JSON, or null while rendering on the server. */
export function useStoredBasket() {
  return useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(KEY) ?? "[]",
    () => null
  )
}

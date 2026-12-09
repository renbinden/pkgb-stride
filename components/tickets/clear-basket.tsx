"use client"

import { useEffect } from "react"

import { clearBasket } from "@/components/tickets/basket"

export function ClearBasket() {
  useEffect(clearBasket, [])
  return null
}

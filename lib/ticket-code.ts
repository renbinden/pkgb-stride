import "server-only"

import { randomBytes } from "node:crypto"

// 32 characters, so each byte maps evenly; leaves out 0, 1, I and O
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"

export function ticketCode() {
  const code = [...randomBytes(10)].map((byte) => CODE_ALPHABET[byte % 32])
  return `S27-${code.join("")}`
}

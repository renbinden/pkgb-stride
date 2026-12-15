import type { Metadata } from "next"
import { Geist_Mono, Outfit, Raleway } from "next/font/google"

import "./globals.css"
import { cn } from "@/lib/utils"
import React from "react"

const ralewayHeading = Raleway({
  subsets: ["latin"],
  variable: "--font-heading",
})

const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

const demo = process.env.PAYPAL_MODE === "demo"

export const metadata: Metadata = demo ? { robots: { index: false } } : {}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn(
        "dark antialiased scheme-dark",
        fontMono.variable,
        "font-sans",
        outfit.variable,
        ralewayHeading.variable
      )}
    >
      <body>
        {demo && (
          <p className="bg-accent-foreground px-4 py-1 text-center text-sm text-background">
            Demo site: tickets can&apos;t be bought here.
          </p>
        )}
        {children}
      </body>
    </html>
  )
}

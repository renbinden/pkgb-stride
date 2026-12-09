import { Geist_Mono, Outfit, Raleway } from "next/font/google"

import "./globals.css"
import { cn } from "@/lib/utils";
import React from "react"

const ralewayHeading = Raleway({subsets:['latin'],variable:'--font-heading'});

const outfit = Outfit({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn("dark scheme-dark antialiased", fontMono.variable, "font-sans", outfit.variable, ralewayHeading.variable)}
    >
      <body>
        {children}
      </body>
    </html>
  )
}

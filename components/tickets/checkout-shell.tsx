import { cn } from "cn"
import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function CheckoutShell({
  title,
  wide = false,
  children,
}: {
  title: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <>
      <Header>
        <div className="flex h-full items-center justify-center">
          <Link href="/">
            <Image
              src="/stride2027.png"
              alt="Stride home"
              width={410}
              height={112}
              className="h-auto w-40 md:w-102.5"
              loading="eager"
            />
          </Link>
        </div>
      </Header>
      <main className="p-4">
        <Card
          className={cn(
            "mr-auto ml-auto w-full",
            wide ? "max-w-none" : "max-w-2xl"
          )}
        >
          <CardHeader>
            <CardTitle>
              <h1>{title}</h1>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">{children}</CardContent>
        </Card>
      </main>
    </>
  )
}

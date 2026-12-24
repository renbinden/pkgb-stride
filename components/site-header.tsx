"use client"

import Image from "next/image"
import Link from "next/link"

import { AccountLink } from "@/components/account-link"
import { Header } from "@/components/header"
import { DesktopNav, MobileNav } from "@/components/main-nav"
import { useAccount } from "@/hooks/use-account"
import { staffPagesFor } from "@/lib/staff-pages"

export function SiteHeader() {
  const account = useAccount()
  const staffPages =
    account.state === "logged-in" ? staffPagesFor(account.permissions) : []

  return (
    <Header>
      <div className="flex h-full items-center px-2 lg:pr-4 lg:pl-0">
        <MobileNav staffPages={staffPages} />
        <Link href="/" className="m-4 min-w-0">
          <Image
            src="/stride2027.png"
            alt="Stride home"
            width={410}
            height={112}
            className="h-auto w-36 lg:w-56"
            loading="eager"
          />
        </Link>
        <DesktopNav staffPages={staffPages} />
        <div className="ml-auto flex shrink-0 gap-2 pl-2">
          <AccountLink state={account.state} />
        </div>
      </div>
    </Header>
  )
}

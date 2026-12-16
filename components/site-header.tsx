import Image from "next/image"
import Link from "next/link"

import { AccountLink } from "@/components/account-link"
import { Header } from "@/components/header"
import { DesktopNav, MobileNav } from "@/components/main-nav"

export function SiteHeader() {
  return (
    <Header>
      <div className="relative flex h-full flex-col items-center justify-center md:justify-start">
        <div className="flex justify-center md:p-2">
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
        <DesktopNav />
        <MobileNav />
        <div className="absolute top-1/2 right-2 -translate-y-1/2 md:top-2 md:translate-y-0">
          <AccountLink />
        </div>
      </div>
    </Header>
  )
}

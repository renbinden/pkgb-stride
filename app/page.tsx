import { Section } from "@/components/section"
import Image from "next/image"
import { Header } from "@/components/header"
import { DesktopNav, MobileNav } from "@/components/main-nav"

export default function Page() {
  return (
    <>
      <Header>
        <div className="relative flex h-full flex-col items-center justify-center md:justify-start">
          <div className="flex justify-center md:p-2">
            <Image
              src="/stride2027.png"
              alt="Stride logo"
              width={410}
              height={112}
              className="h-auto w-40 md:w-102.5"
              loading="eager"
            />
          </div>
          <DesktopNav />
          <MobileNav />
        </div>
      </Header>
      <Section
        background={<div className="absolute inset-0 -z-10 bg-background" />}
      >
        test
      </Section>
      <Section
        background={
          <div
            className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
            style={{ backgroundImage: 'url("/background1.png")' }}
          />
        }
      >
        test
      </Section>
    </>
  )
}
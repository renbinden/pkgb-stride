import {
  DiscordLogoIcon,
  EnvelopeSimpleIcon,
  TwitchLogoIcon,
} from "@phosphor-icons/react/dist/ssr"
import Image from "next/image"

import { buttonVariants } from "@/components/ui/button"

const footerLinks = [
  { label: "Rules", href: "/info#rules-general" },
  { label: "FAQ", href: "/info#faq" },
  { label: "Contact", href: "/info#contact" },
  { label: "Games & game rules", href: "/info#game-rules" },
  { label: "Puzzle Gaming Code of Conduct", href: "https://pgcoc.info/" },
]

export function SiteFooter() {
  return (
    <footer className="relative z-1 border-t bg-card">
      <div className="mr-auto ml-auto grid w-11/12 max-w-6xl gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Image
            src="/stride2027.png"
            alt="Stride 2027"
            width={144}
            height={39}
            className="h-auto w-36"
          />
          <div className="flex items-center gap-3">
            <Image
              src="/pkgb.png"
              alt="Puzzle Kingdom Great Britain (PKGB)"
              width={48}
              height={48}
              className="h-12 w-auto"
            />
            <span className="text-muted-foreground">x</span>
            <Image
              src="/taws.png"
              alt="TETR.IO Amateur Weeklies (TAWS)"
              width={70}
              height={48}
              className="h-12 w-auto"
            />
          </div>
        </div>
        <nav aria-label="More information" className="flex flex-col gap-1">
          <h2 className="mb-1 font-semibold">More information</h2>
          {footerLinks.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              className="w-fit text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold">Join the community</h2>
          <div className="flex flex-wrap gap-2">
            <a
              href="https://discord.com/invite/nYUAmrr"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Discord
              <DiscordLogoIcon data-icon="inline-end" aria-hidden="true" />
            </a>
            <a
              href="https://twitch.tv/puzzlekingdomgb"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Twitch
              <TwitchLogoIcon data-icon="inline-end" aria-hidden="true" />
            </a>
          </div>
          <a
            href="mailto:puzzlekingdomgb@gmail.com"
            className="flex w-fit items-center gap-2 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <EnvelopeSimpleIcon aria-hidden="true" className="size-4" />
            puzzlekingdomgb@gmail.com
          </a>
        </div>
      </div>
    </footer>
  )
}

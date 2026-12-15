import {
  ArmchairIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  CheckIcon,
  DiscordLogoIcon,
  ElevatorIcon,
  EnvelopeSimpleIcon,
  GameControllerIcon,
  InfoIcon,
  LinkIcon,
  MapPinIcon,
  NavigationArrowIcon,
  TicketIcon,
  ToiletIcon,
  TrophyIcon,
  TwitchLogoIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr"
import Image from "next/image"
import { ReactNode, Suspense } from "react"

import { AccountLink } from "@/components/account-link"
import {
  EpicGamesIcon,
  NintendoSwitchIcon,
  SteamIcon,
} from "@/components/brand-icons"
import { Header } from "@/components/header"
import { DesktopNav, MobileNav } from "@/components/main-nav"
import { PhotoCarousel } from "@/components/photo-carousel"
import { Section } from "@/components/section"
import { Tickets } from "@/components/tickets/tickets"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const venueLines = [
  "Esports Centre, University of Warwick",
  "Fusion Sports Bar, Rootes Building, First floor",
  "University of Warwick",
  "Coventry",
  "CV4 7AL",
]

const mapQuery = "Rootes Building, University of Warwick, Coventry CV4 7AL"

const schedule = [
  {
    title: "Day 1",
    day: "Friday",
    date: "19 March",
    events: [
      { time: "11:00", event: "Doors open" },
      { time: "11:30", event: "TEC Zone Battle" },
      { time: "17:00", event: "Break" },
      { time: "18:00", event: "TETR.IO Zenith Tower" },
      { time: "20:00", event: "End of Day 1" },
    ],
    allDay: "TEC Classic Score Attack Leaderboard",
  },
  {
    title: "Day 2",
    day: "Saturday",
    date: "20 March",
    events: [
      { time: "11:00", event: "Doors open" },
      { time: "11:30", event: "Tetra eSports" },
      { time: "15:30", event: "Break" },
      { time: "16:30", event: "PPT2 Puyo Versus" },
      { time: "20:00", event: "End of Day 2" },
    ],
    allDay: "Lumines Arise Time Attack Leaderboard",
  },
  {
    title: "Day 3",
    day: "Sunday",
    date: "21 March",
    events: [
      { time: "10:00", event: "Doors open" },
      { time: "10:30", event: "TETR.IO Season 2" },
      { time: "14:30", event: "Break" },
      { time: "15:30", event: "PPT2 Mixed Versus" },
      { time: "19:00", event: "End of Stride 2027" },
    ],
    allDay: "Panel Attack Time Attack Leaderboard",
  },
]

const rules = [
  {
    id: "rules-tetrio-tl",
    name: "TETR.IO Tetra League Season 2 1v1",
    rules: "Tetra League (Season 2) preset. FT7 throughout, FT11 Grand Finals.",
  },
  {
    id: "rules-zenith",
    name: "TETR.IO Zenith Tower",
    rules:
      "The highest height achieved within an hour of the bracket starting wins. Runs still going when the bracket ends will be allowed to complete. No tarot cards (including Duo) are permitted.",
  },
  {
    id: "rules-tec",
    name: "Tetris Effect: Connected",
    rules:
      "Zone Battle. FT3 round robin groups and double elimination, FT4 top 4, FT5 Grand Finals.",
  },
  {
    id: "rules-ppt2-mixed",
    name: "Puyo Puyo Tetris 2 Mixed",
    rules:
      "FT5 throughout, FT7 Grand Finals. For Puyo vs. Tetris matchups, Margin Time will be set to 64.",
  },
  {
    id: "rules-ppt2-puyo",
    name: "Puyo Versus",
    rules: "FT5 throughout, FT7 Grand Finals.",
  },
  {
    id: "rules-tetra",
    name: "Tetra eSports",
    rules: "FT3 throughout, FT5 Grand Finals.",
  },
]

const keyFacts = [
  { label: "When", value: "19–21 March 2027", Icon: CalendarBlankIcon },
  { label: "Where", value: "University of Warwick", Icon: MapPinIcon },
  {
    label: "Tickets",
    value: "£30 participant / £5 spectator",
    Icon: TicketIcon,
  },
  {
    label: "What",
    value: "6 puzzle game tournaments. 3 leaderboard challenges.",
    Icon: GameControllerIcon,
  },
]

const ticketTypes = [
  {
    name: "Participant",
    price: "£30",
    includes: [
      "Venue entry",
      "Use of the venue PCs",
      "Participate in brackets",
    ],
  },
  {
    name: "Spectator",
    price: "£5",
    includes: ["Venue entry", "Watch live matches"],
  },
] as const

const accessibility = [
  { text: "Step-free access by lift", Icon: ElevatorIcon },
  { text: "Toilets on the same floor", Icon: ToiletIcon },
  {
    text: "Quieter wellbeing space just outside the venue",
    Icon: ArmchairIcon,
  },
]

function WebLinkIcon(props: { className?: string }) {
  return <LinkIcon weight="bold" {...props} />
}

const stores = {
  steam: { label: "Steam", Icon: SteamIcon },
  epic: { label: "Epic Games Store", Icon: EpicGamesIcon },
  switch: { label: "Nintendo eShop", Icon: NintendoSwitchIcon },
  web: { label: "Website", Icon: WebLinkIcon },
}

type Game = {
  name: string
  href?: string
  stores?: { store: keyof typeof stores; href: string }[]
}

const games: Game[] = [
  {
    name: "TETR.IO",
    href: "https://tetr.io",
    stores: [{ store: "web", href: "https://tetr.io" }],
  },
  {
    name: "Tetris Effect: Connected",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/1003590/Tetris_Effect_Connected/",
      },
      { store: "epic", href: "https://store.epicgames.com/p/tetris-effect" },
      {
        store: "switch",
        href: "https://www.nintendo.com/en-gb/Games/Nintendo-Switch-download-software/Tetris-Effect-Connected-2018258.html",
      },
    ],
  },
  {
    name: "Puyo Puyo Tetris 2",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/1259790/Puyo_Puyo_Tetris_2/",
      },
    ],
  },
  {
    name: "Tetra eSports",
    href: "https://tetraesports.com",
    stores: [{ store: "web", href: "https://tetraesports.com" }],
  },
  {
    name: "Lumines Arise",
    stores: [
      {
        store: "steam",
        href: "https://store.steampowered.com/app/2370000/Lumines_Arise/",
      },
    ],
  },
  {
    name: "Panel Attack",
    href: "https://panelattack.com/",
    stores: [{ store: "web", href: "https://panelattack.com/" }],
  },
]

const footerLinks = [
  { label: "Rules", href: "#rules-general" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#info" },
  { label: "Games & game rules", href: "#game-rules" },
  { label: "Puzzle Gaming Code of Conduct", href: "https://pgcoc.info/" },
]

const linkStyle = "underline underline-offset-4"

const inlineLinkStyle =
  "w-fit font-semibold text-foreground underline underline-offset-4 hover:text-accent-foreground"

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={linkStyle}>
      {children}
    </a>
  )
}

function Email({ address }: { address: string }) {
  return <Link href={`mailto:${address}`}>{address}</Link>
}

function Subheading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3
      id={id}
      className="mb-2 scroll-mt-[var(--header-height)] font-heading text-base font-semibold"
    >
      {children}
    </h3>
  )
}

function TiledBackground({ image }: { image: string }) {
  return (
    <div
      className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
      style={{ backgroundImage: `url("/${image}")` }}
    />
  )
}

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
          <div className="absolute top-1/2 right-2 -translate-y-1/2 md:top-2 md:translate-y-0">
            <AccountLink />
          </div>
        </div>
      </Header>
      <Section background={<TiledBackground image="background1.png" />}>
        <Card className="mr-auto ml-auto w-11/12 max-w-400 min-[1820px]:w-[calc(100%-188px)] min-[1820px]:max-w-none">
          <CardContent className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="flex flex-col gap-6">
              <h1 className="text-3xl leading-tight font-semibold md:text-5xl">
                Experience the best of UK puzzle gaming
              </h1>
              <p className="text-base text-muted-foreground md:text-lg">
                Three days of puzzle game brackets, chasing leaderboards, and
                nerdy fun. Meet other puzzle game enjoyers and compete with the
                best, or find rivals at your level.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="#tickets" className={buttonVariants({ size: "lg" })}>
                  Book tickets
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </a>
                <a
                  href="#schedule"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  See schedule
                </a>
              </div>
              <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {keyFacts.map(({ label, value, Icon }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                      <Icon aria-hidden="true" className="size-5" />
                    </div>
                    <div>
                      <dt className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        {label}
                      </dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
            <div className="@container flex w-full justify-center">
              <PhotoCarousel />
            </div>
          </CardContent>
        </Card>
      </Section>
      <Section
        id="tickets"
        background={<TiledBackground image="background_ticket.png" />}
      >
        <Card
          className="mr-auto ml-auto w-11/12 max-w-6xl"
          style={{ backgroundColor: "oklch(from var(--card) l c 310.5)" }}
        >
          <CardHeader>
            <CardTitle>Tickets</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex flex-col gap-4">
              {ticketTypes.map(({ name, price, includes }) => (
                <div
                  key={name}
                  className="flex flex-col gap-3 border p-5"
                  style={{
                    backgroundColor: "oklch(from var(--background) l c 310.5)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-base font-semibold">
                      {name}
                    </span>
                  </div>
                  <p className="flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold">
                      {price}
                    </span>
                    <span className="text-muted-foreground">per day</span>
                  </p>
                  <ul className="flex flex-col gap-2">
                    {includes.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckIcon
                          aria-hidden="true"
                          className="size-4 shrink-0 text-chart-1"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-6">
              <Suspense fallback={<p>Loading tickets…</p>}>
                <Tickets />
              </Suspense>
              <p className="flex gap-2 text-muted-foreground">
                <InfoIcon aria-hidden="true" className="mt-1 size-4 shrink-0" />
                <span>
                  Spectators may be any age. Participants must be at least 13 years of age. Participants and
                  spectators aged 15 or under must be accompanied by a parent or guardian or will be forced to
                  leave and also will not be offered a refund on their ticket. Participants aged 16-17 are strongly
                  recommended to be accompanied by a parent or guardian.{" "}
                  <a href="#rules-general" className={inlineLinkStyle}>
                    Full rules
                  </a>
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </Section>
      <Section
        id="schedule"
        background={<TiledBackground image="background_schedule.png" />}
      >
        <Card className="mr-auto ml-auto w-11/12 max-w-6xl">
          <CardHeader>
            <CardTitle>Schedule</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-8">
            <div className="grid gap-6 lg:grid-cols-3">
              {schedule.map((day) => (
                <div
                  key={day.title}
                  className="flex flex-col gap-1 border bg-background p-5"
                >
                  <h3 className="mb-2 flex items-baseline gap-2">
                    <span className="font-heading text-base font-semibold">
                      {day.day}
                    </span>
                    <span className="text-muted-foreground">{day.date}</span>
                  </h3>
                  <ol className="flex flex-col">
                    {day.events.map(({ time, event }) => (
                      <li
                        key={time}
                        className="flex gap-3 border-b border-border py-1.5"
                      >
                        <time className="w-12 shrink-0 font-mono text-muted-foreground tabular-nums">
                          {time}
                        </time>
                        <span>{event}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-2 flex items-center gap-2 text-muted-foreground">
                    <TrophyIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent-foreground"
                    />
                    All day · {day.allDay}
                  </p>
                </div>
              ))}
            </div>
            <Alert>
              <WarningIcon aria-hidden="true" />
              <AlertTitle>Times listed are only an estimate</AlertTitle>
              <AlertDescription>
                <ul>
                  <li>
                    Times may be brought forward if an event finishes early. Let
                    organizers know if you&apos;re playing only in the later
                    bracket.
                  </li>
                  <li>
                    Let organizers know if you are likely to be late - we will
                    try our best to accommodate you, but will not delay starting
                    or hold the bracket up.
                  </li>
                  <li>
                    The order of the brackets may change in the event of
                    technical issues.
                  </li>
                </ul>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </Section>
      <Section
        id="location"
        background={<TiledBackground image="background_map.png" />}
      >
        <Card
          className="mr-auto ml-auto w-11/12 max-w-400 min-[1820px]:w-[calc(100%-188px)] min-[1820px]:max-w-none"
          style={{ backgroundColor: "oklch(from var(--card) l c 158.06)" }}
        >
          <CardContent className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="flex flex-col gap-6">
              <CardTitle>Location</CardTitle>
              <address className="flex gap-3 not-italic">
                <MapPinIcon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-accent-foreground"
                />
                <span>
                  <strong className="block">{venueLines[0]}</strong>
                  <span className="block text-muted-foreground">
                    {venueLines[1]}
                  </span>
                  <span className="block text-muted-foreground">
                    {venueLines.slice(2).join(", ")}
                  </span>
                </span>
              </address>
              <div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants()}
                >
                  Get directions
                  <NavigationArrowIcon
                    data-icon="inline-end"
                    aria-hidden="true"
                  />
                </a>
              </div>
              <div className="flex flex-col gap-3">
                <h3 className="font-heading text-base font-semibold">
                  Accessibility
                </h3>
                <ul className="flex flex-col gap-2">
                  {accessibility.map(({ text, Icon }) => (
                    <li key={text} className="flex items-center gap-2.5">
                      <Icon
                        aria-hidden="true"
                        className="size-4.5 shrink-0 text-accent-foreground"
                      />
                      {text}
                    </li>
                  ))}
                </ul>
                <a
                  href="#accessibility"
                  className={`${inlineLinkStyle} inline-flex items-center gap-1`}
                >
                  Accessibility details
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                </a>
              </div>
            </div>
            <iframe
              src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
              title="Map to the Rootes Building, University of Warwick"
              className="aspect-[654/400] w-full self-center border-0"
              loading="lazy"
              allowFullScreen
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        id="games"
        minHeight="min-h-89.5"
        background={<div className="absolute inset-0 -z-10 bg-background" />}
      >
        <div className="mr-auto ml-auto flex w-11/12 max-w-6xl flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-heading text-2xl font-semibold md:text-3xl">
                Games
              </h2>
              <p className="text-muted-foreground">
                Purchase not needed for participation, though it may help to
                practice!
              </p>
            </div>
            <a
              href="#game-rules"
              className={buttonVariants({ variant: "outline" })}
            >
              Game rules & downloads
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </a>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {games.map((game) => (
              <li
                key={game.name}
                className="flex flex-col gap-3 border bg-card p-4"
              >
                {game.href ? (
                  <a
                    href={game.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {game.name}
                  </a>
                ) : (
                  <span className="font-semibold">{game.name}</span>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-1.5">
                  {game.stores?.map(({ store, href }) => {
                    const { label, Icon } = stores[store]
                    return (
                      <a
                        key={store}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${game.name} on ${label}`}
                        title={label}
                        className={buttonVariants({
                          variant: "outline",
                          size: "icon-sm",
                        })}
                      >
                        <Icon className="size-5" />
                      </a>
                    )
                  })}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <footer className="relative z-1 border-t bg-card">
        <div className="mr-auto ml-auto grid w-11/12 max-w-6xl gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-3">
            <Image
              src="/stride2027.png"
              alt="Stride 2027"
              width={410}
              height={112}
              className="h-auto w-36"
            />
            <p className="text-muted-foreground">
              Run by TETR.IO Amateur Weeklies (TAWS) and Puzzle Kingdom Great
              Britain (PKGB).
            </p>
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
    </>
  )
}

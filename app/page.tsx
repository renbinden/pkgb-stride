import {
  ArmchairIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  CheckIcon,
  ElevatorIcon,
  GameControllerIcon,
  InfoIcon,
  MapPinIcon,
  NavigationArrowIcon,
  TicketIcon,
  ToiletIcon,
  TrophyIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr"
import { Suspense } from "react"

import { GameStoreLinks } from "@/components/game-store-links"
import { PhotoCarousel } from "@/components/photo-carousel"
import { Section } from "@/components/section"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Tickets } from "@/components/tickets/tickets"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { games } from "@/lib/games"
import { formatPrice, WATCH_ALL_DAYS_PENCE } from "@/lib/tickets"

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
    allDaysPrice: null,
    includes: [
      "Venue entry",
      "Use of the venue PCs",
      "Participate in brackets",
    ],
  },
  {
    name: "Spectator",
    price: "£5",
    allDaysPrice: formatPrice(WATCH_ALL_DAYS_PENCE),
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

const inlineLinkStyle =
  "w-fit font-semibold text-foreground underline underline-offset-4 hover:text-accent-foreground"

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
      <SiteHeader />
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
              <dl className="grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2">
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
            <div className="@container flex w-full justify-center max-lg:order-first">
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
              {ticketTypes.map(({ name, price, allDaysPrice, includes }) => (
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
                  {allDaysPrice && (
                    <p className="flex items-baseline gap-2">
                      <span className="font-mono text-xl font-semibold">
                        {allDaysPrice}
                      </span>
                      <span className="text-muted-foreground">all 3 days</span>
                    </p>
                  )}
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
                  Spectators may be any age. Participants must be at least 13
                  years of age. Participants and spectators aged 15 or under
                  must be accompanied by a parent or guardian or will be forced
                  to leave and also will not be offered a refund on their
                  ticket. Participants aged 16-17 are strongly recommended to be
                  accompanied by a parent or guardian.{" "}
                  <a href="/info#rules-general" className={inlineLinkStyle}>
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
                  <ol className="flex flex-col gap-1">
                    {day.events.map(({ time, event }) => (
                      <li key={time} className="flex gap-3 py-1.5">
                        <time className="w-12 shrink-0 font-mono text-muted-foreground tabular-nums">
                          {time}
                        </time>
                        <span>{event}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="flex items-center gap-2 border-t pt-3 text-muted-foreground">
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
              <div className="flex flex-wrap gap-3">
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
                <a
                  href="https://warwick.ac.uk/esports/contact/find-us/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Travel and location guide
                </a>
              </div>
              <div className="flex flex-col gap-3 border-t pt-5">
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
                  href="/info#accessibility"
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
              href="/info#game-rules"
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
                <GameStoreLinks game={game} className="mt-auto" />
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <SiteFooter />
    </>
  )
}

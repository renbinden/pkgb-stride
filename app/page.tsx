import { Section } from "@/components/section"
import Image from "next/image"
import { Header } from "@/components/header"
import { DesktopNav, MobileNav } from "@/components/main-nav"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { PhotoCarousel } from "@/components/photo-carousel"

const venueAddress =
  "Rootes Social Building, 6 University Road, Coventry, CV4 7AL"

// Placeholder: 2026 schedule, to be replaced with 2027
const schedule = [
  {
    title: "Day 1",
    date: "Friday 20th March 2026",
    events: [
      { time: "13:00", event: "Doors open" },
      { time: "13:30", event: "PPT2 Puyo Versus" },
      { time: "16:30", event: "TEC Zone Battle" },
      { time: "20:30", event: "Day 1 Awards Ceremony" },
      { time: "21:00", event: "End of Day 1" },
    ],
  },
  {
    title: "Day 2",
    date: "Saturday 21st March 2026",
    events: [
      { time: "13:00", event: "Doors open" },
      { time: "13:30", event: "Tetra eSports" },
      { time: "16:30", event: "TETR.IO TL S2 1v1" },
      { time: "20:30", event: "Day 2 Awards Ceremony" },
      { time: "21:00", event: "End of Day 2" },
    ],
  },
  {
    title: "Day 3",
    date: "Sunday 22nd March 2026",
    events: [
      { time: "13:00", event: "Doors open" },
      { time: "13:30", event: "TETR.IO Zenith Tower" },
      { time: "14:45", event: "Break" },
      { time: "16:00", event: "PPT2 Mixed Versus" },
      { time: "20:30", event: "Stride 2026 Awards Ceremony" },
      { time: "21:00", event: "End of Stride 2026" },
    ],
  },
]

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
        background={
          <div
            className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
            style={{ backgroundImage: 'url("/background1.png")' }}
          />
        }
      >
        <div className="flex h-full flex-col">
          <h1 className="leading-tighter mb-4 text-center text-2xl font-semibold md:text-4xl lg:text-5xl">
            Experience UK Tetris at its best
          </h1>
          <div className="@container-size flex min-h-0 flex-1 items-center justify-center">
            <PhotoCarousel />
          </div>
        </div>
      </Section>
      <Section
        id="tickets"
        background={
          <div
            className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
            style={{ backgroundImage: 'url("/background_ticket.png")' }}
          />
        }
      >
        <Card
          className="mr-auto ml-auto w-11/12 md:w-3/4 lg:w-4xl"
          style={{ backgroundColor: "oklch(from var(--card) l c 310.5)" }}
        >
          <CardHeader>
            <CardTitle>Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            Purchase your tickets by sending the appropriate amount of money to{" "}
            <Link href="https://paypal.me/Super3022">Super3022 on PayPal</Link>.
            <br />
            £30/person/day to participate, £5/person/day to spectate (or
            £10/person to spectate all three days)
            <br />
            Please pay for all your tickets in one payment and explain in the
            reference and by completing the Google Form what you&apos;re paying
            for.
            <br />
            For example, if you are playing in a bracket on Days 1 and 2 but
            only spectating on Day 3, you would pay £30 + £30 + £5 = £65.
            <br />
            If you feel comfortable doing so, please use &apos;Friends &amp;
            Family&apos; when paying so more of the payment can go towards event
            costs, but this is not mandatory.
          </CardContent>
        </Card>
      </Section>
      <Section
        id="location"
        background={
          <div
            className="absolute -inset-1/2 -z-10 rotate-[-17deg] bg-repeat"
            style={{ backgroundImage: 'url("/background_map.png")' }}
          />
        }
      >
        <Card
          className="mr-auto ml-auto h-full min-h-96 w-11/12 md:w-3/4 lg:w-4xl"
          style={{ backgroundColor: "oklch(from var(--card) l c 158.06)" }}
        >
          <CardHeader>
            <CardTitle>Location</CardTitle>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4">
            <address className="not-italic">{venueAddress}</address>
            <iframe
              src={`https://www.google.com/maps?q=${encodeURIComponent(venueAddress)}&output=embed`}
              title="Map to Rootes Social Building"
              className="min-h-0 w-full flex-1 rounded-lg border-0"
              loading="lazy"
              allowFullScreen
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        id="schedule"
        background={<div className="absolute inset-0 -z-10 bg-background" />}
      >
        <Card className="mr-auto ml-auto w-11/12 md:w-3/4 lg:w-4xl">
          <CardHeader>
            <CardTitle>Schedule</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-8 lg:grid-cols-3">
            {schedule.map((day) => (
              <div key={day.title}>
                <h3 className="font-heading text-base font-semibold">
                  {day.title}
                </h3>
                <p className="mb-4 text-muted-foreground">{day.date}</p>
                <ol className="flex flex-col gap-2">
                  {day.events.map(({ time, event }) => (
                    <li key={time} className="flex gap-3">
                      <time className="text-muted-foreground tabular-nums">
                        {time}
                      </time>
                      <span>{event}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </CardContent>
        </Card>
      </Section>
    </>
  )
}

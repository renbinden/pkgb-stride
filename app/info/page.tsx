import type { Metadata } from "next"
import { ReactNode } from "react"

import { FaqItem } from "@/components/faq-item"
import { GameStoreLinks } from "@/components/game-store-links"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { games } from "@/lib/games"

export const metadata: Metadata = { title: "Info | Stride 2027" }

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

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-4">
      {children}
    </a>
  )
}

function Email({ address }: { address: string }) {
  return <Link href={`mailto:${address}`}>{address}</Link>
}

function Subheading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="font-heading text-base font-semibold">
      {children}
    </h3>
  )
}

const sections = [
  {
    id: "rules-general",
    title: "Rules",
    children: [
      { id: "rules-tickets", title: "Tickets & entry" },
      { id: "rules-age", title: "Age policy" },
      { id: "rules-conduct", title: "Code of conduct" },
      { id: "rules-format", title: "Bracket format" },
      { id: "rules-stations", title: "Stations & equipment" },
      { id: "rules-photos", title: "Photos & name badges" },
      { id: "rules-hygiene", title: "Health & hygiene" },
      { id: "rules-prizes", title: "Prizes" },
    ],
  },
  { id: "accessibility", title: "Accessibility" },
  { id: "game-rules", title: "Games & game rules" },
  { id: "faq", title: "Frequently asked questions" },
  { id: "contact", title: "Contact" },
]

function InfoSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section id={id}>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{title}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 text-base wrap-anywhere">
          {children}
        </CardContent>
      </Card>
    </section>
  )
}

function Topic({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 not-first:border-t not-first:pt-6">
      <Subheading id={id}>{title}</Subheading>
      {children}
    </div>
  )
}

function SectionNav() {
  return (
    <nav
      aria-label="On this page"
      className="sticky top-[calc(var(--header-height)+2rem)] hidden max-h-[calc(100svh-var(--header-height)-4rem)] self-start overflow-y-auto lg:block"
    >
      <ul className="flex flex-col gap-3">
        {sections.map(({ id, title, children }) => (
          <li key={id} className="flex flex-col gap-1.5">
            <a
              href={`#${id}`}
              className="font-semibold underline-offset-4 hover:underline"
            >
              {title}
            </a>
            {children && (
              <ul className="flex flex-col gap-1.5 border-l-2 border-primary pl-3">
                {children.map((child) => (
                  <li key={child.id}>
                    <a
                      href={`#${child.id}`}
                      className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {child.title}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function InfoPage() {
  return (
    <>
      <SiteHeader />
      <main className="mr-auto ml-auto flex w-11/12 max-w-6xl flex-col gap-8 py-8 md:py-12">
        <h1 className="font-heading text-3xl font-semibold md:text-5xl">
          Info
        </h1>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <SectionNav />
          <div className="flex flex-col gap-8">
            <InfoSection id="rules-general" title="Rules">
              <p>
                Stride 2027 is an open three-day puzzle gaming event run by
                TETR.IO Amateur Weeklies (TAWS) and Puzzle Kingdom Great Britain
                (PKGB) at Esports Centre, University of Warwick, Coventry, UK.
              </p>
              <Topic id="rules-tickets" title="Tickets & entry">
                <p>
                  Each £30 day participant ticket grants the ticket holder
                  entry, on the specified day only, to the venue, the ability to
                  use the computers at the venue, and entry to all tournament
                  brackets that day. Each £5 day spectator ticket instead grants
                  the ticket holder entry, on the specified day only, to the
                  venue, but no ability to use computers at the venue, nor entry
                  to any tournament brackets.
                </p>
                <p>
                  Note: As we are running a station-based system to operate the
                  tournament bracket, we cannot guarantee that you will have
                  uninterrupted access to the PCs throughout the entire day. PCs
                  will be reserved for those currently playing in brackets.
                </p>
              </Topic>
              <Topic id="rules-age" title="Age policy">
                <p>
                  Spectators may be any age. Participants must be at least 13
                  years of age. Participants and spectators aged 15 or under
                  must be accompanied by a parent or guardian or will be forced
                  to leave and also will not be offered a refund on their
                  ticket. Participants aged 16-17 are strongly recommended to be
                  accompanied by a parent or guardian.
                </p>
              </Topic>
              <Topic id="rules-conduct" title="Code of conduct">
                <p>
                  All participants must abide by the Puzzle Gaming Code of
                  Conduct (PGCoC) available at{" "}
                  <Link href="https://pgcoc.info/">https://pgcoc.info/</Link>.
                  Breaches of this will result in sanctions up to and including
                  expulsion from the venue and bans from future TETR.IO Amateur
                  Weeklies (TAWS), Puzzle Kingdom Great Britain (PKGB), Puzzle
                  Kingdom (PK), and other Puzzle Gaming Community (PGC) events.
                </p>
                <p>
                  TAWS and PKGB pride themselves on being inclusive and
                  supportive communities, providing a safe space for its members
                  and attendees online or in person. Offensive language (such as
                  racism, sexism, homophobia, lesbophobia, biphobia,
                  transphobia, antisemitism, Islamophobia, disability
                  discrimination) will not be tolerated and you may be asked to
                  leave the event and/or face possible community-wide action
                  against you. If any members are made to feel uncomfortable by
                  another attendee at any point, please get in touch with
                  Ads20000, Super302, or AtomicSpoonie (Head TOs) who will deal
                  with the matter privately.
                </p>
                <p>
                  Any ticket holders banned from TAWS, PKGB, and/or PK
                  tournaments and/or communities will not be granted entry to
                  Stride 2027, they will be forced to leave and also will not be
                  offered a refund on their ticket. If you are unsure if you are
                  banned from TAWS, PKGB, and/or PK tournaments and/or
                  communities, please email PKGB or Ads20000 at{" "}
                  <Email address="puzzlekingdomgb@gmail.com" /> or{" "}
                  <Email address="ads200002@gmail.com" /> (respectively) who
                  will reply to clarify.
                </p>
              </Topic>
              <Topic id="rules-format" title="Bracket format">
                <p>
                  All brackets will be run on Challonge (unless Challonge is
                  down, in which case an alternative site will be used) and will
                  be round robin groups of 4-5 into double elimination (group
                  winners starting in Winners Bracket and group runners-up
                  starting in Losers Bracket, the remaining players are
                  eliminated at group stage). Players who are eliminated (at
                  either group or elimination stage) may join the rookie
                  bracket, the rookie bracket will take the form of a Challonge
                  Swiss bracket (using default Challonge placings to determine
                  the winner, starting no new rounds from main bracket’s Losers
                  Finals). If there are seven or fewer participants for a
                  bracket, however, that bracket will instead be round robin
                  (using Challonge’s default tiebreakers for any tied
                  placements), and there will be no rookie bracket.
                </p>
              </Topic>
              <Topic id="rules-stations" title="Stations & equipment">
                <p>
                  All tournament matches must be played at the assigned Esports
                  Centre PC station, with the exception of Tetris Effect:
                  Connected Zone Battle which may be played on the participant’s
                  Switch or Switch 2 whilst they are sitting at the assigned
                  station. Each station has a keyboard but it is recommended
                  that players bring their own keyboard or controller to use.
                  The tournament organisers reserve the right to vary this rule
                  closer to a bracket or just before a bracket starts to
                  facilitate higher than expected participant numbers.
                </p>
                <p>
                  It is the player’s responsibility to report any technical
                  issues at the earliest opportunity to a tournament organiser,
                  if they are reported late (e.g. after a match is complete) the
                  tournament organisers may not be able to rectify the issue by
                  reverting the match result, but the tournament organisers
                  reserve the right to resolve such issues how they see fit.
                </p>
              </Topic>
              <Topic id="rules-photos" title="Photos & name badges">
                <p>
                  On arrival at the venue, ticket holders will be given a name
                  badge with their name (their online username is preferred) and
                  preferred pronouns. The event will be streamed on Twitch and
                  there will be cameras. There will be an indication on your
                  name badge to show what permission you have given so that the
                  event staff know who they can and can’t include in photos. Per
                  the PGCoC, only event staff may take photos, other
                  participants may take photos of individuals only with their
                  express consent.
                </p>
              </Topic>
              <Topic id="rules-hygiene" title="Health & hygiene">
                <p>
                  Attendees are expected to arrive clean and wear clean
                  clothing. Stride 2027 staff can, in the event of an attendee’s
                  poor hygiene, request them to leave and return later. Stride
                  2027 staff can also request attendees wear a mask, however
                  attendance is ultimately at each attendee’s own risk,
                  including possible exposure to contagious illness.
                </p>
              </Topic>
              <Topic id="rules-prizes" title="Prizes">
                <p>
                  The winner of each bracket will receive a Stride 2027 trophy.
                  In addition, the winner of each bracket will win a proportion
                  of the Stride 2027 Matcherino prizepool, the proportion will
                  correspond to the number of participants in the bracket
                  relative to the number in the other brackets. 2nd and 3rd
                  place in each bracket, and the winner of each singleplayer
                  leaderboard, will receive a medallion.
                </p>
              </Topic>
            </InfoSection>

            <InfoSection id="accessibility" title="Accessibility">
              <div className="flex flex-col gap-3">
                <p>
                  The venue can be accessed by stairs or by lift. There are
                  toilets on the same floor as the venue, opposite the venue to
                  the right.
                </p>
                <p>
                  Although there is no officially designated quiet space,
                  AtomicSpoonie will have a wellbeing space immediately outside
                  the venue entrance which will be quieter with board game and
                  colouring options. If there are any accessibility concerns, on
                  the day or prior to the event, please contact AtomicSpoonie.
                </p>
              </div>
            </InfoSection>

            <InfoSection id="game-rules" title="Games & game rules">
              <Topic title="Game Ownership & Account Lending">
                <p>
                  You do not need to own your own copy of Tetris Effect:
                  Connected or Puyo Puyo Tetris 2 to play in these brackets. If
                  required, we will be happy to provide a Puzzle Kingdom Steam
                  account to allow you to play in these brackets. TETR.IO and
                  Tetra eSports are free to play and do not need to be purchased
                  to play.
                </p>
              </Topic>
              <Topic title="Game List">
                <p>
                  Here you may find links to all of the games that are being
                  played at Stride 2027. All games will be played on Windows PC
                  versions, with the only exception being Tetris Effect:
                  Connected if a player is using the Nintendo Switch version.
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {games.map((game) => (
                    <li
                      key={game.name}
                      className="flex items-center justify-between gap-3 border bg-background p-3"
                    >
                      <span className="font-semibold">{game.name}</span>
                      <GameStoreLinks
                        game={game}
                        className="shrink-0 flex-nowrap"
                      />
                    </li>
                  ))}
                </ul>
              </Topic>
              <Topic title="Game rules">
                <dl className="grid gap-6 md:grid-cols-2">
                  {rules.map(({ id, name, rules }) => (
                    <div key={id} id={id}>
                      <dt className="mb-1 font-semibold">{name}</dt>
                      <dd>{rules}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-muted-foreground">
                  If pure round robin is used for any bracket then use
                  standard/‘throughout’ (TETR.IO 1v1, PPT2, Tetra eSports) or
                  double elim rules (TEC) for that bracket throughout.
                </p>
              </Topic>
            </InfoSection>

            <InfoSection id="faq" title="Frequently asked questions">
              <div>
                <FaqItem question="When is the deadline to register?">
                  <p>
                    Officially, there is no hard deadline to register for the
                    event, other than the official start time of the brackets.
                    If you do not register for a bracket that you want to play
                    in before it starts, then it is very likely that we will not
                    be able to add you in.
                  </p>
                </FaqItem>
                <FaqItem question="Can I pay on the day?">
                  <p>
                    Yes, players may pay on the day if they wish, but we ask
                    that you let us know about your intention to do so before
                    the day(s) of the event that you are attending. The best way
                    to do this would be to email us on{" "}
                    <Email address="puzzlekingdomgb@gmail.com" /> or{" "}
                    <Email address="ads200002@gmail.com" />, or reach out to
                    Super302, AtomicSpoonie, or Ads20000 (Head TOs) on Discord.
                  </p>
                  <p>
                    If you do not have any statistics for any of the games that
                    you are wanting to play in a bracket for, that is absolutely
                    fine! We will attempt to seed you to the best of our
                    abilities based on your experience level.
                  </p>
                </FaqItem>
                <FaqItem question="Will there be controller checks before each game?">
                  <p>
                    Yes. Before each match, players are entitled to a warmup
                    match to ensure that their controls are working as expected
                    and that nothing else feels off that may impact their play
                    during the main match. Players are not required to do this
                    warmup match as long as it is agreed between both players.
                  </p>
                </FaqItem>
                <FaqItem question="Do I need to own any of the games to play in the brackets?">
                  <p>
                    No, you do not need to personally own any of the games to
                    play in the brackets.
                  </p>
                  <p>
                    Puzzle Kingdom accounts will be used where possible to make
                    playing matches on stations as efficient as possible.
                  </p>
                  <p>
                    Tetra eSports and TETR.IO are both free to play and do not
                    require any purchases to be played! Both games are available
                    to download on PC, while TETR.IO is additionally available
                    to play in the browser. If you are planning to play in these
                    games, we ask that you make a free account for each if
                    possible as it will make it easier to set up and play on the
                    day!
                  </p>
                  <p>
                    Note: When you customize your controls for TETR.IO, it is
                    recommended that you save and export your settings before
                    you arrive on the day to make setting up your controls
                    easier, as these do not transfer between different PCs!
                  </p>
                  <p>
                    You can do this by going to “Config” on the main menu,
                    scrolling down to the bottom and clicking “Export settings”,
                    which will download a .TTC file to your computer. Please
                    save this file safely and bring it with you to the venue on
                    the day.
                  </p>
                  <p>
                    After you have logged in on the venue computers, you can go
                    back into the “config” menu, and then drag and drop the .TTC
                    file into the game window.
                  </p>
                </FaqItem>
              </div>
            </InfoSection>

            <InfoSection id="contact" title="Contact">
              <div className="flex flex-col gap-3">
                <p>
                  The main contacts for this event are the Head TOs Ads20000,
                  Super302, and AtomicSpoonie. Please reach out to them on
                  Discord (Ads20000, Super302, or AtomicSpoonie) if you have any
                  questions.
                </p>
                <p>
                  If unavailable, please reach out to another member of the
                  TAWSxPKGB LAN Team and they will be able to direct your query
                  to the appropriate member of staff.
                </p>
                <p>You may also contact us via email:</p>
                <ul>
                  <li>
                    <Email address="puzzlekingdomgb@gmail.com" />
                  </li>
                  <li>
                    <Email address="ads200002@gmail.com" />
                  </li>
                </ul>
                <p>
                  The majority of event communication and information will be in
                  the PKGB Discord. It is highly recommended that you join the
                  PKGB server if you are attending the event as a player, or
                  spectator:{" "}
                  <Link href="https://discord.com/invite/nYUAmrr">
                    https://discord.com/invite/nYUAmrr
                  </Link>
                </p>
                <p>
                  The event will be livestreamed to the Puzzle Kingdom GB Twitch
                  channel:{" "}
                  <Link href="https://twitch.tv/puzzlekingdomgb">
                    https://twitch.tv/puzzlekingdomgb
                  </Link>
                </p>
              </div>
            </InfoSection>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

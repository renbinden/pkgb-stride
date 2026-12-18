export type TicketEmailProps = {
  reference: string
  total: string
  attendees: {
    badgeName: string
    tickets: { code: string; name: string }[]
  }[]
}

// Placeholder template
export function TicketEmail({ reference, total, attendees }: TicketEmailProps) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif" }}>
        <h1>Your Stride 2027 tickets</h1>
        {attendees.map((attendee, index) => (
          <div key={index}>
            <h2>{attendee.badgeName}</h2>
            <ul>
              {attendee.tickets.map((ticket) => (
                <li key={ticket.code}>
                  {ticket.name}: <strong>{ticket.code}</strong>
                  <br />
                  {/* Attached by send-tickets.tsx */}
                  {/* eslint-disable-next-line @next/next/no-img-element -- emails can't use next/image */}
                  <img
                    src={`cid:${ticket.code}`}
                    alt=""
                    width={420}
                    style={{ width: "100%", maxWidth: 420, height: "auto" }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p>
          Have the barcodes ready when you arrive, on your phone or printed.
        </p>
        <p>Total paid: {total}</p>
        <p>Order reference: {reference}</p>
      </body>
    </html>
  )
}

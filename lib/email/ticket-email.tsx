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
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p>Total paid: {total}</p>
        <p>Order reference: {reference}</p>
      </body>
    </html>
  )
}

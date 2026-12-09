CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY,
  paypal_order_id text UNIQUE,
  approve_url text,
  -- pending:         not paid yet (deleted after 7 days)
  -- capturing:       payment in progress; check PayPal if stuck here
  -- payment_pending: PayPal is still processing the payment
  -- paid:            complete
  -- review:          the payment didn't match the order; needs a human
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'capturing', 'payment_pending', 'paid', 'review')),
  total_pence integer NOT NULL CHECK (total_pence > 0),
  email text NOT NULL,
  capture_id text,
  payer_name text,
  payer_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  email_sent_at timestamptz
);

CREATE TABLE IF NOT EXISTS attendees (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  badge_name text NOT NULL,
  -- Keyed by question ID from lib/registration.ts
  answers jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS tickets (
  code text PRIMARY KEY,
  attendee_id bigint NOT NULL REFERENCES attendees (id) ON DELETE CASCADE,
  product_id text NOT NULL,
  name text NOT NULL,
  price_pence integer NOT NULL
);

CREATE INDEX IF NOT EXISTS attendees_order_id ON attendees (order_id);
CREATE INDEX IF NOT EXISTS tickets_attendee_id ON tickets (attendee_id);

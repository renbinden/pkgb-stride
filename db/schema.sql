CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth0_sub text NOT NULL UNIQUE,
  email text,
  -- Orders and transfers only link to verified emails
  email_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY,
  paypal_order_id text UNIQUE,
  approve_url text,
  -- pending:         not paid yet (deleted after 7 days)
  -- capturing:       payment in progress; check PayPal if stuck here
  -- payment_pending: PayPal is still processing the payment
  -- paid:            complete
  -- review:          the payment didn't match the order; needs a human
  -- pay_on_door:     unpaid; the buyer will pay at the event
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'capturing', 'payment_pending', 'paid', 'review', 'pay_on_door')),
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

-- Added with accounts. ADD COLUMN IF NOT EXISTS keeps this file re-runnable.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users (id) ON DELETE SET NULL;
-- An attendee's tickets belong to the buyer until transferred to holder_email.
-- holder_user_id stays null until someone verifies an account with that email.
ALTER TABLE attendees
  ADD COLUMN IF NOT EXISTS holder_email text,
  ADD COLUMN IF NOT EXISTS holder_user_id uuid REFERENCES users (id) ON DELETE SET NULL;

-- Added with paying on the door, for tables created before it
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'capturing', 'payment_pending', 'paid', 'review', 'pay_on_door'));

CREATE INDEX IF NOT EXISTS orders_user_id ON orders (user_id);
CREATE INDEX IF NOT EXISTS orders_email ON orders (lower(email));
CREATE INDEX IF NOT EXISTS attendees_holder_user_id ON attendees (holder_user_id);
CREATE INDEX IF NOT EXISTS attendees_holder_email ON attendees (lower(holder_email));

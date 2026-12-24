# Stride 2027

The website for Stride 2027, a UK puzzle game event at the University of Warwick on 19–21 March 2027. It has:

- Event information: schedule, location, games, rules and accessibility
- Ticket sales, paid with PayPal or on the door, with barcode tickets sent by email
- Accounts, where people can see their orders and transfer tickets
- Staff tools for checking people in, managing orders and viewing sign-up responses

It's built with Next.js, shadcn/ui and Postgres.

## Running locally

You'll need Node.js 20.9 or later.

```bash
npm install
npm run dev
```

The site runs at http://localhost:3000. No configuration is needed: by default payments are faked, orders are kept in memory and emails are printed to the console. Accounts and staff pages are off until Auth0 is set up.

To use real services, copy `.env.example` to `.env.local` and fill in the ones you want. See [Deployment](#deployment) for how to get each value.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```

## Deployment

The site is deployed to [Vercel](#vercel), and uses [Postgres](#postgres), [PayPal](#paypal), [Resend](#resend) and, optionally, [Auth0](#auth0). The map and fonts come from Google and need no setup.

### Payment modes

`PAYPAL_MODE` decides which services are needed:

| Mode      | Payments           | Use it for                                                                                   |
| --------- | ------------------ | -------------------------------------------------------------------------------------------- |
| `stub`    | Fake               | Local development, where it's the default. Refuses to run in production.                     |
| `demo`    | Fake               | Showing the site publicly. Stores and emails nothing, has no accounts, needs no other setup. |
| `sandbox` | PayPal's test site | Testing a full deployment. Orders are stored and emails are really sent.                     |
| `live`    | Real money         | Selling tickets.                                                                             |

### Environment variables

| Variable               | Needed for        | Value                                                                         |
| ---------------------- | ----------------- | ----------------------------------------------------------------------------- |
| `PAYPAL_MODE`          | Every deployment  | `demo`, `sandbox` or `live`                                                   |
| `SITE_URL`             | `sandbox`, `live` | The site's public address, such as `https://example.com`                      |
| `DATABASE_URL`         | `sandbox`, `live` | Postgres connection string                                                    |
| `PAYPAL_CLIENT_ID`     | `sandbox`, `live` | From the PayPal app, for the matching mode                                    |
| `PAYPAL_CLIENT_SECRET` | `sandbox`, `live` | From the PayPal app, for the matching mode                                    |
| `RESEND_API_KEY`       | `sandbox`, `live` | From Resend                                                                   |
| `EMAIL_FROM`           | `sandbox`, `live` | Sender on a domain verified in Resend, such as `Stride <tickets@example.com>` |
| `AUTH0_DOMAIN`         | Accounts          | From the Auth0 application. Leave empty to turn accounts off.                 |
| `AUTH0_CLIENT_ID`      | Accounts          | From the Auth0 application                                                    |
| `AUTH0_CLIENT_SECRET`  | Accounts          | From the Auth0 application                                                    |
| `AUTH0_SECRET`         | Accounts          | Encrypts session cookies. Generate with `openssl rand -hex 32`.               |

### Vercel

The free Hobby plan is enough for this site.

1. Import the GitHub repository as a new Vercel project. The default Next.js build settings work as they are.
2. In the project's **Environment Variables**, set `PAYPAL_MODE` to `demo` for both Production and Preview, then deploy. This gives you a working site before the other services are ready.
3. Under **Settings > Domains**, add your domain and create the DNS records Vercel shows.
4. Set up the services below, adding their variables to **Production** only.
5. Set `SITE_URL` to your domain and change Production's `PAYPAL_MODE` to `sandbox`, then redeploy and [check it works](#checking-a-deployment).
6. Switch to PayPal's live credentials, change `PAYPAL_MODE` to `live` and redeploy.

Changes to environment variables only take effect after a redeploy.

Leave Preview in `demo` mode so that preview deployments can't touch real orders. It can't be left unset, as previews run as production builds.

Functions run in Washington, D.C. by default. Under **Settings > Functions**, choose the region closest to your database, ideally both in or near the UK.

### Postgres

1. Add a Postgres database to the project from the Vercel Marketplace, connected to Production only. Neon sets `DATABASE_URL` for you; with other providers, check that it's set and add it yourself if not.
2. Create the tables, using the production connection string:

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

The schema can safely be run again. When `db/schema.sql` changes, run it before deploying the new code.

### PayPal

Do these steps once for the sandbox and again for live. The two have separate credentials and products.

1. In the [PayPal developer dashboard](https://developer.paypal.com/dashboard/applications), open **Apps & Credentials** and choose **Sandbox** or **Live**. Live credentials need a verified Business (or Premier) account.
2. Create an app, and set its client ID and secret as `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`.
3. Create a catalogue product for each ticket. The IDs must match `ticketConfig` in `lib/tickets.ts`:

   | ID                   | Suggested name     |
   | -------------------- | ------------------ |
   | `STRIDE27-PLAY-FRI`  | Friday player      |
   | `STRIDE27-PLAY-SAT`  | Saturday player    |
   | `STRIDE27-PLAY-SUN`  | Sunday player      |
   | `STRIDE27-WATCH-FRI` | Friday spectator   |
   | `STRIDE27-WATCH-SAT` | Saturday spectator |
   | `STRIDE27-WATCH-SUN` | Sunday spectator   |

   Products with chosen IDs are created through PayPal's API. In a Bash shell, get an access token:

   ```bash
   # For live, use https://api-m.paypal.com
   PAYPAL_API=https://api-m.sandbox.paypal.com

   curl "$PAYPAL_API/v1/oauth2/token" \
     -u "$PAYPAL_CLIENT_ID:$PAYPAL_CLIENT_SECRET" \
     -d "grant_type=client_credentials"
   ```

   Then use the `access_token` it returns to create each product:

   ```bash
   curl "$PAYPAL_API/v1/catalogs/products" \
     -H "Authorization: Bearer ACCESS_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "id": "STRIDE27-WATCH-FRI",
       "name": "Friday spectator",
       "description": "Watch the tournaments on Friday",
       "type": "DIGITAL"
     }'
   ```

Things to know:

- The name and description are shown to buyers. Check names carefully, as PayPal's API doesn't list them among the fields that can be changed later.
- Prices come from `lib/tickets.ts`, not PayPal.
- A ticket without a matching product isn't shown on the site. Products are cached for 5 minutes, so new ones may take a moment to appear.
- No webhooks or return URLs need setting up in PayPal.
- Cancelling an order in the staff tools doesn't refund it. Refunds are made in PayPal.

To pay in the sandbox, use the personal account listed under **Testing Tools > Sandbox Accounts**.

### Resend

1. In [Resend](https://resend.com/domains), add the domain you'll send from. A subdomain such as `tickets.example.com` also works.
2. Add the DNS records Resend shows, and wait for the domain to be verified. This often takes about 15 minutes, but can take up to 72 hours.
3. Create an API key that only has permission to send emails, and set it as `RESEND_API_KEY`.
4. Set `EMAIL_FROM` to a sender on that domain.

### Auth0

Auth0 is optional, but without it there are no accounts **or staff pages**, including check-in.

1. In the [Auth0 dashboard](https://manage.auth0.com), create a **Regular Web Application**.
2. In its settings, replacing `https://example.com` with your `SITE_URL`:
   - Add `https://example.com/auth/callback` to **Allowed Callback URLs**
   - Add `https://example.com` to **Allowed Logout URLs**
3. Set `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID` and `AUTH0_CLIENT_SECRET` from the same page, and generate `AUTH0_SECRET`.
4. Under **User Management > Roles**, create a role named exactly `admin` and assign it to staff. `lib/permissions.ts` says what each role can do.
5. Under **Actions > Library**, create a custom Action with the **Login / Post Login** trigger. This tells the site about people's roles:

   ```js
   exports.onExecutePostLogin = async (event, api) => {
     api.idToken.setCustomClaim(
       "https://puzzlekingdom.co.uk/roles",
       event.authorization?.roles ?? []
     )
   }
   ```

   Keep the `https://puzzlekingdom.co.uk/roles` name whatever your domain is, as the site looks for it.

6. Deploy the Action, then add it to the **Login** flow under **Actions > Flows** and apply the change.
7. If you offer social logins such as Google, replace Auth0's developer keys with your own from each provider. The developer keys are only meant for testing.

Role changes take effect the next time someone logs in. Orders and transferred tickets are only linked to accounts with a verified email address.

### Checking a deployment

In `sandbox` mode:

1. The home page lists all six tickets. If it says they're unavailable, check the PayPal credentials and products.
2. Buying a ticket with a sandbox account returns you to the site, and the ticket arrives by email.
3. Someone with the `admin` role can log in and see the order at `/staff/orders`.

If something fails, the cause is in the Vercel project's logs. Sandbox orders are stored like real ones, so clear them or switch to a new database before going live.

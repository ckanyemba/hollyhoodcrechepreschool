# Hollywood Star Nursery & Pre-School ⭐

*Small Stars… Big Dreams*: website and admin dashboard for Hollywood Star Pre-School, 240 Embassy Building, Bree Street, Johannesburg (ECD ID E10282156 · NPO 054-736).

| Folder    | Stack                                                       | Deploys to          |
| --------- | ----------------------------------------------------------- | ------------------- |
| `client/` | Next.js (App Router), plain CSS                             | Vercel              |
| `server/` | Node.js, Express, MongoDB (Mongoose), Google sign-in, Cloudinary | Vercel (serverless) |

Brand colours: cream background, royal blue, and gold lettering (used on the blue bands, because gold on cream is too faint to read).

## Public website

`/` home · `/about` · `/programs` (Twinkle Stars, Shining Stars, Rising Stars) · `/gallery` (photos & videos from Cloudinary) · `/enroll` · `/contact`

School details, class names and the welcome text are in `client/lib/site.js`. **Opening hours there are a guess, so please confirm them.**

## Admin dashboard (`/admin`)

Staff sign in with Google; only addresses in `ADMIN_EMAILS` get in.

- **Overview**: key numbers, plain-language insights, and charts with forecasts:
  - learners enrolled (with a 3-month forecast), fees collected vs expected (with projection), class capacity and when each class will be full, weekly attendance, enquiries per month, enquiry pipeline
  - foresight lists: fees owing, low attendance, children who will age into the next class within 6 months, birthdays this month
- **Learners**: add/edit learners, guardians, medical notes, monthly fee, status (active / waiting list / left)
- **Register**: daily attendance per class
- **Fees**: who has paid this month, record payments, per-month totals
- **Enquiries**: website enquiries with status, notes, WhatsApp link, and one-click "Enrol as learner"
- **Staff**: staff records and learner-to-staff ratio per class
- **Gallery**: upload photos and videos straight to Cloudinary, add captions, show or hide items on the website, feature items on the home page
- **Settings**: class capacities and default monthly fees (these drive the forecasts)

Forecasts use a weighted linear trend over the last 6 months (recent months count more), so they need at least 3 months of data before they appear.

## Parent portal (`/parents`)

Parents sign in with Google. Access is granted when their Google email matches the **guardian email** on an active or waiting-list learner, so check that address carefully: whoever owns it can see the child's records. One guardian email per learner; siblings with the same email appear together.

Parents can see attendance (last 90 days), monthly fee, payments and any amount owing, read notices (posted in **Admin → Notices**, to everyone or one class), and update their phone, address and the child's medical notes. Edited records are tagged "updated by parent" in **Admin → Learners**.

Removing or changing the guardian email, or marking the child as "Left", ends access immediately. Add `/parents`' site address to the Google OAuth *Authorised JavaScript origins* (same origin as the admin).

## Setup

1. **MongoDB Atlas**: create a cluster and copy the connection string.
2. **Google OAuth**: Google Cloud Console → Credentials → *OAuth client ID* (Web). Add `http://localhost:3000` and the live site URL under *Authorised JavaScript origins*.
3. **Cloudinary**: Dashboard → Settings → API Keys. Copy the cloud name, API key and secret.
4. **Server**
   ```bash
   cd server
   cp .env.example .env   # fill in all values
   npm install
   npm run dev            # http://localhost:4000
   ```
5. **Client**
   ```bash
   cd client
   cp .env.example .env.local
   npm install
   npm run dev            # http://localhost:3000
   ```

### Uploading the photos and videos in `Data/` to Cloudinary

```bash
cd server
npm run upload-media            # uploads ../Data, or pass another folder path
```

Images and videos go to `hollywood-star/gallery/…` and the logo to `hollywood-star/brand/logo`. With `MONGODB_URI` set, each item is also added to the website gallery. It is safe to re-run: anything already uploaded is skipped. Afterwards, use **Admin → Gallery** to add captions, hide photos, or choose featured ones.

`Data/` is git-ignored on purpose, because it contains photos of children. Make sure parents have consented to their children's photos appearing on the public website; anything can be hidden from the Gallery admin.

### Demo data for reviewing the admin

```bash
cd server
npm run seed:demo            # adds fictional demo data
npm run seed:demo -- --reset # re-creates it with dates relative to today
npm run seed:demo:remove     # deletes exactly what the seed created
npm run seed:demo -- --parent-email you@gmail.com   # try the parent portal with your own Google account
```

The seed adds 18 learners (15 active, 2 on the waiting list, 1 who left) with guardians and medical notes, 8 staff, 23 enquiries at every pipeline stage, about 12 months of fee payments (including arrears and a part payment), 14 weeks of attendance, and 4 parent notices. That is enough for every chart, forecast and insight on the Overview to show something.

All people are fictional (`example.com` emails, `000` phone numbers). The seed doesn't touch Settings or gallery media, so the public website is unaffected. Every record it creates is listed in a `demo_seed` collection, so removal never deletes real data. To keep demo data completely separate, point `MONGODB_URI` at a different database name first, e.g. `…mongodb.net/hollywoodstar-demo`.

## SEO

`/sitemap.xml` lists every public page (admin and API excluded; children’s gallery photos are deliberately not listed), and `/robots.txt` points to it. Set the server-only `SITE_URL` on the client project to your real domain (on Vercel it falls back to the production domain). Then submit `https://<your-domain>/sitemap.xml` in Google Search Console.

## Tests

```bash
cd server
npm test
```

Runs the server test suite against a temporary in-memory MongoDB (nothing touches your real database) with Google sign-in simulated. It covers staff and parent sign-in rules, role separation, the parent portal’s access limits, enquiry validation and rate limiting, admin records, settings, fees and forecasts, and the demo seed. The first run downloads a MongoDB binary, so it takes a little longer.

## Deploying to Vercel

Create two Vercel projects from this repo:

- **client**: Root Directory `client`. One env var: `API_URL` (the server's URL). It is server-only: the browser calls the site's own `/api/*` paths and Next.js forwards them to the API, so no `NEXT_PUBLIC_*` variables are needed. The Google client ID is served by the API (`/api/auth/config`).
- **server**: Root Directory `server`. Env vars: everything in `server/.env.example`, with `CLIENT_ORIGIN` set to the client's live URL.

In Atlas, allow network access from `0.0.0.0/0` (Vercel has no fixed IP addresses).

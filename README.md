# Hollyhood Creche Center

Website and admin CRM for Hollyhood Creche Center.

| Folder    | Stack                                        | Deploys to |
| --------- | -------------------------------------------- | ---------- |
| `client/` | Next.js (App Router), plain CSS              | Vercel     |
| `server/` | Node.js, Express, MongoDB (Mongoose), Google sign-in | Vercel (serverless) |

## What's included

**Public site** (`client/app`)
- `/`: home page with hero, reasons to choose the centre, programmes and a call to action
- `/about`: values and a typical day
- `/programs`: Little Sprouts (babies), Busy Bees (toddlers), Bright Buds (preschool), Aftercare
- `/enroll`: how enrolment works, plus an enrolment enquiry form
- `/contact`: address, phone, hours and a contact form

The centre's name, phone, email, address, hours and programmes all live in `client/lib/site.js`. **Replace the placeholder details there before going live.**

**Admin CRM** (`/admin`)
- Staff sign in with Google. Only addresses listed in `ADMIN_EMAILS` get in.
- Counts per status, search, and filters by status and programme
- Open an enquiry to change its status (New → Contacted → Tour booked → Enrolled / Waitlist / Closed), add notes, or delete it

**API** (`server/src`)
- `POST /api/enquiries`: public form submission (rate-limited, with a honeypot field against spam bots)
- `POST /api/auth/google`: swaps a Google ID token for an 8-hour admin session token
- `GET /api/admin/stats`, `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/:id`, `POST /api/admin/enquiries/:id/notes`, `DELETE /api/admin/enquiries/:id`: all admin-only

## Local setup

1. **MongoDB**: create a free cluster on MongoDB Atlas (or run Mongo locally) and copy the connection string.
2. **Google OAuth**: in Google Cloud Console → APIs & Services → Credentials, create an *OAuth client ID* (Web application). Add `http://localhost:3000` (and later your production URL) under *Authorised JavaScript origins*.
3. **Server**
   ```bash
   cd server
   cp .env.example .env   # fill in the values
   npm install
   npm run dev            # http://localhost:4000
   ```
4. **Client**
   ```bash
   cd client
   cp .env.example .env.local   # fill in the values
   npm install
   npm run dev                  # http://localhost:3000
   ```

## Deploying to Vercel

Create two Vercel projects from this repo:

- **client**: Root Directory `client`. Env vars: `NEXT_PUBLIC_API_URL` (the server's URL) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **server**: Root Directory `server`. Env vars: `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `JWT_SECRET`, and `CLIENT_ORIGIN` (the client's production URL; separate several with commas).

`server/vercel.json` sends every request to `server/api/index.js`, which wraps the Express app. In Atlas, allow access from `0.0.0.0/0` (Vercel has no fixed IP addresses).

# Cedar Healthcare public website

Responsive React + Vite implementation of the Cedar public website design, with a private admin console for care requests, page content, testimonials, and newsletters. Form submissions are validated and saved by one server-side Vercel API function that dispatches to private handler modules; Resend sends branded notifications when configured.

The client source is organized into `src/components/`, `src/pages/`, and `src/styles/`.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev` from the repository root to start the Vite development server and local caregiver application/status APIs.

The public pages need the public Supabase URL and publishable key to load published stories and CMS content. Form submissions require the server-side Supabase service-role setting; email notifications and newsletter sends also need the server-side Resend settings below.
Use `npx vercel dev` when you need to run all Vercel API functions locally.

## Supabase and Resend setup

1. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Cedar Supabase project's SQL editor. This single SQL file contains the full schema, idempotent table updates, and backfills for existing records, including the structured `referrals` table, caregiver reference codes/gender, the nullable `care_requests.whatsapp_number` column, and daily anonymous visitor aggregates. It converts a legacy UUID `site_content.id` to the integer singleton ID expected by the admin console while preserving and merging its saved draft/published content. It also creates the content image bucket; images are public to view and only the allowlisted admin can upload or update them. Re-run the updated schema in existing projects before deploying changes that add tables.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`. Set `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY` for server-side email. Use the verified `support@cedarhealthcarehome.com` address as `RESEND_FROM_EMAIL`. `CARE_REQUEST_RECIPIENT` accepts comma- or semicolon-separated addresses; support, admin, and info inboxes are included for care requests, referral submissions, testimonial reviews, and caregiver application notifications, with the Cedar Gmail copied by BCC. `PUBLIC_SITE_URL` and `EMAIL_LOGO_URL` optionally override the defaults used in branded email footers and caregiver status links. Public form APIs validate the request origin against `PUBLIC_SITE_URL`; add comma-separated preview or alternate site origins to `PUBLIC_SITE_ALLOWED_ORIGINS` if those deployments need to accept form submissions.
3. Keep the Supabase service role key and Resend key on the server. Do not add a `VITE_` prefix to either secret.
4. Confirm the administrator's Supabase Auth user ID is `bb9a9a8e-83b6-4c7a-b101-dcfdfe9fd20c`. The console has no public sign-up flow; the UI, API, and RLS allow only this exact identity.
5. Supabase Auth verifies and stores passwords server-side. Do not hash passwords in the browser or store them in the app; never put the service-role key in a `VITE_` variable.
6. Verify the sender domain/address in Resend before sending live mail.
7. Admin Mail reads the existing Info, Admin, and Support inboxes from Resend; it does not create inboxes or depend on Google Workspace. For Resend to receive new messages at the Cedar domain, enable receiving for that domain in Resend or use forwarding from the current mail provider. Changing MX records can affect any existing mailbox provider, so do not change them unless that routing change is intended.
8. To connect the client portal when its URL is available, set `VITE_CLIENT_APP_URL`.

The service-role key is used only by Vercel server routes and never goes to the browser. Anonymous users cannot read or directly write caregiver applications, care requests, subscriber records, or unpublished stories. Public forms are rate limited using the Supabase-backed `api_rate_limits` table and reject requests from unapproved origins; run the schema after applying these changes so the rate-limit RPC and tightened policies are installed. RLS lets the allowlisted admin UID manage those records and lets the public read only published testimonials/content. The `testimonials` table should contain only stories Cedar has permission to publish.

The admin Visitor tracker stores anonymous daily totals by page or section, device category, and coarse country/region when available. It does not create visitor IDs or store raw IP addresses or full user-agent strings; totals expire after 30 days. Admins can delete an aggregate group, but the data cannot identify or delete one visitor's activity. Run the updated schema before deploying this feature.

## Deploy

Import the repository root as the Vercel project root, add the server-side environment variables in the Vercel project settings, then deploy. Vercel serves the Vite build and the functions in `api/`.

## Search engine metadata

The home, privacy, terms, and caregiver status routes are built as separate HTML entry points so each route serves its own initial title, description, canonical URL, and social metadata. The privacy and terms metadata lives in `privacy.html` and `terms.html`; keep those files aligned with the route content if it changes. `public/robots.txt` points crawlers to `public/sitemap.xml`, which lists only public pages. The caregiver status route is excluded from indexing in both its HTML and Vercel response headers.

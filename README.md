# Sésame

A "services à la personne" business in Troyes and the communes around it, and
nowhere else: home help and companionship, for everyone. Older people are the
first public, not the only one: people with a disability, people recovering
from an operation and busy households are just as welcome, and no page may
suggest otherwise. The whole site is about Troyes, and every page says so. One codebase covers the public site, the qualification quiz, the
client space and the admin space of the team. French only. Domains:
allosesame.com (site and client space) and admin.allosesame.com (admin space).

Next.js 16 (App Router, Cache Components) · Tailwind CSS 4 · Supabase · Vercel

## The three offers

| Offer | What it is | Price |
| --- | --- | --- |
| Compagnie ponctuelle | A visit or an outing, on request, no subscription. | 35 € an hour |
| Compagnie hebdomadaire | The same person, one hour every week. | from 129 € a month |
| Aide à domicile | Help with daily life: cleaning, shopping, garden, meals, transport. | quoted |

Prices live in `src/lib/site.ts`. Nothing is free to try: every page invites
visitors to get in touch (`/contact`).

Sésame is a declared "services à la personne" business, so clients get half of
what they pay back as a tax credit. The pages say "50 % de crédit d'impôt sur
les prestations éligibles" (`taxCredit` in `src/content/home.ts`) and show the
price after the credit. The credit only covers the services the law lists, and
within yearly ceilings: keep that reserve in every sentence. The declaration
number goes in `NEXT_PUBLIC_SAP_NUMBER` and appears in the legal notice.

Sésame does not provide care. No page may describe washing, dressing, getting
up or going to bed, medication, or any other care act.

## What is where

| URL | What |
| --- | --- |
| `/` | Home, and the page about Troyes: offers, services, places, area served. |
| `/compagnie` | Companionship: what it is, the two formulas with their prices, the activities. |
| `/compagnie/promenades-sorties` | A companionship activity. Six pages. |
| `/aide-a-domicile` | The home-help offer. |
| `/aide-a-domicile/jardinage` | A home-help service. Nine pages. |
| `/aide-a-domicile-personnes-agees` | Home help for older people. |
| `/aide-a-domicile-handicap` | Home help for people with a disability or reduced mobility. |
| `/contact` | Contact form: a few questions, then the contact details. Stores a lead with a fit score. |
| `/connexion`, `/compte` | Passwordless sign-in and client space. |
| `/compte/rapports` | Every visit report of a client, ten per page. |
| `admin.allosesame.com` | The admin space of the team. See below. |
| `/mentions-legales`, `/confidentialite` | Legal pages. |

## Local SEO

Everything a search engine reads is generated from five content files:

- `src/content/troyes.ts`: the area served (districts, neighbouring communes),
  the places named on the pages, and one paragraph per offer and per service
  that could only have been written about Troyes.
- `src/content/offers.ts`: the three offers.
- `src/content/services.ts`: the fifteen services.
- `src/content/compagnie.ts`: the companionship page.
- `src/content/audiences.ts`: the two pages written for a public, and the
  "for whom" cards.

Each page has its own title, description, canonical URL, breadcrumb and
structured data: `LocalBusiness` on the home page, `Service` (with Troyes and
its communes as the area, and an audience only on the two public pages) on
every other page,
plus `FAQPage` and `BreadcrumbList`. `src/app/sitemap.ts` lists them all.

The keyword research behind the titles is in `docs/seo/` (in French). What
comes from it:

- The home page targets "services à la personne Troyes", and names "aide à
  domicile" and "compagnie" in its title.
- `/aide-a-domicile` targets "aide à domicile Troyes", the first local search by
  far. The offer was first called "Conciergerie senior": almost nobody searches
  for that, and in Troyes "conciergerie" means holiday-let management. The code
  still calls the category `conciergerie`.
- `/compagnie` targets "dame de compagnie", the words people type.
- Service pages use the searched name of the service ("garde de nuit", "portage
  de repas", "aide ménagère", "répit des aidants") and name no public in their
  title: "Aide ménagère à domicile à Troyes", not "… pour personnes âgées".

**The searches made for an older person are still worth winning**, and they are
many ("aide à domicile personnes âgées": 3,600 a month in France). They are
carried by:

- `/aide-a-domicile-personnes-agees`, the page written for them;
- on every service page, a block titled "<service> : pour les personnes âgées",
  with one sentence of its own (`seniors` in `services.ts`) and a link to that
  page. A second block does the same for disability and reduced mobility.

When writing about older people, say "personnes âgées" rather than "seniors":
few people type the other word, except for computer help.

A home-help page also says in which situations the service fits (`fits`) and
what Sésame does not take on (`notFor`): end-of-works cleaning, landscaping,
taxi rides. It lives under `/aide-a-domicile/`, and links back to the offer
and to its sibling services.

## Photographs

`node scripts/generate-photos.mjs` regenerates the photographs in
`public/images` with the OpenAI image API (`OPENAI_API_KEY` in `.env.local`).
`--only jardinage,hero` redoes some of them, and `--out <folder>` writes them
somewhere else, to look at them before replacing anything. The prompts are in
the script: pictures that look like a real photo shoot in Troyes, bright and
warm, nobody posing, nothing that looks like care. The people helped are not
all old: some pictures show an adult in a wheelchair, someone with an arm in a
cast, a household at work. `hero-compagnie` is the reference for the mood.

## Logo and icons

The logo and the icon are in `public/brand`. The wordmark is drawn inline by
`src/components/ui/logo.tsx`, from the outline copied into `logo-path.ts`.
`node scripts/generate-icons.mjs` rebuilds the favicon and the home-screen
icons in `src/app` from `public/brand/icon-sesame.png`.
After changing a picture, update its `alt` where it is used (`services.ts`,
`offers.ts`, `audiences.ts`, the home hero in `sections.tsx`).

Outside the code, the site needs a Google Business Profile with the same name,
address and phone as the site (`.env`).

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

The public pages and the quiz steps work without Supabase. Sending the quiz,
signing in, the client space and the admin space need the database below.

To look at the admin space and the client space without a database, on sample
data kept in memory:

```bash
CRM_DEMO=1 npm run dev
```

Then open `http://admin.localhost:3000` (a switch in the sidebar shows the space
as an administrator or as a home helper) and `http://localhost:3000/compte`
(the client space of the first sample client). Nothing is saved, and the
variable is ignored in production.

## Set up Supabase

1. Create a project at supabase.com.
2. In the SQL editor, run the files of `supabase/migrations/` in order. Every
   table, type and function is prefixed with `ladoalado_` (the first name of the
   project, kept so a running database is not broken), and nothing is added to
   `auth.users`, so it is safe in a project shared with other apps. The files
   after the first one bring an older database up to date; they are harmless
   to run on a new one.
3. Copy the project URL, the publishable key and the secret key into `.env.local`.
4. Authentication → URL configuration: set the site URL and add
   `http://localhost:3000/auth/callback`, `https://allosesame.com/auth/callback`,
   `http://admin.localhost:3000/auth/callback` and
   `https://admin.allosesame.com/auth/callback` to the redirect URLs.
5. Make yourself staff **before** signing in for the first time:

   ```sql
   insert into public.ladoalado_staff_emails (email) values ('you@example.com');
   ```

   Already signed in? Run
   `update public.ladoalado_profiles set role = 'staff' where email = 'you@example.com';`

## E-mails

The app writes and sends the sign-in e-mail itself, through Resend
(`src/lib/email.ts`): Supabase only makes the one-time token
(`requestMagicLink` in `src/lib/actions/auth.ts`). Nothing is configured in
Supabase for this.

1. Create an account at resend.com, add the domain `allosesame.com` and copy the
   DNS records it shows to the registrar.
2. Create an API key (sending access) and set `RESEND_API_KEY` in `.env.local`
   and in Vercel. `EMAIL_FROM` changes the sender
   (`Allo Sésame <connexion@allosesame.com>` by default; an address alone keeps
   the name "Allo Sésame").
3. Run `supabase/migrations/20261204000000_login_links.sql`: it caps the
   sendings (one a minute and five an hour per address, ten an hour per asker,
   300 a day in all), which Supabase no longer does for us.

Until both the key and the migration are there, Supabase sends its own e-mail
as before: in English, a few per hour at most, and with a link that only works
in the browser it was asked from. The link the app sends works from any device.

When someone sends the contact form, the administrators get an e-mail with the
request and a link to it in the admin space (`src/lib/notify.ts`). It goes to
every address listed on "Équipe et accès", never to the home helpers, and is
sent after the visitor has their answer: a notice that fails is logged and
never breaks the form. Past 20 requests in an hour, notices stop until it calms
down. Needs `RESEND_API_KEY`; there is no notice without it. A text message can
go out too: see "Text messages" below.

The link opens the account, so it only ever points to one of our own addresses
(`trustedOrigin` in `src/lib/crm/host.ts`). The link is valid for as long as
Supabase says (Authentication → Emails → "Email OTP expiration", one hour by
default): change the sentence in the e-mail if you change that.

## Text messages

When someone sends the contact form, the phones listed in `NOTIFY_SMS_TO` also
get a text message: the name, the number to call back and the town (`textTeam`
in `src/lib/notify.ts`). It goes through Brevo (`src/lib/sms.ts`), on the same
terms as the e-mail, and stops sooner: past 5 requests in an hour. Either one
works without the other.

1. Create an account at brevo.com and buy SMS credits (about 0.045 € HT per SMS
   to France when this was written; the credits do not expire).
2. SMTP & API → API keys: create a key and set `BREVO_API_KEY`, then
   `NOTIFY_SMS_TO`, in `.env.local` and in Vercel.

Phones show "AlloSesame" as the sender (`SMS_SENDER` changes it). When the
credits run out, the text messages stop and the e-mail still goes: Brevo's
refusal is in the logs. Messages are written in the plain SMS alphabet ("ç"
becomes "c"): one accent outside it would make each message cost two or three
SMS.

## Deploy on Vercel

Import the repository, add the variables from `.env.example`, and set
`NEXT_PUBLIC_SITE_URL` to `https://allosesame.com`. Fill in the address and the
legal variables: the legal page shows "à compléter" for each missing one.

Add both domains to the same project: `allosesame.com` and
`admin.allosesame.com` (a CNAME record at the registrar). There is nothing else
to configure: `src/proxy.ts` reads the host of each request.

Run the new files of `supabase/migrations/` **before** deploying code that
needs them. Until `20261202000000_admin_space.sql` has run, the admin space
shows a page that says so, and the client space keeps working without the
reports.

## The admin space

`admin.allosesame.com`, for the team. Its pages live in `src/app/admin` and are
served at the root of the admin host: `/admin/clients` in the code is
`admin.allosesame.com/clients` in the browser, and `/admin` on the public site
redirects there. It has its own design system (`src/app/admin/crm.css`, scoped
under `.crm`, light and dark), apart from the public site's.

| Page | What it shows |
| --- | --- |
| Accueil | Today's visits, tasks, requests waiting for an answer, latest reports, alerts. |
| Alertes | What needs attention, worked out from the data each time (`src/lib/crm/alerts.ts`). |
| Tâches | To-do list of the team, linked to clients and requests. |
| Planning | Visits to come, to close and past; planning one or a weekly series. |
| Rapports | The visit reports, with the ones a helper flagged. |
| Demandes | Requests from the contact form, as columns or as a table. |
| Clients | The records: details, formula, visits, reports, requests, notes, tasks. |
| Intervenants | The home helpers, their week and their reports. |
| Statistiques, Audience | Activity of the business; visits of the public site. |
| Équipe et accès | Who gets in, and as what. |

Two kinds of people sign in there, with the same passwordless link as clients:

- **Administrators** (`role = 'staff'`) see everything. Add or remove them on
  the "Équipe et accès" page.
- **Home helpers** get in as soon as the e-mail on their record (Intervenants)
  matches the one they sign in with; making the record inactive closes the
  door. They see their visits, the clients they visit (address, access,
  preferences, emergency contact; never the prices or who pays) and write a
  report after each visit.

A **report** has a text for the client, the services done, and three things
for the team only: how the visit went, a note, and a "needs attention" flag
that raises an alert. Once published, the client reads it in their space; the
person who pays reads it only when the client has agreed (a box in "Mes
préférences"). A helper can edit their own report; administrators can edit
and delete any.

Sessions are per address: signing in on allosesame.com does not sign you in on
admin.allosesame.com.

A Server Action of the admin space must not call `redirect()`: Next.js renders
the destination without going through the proxy, so the public page of the
same path would be shown. Return to the client and navigate from there (see
`SignOutButton`). And every page folder needs its `loading.tsx`.

## How it fits together

- **Business facts**: `src/lib/site.ts` holds the name, the prices and the
  meeting length. Phone, e-mail, address and legal details come from the
  environment and are hidden when empty.
- **Interface strings**: `src/i18n/fr.ts` (quiz, sign-in, client space). The
  admin space keeps its wording next to its screens.
- **Design system**: tokens in `src/app/globals.css`, components in
  `src/components/ui`. Public pages use large type and 48px targets for older
  readers. The admin space has its own, denser system.
- **Qualification**: `computeFit` in `src/lib/quiz.ts`: needs daily assistance
  → `review`; lives outside Troyes and its surroundings → `waitlist`;
  otherwise `qualified`.
- **Audience measurement**: in house, without cookies or third parties. The
  public pages report each page shown and each step of the contact form reached
  to `/api/visit`; the lead action records the sent form itself. A visitor is a
  hash of the day, the IP address and the browser (`src/lib/audience.ts`): it
  changes every day and neither part is stored, so a returning person counts
  once a day. Bots and signed-in people (the team) are left out, only the live
  site is measured (`AUDIENCE_IN_DEV=1` to try it locally), and events are
  deleted after 25 months. `ladoalado_audience()` does the counting; the page
  is "Audience" in the admin space. The privacy page describes all of this: keep the two in
  step.
- **Google Ads conversions**: the public site, and only it, loads the Google
  tag (`src/components/site/google-ads.tsx`), which keeps the ad click in a
  cookie. Two conversions are sent to the campaign (`src/lib/ads.ts`): a
  request stored by the lead action, except those from outside the area served,
  and a click on a phone number. Only the live site loads the tag
  (`NEXT_PUBLIC_ADS_IN_DEV=1` to try it locally). There is no consent banner
  yet; the privacy page says the tag is there. The `utm_source` of the ad is
  kept in memory for the visit and stored with the request ("Origine" in the
  admin space), which gives a second count to compare with Google's.
- **Data access**: staff read and write through row-level security. Clients
  never read tables directly: `ladoalado_my_account()`, `ladoalado_my_reports()`,
  `ladoalado_create_request()` and `ladoalado_update_my_preferences()` decide
  what a beneficiary or a payer may see. Home helpers never read tables either:
  `ladoalado_companion_agenda()`, `ladoalado_companion_client()`,
  `ladoalado_team_reports()` and `ladoalado_save_report()` give them their
  visits, their clients and the reports, and nothing else. The admin space
  reads through one interface (`src/lib/crm/store.ts`), with a Supabase and a
  sample-data implementation. A payer sees the encounters only when
  the beneficiary has chosen to share them.

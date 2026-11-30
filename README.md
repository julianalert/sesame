# Sésame

A "services à la personne" business in Troyes and the communes around it, and
nowhere else: home help and companionship, for everyone. Older people are the
first public, not the only one: people with a disability, people recovering
from an operation and busy households are just as welcome, and no page may
suggest otherwise. The whole site is about Troyes, and every page says so. One codebase covers the public site, the qualification quiz, the
client space and the CRM. French only. Domain: allosesame.com.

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
| `/admin` | CRM: dashboard, leads, clients, encounters, companions. Staff only. |
| `/admin/audience` | Visitors, the funnel from a visit to a sent request, pages and sources. |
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
signing in, the client space and the CRM need the database below.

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
   `http://localhost:3000/auth/callback` and `https://allosesame.com/auth/callback`
   to the redirect URLs.
5. Make yourself staff **before** signing in for the first time:

   ```sql
   insert into public.ladoalado_staff_emails (email) values ('you@example.com');
   ```

   Already signed in? Run
   `update public.ladoalado_profiles set role = 'staff' where email = 'you@example.com';`

Supabase's built-in mailer is rate-limited to a few e-mails per hour. Connect an
SMTP provider (Authentication → Emails) before real clients sign in.

## Deploy on Vercel

Import the repository, add the variables from `.env.example`, and set
`NEXT_PUBLIC_SITE_URL` to `https://allosesame.com`. Fill in the address and the
legal variables: the legal page shows "à compléter" for each missing one.

## How it fits together

- **Business facts**: `src/lib/site.ts` holds the name, the prices and the
  meeting length. Phone, e-mail, address and legal details come from the
  environment and are hidden when empty.
- **Interface strings**: `src/i18n/fr.ts` (quiz, sign-in, client space, CRM).
- **Design system**: tokens in `src/app/globals.css`, components in
  `src/components/ui`. Public pages use large type and 48px targets for older
  readers; the CRM uses a denser scale.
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
  is `/admin/audience`. The privacy page describes all of this: keep the two in
  step.
- **Data access**: staff read and write through row-level security. Clients
  never read tables directly: `ladoalado_my_account()`,
  `ladoalado_create_request()` and `ladoalado_update_my_preferences()` decide
  what a beneficiary or a payer may see. A payer sees the encounters only when
  the beneficiary has chosen to share them.

# Amortigage

Website and online mortgage application for Amortigage. Plain HTML, CSS and JavaScript, built into static pages by a small Node script (no dependencies) and hosted on Vercel.

## Pages

| URL | What it is |
| --- | --- |
| `/` | Home: hero, equity house calculator, mortgage types, how it works, FAQ |
| `/calculator/` | Full calculator: equity house, payoff planner, chart and year-by-year schedule |
| `/mortgages/` | Overview of mortgage types and key terms |
| `/mortgages/buying/` | Buying, with a down payment and default insurance calculator |
| `/mortgages/refinancing/` | Refinancing, with an "equity you can access" calculator |
| `/mortgages/renewal/` | Renewal, with a "when to start shopping" date tool |
| `/mortgages/home-equity/` | HELOC, with a borrowing limit and interest-only payment tool |
| `/how-it-works/` | Process timeline, documents checklist, broker vs bank |
| `/faq/` | All questions, grouped by topic |
| `/contact/` | Contact form and contact details |
| `/apply/` | The application (see below) |
| `/privacy/` | Privacy policy |
| `404.html` | Not-found page |

## The application (`/apply/`)

A six-step flow: goal, property, income, debts and credit, contact details, review and send.

- Questions change with the answers (buying vs refinancing, co-applicant, employment type).
- Each step is checked before moving on, with a summary of what to fix.
- Answers save on the device as you go (kept 30 days), with a "Welcome back" banner and Start over.
- Each step has its own URL (`/apply/#income`), so the browser Back button works.
- Product pages link with the goal preselected (`/apply/?goal=refi`), and calculator numbers prefill the price and down payment.
- A live estimate of the mortgage amount and payment shows beside the form.
- On send it posts JSON to `applyEndpoint` and shows a confirmation with a reference number.

## Editing

Edit files in `src/`, never the generated `.html` files in the root, then rebuild:

```bash
node build.mjs
```

- `src/pages/` holds the pages. The first line of each is a JSON comment with its title, description, nav item and scripts.
- `src/partials/` holds the shared header, footer, calculator and call-to-action sections.
- `src/site.json` holds business details. Empty values are left off the site.
- `assets/css/styles.css` holds all styles. `assets/js/` holds the scripts: `mortgage.js` (shared math), `calculator.js`, `tools.js`, `apply.js`, `contact.js`, `site.js` and `config.js`.

Commit the rebuilt files. Vercel deploys the repository root to https://www.amortigage.com on every push to `main` (settings in `vercel.json`; no build step runs on Vercel). To preview locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Before launch

1. **Connect the forms.** Set `applyEndpoint` and `contactEndpoint` in `assets/js/config.js` to your backend or a form service such as Formspree. Until then the forms run in test mode and say that nothing was sent. Applications contain personal financial information, so the receiving service must be secure and suitable for it.
2. **Add business details** in `src/site.json` (brokerage name, licence number, phone, email, address, hours), then run `node build.mjs`. They appear in the footer, the contact page and the application footer.
3. **Have the privacy policy reviewed** by your lawyer or compliance officer. The current text is a plain-language draft.
4. **Confirm the claims** match how you work: reply within one business day, single credit check, no cost to the client, rate holds of 90 to 120 days.
5. **Domain:** the site runs at `www.amortigage.com`; `amortigage.com` redirects to it. DNS is at GoDaddy: an A record for `@` to `76.76.21.21` and a CNAME for `www` to `cname.vercel-dns.com`. If the domain ever changes, update it in Vercel and `url` in `src/site.json`, then rebuild.

## Calculator notes

- Canadian fixed-rate mortgages compound semi-annually; the monthly option is for variable or US-style loans.
- Payment frequencies: monthly, bi-weekly, weekly and the accelerated versions (monthly payment ÷ 2 or ÷ 4).
- Minimum down payment: 5% up to $500k, 10% of the part from $500k to $1.5M, 20% at $1.5M and up. Default insurance (2.8% to 4%) is added under 20% down.
- Refinance up to 80% of value; HELOC up to 65% of value, and mortgage plus HELOC up to 80%.

## Design

Clean and modern with light claymorphism: soft two-sided shadows and a faint inner highlight on cards, buttons and inputs, 12–24px corners, and Geist for all text (Google Fonts). Photos are from [Unsplash](https://unsplash.com/license) and stored in `assets/img/`.

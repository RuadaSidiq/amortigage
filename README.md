# Amortigage

Marketing site and mortgage calculator for Amortigage. Plain HTML, CSS and JavaScript with no build step.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html`: page content (equity house hero, mortgage types, payoff planner, how it works, bank comparison, FAQ, apply form, footer)
- `styles.css`: layout and theme (light and dark, brand blue `#095392`, grey `#8a8e93`)
- `app.js`: amortization math, chart, schedule, tabs and form validation
- `assets/`: logo and house mark

## Calculator

- Canadian fixed-rate mortgages compound semi-annually; the monthly option is for variable or US-style loans.
- Payment frequencies: monthly, bi-weekly, weekly and the accelerated versions (monthly payment ÷ 2 or ÷ 4).
- Default insurance (2.8% to 4%) is added when the down payment is under 20% and the price is under $1.5M. It also warns when the down payment is below the minimum.

## Before launch

- Connect the apply form (`#apply-form` in `app.js`) to a backend or form service. It only validates right now.
- Add your brokerage licence numbers, phone and email to the footer.
- Add real client reviews, if you want them, from a source you can link to.

## Design

Clean and modern with a light touch of claymorphism: soft two-sided shadows and a faint inner highlight on cards, buttons and inputs, 12–24px corners, and Geist for all text (Google Fonts).

- **Hero:** white background, headline and buttons on the left, the house photo on the right with rounded corners, set in the white space.
- **Equity section:** sliders for price, down payment, rate and amortization beside a drawing of the house that fills with blue as you drag through the years.
- **Payoff planner:** payment frequency, extra payments and compounding. One square per year of the amortization; years you no longer pay turn yellow. Includes a principal vs interest chart and a year-by-year schedule you can copy as CSV.
- Both tools share one set of numbers, remembered in the browser.

Photos are from [Unsplash](https://unsplash.com/license) and stored in `assets/img/`.

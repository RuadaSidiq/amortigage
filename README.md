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

Claymorphism: soft, raised clay surfaces in a periwinkle blue, with pressed-in wells for inputs. Headings use Lexend and body text uses Nunito Sans (Google Fonts).

- **Equity house (hero):** a clay house that fills with brand blue as you own more of your home. Drag the year slider to scrub through the mortgage. Price, down payment, rate and amortization sliders sit beside it.
- **Payoff planner:** payment frequency, extra payments and compounding. One bead per year of the amortization; years you no longer pay turn yellow. Includes a principal vs interest chart and a year-by-year schedule you can copy as CSV.
- Both tools share one set of numbers, remembered in the browser.

Photos are from [Unsplash](https://unsplash.com/license) and stored in `assets/img/`.

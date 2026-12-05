// Small calculators on the mortgage pages: down payment, refinance access, renewal window, HELOC limit.
{
const {money, minDown, premiumRate, monthly, parse, group, saved} = window.Mortgage;
const RATE = 4.29, YEARS = 25;

const tools = {
  down(f, v, out) {
    const price = parse(v.price), down = parse(v.down);
    const md = minDown(price), short = down < md - 0.5;
    const pr = short || down >= price ? 0 : premiumRate(price, down);
    const base = Math.max(0, price - down), ins = base * pr, amt = base + ins;
    out.min = price ? money(md) : '-';
    out.ins = ins ? money(ins) + ' (' + (pr * 100).toFixed(1) + '%)' : '$0';
    out.amt = money(amt);
    out.rate = RATE.toFixed(2) + '%';
    out.pay = amt && !short ? money(monthly(amt, RATE, YEARS)) : '-';
    out.note = !price ? 'Enter a price to see your minimum.'
      : short ? 'Below the minimum. You need at least ' + money(md) + ' down at this price.'
      : price >= 1500000 && down < price * 0.2 ? 'At $1.5 million or more you need 20% down.'
      : pr ? 'Under 20% down, so default insurance is added to your mortgage.'
      : 'With 20% or more down, no default insurance is needed.';
    f.classList.toggle('is-bad', short && !!price);
  },
  refi(f, v, out) {
    const value = parse(v.value), bal = parse(v.balance);
    const max = value * 0.8, avail = Math.max(0, max - bal);
    out.max = money(max); out.equity = money(Math.max(0, value - bal)); out.avail = money(avail);
    out.note = !value ? 'Enter your home value.' : avail <= 0
      ? 'Your balance is above 80% of the value, so a refinance can\'t add money right now. A rate change at renewal may still help.'
      : 'Before the break penalty, legal and appraisal costs.';
  },
  heloc(f, v, out) {
    const value = parse(v.value), bal = parse(v.balance), use = parse(v.use), rate = parse(v.rate);
    const limit = Math.max(0, Math.min(value * 0.65, value * 0.8 - bal));
    const used = Math.min(use, limit);
    out.limit = money(limit);
    out.pay = money(used * rate / 100 / 12) + ' a month';
    out.note = !value ? 'Enter your home value.' : limit <= 0
      ? 'Your mortgage is above 80% of your home\'s value, so there\'s no room for a line yet.'
      : use > limit ? 'That\'s more than your limit, so the payment shown is on ' + money(limit) + '.'
      : 'Interest only, on ' + money(used) + ' drawn.';
  },
  renew(f, v, out) {
    if (!v.date) { out.start = '-'; out.days = '-'; out.note = 'Pick your renewal date to see your window.'; return; }
    const d = new Date(v.date + 'T12:00'), today = new Date(); today.setHours(12, 0, 0, 0);
    const start = new Date(d); start.setDate(start.getDate() - 120);
    const days = Math.round((d - today) / 864e5);
    const fmt = x => x.toLocaleDateString('en-CA', {month: 'long', day: 'numeric', year: 'numeric'});
    out.start = fmt(start); out.days = days < 0 ? 'Passed' : String(days);
    out.note = days < 0 ? 'Your date has passed. Talk to us now; you may be in a short-term or open mortgage.'
      : days <= 120 ? 'You\'re in your window now. This is the time to compare offers.'
      : 'Come back on ' + fmt(start) + ', or apply now and we\'ll remind you.';
  }
};

document.querySelectorAll('[data-tool]').forEach(box => {
  const f = box.querySelector('form'), run = tools[box.dataset.tool];
  // Start from the calculator's numbers if this person has used it
  const s = saved();
  if (box.dataset.tool === 'down' && s && s.price) {
    f.elements.price.value = group(s.price);
    f.elements.down.value = group(Math.round(s.price * s.downp / 100));
  }
  function update() {
    const v = Object.fromEntries([...f.elements].filter(el => el.name).map(el => [el.name, el.value]));
    const out = {};
    run(f, v, out);
    Object.entries(out).forEach(([k, t]) => { const el = f.querySelector('[data-out="' + k + '"]'); if (el) el.textContent = t; });
  }
  f.addEventListener('input', update);
  f.querySelectorAll('[inputmode=numeric]').forEach(el => el.addEventListener('blur', () => { el.value = group(parse(el.value)); }));
  update();
});
}

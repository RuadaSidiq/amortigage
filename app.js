{
const $ = id => document.getElementById(id);
const money = (v, d = 0) => '$' + Math.abs(v).toLocaleString('en-CA', {minimumFractionDigits: d, maximumFractionDigits: d});
const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'k' : '$' + Math.round(v);
const radio = name => document.querySelector('input[name="' + name + '"]:checked').value;
const setRadio = (name, v) => { const el = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); if (el) el.checked = true; };

const FREQ = {
  monthly:     {m: 12, label: 'Monthly payment', per: 'per month'},
  biweekly:    {m: 26, label: 'Bi-weekly payment', per: 'every two weeks'},
  accbiweekly: {m: 26, acc: 2, label: 'Accelerated bi-weekly payment', per: 'every two weeks'},
  weekly:      {m: 52, label: 'Weekly payment', per: 'per week'},
  accweekly:   {m: 52, acc: 4, label: 'Accelerated weekly payment', per: 'per week'}
};
const DEFAULTS = {price: 650000, downp: 20, rate: 4.29, years: '25', freq: 'monthly', extra: 0, comp: 'ca', year: 10};
const KEY = 'amortigage-v2';

// Rate per payment period from the quoted annual rate and how it compounds
const periodRate = (r, m, comp) => r === 0 ? 0 : comp === 'ca' ? (1 + r / 2) ** (2 / m) - 1 : (1 + r / 12) ** (12 / m) - 1;
const pmt = (P, i, n) => i === 0 ? P / n : P * i / (1 - (1 + i) ** -n);
// Canadian minimum down payment and default-insurance premium
const minDown = p => p <= 500000 ? p * 0.05 : p < 1500000 ? 25000 + (p - 500000) * 0.10 : p * 0.20;
const premiumRate = (p, d) => {
  if (p <= 0 || p >= 1500000 || d / p >= 0.2) return 0;
  const s = d / p;
  return s >= 0.15 ? 0.028 : s >= 0.10 ? 0.031 : 0.04;
};

function simulate(P, i, pay, m) {
  const years = [];
  let bal = P, n = 0, tot = 0;
  while (bal > 0.005 && n < m * 60) {
    const int = bal * i, prin = Math.min(pay - int, bal);
    if (prin <= 0) return null;
    bal -= prin; tot += int;
    const y = Math.floor(n / m);
    if (!years[y]) years[y] = {p: 0, i: 0, bal: 0};
    years[y].p += prin; years[y].i += int; years[y].bal = bal;
    n++;
  }
  return {years, n, tot};
}
const span = mo => {
  const y = Math.floor(mo / 12), r = mo % 12, out = [];
  if (y) out.push(y + (y === 1 ? ' year' : ' years'));
  if (r) out.push(r + (r === 1 ? ' month' : ' months'));
  return out.join(' ') || 'less than a month';
};
const fillRange = el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%');

let R = null;

function read() {
  return {
    price: +$('price').value, downp: +$('downp').value, rate: +$('rate').value, years: +radio('years'),
    freq: radio('freq'), extra: +$('extra').value, comp: $('comp').value, year: +$('year').value
  };
}

function calc() {
  const s = read(), f = FREQ[s.freq];
  const down = Math.round(s.price * s.downp / 100);
  const base = s.price - down, pr = premiumRate(s.price, down), premium = base * pr, P = base + premium;

  $('price-out').textContent = money(s.price);
  $('down-out').textContent = s.downp + '% (' + money(down) + ')';
  $('rate-out').textContent = s.rate.toFixed(2) + '%';
  $('extra-out').textContent = money(s.extra);
  document.querySelectorAll('input[type=range]').forEach(fillRange);

  const warns = [], md = minDown(s.price);
  if (down < md - 0.5) warns.push('At this price the minimum down payment is ' + money(md) + ' (' + Math.ceil(md / s.price * 100) + '%).');
  if (pr && s.years > 25) warns.push('Insured mortgages over 25 years are limited to first-time buyers and new builds.');
  $('warn').hidden = !warns.length; $('warn').textContent = warns.join(' ');
  $('amt').textContent = money(P);
  $('ins-row').hidden = !premium; $('ins').textContent = money(premium);

  const i = periodRate(s.rate / 100, f.m, s.comp);
  const regular = f.acc ? pmt(P, periodRate(s.rate / 100, 12, s.comp), s.years * 12) / f.acc : pmt(P, i, s.years * f.m);
  const pay = regular + s.extra;
  const sim = simulate(P, i, pay, f.m);
  if (!sim) return;
  const i12 = periodRate(s.rate / 100, 12, s.comp);
  const base12 = simulate(P, i12, pmt(P, i12, s.years * 12), 12);
  R = {s, f, P, pay, sim, base12, price: s.price};

  const payTxt = money(pay, pay < 1000 ? 2 : 0);
  $('pay').textContent = payTxt; $('pay2').textContent = payTxt; $('mbar-pay').textContent = payTxt; $('mbar-per').textContent = f.per;
  $('pay-lab').textContent = f.label; $('pay2-lab').textContent = f.label;
  $('int').textContent = money(sim.tot);
  const months = Math.round(sim.n * 12 / f.m), end = new Date();
  end.setDate(1); end.setMonth(end.getMonth() + months);
  $('free').textContent = end.toLocaleDateString('en-CA', {month: 'short', year: 'numeric'});
  $('mini-line').textContent = money(s.price) + ' home, ' + s.downp + '% down, ' + s.rate.toFixed(2) + '% over ' + s.years + ' years, ' + payTxt + ' ' + f.per;

  // Beads: one per year of the amortization; years you no longer pay turn butter
  const paidYears = Math.ceil(months / 12), savedMo = s.years * 12 - months;
  $('beads').innerHTML = Array.from({length: s.years}, (_, k) => '<i' + (k >= paidYears ? ' class="saved"' : '') + '></i>').join('');
  $('beads-title').textContent = savedMo > 0
    ? 'Mortgage-free in ' + span(months) + ', ' + span(savedMo) + ' sooner'
    : 'Your ' + s.years + ' years of payments';
  if (base12 && (s.extra > 0 || f.acc) && base12.tot - sim.tot > 1) {
    $('save').hidden = false;
    $('save').innerHTML = 'Compared with plain monthly payments you save <b>' + money(base12.tot - sim.tot) + '</b> in interest.';
  } else $('save').hidden = true;

  const ys = sim.years, cross = ys.findIndex(y => y.p > y.i);
  $('finding').textContent = cross === 0 ? 'Most of every payment goes to principal from year one'
    : cross > 0 ? 'Interest takes the bigger share until year ' + (cross + 1)
    : 'Interest takes the bigger share every year';
  $('rows').innerHTML = ys.map((y, k) => '<tr><td>' + (k + 1) + '</td><td>' + money(y.p) + '</td><td>' + money(y.i) + '</td><td>' + money(y.bal) + '</td></tr>').join('');

  const yr = $('year');
  yr.max = s.years; if (+yr.value > s.years) yr.value = s.years;
  $('year-end').textContent = 'Year ' + s.years;
  house();
  draw();
  save();
}

// The equity house: fill level = share of the home's price you own after the chosen year
function house() {
  if (!R) return;
  const y = +$('year').value, ys = R.sim.years;
  const bal = y === 0 ? R.P : (ys[y - 1] ? ys[y - 1].bal : 0);
  const own = Math.max(0, Math.min(1, (R.price - bal) / R.price));
  const top = 20, bottom = 372, lvl = bottom - own * (bottom - top);
  $('wave').setAttribute('d', 'M0 ' + lvl + 'H450V400H0Z');
  $('scale-mark').setAttribute('transform', 'translate(0 ' + lvl + ')');
  $('own-pct').textContent = Math.round(own * 100) + '%';
  $('own-amt').textContent = money(Math.round((R.price - bal) / 1000) * 1000);
  $('year-lab').textContent = y === 0 ? 'On move-in day' : bal <= 0.5 ? 'By year ' + y : 'After year ' + y;
  $('own-line').lastChild.textContent = ' of a ' + money(R.price) + ' home';
  fillRange($('year'));
}

function nice(v) {
  const e = 10 ** Math.floor(Math.log10(v / 3)), f = v / 3 / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}
const svg = $('chart');
function draw() {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H || !R) return;
  const ys = R.sim.years, narrow = W < 520;
  const L = narrow ? 42 : 56, Rm = 6, T = 10, B = 26, pw = W - L - Rm, ph = H - T - B;
  const max = Math.max(...ys.map(y => y.p + y.i)), step = nice(max), top = Math.ceil(max / step) * step;
  const Y = v => T + ph - v / top * ph;
  const slot = pw / ys.length, bw = Math.max(2, slot * (ys.length > 20 ? 0.7 : 0.6)), rx = Math.min(6, bw / 2.5);
  let s = '';
  for (let v = 0; v <= top + 1e-6; v += step) {
    s += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/>';
    s += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + short(v) + '</text>';
  }
  const every = ys.length <= 10 ? (narrow ? 2 : 1) : narrow ? 10 : 5;
  ys.forEach((y, k) => {
    const x = L + k * slot + (slot - bw) / 2, yp = Y(y.p), yi = Y(y.p + y.i);
    s += '<rect x="' + x + '" y="' + yp + '" width="' + bw + '" height="' + (T + ph - yp) + '" rx="' + rx + '" fill="var(--blue)"><title>Year ' + (k + 1) + ': principal ' + money(y.p) + '</title></rect>';
    s += '<rect x="' + x + '" y="' + yi + '" width="' + bw + '" height="' + Math.max(0, yp - yi - 2) + '" rx="' + rx + '" fill="var(--grey)"><title>Year ' + (k + 1) + ': interest ' + money(y.i) + '</title></rect>';
    if (k === 0 || (k + 1) % every === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + (k === 0 ? 'Year 1' : k + 1) + '</text>';
  });
  svg.innerHTML = s;
}
const ro = new ResizeObserver(draw);
ro.observe(svg);

function save() { try { localStorage.setItem(KEY, JSON.stringify(read())); } catch (e) {} }
function load(o) {
  ['price', 'downp', 'rate', 'extra', 'year'].forEach(k => { if (o[k] != null) $(k).value = o[k]; });
  if (o.comp) $('comp').value = o.comp;
  if (o.years) setRadio('years', o.years);
  if (o.freq) setRadio('freq', o.freq);
}
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) load(s); } catch (e) {}

$('tray').addEventListener('input', calc);
$('plan-form').addEventListener('input', calc);
$('tray').addEventListener('submit', e => e.preventDefault());
$('plan-form').addEventListener('submit', e => e.preventDefault());
$('year').addEventListener('input', () => { house(); save(); });
$('reset').addEventListener('click', () => { load(DEFAULTS); calc(); });

$('copy').addEventListener('click', async () => {
  if (!R) return;
  const csv = 'Year,Principal,Interest,Balance\n' + R.sim.years.map((y, k) => [k + 1, y.p.toFixed(2), y.i.toFixed(2), y.bal.toFixed(2)].join(',')).join('\n');
  try { await navigator.clipboard.writeText(csv); $('copied').textContent = 'Copied'; }
  catch (e) { $('copied').textContent = 'Your browser blocked copying'; }
  setTimeout(() => { $('copied').textContent = ''; }, 2500);
});

document.querySelectorAll('[data-goal]').forEach(a => a.addEventListener('click', () => setRadio('goal', a.dataset.goal)));

// Application form: checks the fields; there is no server behind it yet
$('apply-form').addEventListener('submit', e => {
  e.preventDefault();
  let first = null;
  ['a-first', 'a-last', 'a-email'].forEach(id => {
    const el = $(id), bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value.trim()));
    el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', bad);
    if (bad && !first) first = el;
  });
  const msg = $('form-msg');
  msg.classList.toggle('err', !!first);
  if (first) { first.focus(); msg.textContent = 'Add your first name, last name and a valid email to continue.'; return; }
  msg.textContent = 'Thanks, ' + $('a-first').value.trim() + '. This form is not connected to a server yet, so nothing was sent.';
});

$('yr').textContent = new Date().getFullYear();

// Phone menu
const menuBtn = $('menu-btn'), menu = $('menu');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

// Sticky payment bar on phones: shows once the hero buttons scroll away, hides at the form and footer
const mbar = $('mbar');
const seen = new Map();
const io = new IntersectionObserver(entries => {
  entries.forEach(e => seen.set(e.target, e.isIntersecting));
  const heroVisible = seen.get(document.querySelector('.cta-row'));
  const endVisible = seen.get($('apply')) || seen.get(document.querySelector('.foot'));
  const show = heroVisible === false && !endVisible;
  mbar.classList.toggle('show', show);
  mbar.setAttribute('aria-hidden', !show);
  mbar.querySelector('a').tabIndex = show ? 0 : -1;
});
[document.querySelector('.cta-row'), $('apply'), document.querySelector('.foot')].forEach(el => io.observe(el));

// One motion: the house fills up from empty on first view
const wrap = document.querySelector('.house-wrap');
wrap.classList.add('boot');
calc();
requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.remove('boot')));
}

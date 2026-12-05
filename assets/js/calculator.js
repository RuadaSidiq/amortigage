// The equity house (home and calculator pages) and the payoff planner (calculator page).
// Both share one set of numbers, saved on this device.
{
const $ = id => document.getElementById(id);
const {money, short, periodRate, pmt, minDown, premiumRate, simulate, KEY} = window.Mortgage;
const radio = name => { const el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; };
const setRadio = (name, v) => { const el = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); if (el) el.checked = true; };
const setText = (id, t) => { const el = $(id); if (el) el.textContent = t; };
const hasPlanner = !!$('plan-form');

const FREQ = {
  monthly:     {m: 12, label: 'Monthly payment', per: 'per month'},
  biweekly:    {m: 26, label: 'Bi-weekly payment', per: 'every two weeks'},
  accbiweekly: {m: 26, acc: 2, label: 'Accelerated bi-weekly payment', per: 'every two weeks'},
  weekly:      {m: 52, label: 'Weekly payment', per: 'per week'},
  accweekly:   {m: 52, acc: 4, label: 'Accelerated weekly payment', per: 'per week'}
};
const DEFAULTS = {price: 650000, downp: 20, rate: 4.29, years: '25', freq: 'monthly', extra: 0, comp: 'ca', year: 10};
let stored = {};
try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}

const span = mo => {
  const y = Math.floor(mo / 12), r = mo % 12, out = [];
  if (y) out.push(y + (y === 1 ? ' year' : ' years'));
  if (r) out.push(r + (r === 1 ? ' month' : ' months'));
  return out.join(' ') || 'less than a month';
};
const fillRange = el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%');

let R = null;

// Planner settings fall back to what was saved when the planner isn't on this page
function read() {
  return {
    price: +$('price').value, downp: +$('downp').value, rate: +$('rate').value, years: +radio('years'),
    freq: hasPlanner ? radio('freq') : (stored.freq in FREQ ? stored.freq : 'monthly'),
    extra: hasPlanner ? +$('extra').value : +(stored.extra || 0),
    comp: hasPlanner ? $('comp').value : (stored.comp || 'ca'),
    year: +$('year').value
  };
}

function calc() {
  const s = read(), f = FREQ[s.freq];
  const down = Math.round(s.price * s.downp / 100);
  const base = s.price - down, pr = premiumRate(s.price, down), premium = base * pr, P = base + premium;

  setText('price-out', money(s.price));
  setText('down-out', s.downp + '% (' + money(down) + ')');
  setText('rate-out', s.rate.toFixed(2) + '%');
  setText('extra-out', money(s.extra));
  document.querySelectorAll('input[type=range]').forEach(fillRange);

  const i = periodRate(s.rate / 100, f.m, s.comp);
  const regular = f.acc ? pmt(P, periodRate(s.rate / 100, 12, s.comp), s.years * 12) / f.acc : pmt(P, i, s.years * f.m);
  const pay = regular + s.extra;
  const sim = simulate(P, i, pay, f.m);
  if (!sim) return;
  R = {s, f, P, pay, sim, price: s.price, down, premium};

  const payTxt = money(pay, pay < 1000 ? 2 : 0);
  setText('pay', payTxt); setText('pay-lab', f.label);
  setText('mbar-pay', payTxt); setText('mbar-per', f.per);

  const yr = $('year');
  yr.max = s.years; if (+yr.value > s.years) yr.value = s.years;
  setText('year-end', 'Year ' + s.years);
  house();
  if (hasPlanner) planner();
  save();
}

function planner() {
  const {s, f, P, pay, sim, down, premium} = R;
  const warns = [], md = minDown(s.price);
  if (down < md - 0.5) warns.push('At this price the minimum down payment is ' + money(md) + ' (' + Math.ceil(md / s.price * 100) + '%).');
  if (premium && s.years > 25) warns.push('Insured mortgages over 25 years are limited to first-time buyers and new builds.');
  $('warn').hidden = !warns.length; $('warn').textContent = warns.join(' ');
  setText('amt', money(P));
  $('ins-row').hidden = !premium; setText('ins', money(premium));
  setText('pay2', money(pay, pay < 1000 ? 2 : 0)); setText('pay2-lab', f.label);
  setText('int', money(sim.tot));
  const months = Math.round(sim.n * 12 / f.m), end = new Date();
  end.setDate(1); end.setMonth(end.getMonth() + months);
  setText('free', end.toLocaleDateString('en-CA', {month: 'short', year: 'numeric'}));

  // One bead per year of the amortization; years you no longer pay turn butter
  const paidYears = Math.ceil(months / 12), savedMo = s.years * 12 - months;
  $('beads').innerHTML = Array.from({length: s.years}, (_, k) => '<i' + (k >= paidYears ? ' class="saved"' : '') + '></i>').join('');
  setText('beads-title', savedMo > 0
    ? 'Mortgage-free in ' + span(months) + ', ' + span(savedMo) + ' sooner'
    : 'Your ' + s.years + ' years of payments');
  const i12 = periodRate(s.rate / 100, 12, s.comp), base12 = simulate(P, i12, pmt(P, i12, s.years * 12), 12);
  if (base12 && (s.extra > 0 || f.acc) && base12.tot - sim.tot > 1) {
    $('save').hidden = false;
    $('save').innerHTML = 'Compared with plain monthly payments you save <b>' + money(base12.tot - sim.tot) + '</b> in interest.';
  } else $('save').hidden = true;

  const ys = sim.years, cross = ys.findIndex(y => y.p > y.i);
  setText('finding', cross === 0 ? 'Most of every payment goes to principal from year one'
    : cross > 0 ? 'Interest takes the bigger share until year ' + (cross + 1)
    : 'Interest takes the bigger share every year');
  $('rows').innerHTML = ys.map((y, k) => '<tr><td>' + (k + 1) + '</td><td>' + money(y.p) + '</td><td>' + money(y.i) + '</td><td>' + money(y.bal) + '</td></tr>').join('');
  draw();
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
  setText('own-pct', Math.round(own * 100) + '%');
  setText('own-amt', money(Math.round((R.price - bal) / 1000) * 1000));
  setText('year-lab', y === 0 ? 'On move-in day' : bal <= 0.5 ? 'By year ' + y : 'After year ' + y);
  $('own-line').lastChild.textContent = ' of a ' + money(R.price) + ' home';
  fillRange($('year'));
}

function nice(v) {
  const e = 10 ** Math.floor(Math.log10(v / 3)), f = v / 3 / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}
const svg = $('chart');
function draw() {
  if (!svg || !R) return;
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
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
if (svg) new ResizeObserver(draw).observe(svg);

function save() { try { stored = read(); localStorage.setItem(KEY, JSON.stringify(stored)); } catch (e) {} }
function load(o) {
  ['price', 'downp', 'rate', 'extra', 'year'].forEach(k => { if (o[k] != null && $(k)) $(k).value = o[k]; });
  if (o.comp && $('comp')) $('comp').value = o.comp;
  if (o.years) setRadio('years', o.years);
  if (o.freq) setRadio('freq', o.freq);
}
load(stored);

$('tray').addEventListener('input', calc);
$('tray').addEventListener('submit', e => e.preventDefault());
$('year').addEventListener('input', () => { house(); save(); });
if (hasPlanner) {
  $('plan-form').addEventListener('input', calc);
  $('plan-form').addEventListener('submit', e => e.preventDefault());
  $('reset').addEventListener('click', () => { load(DEFAULTS); calc(); });
  $('copy').addEventListener('click', async () => {
    if (!R) return;
    const csv = 'Year,Principal,Interest,Balance\n' + R.sim.years.map((y, k) => [k + 1, y.p.toFixed(2), y.i.toFixed(2), y.bal.toFixed(2)].join(',')).join('\n');
    try { await navigator.clipboard.writeText(csv); setText('copied', 'Copied'); }
    catch (e) { setText('copied', 'Your browser blocked copying'); }
    setTimeout(() => setText('copied', ''), 2500);
  });
}

// One motion: the house fills up from empty on first view
const wrap = document.querySelector('.house-wrap');
wrap.classList.add('boot');
calc();
requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.remove('boot')));
}

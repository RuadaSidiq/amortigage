{
const $ = id => document.getElementById(id);
const money = (v, d = 0) => v.toLocaleString('en-CA', {style: 'currency', currency: 'CAD', minimumFractionDigits: d, maximumFractionDigits: d}).replace('CA', '');
const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'k' : '$' + Math.round(v);
const num = id => Math.max(0, parseFloat($(id).value) || 0);

const FREQ = {
  monthly:     {m: 12, label: 'Monthly payment'},
  biweekly:    {m: 26, label: 'Bi-weekly payment'},
  accbiweekly: {m: 26, acc: 2, label: 'Accelerated bi-weekly payment'},
  weekly:      {m: 52, label: 'Weekly payment'},
  accweekly:   {m: 52, acc: 4, label: 'Accelerated weekly payment'}
};
const PER = {monthly: 'per month', biweekly: 'every two weeks', accbiweekly: 'every two weeks', weekly: 'per week', accweekly: 'per week'};
const IDS = ['price', 'down', 'rate', 'years', 'freq', 'extra', 'comp'];
const DEFAULTS = {price: 650000, down: 130000, rate: 4.29, years: 25, freq: 'monthly', extra: 0, comp: 'ca'};
const KEY = 'amortigage-calc';

// Interest rate per payment period, from the quoted annual rate and its compounding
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
    const int = bal * i;
    const prin = Math.min(pay - int, bal);
    if (prin <= 0) return null; // payment never covers the interest
    bal -= prin; tot += int;
    const y = Math.floor(n / m);
    if (!years[y]) years[y] = {p: 0, i: 0, bal: 0};
    years[y].p += prin; years[y].i += int; years[y].bal = bal;
    n++;
  }
  return {years, n, tot};
}

function ymd(periods, m) {
  const months = Math.round(periods * 12 / m);
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + months);
  return {date: d.toLocaleDateString('en-CA', {month: 'short', year: 'numeric'}), months};
}
const span = mo => {
  const y = Math.floor(mo / 12), r = mo % 12, out = [];
  if (y) out.push(y + (y === 1 ? ' year' : ' years'));
  if (r) out.push(r + (r === 1 ? ' month' : ' months'));
  return out.join(' ') || 'less than a month';
};

let last = null;

function calc() {
  const price = num('price'), down = Math.min(num('down'), price), rate = num('rate') / 100;
  const years = +$('years').value, f = FREQ[$('freq').value], extra = num('extra'), comp = $('comp').value;
  $('down-pct').textContent = price ? (down / price * 100).toFixed(1).replace(/\.0$/, '') + '%' : '';

  const warns = [];
  const md = minDown(price);
  if (price && down < md - 0.5) warns.push('The minimum down payment at this price is ' + money(md) + '.');
  const pr = premiumRate(price, down);
  if (pr && years > 25) warns.push('Insured mortgages over 25 years are limited to first-time buyers and new builds.');

  const base = price - down;
  const premium = base * pr;
  const P = base + premium;
  $('warn').hidden = !warns.length; $('warn').textContent = warns.join(' ');
  $('pay-lab').textContent = f.label;
  $('amt').textContent = money(P);
  $('ins-row').hidden = !premium; $('ins').textContent = money(premium);

  if (P <= 0) { show(null); return; }
  const i = periodRate(rate, f.m, comp);
  const regular = f.acc ? pmt(P, periodRate(rate, 12, comp), years * 12) / f.acc : pmt(P, i, years * f.m);
  const sim = simulate(P, i, regular + extra, f.m);
  if (!sim) { show(null); return; }

  // Compare with plain monthly payments and no extra
  let saving = null;
  if (extra > 0 || f.acc) {
    const i12 = periodRate(rate, 12, comp), b = simulate(P, i12, pmt(P, i12, years * 12), 12);
    const mo = years * 12 - Math.round(sim.n * 12 / f.m);
    if (b) saving = {int: b.tot - sim.tot, mo};
  }
  show({P, pay: regular + extra, sim, m: f.m, saving});
}

function show(r) {
  last = r;
  if (!r) {
    $('pay').textContent = '$0'; $('int').textContent = '$0'; $('free').textContent = '-';
    $('save').hidden = true; $('rows').innerHTML = ''; $('finding').textContent = 'Where each year\'s payments go';
    draw(); return;
  }
  const end = ymd(r.sim.n, r.m);
  $('pay').textContent = money(r.pay, r.pay < 1000 ? 2 : 0);
  $('hero-pay').textContent = $('pay').textContent;
  $('hero-per').textContent = PER[$('freq').value];
  const pr = num('price');
  $('hero-sum').textContent = money(pr) + ' home, ' + (pr ? Math.round(num('down') / pr * 100) : 0) + '% down, ' + num('rate') + '%';
  $('int').textContent = money(r.sim.tot);
  $('free').textContent = end.date;
  $('free').title = 'In ' + span(end.months);
  if (r.saving && r.saving.int > 1) {
    $('save').hidden = false;
    $('save').innerHTML = 'Compared with regular monthly payments, this saves <b>' + money(r.saving.int) + '</b> in interest' +
      (r.saving.mo > 0 ? ' and you are mortgage-free <b>' + span(r.saving.mo) + '</b> sooner.' : '.');
  } else $('save').hidden = true;

  const ys = r.sim.years, cross = ys.findIndex(y => y.p > y.i);
  $('finding').textContent = cross === 0 ? 'Most of every payment goes to principal from year one'
    : cross > 0 ? 'Interest takes the bigger share until year ' + (cross + 1)
    : 'Interest takes the bigger share every year';
  $('rows').innerHTML = ys.map((y, k) => '<tr><td>' + (k + 1) + '</td><td>' + money(y.p) + '</td><td>' + money(y.i) + '</td><td>' + money(y.bal) + '</td></tr>').join('');
  draw();
}

function nice(v) {
  const e = 10 ** Math.floor(Math.log10(v / 3)), f = v / 3 / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}

const svg = $('chart');
function draw() {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  if (!last) { svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle">Enter a price above your down payment</text>'; return; }
  const ys = last.sim.years, narrow = W < 520;
  const L = narrow ? 42 : 56, R = 6, T = 10, B = 26, pw = W - L - R, ph = H - T - B;
  const max = Math.max(...ys.map(y => y.p + y.i));
  const step = nice(max), top = Math.ceil(max / step) * step;
  const Y = v => T + ph - v / top * ph;
  const slot = pw / ys.length, bw = Math.max(2, slot * (ys.length > 20 ? 0.72 : 0.62));
  let s = '';
  for (let v = 0; v <= top + 1e-6; v += step) {
    s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/>';
    s += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + short(v) + '</text>';
  }
  const every = ys.length <= 10 ? (narrow ? 2 : 1) : narrow ? 10 : 5;
  ys.forEach((y, k) => {
    const x = L + k * slot + (slot - bw) / 2, yp = Y(y.p), yi = Y(y.p + y.i);
    s += '<rect x="' + x + '" y="' + yp + '" width="' + bw + '" height="' + (T + ph - yp) + '" rx="' + Math.min(5, bw / 3) + '" fill="var(--blue)"><title>Year ' + (k + 1) + ' principal ' + money(y.p) + '</title></rect>';
    s += '<rect x="' + x + '" y="' + yi + '" width="' + bw + '" height="' + Math.max(0, yp - yi - 1) + '" rx="' + Math.min(5, bw / 3) + '" fill="var(--grey)"><title>Year ' + (k + 1) + ' interest ' + money(y.i) + '</title></rect>';
    if (k === 0 || (k + 1) % every === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + (k === 0 ? 'Year 1' : k + 1) + '</text>';
  });
  svg.innerHTML = s;
}
const ro = new ResizeObserver(draw);
ro.observe(svg);

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(IDS.map(k => [k, $(k).value])))); } catch (e) {}
}
function load(o) { IDS.forEach(k => { if (o[k] != null) $(k).value = o[k]; }); }
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) load(s); } catch (e) {}

$('calc-form').addEventListener('input', () => { calc(); save(); });
$('calc-form').addEventListener('submit', e => e.preventDefault());
$('reset').addEventListener('click', () => { load(DEFAULTS); calc(); save(); });

$('copy').addEventListener('click', async () => {
  if (!last) return;
  const csv = 'Year,Principal,Interest,Balance\n' + last.sim.years.map((y, k) => [k + 1, y.p.toFixed(2), y.i.toFixed(2), y.bal.toFixed(2)].join(',')).join('\n');
  try { await navigator.clipboard.writeText(csv); $('copied').textContent = 'Copied'; }
  catch (e) { $('copied').textContent = 'Copy was blocked by the browser'; }
  setTimeout(() => { $('copied').textContent = ''; }, 2500);
});

// Mortgage type tabs
const tabs = [...document.querySelectorAll('[role=tab]')];
function pick(tab, focus) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
}
tabs.forEach((t, k) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); pick(tabs[(k + d + tabs.length) % tabs.length], true); }
  });
});
document.querySelectorAll('[data-goal]').forEach(a => a.addEventListener('click', () => {
  pick($('t-' + a.dataset.goal)); $('a-goal').value = a.dataset.goal;
}));

// Application form: validates, but has no backend yet
$('apply-form').addEventListener('submit', e => {
  e.preventDefault();
  const req = ['a-first', 'a-last', 'a-email'];
  let ok = true;
  req.forEach(id => {
    const el = $(id), bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
    el.classList.toggle('bad', bad); if (bad && ok) { el.focus(); ok = false; }
  });
  const msg = $('form-msg');
  msg.classList.toggle('err', !ok);
  msg.textContent = ok
    ? 'Thanks, ' + $('a-first').value.trim() + '. This form is not connected to a server yet, so nothing was sent.'
    : 'Please fill in your name and a valid email.';
});

// Label stacked table cells for phones
document.querySelectorAll('.stack').forEach(t => {
  const heads = [...t.rows[0].cells].map(c => c.textContent);
  [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, k) => { if (c.tagName === 'TD') c.dataset.l = heads[k]; }));
});

$('yr').textContent = new Date().getFullYear();
calc();
}

// The application: six steps, one at a time, with validation, a saved draft and a review before sending.
{
const $ = id => document.getElementById(id);
const {money, minDown, premiumRate, monthly, parse, group, saved} = window.Mortgage;
const cfg = window.AMORTIGAGE_CONFIG || {};
const STEPS = ['goal', 'property', 'income', 'finances', 'you', 'review'];
const DRAFT = 'amortigage-apply';
const form = $('app-form'), sections = Object.fromEntries(STEPS.map(s => [s, form.querySelector('[data-step="' + s + '"]')]));
const calc = saved() || {};

let cur = 0, reached = 0;

// ---------- values ----------
function values() {
  const v = {};
  for (const el of form.elements) {
    if (!el.name || el.name === 'company') continue;
    if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; else if (!(el.name in v)) v[el.name] = ''; }
    else if (el.type === 'checkbox' && el.name === 'down_source') { v[el.name] = v[el.name] || []; if (el.checked) v[el.name].push(el.value); }
    else if (el.type === 'checkbox') v[el.name] = el.checked ? 'yes' : '';
    else v[el.name] = el.value.trim();
  }
  return v;
}
function fill(v) {
  for (const el of form.elements) {
    if (!el.name || !(el.name in v)) continue;
    const x = v[el.name];
    if (el.type === 'radio') el.checked = el.value === x;
    else if (el.type === 'checkbox') el.checked = Array.isArray(x) ? x.includes(el.value) : x === 'yes';
    else el.value = x;
  }
}
// Hidden by a data-when rule (the step sections themselves don't count)
const visible = el => !el.closest('[hidden]:not([data-step])');

// data-when="name:a,b" shows an element only when that answer is one of the values ("" means unanswered)
function applyWhen() {
  const v = values();
  form.querySelectorAll('[data-when]').forEach(el => {
    const [name, list] = el.dataset.when.split(':');
    el.hidden = !list.split(',').includes(v[name] || '');
  });
}

// ---------- saving ----------
function saveDraft() {
  try { localStorage.setItem(DRAFT, JSON.stringify({v: values(), step: cur, reached, at: Date.now()})); } catch (e) {}
}
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) || 'null');
    if (d && Date.now() - d.at < 30 * 864e5) return d; // keep drafts for 30 days
  } catch (e) {}
  return null;
}

// ---------- validation ----------
const labelOf = el => {
  const fs = el.closest('fieldset');
  if (el.type === 'radio' || el.type === 'checkbox' && el.name === 'down_source') return fs.querySelector('legend').textContent;
  const lab = el.closest('label');
  if (!lab) return el.name;
  const spans = [...lab.querySelector(':scope > span').querySelectorAll(':scope > span')].filter(visible);
  const t = (spans.length ? spans[0] : lab.querySelector(':scope > span')).textContent;
  return t.replace(/optional/i, '').trim();
};

function clearErrors(scope) {
  scope.querySelectorAll('.err-msg').forEach(p => p.remove());
  scope.querySelectorAll('.bad').forEach(el => el.classList.remove('bad'));
  scope.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
}
let errId = 0;
function markError(target, input, text) {
  target.classList.add('bad');
  const p = document.createElement('p');
  p.className = 'err-msg'; p.id = 'err-' + (++errId); p.textContent = text;
  target.append(p);
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '').replace(/err-\d+/g, '').trim() + ' ' + p.id).trim());
  }
}

function validate(step) {
  const sec = sections[step], v = values(), errs = [];
  clearErrors(sec);
  const add = (target, input, text) => { markError(target, input, text); errs.push({input: input || target.querySelector('input'), text}); };

  sec.querySelectorAll('fieldset[data-req]').forEach(fs => {
    if (!visible(fs)) return;
    if (!fs.querySelector('input:checked')) add(fs, fs.querySelector('input'), fs.dataset.msg || 'Answer: ' + fs.querySelector('legend').textContent);
  });
  sec.querySelectorAll('input[data-req], select[data-req], textarea[data-req], [data-req-when]').forEach(el => {
    if (!visible(el)) return;
    if (el.dataset.reqWhen) { const [n, list] = el.dataset.reqWhen.split(':'); if (!list.split(',').includes(v[n] || '')) return; }
    const box = el.closest('label.field') || el.closest('label');
    const val = el.type === 'checkbox' ? el.checked : el.value.trim();
    const name = labelOf(el).toLowerCase();
    if (el.type === 'checkbox' && !val) return add(box, el, el.dataset.msg || 'Tick this box to continue.');
    if (!val) return add(box, el, el.dataset.msg || (el.tagName === 'SELECT' ? 'Choose: ' : 'Enter: ') + name + '.');
    if (el.dataset.money !== undefined && parse(val) <= 0) return add(box, el, 'Enter an amount above $0.');
    if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) return add(box, el, 'Enter an email like name@example.com.');
    if (el.type === 'tel' && val.replace(/\D/g, '').length < 10) return add(box, el, 'Enter a 10-digit phone number.');
  });
  // Purchase checks
  if (step === 'property' && v.goal === 'buy') {
    const price = parse(v.price), down = parse(v.down), el = form.elements.down;
    if (price && down && !el.closest('.bad')) {
      const md = minDown(price);
      if (down >= price) add(el.closest('label'), el, 'Your down payment should be less than the price.');
      else if (down < md - 0.5) add(el.closest('label'), el, 'At this price the minimum down payment is ' + money(md) + '.');
    }
  }
  const sum = $('err-summary');
  if (errs.length) {
    sum.innerHTML = '<p><b>' + (errs.length === 1 ? 'One thing needs' : errs.length + ' things need') + ' your attention</b></p><ul>' +
      errs.map((e, k) => '<li><a href="#" data-k="' + k + '">' + e.text + '</a></li>').join('') + '</ul>';
    sum.querySelectorAll('a').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); errs[+a.dataset.k].input.focus(); }));
    sum.hidden = false;
    sum.focus();
  } else sum.hidden = true;
  return !errs.length;
}

// ---------- navigation ----------
function show(i, opts = {}) {
  cur = Math.max(0, Math.min(STEPS.length - 1, i));
  reached = Math.max(reached, cur);
  STEPS.forEach((s, k) => { sections[s].hidden = k !== cur; });
  $('err-summary').hidden = true;
  if (STEPS[cur] === 'review') review();
  $('back').hidden = cur === 0;
  $('next').innerHTML = STEPS[cur] === 'review' ? 'Send my application<svg aria-hidden="true"><use href="#i-arrow"/></svg>' : 'Continue<svg aria-hidden="true"><use href="#i-arrow"/></svg>';
  $('app-count').textContent = 'Step ' + (cur + 1) + ' of ' + STEPS.length;
  $('app-bar').style.width = ((cur + 1) / STEPS.length * 100) + '%';
  document.querySelectorAll('#app-steps li').forEach((li, k) => {
    li.classList.toggle('is-done', k < cur || (k <= reached && k !== cur));
    li.classList.toggle('is-current', k === cur);
    li.toggleAttribute('aria-current', k === cur);
    if (k === cur) li.setAttribute('aria-current', 'step');
  });
  const hash = '#' + STEPS[cur];
  if (opts.push && location.hash !== hash) history.pushState({step: cur}, '', hash);
  else if (opts.replace) history.replaceState({step: cur}, '', hash);
  saveDraft();
  if (opts.focus !== false) {
    window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    const h = sections[STEPS[cur]].querySelector('h1');
    h.focus({preventScroll: true});
  }
}
function next() {
  if (!validate(STEPS[cur])) return;
  if (STEPS[cur] === 'review') return send();
  show(cur + 1, {push: true});
}

form.addEventListener('submit', e => { e.preventDefault(); next(); });
$('back').addEventListener('click', () => { if (history.state && history.state.step === cur && cur > 0) history.back(); else show(cur - 1, {replace: true}); });
window.addEventListener('popstate', () => {
  const k = STEPS.indexOf(location.hash.slice(1));
  if (k >= 0 && k <= reached) show(k);
});

// Picking a goal moves straight on
form.querySelectorAll('input[name=goal]').forEach(r => r.addEventListener('click', () => {
  applyWhen();
  setTimeout(() => { if (STEPS[cur] === 'goal') next(); }, 180);
}));

form.addEventListener('input', e => {
  applyWhen();
  const box = e.target.closest('.bad');
  if (box) { box.classList.remove('bad'); box.querySelectorAll('.err-msg').forEach(p => p.remove()); e.target.removeAttribute('aria-invalid'); }
  estimate();
  saveDraft();
});
form.addEventListener('change', () => { applyWhen(); saveDraft(); });
form.querySelectorAll('[data-money]').forEach(el => el.addEventListener('blur', () => { if (el.value) el.value = group(parse(el.value)); }));
// Show 10-digit phone numbers as (613) 555-0123
form.elements.phone.addEventListener('blur', e => {
  const d = e.target.value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (d.length === 10) e.target.value = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
});

// ---------- live estimate ----------
function estimate() {
  const v = values(), rate = +calc.rate || 4.29, years = +calc.years || 25;
  let amt = 0, lab = 'Mortgage amount', note = 'At ' + rate.toFixed(2) + '% over ' + years + ' years, before your expert finds your rate.';
  const hint = $('down-hint');
  hint.textContent = '';
  if (v.goal === 'buy') {
    const price = parse(v.price), down = parse(v.down);
    if (price && down < price) {
      const ins = (price - down) * premiumRate(price, down);
      amt = price - down + ins;
      if (down) hint.textContent = Math.round(down / price * 1000) / 10 + '% of the price. Minimum at this price: ' + money(minDown(price)) + '.' + (ins ? ' Includes ' + money(ins) + ' default insurance in the estimate.' : '');
      else hint.textContent = 'Minimum at this price: ' + money(minDown(price)) + '.';
    }
  } else if (v.goal === 'refi') amt = parse(v.balance) + parse(v.extra_amt);
  else if (v.goal === 'renew') amt = parse(v.balance);
  else if (v.goal === 'heloc') { amt = parse(v.extra_amt); lab = 'Line of credit'; }
  $('app-est').hidden = !amt;
  if (!amt) return;
  $('est-lab').textContent = lab;
  $('est-amt').textContent = money(amt);
  const payRow = $('est-pay').parentElement;
  payRow.hidden = v.goal === 'heloc';
  $('est-pay').textContent = money(monthly(amt, rate, years));
  $('est-note').textContent = v.goal === 'heloc' ? 'The limit your lender approves depends on your home\'s value and balance.' : note;
}

// ---------- review ----------
const shown = el => {
  if (el.tagName === 'SELECT') return el.value ? el.options[el.selectedIndex].text : '';
  if (el.dataset.money !== undefined) return el.value ? money(parse(el.value)) + (el.closest('.per-mo') ? ' a month' : '') : '';
  if (el.type === 'date') return el.value ? new Date(el.value + 'T12:00').toLocaleDateString('en-CA', {month: 'long', day: 'numeric', year: 'numeric'}) : '';
  if (el.closest('.pct')) return el.value ? el.value + '%' : '';
  return el.value.trim();
};
const titleOf = sec => { const h = sec.querySelector('h1'), sp = [...h.querySelectorAll('[data-when]')].filter(x => !x.hidden); return (sp[0] || h).textContent.trim(); };
function answers() {
  const out = {};
  STEPS.slice(0, -1).forEach(step => {
    const sec = sections[step], rows = [], done = new Set();
    sec.querySelectorAll('input, select, textarea').forEach(el => {
      if (!el.name || el.name === 'company' || done.has(el.name) || !visible(el) || el.name.startsWith('consent')) return;
      done.add(el.name);
      let val;
      if (el.type === 'radio' || el.type === 'checkbox') {
        const on = [...sec.querySelectorAll('input[name="' + el.name + '"]:checked')];
        val = on.map(i => { const b = i.nextElementSibling; return (b.querySelector('b') || b).textContent; }).join(', ');
      } else val = shown(el);
      if (val) rows.push([labelOf(el).replace(/\?$/, ''), val]);
    });
    out[step] = {title: titleOf(sections[step]), rows};
  });
  return out;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function review() {
  const a = answers();
  $('review').innerHTML = Object.entries(a).map(([step, sec]) =>
    '<div class="rv"><div class="rv-head"><h2>' + esc(sec.title) + '</h2><button type="button" class="link rv-edit" data-step="' + step + '">Edit<span class="sr"> ' + esc(sec.title) + '</span></button></div>' +
    '<dl>' + sec.rows.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl></div>').join('');
  $('review').querySelectorAll('.rv-edit').forEach(b => b.addEventListener('click', () => show(STEPS.indexOf(b.dataset.step), {push: true})));
}

// ---------- send ----------
async function send() {
  const btn = $('next'), msg = $('send-msg'), v = values();
  msg.textContent = '';
  const ref = 'AMG-' + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 4).toUpperCase();
  if (form.elements.company.value) return finish(ref, v); // spam trap: pretend it worked
  const payload = {
    type: 'application', reference: ref, submittedAt: new Date().toISOString(), goal: v.goal,
    name: v.first + ' ' + v.last, email: v.email, phone: v.phone,
    answers: Object.fromEntries(Object.values(answers()).map(s => [s.title, Object.fromEntries(s.rows)])),
    data: v, calculator: calc.price ? calc : null
  };
  btn.disabled = true; btn.innerHTML = 'Sending…';
  try {
    if (cfg.applyEndpoint) {
      const r = await fetch(cfg.applyEndpoint, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify(payload)});
      if (!r.ok) throw new Error('HTTP ' + r.status);
    }
    finish(ref, v);
  } catch (e) {
    msg.textContent = 'Your application didn\'t send. Your answers are still saved here; check your connection and try again.';
  } finally {
    btn.disabled = false;
    if (!$('done').hidden) return;
    btn.innerHTML = 'Send my application<svg aria-hidden="true"><use href="#i-arrow"/></svg>';
  }
}
function finish(ref, v) {
  try { localStorage.removeItem(DRAFT); } catch (e) {}
  form.hidden = true; $('resume').hidden = true;
  document.querySelector('.app').classList.add('is-done');
  $('app-count').textContent = 'Sent';
  $('app-bar').style.width = '100%';
  document.querySelectorAll('#app-steps li').forEach(li => { li.classList.add('is-done'); li.classList.remove('is-current'); li.removeAttribute('aria-current'); });
  $('done-name').textContent = v.first;
  $('done-ref').textContent = ref;
  $('test-note').hidden = !!cfg.applyEndpoint;
  $('done').hidden = false;
  history.replaceState(null, '', '#sent');
  window.scrollTo(0, 0);
  $('h-done').focus();
}

// ---------- start ----------
$('start-over').addEventListener('click', () => {
  try { localStorage.removeItem(DRAFT); } catch (e) {}
  location.replace(location.pathname);
});

const params = new URLSearchParams(location.search);
const draft = loadDraft();
if (draft) {
  fill(draft.v);
  reached = draft.reached || 0;
  if (Object.entries(draft.v).some(([k, x]) => k !== 'goal' && x && x.length)) $('resume').hidden = false;
} else if (calc.price) {
  // Start from the calculator's numbers
  form.elements.price.value = group(calc.price);
  form.elements.down.value = group(Math.round(calc.price * calc.downp / 100));
}
const goal = params.get('goal');
if (goal && ['buy', 'refi', 'renew', 'heloc'].includes(goal) && (!draft || !draft.v.goal || draft.v.goal === goal)) {
  form.querySelector('input[name=goal][value="' + goal + '"]').checked = true;
  reached = Math.max(reached, 1);
}
applyWhen();
estimate();
let start = STEPS.indexOf(location.hash.slice(1));
if (start < 0) start = draft ? draft.step : goal ? 1 : 0;
if (start > reached) start = reached;
show(start, {replace: true, focus: false});
}

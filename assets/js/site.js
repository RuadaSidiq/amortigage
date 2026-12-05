// Shared on every page: phone menu, Mortgages dropdown, current page, footer year, sticky payment bar.
{
const $ = s => document.querySelector(s);
document.querySelectorAll('a[data-current]').forEach(a => a.setAttribute('aria-current', 'page'));
document.querySelectorAll('.yr').forEach(el => { el.textContent = new Date().getFullYear(); });

const menuBtn = $('#menu-btn'), menu = $('#menu');
const dd = $('.dd'), ddBtn = $('.dd-btn');
function setMenu(open) {
  if (!menu) return;
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.classList.toggle('menu-open', open);
}
function setDd(open) {
  if (!dd) return;
  dd.classList.toggle('open', open);
  ddBtn.setAttribute('aria-expanded', open);
}
if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
if (ddBtn) ddBtn.addEventListener('click', e => { e.stopPropagation(); setDd(!dd.classList.contains('open')); });
document.addEventListener('click', e => {
  if (dd && !dd.contains(e.target)) setDd(false);
  if (menu && menu.classList.contains('open') && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (dd && dd.classList.contains('open')) { setDd(false); ddBtn.focus(); }
  else if (menu && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});
if (menu) menu.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash && a.pathname === location.pathname) setMenu(false); });

// Sticky payment bar on phones: shows once the page's first buttons scroll away, hides near the end
const mbar = $('#mbar');
if (mbar) {
  const start = $('.cta-row') || $('.page-head') || $('#equity');
  const ends = [...document.querySelectorAll('.cta-card, .foot')];
  const seen = new Map();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => seen.set(e.target, e.isIntersecting));
    const show = seen.get(start) === false && !ends.some(el => seen.get(el));
    mbar.classList.toggle('show', show);
    mbar.setAttribute('aria-hidden', !show);
    mbar.querySelector('a').tabIndex = show ? 0 : -1;
  });
  [start, ...ends].forEach(el => io.observe(el));
}
}

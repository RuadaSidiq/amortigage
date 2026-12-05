// Contact form: checks the fields, then posts JSON to the contact endpoint in config.js
{
const form = document.getElementById('contact-form'), msg = document.getElementById('contact-msg');
const cfg = window.AMORTIGAGE_CONFIG || {};
form.addEventListener('submit', async e => {
  e.preventDefault();
  let first = null;
  form.querySelectorAll('[required]').forEach(el => {
    const val = el.type === 'checkbox' ? el.checked : el.value.trim();
    const bad = !val || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value.trim()));
    el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', bad);
    if (bad && !first) first = el;
  });
  msg.classList.remove('err', 'ok');
  if (first) { msg.classList.add('err'); msg.textContent = 'Fill in your name, a valid email, your message and the consent box.'; first.focus(); return; }
  if (form.elements.company.value) return; // spam trap
  const data = Object.fromEntries(new FormData(form));
  delete data.company;
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Sending…';
  try {
    if (cfg.contactEndpoint) {
      const r = await fetch(cfg.contactEndpoint, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify({type: 'contact', sentAt: new Date().toISOString(), ...data})});
      if (!r.ok) throw new Error(r.status);
      msg.textContent = 'Thanks, ' + data.first + '. Your message is on its way, and an expert will reply within one business day.';
    } else {
      msg.textContent = 'Test mode: the form is not connected yet, so nothing was sent. Set contactEndpoint in assets/js/config.js.';
    }
    msg.classList.add('ok');
    form.reset();
  } catch (err) {
    msg.classList.add('err');
    msg.textContent = 'Your message didn\'t send. Check your connection and try again.';
  }
  btn.disabled = false; btn.textContent = 'Send message';
});
}

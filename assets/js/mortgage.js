// Canadian mortgage math shared by the calculator, the product page tools and the application.
window.Mortgage = (() => {
  const money = (v, d = 0) => (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-CA', {minimumFractionDigits: d, maximumFractionDigits: d});
  const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'k' : '$' + Math.round(v);
  // Rate per payment period from the quoted annual rate and how it compounds (ca = semi-annual)
  const periodRate = (r, m, comp = 'ca') => r === 0 ? 0 : comp === 'ca' ? (1 + r / 2) ** (2 / m) - 1 : (1 + r / 12) ** (12 / m) - 1;
  const pmt = (P, i, n) => i === 0 ? P / n : P * i / (1 - (1 + i) ** -n);
  // Minimum down payment and default-insurance premium rate
  const minDown = p => p <= 500000 ? p * 0.05 : p < 1500000 ? 25000 + (p - 500000) * 0.10 : p * 0.20;
  const premiumRate = (p, d) => {
    if (p <= 0 || p >= 1500000 || d / p >= 0.2) return 0;
    const s = d / p;
    return s >= 0.15 ? 0.028 : s >= 0.10 ? 0.031 : 0.04;
  };
  const monthly = (P, ratePct, years, comp = 'ca') => pmt(P, periodRate(ratePct / 100, 12, comp), years * 12);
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
  const parse = s => { const v = parseFloat(String(s).replace(/[^\d.]/g, '')); return isFinite(v) ? v : 0; };
  const group = v => v ? Math.round(v).toLocaleString('en-CA') : '';
  // Numbers from the calculator, shared across pages through this device's storage
  const KEY = 'amortigage-v2';
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  return {money, short, periodRate, pmt, minDown, premiumRate, monthly, simulate, parse, group, KEY, saved};
})();

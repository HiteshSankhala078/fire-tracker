/* Arav Fire Safety · Payments & income module
   Read-only reports built from the existing refill entries (amount, payment, service type, date).
   It never writes to the database; amounts are edited through the normal entry form. */
(function () {
"use strict";

const CSS = `
.pystrip{padding:14px 16px;margin-bottom:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;cursor:pointer}
.pystrip .pyi{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--green-l);color:var(--green);flex-shrink:0}
.pystrip .pyt{flex:1;min-width:200px}
.pystrip .pyt b{display:block;font-size:15px;font-weight:800}
.pystrip .pyt small{display:block;font-size:12.5px;color:var(--ink3);font-weight:700;margin-top:2px}
.pybar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.pybar .seg{min-width:250px}
.pysplit{padding:4px 18px 16px}
.pysplit .r{display:grid;grid-template-columns:130px 1fr auto;gap:10px;align-items:center;padding:8px 0}
.pysplit .r b{font-size:13.5px;font-weight:800;color:var(--ink2)}
.pysplit .r .amt{font-size:14.5px;font-weight:800;text-align:right;white-space:nowrap}
.pysplit .r .amt small{display:block;font-size:11.5px;color:var(--ink3);font-weight:700}
.pysplit .hr{height:1px;background:var(--line2);margin:6px 0}
.pyb{height:10px;border-radius:99px;background:var(--line2);overflow:hidden}
.pyb i{display:block;height:100%;border-radius:99px}
.pytbl{width:100%;border-collapse:collapse;font-size:13.5px}
.pytbl th{text-align:right;font-size:11px;font-weight:800;color:var(--ink3);text-transform:uppercase;letter-spacing:.04em;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.pytbl td{text-align:right;padding:9px 10px;border-bottom:1px solid var(--line2);font-weight:700;white-space:nowrap}
.pytbl th:first-child,.pytbl td:first-child{text-align:left}
.pytbl tr.tot td{font-weight:800;border-top:1px solid var(--line);background:#FAFBFC}
.pytbl tr.cur td:first-child{color:var(--brand)}
.pytbl td.z{color:#C5CBD5}
.pywrap{overflow-x:auto;padding:0 8px 12px}
.pyrow .end .amt{font-size:14.5px;font-weight:800}
.pytag{display:inline-block;font-size:11px;font-weight:800;padding:1px 7px;border-radius:99px;margin-left:4px;vertical-align:1px}
.pytag.ns{background:var(--blue-l);color:var(--blue)}.pytag.rf{background:var(--green-l);color:var(--green)}
.pytag.nc{background:#F4EBFF;color:#6941C6}.pytag.oc{background:var(--line2);color:var(--ink2)}
.pyhint{font-size:12.5px;color:var(--ink3);font-weight:700;padding:0 18px 12px}
.pytag.pf{background:#ECFDF3;color:#027A48}
.pypf{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:2px 18px 14px}
.pypf>div{display:flex;flex-direction:column}.pypf small{font-size:12px;font-weight:800;color:var(--ink3)}.pypf b{font-size:22px;font-weight:800;letter-spacing:-.02em}
.pypf>span{font-size:20px;font-weight:800;color:var(--ink3)}
@media (max-width:760px){.pysplit .r{grid-template-columns:96px 1fr auto}.pybar .seg{min-width:0;flex:1 1 100%;order:3}}
.pytags{margin-top:4px;line-height:1.6}.pytags .pytag:first-child{margin-left:0}
`;
const H = () => window.FT;
let yearSel = new Date().getFullYear(), fy = false, lf = 'all';
try { fy = localStorage.getItem('fst_pay_fy') === '1'; } catch (_) {}

function injectCSS() { if (document.getElementById('pay-css')) return; const s = document.createElement('style'); s.id = 'pay-css'; s.textContent = CSS; document.head.appendChild(s); }
const num = v => +v || 0;
const isNew = e => e.type === 'New Installation';
function custKey(e) { const d = String(e.phone || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? 'p' + d : 's' + String(e.shop || '').trim().toLowerCase().replace(/\s+/g, ' '); }

/* first business with a customer = "new customer"; any later bill = "old customer" */
function custTypes(list) {
  const first = {}; const m = {};
  [...list].sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.createdAt || '').localeCompare(b.createdAt || '')).forEach(e => {
    const k = custKey(e);
    if (!e.renewedFrom && !first[k]) { first[k] = e.id; m[e.id] = 'new'; } else { first[k] = first[k] || e.id; m[e.id] = 'old'; }
  });
  return m;
}
function periodOf(e) { const d = H().pd(e.date); if (!d) return null; return fy ? (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1) : d.getFullYear(); }
function periodLabel(y) { return fy ? 'FY ' + y + '-' + String((y + 1) % 100).padStart(2, '0') : String(y); }
function monthIdx(e) { const d = H().pd(e.date); if (!d) return -1; return fy ? (d.getMonth() + 9) % 12 : d.getMonth(); }
function monthNames() { const M = H().MONTHS; return fy ? M.slice(3).concat(M.slice(0, 3)) : M; }

function sumUp(list, ct) {
  const s = { billed: 0, recv: 0, bal: 0, n: 0, ns: 0, nsN: 0, rf: 0, rfN: 0, nc: 0, ncN: 0, oc: 0, ocN: 0, missing: 0, disc: 0, cost: 0, costN: 0, profit: 0 };
  list.forEach(e => {
    if (!num(e.amount)) { s.missing++; return; }
    const a = H().netOf(e); s.disc += num(e.amount) - a;
    const c = H().costOf(e); s.cost += c; if (c) s.costN++; s.profit += a - c;
    s.n++; s.billed += a; s.recv += H().receivedOf(e); s.bal += H().balanceOf(e);
    if (isNew(e)) { s.ns += a; s.nsN++; } else { s.rf += a; s.rfN++; }
    if (ct[e.id] === 'new') { s.nc += a; s.ncN++; } else { s.oc += a; s.ocN++; }
  });
  return s;
}

function dashboardHTML() {
  injectCSS();
  const f = H(); const all = f.entries; const ct = custTypes(all);
  const y = periodOf({ date: f.iso(f.today()) });
  const s = sumUp(all.filter(e => periodOf(e) === y), ct);
  const pendAll = all.reduce((t, e) => t + f.balanceOf(e), 0);
  return `<div class="card pystrip" data-pyopen><div class="pyi">${f.ic('rupee', 20)}</div>
    <div class="pyt"><b>${periodLabel(y)} income · ${f.money(s.billed)}</b><small>New sale ${f.money(s.ns)} · Refilling ${f.money(s.rf)} · New customers ${f.money(s.nc)} · Old customers ${f.money(s.oc)} · Profit ${f.money(s.profit)}${pendAll ? ' · Pending ' + f.money(pendAll) : ''}</small></div>
    <button class="btn btn-sm btn-ghost">Payments</button></div>`;
}
function bindDashboard(el) { const b = H().$('[data-pyopen]', el); if (b) b.addEventListener('click', () => H().go('payments')); }

const LF = [['all', 'All'], ['ns', 'New sale'], ['rf', 'Refilling'], ['nc', 'New customers'], ['oc', 'Old customers'], ['pending', 'Pending'], ['nocost', 'No expense added'], ['missing', 'Amount missing']];
function lfMatch(e, k, ct) {
  if (k === 'all') return true; if (k === 'missing') return !num(e.amount);
  if (k === 'pending') return H().balanceOf(e) > 0;
  if (!num(e.amount)) return false;
  if (k === 'nocost') return !H().costOf(e);
  if (k === 'ns') return isNew(e); if (k === 'rf') return !isNew(e);
  if (k === 'nc') return ct[e.id] === 'new'; if (k === 'oc') return ct[e.id] === 'old'; return true;
}

function render(el) {
  injectCSS();
  const f = H(); const all = f.entries; const ct = custTypes(all);
  const nowP = periodOf({ date: f.iso(f.today()) });
  const yrs = [...new Set(all.map(periodOf).filter(v => v != null))]; if (!yrs.includes(nowP)) yrs.push(nowP); yrs.sort((a, b) => b - a);
  if (!yrs.includes(yearSel)) yearSel = nowP;
  const inY = all.filter(e => periodOf(e) === yearSel);
  const s = sumUp(inY, ct);
  const pendAll = all.reduce((t, e) => t + f.balanceOf(e), 0);
  const M = monthNames(); const byM = M.map(() => ({ ns: 0, rf: 0, c: 0 }));
  inY.forEach(e => { const i = monthIdx(e); const a = num(e.amount) ? H().netOf(e) : 0; if (i < 0 || !a) return; if (isNew(e)) byM[i].ns += a; else byM[i].rf += a; byM[i].c += H().costOf(e); });
  const t = f.today(); const curM = periodOf({ date: f.iso(t) }) === yearSel ? (fy ? (t.getMonth() + 9) % 12 : t.getMonth()) : -1;
  const max = Math.max(1, s.ns, s.rf, s.nc, s.oc);
  const bar = (v, c) => `<div class="pyb"><i style="width:${Math.round(v / max * 100)}%;background:${c}"></i></div>`;
  const z = v => v ? f.money(v) : '—';
  const yRows = yrs.map(y => ({ y, s: sumUp(all.filter(e => periodOf(e) === y), ct) }));
  f.$('#pageSub').textContent = `${periodLabel(yearSel)} · ${s.n} bill${s.n === 1 ? '' : 's'} · ${f.money(s.billed)}`;
  el.innerHTML = `
  <div class="pybar"><div class="card yearbar" style="padding:6px 8px"><button class="icon-btn" id="pyPrev">${f.ic('chevL', 18)}</button><b style="min-width:92px">${esc(periodLabel(yearSel))}</b><button class="icon-btn" id="pyNext">${f.ic('chevR', 18)}</button></div>
    <div class="seg" id="pyFy"><button type="button" data-v="0" class="${fy ? '' : 'on'}">Jan–Dec</button><button type="button" data-v="1" class="${fy ? 'on' : ''}">Apr–Mar (FY)</button></div>
    <button class="btn btn-sm btn-ghost" id="pyCsv" style="margin-left:auto">${f.ic('down', 15)}Export</button></div>
  <div class="stats">
    ${stat('Total billed', f.money(s.billed), s.n + ' bill' + (s.n === 1 ? '' : 's') + (s.disc ? ' · ' + f.money(s.disc) + ' discount given' : ' in ' + periodLabel(yearSel)), ['#EAF2FF', '#175CD3'], 'rupee')}
    ${stat('Received', f.money(s.recv), 'Money in hand', ['#E7F6EE', '#067647'], 'check')}
    ${stat('Pending', f.money(s.bal), pendAll !== s.bal ? 'All years: ' + f.money(pendAll) : 'To collect', ['#FEF4E6', '#B54708'], 'clock', 'pending')}
    ${stat('Amount missing', s.missing, s.missing ? 'Entries without amount — tap to fill' : 'All entries have amount', ['#F1F3F6', '#667085'], 'edit', 'missing')}
  </div>
  <div class="card pyprofit" style="margin-bottom:18px"><div class="section-h"><h3>Profit (nafo) · ${esc(periodLabel(yearSel))}</h3></div>
    <div class="pypf"><div><small>Total bill</small><b>${f.money(s.billed)}</b></div><span>−</span><div><small>Expense (kharcho)</small><b style="color:var(--amber)">${f.money(s.cost)}</b></div><span>=</span><div><small>Profit</small><b style="color:${s.profit >= 0 ? 'var(--green)' : 'var(--red)'}">${s.profit < 0 ? '−' : ''}${f.money(Math.abs(s.profit))}</b><small>${s.billed ? Math.round(s.profit / s.billed * 100) + '% margin' : ''}</small></div></div>
    ${s.n - s.costN ? `<div class="pyhint" data-pst="nocost" style="cursor:pointer">${s.n - s.costN} of ${s.n} bill${s.n === 1 ? '' : 's'} have no expense added, so their full amount is counted as profit. Tap to see them →</div>` : ''}</div>
  <div class="grid2">
    <div class="card"><div class="section-h"><h3>Income split · ${esc(periodLabel(yearSel))}</h3></div>
      <div class="pysplit">
        <div class="r"><b>New sale</b>${bar(s.ns, '#175CD3')}<div class="amt">${f.money(s.ns)}<small>${s.nsN} bill${s.nsN === 1 ? '' : 's'}</small></div></div>
        <div class="r"><b>Refilling</b>${bar(s.rf, '#067647')}<div class="amt">${f.money(s.rf)}<small>${s.rfN} bill${s.rfN === 1 ? '' : 's'}</small></div></div>
        <div class="hr"></div>
        <div class="r"><b>New customers</b>${bar(s.nc, '#6941C6')}<div class="amt">${f.money(s.nc)}<small>${s.ncN} customer${s.ncN === 1 ? '' : 's'}</small></div></div>
        <div class="r"><b>Old customers</b>${bar(s.oc, '#667085')}<div class="amt">${f.money(s.oc)}<small>${s.ocN} bill${s.ocN === 1 ? '' : 's'}</small></div></div>
      </div>
      <div class="pyhint">New customer = first bill with that shop / mobile. Every later bill (refill, more bottles) counts as old customer.</div></div>
    <div class="card"><div class="section-h"><h3>Month-wise</h3></div><div class="pywrap"><table class="pytbl">
      <thead><tr><th>Month</th><th>New sale</th><th>Refilling</th><th>Total</th><th>Expense</th><th>Profit</th></tr></thead>
      <tbody>${M.map((m, i) => { const r = byM[i]; const tt = r.ns + r.rf; return `<tr class="${i === curM ? 'cur' : ''}"><td>${m}</td><td class="${r.ns ? '' : 'z'}">${z(r.ns)}</td><td class="${r.rf ? '' : 'z'}">${z(r.rf)}</td><td class="${tt ? '' : 'z'}">${z(tt)}</td><td class="${r.c ? '' : 'z'}">${z(r.c)}</td><td class="${tt ? '' : 'z'}">${tt ? f.money(tt - r.c) : '—'}</td></tr>`; }).join('')}
      <tr class="tot"><td>Total</td><td>${f.money(s.ns)}</td><td>${f.money(s.rf)}</td><td>${f.money(s.billed)}</td><td>${f.money(s.cost)}</td><td>${f.money(s.profit)}</td></tr></tbody></table></div></div>
  </div>
  <div class="card" style="margin-top:18px"><div class="section-h"><h3>Year-wise comparison</h3></div><div class="pywrap"><table class="pytbl">
    <thead><tr><th>${fy ? 'Financial year' : 'Year'}</th><th>New sale</th><th>Refilling</th><th>New customers</th><th>Old customers</th><th>Total</th><th>Expense</th><th>Profit</th><th>Pending</th></tr></thead>
    <tbody>${yRows.map(({ y, s: r }) => `<tr class="${y === yearSel ? 'cur' : ''}"><td>${esc(periodLabel(y))}</td><td>${z(r.ns)}</td><td>${z(r.rf)}</td><td>${z(r.nc)}</td><td>${z(r.oc)}</td><td><b>${z(r.billed)}</b></td><td>${z(r.cost)}</td><td>${r.billed ? f.money(r.profit) : '—'}</td><td>${z(r.bal)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:18px"><div class="section-h"><h3>Bills in ${esc(periodLabel(yearSel))}</h3></div>
    <div class="chips" id="pyChips" style="padding:0 14px 10px"></div>
    <div class="list" id="pyList"></div></div>`;
  const list = () => {
    const chips = f.$('#pyChips', el);
    chips.innerHTML = LF.map(([k, l]) => `<button class="chip ${lf === k ? 'on' : ''}" data-lf="${k}">${l}<span class="n">${inY.filter(e => lfMatch(e, k, ct)).length}</span></button>`).join('');
    f.$$('[data-lf]', chips).forEach(b => b.addEventListener('click', () => { lf = b.dataset.lf; list(); }));
    const r = inY.filter(e => lfMatch(e, lf, ct)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    f.$('#pyList', el).innerHTML = r.length ? r.map(e => rowHTML(e, ct)).join('') : `<div class="empty">${lf === 'missing' ? 'Every bill in this year has an amount.' : 'No bills in this list.'}</div>`;
    f.$$('[data-pyrow]', el).forEach(x => x.addEventListener('click', () => f.openDetail(x.dataset.pyrow)));
  };
  list();
  f.$('#pyPrev', el).addEventListener('click', () => { yearSel--; lf = 'all'; f.render(); });
  f.$('#pyNext', el).addEventListener('click', () => { yearSel++; lf = 'all'; f.render(); });
  f.$$('#pyFy button', el).forEach(b => b.addEventListener('click', () => { const v = b.dataset.v === '1'; if (v === fy) return; fy = v; try { localStorage.setItem('fst_pay_fy', v ? '1' : '0'); } catch (_) {} yearSel = periodOf({ date: f.iso(f.today()) }); f.render(); }));
  f.$$('[data-pst]', el).forEach(c => c.addEventListener('click', () => { lf = c.dataset.pst; list(); f.$('#pyList', el).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  f.$('#pyCsv', el).addEventListener('click', () => exportCSV(inY, ct));
}
const esc = s => H().esc(s);
function stat(l, n, h, c, icn, key) { const f = H(); return `<div class="card stat" ${key ? `data-pst="${key}" style="cursor:pointer"` : 'style="cursor:default"'}><div class="lbl"><i style="background:${c[0]};color:${c[1]}">${f.ic(icn, 15, 2.2)}</i>${esc(l)}</div><div class="num">${n}</div><div class="hint">${esc(h)}</div></div>`; }
function rowHTML(e, ct) {
  const f = H(); const a = num(e.amount) ? f.netOf(e) : 0; const bal = f.balanceOf(e); const dsc = num(e.amount) - a;
  const cst = f.costOf(e);
  const tags = `<span class="pytag ${isNew(e) ? 'ns' : 'rf'}">${isNew(e) ? 'New sale' : 'Refilling'}</span><span class="pytag ${ct[e.id] === 'new' ? 'nc' : 'oc'}">${ct[e.id] === 'new' ? 'New customer' : 'Old customer'}</span>${num(e.amount) ? (cst ? `<span class="pytag pf">Profit ${f.money(a - cst)}</span>` : `<span class="pytag oc">No expense</span>`) : ''}`;
  return `<div class="row pyrow" data-pyrow="${esc(e.id)}">
    <div class="avatar" style="background:${a ? '#E7F6EE' : '#F1F3F6'};color:${a ? '#067647' : '#667085'}">${esc(f.initials(e.shop))}</div>
    <div class="mid"><div class="name">${esc(e.shop || 'Untitled')}</div><div class="meta">${f.fmt(e.date)}${e.billNo ? ' · Bill ' + esc(e.billNo) : ''}</div><div class="pytags">${tags}</div></div>
    <div class="end"><div class="amt">${dsc > 0 && a ? `<s style="color:var(--ink3);font-size:12px;font-weight:700;margin-right:4px">${f.money(num(e.amount))}</s>` : ''}${num(e.amount) ? f.money(a) : '<span style="color:var(--ink3);font-size:13px">No amount</span>'}</div>${num(e.amount) ? (bal ? `<span class="pill s-soon">Due ${f.money(bal)}</span>` : `<span class="pill s-active">Paid</span>`) : ''}</div></div>`;
}
function exportCSV(list, ct) {
  const f = H(); if (!list.length) { f.toast('No bills in this year'); return; }
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const cols = ['Date', 'Shop', 'Contact person', 'Mobile', 'Bill no', 'Service type', 'Customer', 'Amount', 'Received', 'Balance', 'Payment', 'Payment mode', 'Discount', 'Final bill', 'Expense', 'Profit'];
  const rows = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(e => [e.date, e.shop, e.person, e.phone, e.billNo, isNew(e) ? 'New sale' : 'Refilling', ct[e.id] === 'new' ? 'New customer' : 'Old customer', num(e.amount), f.receivedOf(e), f.balanceOf(e), e.payment, e.payMode || '', num(e.discount), f.netOf(e), f.costOf(e), f.profitOf(e)].map(q).join(','));
  f.saveFile('payments-' + periodLabel(yearSel).replace(/\s+/g, '-') + '.csv', '\ufeff' + cols.map(q).join(',') + '\n' + rows.join('\n'), 'text/csv');
}

window.FTPay = { render, dashboardHTML, bindDashboard };
})();

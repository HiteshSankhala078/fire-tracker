/* Kharcho Tracker — Hitesh no personal hisab (kharcho, aavak, room split, udhar, cash/online)
   Data: Supabase tables "kharcho" (1 row = 1 entry) and "kharcho_settings". Demo: add ?demo to URL. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = n => Math.round((+n || 0) * 100) / 100;
const inr = (n, sign) => { n = r2(n); const s = Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 }); return (n < 0 ? '−' : (sign && n > 0 ? '+' : '')) + '₹' + s; };
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtMonth = k => { const [y, m] = k.split('-'); return MON[+m - 1] + ' ' + y; };
const fmtDate = d => { if (!d) return ''; const [y, m, dd] = d.split('-'); return +dd + ' ' + MON[+m - 1] + ' ' + y.slice(2); };
const fmtDay = d => { const dt = new Date(d + 'T00:00:00'); const t = today(); if (d === t) return 'Aaje · ' + fmtDate(d); const y = new Date(Date.now() - 864e5); y.setMinutes(y.getMinutes() - y.getTimezoneOffset()); if (d === y.toISOString().slice(0, 10)) return 'Kale · ' + fmtDate(d); return ['Ravi', 'Som', 'Mangal', 'Budh', 'Guru', 'Shukra', 'Shani'][dt.getDay()] + ' · ' + fmtDate(d); };
const addMonth = (k, n) => { let [y, m] = k.split('-').map(Number); m += n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + String(m).padStart(2, '0'); };
const sum = (a, f = x => x.amt) => r2(a.reduce((s, x) => s + (+f(x) || 0), 0));
const rid = () => Math.random().toString(36).slice(2, 8);

/* ---------- master lists ---------- */
const CATS = [
  { id: 'food', label: 'Food / Khavanu', e: '🍛' }, { id: 'snack', label: 'Snacks', e: '🍿' }, { id: 'grocery', label: 'Grocery / Kariyanu', e: '🥦' },
  { id: 'petrol', label: 'Petrol', e: '⛽' }, { id: 'travel', label: 'Travel / Bus', e: '🚌' }, { id: 'enjoy', label: 'Enjoyment', e: '🎬' },
  { id: 'shopping', label: 'Shopping', e: '🛍️' }, { id: 'bills', label: 'Bills / Recharge', e: '📱' }, { id: 'rent', label: 'Room rent / Light', e: '🏠' },
  { id: 'fire', label: 'Fire business', e: '🧯' }, { id: 'everbuz', label: 'Everbuz', e: '📦' }, { id: 'gift', label: 'Gift', e: '🎁' },
  { id: 'home', label: 'Ghar mate', e: '🏡' }, { id: 'health', label: 'Health / Medical', e: '💊' }, { id: 'other', label: 'Other', e: '➕' }
];
const FOR = { self: { label: 'Mara mate', e: '🙋' }, room: { label: 'Room', e: '🏠' }, friends: { label: 'Friends', e: '👥' }, home: { label: 'Ghar (Home town)', e: '🏡' } };
const SRC = [{ id: 'salary', label: 'Job salary', e: '💼' }, { id: 'fire', label: 'Fire work', e: '🧯' }, { id: 'everbuz', label: 'Everbuz', e: '📦' }, { id: 'other', label: 'Other', e: '💰' }];
const KIND = { expense: 'Kharcho', income: 'Aavak (Income)', give: 'Me aapya', get: 'Mane malya', transfer: 'Cash ⇄ Online', adjust: 'Balance sudharo' };
const DEF = { meName: 'Hitesh', people: [{ id: 'lalit', name: 'Lalit', phone: '' }, { id: 'sanjay', name: 'Sanjay', phone: '' }], roomMembers: ['me', 'lalit', 'sanjay'], opening: { cash: 0, online: 0 }, budget: 0, customCats: [] };

const allCats = () => [...CATS.slice(0, -1), ...(S.settings.customCats || []), CATS[CATS.length - 1]];
const cat = id => allCats().find(c => c.id === id) || { id, label: id || 'Other', e: '➕' };
const src = id => SRC.find(c => c.id === id) || SRC[3];
const pname = id => id === 'me' ? (S.settings.meName || 'Hitesh') : ((S.settings.people || []).find(p => p.id === id)?.name || 'Unknown');
const person = id => (S.settings.people || []).find(p => p.id === id);

/* ---------- state ---------- */
const S = { txns: [], settings: JSON.parse(JSON.stringify(DEF)), view: 'home', month: today().slice(0, 7), f: { period: 'month' }, year: +today().slice(0, 4), online: true };
let C = null; // computed

/* ---------- storage (Supabase or local demo) ---------- */
const Store = {
  mode: 'sb', sb: null, uid: null,
  async init() {
    if (/[?&]demo/.test(location.search) || !(window.APP_CONFIG && window.APP_CONFIG.supabaseUrl)) { this.mode = 'local'; return true; }
    if (!window.supabase || !window.supabase.createClient) { fatal('App files load na thaya. Internet check kari pachhi kholo.'); return false; }
    const c = window.APP_CONFIG;
    this.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'fst-auth' } });
    return true;
  },
  async session() {
    if (this.mode === 'local') return { user: { id: 'demo', email: 'demo' } };
    try { const s = (await this.sb.auth.getSession()).data.session; this.uid = s?.user?.id || null; return s; } catch (_) { return null; }
  },
  _l() { try { return JSON.parse(localStorage.getItem('kh-demo')) || { txns: [], settings: null }; } catch (_) { return { txns: [], settings: null }; } },
  _ls(d) { localStorage.setItem('kh-demo', JSON.stringify(d)); },
  async load() {
    if (this.mode === 'local') { const d = this._l(); return { txns: d.txns, settings: d.settings }; }
    const rows = []; let from = 0;
    for (;;) {
      const { data, error } = await this.sb.from('kharcho').select('id,data,created_at').order('created_at', { ascending: true }).range(from, from + 999);
      if (error) throw error; rows.push(...data); if (data.length < 1000) break; from += 1000;
    }
    const { data: st, error: e2 } = await this.sb.from('kharcho_settings').select('data').maybeSingle();
    if (e2) throw e2;
    return { txns: rows.map(r => ({ ...r.data, id: r.id, _c: r.created_at })), settings: st ? st.data : null };
  },
  clean(t) { const o = {}; for (const k in t) if (k[0] !== '_' && k !== 'id') o[k] = t[k]; return o; },
  async insert(t) {
    const data = this.clean(t);
    if (this.mode === 'local') { const d = this._l(); const row = { ...data, id: 'l' + Date.now() + rid(), _c: new Date().toISOString() }; d.txns.push(row); this._ls(d); return row; }
    const { data: r, error } = await this.sb.from('kharcho').insert({ data }).select('id,data,created_at').single();
    if (error) throw error; return { ...r.data, id: r.id, _c: r.created_at };
  },
  async insertMany(list) {
    if (this.mode === 'local') { for (const t of list) await this.insert(t); return; }
    for (let i = 0; i < list.length; i += 200) { const { error } = await this.sb.from('kharcho').insert(list.slice(i, i + 200).map(t => ({ data: this.clean(t) }))); if (error) throw error; }
  },
  async update(t) {
    const data = this.clean(t);
    if (this.mode === 'local') { const d = this._l(); const i = d.txns.findIndex(x => x.id === t.id); if (i >= 0) d.txns[i] = { ...data, id: t.id, _c: d.txns[i]._c }; this._ls(d); return; }
    const { error } = await this.sb.from('kharcho').update({ data, updated_at: new Date().toISOString() }).eq('id', t.id);
    if (error) throw error;
  },
  async remove(id) {
    if (this.mode === 'local') { const d = this._l(); d.txns = d.txns.filter(x => x.id !== id); this._ls(d); return; }
    const { error } = await this.sb.from('kharcho').delete().eq('id', id); if (error) throw error;
  },
  async saveSettings(s) {
    if (this.mode === 'local') { const d = this._l(); d.settings = s; this._ls(d); return; }
    const { error } = await this.sb.from('kharcho_settings').upsert({ user_id: this.uid, data: s, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) throw error;
  },
  live(cb) {
    if (this.mode === 'local') return;
    let t; const fire = () => { clearTimeout(t); t = setTimeout(cb, 600); };
    try { this.sb.channel('kharcho-live').on('postgres_changes', { event: '*', schema: 'public', table: 'kharcho' }, fire).on('postgres_changes', { event: '*', schema: 'public', table: 'kharcho_settings' }, fire).subscribe(); } catch (_) {}
  }
};

/* ---------- calculations ---------- */
const payer = t => t.paidBy || 'me';
function sharesOf(t) {
  if (t.kind !== 'expense') return {};
  const amt = r2(t.amount);
  if (t.forWhom === 'self' || t.forWhom === 'home' || !t.members || !t.members.length || t.noReturn) return { me: amt };
  const o = {};
  if (t.split === 'custom' && t.shares) { for (const m of t.members) o[m] = r2(t.shares[m]); return o; }
  const n = t.members.length, each = Math.floor(amt / n * 100) / 100;
  t.members.forEach(m => o[m] = each);
  const rem = r2(amt - each * n), tg = t.members.includes(payer(t)) ? payer(t) : t.members[0];
  o[tg] = r2(o[tg] + rem); return o;
}
function walletDelta(t) {
  const a = r2(t.amount), d = { cash: 0, online: 0 }, w = t.mode === 'cash' ? 'cash' : 'online';
  switch (t.kind) {
    case 'expense': if (payer(t) === 'me') d[w] -= a; break;
    case 'income': case 'get': d[w] += a; break;
    case 'give': d[w] -= a; break;
    case 'transfer': if (t.dir === 'c2o') { d.cash -= a; d.online += a; } else { d.online -= a; d.cash += a; } break;
    case 'adjust': d[t.wallet === 'cash' ? 'cash' : 'online'] += +t.amount || 0; break;
  }
  return d;
}
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || (a._c || '').localeCompare(b._c || '');
function compute() {
  const st = S.settings, txns = [...S.txns].sort(byDate);
  const wallet = { cash: +st.opening?.cash || 0, online: +st.opening?.online || 0 };
  const led = {}; const L = p => led[p] || (led[p] = { debits: [], credits: [] });
  for (const t of txns) {
    const d = walletDelta(t); wallet.cash += d.cash; wallet.online += d.online;
    t._sh = sharesOf(t); t._my = t.kind === 'expense' ? (t._sh.me || 0) : 0;
    if (t.kind === 'expense') {
      if (payer(t) === 'me') { if (!t.noReturn) for (const [m, a] of Object.entries(t._sh)) if (m !== 'me' && a > 0) L(m).debits.push({ t, amt: a, k: 'share' }); }
      else if (t._sh.me > 0) L(payer(t)).credits.push({ t, amt: t._sh.me, k: 'paidforme' });
    } else if (t.kind === 'give' && t.person) L(t.person).debits.push({ t, amt: r2(t.amount), k: 'give' });
    else if (t.kind === 'get' && t.person) L(t.person).credits.push({ t, amt: r2(t.amount), k: 'get' });
  }
  const status = {};
  for (const [pid, l] of Object.entries(led)) {
    l.D = sum(l.debits); l.C = sum(l.credits); l.bal = r2(l.D - l.C);
    let c = l.C; for (const x of l.debits) { const cov = Math.min(x.amt, c); c = r2(c - cov); x.st = cov >= x.amt - 0.004 ? 'paid' : cov > 0 ? 'part' : 'due'; status[x.t.id + '|' + pid] = x.st; }
    let dd = l.D; for (const x of l.credits) { const cov = Math.min(x.amt, dd); dd = r2(dd - cov); x.st = cov >= x.amt - 0.004 ? 'paid' : cov > 0 ? 'part' : 'due'; if (x.k === 'paidforme') status[x.t.id + '|me'] = x.st; }
  }
  const toGet = r2(Object.values(led).reduce((s, l) => s + Math.max(0, l.bal), 0));
  const toGive = r2(Object.values(led).reduce((s, l) => s + Math.max(0, -l.bal), 0));
  C = { wallet: { cash: r2(wallet.cash), online: r2(wallet.online) }, led, status, toGet, toGive };
}
function stats(list) {
  const o = { my: 0, paid: 0, inc: 0, avoid: 0, cat: {}, forw: {}, n: 0 };
  for (const t of list) {
    if (t.kind === 'expense') { o.n++; o.my += t._my; if (payer(t) === 'me') o.paid += r2(t.amount); if (t.need === 'no') o.avoid += t._my; o.cat[t.cat] = (o.cat[t.cat] || 0) + t._my; o.forw[t.forWhom || 'self'] = (o.forw[t.forWhom || 'self'] || 0) + t._my; }
    else if (t.kind === 'income') o.inc += r2(t.amount);
  }
  o.my = r2(o.my); o.paid = r2(o.paid); o.inc = r2(o.inc); o.avoid = r2(o.avoid); return o;
}
const inMonth = (k) => S.txns.filter(t => (t.date || '').startsWith(k));

/* ---------- UI helpers ---------- */
const root = () => $('#root');
function fatal(m) { root().innerHTML = `<div class="login"><div class="card"><h2 style="margin-bottom:8px">⚠️</h2><p>${esc(m)}</p></div></div>`; }
function toast(m) { $$('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
function layer(html, onMount) {
  const w = document.createElement('div'); w.className = 'overlay'; w.innerHTML = `<div class="sheet">${html}</div>`;
  w.addEventListener('mousedown', e => { if (e.target === w) close(w); });
  document.body.appendChild(w); document.body.style.overflow = 'hidden';
  $$('[data-close]', w).forEach(b => b.onclick = () => close(w));
  onMount && onMount(w); return w;
}
function close(w) { w.remove(); if (!$('.overlay')) document.body.style.overflow = ''; }
function confirmBox(title, msg, ok = 'Haa', danger = true) {
  return new Promise(res => {
    const w = layer(`<div class="sheet-h"><h2>${esc(title)}</h2></div><div class="sheet-b"><p style="color:var(--ink2)">${esc(msg)}</p></div>
      <div class="sheet-f"><button class="btn btn-ghost" data-n>Na</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-y>${esc(ok)}</button></div>`);
    $('[data-n]', w).onclick = () => { close(w); res(false); }; $('[data-y]', w).onclick = () => { close(w); res(true); };
  });
}
const setSync = (ok, txt) => { $$('[data-sync]').forEach(el => el.innerHTML = `<span class="dot ${ok ? 'ok' : 'warn'}"></span>${esc(txt)}`); };

/* ---------- boot ---------- */
async function boot() {
  if (!await Store.init()) return;
  const s = await Store.session();
  if (!s) return renderLogin();
  if (Store.mode === 'sb') Store.sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') renderLogin(); });
  // cached first (fast + offline)
  try { const c = JSON.parse(localStorage.getItem('kh-cache-' + (Store.uid || 'demo')) || 'null'); if (c) { S.txns = c.txns || []; S.settings = { ...DEF, ...(c.settings || {}) }; shell(); } } catch (_) {}
  await reload(true);
  Store.live(() => reload());
  window.addEventListener('online', () => reload());
}
async function reload(first) {
  try {
    const d = await Store.load();
    S.txns = d.txns || []; S.settings = { ...JSON.parse(JSON.stringify(DEF)), ...(d.settings || {}) };
    if (!d.settings && first) { try { await Store.saveSettings(S.settings); } catch (_) {} }
    try { localStorage.setItem('kh-cache-' + (Store.uid || 'demo'), JSON.stringify({ txns: S.txns, settings: S.settings })); } catch (_) {}
    S.online = true;
    if (!$('.app')) shell(); else render();
    setSync(true, Store.mode === 'local' ? 'Demo mode (aa device par j)' : 'Synced · ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) {
    S.online = false;
    const m = String(e?.message || e);
    if (/relation .*does not exist|kharcho/i.test(m) && /exist|schema/i.test(m)) { fatal('Database ma "kharcho" table nathi. Supabase ma setup SQL chalavo.'); return; }
    if (!$('.app')) shell();
    setSync(false, 'Offline · juno data');
    toast('Internet nathi / sync na thayu');
  }
}

function renderLogin() {
  root().innerHTML = `<div class="login"><form class="card">
    <div class="brand" style="padding:0 0 18px"><div class="brand-mark">₹</div><div><b>Kharcho Tracker</b><small>Fire Tracker valu j login</small></div></div>
    <div class="fld"><label>Email</label><input class="inp" type="email" name="email" autocomplete="username" required></div>
    <div class="fld"><label>Password</label><input class="inp" type="password" name="password" autocomplete="current-password" required></div>
    <button class="btn btn-primary btn-block" type="submit">Login</button><p class="hint" data-err style="color:var(--red)"></p></form></div>`;
  $('form').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('button', f); b.disabled = true; b.textContent = 'Login thay che…';
    const { error } = await Store.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
    if (error) { $('[data-err]').textContent = 'Login na thayu: ' + error.message; b.disabled = false; b.textContent = 'Login'; return; }
    root().innerHTML = '<div class="loading">Data load thay che…</div>'; boot();
  };
}

/* ---------- shell ---------- */
const NAV = [['home', '📊', 'Dashboard'], ['list', '🧾', 'Hisab'], ['people', '👥', 'Lena-Dena'], ['reports', '📈', 'Reports'], ['settings', '⚙️', 'Settings']];
function shell() {
  root().innerHTML = `<div class="app">
    <aside class="sidebar"><div class="brand"><div class="brand-mark">₹</div><div><b>Kharcho Tracker</b><small>${esc(S.settings.meName || 'Hitesh')} no hisab</small></div></div>
      ${NAV.map(n => `<button class="nav-btn" data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}
      <div class="side-foot"><button class="btn btn-primary btn-block" data-add>＋ Navi entry</button><div class="sync" data-sync></div></div></aside>
    <main class="main"><div class="topbar"><h1 data-title></h1><div class="grow"></div><div data-tools></div><button class="btn btn-primary desk-only" data-add>＋ Add</button></div>
      <div class="content" data-content></div></main>
    <nav class="bottom-nav">${NAV.slice(0, 2).map(n => `<button data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}<div class="spacer"></div>${NAV.slice(2, 4).map(n => `<button data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}</nav>
    <button class="fab" data-add aria-label="Add">＋</button></div>`;
  $$('[data-nav]').forEach(b => b.onclick = () => go(b.dataset.nav));
  $$('[data-add]').forEach(b => b.onclick = () => openForm());
  render();
}
function go(v, patch) { S.view = v; if (patch) Object.assign(S.f, patch); render(); window.scrollTo(0, 0); }
function render() {
  if (!$('.app')) return;
  compute();
  $$('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === S.view));
  const T = { home: 'Dashboard', list: 'Hisab', people: 'Lena-Dena', reports: 'Reports', settings: 'Settings' };
  $('[data-title]').textContent = T[S.view];
  const tools = $('[data-tools]'); tools.innerHTML = '';
  if (S.view === 'home') { tools.innerHTML = monthNav(); bindMonthNav(tools); }
  if (S.view !== 'settings' && S.view !== 'reports' && S.view !== 'list') {}
  if (S.view === 'home' || S.view === 'reports' || S.view === 'people' || S.view === 'list') { /* settings via icon on mobile */ }
  if (window.innerWidth <= 820 && S.view !== 'settings') tools.insertAdjacentHTML('beforeend', `<button class="icon-btn" data-gos>⚙️</button>`);
  const gs = $('[data-gos]', tools); if (gs) gs.onclick = () => go('settings');
  const c = $('[data-content]');
  ({ home: vHome, list: vList, people: vPeople, reports: vReports, settings: vSettings })[S.view](c);
}
const monthNav = () => `<div class="monthnav"><button data-m="-1">‹</button><b>${fmtMonth(S.month)}</b><button data-m="1">›</button></div>`;
function bindMonthNav(el) { $$('[data-m]', el).forEach(b => b.onclick = () => { S.month = addMonth(S.month, +b.dataset.m); render(); }); }

/* ---------- Dashboard ---------- */
function vHome(c) {
  const list = inMonth(S.month), s = stats(list), w = C.wallet, prev = stats(inMonth(addMonth(S.month, -1)));
  const diff = prev.my ? Math.round((s.my - prev.my) / prev.my * 100) : null;
  const catRows = Object.entries(s.cat).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const maxC = Math.max(1, ...catRows.map(x => x[1]));
  const fw = ['self', 'room', 'friends', 'home'].map(k => [k, r2(s.forw[k] || 0)]); const maxF = Math.max(1, ...fw.map(x => x[1]));
  const months = Array.from({ length: 6 }, (_, i) => addMonth(S.month, i - 5)), ms = months.map(m => stats(inMonth(m)));
  const maxT = Math.max(1, ...ms.map(x => Math.max(x.my, x.inc)));
  const people = Object.entries(C.led).filter(([, l]) => Math.abs(l.bal) > 0.004).sort((a, b) => b[1].bal - a[1].bal);
  const bud = +S.settings.budget || 0, bp = bud ? Math.min(100, s.my / bud * 100) : 0;
  const biz = k => r2(list.filter(t => t.kind === 'expense' && t.cat === k).reduce((a, t) => a + t._my, 0));
  const bizIn = k => r2(list.filter(t => t.kind === 'income' && t.src === k).reduce((a, t) => a + r2(t.amount), 0));
  const recent = [...S.txns].sort(byDate).reverse().slice(0, 6);
  c.innerHTML = `
  <div class="stats">
    <div class="card stat wallet"><div class="l">💵 Cash hath ma</div><div class="v">${inr(w.cash)}</div><div class="s">Online ${inr(w.online)}</div></div>
    <div class="card stat"><div class="l">🏦 Online / Bank</div><div class="v">${inr(w.online)}</div><div class="s">Total ${inr(w.cash + w.online)}</div></div>
    <div class="card stat click" data-go="people"><div class="l">🔴 Levana baki</div><div class="v red">${inr(C.toGet)}</div><div class="s">Bija pase thi</div></div>
    <div class="card stat click" data-go="people"><div class="l">🟠 Aapvana baki</div><div class="v amber">${inr(C.toGive)}</div><div class="s">Mare bija ne</div></div>
  </div>
  <div class="sec-h"><h3>${fmtMonth(S.month)} no hisab</h3></div>
  <div class="stats">
    <div class="card stat click" data-list="{}"><div class="l">🧾 Maro kharcho</div><div class="v">${inr(s.my)}</div><div class="s">${diff === null ? s.n + ' entries' : (diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff) + '% gaya mahina karta'}</div></div>
    <div class="card stat click" data-list='{"kind":"income"}'><div class="l">💰 Aavak (Income)</div><div class="v green">${inr(s.inc)}</div><div class="s">Bachat ${inr(s.inc - s.my)}</div></div>
    <div class="card stat click" data-list='{"need":"no"}'><div class="l">🤔 Vagar chali shakat</div><div class="v amber">${inr(s.avoid)}</div><div class="s">${s.my ? Math.round(s.avoid / s.my * 100) : 0}% kharcho ochho thai shakat</div></div>
    <div class="card stat click" data-list='{"kind":"expense"}'><div class="l">💸 Khisa mathi gaya</div><div class="v">${inr(s.paid)}</div><div class="s">Bija na bhag sathe</div></div>
  </div>
  ${bud ? `<div class="card pad" style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-weight:800"><span>🎯 Monthly budget</span><span>${inr(s.my)} / ${inr(bud)}</span></div>
    <div class="budget"><i class="${bp >= 100 ? 'over' : bp >= 80 ? 'warn' : ''}" style="width:${bp}%"></i></div><div class="muted" style="font-size:12.5px">${s.my > bud ? 'Budget karta ' + inr(s.my - bud) + ' vadhare' : inr(bud - s.my) + ' baki che'}</div></div>` : ''}
  <div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>Kya kharcho thayo</h3><span class="muted">Maro bhag</span></div>
      ${catRows.length ? catRows.map(([k, v]) => `<div class="bar-row" data-list='{"cat":"${esc(k)}"}'><div class="bar-l">${cat(k).e} ${esc(cat(k).label)}</div><div class="bar"><i style="width:${v / maxC * 100}%"></i></div><div class="bar-v">${inr(v)}<small>${Math.round(v / s.my * 100)}%</small></div></div>`).join('') : '<div class="empty">Aa mahina ma koi kharcho nathi</div>'}
    </div>
    <div>
      <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>Kona mate</h3></div>
        ${fw.map(([k, v]) => `<div class="bar-row" data-list='{"forWhom":"${k}"}'><div class="bar-l">${FOR[k].e} ${FOR[k].label}</div><div class="bar"><i style="width:${v / maxF * 100}%;background:#7A5AF8"></i></div><div class="bar-v">${inr(v)}</div></div>`).join('')}
      </div>
      <div class="card pad" style="margin-top:14px"><div class="sec-h" style="margin-top:0"><h3>Business</h3></div>
        ${['fire', 'everbuz'].map(k => `<div class="bar-row" style="grid-template-columns:1fr auto auto;gap:14px" data-list='{"cat":"${k}"}'><div class="bar-l">${cat(k).e} ${cat(k).label.replace(' business', '')}</div><div class="bar-v"><small>Kharcho</small>${inr(biz(k))}</div><div class="bar-v"><small>Aavak</small><span style="color:var(--green)">${inr(bizIn(k))}</span></div></div>`).join('')}
      </div>
    </div>
  </div>
  <div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>6 mahina</h3><div class="legend"><span><i style="background:var(--brand)"></i>Kharcho</span><span><i style="background:#12B76A"></i>Aavak</span></div></div>
      <div class="trend">${months.map((m, i) => `<div class="col ${m === S.month ? 'cur' : ''}" data-month="${m}" title="${fmtMonth(m)}: kharcho ${inr(ms[i].my)}, aavak ${inr(ms[i].inc)}"><div class="bars"><i style="height:${ms[i].my / maxT * 100}%"></i><i class="inc" style="height:${ms[i].inc / maxT * 100}%"></i></div><span>${MON[+m.slice(5) - 1]}</span></div>`).join('')}</div>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>Kon pase ketla</h3><button class="btn btn-soft btn-sm" data-go="people">Badha</button></div>
      ${people.length ? people.slice(0, 6).map(([pid, l]) => `<div class="led-row" data-person="${pid}" style="cursor:pointer"><div class="av" style="width:32px;height:32px;font-size:13px">${esc(pname(pid)[0])}</div><div class="x">${esc(pname(pid))}<small>${l.bal > 0 ? 'Tamne aapse' : 'Tamare aapvana'}</small></div><div class="v b ${l.bal > 0 ? 'red' : 'amber'}">${inr(Math.abs(l.bal))}</div></div>`).join('') : '<div class="empty"><div class="big">✅</div>Badho hisab clear che</div>'}
    </div>
  </div>
  <div class="sec-h"><h3>Chhelli entries</h3><button class="btn btn-soft btn-sm" data-go="list">Badhi juo</button></div>
  <div class="card">${recent.length ? recent.map(txRow).join('') : `<div class="empty"><div class="big">🧾</div>Haju koi entry nathi. ＋ dabavi ne pehlo kharcho umero.</div>`}</div>`;
  bindCommon(c);
  $$('[data-list]', c).forEach(el => el.onclick = () => { const p = JSON.parse(el.dataset.list); S.f = { period: 'month', ...p }; S.listMonth = S.month; go('list'); });
  $$('[data-month]', c).forEach(el => el.onclick = () => { S.month = el.dataset.month; render(); });
}
function bindCommon(c) {
  $$('[data-go]', c).forEach(el => el.onclick = () => go(el.dataset.go));
  $$('[data-tx]', c).forEach(el => el.onclick = () => openForm(S.txns.find(t => t.id === el.dataset.tx)));
  $$('[data-person]', c).forEach(el => el.onclick = () => openPerson(el.dataset.person));
}

/* ---------- one entry row ---------- */
function txTitle(t) {
  if (t.kind === 'expense') return t.note || cat(t.cat).label;
  if (t.kind === 'income') return t.note || src(t.src).label;
  if (t.kind === 'give') return (t.purpose === 'settle' ? 'Hisab chukvyo → ' : 'Udhar aapya → ') + pname(t.person);
  if (t.kind === 'get') return (t.purpose === 'udhar' ? 'Udhar lidha ← ' : 'Paisa malya ← ') + pname(t.person);
  if (t.kind === 'transfer') return t.dir === 'c2o' ? 'Cash → Online' : 'Online → Cash';
  if (t.kind === 'adjust') return 'Balance sudharo (' + (t.wallet === 'cash' ? 'Cash' : 'Online') + ')';
  return '';
}
function txIcon(t) { return t.kind === 'expense' ? cat(t.cat).e : t.kind === 'income' ? src(t.src).e : t.kind === 'give' ? '📤' : t.kind === 'get' ? '📥' : t.kind === 'transfer' ? '🔁' : '⚖️'; }
function txRow(t) {
  const meta = [], chips = [];
  let cls = 'out', amt = inr(t.amount), my = '';
  if (t.kind === 'expense') {
    if (t.note) meta.push(cat(t.cat).label); meta.push(FOR[t.forWhom || 'self'].e + ' ' + FOR[t.forWhom || 'self'].label);
    if (payer(t) === 'me') meta.push(t.mode === 'cash' ? '💵 Cash' : '🏦 Online'); else meta.push('💳 ' + esc(pname(payer(t))) + ' ae bharya');
    if (t.need === 'no') chips.push(`<span class="chip no">Vagar chali shakat</span>`);
    if (t._my !== r2(t.amount)) my = `<div class="my">Maro bhag ${inr(t._my)}</div>`;
    if (payer(t) === 'me' && !t.noReturn) for (const [m, a] of Object.entries(t._sh)) if (m !== 'me' && a > 0) { const st = C.status[t.id + '|' + m] || 'due'; chips.push(`<span class="chip ${st}">${st === 'paid' ? '✓' : '●'} ${esc(pname(m))} ${inr(a)}</span>`); }
    if (payer(t) !== 'me' && t._sh.me > 0) { const st = C.status[t.id + '|me'] || 'due'; chips.push(`<span class="chip ${st}">${st === 'paid' ? '✓ Chukvyu' : '● Aapvana'} ${inr(t._sh.me)} → ${esc(pname(payer(t)))}</span>`); }
    if (t.noReturn && t.forWhom !== 'self' && t.forWhom !== 'home') chips.push(`<span class="chip blue">Treat / pacha nathi levana</span>`);
  } else if (t.kind === 'income') { cls = 'in'; amt = '+' + inr(t.amount); meta.push('Aavak'); meta.push(t.mode === 'cash' ? '💵 Cash' : '🏦 Online'); }
  else if (t.kind === 'give' || t.kind === 'get') {
    cls = t.kind === 'get' ? 'in' : 'out'; amt = (t.kind === 'get' ? '+' : '−') + inr(t.amount); meta.push(t.mode === 'cash' ? '💵 Cash' : '🏦 Online');
    const st = C.status[t.id + '|' + t.person]; if (t.kind === 'give' && st) chips.push(`<span class="chip ${st}">${st === 'paid' ? '✓ Pacha aavi gaya' : st === 'part' ? '◐ Thoda aavya' : '● Pacha baki'}</span>`);
  } else if (t.kind === 'transfer') { cls = 'neutral'; meta.push(t.via ? 'Via ' + esc(t.via) : (t.dir === 'c2o' ? 'Cash jama' : 'ATM')); }
  else { cls = 'neutral'; amt = inr(t.amount, true); }
  if (t.note && t.kind !== 'expense' && t.kind !== 'income') meta.push(esc(t.note));
  return `<div class="tx" data-tx="${t.id}"><div class="em">${txIcon(t)}</div><div class="mid"><div class="t">${esc(txTitle(t))}</div><div class="m">${meta.map(x => `<span>${x}</span>`).join('')}</div>${chips.length ? `<div class="chips">${chips.join('')}</div>` : ''}</div>
    <div class="r"><div class="a ${cls}">${amt}</div>${my}<div class="my">${fmtDate(t.date)}</div></div></div>`;
}

/* ---------- Hisab (list + filters) ---------- */
function filtered() {
  const f = S.f, q = (f.q || '').toLowerCase().trim(), m = S.listMonth || S.month;
  return S.txns.filter(t => {
    if (f.period === 'month' && !(t.date || '').startsWith(m)) return false;
    if (f.period === 'year' && !(t.date || '').startsWith(String(S.year))) return false;
    if (f.period === 'range') { if (f.from && t.date < f.from) return false; if (f.to && t.date > f.to) return false; }
    if (f.kind && t.kind !== f.kind && !(f.kind === 'lend' && (t.kind === 'give' || t.kind === 'get'))) return false;
    if (f.cat && !(t.kind === 'expense' && t.cat === f.cat)) return false;
    if (f.forWhom && !(t.kind === 'expense' && (t.forWhom || 'self') === f.forWhom)) return false;
    if (f.need && !(t.kind === 'expense' && (t.need || 'yes') === f.need)) return false;
    if (f.mode && !(t.mode === f.mode && t.kind !== 'transfer' && t.kind !== 'adjust' && !(t.kind === 'expense' && payer(t) !== 'me'))) return false;
    if (f.src && !(t.kind === 'income' && t.src === f.src)) return false;
    if (f.person && !(t.person === f.person || payer(t) === f.person || (t.kind === 'expense' && (t.members || []).includes(f.person) && t.forWhom !== 'self' && t.forWhom !== 'home'))) return false;
    if (q && !(txTitle(t) + ' ' + (t.note || '') + ' ' + cat(t.cat).label + ' ' + (t.amount || '')).toLowerCase().includes(q)) return false;
    return true;
  }).sort(byDate).reverse();
}
function vList(c) {
  const f = S.f, m = S.listMonth || S.month, list = filtered(), s = stats(list);
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${String(cur || '') === v ? 'selected' : ''}>${esc(l)}</option>`;
  const sel = (k, first, opts) => `<select data-f="${k}" class="${f[k] ? 'on' : ''}">${opt('', first, f[k])}${opts.map(o => opt(o[0], o[1], f[k])).join('')}</select>`;
  const anyF = ['kind', 'cat', 'forWhom', 'need', 'mode', 'person', 'src', 'q'].some(k => f[k]);
  let groups = '', lastD = null, buf = [];
  const flush = () => { if (!buf.length) return; const dayMy = r2(buf.filter(t => t.kind === 'expense').reduce((a, t) => a + t._my, 0)); groups += `<div class="day-h"><span>${fmtDay(lastD)}</span><span>${dayMy ? inr(dayMy) : ''}</span></div><div class="card">${buf.map(txRow).join('')}</div>`; buf = []; };
  for (const t of list) { if (t.date !== lastD) { flush(); lastD = t.date; } buf.push(t); } flush();
  c.innerHTML = `
  <div class="filters">
    <select data-f="period">${opt('month', 'Mahino', f.period)}${opt('year', 'Aakhu varsh', f.period)}${opt('range', 'Date thi date', f.period)}${opt('all', 'Badhu', f.period)}</select>
    ${f.period === 'month' ? `<div class="monthnav"><button data-lm="-1">‹</button><b>${fmtMonth(m)}</b><button data-lm="1">›</button></div>` : ''}
    ${f.period === 'year' ? `<div class="monthnav"><button data-ly="-1">‹</button><b>${S.year}</b><button data-ly="1">›</button></div>` : ''}
    ${f.period === 'range' ? `<input type="date" data-f="from" value="${esc(f.from || '')}"><input type="date" data-f="to" value="${esc(f.to || '')}">` : ''}
    ${sel('kind', 'Badha prakar', [['expense', 'Kharcho'], ['income', 'Aavak'], ['lend', 'Lena-Dena'], ['transfer', 'Cash ⇄ Online']])}
    ${sel('cat', 'Badhi category', allCats().map(x => [x.id, x.e + ' ' + x.label]))}
    ${sel('forWhom', 'Kona mate', Object.entries(FOR).map(([k, v]) => [k, v.e + ' ' + v.label]))}
    ${sel('need', 'Jaruri?', [['yes', '✅ Jaruri hatu'], ['no', '🤔 Vagar chali shakat']])}
    ${sel('mode', 'Cash / Online', [['cash', '💵 Cash'], ['online', '🏦 Online']])}
    ${sel('person', 'Vyakti', (S.settings.people || []).map(p => [p.id, p.name]))}
    ${f.kind === 'income' ? sel('src', 'Aavak kya thi', SRC.map(x => [x.id, x.e + ' ' + x.label])) : ''}
    <input type="search" data-f="q" placeholder="🔍 Shodho (note, amount…)" value="${esc(f.q || '')}">
    ${anyF ? `<button class="btn btn-ghost btn-sm" style="height:38px" data-clear>✕ Clear</button>` : ''}
  </div>
  <div class="sumstrip">
    <div class="card"><div class="l">Maro kharcho</div><div class="v">${inr(s.my)}</div></div>
    <div class="card"><div class="l">Khisa mathi gaya</div><div class="v">${inr(s.paid)}</div></div>
    <div class="card"><div class="l">Aavak</div><div class="v" style="color:var(--green)">${inr(s.inc)}</div></div>
    <div class="card"><div class="l">Vagar chali shakat</div><div class="v" style="color:var(--amber)">${inr(s.avoid)}</div></div>
  </div>
  <div class="muted" style="font-size:12.5px;margin:4px 2px 0">${list.length} entries</div>
  ${groups || `<div class="card" style="margin-top:10px"><div class="empty"><div class="big">🔍</div>Aa filter ma koi entry nathi</div></div>`}
  <div style="margin-top:14px"><button class="btn btn-ghost btn-sm" data-csv>⬇ Aa list CSV (Excel) ma</button></div>`;
  $$('[data-f]', c).forEach(el => { const ev = el.type === 'search' ? 'input' : 'change'; el.addEventListener(ev, () => { S.f[el.dataset.f] = el.value; if (el.dataset.f === 'kind' && el.value !== 'income') S.f.src = ''; if (ev === 'input') { clearTimeout(vList._t); vList._t = setTimeout(() => { render(); const i = $('[data-f=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); } else render(); }); });
  $$('[data-lm]', c).forEach(b => b.onclick = () => { S.listMonth = addMonth(m, +b.dataset.lm); render(); });
  $$('[data-ly]', c).forEach(b => b.onclick = () => { S.year += +b.dataset.ly; render(); });
  const cl = $('[data-clear]', c); if (cl) cl.onclick = () => { S.f = { period: f.period, from: f.from, to: f.to }; render(); };
  $('[data-csv]', c).onclick = () => exportCSV(list);
  bindCommon(c);
}

/* ---------- People ---------- */
function vPeople(c) {
  const ppl = S.settings.people || [];
  c.innerHTML = `
  <div class="stats" style="grid-template-columns:repeat(2,1fr)">
    <div class="card stat"><div class="l">🔴 Total levana</div><div class="v red">${inr(C.toGet)}</div><div class="s">Bija tamne aapse</div></div>
    <div class="card stat"><div class="l">🟠 Total aapvana</div><div class="v amber">${inr(C.toGive)}</div><div class="s">Tame bija ne aapsho</div></div>
  </div>
  <div class="sec-h"><h3>Vyakti</h3><button class="btn btn-ghost btn-sm" data-newp>＋ Navi vyakti</button></div>
  <div class="people">${ppl.map(p => { const l = C.led[p.id]; const b = l ? l.bal : 0; const k = b > 0.004 ? 'red' : b < -0.004 ? 'amber' : 'green';
    return `<div class="card pcard ${k}" data-person="${p.id}"><div class="av">${esc(p.name[0] || '?')}</div><div style="flex:1;min-width:0"><div class="n">${esc(p.name)}${(S.settings.roomMembers || []).includes(p.id) ? ' <span class="chip brand">Room</span>' : ''}</div>
      <div class="b ${k}">${k === 'red' ? 'Tamne ' + inr(b) + ' aapse' : k === 'amber' ? 'Tamare ' + inr(-b) + ' aapvana' : '✓ Hisab clear'}</div></div><span class="muted">›</span></div>`; }).join('') || '<div class="empty">Koi vyakti nathi</div>'}</div>
  <div class="tip">💡 Room ma 300 no kharcho 3 jan vachhe → darek no 100. Lalit ae bharyu hoy to "Kone bharya" ma Lalit select karo, etle tamaro bhag Lalit na levana mathi ochho thai jase. Koi paisa aape tyare vyakti par tap kari "Paisa malya" dabavo — jetla aavya te juni entries green thai jase.</div>`;
  bindCommon(c);
  $('[data-newp]', c).onclick = () => editPerson();
}
function openPerson(pid) {
  const p = person(pid); if (!p) return;
  const l = C.led[pid] || { debits: [], credits: [], bal: 0 }, b = l.bal || 0;
  const rows = [...l.debits.map(x => ({ ...x, side: 'd' })), ...l.credits.map(x => ({ ...x, side: 'c' }))].sort((a, z) => byDate(z.t, a.t));
  const lbl = x => {
    if (x.k === 'share') return `${cat(x.t.cat).e} ${esc(x.t.note || cat(x.t.cat).label)}<small>Tame bharya ${inr(x.t.amount)} · ${esc(p.name)} no bhag</small>`;
    if (x.k === 'paidforme') return `${cat(x.t.cat).e} ${esc(x.t.note || cat(x.t.cat).label)}<small>${esc(p.name)} ae bharya ${inr(x.t.amount)} · tamaro bhag</small>`;
    if (x.k === 'give') return `📤 ${x.t.purpose === 'settle' ? 'Tame hisab chukvyo' : 'Tame udhar aapya'}<small>${x.t.mode === 'cash' ? 'Cash' : 'Online'}${x.t.note ? ' · ' + esc(x.t.note) : ''}</small>`;
    return `📥 ${x.t.purpose === 'udhar' ? 'Tame udhar lidha' : esc(p.name) + ' ae paisa aapya'}<small>${x.t.mode === 'cash' ? 'Cash' : 'Online'}${x.t.note ? ' · ' + esc(x.t.note) : ''}</small>`;
  };
  const stc = x => (x.k === 'share' || x.k === 'give' || x.k === 'paidforme') ? `<span class="chip ${x.st}">${x.st === 'paid' ? '✓' : x.st === 'part' ? '◐' : '●'}</span>` : '';
  const w = layer(`<div class="sheet-h"><div class="av">${esc(p.name[0])}</div><h2>${esc(p.name)}</h2><button class="icon-btn" data-edit>✏️</button><button class="icon-btn" data-close>✕</button></div>
    <div class="sheet-b">
      <div class="big-bal"><div class="muted">${b > 0.004 ? esc(p.name) + ' tamne aapse' : b < -0.004 ? 'Tamare ' + esc(p.name) + ' ne aapvana' : 'Hisab'}</div><div class="v b ${b > 0.004 ? 'red' : b < -0.004 ? 'amber' : 'green'}">${Math.abs(b) > 0.004 ? inr(Math.abs(b)) : '✓ Clear'}</div>
        <div class="muted" style="font-size:12.5px">Tamne levana ${inr(l.D || 0)} · malya/ochha ${inr(l.C || 0)}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button class="btn btn-green btn-sm" data-got>📥 Paisa malya</button><button class="btn btn-ghost btn-sm" data-gave>📤 Paisa aapya</button>
        ${b > 0.004 ? `<button class="btn btn-ghost btn-sm" data-wa>💬 WhatsApp yaad</button>` : ''}
        <button class="btn btn-ghost btn-sm" data-filter>🧾 Badhi entries</button>
      </div>
      ${rows.length ? rows.map(x => `<div class="led-row"><div class="d">${fmtDate(x.t.date)}</div><div class="x" data-tx="${x.t.id}" style="cursor:pointer">${lbl(x)}</div><div class="v ${x.side === 'd' ? 'b red' : 'b green'}">${x.side === 'd' ? '+' : '−'}${inr(x.amt)}</div>${stc(x)}</div>`).join('') : '<div class="empty">Haju koi hisab nathi</div>'}
      <p class="hint">+ = tamne levana vadhya, − = malya ke tamaro bhag ochho thayo. ✓ green = chukvai gayu, ● red = baki.</p>
    </div>`, w => {
    $('[data-edit]', w).onclick = () => { close(w); editPerson(p); };
    $('[data-got]', w).onclick = () => { close(w); openForm(null, { kind: 'get', person: pid, purpose: b < -0.004 ? 'udhar' : 'settle', amount: b > 0 ? b : '' }); };
    $('[data-gave]', w).onclick = () => { close(w); openForm(null, { kind: 'give', person: pid, purpose: b < -0.004 ? 'settle' : 'udhar', amount: b < 0 ? -b : '' }); };
    $('[data-filter]', w).onclick = () => { close(w); S.f = { period: 'all', person: pid }; go('list'); };
    const wa = $('[data-wa]', w); if (wa) wa.onclick = () => {
      const due = l.debits.filter(x => x.st !== 'paid').map(x => `• ${fmtDate(x.t.date)} ${x.k === 'give' ? 'Udhar' : (x.t.note || cat(x.t.cat).label)}: ${inr(x.amt)}`).join('\n');
      const msg = `Hi ${p.name}, hisab:\n${due}\n\nTotal baki: ${inr(b)}\n- ${S.settings.meName || 'Hitesh'}`;
      const ph = (p.phone || '').replace(/\D/g, ''); window.open('https://wa.me/' + (ph ? (ph.length === 10 ? '91' + ph : ph) : '') + '?text=' + encodeURIComponent(msg), '_blank');
    };
    $$('[data-tx]', w).forEach(el => el.onclick = () => { close(w); openForm(S.txns.find(t => t.id === el.dataset.tx)); });
  });
}
function editPerson(p, after) {
  const isNew = !p; p = p || { id: '', name: '', phone: '' };
  const inRoom = (S.settings.roomMembers || []).includes(p.id);
  const used = p.id && S.txns.some(t => t.person === p.id || t.paidBy === p.id || (t.members || []).includes(p.id));
  const w = layer(`<div class="sheet-h"><h2>${isNew ? 'Navi vyakti' : 'Edit ' + esc(p.name)}</h2><button class="icon-btn" data-close>✕</button></div>
    <div class="sheet-b"><div class="fld"><label>Naam</label><input class="inp" data-n value="${esc(p.name)}" placeholder="Jem ke Rahul"></div>
    <div class="fld"><label>Mobile (WhatsApp mate, optional)</label><input class="inp" data-ph type="tel" value="${esc(p.phone || '')}"></div>
    <label class="check"><input type="checkbox" data-room ${inRoom ? 'checked' : ''}> Room member che (room kharcho ma default bhag padshe)</label></div>
    <div class="sheet-f">${!isNew ? `<button class="btn btn-danger" data-del>Delete</button>` : ''}<button class="btn btn-primary" data-save>Save</button></div>`, w => {
    $('[data-n]', w).focus();
    $('[data-save]', w).onclick = async () => {
      const name = $('[data-n]', w).value.trim(); if (!name) return toast('Naam lakho');
      const st = JSON.parse(JSON.stringify(S.settings));
      if (isNew) { p = { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) + '-' + rid(), name, phone: $('[data-ph]', w).value.trim() }; st.people.push(p); }
      else { const x = st.people.find(q => q.id === p.id); x.name = name; x.phone = $('[data-ph]', w).value.trim(); }
      st.roomMembers = (st.roomMembers || ['me']).filter(id => id !== p.id); if ($('[data-room]', w).checked) st.roomMembers.push(p.id);
      if (!await saveSettings(st)) return; close(w); render(); after && after(p);
    };
    const d = $('[data-del]', w); if (d) d.onclick = async () => {
      if (used) return toast('Aa vyakti ni entries che, etle delete na thay');
      if (!await confirmBox('Delete ' + p.name + '?', 'Aa vyakti list mathi nikli jase.', 'Delete')) return;
      const st = JSON.parse(JSON.stringify(S.settings)); st.people = st.people.filter(q => q.id !== p.id); st.roomMembers = st.roomMembers.filter(q => q !== p.id);
      if (await saveSettings(st)) { close(w); render(); }
    };
  });
}
async function saveSettings(st) { try { await Store.saveSettings(st); S.settings = st; cacheNow(); return true; } catch (e) { toast('Save na thayu: ' + (e.message || e)); return false; } }
function cacheNow() { try { localStorage.setItem('kh-cache-' + (Store.uid || 'demo'), JSON.stringify({ txns: S.txns, settings: S.settings })); } catch (_) {} }

/* ---------- Add / Edit form ---------- */
function openForm(t, preset) {
  const isNew = !t;
  const last = JSON.parse(localStorage.getItem('kh-last') || '{}');
  const d = t ? JSON.parse(JSON.stringify(t)) : Object.assign({ kind: 'expense', date: today(), amount: '', mode: last.mode || 'online', cat: '', need: 'yes', forWhom: 'self', paidBy: 'me', members: [...(S.settings.roomMembers || ['me'])], split: 'equal', shares: {}, noReturn: false, src: 'salary', person: '', purpose: 'udhar', dir: 'o2c', via: 'ATM', wallet: 'cash', note: '' }, preset || {});
  if (!d.members) d.members = [...(S.settings.roomMembers || ['me'])];
  if (!d.shares) d.shares = {};
  const w = layer(`<div class="sheet-h"><h2>${isNew ? 'Navi entry' : 'Entry edit'}</h2>${!isNew ? `<button class="icon-btn" title="Copy" data-dup>⧉</button>` : ''}<button class="icon-btn" data-close>✕</button></div><div class="sheet-b" data-body></div>
    <div class="sheet-f">${!isNew ? `<button class="btn btn-danger" data-del style="flex:0 0 auto">🗑</button>` : ''}<button class="btn btn-primary" data-save>Save</button></div>`);
  const body = $('[data-body]', w);
  const pills = (key, items, cls = '') => `<div class="pills">${items.map(([v, l]) => `<button type="button" class="pill ${cls} ${d[key] === v ? 'on' : ''}" data-k="${key}" data-v="${esc(v)}">${l}</button>`).join('')}</div>`;
  const people = () => S.settings.people || [];
  function draw() {
    const k = d.kind;
    const grp = d.forWhom === 'room' || d.forWhom === 'friends';
    let h = `<div class="seg">${[['expense', '💸 Kharcho'], ['income', '💰 Aavak'], ['lend', '🤝 Lena-Dena'], ['transfer', '🔁 Cash⇄Online']].map(([v, l]) => `<button type="button" class="${(v === 'lend' ? (k === 'give' || k === 'get') : k === v) ? 'on' : ''}" data-kind="${v}">${l}</button>`).join('')}</div>`;
    if (k === 'adjust') h = `<div class="preview">⚖️ Balance sudharo entry — ${d.wallet === 'cash' ? 'Cash' : 'Online'} ma ${inr(d.amount, true)}</div>`;
    h += `<div class="fld"><div class="amt"><span>₹</span><input data-amt type="number" inputmode="decimal" step="0.01" placeholder="0" value="${esc(d.amount)}"></div></div>`;
    if (k === 'expense') {
      h += `<div class="fld"><span class="lbl">Shena mate kharcho? (category)</span>${pills('cat', allCats().map(c => [c.id, c.e + ' ' + esc(c.label)]))}</div>
        <div class="fld"><span class="lbl">Aa kharcho jaruri hato?</span><div class="yn"><button type="button" class="pill yes ${d.need === 'yes' ? 'on' : ''}" data-k="need" data-v="yes">✅ YES · jaruri hato</button><button type="button" class="pill no ${d.need === 'no' ? 'on' : ''}" data-k="need" data-v="no">🤔 NO · vagar chali shakat</button></div></div>
        <div class="fld"><span class="lbl">Kona mate?</span>${pills('forWhom', Object.entries(FOR).map(([v, x]) => [v, x.e + ' ' + x.label]))}</div>`;
      if (grp) {
        const cand = d.forWhom === 'room' ? [...new Set(['me', ...(S.settings.roomMembers || []), ...d.members])] : ['me', ...people().map(p => p.id)];
        h += `<div class="fld"><span class="lbl">Ketla jan mate? (bhag kona kona)</span><div class="pills">${cand.map(id => `<button type="button" class="pill ${d.members.includes(id) ? 'on' : ''}" data-mem="${id}">${id === 'me' ? '🙋 ' : ''}${esc(pname(id))}</button>`).join('')}<button type="button" class="pill add" data-addp>＋ Navi vyakti</button></div></div>
          <div class="row2"><div class="fld"><label>Kone bharya?</label><select class="inp" data-paid>${['me', ...people().map(p => p.id)].filter(id => id === 'me' || d.members.includes(id) || d.paidBy === id).map(id => `<option value="${id}" ${payer(d) === id ? 'selected' : ''}>${esc(pname(id))}${id === 'me' ? ' (me)' : ''}</option>`).join('')}</select></div>
          <div class="fld"><label>Bhag kevi rite?</label><select class="inp" data-split><option value="equal" ${d.split !== 'custom' ? 'selected' : ''}>Sarkha bhag</option><option value="custom" ${d.split === 'custom' ? 'selected' : ''}>Custom amount</option></select></div></div>`;
        if (d.split === 'custom') h += `<div class="custom-split" style="margin:-6px 0 14px">${d.members.map(id => `<div><span>${esc(pname(id))}</span><input class="inp" type="number" inputmode="decimal" data-sh="${id}" value="${esc(d.shares[id] ?? '')}" placeholder="0"></div>`).join('')}</div>`;
        if (payer(d) === 'me') h += `<label class="check" style="margin:-6px 0 8px"><input type="checkbox" data-noret ${d.noReturn ? 'checked' : ''}> Treat / gift — pacha levana nathi</label>`;
      }
      h += `<div data-prev></div>`;
      if (payer(d) === 'me') h += `<div class="fld"><span class="lbl">Payment kevi rite?</span>${pills('mode', [['online', '🏦 Online'], ['cash', '💵 Cash']])}</div>`;
    }
    if (k === 'income') h += `<div class="fld"><span class="lbl">Aavak kya thi?</span>${pills('src', SRC.map(x => [x.id, x.e + ' ' + x.label]))}</div><div class="fld"><span class="lbl">Kevi rite aavya?</span>${pills('mode', [['online', '🏦 Online'], ['cash', '💵 Cash']])}</div>`;
    if (k === 'give' || k === 'get') {
      const bal = d.person && C.led[d.person] ? C.led[d.person].bal : 0;
      h += `<div class="fld"><div class="yn"><button type="button" class="pill ${k === 'give' ? 'on' : ''}" data-k="kind" data-v="give">📤 Me aapya</button><button type="button" class="pill ${k === 'get' ? 'on' : ''}" data-k="kind" data-v="get">📥 Mane malya</button></div></div>
        <div class="fld"><span class="lbl">${k === 'give' ? 'Kone aapya?' : 'Kon pase thi malya?'}</span><div class="pills">${people().map(p => `<button type="button" class="pill ${d.person === p.id ? 'on' : ''}" data-k="person" data-v="${p.id}">${esc(p.name)}</button>`).join('')}<button type="button" class="pill add" data-addp>＋ Navi vyakti</button></div>
        ${d.person ? `<div class="hint">${esc(pname(d.person))}: ${bal > 0.004 ? 'tamne ' + inr(bal) + ' aapvana baki che' : bal < -0.004 ? 'tamare ' + inr(-bal) + ' aapvana baki che' : 'hisab clear che'}</div>` : ''}</div>
        <div class="fld"><span class="lbl">Shena mate?</span>${k === 'give' ? pills('purpose', [['udhar', '🤝 Udhar aapya (pacha aavse)'], ['settle', '✔ Mara baki chukvya']]) : pills('purpose', [['settle', '✔ Baki paisa pacha aavya'], ['udhar', '🤝 Me udhar lidha']])}</div>
        <div class="fld"><span class="lbl">Cash ke online?</span>${pills('mode', [['online', '🏦 Online'], ['cash', '💵 Cash']])}</div>`;
    }
    if (k === 'transfer') h += `<div class="fld"><span class="lbl">Shu karyu?</span>${pills('dir', [['o2c', '🏧 Online → Cash (ATM / friend pase thi cash)'], ['c2o', '💵 Cash → Online (cash aapi online lidha)']])}</div>
        <div class="fld"><label>Kevi rite? (ATM ke friend nu naam)</label><input class="inp" data-via list="via-list" value="${esc(d.via || '')}"><datalist id="via-list"><option value="ATM">${people().map(p => `<option value="${esc(p.name)}">`).join('')}</datalist></div>`;
    h += `<div class="row2"><div class="fld"><label>Date</label><input class="inp" type="date" data-date value="${esc(d.date)}"></div><div class="fld"><label>Note (optional)</label><input class="inp" data-note value="${esc(d.note || '')}" placeholder="${k === 'expense' ? 'Jem ke Pizza, Movie…' : ''}"></div></div>`;
    body.innerHTML = h; bind(); preview();
  }
  function preview() {
    const el = $('[data-prev]', body); if (!el) return;
    const a = r2(d.amount); if (!a || !(d.forWhom === 'room' || d.forWhom === 'friends')) { el.innerHTML = ''; return; }
    if (!d.members.length) { el.innerHTML = `<div class="preview" style="background:var(--red-l);color:var(--red)">Ochha ma ochhi 1 vyakti select karo</div>`; return; }
    if (d.noReturn && payer(d) === 'me') { el.innerHTML = `<div class="preview">🎁 Akho ${inr(a)} tamaro kharcho ganashe, koi pase thi levana nathi.</div>`; return; }
    const sh = sharesOf({ ...d, kind: 'expense', amount: a });
    if (d.split === 'custom') { const tot = r2(Object.values(sh).reduce((x, y) => x + y, 0)); if (Math.abs(tot - a) > 0.009) { el.innerHTML = `<div class="preview" style="background:var(--amber-l);color:var(--amber)">Bhag no total ${inr(tot)} che, amount ${inr(a)} che — sarkhu karo</div>`; return; } }
    const lines = [];
    if (payer(d) === 'me') { for (const [m, v] of Object.entries(sh)) if (m !== 'me') lines.push(`<b>${esc(pname(m))}</b> tamne <b>${inr(v)}</b> aapse`); }
    else if (sh.me) lines.push(`Tamaro bhag <b>${inr(sh.me)}</b> — <b>${esc(pname(payer(d)))}</b> ne aapvana (tena levana mathi ochha thase)`);
    el.innerHTML = `<div class="preview">${d.split !== 'custom' ? `${d.members.length} jan · darek no bhag <b>${inr(sh[d.members[0]] || 0)}</b><br>` : ''}${lines.join('<br>') || 'Fakt tamaro kharcho'}${sh.me ? `<br>Tamaro kharcho: <b>${inr(sh.me)}</b>` : ''}</div>`;
  }
  function bind() {
    $$('[data-kind]', body).forEach(b => b.onclick = () => { const v = b.dataset.kind; d.kind = v === 'lend' ? (d.kind === 'get' ? 'get' : 'give') : v; if (d.kind === 'give' && !preset) d.purpose = 'udhar'; if (d.kind === 'get') d.purpose = d.purpose || 'settle'; draw(); });
    $$('[data-k]', body).forEach(b => b.onclick = () => {
      const key = b.dataset.k, v = b.dataset.v; d[key] = v;
      if (key === 'kind') d.purpose = v === 'give' ? 'udhar' : 'settle';
      if (key === 'forWhom') { if (v === 'room') { d.members = [...(S.settings.roomMembers || ['me'])]; } if (v === 'friends') d.members = ['me']; if (v === 'self' || v === 'home') d.paidBy = 'me'; if (v === 'home' && !d.cat) d.cat = 'home'; if (v === 'room' && !d.cat) d.cat = 'food'; d.shares = {}; }
      if (key === 'cat' && v === 'home' && d.forWhom === 'self') d.forWhom = 'home';
      draw();
    });
    const amt = $('[data-amt]', body); amt.oninput = () => { d.amount = amt.value; preview(); }; if (!d.amount) setTimeout(() => amt.focus(), 60);
    $$('[data-mem]', body).forEach(b => b.onclick = () => { const id = b.dataset.mem; d.members = d.members.includes(id) ? d.members.filter(x => x !== id) : [...d.members, id]; if (payer(d) !== 'me' && !d.members.includes(payer(d))) d.paidBy = 'me'; draw(); });
    const pd = $('[data-paid]', body); if (pd) pd.onchange = () => { d.paidBy = pd.value; if (d.paidBy !== 'me') d.noReturn = false; draw(); };
    const sp = $('[data-split]', body); if (sp) sp.onchange = () => { d.split = sp.value; if (d.split === 'custom') { const sh = sharesOf({ ...d, split: 'equal', kind: 'expense', amount: r2(d.amount) }); d.shares = sh; } draw(); };
    $$('[data-sh]', body).forEach(i => i.oninput = () => { d.shares[i.dataset.sh] = i.value; preview(); });
    const nr = $('[data-noret]', body); if (nr) nr.onchange = () => { d.noReturn = nr.checked; preview(); };
    $$('[data-addp]', body).forEach(b => b.onclick = () => editPerson(null, p => { if (d.kind === 'expense') d.members.push(p.id); else d.person = p.id; draw(); }));
    const dt = $('[data-date]', body); dt.onchange = () => d.date = dt.value;
    const nt = $('[data-note]', body); nt.oninput = () => d.note = nt.value;
    const via = $('[data-via]', body); if (via) via.oninput = () => d.via = via.value;
  }
  draw();
  $('[data-save]', w).onclick = async () => {
    const a = r2(d.amount);
    if (!a || (a < 0 && d.kind !== 'adjust')) return toast('Amount lakho');
    if (!d.date) return toast('Date select karo');
    const out = { kind: d.kind, date: d.date, amount: a, note: (d.note || '').trim() };
    if (d.kind === 'expense') {
      if (!d.cat) return toast('Category select karo');
      Object.assign(out, { cat: d.cat, need: d.need || 'yes', forWhom: d.forWhom || 'self', paidBy: 'me', mode: d.mode });
      if (out.forWhom === 'room' || out.forWhom === 'friends') {
        if (!d.members.length) return toast('Ketla jan mate te select karo');
        out.members = [...d.members]; out.paidBy = payer(d); out.split = d.split === 'custom' ? 'custom' : 'equal'; out.noReturn = out.paidBy === 'me' && !!d.noReturn;
        if (out.split === 'custom') { out.shares = {}; out.members.forEach(m => out.shares[m] = r2(d.shares[m])); const tot = r2(Object.values(out.shares).reduce((x, y) => x + y, 0)); if (Math.abs(tot - a) > 0.009) return toast('Custom bhag no total amount jetlo karo'); }
        if (out.paidBy !== 'me') delete out.mode;
      }
    } else if (d.kind === 'income') Object.assign(out, { src: d.src || 'other', mode: d.mode });
    else if (d.kind === 'give' || d.kind === 'get') { if (!d.person) return toast('Vyakti select karo'); Object.assign(out, { person: d.person, purpose: d.purpose || (d.kind === 'give' ? 'udhar' : 'settle'), mode: d.mode }); }
    else if (d.kind === 'transfer') Object.assign(out, { dir: d.dir || 'o2c', via: (d.via || '').trim() });
    else if (d.kind === 'adjust') Object.assign(out, { wallet: d.wallet });
    const b = $('[data-save]', w); b.disabled = true; b.textContent = 'Save thay che…';
    try {
      if (isNew) { const row = await Store.insert(out); S.txns.push(row); }
      else { out.id = t.id; out._c = t._c; await Store.update(out); const i = S.txns.findIndex(x => x.id === t.id); S.txns[i] = out; }
      if (out.mode) localStorage.setItem('kh-last', JSON.stringify({ mode: out.mode }));
      cacheNow(); close(w); render(); toast(isNew ? '✓ Entry save thai' : '✓ Update thai');
    } catch (e) { b.disabled = false; b.textContent = 'Save'; toast('Save na thayu: ' + (e.message || e)); }
  };
  const del = $('[data-del]', w); if (del) del.onclick = async () => {
    if (!await confirmBox('Aa entry delete karvi?', txTitle(t) + ' · ' + inr(t.amount) + ' · ' + fmtDate(t.date), 'Delete')) return;
    try { await Store.remove(t.id); S.txns = S.txns.filter(x => x.id !== t.id); cacheNow(); close(w); render(); toast('Delete thai'); } catch (e) { toast('Delete na thayu: ' + (e.message || e)); }
  };
  const dup = $('[data-dup]', w); if (dup) dup.onclick = () => { close(w); const c = JSON.parse(JSON.stringify(t)); delete c.id; delete c._c; c.date = today(); openForm(null, c); };
}

/* ---------- Reports ---------- */
function vReports(c) {
  const y = S.year, months = Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0'));
  const ms = months.map(m => stats(inMonth(m))), ys = stats(S.txns.filter(t => (t.date || '').startsWith(String(y))));
  const room = m => r2(inMonth(m).filter(t => t.kind === 'expense' && t.forWhom === 'room').reduce((a, t) => a + t._my, 0));
  const catTot = Object.entries(ys.cat).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), maxC = Math.max(1, ...catTot.map(x => x[1]));
  const avoidTop = S.txns.filter(t => t.kind === 'expense' && t.need === 'no' && (t.date || '').startsWith(String(y))).sort((a, b) => b._my - a._my).slice(0, 8);
  const cell = v => v ? inr(v) : '<span style="color:var(--line)">—</span>';
  const yIn = k => r2(S.txns.filter(t => t.kind === 'income' && t.src === k && (t.date || '').startsWith(String(y))).reduce((a, t) => a + r2(t.amount), 0));
  c.innerHTML = `
  <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><div class="monthnav"><button data-ly="-1">‹</button><b>${y}</b><button data-ly="1">›</button></div></div>
  <div class="stats">
    <div class="card stat"><div class="l">🧾 Varsh no maro kharcho</div><div class="v">${inr(ys.my)}</div><div class="s">Mahine avg ${inr(ys.my / Math.max(1, ms.filter(x => x.my || x.inc).length))}</div></div>
    <div class="card stat"><div class="l">💰 Varsh ni aavak</div><div class="v green">${inr(ys.inc)}</div><div class="s">Bachat ${inr(ys.inc - ys.my)}</div></div>
    <div class="card stat"><div class="l">🤔 Vagar chali shakat</div><div class="v amber">${inr(ys.avoid)}</div><div class="s">${ys.my ? Math.round(ys.avoid / ys.my * 100) : 0}% of kharcho</div></div>
    <div class="card stat"><div class="l">🧯 Fire / 📦 Everbuz</div><div class="v" style="font-size:16px">${inr(ys.cat.fire || 0)} / ${inr(ys.cat.everbuz || 0)}</div><div class="s">Aavak ${inr(yIn('fire'))} / ${inr(yIn('everbuz'))}</div></div>
  </div>
  <div class="sec-h"><h3>Mahina pramane</h3><span class="muted">Row par tap karo</span></div>
  <div class="card tbl-wrap"><table class="tbl"><thead><tr><th>Mahino</th><th>Maro kharcho</th><th>Aavak</th><th>Bachat</th><th>Vagar chali shakat</th><th>Room</th><th>Food</th><th>Fire</th><th>Everbuz</th><th>Shopping</th></tr></thead><tbody>
  ${months.map((m, i) => { const s = ms[i]; const f = r2((s.cat.food || 0) + (s.cat.snack || 0)); return `<tr class="click" data-mo="${m}"><td>${MON[i]}</td><td>${cell(s.my)}</td><td style="color:var(--green)">${cell(s.inc)}</td><td style="color:${s.inc - s.my < 0 ? 'var(--red)' : 'var(--green)'}">${s.inc || s.my ? inr(s.inc - s.my) : cell(0)}</td><td style="color:var(--amber)">${cell(s.avoid)}</td><td>${cell(room(m))}</td><td>${cell(f)}</td><td>${cell(r2(s.cat.fire || 0))}</td><td>${cell(r2(s.cat.everbuz || 0))}</td><td>${cell(r2(s.cat.shopping || 0))}</td></tr>`; }).join('')}
  </tbody><tfoot><tr><td>Total</td><td>${inr(ys.my)}</td><td>${inr(ys.inc)}</td><td>${inr(ys.inc - ys.my)}</td><td>${inr(ys.avoid)}</td><td>${inr(months.reduce((a, m) => a + room(m), 0))}</td><td>${inr((ys.cat.food || 0) + (ys.cat.snack || 0))}</td><td>${inr(ys.cat.fire || 0)}</td><td>${inr(ys.cat.everbuz || 0)}</td><td>${inr(ys.cat.shopping || 0)}</td></tr></tfoot></table></div>
  <div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>${y} category pramane</h3></div>${catTot.length ? catTot.map(([k, v]) => `<div class="bar-row" data-cat="${esc(k)}"><div class="bar-l">${cat(k).e} ${esc(cat(k).label)}</div><div class="bar"><i style="width:${v / maxC * 100}%"></i></div><div class="bar-v">${inr(v)}<small>${Math.round(v / ys.my * 100)}%</small></div></div>`).join('') : '<div class="empty">Data nathi</div>'}</div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>🤔 Aa kharcho ochho kari shakat</h3></div>${avoidTop.length ? avoidTop.map(t => `<div class="led-row" data-tx="${t.id}" style="cursor:pointer"><div class="d">${fmtDate(t.date)}</div><div class="x">${cat(t.cat).e} ${esc(t.note || cat(t.cat).label)}</div><div class="v">${inr(t._my)}</div></div>`).join('') : '<div class="empty">Badha kharcha jaruri hata 👍</div>'}</div>
  </div>`;
  $$('[data-ly]', c).forEach(b => b.onclick = () => { S.year += +b.dataset.ly; render(); });
  $$('[data-mo]', c).forEach(r => r.onclick = () => { S.month = r.dataset.mo; go('home'); });
  $$('[data-cat]', c).forEach(r => r.onclick = () => { S.f = { period: 'year', cat: r.dataset.cat }; go('list'); });
  bindCommon(c);
}

/* ---------- Settings ---------- */
function vSettings(c) {
  const st = S.settings;
  c.innerHTML = `
  <div class="grid2">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>💵 Shuruat nu balance</h3></div>
      <p class="hint" style="margin:-4px 0 12px">App sharu karo te divase tamara pase ketla cash ane ketla online/bank ma hata te lakho. Pachhi badhu automatic ganashe.</p>
      <div class="row2"><div class="fld"><label>Cash</label><input class="inp" type="number" inputmode="decimal" data-oc value="${esc(st.opening?.cash || 0)}"></div><div class="fld"><label>Online / Bank</label><input class="inp" type="number" inputmode="decimal" data-oo value="${esc(st.opening?.online || 0)}"></div></div>
      <div class="fld"><label>Monthly budget (optional, maro kharcho)</label><input class="inp" type="number" inputmode="decimal" data-bud value="${esc(st.budget || '')}" placeholder="Jem ke 10000"></div>
      <div class="fld"><label>Tamaru naam</label><input class="inp" data-me value="${esc(st.meName || 'Hitesh')}"></div>
      <button class="btn btn-primary" data-sv>Save</button>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>⚖️ Balance match karo</h3></div>
      <p class="hint" style="margin:-4px 0 12px">Khisa ma gani ne je sacho cash che (ke bank app ma je balance che) te lakho. Farak hase to "Balance sudharo" entry bani jase.</p>
      <div class="row2"><div class="fld"><label>Sacho cash (app: ${inr(C.wallet.cash)})</label><input class="inp" type="number" inputmode="decimal" data-rc placeholder="${C.wallet.cash}"></div><div class="fld"><label>Sacho online (app: ${inr(C.wallet.online)})</label><input class="inp" type="number" inputmode="decimal" data-ro placeholder="${C.wallet.online}"></div></div>
      <button class="btn btn-ghost" data-rec>Match karo</button>
    </div>
  </div>
  <div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>🏠 Room members</h3><button class="btn btn-soft btn-sm" data-go="people">Vyakti manage</button></div>
      <div class="pills">${[{ id: 'me', name: pname('me') }, ...(st.people || [])].map(p => `<button class="pill ${(st.roomMembers || []).includes(p.id) ? 'on' : ''}" data-rm="${p.id}">${esc(p.name)}</button>`).join('')}</div>
      <p class="hint">Room kharcho umerta aa loko default select thase (entry vakhte badli shakay).</p>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>🏷️ Potani category</h3></div>
      <div class="pills" style="margin-bottom:10px">${(st.customCats || []).map(x => `<span class="pill">${esc(x.e)} ${esc(x.label)} <button data-dc="${esc(x.id)}" style="color:var(--red)">✕</button></span>`).join('') || '<span class="muted" style="font-size:13px">Haju koi nathi</span>'}</div>
      <div style="display:flex;gap:8px"><input class="inp" data-ce placeholder="😀" style="width:64px;text-align:center"><input class="inp" data-cl placeholder="Jem ke Gym, Cigarette…"><button class="btn btn-ghost" data-ac>Add</button></div>
    </div>
  </div>
  <div class="card pad" style="margin-top:14px"><div class="sec-h" style="margin-top:0"><h3>💾 Backup</h3></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-csvall>⬇ Badhi entries CSV (Excel)</button><button class="btn btn-ghost btn-sm" data-json>⬇ Full backup (JSON)</button>
    <label class="btn btn-ghost btn-sm">⬆ Backup mathi umero<input type="file" accept=".json" data-imp hidden></label>
    ${Store.mode === 'sb' ? `<button class="btn btn-danger btn-sm" data-out>Sign out</button>` : ''}</div>
    <p class="hint">${S.txns.length} entries · Data Supabase ma safe che ane phone + PC banne ma sync thay che. <a href="../" style="color:var(--brand);font-weight:700">🧯 Fire Tracker kholo</a></p>
  </div>`;
  bindCommon(c);
  $('[data-sv]', c).onclick = async () => { const s = JSON.parse(JSON.stringify(st)); s.opening = { cash: r2($('[data-oc]', c).value), online: r2($('[data-oo]', c).value) }; s.budget = r2($('[data-bud]', c).value); s.meName = $('[data-me]', c).value.trim() || 'Hitesh'; if (await saveSettings(s)) { toast('✓ Save thayu'); render(); } };
  $('[data-rec]', c).onclick = async () => {
    const list = [];
    for (const [k, sel] of [['cash', '[data-rc]'], ['online', '[data-ro]']]) { const v = $(sel, c).value; if (v === '') continue; const diff = r2(+v - C.wallet[k]); if (Math.abs(diff) > 0.004) list.push({ kind: 'adjust', wallet: k, amount: diff, date: today(), note: 'App ' + inr(C.wallet[k]) + ' → sacho ' + inr(+v) }); }
    if (!list.length) return toast('Balance barabar j che 👍');
    try { for (const t of list) S.txns.push(await Store.insert(t)); cacheNow(); render(); toast('✓ Balance match thai gayu'); } catch (e) { toast('Na thayu: ' + (e.message || e)); }
  };
  $$('[data-rm]', c).forEach(b => b.onclick = async () => { const s = JSON.parse(JSON.stringify(st)); const id = b.dataset.rm; s.roomMembers = (s.roomMembers || []).includes(id) ? s.roomMembers.filter(x => x !== id) : [...(s.roomMembers || []), id]; if (await saveSettings(s)) render(); });
  $('[data-ac]', c).onclick = async () => { const l = $('[data-cl]', c).value.trim(); if (!l) return toast('Category nu naam lakho'); const s = JSON.parse(JSON.stringify(st)); s.customCats = [...(s.customCats || []), { id: 'c-' + rid(), label: l, e: $('[data-ce]', c).value.trim() || '🏷️' }]; if (await saveSettings(s)) render(); };
  $$('[data-dc]', c).forEach(b => b.onclick = async () => { if (S.txns.some(t => t.cat === b.dataset.dc)) return toast('Aa category ni entries che, etle delete na thay'); const s = JSON.parse(JSON.stringify(st)); s.customCats = s.customCats.filter(x => x.id !== b.dataset.dc); if (await saveSettings(s)) render(); });
  $('[data-csvall]', c).onclick = () => exportCSV([...S.txns].sort(byDate));
  $('[data-json]', c).onclick = () => download('kharcho-backup-' + today() + '.json', JSON.stringify({ app: 'kharcho', exported: new Date().toISOString(), settings: S.settings, txns: S.txns.map(t => ({ ...Store.clean(t), id: t.id })) }, null, 1), 'application/json');
  $('[data-imp]', c).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (d.app !== 'kharcho' || !Array.isArray(d.txns)) return toast('Aa Kharcho backup file nathi');
      const have = new Set(S.txns.map(t => t.id)); const add = d.txns.filter(t => !have.has(t.id));
      if (!await confirmBox('Backup umerva?', add.length + ' navi entries umerase (je pehla thi che te nahi umeray).', 'Umero', false)) return;
      await Store.insertMany(add); await reload(); toast('✓ ' + add.length + ' entries umerai');
    } catch (err) { toast('File vanchai nahi: ' + (err.message || err)); }
  };
  const out = $('[data-out]', c); if (out) out.onclick = async () => { if (await confirmBox('Sign out?', 'Pachhu login karvu padshe. Data online safe rehse.', 'Sign out')) { await Store.sb.auth.signOut(); renderLogin(); } };
}

/* ---------- export ---------- */
function download(name, text, type) { const b = new Blob([text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportCSV(list) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['Date', 'Prakar', 'Vigat', 'Category', 'Kona mate', 'Jaruri', 'Amount', 'Maro bhag', 'Kone bharya', 'Members', 'Cash/Online', 'Vyakti', 'Note'];
  const rows = list.map(t => [t.date, KIND[t.kind] || t.kind, txTitle(t), t.kind === 'expense' ? cat(t.cat).label : t.kind === 'income' ? src(t.src).label : '', t.kind === 'expense' ? FOR[t.forWhom || 'self'].label : '', t.kind === 'expense' ? (t.need === 'no' ? 'NO' : 'YES') : '', t.amount, t.kind === 'expense' ? t._my : '', t.kind === 'expense' ? pname(payer(t)) : '', (t.members || []).map(pname).join(' + '), t.kind === 'transfer' ? (t.dir === 'c2o' ? 'Cash→Online' : 'Online→Cash') : (t.mode || ''), t.person ? pname(t.person) : '', t.note || '']);
  download('kharcho-' + today() + '.csv', '﻿' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
}

let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if ($('.app') && !$('.overlay')) render(); }, 200); });
window.KH = { S, Store, compute: () => C, sharesOf };
boot();
})();

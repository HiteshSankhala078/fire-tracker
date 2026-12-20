/* Everbuz Business — Sanjay & Hitesh no business hisab (Flipkart / Amazon / Website / Offline)
   Data: Supabase table "everbuz_state" (1 row, id = 'main', aakho business data JSON) + "everbuz_backups" (roj no backup).
   Data format juna Firebase dashboard (everbuz.web.app) jevu j che, etle banne vachche import / sync thai shake.
   Demo (dummy data vagar, aa device par j): URL ma ?demo umero. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = n => Math.round((+n || 0) * 100) / 100;
const num = v => { v = parseFloat(v); return isNaN(v) ? 0 : v; };
const inr = (n, sign) => { n = r2(n); const s = Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 }); return (n < 0 ? '−' : (sign && n > 0 ? '+' : '')) + '₹' + s; };
const inr0 = n => { n = Math.round(+n || 0); return (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN'); };
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtMonth = k => { const [y, m] = k.split('-'); return MON[+m - 1] + ' ' + y; };
const fmtDate = d => { if (!d || !/^\d{4}-\d\d-\d\d/.test(d)) return esc(d || ''); const [y, m, dd] = d.slice(0, 10).split('-'); return +dd + ' ' + MON[+m - 1] + ' ' + y.slice(2); };
const clone = o => JSON.parse(JSON.stringify(o));
const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));

/* ---------- master lists (juna dashboard jeva j) ---------- */
const CH = ['Flipkart', 'Amazon', 'Self Website', 'Offline', 'Common'];
const SALE_CH = ['Flipkart', 'Amazon', 'Self Website', 'Offline'];
const PARTNERS = ['Sanjay', 'Hitesh'];
const COGS = 'Product Purchase / COGS';
const EXP_CATS = [COGS, 'Packaging & Labels', 'Courier & Shipping', 'Platform Fees & Commission', 'Rent', 'Salary & Wages', 'Utilities', 'Software & Tools', 'Marketing (Non-Ads)', 'Other'];
const BANK_CATS = ['Sales Revenue', 'Partner Investment', 'Partner Withdrawal', 'Expense Payment', 'Ads Payment', 'Refund / Chargeback', 'Transfer', 'Other'];
const AD_CH = ['Amazon Ads', 'Flipkart Ads', 'Meesho Ads', 'Meta Ads (FB/Insta)', 'Google Ads', 'Other'];
const LIST_CH = ['Amazon', 'Flipkart', 'Meesho', 'Self Website', 'Warehouse', 'Own Stock'];
const PROD_CATS = ['Bottles & Flasks', 'Baby Products', 'Umbrellas', 'Keychains & Accessories', 'Kitchen & Dining', 'Home & Living', 'Electronics & Accessories', 'Fashion & Apparel', 'Beauty & Personal Care', 'Toys & Stationery', 'Other'];
const ORDER_STATUS = ['To pack', 'In transit', 'Delivered', 'Return requested', 'Return in progress', 'Returned', 'Return cancelled', 'Cancelled'];
const OPEN_RET = ['Return requested', 'Return in progress'];
const SHIPPED = ['In transit', 'Delivered', 'Return requested', 'Return in progress', 'Returned', 'Return cancelled'];
const MOVE = { opening: 'Opening count', purchase: 'Navo maal (kharidi)', sale: 'Vechayu / dispatch', return: 'Return pacho aavyo', damage: 'Damage', gift: 'Gift / sample', personal: 'Partner personal use', adjust: 'Count sudharo (+/−)' };
const PACKING_LOSS = 5;   // return order par bagadto packing (₹)

/* ---------- table schemas: [key, label, type, required, options] ---------- */
const T = {
  bank: { name: 'Bank entry', pre: 'B', f: [['date', 'Tarikh', 'date', 1], ['description', 'Vigat (statement ma lakhyu hoy te)', 'text', 1], ['txnType', 'Credit (aavya) / Debit (gaya)', 'select', 1, ['Credit', 'Debit']], ['amount', 'Amount (₹)', 'number', 1], ['category', 'Category', 'select', 1, BANK_CATS], ['channel', 'Channel', 'select', 0, CH], ['partner', 'Kona khata nu', 'select', 0, ['Business', ...PARTNERS]], ['cogs', 'Vechela maal no cost ₹ (fakt order vagar ni sale mate)', 'number', 0], ['note', 'Note', 'text', 0]] },
  expenses: { name: 'Kharcho', pre: 'E', f: [['date', 'Tarikh', 'date', 1], ['category', 'Category', 'select', 1, EXP_CATS], ['amount', 'Amount (₹)', 'number', 1], ['paidBy', 'Kone chukavya', 'select', 1, ['Business', ...PARTNERS]], ['channel', 'Channel', 'select', 0, CH], ['note', 'Vigat', 'text', 0]] },
  ads: { name: 'Ads kharcho', pre: 'A', f: [['date', 'Tarikh', 'date', 1], ['channel', 'Kya ads', 'select', 1, AD_CH], ['campaign', 'Campaign', 'text', 0], ['amount', 'Amount (₹)', 'number', 1], ['note', 'Note', 'text', 0]] },
  investments: { name: 'Partner moodi', pre: 'INV', f: [['date', 'Tarikh', 'date', 1], ['partner', 'Partner', 'select', 1, PARTNERS], ['type', 'Prakar', 'select', 1, ['Capital Investment', 'Withdrawal']], ['amount', 'Amount (₹)', 'number', 1], ['method', 'Kevi rite', 'select', 0, ['Bank Transfer', 'UPI', 'Cash', 'Cheque']], ['note', 'Vigat', 'text', 0]] },
  products: { name: 'Product (SKU)', pre: 'P', f: [['sku', 'SKU', 'text', 1], ['name', 'Naam', 'text', 1], ['category', 'Category', 'select', 0, PROD_CATS], ['costPrice', 'Kharidi kimmat / nang (GST + packing sathe)', 'number', 1], ['note', 'Note', 'text', 0]] },
  listings: { name: 'Listing', pre: 'L', f: [['sku', 'SKU', 'sku', 1], ['channel', 'Channel', 'select', 1, LIST_CH], ['listingPrice', 'Vechan kimmat (₹)', 'number', 0], ['feePercent', 'Fee %', 'number', 0], ['status', 'Status', 'select', 0, ['Active', 'Inactive', 'Out of Stock']], ['note', 'Note', 'text', 0]] },
  orders: { name: 'Order', pre: 'O', f: [['date', 'Order tarikh', 'date', 1], ['channel', 'Channel', 'select', 1, SALE_CH], ['orderItemId', 'Order ID', 'text', 0], ['sku', 'SKU', 'sku', 1], ['status', 'Status', 'select', 1, ORDER_STATUS], ['returnType', 'Return prakar', 'select', 0, ['-', 'RTO', 'Customer Return']], ['sellerPrice', 'Vechan kimmat (₹)', 'number', 0], ['netSettlement', 'Haath ma aavse / aavya (₹)', 'number', 0], ['payoutDate', 'Payment tarikh', 'date', 0], ['utr', 'UTR / Ref', 'text', 0], ['payment', 'Payment', 'select', 0, ['Pending', 'Paid', 'Deducted', '-']], ['productCost', 'Product cost (₹)', 'number', 0], ['note', 'Note', 'text', 0]] },
  moves: { name: 'Stock entry', pre: 'M', f: [['date', 'Tarikh', 'date', 1], ['sku', 'SKU', 'sku', 1], ['type', 'Prakar', 'select', 1, Object.keys(MOVE)], ['qty', 'Nang (+ aavya / − gaya)', 'number', 1], ['note', 'Note', 'text', 0]] }
};
const TABLES = Object.keys(T);

/* ---------- state ---------- */
const EMPTY = () => ({ meta: { businessName: 'Everbuz', openingBalance: 0, createdAt: today() }, nextId: {}, investments: [], products: [], listings: [], bank: [], expenses: [], ads: [], orders: [], moves: [] });
const S = { d: EMPTY(), ver: null, view: 'home', tab: {}, f: { q: '', ch: '', st: '' }, online: true, busy: false };
let C = null;

/* ---------- storage (Supabase; ?demo = aa device par j) ---------- */
const Store = {
  mode: 'sb', sb: null, uid: null, email: '',
  async init() {
    if (/[?&]demo/.test(location.search) || !(window.APP_CONFIG && window.APP_CONFIG.supabaseUrl)) { this.mode = 'local'; return true; }
    if (!window.supabase || !window.supabase.createClient) { fatal('App files load na thaya. Internet check kari pachhi kholo.'); return false; }
    const c = window.APP_CONFIG;
    this.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'fst-auth' } });
    return true;
  },
  async session() {
    if (this.mode === 'local') return { user: { id: 'demo', email: 'demo' } };
    try { const s = (await this.sb.auth.getSession()).data.session; this.uid = s?.user?.id || null; this.email = s?.user?.email || ''; return s; } catch (_) { return null; }
  },
  async load() {
    if (this.mode === 'local') { const x = JSON.parse(localStorage.getItem('eb-demo') || 'null'); return x ? { data: x.data, ver: x.ver } : null; }
    const { data, error } = await this.sb.from('everbuz_state').select('data,updated_at').eq('id', 'main').maybeSingle();
    if (error) throw error;
    return data ? { data: data.data, ver: data.updated_at } : null;
  },
  async save(d) {
    const ver = new Date().toISOString();
    if (this.mode === 'local') { localStorage.setItem('eb-demo', JSON.stringify({ data: d, ver })); return ver; }
    const { data, error } = await this.sb.from('everbuz_state').upsert({ id: 'main', data: d, updated_at: ver, updated_by: this.uid }).select('updated_at').single();
    if (error) throw error;
    this.backup(d);
    return data.updated_at;
  },
  async backup(d) {   // roj ek backup (juno data pachho lavva mate)
    try {
      const k = 'eb-last-backup', last = +localStorage.getItem(k) || 0;
      if (Date.now() - last < 20 * 3600e3) return;
      const { error } = await this.sb.from('everbuz_backups').insert({ data: d });
      if (!error) localStorage.setItem(k, String(Date.now()));
    } catch (_) {}
  },
  live(cb) {
    if (this.mode === 'local') return;
    try { this.sb.channel('everbuz-live').on('postgres_changes', { event: '*', schema: 'public', table: 'everbuz_state' }, p => cb(p)).subscribe(); } catch (_) {}
  }
};

/* ---------- data helpers ---------- */
function normalize(d) {
  d = d && typeof d === 'object' ? d : EMPTY();
  const e = EMPTY();
  for (const k of Object.keys(e)) if (d[k] == null) d[k] = e[k];
  for (const t of TABLES) if (!Array.isArray(d[t])) d[t] = [];
  // juna dashboard nu "closing stock" row: have app jaate stock gane che
  d.expenses.forEach(x => { if (!x.auto && /^Closing stock adjustment/i.test(x.note || '') && x.category === COGS) x.auto = 'closingStock'; });
  // juna "packing reallocation" rows: have return order mujab ganay che
  d.expenses = d.expenses.filter(x => !/^Packing used on \d+ returned|^Offset of the row above - packing/i.test(x.note || ''));
  // stock register na hoy (juna dashboard mathi aavyu) to listing stock mathi opening banavo
  if (!d.moves.length && d.listings.some(l => num(l.stock))) {
    const qty = {}; d.listings.forEach(l => { if (num(l.stock)) qty[l.sku] = (qty[l.sku] || 0) + num(l.stock); });
    Object.entries(qty).forEach(([sku, q]) => d.moves.push({ id: nextId(d, 'moves'), date: today(), sku, type: 'opening', qty: q, note: 'Opening count (juna dashboard na stock mujab)' }));
  }
  return d;
}
function nextId(d, t) {
  const pre = T[t].pre; d.nextId = d.nextId || {};
  let n = +d.nextId[t] || 0;
  const max = d[t].reduce((m, r) => { const x = +(String(r.id || '').replace(pre, '')); return isNaN(x) ? m : Math.max(m, x); }, 0);
  n = Math.max(n, max + 1); d.nextId[t] = n + 1; return pre + n;
}
const prod = (sku, d = S.d) => d.products.find(p => p.sku === sku);
const cost = (sku, d = S.d) => num(prod(sku, d)?.costPrice);

/* derived fields kept in the data so the old dashboard (mirror) keeps working */
function syncDerived(d) {
  const q = stockQty(d);
  const seen = new Set();
  d.listings.forEach(l => { if (!seen.has(l.sku)) { l.stock = Math.max(0, q[l.sku] || 0); seen.add(l.sku); } else l.stock = 0; });
  Object.keys(q).forEach(sku => { if (!seen.has(sku) && q[sku] > 0 && prod(sku, d)) d.listings.push({ id: nextId(d, 'listings'), sku, channel: 'Own Stock', stock: q[sku], listingPrice: 0, feePercent: 0, status: 'Active', note: 'Auto: stock register mathi' }); });
  const sv = stockValue(d, q);
  let row = d.expenses.find(x => x.auto === 'closingStock');
  if (!row) { row = { id: nextId(d, 'expenses'), category: COGS, paidBy: 'Business', channel: 'Common', auto: 'closingStock' }; d.expenses.push(row); }
  Object.assign(row, { date: today(), amount: -r2(sv), note: 'Closing stock adjustment: unsold stock at cost (auto, Everbuz app). Do not edit.' });
  d.meta.updatedBy = 'everbuz-app';
}
function stockQty(d = S.d) { const q = {}; d.moves.forEach(m => { q[m.sku] = (q[m.sku] || 0) + num(m.qty); }); return q; }
function stockValue(d = S.d, q = stockQty(d)) { return Object.entries(q).reduce((a, [sku, n]) => a + Math.max(0, n) * cost(sku, d), 0); }

/* ---------- calculations ---------- */
function compute() {
  const d = S.d, q = stockQty(d), sv = r2(stockValue(d, q));
  const bankBal = r2(num(d.meta.openingBalance) + d.bank.reduce((a, b) => a + (b.txnType === 'Credit' ? num(b.amount) : -num(b.amount)), 0));
  const inv = {}; PARTNERS.forEach(p => inv[p] = { in: 0, out: 0 });
  d.investments.forEach(i => { const p = inv[i.partner] || (inv[i.partner] = { in: 0, out: 0 }); if (i.type === 'Withdrawal') p.out += num(i.amount); else p.in += num(i.amount); });
  const capital = Object.values(inv).reduce((a, p) => a + p.in - p.out, 0);
  // P&L (bank ma aavela vechan par, juna dashboard jem j)
  const revenue = r2(d.bank.filter(b => b.category === 'Sales Revenue' && b.txnType !== 'Debit').reduce((a, b) => a + num(b.amount), 0));
  const purchases = r2(d.expenses.filter(e => e.category === COGS && !e.auto).reduce((a, e) => a + num(e.amount), 0));
  const cogs = r2(purchases - sv);
  const opexBy = {}; d.expenses.filter(e => e.category !== COGS).forEach(e => opexBy[e.category] = r2((opexBy[e.category] || 0) + num(e.amount)));
  const opex = r2(Object.values(opexBy).reduce((a, b) => a + b, 0));
  const ads = r2(d.ads.reduce((a, x) => a + num(x.amount), 0));
  const net = r2(revenue - cogs - opex - ads);
  // channel-wise
  const ch = {}; CH.forEach(c => ch[c] = { revenue: 0, cogs: 0, opex: 0, ads: 0, packing: 0 });
  let allocated = 0;
  d.bank.forEach(b => { if (b.category !== 'Sales Revenue' || b.txnType === 'Debit') return; const c = ch[b.channel] ? b.channel : bankCh(b); ch[c].revenue += num(b.amount); if (num(b.cogs)) { ch[c].cogs += num(b.cogs); allocated += num(b.cogs); } });
  d.orders.forEach(o => {
    const c = ch[o.channel] ? o.channel : 'Common';
    if (o.status === 'Delivered' && o.payment === 'Paid' && num(o.productCost)) { ch[c].cogs += num(o.productCost); allocated += num(o.productCost); }
    if (num(o.packingLoss)) { ch[c].packing += num(o.packingLoss); ch.Common.packing -= num(o.packingLoss); }
  });
  d.expenses.forEach(e => {
    if (e.category === COGS) { if (!e.auto && e.channel && e.channel !== 'Common' && e.channel !== 'Flipkart' && ch[e.channel]) { ch[e.channel].cogs += num(e.amount); allocated += num(e.amount); } return; }
    const c = ch[e.channel] ? e.channel : 'Common'; ch[c].opex += num(e.amount);
  });
  ch.Common.cogs += cogs - allocated;
  d.ads.forEach(a => { const c = a.bizChannel || (a.channel === 'Flipkart Ads' ? 'Flipkart' : a.channel === 'Amazon Ads' ? 'Amazon' : 'Common'); ch[c].ads += num(a.amount); });
  CH.forEach(c => { const x = ch[c]; x.opex += x.packing; x.net = r2(x.revenue - x.cogs - x.opex - x.ads); });
  // SKU stats
  const sku = {};
  const S0 = k => sku[k] || (sku[k] = { sku: k, orders: 0, delivered: 0, rto: 0, cret: 0, open: 0, settle: 0, cost: 0, packing: 0 });
  d.orders.forEach(o => {
    const x = S0(o.sku); x.orders++;
    if (o.status === 'Delivered' || o.status === 'Return cancelled') x.delivered++;
    if (/Return/.test(o.status) && o.status !== 'Return cancelled') { if (o.returnType === 'RTO') x.rto++; else x.cret++; }
    if (OPEN_RET.includes(o.status)) x.open++;
    if (o.payment !== 'Pending') x.settle += num(o.netSettlement);
    if (o.status === 'Delivered') x.cost += num(o.productCost);
    x.packing += num(o.packingLoss);
  });
  Object.values(sku).forEach(x => { x.profit = r2(x.settle - x.cost - x.packing); x.retPct = x.orders ? Math.round((x.rto + x.cret) / x.orders * 100) : 0; x.stock = q[x.sku] || 0; });
  d.products.forEach(p => { const x = S0(p.sku); x.stock = q[p.sku] || 0; x.profit = x.profit || 0; x.retPct = x.retPct || 0; });
  // monthly (cash)
  const mon = {};
  const M0 = k => mon[k] || (mon[k] = { sales: 0, purchase: 0, opex: 0, ads: 0, other: 0 });
  d.bank.forEach(b => { if (b.category === 'Sales Revenue' && b.txnType !== 'Debit') M0((b.date || '').slice(0, 7)).sales += num(b.amount); });
  d.expenses.forEach(e => { if (e.auto) return; const m = M0((e.date || '').slice(0, 7)); if (e.category === COGS) m.purchase += num(e.amount); else m.opex += num(e.amount); });
  d.ads.forEach(a => M0((a.date || '').slice(0, 7)).ads += num(a.amount));
  const pendingPay = r2(d.orders.filter(o => o.payment === 'Pending' && !OPEN_RET.includes(o.status)).reduce((a, o) => a + num(o.netSettlement), 0));
  C = { q, sv, bankBal, inv, capital, revenue, purchases, cogs, opexBy, opex, ads, net, ch, sku, mon, pendingPay };
  return C;
}
function bankCh(b) { const t = (b.description || '').toUpperCase(); return /AMAZON/.test(t) ? 'Amazon' : /RAZORPAY/.test(t) ? 'Self Website' : /FLIPKART/.test(t) ? 'Flipkart' : 'Common'; }

/* ---------- save: hamesha taza data par badlav (2 partner ek sathe vapre to pan data na jay) ---------- */
async function mutate(fn, msg) {
  if (S.busy) return false; S.busy = true; setSync(null, 'Save thay che…');
  try {
    const fresh = await Store.load();
    const d = normalize(fresh ? fresh.data : S.d);
    fn(d); syncDerived(d);
    S.ver = await Store.save(d); S.d = d; cacheNow();
    setSync(true, 'Synced · ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    render(); if (msg) toast(msg); mirror();
    return true;
  } catch (e) { setSync(false, 'Save na thayu'); toast('Save na thayu: ' + (e.message || e)); return false; }
  finally { S.busy = false; }
}
function cacheNow() { try { localStorage.setItem('eb-cache-' + (Store.uid || 'demo'), JSON.stringify({ d: S.d, ver: S.ver })); } catch (_) {} }

/* ---------- juna Firebase dashboard (everbuz.web.app) sathe sync ---------- */
const FB = { project: 'everbuz', doc: 'dashboards/everbuz-main' };
async function fbToken(key) {
  const k = 'eb-fb-tok'; let t = JSON.parse(localStorage.getItem(k) || 'null');
  if (t && t.key === key && t.exp > Date.now() + 60e3) return t.id;
  let j;
  if (t && t.key === key && t.refresh) {
    j = await (await fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(t.refresh) })).json();
    if (j.id_token) t = { key, id: j.id_token, refresh: j.refresh_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 };
    else t = null;
  } else t = null;
  if (!t) {
    j = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) })).json();
    if (!j.idToken) throw new Error('Firebase login na thayu (API key check karo)');
    t = { key, id: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
  }
  localStorage.setItem(k, JSON.stringify(t)); return t.id;
}
const fbUrl = () => 'https://firestore.googleapis.com/v1/projects/' + FB.project + '/databases/(default)/documents/' + FB.doc;
async function fbRead(key) {
  const r = await fetch(fbUrl(), { headers: { Authorization: 'Bearer ' + await fbToken(key) } });
  if (!r.ok) throw new Error('Juna dashboard no data na malyo (' + r.status + ')');
  const j = await r.json(); return JSON.parse(j.fields.payload.stringValue);
}
async function mirror() {
  const m = S.d.meta && S.d.meta.mirror; if (!m || !m.on || !m.key || Store.mode === 'local') return;
  try {
    const old = clone(S.d); delete old.moves; delete old.meta.mirror;
    old.expenses.forEach(e => delete e.auto);
    const r = await fetch(fbUrl() + '?updateMask.fieldPaths=payload&updateMask.fieldPaths=updatedAt', { method: 'PATCH', headers: { Authorization: 'Bearer ' + await fbToken(m.key), 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { payload: { stringValue: JSON.stringify(old) }, updatedAt: { stringValue: new Date().toISOString() } } }) });
    if (!r.ok) throw new Error(r.status);
  } catch (e) { toast('Juna dashboard sync na thayu: ' + (e.message || e)); }
}

/* ---------- boot ---------- */
const root = () => $('#root');
function fatal(m) { root().innerHTML = `<div class="loading"><div style="max-width:420px;text-align:center"><div style="font-size:34px">⚠️</div><p>${esc(m)}</p></div></div>`; }
async function boot() {
  if (!await Store.init()) return;
  const s = await Store.session();
  if (!s) return renderLogin();
  try { const c = JSON.parse(localStorage.getItem('eb-cache-' + (Store.uid || 'demo')) || 'null'); if (c && c.d) { S.d = normalize(c.d); S.ver = c.ver; shell(); } } catch (_) {}
  await reload(true);
  Store.live(p => { const v = p && p.new && p.new.updated_at; if (!v || v !== S.ver) reload(); });
  window.addEventListener('online', () => reload());
  listenImport();
}
async function reload(first) {
  try {
    const x = await Store.load();
    S.d = normalize(x ? x.data : EMPTY()); S.ver = x ? x.ver : null; cacheNow();
    if (!$('.app')) shell(); else render();
    setSync(true, Store.mode === 'local' ? 'Demo (aa device par j)' : 'Synced · ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    if (first && !x && Store.mode === 'sb') { S.view = 'settings'; render(); toast('Navo data che. Settings ma juna dashboard mathi data lavo.'); }
  } catch (e) {
    const m = String(e?.message || e);
    if (/everbuz_state/.test(m) && /exist|schema|find/i.test(m)) { fatal('Database ma "everbuz_state" table nathi. Supabase ma supabase/everbuz.sql chalavo.'); return; }
    if (!$('.app')) shell();
    setSync(false, 'Offline · juno data'); toast('Internet nathi / sync na thayu');
  }
}
function renderLogin() {
  root().innerHTML = `<div class="login"><form class="card">
    <div class="brand" style="padding:0 0 18px"><div class="brand-mark">E</div><div><b>Everbuz Business</b><small>Fire Tracker valu j login</small></div></div>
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
const NAV = [['home', '📊', 'Dashboard'], ['hisab', '🧾', 'Hisab'], ['orders', '🛒', 'Orders'], ['stock', '📦', 'Stock'], ['reports', '📈', 'Reports'], ['partners', '🤝', 'Partners'], ['settings', '⚙️', 'Settings']];
function shell() {
  root().innerHTML = `<div class="app">
    <aside class="sidebar"><div class="brand"><div class="brand-mark">E</div><div><b>Everbuz Business</b><small>Sanjay & Hitesh</small></div></div>
      ${NAV.map(n => `<button class="nav-btn" data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}
      <div class="side-foot"><button class="btn btn-primary btn-block" data-add>＋ Navi entry</button><div class="sync" data-sync></div></div></aside>
    <main class="main"><div class="topbar"><h1 data-title></h1><div class="grow"></div><div data-tools></div><button class="btn btn-primary desk-only" data-add>＋ Add</button></div>
      <div class="content" data-content></div></main>
    <nav class="bottom-nav">${NAV.slice(0, 2).map(n => `<button data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}<div class="spacer"></div>${NAV.slice(2, 4).map(n => `<button data-nav="${n[0]}"><span class="ic">${n[1]}</span>${n[2]}</button>`).join('')}</nav>
    <button class="fab" data-add aria-label="Add">＋</button></div>`;
  $$('[data-nav]').forEach(b => b.onclick = () => go(b.dataset.nav));
  $$('[data-add]').forEach(b => b.onclick = () => quickAdd());
  render();
}
function go(v, tab) { S.view = v; if (tab) S.tab[v] = tab; render(); window.scrollTo(0, 0); }
function render() {
  if (!$('.app')) return;
  compute();
  $$('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === S.view));
  $('[data-title]').textContent = NAV.find(n => n[0] === S.view)[2];
  const tools = $('[data-tools]'); tools.innerHTML = '';
  if (window.innerWidth <= 820) {
    tools.innerHTML = `<select class="inp" style="height:38px;width:auto" data-more>${NAV.map(n => `<option value="${n[0]}" ${n[0] === S.view ? 'selected' : ''}>${n[1]} ${n[2]}</option>`).join('')}</select>`;
    $('[data-more]', tools).onchange = e => go(e.target.value);
  }
  const c = $('[data-content]');
  ({ home: vHome, hisab: vHisab, orders: vOrders, stock: vStock, reports: vReports, partners: vPartners, settings: vSettings })[S.view](c);
  $$('[data-go]', c).forEach(b => b.onclick = () => go(b.dataset.go, b.dataset.tab));
}
function setSync(ok, txt) { const el = $('[data-sync]'); if (el) el.innerHTML = `<span class="dot ${ok === true ? 'ok' : ok === false ? 'warn' : ''}"></span>${esc(txt)}`; }
function toast(m) { $$('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function tabs(view, list) { const cur = S.tab[view] || list[0][0]; return { cur, html: `<div class="tabs no-print">${list.map(([k, l]) => `<button class="${k === cur ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>` }; }
function bindTabs(c, view) { $$('[data-tab]', c).forEach(b => { if (!b.dataset.go) b.onclick = () => { S.tab[view] = b.dataset.tab; render(); }; }); }
const cls = v => v < 0 ? 'neg' : v > 0 ? 'pos' : '';
const stat = (l, v, s, color, go) => `<div class="card stat ${go ? 'click' : ''}" ${go ? `data-go="${go}"` : ''}><div class="l">${l}</div><div class="v ${color || ''}">${v}</div><div class="s">${s || ''}</div></div>`;

/* ---------- Dashboard ---------- */
function vHome(c) {
  const d = S.d, x = C;
  const openRet = d.orders.filter(o => OPEN_RET.includes(o.status));
  const toPack = d.orders.filter(o => o.status === 'To pack');
  const low = d.products.filter(p => d.listings.some(l => l.sku === p.sku && l.status === 'Active' && l.channel !== 'Own Stock') && (x.q[p.sku] || 0) <= 2);
  const months = Object.keys(x.mon).filter(Boolean).sort().slice(-6);
  const mx = Math.max(1, ...months.map(m => Math.max(x.mon[m].sales, x.mon[m].purchase + x.mon[m].opex + x.mon[m].ads)));
  c.innerHTML = `
  <div class="stats">
    ${stat('🤝 Kul moodi', inr0(x.capital), PARTNERS.map(p => p + ' ' + inr0(x.inv[p].in - x.inv[p].out)).join(' · '), '', 'partners')}
    ${stat('🏦 Bank balance', inr0(x.bankBal), 'Canara EVERBUZ khatu', '', 'hisab')}
    ${stat('📦 Stock (kharidi kimmat)', inr0(x.sv), Object.values(x.q).reduce((a, b) => a + Math.max(0, b), 0) + ' nang', '', 'stock')}
    ${stat(x.net < 0 ? '📉 Net nuksaan' : '📈 Net nafo', inr0(x.net), 'Vechan ' + inr0(x.revenue), x.net < 0 ? 'red' : 'green', 'reports')}
  </div>
  <div style="margin-top:14px">
    ${toPack.length ? `<div class="alert red" data-go="orders" data-tab="pack">📦 ${toPack.length} order pack/dispatch karvana baaki che</div>` : ''}
    ${openRet.length ? `<div class="alert" data-go="orders" data-tab="returns">↩️ ${openRet.length} return raste che — pacho aave tyare "Pacho aavyo" dabavo</div>` : ''}
    ${x.pendingPay ? `<div class="alert blue" data-go="orders">💰 Platform pase thi ${inr0(x.pendingPay)} payment aavanu baaki che</div>` : ''}
    ${low.length ? `<div class="alert" data-go="stock">⚠️ Ochho stock: ${low.map(p => esc(p.sku) + ' (' + (x.q[p.sku] || 0) + ')').join(', ')}</div>` : ''}
  </div>
  <div class="sec-h"><h3>Channel pramane nafo / nuksaan</h3><span class="muted">Flipkart · Amazon · Website · Offline · Common</span></div>
  <div class="card">${channelTable()}</div>
  ${lossCard()}
  <div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>Mahina pramane (cash)</h3><div class="legend"><span><i style="background:#12B76A"></i>Vechan</span><span><i style="background:var(--brand)"></i>Kharcho</span></div></div>
      <div class="trend">${months.map(m => { const v = x.mon[m], sp = v.purchase + v.opex + v.ads; return `<div class="col"><div class="bars"><i class="inc" style="height:${v.sales / mx * 100}%" title="${inr0(v.sales)}"></i><i style="height:${Math.max(0, sp) / mx * 100}%" title="${inr0(sp)}"></i></div><span>${MON[+m.slice(5) - 1]}</span></div>`; }).join('') || '<div class="empty">Haju data nathi</div>'}</div>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>Top / nabla products</h3><button class="btn btn-soft btn-sm" data-go="reports" data-tab="sku">Badha</button></div>
      ${Object.values(x.sku).filter(s => s.orders).sort((a, b) => b.profit - a.profit).slice(0, 3).concat(Object.values(x.sku).filter(s => s.orders).sort((a, b) => a.profit - b.profit).slice(0, 3)).filter((v, i, a) => a.indexOf(v) === i).map(s => `<div class="pnl-row"><span>${esc(s.sku)} <small class="muted">${s.orders} order · return ${s.retPct}%</small></span><b class="${s.profit < 0 ? 'b red' : 'b green'}">${inr0(s.profit)}</b></div>`).join('') || '<div class="empty">Haju order nathi</div>'}
    </div>
  </div>`;
  bindDrill(c);
}
/* ---------- nafo / nuksaan kya thi aavyu (drill-down) ---------- */
function lossGroups() {
  const d = S.d, x = C, G = [];
  const add = (key, label, sign, rows, e) => { const amount = r2(sign * rows.reduce((a, r) => a + num(r.amount), 0)); if (rows.length) G.push({ key, label, sign, amount, rows, e }); };
  add('sales', 'Vechan (bank ma aavela)', 1, d.bank.filter(b => b.category === 'Sales Revenue' && b.txnType !== 'Debit').map(b => ({ date: b.date, text: (b.channel || bankCh(b)) + ' · ' + (b.description || '').slice(0, 50), amount: b.amount })), '💰');
  add('purchase', 'Maal kharidi (stock mate)', -1, d.expenses.filter(e => e.category === COGS && !e.auto).map(e => ({ date: e.date, text: (e.note || '') + (e.paidBy && e.paidBy !== 'Business' ? ' · ' + e.paidBy : ''), amount: e.amount })), '🛍️');
  add('stock', 'Haju bachelo stock (maal pado che, nuksaan nathi)', 1, Object.entries(x.q).filter(([sku, n]) => n > 0 && cost(sku)).map(([sku, n]) => ({ date: '', text: sku + ' · ' + n + ' nang × ' + inr(cost(sku)), amount: r2(n * cost(sku)) })), '📦');
  Object.keys(x.opexBy).sort((a, b) => x.opexBy[b] - x.opexBy[a]).forEach(cat => add('cat:' + cat, cat, -1, d.expenses.filter(e => e.category === cat).map(e => ({ date: e.date, text: (e.note || '') + (e.channel && e.channel !== 'Common' ? ' · ' + e.channel : '') + (e.paidBy && e.paidBy !== 'Business' ? ' · ' + e.paidBy : ''), amount: e.amount })), '💸'));
  add('ads', 'Ads', -1, d.ads.map(a => ({ date: a.date, text: a.channel + (a.campaign ? ' · ' + a.campaign : ''), amount: a.amount })), '📣');
  return G;
}
function drill(key) {
  const g = lossGroups().find(x => x.key === key); if (!g) return;
  const rows = [...g.rows].sort((a, b) => Math.abs(num(b.amount)) - Math.abs(num(a.amount)));
  sheet(g.e + ' ' + g.label + ' · ' + inr0(Math.abs(g.amount)), `<p class="hint" style="margin:0 0 10px">${rows.length} entry · mota thi nana kram ma. ${g.sign > 0 ? 'Aa nafa ma umeray che.' : 'Aa nafa mathi ochhu thay che.'}</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarikh</th><th class="l">Vigat</th><th>Amount</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="l">${fmtDate(r.date)}</td><td class="l wrap">${esc(String(r.text || '').replace(/^\s*·\s*/, '') || '—')}</td><td class="${num(r.amount) < 0 ? 'pos' : ''}">${inr(r.amount)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td colspan="2">Kul</td><td>${inr(rows.reduce((a, r) => a + num(r.amount), 0))}</td></tr></tfoot></table></div>`);
}
function lossCard() {
  const G = lossGroups(), x = C, mx = Math.max(1, ...G.map(g => Math.abs(g.amount)));
  const big = S.d.expenses.filter(e => !e.auto && num(e.amount) > 0).map(e => ({ date: e.date, text: e.note || e.category, cat: e.category, amount: num(e.amount) })).concat(S.d.ads.map(a => ({ date: a.date, text: a.channel, cat: 'Ads', amount: num(a.amount) }))).sort((a, b) => b.amount - a.amount).slice(0, 10);
  return `<div class="grid2" style="margin-top:14px">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>${x.net < 0 ? '📉 ' + inr0(-x.net) + ' nuksaan kya thi aavyu?' : '📈 ' + inr0(x.net) + ' nafo kya thi aavyo?'}</h3></div>
      <p class="hint" style="margin:-4px 0 8px">Line par click karo etle tena badha entries dekhashe.</p>
      ${G.map(g => `<div class="bar-row" style="grid-template-columns:minmax(140px,46%) 1fr 96px" data-drill="${esc(g.key)}"><span class="bar-l" style="white-space:normal">${g.e} ${esc(g.label)}</span><span class="bar"><i style="width:${Math.abs(g.amount) / mx * 100}%;background:${g.amount < 0 ? 'var(--red)' : '#12B76A'}"></i></span><span class="bar-v" style="color:${g.amount < 0 ? 'var(--red)' : 'var(--green)'}">${g.amount > 0 ? '+' : ''}${inr0(g.amount)}<small>${g.rows.length} entry</small></span></div>`).join('')}
      <div class="pnl-row b" style="margin-top:6px"><span>= Net ${x.net < 0 ? 'nuksaan' : 'nafo'}</span><span class="${x.net < 0 ? 'b red' : 'b green'}">${inr0(x.net)}</span></div>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>💸 Sauthi mota 10 kharcha</h3></div>
      ${big.map(b => `<div class="pnl-row"><span>${esc(String(b.text).slice(0, 60))}<br><small class="muted">${fmtDate(b.date)} · ${esc(b.cat)}</small></span><b>${inr0(b.amount)}</b></div>`).join('')}
    </div></div>`;
}
function bindDrill(c) { $$('[data-drill]', c).forEach(el => el.onclick = () => drill(el.dataset.drill)); }
function channelTable() {
  const x = C, tot = { revenue: 0, cogs: 0, opex: 0, ads: 0, net: 0 };
  CH.forEach(c => Object.keys(tot).forEach(k => tot[k] += x.ch[c][k]));
  const rows = [['Vechan (bank ma aavya)', 'revenue', 1], ['Vechela maal no cost', 'cogs', -1], ['Kharcha', 'opex', -1], ['Ads', 'ads', -1]];
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>${CH.map(c => `<th>${c}</th>`).join('')}<th>Kul (mix)</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${r[0]}</td>${CH.map(c => `<td class="${x.ch[c][r[1]] ? '' : 'z'}">${inr0(r[2] * x.ch[c][r[1]])}</td>`).join('')}<td><b>${inr0(r[2] * tot[r[1]])}</b></td></tr>`).join('')}
    <tr class="total"><td>Net nafo / nuksaan</td>${CH.map(c => `<td class="${cls(x.ch[c].net)}">${inr0(x.ch[c].net)}</td>`).join('')}<td class="${cls(tot.net)}">${inr0(tot.net)}</td></tr></tbody></table></div>
    <p class="hint" style="padding:0 14px 12px">"Common" = badha channel no saiyaro kharcho (haju na vechayelo stock, damage, bank, recharge, wifi, packing…). Kul = Reports na P&L jetlu j.</p>`;
}

/* ---------- generic list table ---------- */
function listTable(t, rows, cols, opts = {}) {
  if (!rows.length) return `<div class="card empty"><div class="big">🗂️</div>Koi entry nathi</div>`;
  const total = opts.total ? r2(rows.reduce((a, r) => a + opts.total(r), 0)) : null;
  return `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(r => `<tr class="click" data-edit="${t}:${esc(r.id)}">${cols.map(c => `<td class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody>
    ${total != null ? `<tfoot><tr><td colspan="${cols.length - 1}">Kul (${rows.length} entry)</td><td>${inr(total)}</td></tr></tfoot>` : ''}</table></div></div>`;
}
function bindEdit(c) { $$('[data-edit]', c).forEach(tr => tr.onclick = e => { if (e.target.closest('button')) return; const [t, id] = tr.dataset.edit.split(':'); const r = S.d[t].find(x => x.id === id); if (r) openForm(t, r); }); }
function filterBar(chs, statuses) {
  return `<div class="filters no-print"><input type="search" placeholder="Shodho…" value="${esc(S.f.q)}" data-fq>
    ${chs ? `<select data-fch class="${S.f.ch ? 'on' : ''}"><option value="">Badha channel</option>${chs.map(c => `<option ${S.f.ch === c ? 'selected' : ''}>${c}</option>`).join('')}</select>` : ''}
    ${statuses ? `<select data-fst class="${S.f.st ? 'on' : ''}"><option value="">Badhu</option>${statuses.map(c => `<option ${S.f.st === c ? 'selected' : ''}>${c}</option>`).join('')}</select>` : ''}</div>`;
}
function bindFilter(c) {
  const q = $('[data-fq]', c); if (q) q.oninput = () => { S.f.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { render(); const n = $('[data-fq]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  const ch = $('[data-fch]', c); if (ch) ch.onchange = () => { S.f.ch = ch.value; render(); };
  const st = $('[data-fst]', c); if (st) st.onchange = () => { S.f.st = st.value; render(); };
}
const match = r => !S.f.q || JSON.stringify(r).toLowerCase().includes(S.f.q.toLowerCase());
const chip = (t, k) => `<span class="chip ${k || ''}">${esc(t)}</span>`;

/* ---------- Hisab (bank, kharcha, ads) ---------- */
function vHisab(c) {
  const tb = tabs('hisab', [['bank', '🏦 Bank'], ['expenses', '💸 Kharcha'], ['ads', '📣 Ads']]);
  const d = S.d; let body = '';
  if (tb.cur === 'bank') {
    let bal = num(d.meta.openingBalance); const withBal = [...d.bank].sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id), undefined, { numeric: true })).map(b => { bal += b.txnType === 'Credit' ? num(b.amount) : -num(b.amount); return { ...b, _bal: r2(bal) }; }).reverse();
    const rows = withBal.filter(r => match(r) && (!S.f.ch || (r.channel || bankCh(r)) === S.f.ch));
    body = `<div class="sumstrip"><div class="card"><div class="l">Balance</div><div class="v">${inr(C.bankBal)}</div></div><div class="card"><div class="l">Aavya (credit)</div><div class="v" style="color:var(--green)">${inr0(d.bank.filter(b => b.txnType === 'Credit').reduce((a, b) => a + num(b.amount), 0))}</div></div><div class="card"><div class="l">Gaya (debit)</div><div class="v">${inr0(d.bank.filter(b => b.txnType === 'Debit').reduce((a, b) => a + num(b.amount), 0))}</div></div><div class="card"><div class="l">Entries</div><div class="v">${d.bank.length}</div></div></div>
      ${filterBar(CH)}${listTable('bank', rows, [['Tarikh', r => fmtDate(r.date), 'l'], ['Vigat', r => esc((r.description || '').slice(0, 60)) + (r.note ? `<br><small class="muted">${esc(r.note)}</small>` : ''), 'l wrap'], ['Category', r => chip(r.category) + ' ' + chip(r.channel || bankCh(r), 'brand'), 'l'], ['Aavya', r => r.txnType === 'Credit' ? `<span style="color:var(--green)">${inr(r.amount)}</span>` : ''], ['Gaya', r => r.txnType === 'Debit' ? inr(r.amount) : ''], ['Balance', r => inr(r._bal)]])}`;
  } else if (tb.cur === 'expenses') {
    const rows = d.expenses.filter(e => !e.auto && match(e) && (!S.f.ch || (e.channel || 'Common') === S.f.ch)).sort(byDateDesc);
    body = `<div class="sumstrip">${[['Maal kharidi', C.purchases], ['Bija kharcha', C.opex], ['Ads', C.ads], ['Entries', null]].map(([l, v]) => `<div class="card"><div class="l">${l}</div><div class="v">${v == null ? rows.length : inr0(v)}</div></div>`).join('')}</div>
      ${filterBar(CH)}${listTable('expenses', rows, [['Tarikh', r => fmtDate(r.date), 'l'], ['Vigat', r => esc(r.note || ''), 'l wrap'], ['Category', r => chip(r.category) + ' ' + chip(r.channel || 'Common', 'brand'), 'l'], ['Kone', r => esc(r.paidBy || '')], ['Amount', r => inr(r.amount)]], { total: r => num(r.amount) })}`;
  } else {
    const rows = d.ads.filter(match).sort(byDateDesc);
    body = listTable('ads', rows, [['Tarikh', r => fmtDate(r.date), 'l'], ['Channel', r => esc(r.channel), 'l'], ['Campaign / note', r => esc(r.campaign || '') + (r.note ? `<br><small class="muted">${esc(r.note)}</small>` : ''), 'l wrap'], ['Amount', r => inr(r.amount)]], { total: r => num(r.amount) });
  }
  c.innerHTML = tb.html + `<div class="acts no-print" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" data-new="${tb.cur}">＋ ${T[tb.cur].name}</button>${tb.cur === 'expenses' ? '<button class="btn btn-ghost btn-sm" data-new="loss">⚠️ Damage / gift / nuksaan</button>' : ''}</div>` + body;
  bindTabs(c, 'hisab'); bindFilter(c); bindEdit(c);
  $$('[data-new]', c).forEach(b => b.onclick = () => b.dataset.new === 'loss' ? lossForm() : openForm(b.dataset.new));
}

/* ---------- Orders + returns ---------- */
function vOrders(c) {
  const tb = tabs('orders', [['all', '🛒 Badha orders'], ['returns', '↩️ Return tracker'], ['pack', '📦 Pack karva']]);
  const d = S.d; let rows, body;
  if (tb.cur === 'returns') {
    rows = d.orders.filter(o => OPEN_RET.includes(o.status)).sort(byDateDesc);
    const done = d.orders.filter(o => o.status === 'Returned').sort(byDateDesc).slice(0, 15);
    body = `<p class="hint" style="margin:-4px 0 12px">Return ghare pohche etle button dabavo: stock aapo-aap vadhshe, ₹${PACKING_LOSS} packing nuksaan lagshe, ane damage/khoto product hoy to eno hisab pan bani jashe.</p>
      ${rows.length ? `<div class="card">${rows.map(o => `<div class="tx"><div class="em">↩️</div><div class="mid"><div class="t">${esc(o.sku)} · ${esc(o.channel)}</div><div class="m">${fmtDate(o.date)} · ${esc(o.orderItemId || o.id)} · ${chip(o.returnType || 'Return', 'part')} ${chip(o.status)}</div>
        <div class="acts" style="margin-top:8px"><button class="btn btn-green btn-sm" data-ret="ok:${o.id}">✅ Pacho aavyo (saro)</button><button class="btn btn-danger btn-sm" data-ret="dmg:${o.id}">⚠️ Damage aavyo</button><button class="btn btn-danger btn-sm" data-ret="wrong:${o.id}">🔄 Khoto product</button><button class="btn btn-ghost btn-sm" data-ret="cancel:${o.id}">Return cancel</button></div></div></div>`).join('')}</div>` : '<div class="card empty"><div class="big">✅</div>Koi return raste nathi</div>'}
      <div class="sec-h"><h3>Chhella pacha aavela</h3></div>${listTable('orders', done, orderCols())}`;
  } else if (tb.cur === 'pack') {
    rows = d.orders.filter(o => o.status === 'To pack').sort(byDateDesc);
    body = `<p class="hint" style="margin:-4px 0 12px">Dispatch karo etle "Dispatch thayu" dabavo: stock mathi aapo-aap ochhu thashe.</p>
      ${rows.length ? `<div class="card">${rows.map(o => `<div class="tx"><div class="em">📦</div><div class="mid"><div class="t">${esc(o.sku)} × ${num(o.qty) || 1} · ${esc(o.channel)}</div><div class="m">${fmtDate(o.date)} · ${esc(o.orderItemId || '')} · ${inr(o.sellerPrice)}</div><div class="acts" style="margin-top:8px"><button class="btn btn-primary btn-sm" data-ship="${o.id}">🚚 Dispatch thayu</button></div></div></div>`).join('')}</div>` : '<div class="card empty"><div class="big">🎉</div>Badha order dispatch thai gaya</div>'}`;
  } else {
    rows = d.orders.filter(o => match(o) && (!S.f.ch || o.channel === S.f.ch) && (!S.f.st || o.status === S.f.st)).sort(byDateDesc);
    const sum = k => inr0(rows.reduce((a, o) => a + num(o[k]), 0));
    body = `<div class="sumstrip"><div class="card"><div class="l">Orders</div><div class="v">${rows.length}</div></div><div class="card"><div class="l">Delivered</div><div class="v">${rows.filter(o => o.status === 'Delivered').length}</div></div><div class="card"><div class="l">Return</div><div class="v">${rows.filter(o => /Return/.test(o.status) && o.status !== 'Return cancelled').length}</div></div><div class="card"><div class="l">Haath ma (settlement)</div><div class="v">${sum('netSettlement')}</div></div></div>
      ${filterBar(SALE_CH, ORDER_STATUS)}${listTable('orders', rows, orderCols())}`;
  }
  c.innerHTML = tb.html + `<div class="acts no-print" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" data-neworder>＋ Navo order</button></div>` + body;
  bindTabs(c, 'orders'); bindFilter(c); bindEdit(c);
  $('[data-neworder]', c).onclick = () => openForm('orders');
  $$('[data-ret]', c).forEach(b => b.onclick = () => returnAction(...b.dataset.ret.split(':')));
  $$('[data-ship]', c).forEach(b => b.onclick = () => { const id = b.dataset.ship; mutate(d => { const o = d.orders.find(x => x.id === id); if (!o) return; o.status = 'In transit'; addMove(d, o.sku, -(num(o.qty) || 1), 'sale', 'Dispatch: ' + (o.orderItemId || o.id), o.id); }, '✓ Dispatch thayu, stock ochhu thayu'); });
}
const orderCols = () => [['Tarikh', r => fmtDate(r.date), 'l'], ['SKU', r => esc(r.sku) + `<br><small class="muted">${esc(r.channel)} · ${esc(String(r.orderItemId || '').replace(/^'/, ''))}</small>`, 'l'], ['Status', r => chip(r.status, r.status === 'Delivered' ? 'paid' : /Return/.test(r.status) ? 'part' : 'blue') + (r.returnType && r.returnType !== '-' ? ' ' + chip(r.returnType) : ''), 'l'], ['Vechan', r => r.sellerPrice ? inr(r.sellerPrice) : ''], ['Haath ma', r => inr(r.netSettlement)], ['Payment', r => esc(r.payment || '') + (r.payoutDate ? `<br><small class="muted">${fmtDate(r.payoutDate)}</small>` : '')], ['Nafo', r => r.profitLoss != null && r.profitLoss !== '' ? `<span class="${num(r.profitLoss) < 0 ? 'b red' : 'b green'}">${inr(r.profitLoss)}</span>` : '']];
function addMove(d, sku, qty, type, note, ref) { d.moves.push({ id: nextId(d, 'moves'), date: today(), sku, type, qty, note: note || '', ref: ref || '' }); }
function addLoss(d, amount, note, channel) {   // stock nuksaan: "Other" kharcho + COGS mathi bahar (net same)
  if (!amount) return;
  d.expenses.push({ id: nextId(d, 'expenses'), date: today(), category: 'Other', amount: r2(amount), paidBy: 'Business', channel: channel || 'Common', note });
  d.expenses.push({ id: nextId(d, 'expenses'), date: today(), category: COGS, amount: -r2(amount), paidBy: 'Business', channel: 'Common', note: 'Reclass: ' + note + ' (stock mathi gayu, COGS nathi)' });
}
async function returnAction(kind, id) {
  const o = S.d.orders.find(x => x.id === id); if (!o) return;
  const titles = { ok: 'Return saro pacho aavyo?', dmg: 'Damage product aavyo?', wrong: 'Khoto product aavyo?', cancel: 'Return cancel thayo?' };
  const bodies = { ok: `${o.sku} stock ma +1 thashe ane ₹${PACKING_LOSS} packing nuksaan lagshe.`, dmg: `${o.sku} no kharidi kimmat ${inr(cost(o.sku))} nuksaan ma jashe. Flipkart ma SPF claim karjo.`, wrong: `Aapno ${o.sku} (${inr(cost(o.sku))}) nuksaan ma jashe. Flipkart ma claim karjo.`, cancel: 'Customer e product raakhi lidhu — order Delivered ganashe.' };
  if (!await confirmBox(titles[kind], bodies[kind], 'Ha', false)) return;
  mutate(d => {
    const x = d.orders.find(y => y.id === id); if (!x) return;
    if (kind === 'cancel') { x.status = 'Return cancelled'; return; }
    x.status = 'Returned'; if (!x.returnType || x.returnType === '-') x.returnType = 'Customer Return';
    if (!x.packingLoss) { x.packingLoss = PACKING_LOSS; x.profitLoss = r2(num(x.profitLoss) - PACKING_LOSS); }
    const ref = x.orderItemId || x.id;
    if (kind === 'ok') addMove(d, x.sku, 1, 'return', 'Return pacho aavyo: ' + ref, x.id);
    else { addLoss(d, cost(x.sku, d), (kind === 'dmg' ? 'Return loss: damaged product came back' : 'Return loss: wrong product came back') + ' (' + x.sku + ', ' + ref + ')', x.channel); x.note = (x.note ? x.note + ' | ' : '') + (kind === 'dmg' ? 'Damage aavyo' : 'Khoto product aavyo'); }
  }, '✓ Return no hisab thai gayo');
}

/* ---------- Stock ---------- */
function vStock(c) {
  const tb = tabs('stock', [['now', '📦 Atyare no stock'], ['register', '📒 Stock register'], ['listings', '🏷️ Listings / kimmat']]);
  const d = S.d; let body;
  if (tb.cur === 'register') {
    const rows = d.moves.filter(match).sort(byDateDesc);
    body = filterBar() + listTable('moves', rows, [['Tarikh', r => fmtDate(r.date), 'l'], ['SKU', r => esc(r.sku), 'l'], ['Prakar', r => esc(MOVE[r.type] || r.type), 'l'], ['Note', r => esc(r.note || ''), 'l wrap'], ['Nang', r => `<b class="${num(r.qty) < 0 ? 'b red' : 'b green'}">${num(r.qty) > 0 ? '+' : ''}${num(r.qty)}</b>`]]);
  } else if (tb.cur === 'listings') {
    body = listTable('listings', d.listings.filter(match), [['SKU', r => esc(r.sku), 'l'], ['Channel', r => esc(r.channel), 'l'], ['Status', r => chip(r.status || '')], ['Vechan kimmat', r => r.listingPrice ? inr(r.listingPrice) : ''], ['Kharidi', r => inr(cost(r.sku))], ['Margin', r => r.listingPrice ? inr(num(r.listingPrice) - cost(r.sku)) : '']]);
  } else {
    const rows = d.products.filter(match).map(p => ({ ...p, _q: C.q[p.sku] || 0 })).sort((a, b) => b._q * num(b.costPrice) - a._q * num(a.costPrice));
    body = `<div class="sumstrip"><div class="card"><div class="l">Kul nang</div><div class="v">${rows.reduce((a, r) => a + Math.max(0, r._q), 0)}</div></div><div class="card"><div class="l">Stock kimmat</div><div class="v">${inr0(C.sv)}</div></div><div class="card"><div class="l">Products</div><div class="v">${d.products.length}</div></div><div class="card"><div class="l">Khatam</div><div class="v">${rows.filter(r => r._q <= 0).length}</div></div></div>
      ${filterBar()}<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>SKU / naam</th><th>Nang</th><th>Kharidi / nang</th><th>Kimmat</th><th class="no-print"></th></tr></thead><tbody>
      ${rows.map(p => `<tr class="click" data-edit="products:${esc(p.id)}"><td class="l">${esc(p.sku)}<br><small class="muted">${esc(p.name)}</small></td><td><b class="${p._q <= 0 ? 'b red' : ''}">${p._q}</b></td><td>${inr(p.costPrice)}</td><td>${inr0(p._q * num(p.costPrice))}</td><td class="no-print"><button class="btn btn-soft btn-sm" data-mv="${esc(p.sku)}">± Stock</button></td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Kul</td><td>${rows.reduce((a, r) => a + Math.max(0, r._q), 0)}</td><td></td><td>${inr0(C.sv)}</td><td class="no-print"></td></tr></tfoot></table></div></div>`;
  }
  c.innerHTML = tb.html + `<div class="acts no-print" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" data-nm>± Stock entry</button><button class="btn btn-ghost btn-sm" data-np>＋ Navo product</button><button class="btn btn-ghost btn-sm" data-nl>＋ Listing</button><button class="btn btn-ghost btn-sm" data-count>🔢 Stock gani ne sarkhavo</button></div>` + body;
  bindTabs(c, 'stock'); bindFilter(c); bindEdit(c);
  $('[data-nm]', c).onclick = () => openForm('moves');
  $('[data-np]', c).onclick = () => openForm('products');
  $('[data-nl]', c).onclick = () => openForm('listings');
  $('[data-count]', c).onclick = () => countForm();
  $$('[data-mv]', c).forEach(b => b.onclick = e => { e.stopPropagation(); openForm('moves', null, { sku: b.dataset.mv }); });
}
function countForm() {
  const rows = S.d.products.map(p => `<div class="custom-split" style="margin:0"><div><span>${esc(p.sku)} <small class="muted">(app: ${C.q[p.sku] || 0})</small></span><input class="inp" type="number" inputmode="numeric" data-cnt="${esc(p.sku)}" placeholder="${C.q[p.sku] || 0}"></div></div>`).join('');
  sheet('🔢 Stock gani ne sarkhavo', `<p class="hint" style="margin:0 0 12px">Je product gani lidha hoy teno sacho aankdo lakho. Khali rakhsho te badlashe nahi. Farak "Count sudharo" entry tarike umerashe.</p>${rows}`, async (b, close) => {
    const ch = $$('[data-cnt]', b).filter(i => i.value !== '').map(i => [i.dataset.cnt, Math.round(num(i.value)) - (C.q[i.dataset.cnt] || 0)]).filter(x => x[1]);
    if (!ch.length) { close(); return toast('Koi farak nathi 👍'); }
    if (await mutate(d => ch.forEach(([sku, diff]) => addMove(d, sku, diff, 'adjust', 'Stock count ' + today())), '✓ ' + ch.length + ' product no stock sudharyo')) close();
  });
}
function lossForm() {
  const opts = S.d.products.map(p => `<option value="${esc(p.sku)}">${esc(p.sku)} — ${esc(p.name)} (${inr(p.costPrice)})</option>`).join('');
  sheet('⚠️ Damage / gift / personal use', `
    <div class="fld"><label>Prakar</label><select class="inp" data-lt><option value="damage">Damage / tooti gayu</option><option value="gift">Gift / sample aapyu</option><option value="personal">Partner e personal ma vapryu</option></select></div>
    <div class="fld"><label>Product</label><select class="inp" data-ls>${opts}</select></div>
    <div class="row2"><div class="fld"><label>Nang</label><input class="inp" type="number" value="1" data-lq></div><div class="fld"><label>Kimmat / nang (₹)</label><input class="inp" type="number" data-lc placeholder="product ni kharidi kimmat"></div></div>
    <div class="fld" data-lpw style="display:none"><label>Kya partner e lidhu</label><select class="inp" data-lp>${PARTNERS.map(p => `<option>${p}</option>`).join('')}</select></div>
    <div class="fld"><label>Note</label><input class="inp" data-ln placeholder="Jem ke: office ma tooti gayu"></div>
    <div class="tip">Stock mathi aapo-aap ochhu thashe. Damage/gift "Other" kharcha ma jashe. Partner personal use = partner ni moodi mathi ochhu (drawing), kharcho nahi.</div>`, async (b, close) => {
    const type = $('[data-lt]', b).value, sku = $('[data-ls]', b).value, qty = Math.max(1, Math.round(num($('[data-lq]', b).value))), each = num($('[data-lc]', b).value) || cost(sku), note = $('[data-ln]', b).value.trim(), p = $('[data-lp]', b).value;
    const amt = r2(each * qty), label = (type === 'damage' ? 'Stock damage' : type === 'gift' ? 'Gift' : p + ' personal use') + ': ' + qty + ' x ' + sku + (note ? ' — ' + note : '');
    if (await mutate(d => {
      addMove(d, sku, -qty, type, label);
      if (type === 'personal') { d.investments.push({ id: nextId(d, 'investments'), date: today(), partner: p, type: 'Withdrawal', amount: amt, method: 'Cash', note: label + ' (at cost)' }); d.expenses.push({ id: nextId(d, 'expenses'), date: today(), category: COGS, amount: -amt, paidBy: 'Business', channel: 'Common', note: 'Reclass: ' + label + ' — partner drawing, not COGS' }); }
      else addLoss(d, amt, label);
    }, '✓ Hisab thai gayo')) close();
  }, b => { const t = $('[data-lt]', b); t.onchange = () => $('[data-lpw]', b).style.display = t.value === 'personal' ? '' : 'none'; });
}

/* ---------- Reports ---------- */
function vReports(c) {
  const tb = tabs('reports', [['pnl', '📄 P&L'], ['channel', '🧭 Channel'], ['sku', '🏷️ SKU nafo'], ['month', '🗓️ Mahina']]);
  const x = C; let body;
  if (tb.cur === 'channel') body = `<div class="card">${channelTable()}</div>`;
  else if (tb.cur === 'sku') {
    const rows = Object.values(x.sku).filter(s => s.orders || s.stock).sort((a, b) => b.profit - a.profit);
    body = `<p class="hint" style="margin:-4px 0 12px">Order ledger mujab: haath ma aavela − vechela maal no cost − return packing. ${'Return % vadhare hoy te product par dhyan aapo.'}</p><div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>SKU</th><th>Orders</th><th>Delivered</th><th>RTO</th><th>Cust. return</th><th>Return %</th><th>Haath ma</th><th>Maal cost</th><th>Nafo</th><th>Stock</th></tr></thead><tbody>
      ${rows.map(s => `<tr><td class="l">${esc(s.sku)}</td><td>${s.orders}</td><td>${s.delivered}</td><td>${s.rto}</td><td>${s.cret}${s.open ? ` <small class="muted">(+${s.open} raste)</small>` : ''}</td><td class="${s.retPct >= 30 ? 'neg' : ''}">${s.retPct}%</td><td>${inr0(s.settle)}</td><td>${inr0(s.cost)}</td><td class="${cls(s.profit)}">${inr0(s.profit)}</td><td>${s.stock}</td></tr>`).join('')}</tbody></table></div></div>`;
  } else if (tb.cur === 'month') {
    const ms = Object.keys(x.mon).filter(Boolean).sort();
    body = `<p class="hint" style="margin:-4px 0 12px">Cash pramane: mahina ma bank ma aavela vechan ane thayela kharcha. Stock ni kimmat fakt kul P&L ma ganay che.</p><div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mahino</th><th>Vechan</th><th>Maal kharidi</th><th>Bija kharcha</th><th>Ads</th><th>Cash farak</th></tr></thead><tbody>
      ${ms.map(m => { const v = x.mon[m], n = v.sales - v.purchase - v.opex - v.ads; return `<tr><td class="l">${fmtMonth(m)}</td><td>${inr0(v.sales)}</td><td>${inr0(v.purchase)}</td><td>${inr0(v.opex)}</td><td>${inr0(v.ads)}</td><td class="${cls(n)}">${inr0(n)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  } else {
    const share = PARTNERS.map(p => { const cap = x.inv[p].in - x.inv[p].out; return [p, x.capital ? cap / x.capital : 0]; });
    body = `<div class="card pad" style="max-width:640px">
      <div class="pnl-row b click" data-drill="sales" style="cursor:pointer"><span>Vechan (bank ma aavela) ›</span><span>${inr(x.revenue)}</span></div>
      <div class="pnl-row sub" data-drill="purchase" style="cursor:pointer"><span>Maal kharidi ›</span><span>${inr(x.purchases)}</span></div>
      <div class="pnl-row sub" data-drill="stock" style="cursor:pointer"><span>− Bachelo stock (atyare ni kimmat) ›</span><span>${inr(-x.sv)}</span></div>
      <div class="pnl-row"><span>Vechela maal no cost (COGS)</span><span>${inr(-x.cogs)}</span></div>
      <div class="pnl-row b"><span>Gross nafo</span><span class="${x.revenue - x.cogs < 0 ? 'b red' : 'b green'}">${inr(x.revenue - x.cogs)}</span></div>
      ${Object.entries(x.opexBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="pnl-row sub" data-drill="cat:${esc(k)}" style="cursor:pointer"><span>${esc(k)} ›</span><span>${inr(-v)}</span></div>`).join('')}
      <div class="pnl-row"><span>Kul kharcha</span><span>${inr(-x.opex)}</span></div>
      <div class="pnl-row" data-drill="ads" style="cursor:pointer"><span>Ads ›</span><span>${inr(-x.ads)}</span></div>
      <div class="pnl-row b" style="font-size:17px"><span>Net ${x.net < 0 ? 'nuksaan' : 'nafo'}</span><span class="${x.net < 0 ? 'b red' : 'b green'}">${inr(x.net)}</span></div>
      <div class="sec-h"><h3>Partner bhaag (moodi pramane)</h3></div>
      ${share.map(([p, s]) => `<div class="pnl-row"><span>${p} · ${Math.round(s * 1000) / 10}%</span><span class="${x.net < 0 ? 'b red' : 'b green'}">${inr(x.net * s)}</span></div>`).join('')}
      <div class="tip">Hisab ni chakasani: Moodi ${inr0(x.capital)} − (Bank ${inr0(x.bankBal)} + Stock ${inr0(x.sv)}) = ${inr0(x.capital - x.bankBal - x.sv)}. Aa net nuksaan jetlu j hovu joiae (nana non-sales credit jetlo farak chale).</div></div>` + lossCard();
  }
  c.innerHTML = tb.html + `<div class="acts no-print" style="margin-bottom:12px"><button class="btn btn-ghost btn-sm" data-print>🖨️ Print / PDF</button><button class="btn btn-ghost btn-sm" data-csv>⬇ Excel (CSV)</button></div>` + body;
  bindTabs(c, 'reports');
  bindDrill(c);
  $('[data-print]', c).onclick = () => window.print();
  $('[data-csv]', c).onclick = () => exportCSV();
}

/* ---------- Partners ---------- */
function vPartners(c) {
  const x = C;
  c.innerHTML = `<div class="people">${PARTNERS.map(p => { const v = x.inv[p], cap = v.in - v.out, s = x.capital ? cap / x.capital : 0; return `<div class="card pcard ${x.net * s < 0 ? 'red' : 'green'}"><div class="av">${p[0]}</div><div style="flex:1"><div class="n">${p} · ${Math.round(s * 1000) / 10}%</div><div class="muted" style="font-size:13px">Moodi ${inr0(v.in)} · Lidha ${inr0(v.out)}</div><div class="b ${x.net * s < 0 ? 'red' : 'green'}">Nafa/nuksaan no bhaag ${inr0(x.net * s)}</div></div><div class="v" style="font-weight:800">${inr0(cap)}</div></div>`; }).join('')}</div>
    <div class="acts no-print" style="margin:14px 0 12px"><button class="btn btn-primary btn-sm" data-ni>＋ Moodi / withdrawal</button></div>
    ${listTable('investments', [...S.d.investments].sort(byDateDesc), [['Tarikh', r => fmtDate(r.date), 'l'], ['Partner', r => esc(r.partner), 'l'], ['Prakar', r => chip(r.type === 'Withdrawal' ? 'Lidha' : 'Moodi', r.type === 'Withdrawal' ? 'due' : 'paid'), 'l'], ['Vigat', r => esc(r.note || ''), 'l wrap'], ['Amount', r => (r.type === 'Withdrawal' ? '−' : '') + inr(r.amount)]])}`;
  bindEdit(c);
  $('[data-ni]', c).onclick = () => openForm('investments');
}

/* ---------- Settings / import / backup ---------- */
function vSettings(c) {
  const d = S.d, m = d.meta.mirror || {};
  c.innerHTML = `
  <div class="grid2">
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>☁️ Data</h3></div>
      <p class="hint" style="margin-top:0">Badho data online (Supabase) ma safe che ane roj no backup aapo-aap bane che. Sanjay mate login joiae to Supabase → Authentication → Users ma user umero.</p>
      <div class="pnl-row"><span>Orders</span><b>${d.orders.length}</b></div><div class="pnl-row"><span>Bank entries</span><b>${d.bank.length}</b></div><div class="pnl-row"><span>Kharcha</span><b>${d.expenses.filter(e => !e.auto).length}</b></div><div class="pnl-row"><span>Products</span><b>${d.products.length}</b></div><div class="pnl-row"><span>Stock register</span><b>${d.moves.length}</b></div>
      <div class="fld" style="margin-top:12px"><label>Bank opening balance (₹)</label><input class="inp" type="number" data-ob value="${esc(d.meta.openingBalance || 0)}"></div>
      <div class="acts"><button class="btn btn-ghost btn-sm" data-sob>Save</button>${Store.mode === 'sb' ? `<button class="btn btn-danger btn-sm" data-out>Sign out (${esc(Store.email)})</button>` : ''}</div>
    </div>
    <div class="card pad"><div class="sec-h" style="margin-top:0"><h3>🔁 Juno dashboard (everbuz.web.app)</h3></div>
      <p class="hint" style="margin-top:0">Juno Firebase dashboard pan chalu rahe che. Firebase web API key nakhso to (1) tya thi data lavi shakaay ane (2) ahiya ni darek entry tya pan aapo-aap jashe. Key tamari juni <code>index.html</code> ma <code>apiKey</code> pase che.</p>
      <div class="fld"><label>Firebase web API key</label><input class="inp" data-fk value="${esc(m.key || '')}" placeholder="AIza…"></div>
      <label class="check"><input type="checkbox" data-fon ${m.on ? 'checked' : ''}> Darek save par juna dashboard ma pan mokalo</label>
      <div class="acts" style="margin-top:8px"><button class="btn btn-ghost btn-sm" data-fsave>Save</button><button class="btn btn-ghost btn-sm" data-fimp>⬇ Juna dashboard mathi data lavo</button><button class="btn btn-ghost btn-sm" data-fpush>⬆ Atyare j tya mokalo</button></div>
    </div>
  </div>
  <div class="card pad" style="margin-top:14px"><div class="sec-h" style="margin-top:0"><h3>💾 Backup</h3></div>
    <div class="acts"><button class="btn btn-ghost btn-sm" data-json>⬇ Full backup (JSON)</button><label class="btn btn-ghost btn-sm">⬆ Backup / juna dashboard ni JSON umero<input type="file" accept=".json" data-imp hidden></label><button class="btn btn-ghost btn-sm" data-csv>⬇ Excel (CSV)</button></div>
    <p class="hint">Juna dashboard ma "Backup & Data → Save Backup (JSON)" thi bani file pan ahiya umeri shakaay. <a href="../kharcho/" style="color:var(--brand);font-weight:700">₹ Kharcho</a> · <a href="../" style="color:var(--brand);font-weight:700">🧯 Fire Tracker</a></p></div>`;
  $('[data-sob]', c).onclick = () => mutate(d => d.meta.openingBalance = r2($('[data-ob]', c).value), '✓ Save thayu');
  const out = $('[data-out]', c); if (out) out.onclick = async () => { if (await confirmBox('Sign out?', 'Pachhu login karvu padshe. Data online safe rehse.', 'Sign out')) { await Store.sb.auth.signOut(); renderLogin(); } };
  $('[data-fsave]', c).onclick = () => mutate(d => d.meta.mirror = { key: $('[data-fk]', c).value.trim(), on: $('[data-fon]', c).checked }, '✓ Save thayu');
  $('[data-fimp]', c).onclick = async () => {
    const key = $('[data-fk]', c).value.trim(); if (!key) return toast('Pehla Firebase API key nakho');
    try { const old = await fbRead(key); await importData(old, 'juna dashboard'); } catch (e) { toast(e.message || e); }
  };
  $('[data-fpush]', c).onclick = async () => { if (!(S.d.meta.mirror || {}).key) return toast('Pehla key save karo'); const m0 = S.d.meta.mirror.on; S.d.meta.mirror.on = true; await mirror(); S.d.meta.mirror.on = m0; toast('✓ Juna dashboard ma mokalyu'); };
  $('[data-json]', c).onclick = () => download('everbuz-backup-' + today() + '.json', JSON.stringify(S.d, null, 1), 'application/json');
  $('[data-csv]', c).onclick = () => exportCSV();
  $('[data-imp]', c).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await importData(JSON.parse(await f.text()), f.name); } catch (err) { toast('File vanchai nahi: ' + (err.message || err)); } };
}
async function importData(obj, from) {
  if (!obj || !Array.isArray(obj.bank) || !Array.isArray(obj.orders)) return toast('Aa Everbuz data nathi');
  const keepMirror = S.d.meta && S.d.meta.mirror;
  if (!await confirmBox('Data badli nakhvo?', `${from} mathi ${obj.orders.length} orders, ${obj.bank.length} bank, ${(obj.expenses || []).length} kharcha aavshe. Ahiya no atyar no data badlai jashe (pehla backup levo hoy to "Full backup" dabavo).`, 'Ha, lavo', true)) return;
  await mutate(d => { const n = normalize(clone(obj)); if (keepMirror) n.meta.mirror = keepMirror; Object.keys(d).forEach(k => delete d[k]); Object.assign(d, n); }, '✓ Data aavi gayo');
}
function listenImport() {   // juna dashboard na tab mathi postMessage thi data (ek vaar nu migration)
  window.addEventListener('message', async e => {
    if (e.origin !== 'https://everbuz.web.app' || !e.data || e.data.type !== 'everbuz-export') return;
    try { await importData(JSON.parse(e.data.payload), 'everbuz.web.app'); e.source && e.source.postMessage({ type: 'everbuz-import-done' }, e.origin); } catch (err) { toast('Import na thayu: ' + (err.message || err)); }
  });
}

/* ---------- forms ---------- */
function quickAdd() {
  sheet('＋ Shu umervu che?', `<div class="people" style="grid-template-columns:1fr 1fr">${[['orders', '🛒', 'Navo order'], ['bank', '🏦', 'Bank entry'], ['expenses', '💸', 'Kharcho'], ['loss', '⚠️', 'Damage / gift'], ['moves', '📦', 'Stock aavyo/gayo'], ['investments', '🤝', 'Partner moodi'], ['ads', '📣', 'Ads'], ['products', '🏷️', 'Navo product']].map(([k, e, l]) => `<button class="card pcard" data-q="${k}"><div class="av">${e}</div><div class="n">${l}</div></button>`).join('')}</div>`, null, b => $$('[data-q]', b).forEach(x => x.onclick = () => { closeSheet(); x.dataset.q === 'loss' ? lossForm() : openForm(x.dataset.q); }));
}
function fieldHtml(t, [k, label, type, req, opts], v) {
  const val = v == null ? '' : v;
  if (type === 'select') return `<div class="fld"><label>${label}</label><select class="inp" name="${k}" ${req ? 'required' : ''}>${req ? '' : '<option value=""></option>'}${opts.map(o => `<option value="${esc(o)}" ${String(val) === String(o) ? 'selected' : ''}>${esc(t === 'moves' && k === 'type' ? MOVE[o] : o)}</option>`).join('')}${val && !opts.includes(val) ? `<option selected>${esc(val)}</option>` : ''}</select></div>`;
  if (type === 'sku') return `<div class="fld"><label>${label}</label><select class="inp" name="${k}" required><option value=""></option>${S.d.products.map(p => `<option value="${esc(p.sku)}" ${p.sku === val ? 'selected' : ''}>${esc(p.sku)} — ${esc(p.name)}</option>`).join('')}${val && !prod(val) ? `<option selected>${esc(val)}</option>` : ''}</select></div>`;
  return `<div class="fld"><label>${label}</label><input class="inp" name="${k}" type="${type === 'number' ? 'number' : type}" ${type === 'number' ? 'step="any" inputmode="decimal"' : ''} value="${esc(k === 'orderItemId' ? String(val).replace(/^'/, '') : val)}" ${req ? 'required' : ''}></div>`;
}
function openForm(t, rec, preset) {
  const isNew = !rec, r = rec ? clone(rec) : { date: today(), ...(preset || {}) };
  if (isNew) { if (t === 'bank') Object.assign(r, { txnType: 'Credit', partner: 'Business' }); if (t === 'expenses') Object.assign(r, { paidBy: 'Business', channel: 'Common' }); if (t === 'orders') Object.assign(r, { channel: 'Flipkart', status: 'To pack', payment: 'Pending', returnType: '-' }); if (t === 'investments') Object.assign(r, { type: 'Capital Investment', method: 'UPI' }); if (t === 'moves') Object.assign(r, { type: 'purchase' }); if (t === 'listings') Object.assign(r, { status: 'Active', channel: 'Flipkart' }); if (t === 'products') Object.assign(r, { category: 'Other' }); }
  const extra = isNew && t === 'expenses' ? `<label class="check"><input type="checkbox" data-inv checked> Partner e chukavya hoy to partner ni moodi ma pan umero</label>`
    : isNew && t === 'orders' ? `<label class="check"><input type="checkbox" data-mv checked> Dispatch thayo hoy to stock mathi ochhu karo</label><label class="check"><input type="checkbox" data-bk> Paisa bank ma aavi gaya — bank entry pan banavo</label>`
    : isNew && t === 'products' ? `<div class="row2"><div class="fld"><label>Atyare stock (nang)</label><input class="inp" type="number" data-pq value="0"></div><div class="fld"><label>Listing channel</label><select class="inp" data-pc>${LIST_CH.map(c => `<option ${c === 'Flipkart' ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>` : '';
  const hint = t === 'moves' ? '<div class="tip">Navo maal aavyo = + nang (ane maal ni kharidi "Kharcho → Product Purchase / COGS" ma lakho). Damage/gift mate "⚠️ Damage / gift" vaparo, te hisab pan banave che.</div>' : t === 'bank' ? '<div class="tip">Flipkart/Amazon/Razorpay thi aavela paisa = Credit + "Sales Revenue" + sacho channel. Amazon DeoDap wallet top-up = Debit, ane kharcho "Product Purchase / COGS" channel Amazon.</div>' : '';
  sheet((isNew ? '＋ ' : '✏️ ') + T[t].name, `<form data-form>${T[t].f.map(f => fieldHtml(t, f, r[f[0]])).join('')}${extra}${hint}</form>`, async (b, close) => {
    const f = $('[data-form]', b); if (!f.reportValidity()) return;
    const v = {}; T[t].f.forEach(([k, , type]) => { const el = f.elements[k]; if (!el) return; v[k] = type === 'number' ? (el.value === '' ? (k === 'cogs' ? '' : 0) : num(el.value)) : el.value.trim(); });
    if (t === 'orders' && v.orderItemId && /^\d{12,}$/.test(v.orderItemId)) v.orderItemId = "'" + v.orderItemId;
    if (t === 'orders') { if (v.productCost === 0 && v.status === 'Delivered') v.productCost = cost(v.sku); v.profitLoss = v.status === 'Delivered' ? r2(num(v.netSettlement) - num(v.productCost) - num(r.packingLoss)) : OPEN_RET.includes(v.status) || v.status === 'Returned' ? r2(Math.min(0, num(v.netSettlement)) - num(r.packingLoss)) : 0; }
    if (t === 'moves' && v.type !== 'adjust' && v.type !== 'opening') v.qty = ['sale', 'damage', 'gift', 'personal'].includes(v.type) ? -Math.abs(v.qty) : Math.abs(v.qty);
    const wantInv = $('[data-inv]', b)?.checked, wantMv = $('[data-mv]', b)?.checked, wantBk = $('[data-bk]', b)?.checked, pq = num($('[data-pq]', b)?.value), pc = $('[data-pc]', b)?.value;
    if (t === 'products' && isNew && S.d.products.some(p => p.sku === v.sku)) return toast('Aa SKU pehla thi che');
    const ok = await mutate(d => {
      if (isNew) {
        const row = { id: nextId(d, t), ...v }; if (t === 'orders') row.qty = 1; d[t].push(row);
        if (t === 'expenses' && wantInv && PARTNERS.includes(v.paidBy)) d.investments.push({ id: nextId(d, 'investments'), date: v.date, partner: v.paidBy, type: 'Capital Investment', amount: v.amount, method: 'Cash', note: (v.note || v.category) + ' (paid by ' + v.paidBy + ', kharcho ' + row.id + ')' });
        if (t === 'orders' && wantMv && SHIPPED.includes(v.status)) addMove(d, v.sku, -1, 'sale', 'Order ' + (v.orderItemId || row.id), row.id);
        if (t === 'orders' && wantBk) d.bank.push({ id: nextId(d, 'bank'), date: v.payoutDate || v.date, description: v.channel + ' order ' + (v.orderItemId || row.id), category: 'Sales Revenue', txnType: 'Credit', amount: num(v.netSettlement) || num(v.sellerPrice), partner: 'Business', channel: v.channel, note: 'Order ' + row.id });
        if (t === 'products') { if (!d.listings.some(l => l.sku === v.sku)) d.listings.push({ id: nextId(d, 'listings'), sku: v.sku, channel: pc || 'Flipkart', stock: 0, listingPrice: 0, feePercent: 0, status: 'Active', note: '' }); if (pq) addMove(d, v.sku, Math.round(pq), 'opening', 'Navo product: shuruat no stock'); }
      } else { const x = d[t].find(y => y.id === rec.id); if (x) Object.assign(x, v); }
    }, isNew ? '✓ Umerai gayu' : '✓ Sudhari didhu');
    if (ok) close();
  }, null, isNew ? null : async close => {
    if (!await confirmBox('Delete karvu?', 'Aa entry kayam mate nikli jashe. (Stock ke bija hisab aapo-aap nahi badlay.)', 'Delete')) return;
    if (await mutate(d => { d[t] = d[t].filter(y => y.id !== rec.id); }, '✓ Delete thayu')) close();
  });
}
function sheet(title, html, onSave, onOpen, onDelete) {
  closeSheet();
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="sheet"><div class="sheet-h"><h2>${esc(title)}</h2><button class="icon-btn" data-x>✕</button></div><div class="sheet-b">${html}</div>
    ${onSave || onDelete ? `<div class="sheet-f">${onDelete ? '<button class="btn btn-danger" data-del>Delete</button>' : ''}<button class="btn btn-ghost" data-x>Cancel</button>${onSave ? '<button class="btn btn-primary" data-ok>Save</button>' : ''}</div>` : ''}</div>`;
  document.body.appendChild(o);
  const close = () => o.remove();
  o.onclick = e => { if (e.target === o) close(); };
  $$('[data-x]', o).forEach(b => b.onclick = close);
  const b = $('.sheet-b', o);
  if (onSave) { const ok = $('[data-ok]', o); ok.onclick = async () => { ok.disabled = true; await onSave(b, close); ok.disabled = false; }; const f = $('form', b); if (f) f.onsubmit = e => { e.preventDefault(); ok.click(); }; }
  if (onDelete) $('[data-del]', o).onclick = () => onDelete(close);
  if (onOpen) onOpen(b);
}
function closeSheet() { $$('.overlay').forEach(o => o.remove()); }
function confirmBox(title, text, okLabel, danger = true) {
  return new Promise(res => {
    const o = document.createElement('div'); o.className = 'overlay'; o.style.zIndex = 70;
    o.innerHTML = `<div class="sheet" style="max-width:420px"><div class="sheet-h"><h2>${esc(title)}</h2></div><div class="sheet-b"><p style="font-weight:600;color:var(--ink2)">${esc(text)}</p></div><div class="sheet-f"><button class="btn btn-ghost" data-n>Na</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-y>${esc(okLabel)}</button></div></div>`;
    document.body.appendChild(o);
    const done = v => { o.remove(); res(v); };
    $('[data-n]', o).onclick = () => done(false); $('[data-y]', o).onclick = () => done(true); o.onclick = e => { if (e.target === o) done(false); };
  });
}

/* ---------- export ---------- */
function download(name, text, type) { const b = new Blob([text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportCSV() {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const d = S.d, rows = [['Table', 'ID', 'Date', 'Channel', 'Category / Type', 'Vigat', 'Credit/Debit', 'Amount', 'Kone / Partner', 'SKU', 'Status', 'Note']];
  d.bank.forEach(b => rows.push(['Bank', b.id, b.date, b.channel || bankCh(b), b.category, b.description, b.txnType, b.amount, b.partner, '', '', b.note]));
  d.expenses.filter(e => !e.auto).forEach(e => rows.push(['Kharcho', e.id, e.date, e.channel || 'Common', e.category, e.note, 'Debit', e.amount, e.paidBy, '', '', '']));
  d.ads.forEach(a => rows.push(['Ads', a.id, a.date, a.channel, a.campaign, a.note, 'Debit', a.amount, '', '', '', '']));
  d.investments.forEach(i => rows.push(['Partner', i.id, i.date, '', i.type, i.note, '', i.amount, i.partner, '', '', i.method]));
  d.orders.forEach(o => rows.push(['Order', o.id, o.date, o.channel, o.returnType, String(o.orderItemId || '').replace(/^'/, ''), '', o.netSettlement, '', o.sku, o.status, o.note]));
  d.moves.forEach(m => rows.push(['Stock', m.id, m.date, '', MOVE[m.type] || m.type, m.note, '', m.qty, '', m.sku, '', '']));
  download('everbuz-' + today() + '.csv', '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
}

let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if ($('.app') && !$('.overlay')) render(); }, 200); });
window.EB = { S, Store, compute: () => compute(), normalize, importData };
boot();
})();

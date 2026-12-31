// Data: three kinds of document, all private to the person signed in.
//   me            who they are, promises, settings
//   habits        { h: { id: habit } }
//   log-2027-01   { days: { "05": { v:{id:value}, t:{id:1}, m:{id:1}, mood, note, rest, wild } } }
//                 v = value, t = tiny version, m = mended

const LS = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem('loom.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('loom.' + k) : localStorage.setItem('loom.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };

const Store = {
  raw: {}, server: {}, pend: {}, busy: {}, subs: [], col: null, mode: 'loading', status: '',
  on(f) { this.subs.push(f); }, emit(why) { memo.clear(); for (const f of this.subs) f(why); },

  // Resolves once we know whether this person already has a loom.
  async open() {
    const cache = LS.get('cache'); if (cache?.docs) this.raw = cache.docs;
    if (!window.claude?.use) { this.mode = 'device'; return; }
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && await user?.id();
    if (!id) { this.mode = 'device'; return; }
    this.uid = id;
    if (cache && cache.uid && cache.uid !== id) this.raw = {};
    this.col = db.collection('data/users/' + id);
    await new Promise(done => {
      this.col.onSnapshot(s => {
        if (!this.col) return;
        this.server = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
        if (s.metadata.fromCache && !s.docs.length) return;
        const first = this.mode === 'loading';
        if (!s.metadata.fromCache) this.sure = true;
        if (!this.lifted && this.sure && !this.server.me && this.raw.me?.done && (first ? cache?.device : this.mode === 'device')) { // made on this device before the account answered
          this.lifted = true; this.mode = 'cloud'; for (const k in this.raw) { this.pend[k] = this.raw[k]; this.flush(k); } done(); return;
        }
        this.raw = { ...this.server }; for (const k in this.pend) this.raw[k] = merge(this.raw[k] || {}, this.pend[k]);
        for (const k in this.busy) if (this.busy[k]) this.raw[k] = merge(this.raw[k] || {}, this.busy[k]);
        for (const k in this.pend) this.raw[k] = merge(this.raw[k] || {}, this.pend[k]);
        this.mode = 'cloud'; this.keep(); if (first) done(); else this.emit('sync');
      }, e => { this.status = e.code === 'revoked' ? 'Saving has stopped. Reload to reconnect.' : 'Could not reach your saved data.'; if (this.mode === 'loading') this.mode = 'device'; done(); this.emit('sync'); });
    });
  },
  keep() { LS.set('cache', { uid: this.uid || null, device: this.mode === 'device', docs: this.raw }); },
  patch(doc, p, why = 'edit') {
    this.raw[doc] = merge(this.raw[doc] || {}, p); this.keep(); if (!this.asked && this.mode === 'device') { this.asked = true; navigator.storage?.persist?.().catch(() => {}); }
    if (this.col) { this.pend[doc] = merge(this.pend[doc] || {}, p); clearTimeout(this['t' + doc]); this['t' + doc] = setTimeout(() => this.flush(doc), 450); }
    this.emit(why);
  },
  async flush(doc, tries = 0) {
    if (this.busy[doc] || !this.pend[doc]) return;
    const p = this.busy[doc] = this.pend[doc]; delete this.pend[doc];
    let again = 0;
    try {
      const ref = this.col.doc(doc);
      if (this.server[doc]) await ref.update(p); else { await ref.set(this.raw[doc]); this.server[doc] = this.raw[doc]; }
      this.status = '';
    } catch (e) {
      this.pend[doc] = merge(p, this.pend[doc] || {});
      const soft = ['unavailable', 'resource_exhausted'].includes(e?.code);
      if (soft && tries < 6) again = 1500 * 2 ** tries + Math.random() * 800;
      if (!soft && !this.server.me) { // a visitor who may look but not save here: this device keeps everything, with no nagging
        this.col = null; this.mode = 'device'; this.pend = {}; this.busy = {}; this.status = ''; this.keep(); this.emit('sync'); return;
      }
      this.status = soft ? 'Not saved yet, trying again.' : 'This could not be saved to your account. It is kept on this device.'; this.emit('status');
    }
    this.busy[doc] = null;
    if (again) setTimeout(() => this.flush(doc, tries + 1), again);
    else if (this.pend[doc] && !this.status) this.flush(doc);
  },
  get me() { return this.raw.me || {}; },
  get habits() { return Object.values(this.raw.habits?.h || {}).filter(h => h && !h.gone).sort((a, b) => (a.order || 0) - (b.order || 0)); },
  habit(id) { return this.raw.habits?.h?.[id]; },
  day(iso) { return this.raw['log-' + iso.slice(0, 7)]?.days?.[iso.slice(8)] || {}; },
  setDay(iso, p, why) { this.patch('log-' + iso.slice(0, 7), { days: { [iso.slice(8)]: p } }, why); },
  setHabit(h) { this.patch('habits', { h: { [h.id]: h } }); },
};

/* ---------- dates, always local ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (iso, n) => { const d = dt(iso); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const mins = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const rollover = () => { const b = mins(Store.me.bed || '23:00'); return b < 300 ? b + 60 : 0; }; // a 1am bedtime still belongs to the evening before
const today = () => ymd(new Date(Date.now() - rollover() * 6e4));
const weekStart = iso => add(iso, -((dt(iso).getDay() + 6) % 7));
const fmt = (iso, o) => dt(iso).toLocaleDateString(undefined, o);
const theYear = () => Math.max(2027, +today().slice(0, 4));

/* ---------- what a day means for a habit ---------- */
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const bits = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
const goalOf = h => h.type === 'count' ? h.goal : h.type === 'parts' ? (h.need || h.parts.length) : 1;
const unitsOf = (h, v) => h.type === 'parts' ? bits(v || 0) : +v || 0;
const fracOf = (h, v) => clamp(unitsOf(h, v) / goalOf(h), 0, 1);

const live = (h, iso) => iso >= h.start && (!h.end || iso <= h.end);
const due = (h, iso) => live(h, iso) && (h.per ? true : !h.days || h.days.includes(dt(iso).getDay()));
function kept(h, iso) { const d = Store.day(iso); return !!(d.t?.[h.id] || d.m?.[h.id] || fracOf(h, d.v?.[h.id]) >= 1); }
const weekCount = (h, iso) => { const w = weekStart(iso); let n = 0; for (let i = 0; i < 7; i++) if (kept(h, add(w, i))) n++; return n; };

// Length of the run on every day from the start. Rest days and days off never break it.
function runs(h) {
  return once('runs' + h.id, () => {
    const out = {}, T = today(), first = firstDay(h); let r = 0;
    if (h.per) {
      for (let w = weekStart(first); w <= T; w = add(w, 7)) {
        let n = 0, rest = 0; for (let i = 0; i < 7; i++) { const x = add(w, i); if (kept(h, x)) n++; if (Store.day(x).rest) rest++; }
        const now = weekStart(T) === w, need = Math.min(h.per, 7 - rest), met = n >= need, part = w < first;
        if (met) r++; else if (!now && !part) r = 0;
        for (let i = 0; i < 7; i++) out[add(w, i)] = Math.max(r * 7 - (met ? 6 : 0), n ? 1 : 0);
      }
      out.now = r; return out;
    }
    for (let x = first; x <= T; x = add(x, 1)) {
      if (kept(h, x)) r++; else if (due(h, x) && !Store.day(x).rest && x !== T) r = 0;
      out[x] = r;
    }
    out.now = r; return out;
  });
}
const firstLog = () => once('first', () => { let f = today(); for (const k in Store.raw) if (k.startsWith('log-')) for (const d in Store.raw[k].days || {}) { const iso = k.slice(4) + '-' + d; if (iso < f) f = iso; } return f; });
const firstDay = h => h.start < firstLog() ? h.start : (kept(h, firstLog()) ? firstLog() : h.start);
const best = h => { const r = runs(h); let b = 0, w = 0, last = ''; if (h.per) { for (let x = weekStart(h.start); x <= today(); x = add(x, 7)) { if (weekCount(h, x) >= h.per) { w++; b = Math.max(b, w); } else if (x !== weekStart(today())) w = 0; } return Math.max(b, r.now); } for (const k in r) b = Math.max(b, r[k]); return b; };

function cell(h, iso) {
  const d = Store.day(iso), v = d.v?.[h.id], tiny = !!d.t?.[h.id], f = fracOf(h, v);
  return { f: tiny && f < 1 ? 1 : f, tiny: tiny && f < 1, mend: !!d.m?.[h.id] && f < 1 && !tiny, rest: !!d.rest && f === 0 && !tiny, due: due(h, iso) && !h.per, run: runs(h)[iso] || 0 };
}
// Share of what was due that got done, between two days (today only counts once it is done).
function rate(h, from, to) {
  let n = 0, k = 0; const T = today();
  for (let x = from; x <= to && x <= T; x = add(x, 1)) {
    if (!due(h, x) || Store.day(x).rest) continue; const g = kept(h, x);
    if (h.per) { n += h.per / 7; if (g) k++; } else if (g || x !== T) { n++; if (g) k++; }
  }
  return n ? { r: Math.min(1, k / Math.max(n, h.per ? Math.min(1, n) || 1 : 1)), n, k } : null;
}
const activeOn = iso => Store.habits.filter(h => live(h, iso));
const mendsLeft = iso => { const doc = Store.raw['log-' + iso.slice(0, 7)]?.days || {}; let used = 0; for (const d in doc) for (const k in doc[d].m || {}) if (doc[d].m[k]) used++; return Math.max(0, ((Store.me.knots || []).includes('allornothing') ? 4 : 2) - used); };
const canMend = (h, iso) => iso < today() && gap(iso, today()) <= 3 && due(h, iso) && !h.per && !kept(h, iso) && !Store.day(iso).rest && mendsLeft(iso) > 0;

const areaOf = h => AREA[h.area] || AREAS[0];
// Two habits in one area get two shades of its dye.
function dyeOf(h) {
  if (h.color) return h.color;
  return once('dye' + h.id, () => { const i = Store.habits.filter(x => x.area === h.area).findIndex(x => x.id === h.id), d = areaOf(h).dye; return [d, mix(d, '#ffffff', .3), mix(d, '#2a0010', .28), mix(d, '#ffffff', .5), mix(d, '#ffb000', .3)][Math.max(0, i) % 5]; });
}
const num = n => (+n).toLocaleString(undefined, { maximumFractionDigits: 1 });
const rhythm = h => h.per ? `${h.per === 1 ? 'Once' : h.per + ' times'} a week` : !h.days || h.days.length === 7 ? 'Every day' : h.days.join() === '1,2,3,4,5' ? 'Weekdays' : h.days.length === 1 ? 'Every ' + dayName(h.days[0], 'long') : h.days.map(d => dayName(d)).join(', ');
const dayName = (d, w = 'short') => new Date(2027, 0, 3 + d).toLocaleDateString(undefined, { weekday: w });
const goalText = h => h.type === 'count' ? `${num(h.goal)} ${h.unit}` : h.type === 'parts' ? (h.need && h.need < h.parts.length ? `${h.need} of ${h.parts.length}` : h.parts.join(', ')) : h.type === 'avoid' ? 'Stay clear' : 'Tick';
const uid = () => Math.random().toString(36).slice(2, 9);

function makeHabit(l, extra = {}) {
  const { words, tags, note, faith, from, to, ...h } = l; const T = today();
  const o = { id: uid(), when: 'any', tiny: '', cue: '', start: from && from > T ? from : T, order: Date.now() % 1e10 + Math.random(), ...h, ...extra };
  if (to) o.end = to; if (o.type === 'c') o.type = 'check'; if (o.type === 'a') o.type = 'avoid'; if (o.type === 'n') o.type = 'count';
  for (const k in o) if (o[k] === undefined) delete o[k];
  return o;
}

/* ---------- weaving days into grids ---------- */
function dayRows(iso, list, cols, per, y0, base, over) {
  const N = list.length || 1, inner = cols - 4, D = Store.day(iso), edge = D.mood ? MOODS[D.mood - 1][1] : mix(base, '#7a0f2e', .16);
  const st = list.map(h => { const s = cell(h, iso); if (over?.[h.id] != null) s.f = over[h.id]; return s; }), dye = list.map(dyeOf), out = [];
  for (let y = 0; y < per; y++) {
    const r = new Array(cols).fill(base); r[0] = r[1] = r[cols - 1] = r[cols - 2] = edge;
    list.forEach((h, i) => { const a = Math.floor(i * inner / N), b = Math.floor((i + 1) * inner / N); if (live(h, iso)) for (let x = a; x < b; x++) r[x + 2] = cellColor(dye[i], st[i], x - a, b - a, y0 + y, base); });
    out.push(r);
  }
  return out;
}
function heading(cols, name, pal, base, ink) {
  const g = [], row = (n, f) => { for (let y = 0; y < n; y++) g.push(Array.from({ length: cols }, (_, x) => f(x, y))); };
  const P = pal.length ? pal : [mix(base, ink, .25)], tri = 8;
  const band = flip => row(5, (x, y) => { const q = flip ? 4 - y : y, c = P[Math.floor(x / tri) % P.length]; return Math.abs(x % tri - 3.5) <= q ? c : mix(base, c, .18); });
  row(1, () => ink); band(false); row(1, () => ink);
  const big = pixelText(String(theYear()), 44, cols - 10); row(big.length + 4, () => base); stamp(g, big, Math.round((cols - big[0].length) / 2), g.length - big.length - 2, ink);
  if (name) { const n = pixelText(name, 16, cols - 8); if (n.length) { const c = P[0]; row(n.length + 3, () => base); stamp(g, n, Math.round((cols - n[0].length) / 2), g.length - n.length - 2, mix(c, ink, .35)); } }
  row(1, () => ink); band(true); row(1, () => ink);
  return g;
}

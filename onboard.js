// First opening: ten small scenes, each with its own gesture. Every answer weaves
// another band into the cloth, so by the end the tracker is already built.

const STOP = new Set('i me my to the a an and or of in on for with be is it at more less get this that year 2027 want will stop start keep every day better all by do not no'.split(' '));
const tokens = t => (t || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !STOP.has(w));
const hits = (l, tk) => tk.reduce((n, w) => n + (l.tags || []).some(k => k === w || (k.length > 3 && w.length > 3 && (k.startsWith(w.slice(0, Math.max(4, w.length - 2))) || w.startsWith(k)))), 0);

// The short way in: tap what you want, start. [area, name in the library, short label]
const QUICK = [['food', 'Drink water', 'Drink water'], ['move', 'Move for 30 minutes', 'Exercise'], ['move', 'Walk 8,000 steps', 'Walk'], ['sleep', 'Sleep 8 hours', 'Sleep 8 hours'], ['study', '', 'Study'], ['learn', 'Read', 'Read'], ['faith', '', 'Pray'], ['mind', 'Meditate', 'Meditate'], ['', 'No junk food', 'No junk food'], ['', 'Under 2 hours of social media', 'Less social media'], ['money', 'Log what I spent', 'Track spending'], ['family', 'Call home', 'Call family']];
const quickHabit = ([area, name, label]) => name ? (area ? LIB[area] : Object.values(LIB).flat()).find(l => l.name === name) : { area, name: label, type: 'check', when: 'any', tiny: area === 'study' ? 'Open one book' : 'One sentence', tags: [label.toLowerCase()] };

const Onboard = {
  short: ['hello', 'quick', 'build'],
  steps: ['hello', 'name', 'promises', 'areas', 'detail', 'tension', 'deck', 'clock', 'knots', 'hem', 'build'],
  fresh: () => ({ step: 'hello', name: '', promises: ['', '', ''], areas: [], faith: '', subjects: '', load: 7, wake: '07:00', bed: '23:00', knots: [], word: '', letter: '', seen: [], keep: [], full: false }),

  start(root, prev) {
    this.root = root; this.o = { ...this.fresh(), ...(prev || LS.get('ob') || {}) }; if (this.o.step === 'build') this.o.step = this.o.full ? 'hem' : 'quick'; if (!this.list().includes(this.o.step)) this.o.full = true;
    root.innerHTML = `<div class="ob"><div class="obcloth"><div class="cloth" id="obcloth"></div></div><section class="obpanel" id="obpanel"></section></div>`;
    this.cloth = new Cloth(root.querySelector('#obcloth'), { onPull: id => this.pulled(id) });
    this.cloth.fringe = true;
    root.onclick = e => { const b = e.target.closest('[data-ob]'); if (b) this.act(b.dataset.ob, b.dataset.v, b); };
    this.key = e => this.keys(e); addEventListener('keydown', this.key);
    this.show();
  },
  stop() { this.cloth?.destroy(); removeEventListener('keydown', this.key); this.root.onclick = null; LS.set('ob', null); },
  save() { LS.set('ob', this.o); },

  list() { return !this.o.full ? this.short : this.steps.filter(s => s !== 'detail' || this.o.areas.includes('faith') || this.o.areas.includes('study')); },
  go(d) { const l = this.list(), i = l.indexOf(this.o.step); this.o.step = l[clamp(i + d, 0, l.length - 1)]; if (this.o.step === 'deck' && d > 0) this.deal(); this.save(); Sound.pluck(i + (d > 0 ? 3 : 0)); this.cloth.drop(); this.show(); },
  dyes() { const o = this.o; return (o.areas.length ? o.areas : [...new Set(o.keep.map(h => h.area))]).map(a => AREA[a].dye); },

  paint() {
    const o = this.o, base = cssVar('--cloth'), ink = cssVar('--ink-thread'), i = this.list().indexOf(o.step), pal = this.dyes(), cols = 72;
    const g = heading(cols, o.name, pal.length ? pal : i > 0 ? ['#d7342c', '#f0901e', '#2f7be0', '#0f8f86'] : ['#d7342c'], base, ink);
    const P = pal.length ? pal : ['#d7342c', '#f0901e', '#ea4f86'];
    for (let s = 1; s < i; s++) for (let y = 0; y < 4; y++) { // one band per answer, each its own weave
      const c = P[(s - 1) % P.length], q = P[s % P.length];
      g.push(Array.from({ length: cols }, (_, x) => [y === 1 && x % 4 < 2, (x + y) % 4 === 0, (x + Math.abs(y - 2)) % 6 === 0, x % 8 < 4][s % 4] ? mix(q, '#ffffff', .35) : c));
    }
    let st;
    if (o.step === 'hello') st = [{ id: 'start', color: '#d7342c', label: 'Pull me down, then let go', x: .5 }];
    else if (['quick', 'deck', 'clock', 'knots', 'hem', 'build'].includes(o.step) && o.keep.length) st = o.keep.map((h, k) => ({ id: 'k' + k, color: mix(AREA[h.area].dye, '#ffffff', k % 3 * .16), label: h.name, x: (k + .5) / o.keep.length }));
    else st = o.areas.map((a, k) => ({ id: 'a' + a, color: AREA[a].dye, label: AREA[a].label, x: (k + .5) / o.areas.length }));
    this.cloth.set(g, st);
  },
  pulled(id) { if (id === 'start') { Sound.chord([0, 2, 4, 6]); this.go(1); } else Sound.pluck(this.cloth.strands.findIndex(s => s.id === id) + 2); },

  show() {
    const o = this.o, p = document.getElementById('obpanel'), l = this.list(), i = l.indexOf(o.step);
    const next = (t = 'Next', v = '') => `<div class="obnav"><button class="ghost" data-ob="back" aria-label="Back">${icon('caret-left')}</button><button class="go" data-ob="next" ${v}>${t}</button></div>`;
    const V = {
      hello: () => `<h1>Your habits, woven</h1><p>Every habit is a thread. Each day you keep it adds a row, and by December you have a cloth of your whole year.</p><p><b>Pull the red bead down, or tap start.</b></p>${Install.can() ? Install.html() : ''}<div class="obnav"><button class="go" data-ob="next">Start</button></div><button class="link" data-ob="full">Do the full setup instead, about three minutes</button>`,
      quick: () => { const n = o.keep.length, own = o.keep.filter(h => h.own); return `<h1>What do you want to keep up with?</h1><p>Tap a few. Three to five is plenty, and you can change everything later.</p><div class="chips quick">${QUICK.map((q, k) => { const h = quickHabit(q), on = o.keep.some(x => x.name === h.name); return `<button class="chip" data-ob="pick" data-v="${k}" aria-pressed="${on}" style="--d:${AREA[h.area].dye}">${icon(on ? 'check' : AREA[h.area].icon)}${q[2]}</button>`; }).join('')}${own.map(h => `<button class="chip" data-ob="unown" data-v="${esc(h.name)}" aria-pressed="true" style="--d:${AREA[h.area].dye}">${icon('check')}${esc(h.name)}</button>`).join('')}</div><div class="own"><input id="obown" maxlength="60" placeholder="Something else" aria-label="Something else"><button data-ob="own">Add</button></div>${next(n ? `Start with ${n}` : 'Pick at least one', n ? '' : 'disabled')}`; },
      name: () => `<h1>Who is this cloth for?</h1><p>Type, and watch it go in.</p><input id="obname" class="big" maxlength="14" autocomplete="off" placeholder="Your name" value="${esc(o.name)}" aria-label="Your name">${next()}`,
      promises: () => `<h1>What did you promise yourself?</h1><p>Say it the messy way you would tell a friend. We will turn it into threads.</p>${o.promises.map((t, k) => `<input class="promise" id="obp${k}" data-k="${k}" maxlength="90" autocomplete="off" placeholder="${['get fit without hating it', 'actually pass my exams', 'be on my phone less'][k]}" value="${esc(t)}" aria-label="Promise ${k + 1}">`).join('')}${next(o.promises.some(Boolean) ? 'Next' : 'Skip this one')}`,
      areas: () => `<h1>Pick your spools</h1><p>Which parts of life go on the loom? The first ones you pick come first.</p><div class="spools">${AREAS.map(a => `<button class="spoolpick" data-ob="area" data-v="${a.id}" aria-pressed="${o.areas.includes(a.id)}" style="--d:${a.dye}"><span class="reel">${icon(a.icon)}</span><b>${a.label}</b></button>`).join('')}</div>${next(o.areas.length ? `Thread ${o.areas.length} on` : 'Pick at least one', o.areas.length ? '' : 'disabled')}`,
      detail: () => `<h1>So the threads fit you</h1>${o.areas.includes('faith') ? `<fieldset><legend>Your faith</legend><div class="chips">${Object.entries(FAITHS).map(([k, f]) => `<button class="chip" data-ob="faith" data-v="${k}" aria-pressed="${o.faith === k}">${f[0]}</button>`).join('')}</div></fieldset>` : ''}${o.areas.includes('study') ? `<label for="obsub">What are you studying? Separate with commas</label><input id="obsub" maxlength="140" autocomplete="off" placeholder="Economics, Biology, Maths" value="${esc(o.subjects)}">` : ''}${next()}`,
      tension: () => `<h1>How tight do you want it?</h1><p>Pluck the string, then slide it. Too tight snaps by February.</p><svg class="string" id="string" viewBox="0 0 400 110" role="img" aria-label="A string that tightens with your answer"><path id="strp" fill="none" stroke="#d7342c" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="55" r="11" fill="var(--wood)"/><circle cx="386" cy="55" r="11" fill="var(--wood)"/></svg><input type="range" id="obload" min="3" max="14" value="${o.load}" aria-label="Threads to aim for"><p class="load" id="loadsay"></p>${next()}`,
      deck: () => this.deckView(next),
      clock: () => `<h1>Draw your day</h1><p>Drag the sun to when you wake and the moon to when you sleep.</p><div class="dialwrap"><svg id="dial" viewBox="0 0 300 300" role="img" aria-label="A 24 hour dial"></svg></div><div class="two"><label for="obwake">Wake<input type="time" id="obwake" value="${o.wake}"></label><label for="obbed">Sleep<input type="time" id="obbed" value="${o.bed}"></label></div>${next()}`,
      knots: () => `<h1>What usually ties you up?</h1><p>Untie the knots that are yours. Each one changes how your loom works.</p><div class="knots">${KNOTS.map(([k, t, fix], n) => `<button class="knot" data-ob="knot" data-v="${k}" aria-pressed="${o.knots.includes(k)}" style="--d:${AREAS[n * 2].dye}"><svg viewBox="0 0 120 56" aria-hidden="true"><path fill="none" stroke="var(--d)" stroke-width="6" stroke-linecap="round" d="${knotPath(o.knots.includes(k) ? 0 : 1, n)}"/></svg><b>${t}</b><small>${fix}</small></button>`).join('')}</div>${next()}`,
      hem: () => `<h1>Sew something into the hem</h1><label for="obword">One word for the year</label><input id="obword" maxlength="14" autocomplete="off" placeholder="Steady" value="${esc(o.word)}"><label for="obletter">A note to yourself, stitched shut until 31 December 2027</label><textarea id="obletter" rows="3" maxlength="1200" placeholder="Dear me, by now I hope">${esc(o.letter)}</textarea><div class="obnav"><button class="ghost" data-ob="back" aria-label="Back">${icon('caret-left')}</button><button class="go sew" id="sew"><i></i><span>Hold to sew it shut</span></button></div>`,
      build: () => `<h1 id="bt">Weaving</h1><p id="bp" aria-live="polite">Adding your habits</p><div class="obnav"><button class="go" id="openloom" hidden>Open my tracker</button></div>`,
    };
    const html = `<div class="rowsdone" role="img" aria-label="Step ${i + 1} of ${l.length}">${l.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'at' : ''}"></i>`).join('')}</div>${V[o.step]()}`;
    const top = p.dataset.step === o.step ? p.scrollTop : 0; p.innerHTML = html; p.dataset.step = o.step; p.scrollTop = top; this.root.firstElementChild.dataset.step = o.step;
    this.wire(o.step); this.paint();
  },

  wire(step) {
    const o = this.o, $ = id => document.getElementById(id);
    if (step === 'name') { const n = $('obname'); if (matchMedia('(hover:hover)').matches) n.focus(); n.oninput = () => { if (n.value.length > o.name.length) { Sound.pluck(n.value.length + 1, 0, .35); this.cloth.bump(.5, 4); } o.name = n.value; this.save(); this.paint(); }; }
    if (step === 'promises') document.querySelectorAll('.promise').forEach(n => n.oninput = () => { o.promises[+n.dataset.k] = n.value; this.save(); document.querySelector('.obnav .go').textContent = o.promises.some(Boolean) ? 'Next' : 'Skip this one'; });
    if (step === 'detail') { const s = $('obsub'); if (s) s.oninput = () => { o.subjects = s.value; this.save(); }; }
    if (step === 'clock') this.dial();
    if (step === 'tension') this.string();
    if (step === 'deck') this.deckWire();
    if (step === 'hem') {
      $('obword').oninput = e => { o.word = e.target.value; this.save(); }; $('obletter').oninput = e => { o.letter = e.target.value; this.save(); };
      const b = $('sew'); let t0 = 0, raf = 0, n = 0;
      const tick = now => { t0 ||= now; const f = Math.min(1, (now - t0) / 1100); b.style.setProperty('--f', f); if (Math.floor(f * 9) > n) { n = Math.floor(f * 9); Sound.pluck(n + 2, 0, .35); } if (f >= 1) { stop(); this.go(1); } else raf = requestAnimationFrame(tick); };
      const stop = () => { cancelAnimationFrame(raf); raf = 0; t0 = 0; n = 0; b.style.setProperty('--f', 0); };
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); if (!raf) raf = requestAnimationFrame(tick); }; b.onpointerup = b.onpointercancel = stop;
      b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (e.detail === 0) this.go(1); };
    }
    if (step === 'build') this.build();
  },
  keys(e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Enter' && e.target.id === 'obown') { this.act('own'); document.getElementById('obown')?.focus(); return; } if (e.key === 'Enter' && e.target.type !== 'range' && e.target.tagName === 'INPUT') this.act('next'); return; }
    if (this.o.step === 'deck') { if (e.key === 'ArrowRight') this.decide(true); if (e.key === 'ArrowLeft') this.decide(false); }
  },
  act(a, v, b) {
    const o = this.o;
    if (a === 'next') { if (o.step === 'promises') this.prelight(); if (o.step === 'areas' && !o.areas.length) return; if (['deck', 'quick'].includes(o.step) && !o.keep.length) return; if (o.step === 'quick') o.load = Math.max(7, o.keep.length); return this.go(1); }
    if (a === 'back') return this.go(-1);
    if (a === 'full') { o.full = true; o.keep = []; return this.go(1); }
    if (a === 'pick' || a === 'unown') {
      const h = a === 'pick' ? quickHabit(QUICK[+v]) : { name: v }, on = o.keep.some(x => x.name === h.name); o.keep = on ? o.keep.filter(x => x.name !== h.name) : [...o.keep, h];
      if (!on) Sound.pluck(o.keep.length + 1); this.save(); this.show(); document.querySelector(`[data-ob="${a}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true }); if (!on) this.cloth.bump(1, 7); return;
    }
    if (a === 'area') { const on = o.areas.includes(v); o.areas = on ? o.areas.filter(x => x !== v) : [...o.areas, v]; if (!on) Sound.pluck(AREAS.findIndex(x => x.id === v)); b.setAttribute('aria-pressed', !on); const g = document.querySelector('.obnav .go'); g.disabled = !o.areas.length; g.textContent = o.areas.length ? `Thread ${o.areas.length} on` : 'Pick at least one'; this.save(); this.paint(); this.cloth.bump(.9, 6); }
    if (a === 'faith') { o.faith = v; document.querySelectorAll('[data-ob=faith]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); Sound.pluck(5); this.save(); }
    if (a === 'knot') { const on = !o.knots.includes(v), n = KNOTS.findIndex(k => k[0] === v); o.knots = on ? [...o.knots, v] : o.knots.filter(x => x !== v); b.setAttribute('aria-pressed', on); this.save(); on ? Sound.chord([n, n + 2, n + 4]) : Sound.pluck(n); const path = b.querySelector('path'), t0 = performance.now(), D = calm.matches ? 1 : 420; const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - (1 - k) ** 3; path.setAttribute('d', knotPath(on ? 1 - e : e, n)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    if (a === 'keep') this.decide(true); if (a === 'snip') this.decide(false);
    if (a === 'undo') { const s = o.seen.pop(); if (s) { o.keep = o.keep.filter(h => h.name !== s.name); this.deck.unshift(s); this.save(); this.show(); } }
    if (a === 'less' || a === 'plus') { const h = this.deck[0]; h.goal = Math.max(h.step, +(h.goal + (a === 'plus' ? 1 : -1) * h.step).toFixed(2)); b.closest('.card').querySelector('.goal b').textContent = num(h.goal); Sound.pluck(a === 'plus' ? 6 : 3, 0, .3); }
    if (a === 'more') { o.seen = []; this.deal(true); this.show(); }
    if (a === 'unkeep') { o.keep.splice(+v, 1); this.save(); this.show(); }
    if (a === 'own') { const t = document.getElementById('obown').value.trim(); if (t && !o.keep.some(x => x.name === t)) { const tk = tokens(t), fit = Object.values(LIB).flat().map(l => [hits(l, tk), l.area]).sort((x, y) => y[0] - x[0])[0]; o.keep.push({ area: fit[0] ? fit[1] : o.areas[0] || 'mind', name: t, type: 'check', when: 'any', tiny: '', tags: tk, own: true }); Sound.pluck(o.keep.length); this.save(); this.show(); } }
  },
  prelight() { // promises light up the spools they need
    const tk = tokens(this.o.promises.join(' ')); if (!tk.length) return;
    const sc = AREAS.map(a => [a.id, Math.max(0, ...(a.id === 'faith' ? Object.values(FAITH_LIB).flat() : LIB[a.id]).map(l => hits(l, tk)))]).filter(s => s[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    for (const [a] of sc) if (!this.o.areas.includes(a)) this.o.areas.push(a);
  },

  /* the deck */
  deal(extra) {
    const o = this.o, tk = tokens(o.promises.join(' ')), each = clamp(Math.ceil(o.load * 2 / o.areas.length), 2, 5) + (extra ? 4 : 0), had = new Set([...o.keep, ...o.seen].map(h => h.name)), out = [];
    for (const a of o.areas) {
      const l = libFor(a, o.faith).map((h, i) => [h, hits(h, tk) * 10 - i]).filter(([h]) => !had.has(h.name) && h.name !== 'No adult content').sort((x, y) => y[1] - x[1]).slice(0, each).map(x => ({ ...x[0], match: hits(x[0], tk) > 0 }));
      const subs = o.subjects.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
      if (a === 'study' && subs.length > 1 && !had.has('Subjects touched today')) l.unshift({ area: 'study', name: 'Subjects touched today', type: 'parts', parts: subs, need: Math.min(2, subs.length), when: 'day', days: [1, 2, 3, 4, 5], tiny: 'Open one book', tags: ['study', 'exam'] });
      out.push(l);
    }
    this.deck = []; for (let i = 0; out.some(l => l[i]); i++) out.forEach(l => l[i] && this.deck.push(l[i])); // one from each spool in turn
    if (!extra) this.deck = this.deck.slice(0, 22);
  },
  deckView(next) {
    if (!this.deck) this.deal(); const o = this.o, h = this.deck[0], n = o.keep.length;
    const say = n < o.load ? `${n} kept. You asked for about ${o.load}.` : n === o.load ? `${n} kept. That is your number.` : `${n} kept, ${n - o.load} over what you asked for.`;
    if (!h) return `<h1>${n ? 'These are your threads' : 'Nothing kept yet'}</h1><p>${say}</p><ul class="kept">${o.keep.map((k, i) => `<li style="--d:${AREA[k.area].dye}"><i></i>${esc(k.name)}<button data-ob="unkeep" data-v="${i}" aria-label="Remove ${esc(k.name)}">${icon('x')}</button></li>`).join('')}</ul><div class="own"><input id="obown" maxlength="60" placeholder="Add one of your own" aria-label="Add one of your own"><button data-ob="own">Add</button></div><button class="link" data-ob="more">Show me more ideas</button>${next(n ? 'These are the ones' : 'Keep at least one', n ? '' : 'disabled')}`;
    const a = AREA[h.area];
    return `<h1>Keep it or snip it?</h1><p aria-live="polite">${say}</p><div class="deck">${this.deck[1] ? `<div class="card under" style="--d:${AREA[this.deck[1].area].dye}"></div>` : ''}<div class="card" id="card" style="--d:${a.dye}"><div class="cardtop">${icon(a.icon)}<span>${a.label}</span></div><div class="cardbody"><h2>${esc(h.name)}</h2>${h.type === 'count' ? `<div class="goal"><button data-ob="less" aria-label="Less">${icon('minus')}</button><span><b>${num(h.goal)}</b> ${esc(h.unit)}</span><button data-ob="plus" aria-label="More">${icon('plus')}</button></div>` : h.type === 'parts' ? `<p>${h.parts.map(esc).join(', ')}</p>` : ''}<p>${rhythm(h)}${h.match ? '. Matches your promise' : ''}</p>${h.tiny ? `<p class="tinyline">Bad day version: ${esc(h.tiny.toLowerCase().replace(/^i /, 'I '))}</p>` : ''}</div></div></div><div class="snipkeep"><button class="snip" data-ob="snip">${icon('scissors')}Snip</button><button class="undo" data-ob="undo" aria-label="Undo last card" ${o.seen.length ? '' : 'disabled'}>${icon('arrow-counter-clockwise')}</button><button class="keep" data-ob="keep">${icon('check')}Keep</button></div><div class="obnav"><button class="link" data-ob="back">Back</button><button class="link" id="skipdeck">That is enough, ${this.deck.length} left</button></div>`;
  },
  deckWire() {
    const s = document.getElementById('skipdeck'); if (s) s.onclick = () => { this.deck = []; this.show(); };
    const c = document.getElementById('card'); if (!c) return; let x0 = null, dx = 0;
    c.onpointerdown = e => { if (e.target.closest('button')) return; x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; };
    c.onpointermove = e => { if (x0 == null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.dataset.go = dx > 60 ? 'keep' : dx < -60 ? 'snip' : ''; };
    c.onpointerup = c.onpointercancel = () => { if (x0 == null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 60) this.decide(dx > 0); else { c.style.transform = ''; c.dataset.go = ''; } };
  },
  decide(yes) {
    const h = this.deck?.[0], c = document.getElementById('card'); if (!h || !c || c.dataset.out) return; c.dataset.out = 1;
    c.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 16 : -16}deg)`; c.style.opacity = 0;
    this.o.seen.push(h); if (yes) { this.o.keep.push(h); Sound.pluck(this.o.keep.length + 1); } this.deck.shift(); this.save();
    setTimeout(() => { if (this.o.step === 'deck') { this.show(); if (yes) this.cloth.bump(1, 7); } }, calm.matches ? 0 : 170);
  },

  /* tension string */
  string() {
    const r = document.getElementById('obload'), p = document.getElementById('strp'), say = document.getElementById('loadsay'), sv = document.getElementById('string'); let amp = 0, raf = 0;
    const T = () => (this.o.load - 3) / 11, draw = t => { const sag = (1 - T()) * 34, a = amp * Math.sin(t / (26 - T() * 16)); p.setAttribute('d', `M14 55Q200 ${55 + sag * 2 + a * 2} 386 55`); };
    const loop = t => { draw(t); amp *= .955; raf = amp > .4 ? requestAnimationFrame(loop) : (draw(0), 0); };
    const pluck = () => { amp = calm.matches ? 0 : 26 - T() * 12; Sound.pluck(Math.round(T() * 12)); if (!raf) raf = requestAnimationFrame(loop); };
    const word = () => { const n = this.o.load; say.innerHTML = `<b>${n} threads</b> ${n <= 5 ? 'Loose. A few things, done properly.' : n <= 9 ? 'Steady. Enough to feel it, not enough to dread it.' : 'Tight. A full life overhaul. Lean on the tiny versions.'}`; };
    r.oninput = () => { this.o.load = +r.value; this.save(); word(); pluck(); }; sv.onpointerdown = pluck; word(); draw(0);
  },
  /* day dial */
  dial() {
    const o = this.o, s = document.getElementById('dial'), W = document.getElementById('obwake'), B = document.getElementById('obbed');
    const pos = (m, r) => { const a = m / 1440 * 2 * Math.PI + Math.PI / 2; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; }; // midnight at the bottom, noon at the top
    const draw = () => {
      const w = mins(o.wake), b = mins(o.bed), len = (b - w + 1440) % 1440, p = pos(w, 112), q = pos(b, 112), arc = (a, z, big, c) => `<path d="M${a}A112 112 0 ${big} 1 ${z}" fill="none" stroke="${c}" stroke-width="30"/>`;
      s.innerHTML = arc(q, p, len < 720 ? 1 : 0, '#3b45b5') + arc(p, q, len > 720 ? 1 : 0, '#f0901e') + Array.from({ length: 24 }, (_, h) => { const [x, y] = pos(h * 60, 74); return h % 6 ? `<circle cx="${x}" cy="${y}" r="1.8" fill="var(--soft)"/>` : `<text x="${x}" y="${y + 5}" text-anchor="middle">${['midnight', '6am', 'noon', '6pm'][h / 6]}</text>`; }).join('') + `<text x="150" y="150" text-anchor="middle" class="dn">${+(len / 60).toFixed(1)}</text><text x="150" y="170" text-anchor="middle">hours awake</text>` +
        [['wake', p, 'sun', '#ffd23f', '#5a2600'], ['bed', q, 'moon', '#e9ecff', '#262e85']].map(([k, [x, y], ic, bg, fg]) => `<g data-h="${k}" transform="translate(${x} ${y})"><circle r="30" fill="transparent"/><circle r="21" fill="${bg}"/><path transform="translate(-12 -12) scale(.094)" d="${ICONS[ic]}" fill="${fg}"/></g>`).join('');
    };
    let g = null; const at = e => { const r = s.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); return (Math.round(((a - Math.PI / 2 + 4 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 96) * 15) % 1440; };
    const t = m => pad(m / 60 | 0) + ':' + pad(m % 60);
    s.onpointerdown = e => { const m = at(e), d = x => Math.min(Math.abs(m - mins(x)), 1440 - Math.abs(m - mins(x))); g = d(o.wake) < d(o.bed) ? 'wake' : 'bed'; s.setPointerCapture(e.pointerId); s.onpointermove(e); };
    s.onpointermove = e => { if (!g) return; const v = t(at(e)), len = (mins(g === 'bed' ? v : o.bed) - mins(g === 'wake' ? v : o.wake) + 1440) % 1440; if (v === o[g] || len < 360) return; o[g] = v; (g === 'wake' ? W : B).value = v; Sound.pluck(Math.round(at(e) / 1440 * 12), 0, .25); draw(); };
    s.onpointerup = s.onpointercancel = () => { g = null; this.save(); };
    W.onchange = () => { if (W.value) { o.wake = W.value; this.save(); draw(); } }; B.onchange = () => { if (B.value) { o.bed = B.value; this.save(); draw(); } };
    draw();
  },

  /* the payoff */
  async build() {
    const o = this.o, wait = ms => new Promise(r => setTimeout(r, calm.matches ? 60 : ms)), bp = document.getElementById('bp');
    const all = o.keep; o.keep = [];
    for (const h of all) { o.keep.push(h); this.paint(); Sound.pluck(o.keep.length); this.cloth.bump((o.keep.length - .5) / all.length, 9); bp.textContent = h.name; await wait(all.length > 9 ? 210 : 330); if (o.step !== 'build') { o.keep = all; return; } }
    const T = today(), before = T < '2027-01-01';
    document.getElementById('bt').textContent = `${o.name ? o.name + ', you' : 'You'} are ready`;
    bp.textContent = `${all.length} ${all.length === 1 ? 'habit' : 'habits'}. ` + (before ? `The 2027 cloth starts in ${gap(T, '2027-01-01')} ${gap(T, '2027-01-01') === 1 ? 'day' : 'days'}. Today is for practice, so try everything.` : 'Your first day is today.');
    Sound.chord([0, 2, 4, 5, 7, 9]); this.cloth.drop();
    const b = document.getElementById('openloom'); b.hidden = false; b.focus();
    b.onclick = () => {
      const T = today(), h = {};
      if (o.redo) for (const x of Store.habits) if (!x.end || x.end >= T) h[x.id] = { ...x, end: add(T, -1) }; // the old set is tied off only now
      const kept0 = Object.keys(h).length;
      all.forEach((l, i) => { const x = makeHabit(l, { order: i, start: T }); delete x.match; delete x.own; h[x.id] = x; });
      const list = Object.values(h).slice(kept0), promises = o.promises.map(t => t.trim()).filter(Boolean).map((text, i) => ({ id: 'p' + i + uid(), text, threads: list.filter((x, k) => hits(all[k], tokens(text)) > 0).map(x => x.id) }));
      this.stop(); Store.mode === 'loading' && (Store.mode = 'device');
      Store.patch('habits', { h }); Store.patch('me', { done: true, name: o.name.trim(), word: o.word.trim(), letter: o.letter, sealed: !!o.letter, promises, faith: o.faith, subjects: o.subjects, wake: o.wake, bed: o.bed, knots: o.knots, load: o.load, sound: Sound.on, made: T });
      App.boot();
    };
  },
};

function knotPath(k, n) { // k = 1 a tangle, 0 a straight thread
  let d = ''; const f = 2 + n % 3, g = 3 + (n * 2) % 5;
  for (let i = 0; i <= 60; i++) { const t = i / 60, env = Math.sin(Math.PI * t) ** 1.2; d += (i ? 'L' : 'M') + (6 + 108 * t + k * env * 30 * Math.sin(f * Math.PI * 2 * t)).toFixed(1) + ' ' + (28 + k * env * 21 * Math.sin(g * Math.PI * t + n) + (1 - k) * 2 * Math.sin(t * 9)).toFixed(1); }
  return d;
}

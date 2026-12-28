(() => {
  'use strict';
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, net = navigator.connection || {}, light = net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
  const { w: works, d: ADV } = JSON.parse($('works').textContent), W = Object.fromEntries(works.map(w => [w.id, w]));
  const digits = s => [...String(s)].map(c => `<svg class="w" viewBox="0 -312 ${ADV[c]} 440"><use href="#n${c === ':' ? 'c' : c}"/></svg>`).join('');
  $$('[data-num]').forEach(e => { e.innerHTML = `<span class="nu">${digits(e.dataset.num)}</span>`; });
  const css = getComputedStyle(root), curve = n => { const v = css.getPropertyValue(n).trim(); try { new KeyframeEffect(null, null, { easing: v }); return v; } catch { return 'cubic-bezier(.2,.9,.3,1)'; } }, SP = curve('--sp'), OUT = curve('--out');
  const talk = e => { e.classList.remove('talk'); void e.offsetWidth; e.classList.add('talk'); };

  // مؤقت واحد لكل الحركات، ويتوقف وحده لما كل شيء يهدأ
  const jobs = new Set(); let raf = 0, last = 0;
  const step = t => { const dt = Math.min(.034, (t - last) / 1000); last = t; raf = 0; jobs.forEach(f => { if (!f(dt, t)) jobs.delete(f); }); if (jobs.size) raf = requestAnimationFrame(step); };
  const run = f => { jobs.add(f); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };

  // ---- زر إيقاف الحركة: يوقف الـ GIF والأنيميشن معاً
  let moving = !still && !light, held = false; const onMotion = [];
  const setMotion = v => { moving = v; root.classList.toggle('calm', !v); $('motion').setAttribute('aria-label', v ? 'إيقاف الحركة' : 'تشغيل الحركة'); onMotion.forEach(f => f()); };
  $('motion').addEventListener('click', () => setMotion(!moving));

  // ---- الـ GIF: الصورة الثابتة أولاً، والملف المتحرك وقت الحاجة. الأهم على الشاشة يُحمّل وحده، ثم جيرانه، ثم خطوة واحدة قدّام
  const queue = [], busy = [], have = new Set(), shots = $$('img[data-gif]'); let next = [], early = null, due = false;
  const isGif = im => /\.gif$/.test(im.getAttribute('src')), want = im => im.on && moving && !held, rank = im => im.far === undefined ? 1 : im.far;
  const cut = p => { p.onload = p.onerror = null; p.src = ''; };
  const kick = () => { if (!due) { due = true; queueMicrotask(pump); } };
  const pump = () => {
    due = false; queue.sort((a, b) => rank(a) - rank(b));
    while (queue.length && (!busy.length || (busy.length < 2 && !rank(queue[0]) && rank(busy[0].im)))) {
      const im = queue.shift(); im.q = false; if (!want(im)) continue;
      const p = new Image(), src = im.dataset.big && im.clientWidth > 620 ? im.dataset.big : im.dataset.gif, key = im.dataset.gif, job = { im, p };
      if (early && early.src !== src) { cut(early.p); early = null; }
      const end = ok => { busy.splice(busy.indexOf(job), 1); if (ok) have.add(src); if (want(im) && im.dataset.gif === key) { if (ok) im.src = src; if (im.ready) im.ready(); } kick(); };
      busy.push(job); if (!rank(im)) p.fetchPriority = 'high'; p.onload = () => end(true); p.onerror = () => end(false); p.src = src;
    }
    if (busy.length || queue.length || early || !moving || held) return;
    const src = next.find(u => !have.has(u)); if (!src) return; const p = new Image(), end = () => { have.add(src); early = null; kick(); };
    early = { p, src }; p.fetchPriority = 'low'; p.onload = end; p.onerror = () => { early = null; next = next.filter(u => u !== src); kick(); }; p.src = src;
  };
  // خطوة قدّام: ما سيراه الزائر بعد قليل، بعد أن يكتمل ما أمامه الآن
  const ahead = (...u) => { if (still || light) return; next = u; kick(); };
  const sync = im => {
    if (im.keep) return; const j = busy.find(x => x.im === im);
    if (want(im)) { if (!im.q && !j && !isGif(im)) { im.q = true; queue.push(im); kick(); } return; }
    if (j) { busy.splice(busy.indexOf(j), 1); cut(j.p); kick(); } if (isGif(im)) im.src = im.dataset.still;
  };
  const ask = (im, on) => { if (im.on !== on) { im.on = on; sync(im); } };
  shots.forEach(im => { im.dataset.still = im.getAttribute('src'); });
  onMotion.push(() => shots.forEach(sync));
  const near = new IntersectionObserver(es => es.forEach(e => ask(e.target, e.isIntersecting)), { rootMargin: '55% 0px' });
  $$('img.auto').forEach(im => near.observe(im));

  // ---- إضاءة الصفحة من ألوان العمل
  const lamps = $$('.amb i'); let lamp = 0, lit = '';
  const tint = id => { if (!id || id === lit) return; lit = id; const e = lamps[lamp ^= 1]; e.style.setProperty('--a', W[id].c[0]); e.style.setProperty('--z', W[id].c[1]); e.classList.add('on'); lamps[lamp ^ 1].classList.remove('on'); };

  // ---- الواجهة
  const hero = $('hero'), stage = hero.firstElementChild, ph = $('ph'), role = document.querySelector('.role'), cta = document.querySelector('.cta'); let H = null;
  const lines = {}; for (const m of ['one', 'two']) lines[m] = $$('.nm.' + m).map(s => ({ el: s, a: +s.getAttribute('viewBox').split(' ')[2], b: s.dataset.b.split(' ').map(Number), k: s.dataset.k ? s.dataset.k.split(' ').map(Number) : null, p: $$('path', s).map(p => [p.getAttribute('d'), +p.getAttribute('transform').slice(10, -1)]) }));
  const host = () => { const m = getComputedStyle(lines.two[0].el).display === 'none' ? 'one' : 'two'; return { mode: m, lines: lines[m].map(l => { const r = l.el.getBoundingClientRect(), em = r.width / l.a * 1000; return { left: r.left, base: r.top + .78 * em, em, fill: r.width }; }) }; };
  const flat = () => { root.classList.remove('live'); root.classList.add('flat'); };
  const start = () => { try { H = window.Hero ? Hero({ canvas: $('gl'), photo: ph, host, lines, still: !moving, onReady: () => { root.classList.remove('flat'); root.classList.add('live'); }, onFail: flat }) : (flat(), null); if (H) { H.scroll(heroP()); H.pause(!moving); } } catch (e) { console.warn(e); flat(); } };
  const heroP = () => { const h = hero.offsetHeight - innerHeight; return h > 20 ? clamp(scrollY / h) : 0; };
  if (light) flat(); else { start(); setTimeout(() => { if (!root.classList.contains('live')) flat(); }, 4500); }
  onMotion.push(() => H && H.pause(!moving));
  // بعد صورة الواجهة: أول ريل
  const warm = () => setTimeout(() => { if (!next.length) ahead(`gif/${works[0].id}.gif`); }, 450); if (ph.complete) warm(); else ph.addEventListener('load', warm, { once: true });
  cta.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ahead(src(works[0])); });
  hero.addEventListener('pointermove', e => H && moving && H.point(e.clientX, e.clientY, true), { passive: true });
  for (const n of ['pointerleave', 'pointerup', 'pointercancel']) hero.addEventListener(n, e => { if (H && (n === 'pointerleave' || e.pointerType !== 'mouse')) H.point(e.clientX, e.clientY, false); });

  // ---- الاسلوجنات: كل كلمة تتخن وتنوّر لحظة نطقها ثم ترجع لوزنها، والكشيدة تتمدد مثل الزنبرك ومع سرعة السكرول، والوزن يتبع الماوس
  const abs = d => { let x = 0, y = 0, sx = 0, sy = 0; const o = []; for (const m of d.matchAll(/([mlhvcz])([^mlhvcz]*)/g)) { const n = (m[2].match(/-?\d+/g) || []).map(Number); if (m[1] === 'm') { x += n[0]; y += n[1]; sx = x; sy = y; o.push(['M', x, y]); } else if (m[1] === 'l') { x += n[0]; y += n[1]; o.push(['L', x, y]); } else if (m[1] === 'h') { x += n[0]; o.push(['L', x, y]); } else if (m[1] === 'v') { y += n[0]; o.push(['L', x, y]); } else if (m[1] === 'c') { o.push(['C', ...n.map((v, i) => v + (i % 2 ? y : x))]); x += n[4]; y += n[5]; } else { o.push(['Z']); x = sx; y = sy; } } return o; };
  const MORPH = JSON.parse($('morph').textContent); let push = 0, mi = 0;
  const slogans = $$('.sl').map(svg => {
    const [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number), box = svg.parentNode, words = [];
    const rows = $$('g', svg).map((g, r) => ({ y: +g.getAttribute('transform').match(/(\d+)\)/)[1], w: $$('path', g).map(p => {
      const [q, a, k, heavy] = MORPH[mi++], seg = abs(p.getAttribute('d')), d = q.match(/-?\d+/g), A = [], D = []; let i = 0, x = 0, y = 0;
      seg.forEach(s => s.slice(1).forEach((v, j) => { A.push(v); if (j % 2) D.push(y += +d[i++]); else D.push(x += +d[i++]); }));
      const w = { p, a, k, heavy, A, D, cmd: seg.map(s => s[0]), x: parseFloat(p.getAttribute('transform').slice(10)), at: words.length * .12 + r * .1, L: k ? k[1] - k[0] : 0, cx: 0 }; words.push(w); return w;
    }) })), gap = rows[0].w[0].x - rows[0].w[1].x - rows[0].w[1].a[0], o = { box, vis: false, on: false, t: 0, end: words[words.length - 1].at + .3 };
    // b = الوزن: 0 خفيف و1 تقيل، s = تمدد الكشيدة، see = الظهور، heat = الذهبي
    const calm = () => { o.t = 99; words.forEach(w => { w.b = w.heavy; w.v = w.s = w.sv = w.heat = w.hot = 0; w.see = 1; }); };
    const shape = (w, m) => {
      const s = w.s, a = w.k ? w.k[0] + (w.k[2] - w.k[0]) * m : 0, b = w.k ? w.k[1] + (w.k[3] - w.k[1]) * m : 0, z = 1 + s / (b - a || 1); let d = '', i = 0;
      for (const c of w.cmd) { d += c; if (c === 'Z') continue; for (let n = c === 'C' ? 6 : 2, j = 0; j < n; j++, i++) { let v = w.A[i] + w.D[i] * m; if (s && !(j % 2)) v = v >= b ? v : v <= a ? v - s : b - (b - v) * z; d += (j ? ' ' : '') + Math.round(v); } }
      w.p.setAttribute('d', d);
    };
    const draw = () => rows.forEach(r => { let X = W; r.w.forEach(w => {
      const m = Math.abs(w.b - w.heavy), g = w.heavy ? 1 - w.b : w.b, a = w.a[0] + (w.a[1] - w.a[0]) * g; if (w.m0 !== g || w.s0 !== w.s) { w.m0 = g; w.s0 = w.s; shape(w, g); }
      w.p.setAttribute('transform', `translate(${(X - a).toFixed(1)} ${((1 - w.see) * 260).toFixed(0)})`); w.p.style.opacity = w.see > .99 ? '' : w.see.toFixed(3);
      w.p.style.fill = w.heat < .01 ? '' : `rgb(255 ${Math.round(251 - 64 * w.heat)} ${Math.round(242 - 216 * w.heat)})`; w.half = (a + w.s) / 2; w.cx = X - w.half; X -= a + w.s + gap;
    }); });
    o.job = dt => {
      let done = o.t >= o.end; if (!done) o.t += dt;
      for (const w of words) {
        const on = o.t >= w.at, lean = on ? Math.max(o.t < w.at + .24 ? 1 : 0, w.hot) : 0, goal = !on ? 0 : w.heavy ? 1 + .16 * w.hot : lean, aim = on ? w.L * (w.hot + push) : -.85 * w.L;
        w.v += ((goal - w.b) * 210 - w.v * 19) * dt; w.b = Math.max(-.1, w.b + w.v * dt); if (on) { w.heat += (lean - w.heat) * (1 - Math.exp(-dt * (lean > w.heat ? 20 : 4))); w.see += (1 - w.see) * (1 - Math.exp(-dt * 13)); }
        if (w.L) { w.sv += ((aim - w.s) * 84 - w.sv * 11.5) * dt; w.s = Math.max(-.9 * w.L, w.s + w.sv * dt); }
        if (Math.abs(goal - w.b) < .004 && Math.abs(w.v) < .03 && Math.abs(lean - w.heat) < .012 && w.see > .985 && Math.abs(aim - w.s) < 1.2 && Math.abs(w.sv) < 6) { w.b = goal; w.v = w.sv = 0; w.heat = lean; w.see = 1; w.s = aim; } else done = false;
      }
      draw(); return !done;
    };
    o.say = () => { o.on = true; box.classList.add('in'); if (moving) { o.t = 0; words.forEach(w => { w.b = w.v = w.sv = w.see = w.hot = 0; w.heat = 1; w.s = -.85 * w.L; }); draw(); run(o.job); } svg.classList.add('on'); };
    calm(); onMotion.push(() => { if (!moving) { calm(); draw(); } });
    box.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !moving || !o.on) return; const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
      rows.forEach(l => l.w.forEach(w => { const d = Math.hypot(Math.max(0, Math.abs(x - w.cx) - w.half + 240) / 1250, (y - l.y + 260) / 1150); w.hot = d < 1 ? Math.cos(d * Math.PI / 2) ** 2 : 0; })); run(o.job);
    }, { passive: true });
    box.addEventListener('pointerleave', () => { if (o.on && moving) { words.forEach(w => { w.hot = 0; }); run(o.job); } });
    return o;
  });
  const seeSlogan = new IntersectionObserver(es => es.forEach(e => {
    const o = slogans.find(x => x.box === e.target); o.vis = e.isIntersecting; if (!o.vis || o.set || e.intersectionRatio < .3) return; o.set = true;
    if (o.box !== role) return o.say(); if (root.classList.contains('flat')) { o.on = true; o.box.firstElementChild.nextElementSibling.classList.add('on'); } else setTimeout(o.say, moving ? Math.max(0, 1450 - performance.now()) : 0);
  }), { threshold: [0, .35] });
  slogans.forEach(o => seeSlogan.observe(o.box));

  // ---- فيديوهات كاملة: كل كارت لقطة صامتة تدور، والضغط يكبّره ويشغّل الفيديو كاملاً بصوته
  const cinema = (() => {
    const dlg = $('vd'), box = $('vid'), v = $('vm'), veil = $('vk'), seek = $('v-seek'), cl = box.classList, cards = $$('.fv'), name = (id, t) => $(id).setAttribute('aria-label', t), mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, nums = s => `<span class="nu">${digits(s)}</span>`, full = () => document.fullscreenElement === box;
    let LOW = '', card = null, rest = 0, late = 0, sec = -1, drag = false, goal = null, pushed = false, leaving = false;
    const idle = () => { clearTimeout(rest); cl.remove('idle'); if (!v.paused) rest = setTimeout(() => { if (!drag && !v.paused) cl.add('idle'); }, 2600); };
    const roll = () => cards.forEach(c => { const l = c.firstElementChild; if (c.vis && moving && !held && !light) l.play().catch(() => {}); else l.pause(); });
    const see = new IntersectionObserver(es => { es.forEach(e => { e.target.vis = e.isIntersecting; }); roll(); }, { threshold: .15 }); cards.forEach(c => see.observe(c)); onMotion.push(roll);
    // القفزة الأخيرة هي المقصودة: العلامة تقف عندها، ولا ننتظر ما قبلها حتى يحمّل
    const at = () => (goal === null ? v.currentTime : goal), land = () => { if (goal === null) return; const t = goal; goal = null; v.currentTime = t; };
    const meter = () => { const d = v.duration || +seek.max; if (!drag) seek.value = at(); const t = +seek.value, s = Math.floor(t); seek.style.setProperty('--p', (t / d * 100).toFixed(2) + '%'); if (s !== sec) { sec = s; $('v-now').innerHTML = nums(mmss(s)); seek.setAttribute('aria-valuetext', `${mmss(s)} من ${mmss(d)}`); } };
    const beat = () => { meter(); return !v.paused; };
    const jump = t => { if (v.seeking) goal = t; else v.currentTime = t; idle(); };
    const play = () => { cl.add('on'); if (v.error) v.load(); const s = v.src; lower(); v.play().catch(() => { if (!cl.contains('go') && v.src === s) cl.remove('on', 'wait'); }); };
    // النت أبطأ من النسخة الكبيرة؟ يكمل من نفس الثانية بالنسخة الأخف
    const lower = () => { clearTimeout(late); if (v.getAttribute('src') !== LOW) late = setTimeout(() => { if (!dlg.open || v.readyState > 2 || (cl.contains('go') && v.paused)) return; const t = at(); goal = null; v.src = LOW; v.currentTime = t; play(); }, 3200); };
    const from = () => { const a = card.getBoundingClientRect(), z = box.getBoundingClientRect(); return a.bottom < 0 || a.top > innerHeight ? null : `translate(${(a.left + a.width / 2 - z.left - z.width / 2).toFixed(1)}px,${(a.top + a.height / 2 - z.top - z.height / 2).toFixed(1)}px) scale(${(a.width / z.width).toFixed(4)})`; };
    const open = c => {
      if (dlg.open) return; card = c; leaving = false; const d = c.dataset, still = c.firstElementChild.poster; LOW = c.getAttribute('href'); cl.remove('on', 'go', 'idle', 'wait', 'play'); goal = null; sec = -1;
      box.style.setProperty('--ar', d.ar); $('vl').src = $('vk-i').src = still; seek.max = d.len; seek.value = 0; $('v-end').innerHTML = nums(mmss(+d.len)); v.setAttribute('aria-label', c.getAttribute('aria-label').replace(/^شغّل /, ''));
      v.src = innerWidth > 700 && !light && !/3g/.test(net.effectiveType || '') ? d.big : LOW; hold(true); root.classList.add('lock'); dlg.showModal(); $('vp').focus({ preventScroll: true }); history.pushState(null, '', '#play-' + d.film); pushed = true; meter(); play();
      if (moving) { const f = from(); veil.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' }); if (f) box.animate({ transform: [f, 'none'] }, { duration: 820, easing: SP }); }
      if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: 'عبدالرحمن الجندي', artwork: [{ src: still, type: 'image/webp' }] });
    };
    const shut = () => {
      if (!dlg.open || leaving) return; leaving = true; clearTimeout(late); v.pause(); if (full()) document.exitFullscreen(); root.classList.remove('lock'); const f = moving && from(), end = () => { if (dlg.open) dlg.close(); };
      if (!f) return end(); dlg.classList.add('shut'); veil.animate({ opacity: [1, 0] }, { duration: 380, easing: 'ease-in-out', fill: 'forwards' }); box.animate({ transform: ['none', f] }, { duration: 560, easing: SP, fill: 'forwards' }).finished.then(end, end);
    };
    dlg.addEventListener('close', () => { clearTimeout(late); clearTimeout(rest); v.removeAttribute('src'); v.load(); [box, veil].forEach(e => e.getAnimations().forEach(a => a.cancel())); dlg.classList.remove('shut'); root.classList.remove('lock'); hold(false); leaving = false; if (card) card.focus({ preventScroll: true }); if (pushed) { pushed = false; history.back(); } });
    dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); }); dlg.addEventListener('click', e => { if (e.target === dlg || veil.contains(e.target)) shut(); }); $('vx').addEventListener('click', shut);
    addEventListener('popstate', () => { if (dlg.open) { pushed = false; shut(); } });
    cards.forEach(c => c.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(c); })); $('vp').addEventListener('click', play);
    v.addEventListener('playing', () => { cl.remove('wait'); if (!cl.contains('go')) { cl.add('go'); $('v-play').focus({ preventScroll: true }); } });
    v.addEventListener('waiting', () => { if (!v.paused) { cl.add('wait'); lower(); } }); v.addEventListener('canplay', () => cl.remove('wait'));
    v.addEventListener('error', () => { if (!dlg.open || !v.getAttribute('src')) return; if (v.getAttribute('src') !== LOW) { const t = at(); goal = null; v.src = LOW; v.currentTime = t; play(); } else cl.remove('on', 'go', 'wait'); });
    v.addEventListener('play', () => { cl.add('play'); name('v-play', 'إيقاف مؤقت'); idle(); run(beat); });
    v.addEventListener('pause', () => { cl.remove('play', 'wait'); name('v-play', 'تشغيل'); idle(); meter(); });
    v.addEventListener('ended', () => { v.currentTime = 0; });
    v.addEventListener('seeked', () => { cl.remove('wait'); if (goal !== null) land(); else if (v.paused) meter(); });
    $('v-play').addEventListener('click', () => (v.paused ? play() : v.pause()));
    $('v-mute').addEventListener('click', () => { v.muted = !v.muted; cl.toggle('quiet', v.muted); name('v-mute', v.muted ? 'تشغيل الصوت' : 'كتم الصوت'); });
    $('v-full').addEventListener('click', () => { if (full()) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen().then(() => { if (+card.dataset.ar > 1 && innerHeight > innerWidth && screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(() => {}); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
    document.addEventListener('fullscreenchange', () => name('v-full', full() ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'));
    seek.addEventListener('pointerdown', () => { drag = true; }); seek.addEventListener('input', () => { jump(+seek.value); meter(); }); for (const n of ['pointerup', 'pointercancel', 'change']) seek.addEventListener(n, () => { drag = false; land(); idle(); });
    dlg.addEventListener('keydown', e => { const k = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (k) { e.preventDefault(); jump(clamp(at() + k, 0, (v.duration || +seek.max) - .1)); } });
    // ضغطة على الفيديو نفسه: توقف وتكمل. باللمس تظهر الأزرار أولاً
    $('vf').addEventListener('click', e => { if (!cl.contains('go')) play(); else if (e.pointerType === 'touch' && cl.contains('idle')) idle(); else if (v.paused) play(); else v.pause(); });
    box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && cl.contains('go')) idle(); }, { passive: true }); box.addEventListener('focusin', idle);
    return { roll };
  })();

  // ---- الريلز: حائط منحنٍ بلا نهاية
  const wall = (() => {
    const el = $('wall'), lens = $('lens'), li = $$('.clip', el), n = li.length, bt = li.map(x => x.querySelector('button')), im = li.map(x => x.querySelector('img'));
    let pos = 0, aim = 0, v = 0, pitch = 340, R = 1900, span = 3, vis = false, act = -1, drag = null, moved = false, seen = false, q = 0, way = 1, led = -1;
    const off = i => { let d = (i - pos) % n; if (d < -n / 2) d += n; if (d >= n / 2) d -= n; return d; };
    const paint = () => {
      const reach = innerWidth < 700 ? .6 : 1.5, calm = Math.abs(v) <= 2.2 && (drag || Math.abs(aim - pos) < .55);
      li.forEach((x, i) => {
        const d = off(i), a = Math.abs(d), b = bt[i], out = a > span;
        if (x.out !== out) { x.out = out; b.style.visibility = out ? 'hidden' : ''; }
        if (!out) { const t = d * pitch / R; b.style.transform = `translate3d(${(-R * Math.sin(t)).toFixed(1)}px,0,${(R * (1 - Math.cos(t))).toFixed(1)}px) rotateY(${t.toFixed(4)}rad)`; b.style.setProperty('--dim', Math.min(.62, a * .45).toFixed(3)); }
        if (calm || !vis) { im[i].far = a < .6 ? 0 : 1; ask(im[i], vis && a < reach); }
      });
      const k = ((Math.round(pos) % n) + n) % n;
      if (k !== act) { act = k; li.forEach((x, i) => x.classList.toggle('on', i === k)); if (vis) tint(li[k].dataset.id); }
      if (calm && vis && k !== led) { led = k; const g = j => im[((j % n) + n) % n].dataset.gif; if (reach < 1) ahead(g(k + way), ads.file(0)); else ahead(ads.file(0), g(k + 2 * way)); }
      q += (Math.min(1, Math.abs(v) / 7) - q) * .3; lens.style.transform = q > .004 ? `scale(${(1 + q * .12).toFixed(3)},${(1 - q * .035).toFixed(3)})` : '';
    };
    const job = dt => { if (drag) { v *= .9; paint(); return false; } v += ((aim - pos) * 62 - v * 13) * dt; pos += v * dt; const done = Math.abs(aim - pos) < .0012 && Math.abs(v) < .012 && q < .01; if (done) { pos = aim; v = 0; q = 0; } paint(); return !done; };
    const size = () => { const cw = bt[0].offsetWidth; pitch = cw * 1.02 + 8; R = Math.max(820, cw * 3.7); span = Math.min(n / 2 - .5, innerWidth / 2 / pitch + 1.1); paint(); };
    const go = i => { if (i !== aim) way = i > aim ? 1 : -1; aim = i; if (moving) run(job); else { pos = i; v = 0; paint(); } };
    const by = i => go(Math.round(aim + i)), to = i => go(aim + (() => { let d = (i - aim) % n; if (d < -n / 2) d += n; if (d >= n / 2) d -= n; return d; })());
    new ResizeObserver(size).observe(el); size();
    new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !seen) { seen = true; if (moving) { pos = aim - 3.2; run(job); } } paint(); }, { threshold: .15 }).observe(el);
    $('w-next').addEventListener('click', () => by(1)); $('w-prev').addEventListener('click', () => by(-1));
    el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); by(1); } else if (e.key === 'ArrowRight') { e.preventDefault(); by(-1); } });
    bt.forEach((b, i) => b.addEventListener('focus', () => { if (b.matches(':focus-visible')) to(i); }));
    el.addEventListener('dragstart', e => e.preventDefault());
    // سحب بالماوس أو الإصبع
    el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.rb')) return; drag = { x: e.clientX, p: pos, t: e.timeStamp, id: e.pointerId, lx: e.clientX }; moved = false; });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x;
      if (!moved) { if (Math.abs(dx) < 7) return; moved = true; drag.x = e.clientX; drag.lx = e.clientX; el.classList.add('grab'); try { el.setPointerCapture(e.pointerId); } catch {} return; }
      const dt = Math.max(1, e.timeStamp - drag.t) / 1000; pos = drag.p + (e.clientX - drag.x) / pitch; v += ((e.clientX - drag.lx) / pitch / dt - v) * .5; drag.lx = e.clientX; drag.t = e.timeStamp; paint();
    });
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const m = moved; if (e.timeStamp - drag.t > 90) v = 0; drag = null; el.classList.remove('grab'); if (m) { go(Math.round(pos + clamp(v * .17, -2.6, 2.6))); setTimeout(() => { moved = false; }, 30); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    let wt = 0; el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return; e.preventDefault(); aim = pos = pos - e.deltaX / pitch; paint(); clearTimeout(wt); wt = setTimeout(() => go(Math.round(pos)), 130); }, { passive: false });
    const jump = id => { const i = li.findIndex(x => x.dataset.id === id); let d = (i - pos) % n; if (d < -n / 2) d += n; if (d >= n / 2) d -= n; pos = aim = pos + d; v = q = 0; paint(); };
    return { act: () => li[act].dataset.id, to, jump, tap: b => { if (moved) return true; const i = bt.indexOf(b); if (i < 0 || Math.abs(off(i)) < .5) return false; to(i); return true; }, index: id => li.findIndex(x => x.dataset.id === id) };
  })();

  // ---- الإعلانات: المؤشر يمشي على التايم لاين، والشاشة تعرض المقطع الذي تحته
  const ads = (() => {
    const tl = $('tl'), li = $$('li:not(.ph2)', tl), ids = works.filter(w => w.sec === 'ads').map(w => w.id), head = $('head'), mon = $('mon'), im = $$('img', mon), ct = $$('#ad-caps .ct'), box = tl.parentNode;
    let at = -1, top = 0, play = null, vis = false; shots.push(...im); im.forEach(m => { m.far = 0; });
    const file = i => `gif/${ids[i % ids.length]}${im[0].clientWidth > 620 ? '-lg' : ''}.gif`, lead = () => { if (vis) ahead(file(at + 1), document.querySelector('.pc img[data-gif]').dataset.gif); };
    const from = () => li[at].offsetLeft + li[at].offsetWidth, rest = () => { if (play) { play.cancel(); play = null; } head.style.transform = `translateX(${from()}px)`; };
    const start = () => { rest(); play = head.animate([{ transform: `translateX(${from()}px)` }, { transform: `translateX(${li[at].offsetLeft}px)` }], { duration: Math.max(4600, W[ids[at]].n * 1000), fill: 'forwards' }); play.onfinish = () => pick(at + 1); };
    const pick = (i, calm) => {
      i = (i + ids.length) % ids.length; const w = W[ids[i]], first = at < 0, old = im[top], neu = im[top ^= 1]; at = i;
      li.forEach((l, k) => { l.classList.toggle('on', k === i); l.firstElementChild.setAttribute('aria-current', k === i); });
      ct.forEach((c, k) => c.classList.toggle('on', k === i)); talk(ct[i]);
      mon.dataset.open = w.id; mon.setAttribute('aria-label', `شاهد «${w.t}»`); mon.style.setProperty('--a', w.c[0]);
      old.ready = null; ask(old, false); neu.on = false; neu.dataset.still = `gif/${w.id}.jpg`; neu.dataset.gif = `gif/${w.id}.gif`; neu.dataset.big = `gif/${w.id}-lg.gif`; neu.src = neu.dataset.still; neu.style.zIndex = 2; old.style.zIndex = 1;
      if (!first && !calm && moving && vis) { neu.animate({ clipPath: ['inset(0 0 0 100%)', 'inset(0)'], transform: ['scale(1.12)', 'none'] }, { duration: 900, easing: 'cubic-bezier(.65,0,.1,1)' }); old.animate({ transform: ['none', 'translateX(9%) scale(1.04)'] }, { duration: 900, easing: 'cubic-bezier(.65,0,.1,1)' }); }
      rest(); neu.ready = start; ask(neu, vis); lead(); if (vis) tint(w.id);
      if (box.scrollWidth > box.clientWidth + 4) { const a = li[i].getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: moving ? 'smooth' : 'auto' }); }
    };
    li.forEach((l, i) => l.firstElementChild.addEventListener('click', () => pick(i)));
    const wake = () => { rest(); const m = im[top]; if (vis && moving && !held) { m.on = false; if (isGif(m)) m.src = m.dataset.still; ask(m, true); } else ask(m, vis); };
    pick(0); new ResizeObserver(rest).observe(tl); onMotion.push(wake);
    new IntersectionObserver(e => { vis = e[0].isIntersecting; wake(); lead(); }, { threshold: .4 }).observe(mon);
    return { act: () => ids[at], file, wake, show: id => { const i = ids.indexOf(id); if (i >= 0 && i !== at) pick(i, true); } };
  })();

  // ---- البودكاست: الحلقة شريط واحد، المقص يمر عليه، وكل جزء يكبر ويبقى ريل
  (() => {
    const wave = $('wave'), blade = $('blade'), li = $$('li:not(.blade)', wave), n = li.length; let mode = 'reel', G = null, bag = [], cuts = 0;
    const wait = (f, t) => bag.push(setTimeout(f, t)), clear = () => { bag.forEach(clearTimeout); bag = []; blade.getAnimations().forEach(a => a.cancel()); };
    let runs = [], shift = 0;
    const measure = () => { const b = li[0], w = b.offsetWidth, h = b.offsetHeight, L = Math.min(...li.map(e => e.offsetLeft)), R = Math.max(...li.map(e => e.offsetLeft + e.offsetWidth)), far = li[n - 1].offsetTop > b.offsetTop, gap = far ? 12 : Math.min(16, (R - L) * .012), pw = far ? w * .74 : (R - L - gap * (n - 1)) / n, k = pw / w; G = { w, h, gap, pw, k, far, half: .21 * h * k, mid: (L + R) / 2, y: b.offsetTop + Math.min(h / 2, innerHeight * .3) }; G.len = pw * n + gap * (n - 1) / 2; };
    const place = () => li.forEach((e, i) => {
      const x = G.mid + G.pw * (n / 2 - i - .5) + cuts * G.gap / 2 - Math.min(i, cuts) * G.gap + shift, p = e.firstElementChild.style, r = 16 / G.k + 'px';
      p.setProperty('--x', (x - e.offsetLeft - e.offsetWidth / 2).toFixed(1) + 'px'); p.setProperty('--y', (G.y - e.offsetTop - G.h / 2 - .16 * G.h * G.k).toFixed(1) + 'px'); p.setProperty('--k', G.k.toFixed(4));
      p.setProperty('--rb', i <= cuts ? r : '0px'); p.setProperty('--ra', i === n - 1 || i < cuts ? r : '0px');
    });
    const arm = () => { clear(); runs.forEach(a => a.cancel()); runs = []; wave.classList.remove('live', 'done'); mode = 'strip'; cuts = 0; measure(); shift = G.far ? -G.pw * n / 2 + G.w * .5 : 0; li.forEach(e => e.classList.add('st')); place(); };
    const rest = () => { clear(); runs.forEach(a => a.cancel()); runs = []; mode = 'reel'; wave.classList.remove('live'); wave.classList.add('done'); li.forEach(e => e.classList.remove('st')); };
    const play = () => {
      if (mode !== 'strip') return; mode = 'cut'; void wave.offsetWidth; wave.classList.add('live');
      const D = G.far ? 2900 : 2300, t0 = 700, x1 = G.mid + G.pw * n / 2 + 4 + shift, go = G.len + 8, x2 = G.far ? x1 : x1 - go; blade.style.top = G.y - G.half - 16 + 'px'; blade.style.height = G.half * 2 + 90 * G.k + 'px';
      const bl = [[x1, 0, 0], [x1, 1, .08], [x2, 1, .92], [x2, 0, 1]].map(([x, o, f]) => ({ transform: `translateX(${x}px)`, opacity: o, offset: f })); blade.animate(bl, { duration: D, delay: t0 - 200, fill: 'both' });
      if (G.far) runs = li.map(e => e.animate([0, 0, go, go].map((x, k) => ({ transform: `translateX(${x}px)`, offset: [0, .08, .92, 1][k] })), { duration: D, delay: t0 - 200, fill: 'both' }));
      const at = i => t0 - 200 + D * (.08 + .84 * (4 + G.pw * (i + 1) + i * G.gap / 2) / go);
      for (let i = 0; i < n - 1; i++) wait(() => { cuts = i + 1; place(); blade.classList.remove('snip'); void blade.offsetWidth; blade.classList.add('snip'); }, at(i));
      const end = t0 - 200 + D + 260;
      if (G.far) wait(() => { wave.classList.remove('live'); shift += go; place(); runs.forEach(a => a.cancel()); runs = []; void wave.offsetWidth; wave.classList.add('live'); }, end - 30);
      li.forEach((e, i) => wait(() => e.classList.remove('st'), end + i * 110)); wait(rest, end + n * 110 + 1350);
    };
    const box = () => { const r = li[0].getBoundingClientRect(); return r; };
    let seen = false, near3 = false; const left = new Set($$('img', wave)); left.forEach(m => { const ok = () => { left.delete(m); if (!left.size) look(); }; if (m.complete && m.naturalWidth) left.delete(m); else { m.addEventListener('load', ok, { once: true }); m.addEventListener('error', ok, { once: true }); } }); const look = () => { const r = wave.getBoundingClientRect(); if (!near3 && r.top < innerHeight * 3) { near3 = true; $$('img', wave).forEach(m => { m.loading = 'eager'; }); } const inn = r.bottom > 0 && r.top < innerHeight; if (inn !== seen) { seen = inn; wave.classList.toggle('in', inn); } if (!moving) return; if (!inn) { if (mode !== 'strip') arm(); } else if (mode === 'strip' && !left.size && box().top + Math.min(G.h / 2, innerHeight * .3) < innerHeight * .68 && r.bottom > innerHeight * .3) play(); };
    if (moving) arm(); else rest(); addEventListener('scroll', look, { passive: true }); look();
    let ww = innerWidth; addEventListener('resize', () => { if (innerWidth === ww) return; ww = innerWidth; if (mode === 'strip') { measure(); place(); } else rest(); }); onMotion.push(() => { if (!moving) rest(); });
    addEventListener('load', () => { if (mode === 'strip') { measure(); place(); } });
  })();

  // ---- الكروت: تميل ناحية الماوس مثل قطعة إزاز، واللمعة تتبعه
  const tilt = (el, k) => {
    const lit = el.querySelector('.scr') || el; let r = null, y0 = 0;
    const set = (x, y) => { el.style.setProperty('--ry', ((x - .5) * k).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * k * .8).toFixed(2) + 'deg'); };
    const out = () => { if (r) { r = null; el.classList.remove('hot'); set(.5, .5); } };
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !moving) return; if (!r) { r = el.getBoundingClientRect(); y0 = scrollY; el.classList.add('hot'); }
      const x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top + scrollY - y0) / r.height); set(x, y); lit.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); lit.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    }, { passive: true });
    el.addEventListener('pointerleave', out); el.addEventListener('click', out);
  };
  $$('.pc .card,.trio .card').forEach(e => tilt(e, 13)); $$('.fv').forEach(e => tilt(e, 7)); tilt($('me'), 9); tilt($('mon'), 6);

  // ---- عنّي: الجملة تضيء كلمة كلمة
  const say = $('say'), bits = [...say.querySelectorAll('.w,.pill')];
  const read = () => { const r = say.getBoundingClientRect(), n = moving ? Math.round(clamp((innerHeight * .8 - r.top) / (r.height + innerHeight * .1)) * bits.length) : 1e3; bits.forEach((b, i) => b.classList.toggle('lit', i < n)); };
  onMotion.push(read);

  // ---- لوجو آخر الصفحة: يُجهّز لما نقترب منه
  let seal = null; const foot = document.querySelector('.foot'), win = $('win'), tape = $$('.strip img').slice(0, 9);
  // بدون WebGL: نفس الشريط، ولقطاته GIF عادية
  const plainSeal = () => { foot.classList.remove('poured'); seal = null; $$('.strip img').forEach(im => { im.dataset.still = im.getAttribute('src'); im.dataset.gif = `gif/${im.dataset.id}.gif`; shots.push(im); near.observe(im); }); };
  const soon = new IntersectionObserver(e => {
    if (!e[0].isIntersecting) return; soon.disconnect(); if (light) return; if (!window.Seal) return plainSeal();
    tape.forEach(im => { im.loading = 'eager'; });
    try { seal = Seal({ canvas: $('gs'), win, paths: $$('#i-logo path').map(p => p.getAttribute('d')), clips: tape.map(im => ({ img: im, gif: new URL(`gif/${im.dataset.id}.gif`, location.href).href, r: im.width / im.height })), still, quiet: light, onReady: () => foot.classList.add('poured'), onFail: plainSeal }); if (seal) seal.pause(!moving || held); } catch (err) { console.warn(err); plainSeal(); }
  }, { rootMargin: '900px 0px' }); soon.observe($('seal'));
  onMotion.push(() => seal && seal.pause(!moving || held));
  foot.addEventListener('pointermove', e => { if (seal && moving && e.pointerType === 'mouse') seal.point(e.clientX, e.clientY, true); }, { passive: true });
  foot.addEventListener('pointerleave', e => { if (seal) seal.point(e.clientX, e.clientY, false); });

  // ---- الشريط السفلي: الخانات تكبر تحت الماوس وتزيح جيرانها، والكبسولة تسيل من قسم لقسم
  const dock = $('dock'), bar = dock.querySelector('.bar'), drop = dock.querySelector('.drop'), links = $$('[data-to]', dock), folds = $$('[data-to],.ask', dock), cells = $$('a,button', dock);
  let here = '', bound = '', boundT = 0, cell = [], order = [], dockW = 1, mx = null, px = 0, hand = null; const P = { x: 0, w: 0, vx: 0, vw: 0, up: 0, set: false };
  // الجزيرة: مفتوحة في أول الصفحة، وتلمّ نفسها مع النزول. الماوس أو اللمس يفتحها
  const phone = matchMedia('(max-width:1020px)'); let small = false, wide = false, mt = 0, ot = 0;
  const size = () => { dock.classList.add('sizing'); const c = dock.className; dock.classList.remove('mini', 'open'); folds.forEach(l => { l.style.transition = 'none'; l.style.removeProperty('--lw'); }); const w = folds.map(l => l.offsetWidth + 1); folds.forEach((l, i) => l.style.setProperty('--lw', w[i] + 'px')); dock.className = c; void dock.offsetWidth; folds.forEach(l => { l.style.transition = ''; }); dock.classList.remove('sizing'); };
  const shape = () => {
    const mini = (small || phone.matches) && !wide, sheet = wide && phone.matches; if (dock.classList.contains('mini') === mini && dock.classList.contains('open') === sheet) return;
    const a = bar.getBoundingClientRect(); dock.classList.add('morph'); clearTimeout(mt); mt = setTimeout(() => dock.classList.remove('morph'), 900); mx = null; hand = null; cells.forEach((c, i) => { c.style.transform = ''; c.style.setProperty('--i', i); }); bar.style.transform = '';
    dock.classList.toggle('mini', mini); dock.classList.toggle('open', sheet); lay(); mark();
    if (sheet && moving) { const b = bar.getBoundingClientRect(); bar.animate({ transform: [`translateY(${(a.top + a.height / 2 - b.top - b.height / 2).toFixed(1)}px) scale(${(a.width / b.width).toFixed(3)},${(a.height / b.height).toFixed(3)})`, 'none'] }, { duration: 700, easing: SP }); }
  };
  const unfold = v => { clearTimeout(ot); wide = v; shape(); };
  const lay = () => { dockW = dock.offsetWidth; cell = cells.filter(el => el.offsetWidth).map(el => ({ el, l: el.offsetLeft, w: el.offsetWidth, s: 1, v: 0, x: 0 })); order = cell.map((c, i) => i).sort((a, b) => cell[a].l - cell[b].l); };
  const spot = () => cell.find(c => c.el.dataset.to && c.el.dataset.to === (hand && hand.to || bound || here));
  const dockJob = dt => {
    let calm = true, sum = 0, cut = 0; const near = hand ? 92 : 135, grow = hand ? .3 : .36;
    for (const c of cell) {
      const d = mx === null ? 1 : Math.min(1, Math.abs(mx - c.l - c.w / 2) / near), to = d < 1 ? 1 + grow * Math.cos(d * Math.PI / 2) ** 2 : 1;
      c.v += ((to - c.s) * 340 - c.v * 30) * dt; c.s += c.v * dt; if (Math.abs(to - c.s) > .0015 || Math.abs(c.v) > .015) calm = false; else { c.s = to; c.v = 0; }
    }
    for (const i of order) { const c = cell[i], e = c.w * (c.s - 1); c.x = sum + e / 2; sum += e; cut += e * clamp((px - c.l) / c.w); }
    for (const c of cell) { c.x -= cut; c.el.style.transform = sum > .05 ? `translateX(${c.x.toFixed(2)}px) scale(${c.s.toFixed(4)})` : ''; }
    bar.style.transform = sum > .05 ? `translateX(${(sum / 2 - cut).toFixed(2)}px) scale(${(1 + sum / dockW).toFixed(4)},${(1 + sum / dockW * .5).toFixed(4)})` : '';
    const c = spot(); if (!c) { P.set = false; return !calm; }
    const tx = hand ? clamp(mx, c.w / 2 + 6, dockW - c.w / 2 - 6) : c.l + c.w / 2 + c.x, tw = c.w * c.s; if (!P.set) { P.set = true; P.x = tx; P.w = tw; P.vx = P.vw = 0; }
    P.vx += ((tx - P.x) * 230 - P.vx * 25) * dt; P.x += P.vx * dt; P.vw += ((tw - P.w) * 230 - P.vw * 25) * dt; P.w += P.vw * dt; const u = hand ? 1 : 0; P.up += (u - P.up) * (1 - Math.exp(-dt * 14));
    if (Math.abs(tx - P.x) > .15 || Math.abs(P.vx) > 2 || Math.abs(tw - P.w) > .15 || Math.abs(u - P.up) > .01) calm = false; else { P.x = tx; P.w = tw; P.vx = P.vw = 0; P.up = u; }
    const st = Math.min(.32, Math.abs(P.vx) / 6200); drop.style.width = P.w.toFixed(1) + 'px';
    drop.style.transform = `translateX(${(P.x - P.w / 2).toFixed(2)}px) scale(${((1 + st) * (1 + .1 * P.up)).toFixed(4)},${((1 - st * .42) * (1 + .2 * P.up) * (1 + (c.s - 1) * .5)).toFixed(4)})`;
    return !calm;
  };
  const dockGo = () => { if (moving) run(dockJob); else { mx = null; hand = null; cell.forEach(c => { c.s = 1; c.v = 0; }); P.set = false; dockJob(0); } };
  const mark = () => { const a = links.find(l => l.dataset.to === (bound || here)); links.forEach(l => { l.classList.toggle('on', l === a); if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); dock.classList.toggle('at', !!a); dockGo(); };
  const free = () => { if (bound) { bound = ''; mark(); } };
  dock.addEventListener('click', e => { if (!dock.classList.contains('mini')) return; e.preventDefault(); e.stopImmediatePropagation(); unfold(true); }, true);
  dock.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) unfold(true); }); dock.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !phone.matches) { clearTimeout(ot); ot = setTimeout(() => unfold(false), 320); } });
  dock.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) unfold(true); }); dock.addEventListener('focusout', e => { if (!dock.contains(e.relatedTarget) && !dock.matches(':hover')) unfold(false); });
  addEventListener('pointerdown', e => { if (wide && !dock.contains(e.target)) unfold(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && wide) unfold(false); });
  dock.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; if (hand && hand.moved) { e.preventDefault(); return; } bound = a.dataset.to || 'hero'; mark(); if (phone.matches) unfold(false); clearTimeout(boundT); boundT = setTimeout(free, 900); });
  dock.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !moving || phone.matches || dock.classList.contains('morph')) return; mx = px = e.clientX - dock.getBoundingClientRect().left; run(dockJob); }, { passive: true });
  dock.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && mx !== null) { mx = null; run(dockJob); } });
  // باللمس: نسحب الكبسولة بالإصبع، والقسم الذي نتركها عليه يفتح
  const close = x => cell.filter(c => c.el.dataset.to).reduce((a, c) => Math.abs(c.l + c.w / 2 - x) < Math.abs(a.l + a.w / 2 - x) ? c : a);
  dock.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !moving || phone.matches || dock.classList.contains('mini')) return; hand = { id: e.pointerId, x: e.clientX, moved: false, to: '' }; const b = hand; setTimeout(() => { if (hand === b && !b.moved) hand = null; }, 420); });
  dock.addEventListener('pointermove', e => { if (!hand || e.pointerId !== hand.id) return; if (!hand.moved && Math.abs(e.clientX - hand.x) < 9) return; hand.moved = true; mx = px = e.clientX - dock.getBoundingClientRect().left; hand.to = close(mx).el.dataset.to; dock.classList.add('at'); run(dockJob); });
  const drop1 = e => { if (!hand || e.pointerId !== hand.id) return; const { moved, to } = hand; mx = null; if (moved) { hand = null; if (to && e.type === 'pointerup') links.find(l => l.dataset.to === to).click(); else mark(); } else setTimeout(() => { hand = null; }, 0); };
  dock.addEventListener('pointerup', drop1); dock.addEventListener('pointercancel', drop1);
  const glowOf = { full: () => 'ecu-fix', reels: () => wall.act(), ads: () => ads.act(), podcast: () => 'pod-injector', films: () => 'ecu-cartoon', about: () => 'khabta' };
  const parts = $$('main > section, .foot'), inMid = new Set();
  const mid = new IntersectionObserver(es => { es.forEach(e => inMid[e.isIntersecting ? 'add' : 'delete'](e.target)); const s = parts.filter(p => inMid.has(p)).pop(), id = s ? s.id || 'foot' : here; if (id !== here) { here = id; mark(); if (glowOf[here]) tint(glowOf[here]()); } }, { rootMargin: '-50% 0px -49.9% 0px' });
  parts.forEach(s => mid.observe(s)); new ResizeObserver(() => { lay(); P.set = false; mark(); }).observe(dock); size(); shape(); lay(); { let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; size(); shape(); lay(); mark(); }); }

  let sy = scrollY, st = 0, idle = 0;
  const onScroll = () => {
    const y = scrollY, t = performance.now(), dt = Math.max(8, t - st), p = heroP(); if (H) H.scroll(p);
    const o = clamp(1 - p * 2.4); role.style.opacity = o; cta.style.opacity = o; cta.style.visibility = o ? '' : 'hidden';
    // آخر الواجهة يذوب في إضاءة الصفحة بدون خط فاصل
    const f = y / innerHeight, end = Math.max((hero.offsetHeight - innerHeight) / innerHeight, .7); stage.style.opacity = f > end - .13 ? clamp((end - f) / .13) : ''; root.classList.toggle('lit', f > end * .7);
    dock.style.setProperty('--p', clamp(y / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4)); if ((y > innerHeight * .3) !== small) { small = !small; shape(); } if (wide && phone.matches && Math.abs(y - sy) > 3 && !bound) unfold(false);
    read(); if (bound) { clearTimeout(boundT); boundT = setTimeout(free, 170); }
    if (moving) { push += (clamp(Math.abs(y - sy) / dt / 3.2) * .85 - push) * .35; slogans.forEach(o => { if (o.vis && o.on) run(o.job); }); clearTimeout(idle); idle = setTimeout(() => { push = 0; slogans.forEach(o => { if (o.on) run(o.job); }); }, 90); }
    sy = y; st = t;
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // ---- نافذة العرض: العمل يكبر من مكانه في الصفحة، ويرجع إلى مكانه عند الإغلاق
  const lb = $('lb'), img = $('lb-img'), ring = lb.querySelector('.ring circle'), frame = $('lb-f'), pane = $('lb-w'), veil = $('lb-k'), back = $('lb-bg');
  let list = works, at = 0, auto = false, timer = 0, token = 0, spin = null, pushed = false, from = null, hid = null, leaving = false, kept = null;
  const src = w => `gif/${w.id}${innerWidth < 760 ? '' : '-lg'}.gif`;
  const stop = () => { clearTimeout(timer); if (spin) { spin.cancel(); spin = null; } };
  const tick = w => { stop(); if (!auto) return; const ms = Math.max(3500, w.n * 1000); spin = ring.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, fill: 'forwards' }); timer = setTimeout(() => go(at + 1), ms); };
  // من لقطة للقطة بدون قطع: القديمة تذوب فوق الجديدة
  const melt = u => { if (img.getAttribute('src') === u) return; if (moving) { const o = img.cloneNode(); o.removeAttribute('id'); o.alt = ''; o.className = 'was'; pane.append(o); const end = () => o.remove(); o.animate({ opacity: [1, 0] }, { duration: 480, easing: 'ease-out', fill: 'forwards' }).finished.then(end, end); } img.src = u; };
  const show = (step = 0, now = '', live = '') => {
    const w = list[at], my = ++token; let ghost = null; stop();
    if (step && moving) { ghost = frame.cloneNode(true); [ghost, ...$$('[id]', ghost)].forEach(e => e.removeAttribute('id')); Object.assign(ghost.style, { position: 'absolute', left: frame.offsetLeft + 'px', top: frame.offsetTop + 'px', width: frame.offsetWidth + 'px', height: frame.offsetHeight + 'px', margin: 0, transform: '' }); frame.after(ghost); }
    const c = document.querySelector(`[data-ct="${w.id}"]`).cloneNode(true), lab = c.querySelector('.lab'); c.removeAttribute('data-ct'); c.className = 'ct'; c.querySelector('h3 .sr').remove(); $('lb-p').replaceChildren(lab); $('lb-ct').replaceChildren(c); talk(c); lb.classList.toggle('bare', w.sec === 'reels' || w.sec === 'podcast');
    $('lb-t').textContent = w.t; $('lb-s0').textContent = w.s; $('lb-s').innerHTML = digits(w.s); $('lb-d0').textContent = w.f; $('lb-d').innerHTML = digits(w.f);
    $('lb-c0').textContent = `${at + 1} من ${list.length}`; $('lb-c1').innerHTML = `<span class="nu">${digits(at + 1)}</span><i></i><span class="nu">${digits(list.length)}</span>`;
    frame.style.setProperty('--ar', w.r); frame.style.setProperty('--mw', (w.r > 1 ? 1120 : w.r > .7 ? 720 : 540) + 'px'); frame.style.setProperty('--a', w.c[0]);
    const small = `gif/${w.id}.gif`, big = src(w), born = performance.now(); let done = false; $$('.was', pane).forEach(o => o.remove());
    img.alt = `لقطة متحركة من «${w.t}»`; back.src = `gif/${w.id}.jpg`; if (!live) img.src = back.getAttribute('src');
    if (ghost) {
      const d = Math.sign(step); frame.style.transform = ''; back.animate({ opacity: [0, .34] }, { duration: 900, easing: 'ease-out' });
      ghost.animate({ transform: [now || 'none', `translateX(${d * 44}%) scale(.84)`], opacity: [1, 0] }, { duration: 480, easing: OUT, fill: 'forwards' }).finished.then(() => ghost.remove(), () => ghost.remove());
      frame.animate({ transform: [`translateX(${-d * 62}%) scale(.84)`, 'none'], opacity: [0, 1] }, { duration: 780, easing: SP });
    }
    const pre = new Image(), end = ok => { if (my !== token || !lb.open) return; const early = live && live !== big && moving ? 900 - (performance.now() - born) : 0; if (early > 0) { setTimeout(() => end(ok), early + 5); return; } done = true; if (ok) { have.add(big); if (!live && performance.now() - born < 180) img.src = big; else melt(big); } tick(w); if (ok && list.length > 1) new Image().src = src(list[(at + 1) % list.length]); };
    pre.onload = () => end(true); pre.onerror = () => end(false); pre.src = big;
    // النسخة الصغيرة جاهزة؟ تتحرك فوراً لحد ما الكبيرة توصل
    if (!live && small !== big && have.has(small) && !have.has(big)) { const q = new Image(); q.onload = () => { if (my === token && lb.open && !done) melt(small); }; q.src = small; }
    history.replaceState(null, '', '#v-' + w.id);
  };
  const go = (i, now) => { if (leaving) return; const step = i - at; at = (i + list.length) % list.length; show(step, now); };
  const setAuto = on => { auto = on; $('lb-auto').setAttribute('aria-pressed', on); $('lb-auto').setAttribute('aria-label', on ? 'إيقاف التشغيل المتتابع' : 'تشغيل متتابع'); };
  const hold = on => { held = on; if (on && early && early.src !== src(list[at])) { cut(early.p); early = null; } if (!on && kept) { kept.keep = false; kept = null; } shots.forEach(sync); ads.wake(); cinema.roll(); if (H) H.pause(on || !moving); if (seal) seal.pause(on || !moving); };

  const box = el => el.querySelector('.scr') || el;
  const seen = el => { const r = el.getBoundingClientRect(), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); return r.width > 0 && w > r.width * .3 && h > r.height * .3; };
  const hide = el => { if (hid) hid.style.opacity = ''; hid = el; if (el) el.style.opacity = 0; };
  const zoom = (el, home, now) => {
    const b = box(el), a = b.getBoundingClientRect(), z = frame.getBoundingClientRect(), r = Math.min(parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0, a.width / 2, a.height / 2), R = parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0;
    const s = Math.max(a.width / z.width, a.height / z.height), ix = Math.max(0, (z.width - a.width / s) / 2).toFixed(1), iy = Math.max(0, (z.height - a.height / s) / 2).toFixed(1);
    const far = `translate(${(a.left + a.width / 2 - z.left - z.width / 2).toFixed(1)}px,${(a.top + a.height / 2 - z.top - z.height / 2).toFixed(1)}px) scale(${s.toFixed(4)})`, c0 = `inset(${iy}px ${ix}px round ${(r / s).toFixed(1)}px)`, c1 = `inset(0px 0px round ${R}px)`;
    const o = { duration: home ? 620 : 820, easing: SP, fill: home ? 'forwards' : 'none' };
    pane.animate({ clipPath: home ? [c1, c0] : [c0, c1] }, o); return frame.animate({ transform: home ? [now || 'none', far] : [far, 'none'] }, o);
  };
  // المكان الذي يرجع إليه العمل الحالي في الصفحة
  const seat = () => { if (from && from.dataset.play) return seen(from) ? from : null; const w = list[at]; if (w.sec === 'reels') wall.jump(w.id); if (w.sec === 'ads') ads.show(w.id); return $$(`[data-open="${w.id}"]`).find(e => seen(box(e))) || null; };
  const open = (l, i, on, el) => {
    list = l; at = i; setAuto(on); if (lb.open) return show(); from = el || null; leaving = false;
    // اللقطة الشغالة في الصفحة تكمل من نفس الكادر وهي تكبر
    const w = l[i]; kept = el ? $$('img', el).find(m => isGif(m) && [`gif/${w.id}.gif`, src(w)].includes(m.getAttribute('src'))) || null : null; const live = kept ? kept.getAttribute('src') : ''; if (kept) { kept.keep = true; img.src = live; }
    // فتح النافذة يضيف خطوة في السجل، فزر الرجوع في الموبايل يغلقها بدل أن يخرج من الموقع
    hold(true); root.classList.add('lock'); lb.classList.remove('shut'); lb.showModal(); const h = '#v-' + l[i].id; if (location.hash !== h) { history.pushState(null, '', h); pushed = true; }
    show(0, '', live); if (!moving) return; veil.animate({ opacity: [0, 1] }, { duration: 460, easing: 'ease-out' });
    if (el && seen(box(el))) { hide(box(el)); frame.classList.add('fly'); zoom(el); setTimeout(() => { if (!leaving) frame.classList.remove('fly'); }, 480); } else frame.animate({ opacity: [0, 1], transform: ['scale(.88)', 'none'] }, { duration: 820, easing: SP });
  };
  const shut = now => {
    if (!lb.open || leaving) return; leaving = true; token++; stop(); if (!moving) return lb.close();
    lb.classList.add('shut'); root.classList.remove('lock'); hold(false); frame.style.transform = ''; const el = seat(); hide(el && box(el)); frame.classList.add('fly');
    const o = getComputedStyle(veil).opacity; veil.getAnimations().forEach(a => a.cancel()); veil.style.opacity = ''; veil.animate({ opacity: [o, 0] }, { duration: 420, easing: 'ease-in-out', fill: 'forwards' });
    const a = el ? zoom(el, true, now) : frame.animate({ transform: [now || 'none', (now || '') + ' translateY(9vh) scale(.84)'], opacity: [1, 0] }, { duration: 360, easing: 'ease-in', fill: 'forwards' }), end = () => { if (lb.open) lb.close(); }; if (el) { setTimeout(() => { if (leaving) hide(null); }, 425); frame.animate({ opacity: [1, 0] }, { duration: 190, delay: 430, fill: 'both' }); }
    a.finished.then(end, end);
  };
  const group = s => s === 'all' ? works : works.filter(w => w.sec === s);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'), all = e.target.closest('[data-play]');
    if (all) return open(group(all.dataset.play), 0, true, all);
    if (!b || wall.tap(b)) return;
    const w = W[b.dataset.open], l = group(w.sec); open(l, l.indexOf(w), false, b);
  });
  $('lb-next').addEventListener('click', () => go(at + 1)); $('lb-prev').addEventListener('click', () => go(at - 1)); $('lb-x').addEventListener('click', () => shut());
  $('lb-auto').addEventListener('click', () => { setAuto(!auto); tick(list[at]); });
  lb.addEventListener('click', e => { if (e.target === lb || e.target === veil || e.target === back) shut(); });
  lb.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  lb.addEventListener('close', () => {
    token++; stop(); requestAnimationFrame(() => requestAnimationFrame(() => { if (!lb.open) { img.removeAttribute('src'); back.removeAttribute('src'); } })); root.classList.remove('lock'); if (held) hold(false);
    $$('.lb-f:not(#lb-f)', lb).forEach(g => g.remove()); [frame, pane, veil].forEach(n => { n.getAnimations().forEach(a => a.cancel()); n.style.opacity = n.style.transform = ''; }); frame.classList.remove('fly'); hide(null); leaving = false;
    const w = list[at]; if (w.sec === 'reels') wall.jump(w.id); if (!from) document.querySelector('.cta').focus({ preventScroll: true });
    if (pushed) { pushed = false; history.back(); } else if (location.hash.startsWith('#v-')) history.replaceState(null, '', location.pathname + location.search);
  });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(at + 1); else if (e.key === 'ArrowRight') go(at - 1); });
  // باللمس: الصورة تمشي مع الإصبع. يمين وشمال للتنقل، وسحبة لتحت ترجعها لمكانها في الصفحة
  let hold1 = null; const soft = v => v / (1 + Math.abs(v) / 90);
  lb.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || leaving || hold1 || e.target.closest('.lb-n,.lb-x')) return; hold1 = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dir: '', on: frame.contains(e.target), now: '' }; });
  lb.addEventListener('pointermove', e => {
    const g = hold1; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.dir) { if (Math.hypot(dx, dy) < 9) return; g.dir = Math.abs(dx) > Math.abs(dy) ? 'x' : g.on ? 'y' : '-'; if (g.dir !== '-') stop(); }
    if (g.dir === 'x') g.now = `translateX(${dx}px) scale(${(1 - Math.min(.05, Math.abs(dx) / 4000)).toFixed(4)})`;
    else if (g.dir === 'y') { const d = dy > 0 ? dy : soft(dy); g.now = `translate(${(dx * .7).toFixed(1)}px,${d.toFixed(1)}px) scale(${(1 - clamp(d / 1000, 0, .42)).toFixed(4)})`; if (moving) veil.style.opacity = (1 - clamp(d / 620, 0, .72)).toFixed(3); lb.classList.toggle('shut', d > 46); }
    if (moving && g.now) frame.style.transform = g.now;
  });
  const let1 = e => {
    const g = hold1; if (!g || e.pointerId !== g.id) return; hold1 = null; if (!g.now) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t), quick = e.type === 'pointerup';
    if (quick && g.dir === 'x' && (Math.abs(dx) > 70 || Math.abs(dx) / dt > .45)) return go(at + (dx > 0 ? 1 : -1), g.now);
    if (quick && g.dir === 'y' && (dy > 120 || (dy > 30 && dy / dt > .55))) return shut(g.now);
    frame.style.transform = ''; veil.style.opacity = ''; lb.classList.remove('shut'); if (moving) frame.animate({ transform: [g.now, 'none'] }, { duration: 700, easing: SP }); tick(list[at]);
  };
  lb.addEventListener('pointerup', let1); lb.addEventListener('pointercancel', let1);
  // رابط مباشر لعمل واحد: ‎#v-khabta
  const fromHash = () => { const m = location.hash.match(/^#v-([\w-]+)$/), w = m && W[m[1]]; if (w) { const l = group(w.sec); open(l, l.indexOf(w), false); } return !!w; };
  addEventListener('popstate', () => { if (!fromHash() && lb.open) { pushed = false; shut(); } });

  // ---- تواصل: كرة ضوء فيها اللوجو تطلع في مكانها من تحت، والنغمة تشتغل، وحواف الشاشة تنوّر
  const call = $('call');
  if (call && window.Call && call.showModal) {
    const orb = $('orb'), dim = $('ck'), glow = Call.glow($('edge')), ball = Call.ball($('ball')); let src0 = null, back1 = false, bye = false; call.classList.toggle('plain', !glow.ok); orb.classList.toggle('dull', !ball.ok);
    const beat = () => { glow.beat(); ball.beat(); if (moving) orb.animate({ scale: [1, 1.045, 1] }, { duration: 1200, easing: 'cubic-bezier(.45,0,.25,1)' }); if (moving) orb.querySelectorAll('.dg').forEach(e => e.animate({ filter: [getComputedStyle(e).filter, getComputedStyle(e).filter + ' brightness(1.7)', getComputedStyle(e).filter] }, { duration: 1400, easing: 'ease-out' })); };
    const enter = b => {
      if (call.open) return; src0 = b; bye = false; Call.chime(true); call.classList.toggle('fin', !b); hold(true); const gap = innerWidth - document.body.offsetWidth; root.classList.add('lock', 'asking'); if (gap > 0) { root.style.setProperty('--gap', gap + 'px'); root.classList.add('full'); } call.classList.remove('shut'); call.showModal(); history.pushState(null, '', '#contact'); back1 = true; orb.focus({ preventScroll: true }); glow.on(!moving); ball.on(!moving);
      if (!moving) return; dim.animate({ opacity: [0, 1] }, { duration: 520, easing: 'ease-out' });
      orb.animate({ transform: ['translateY(38%) scale(.4)', 'none'], filter: ['blur(16px)', 'blur(0)'] }, { duration: 1150, easing: SP }); orb.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' });
    };
    const leave = () => { if (!call.open || bye) return; bye = true; root.classList.remove('asking'); Call.chime(false); glow.off(); const end = () => { if (call.open) call.close(); }; if (!moving) return end(); call.classList.add('shut'); dim.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease-in-out', fill: 'forwards' }).finished.then(end, end); orb.animate({ transform: ['none', 'translateY(26%) scale(.55)'], filter: ['blur(0)', 'blur(14px)'], opacity: [1, 0] }, { duration: 340, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }); };
    call.addEventListener('close', () => { root.classList.remove('full', 'asking'); glow.off(); ball.off(); [dim, orb].forEach(e => e.getAnimations().forEach(a => a.cancel())); call.classList.remove('shut'); root.classList.remove('lock'); hold(false); bye = false; if (src0) src0.focus({ preventScroll: true }); if (back1) { back1 = false; history.back(); } });
    call.addEventListener('cancel', e => { e.preventDefault(); leave(); }); call.addEventListener('click', e => { if (!e.target.closest('a,button')) leave(); }); $('cx').addEventListener('click', leave);
    orb.addEventListener('click', () => { Call.chime(true); beat(); });
    // آخر الصفحة: التواصل يطلع لوحده مرة، ويستنى الزائر يبعد عن الآخر قبل ما يطلع تاني. والسحب لفوق يقفله
    let armed = false, y0 = null; const ends = () => { const left = root.scrollHeight - innerHeight - scrollY; if (left > innerHeight * .5) armed = true; else if (left < 24 && armed && !call.open && !document.querySelector('dialog[open]')) { armed = false; enter(null); } };
    addEventListener('scroll', ends, { passive: true });
    const up = () => { if (call.open && !src0) leave(); };
    call.addEventListener('wheel', e => { if (e.deltaY < -4) up(); }, { passive: true });
    call.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true }); call.addEventListener('touchmove', e => { if (y0 !== null && e.touches[0].clientY - y0 > 56) { y0 = null; up(); } }, { passive: true });
    call.addEventListener('keydown', e => { if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) up(); });
    addEventListener('popstate', () => { if (call.open) { back1 = false; leave(); } });
    $$('[data-ask]').forEach(a => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (dock.contains(a)) unfold(false); enter(a); }));
  }

  // ---- لمسة iOS: الإزاز ينتفخ تحت الإصبع، ويتمدد ناحيته، ثم يرجع مكانه
  let pressed = null; const give = v => v / (1 + Math.abs(v) / 24);
  const spotOn = (el, e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--px', (e.clientX - r.left).toFixed(0) + 'px'); el.style.setProperty('--py', (e.clientY - r.top).toFixed(0) + 'px'); };
  $$('.cta,.pbtn,.vp,.rb.gl,.lb-n,.soc a,.orb,.ways a').forEach(el => {
    el.classList.add('t'); const k = el.classList.contains('lb-n') ? 1.025 : 1.07;
    el.addEventListener('pointermove', e => { if (!pressed) spotOn(el, e); }, { passive: true });
    el.addEventListener('pointerdown', e => { if (e.button || !moving) return; spotOn(el, e); pressed = { el, k, x: e.clientX, y: e.clientY }; el.classList.add('down'); el.style.scale = k; });
  });
  addEventListener('pointermove', e => { if (!pressed) return; const { el, k, x, y } = pressed, dx = give(e.clientX - x), dy = give(e.clientY - y); el.style.translate = `${(dx * .55).toFixed(1)}px ${(dy * .55).toFixed(1)}px`; el.style.scale = `${(k + Math.abs(dx) * .0045 - Math.abs(dy) * .002).toFixed(4)} ${(k + Math.abs(dy) * .0045 - Math.abs(dx) * .002).toFixed(4)}`; }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!pressed) return; const { el } = pressed; pressed = null; el.classList.remove('down'); el.style.scale = el.style.translate = ''; });

  // ---- الزجاج
  if (window.Glass) {
    const split = matchMedia('(hover:none)').matches ? 0 : .07;
    Glass.add(bar, { bevel: 30, power: 48, blur: 2.6, dim: .62, split });
    Glass.add($('lens'), { bevel: 46, power: 62, blur: 0, split: 0, light: 1 });
    
    if (call) new MutationObserver(() => { if (call.open && !call.done) { call.done = true; Glass.add($('orb'), { bevel: 58, power: 74, blur: .6, split, dim: 1.35 }); $$('.ways a').forEach(a => Glass.add(a, { bevel: 26, power: 32, blur: 1.6, dim: .7, split })); } }).observe(call, { attributes: true, attributeFilter: ['open'] });
    Glass.add($('head').firstElementChild, { bevel: 15, power: 16, blur: 0, light: 1, split });
    for (const id of ['w-prev', 'w-next']) Glass.add($(id), { bevel: 29, power: 38, blur: 1, dim: .8, split });
    new MutationObserver(() => { if (lb.open && !lb.done) { lb.done = true; Glass.add(lb.querySelector('.lb-n'), { bevel: 32, power: 44, blur: 2.6, dim: .66, split }); Glass.add($('lb-x'), { bevel: 24, power: 30, blur: 1.4 }); } }).observe(lb, { attributes: true, attributeFilter: ['open'] });
  }
  setMotion(moving); fromHash();
})();

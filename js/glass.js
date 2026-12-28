// ليكويد جلاس: خريطة إزاحة بحجم كل عنصر تكسر ما خلفه عند الحواف مع تفريق بسيط للألوان.
// متصفحات Chromium وحدها تقبل فلتر SVG خلف العنصر. في غيرها يبقى الزجاج الضبابي واللمعة من ملف الـ CSS.
window.Glass = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', ua = navigator.userAgent;
  const real = !!window.chrome && !/Firefox|FxiOS|CriOS|EdgiOS|OPiOS/.test(ua) && CSS.supports('backdrop-filter', 'url(#a)');
  const box = document.createElementNS(NS, 'svg'), items = []; let id = 0;
  box.setAttribute('width', 0); box.setAttribute('height', 0); box.setAttribute('aria-hidden', 'true'); box.style.position = 'absolute';
  if (real) document.body.append(box);

  // إزاحة الشعاع حسب البعد عن الحافة: سطح محدب ومعامل انكسار 1.5
  const N = 128, bend = new Float32Array(N + 1);
  { const H = x => (1 - (1 - Math.min(1, Math.max(0, x))) ** 4) ** .25; let m = 0;
    for (let i = 0; i <= N; i++) { const t = Math.max(.004, i / N), s = (H(t + .002) - H(t - .002)) / .004, a = Math.atan(s), r = Math.asin(Math.sin(a) / 1.5); bend[i] = Math.tan(a - r) * (H(t) + .7); m = Math.max(m, bend[i]); }
    for (let i = 0; i <= N; i++) bend[i] /= m; }

  const map = (w, h, r, b) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), p = im.data, hx = w / 2, hy = h / 2;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const px = x + .5 - hx, py = y + .5 - hy, qx = Math.abs(px) - hx + r, qy = Math.abs(py) - hy + r;
      let nx = 0, ny = 0, d;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; d = r - l; nx = qx / l; ny = qy / l; } else if (qx > qy) { d = r - qx; nx = 1; } else { d = r - qy; ny = 1; }
      const m = d < 0 ? 1 : d < b ? bend[Math.round(d / b * N)] : 0;
      p[k] = 127.5 - Math.sign(px) * nx * m * 127.5; p[k + 1] = 127.5 - Math.sign(py) * ny * m * 127.5; p[k + 2] = 127; p[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c.toDataURL();
  };

  const make = o => {
    const { el, bevel, power, blur, split, light, dim } = o, w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || (w === o.w && h === o.h)) return;
    o.w = w; o.h = h; const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), b = Math.min(bevel, w / 2, h / 2), s = power * 2;
    const f = document.createElementNS(NS, 'filter'), name = 'lg' + (++id), at = `x="0" y="0" width="${w}" height="${h}"`;
    for (const [k, v] of Object.entries({ id: name, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    const src = blur ? 's' : 'SourceGraphic', dm = (k, res) => `<feDisplacementMap in="${src}" in2="m" scale="${(s * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="${res}"/>`, one = (c, i, o2) => `<feColorMatrix in="${i}" values="${[0, 1, 2].map(k => [0, 1, 2].map(j => +(j === k && k === c)).join(' ') + ' 0 0').join(' ')} 0 0 0 1 0" result="${o2}"/>`;
    f.innerHTML = `<feImage href="${map(w, h, r, b)}" ${at} preserveAspectRatio="none" result="m"/>` + (blur ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="s"/>` : '') +
      (split ? dm(1, 'r0') + one(0, 'r0', 'r') + dm(1 - split, 'g0') + one(1, 'g0', 'g') + dm(1 - split * 2, 'b0') + one(2, 'b0', 'b') + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="z"/>' : dm(1, 'z')) +
      // العدسة الكبيرة: خريطة واحدة بدون إضافات، لأن مساحتها هي التي تحدد سرعة الصفحة كلها
      (light ? '' : '<feColorMatrix in="z" type="saturate" values="1.5" result="c"/>') + (dim ? `<feComponentTransfer in="c">${['R', 'G', 'B'].map(k => `<feFunc${k} type="linear" slope="${dim}"/>`).join('')}</feComponentTransfer>` : '');
    box.append(f); el.style.backdropFilter = `url(#${name})`; el.classList.add('real');
    if (o.f) o.f.remove(); o.f = f;
  };
  let t = 0;
  const ro = real && new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => items.forEach(make), 90); });

  // الضوء على الحافة يتبع المؤشر، ومع اللمس يتبع السكرول
  const rims = [...document.querySelectorAll('.gl')]; let want = false;
  let lx = innerWidth * .2, ly = 0; const turn = (x, y) => { lx = x; ly = y; if (want) return; want = true; requestAnimationFrame(() => { want = false; for (const e of rims) { const r = e.getBoundingClientRect(); if (!r.width || r.bottom < -80 || r.top > innerHeight + 80) continue; const a = Math.atan2(lx - r.x - r.width / 2, r.y + r.height / 2 - ly) * 180 / Math.PI, o = e.la || 0; e.la = o + ((a - o) % 360 + 540) % 360 - 180; e.style.setProperty('--la', e.la.toFixed(0) + 'deg'); } }); };
  if (matchMedia('(hover:hover)').matches) { addEventListener('pointermove', e => turn(e.clientX, e.clientY), { passive: true }); addEventListener('scroll', () => turn(lx, ly), { passive: true }); }
  else addEventListener('scroll', () => turn(innerWidth * (.5 + .5 * Math.sin(scrollY / 420)), innerHeight * .1), { passive: true });
  turn(innerWidth * .2, 0);

  return {
    real,
    add(el, o = {}) { if (!real || !el) return; const it = { el, bevel: 22, power: 26, blur: 1.6, split: .07, ...o }; items.push(it); make(it); ro.observe(el); },
  };
})();

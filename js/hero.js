// الاسم الزجاجي في الواجهة: الحروف تتحول إلى سطح سائل، والضوء ينكسر خلالها على الصورة الحقيقية خلفها.
// لو المتصفح لا يدعم WebGL2 يظهر الاسم المرسوم العادي بدلاً منه.
// ---- يعمل في Worker: من صورة الحروف إلى خريطة مسافات ناعمة الأركان. يستعمله الاسم هنا ولوجو آخر الصفحة
window.Field = () => {
  const INF = 1e20;
  const pass = (g, off, st, n, f, v, z) => {
    v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = g[off];
    for (let q = 1, k = 0, s = 0; q < n; q++) {
      f[q] = g[off + q * st]; const q2 = q * q;
      do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k], d = q - r; g[off + q * st] = f[r] + d * d; }
  };
  const edt = (g, w, h) => {
    const m = Math.max(w, h), f = new Float64Array(m), v = new Uint32Array(m), z = new Float64Array(m + 1);
    for (let x = 0; x < w; x++) pass(g, x, w, h, f, v, z);
    for (let y = 0; y < h; y++) pass(g, y * w, 1, w, f, v, z);
  };
  const box = (a, b, w, h, r) => {
    const k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) { let s = 0; const i = y * w; for (let x = -r; x <= r; x++) s += a[i + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[i + x] = s * k; s += a[i + Math.min(w - 1, x + r + 1)] - a[i + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[x + w * Math.min(h - 1, Math.max(0, y))]; for (let y = 0; y < h; y++) { a[x + y * w] = s * k; s += b[x + w * Math.min(h - 1, y + r + 1)] - b[x + w * Math.max(0, y - r)]; } }
  };
  const soft = (a, w, h, r) => { const m = new Float32Array(a.length), t = new Float32Array(a.length); for (let i = 0; i < m.length; i++) m[i] = a[i] / 255; for (let k = 0; k < 3; k++) box(m, t, w, h, r); return m; };
  onmessage = e => {
    const { strips, W, H, q, sm } = e.data, out = new Float32Array(W * H * 4);
    for (const s of strips) {
      const { w, h, a, row } = s, n = w * h, A = new Float64Array(n), B = new Float64Array(n);
      // درجتان من التنعيم: واسعة لمرحلة التجمّع، وضيقة للشكل النهائي بأركان مستديرة مثل السائل
      const near = soft(a, w, h, Math.round(q * .036)), far = soft(a, w, h, Math.round(q * .072));
      for (let i = 0; i < n; i++) {
        const c = a[i] / 255, d = .5 - c;
        A[i] = c >= 1 ? 0 : c <= 0 ? INF : Math.max(0, d) ** 2; B[i] = c >= 1 ? INF : c <= 0 ? 0 : Math.max(0, -d) ** 2;
      }
      edt(A, w, h); edt(B, w, h);
      // نسخة ناعمة من المسافة: الحواف المائلة تلمع بخط متصل بدون درجات
      const D = new Float32Array(n); for (let i = 0; i < n; i++) D[i] = (Math.sqrt(B[i]) - Math.sqrt(A[i])) / q;
      const E = sm ? D.slice() : D; if (sm) { const t = new Float32Array(n); for (let k = 0; k < 3; k++) box(E, t, w, h, sm); }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, k = ((y + row) * W + x) * 4; out[k] = D[i]; out[k + 1] = far[i]; out[k + 2] = near[i]; out[k + 3] = E[i]; }
    }
    postMessage(out, [out.buffer]);
  };
};

window.Hero = o => {
  'use strict';
  const { canvas, photo, host, lines, still, onReady, onFail } = o;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { onFail(); return null; }

  const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
precision highp float;precision highp sampler2D;
out vec4 O;
uniform sampler2D uP,uF;
uniform vec2 uR,uFs;               // مقاس الشاشة، ومقاس خريطة الحروف
uniform vec4 uC;                   // مكان الصورة: x,y,w,h
uniform float uT,uE,uM,uTh,uD,uV;  // الوقت، حجم الحرف، التشكّل، العتبة، التعتيم، الظهور
uniform vec3 uX;                   // المؤشر: x,y,القوة
uniform vec2 uG;                   // مكان الضوء
uniform float uS;                  // شريط الضوء المتحرك
uniform int uN;
uniform vec4 uL[2],uK[2],uB[2];    // السطر: x,y   الكشيدة: مركز,نصف,زيادة   الخريطة: x0,y0,عرض,ارتفاع (em)
uniform vec2 uA[2];                // دقة الخريطة، ورقم صف السطر فيها
const vec3 INK=vec3(.0235,.0157,.0118);

float warp(float x,float a,float s){float A=a+s*.5,X=abs(x);if(X>=A)return x-sign(x)*(A-a);float r=min(A/a,4.9),k=(5.-r)/4.,t=X/A;return sign(x)*a*t*(k+(1.-k)*t*t*t*t);}
vec2 one(int i,vec2 p){vec2 q=(p-uL[i].xy)/uE;q.x=uK[i].x+warp(q.x,uK[i].y,uK[i].z);
  vec2 c=clamp(q,uB[i].xy+.012,uB[i].xy+uB[i].zw-.012);float e=length(q-c);
  vec3 t=texture(uF,(vec2(0.,uA[i].y)+(c-uB[i].xy)*uA[i].x)/uFs).rgb;t.gb*=exp(-e*20.);
  return vec2(mix((t.g-uTh)*.19,(t.b-.40)*.093,uM),t.r-e);}
vec2 pull(vec2 p){vec2 d=p-uX.xy;float R=uE*.9;p-=d*uX.z*exp(-dot(d,d)/(R*R));
  return p+uE*.008*vec2(sin(p.y/uE*5.+uT*1.3),cos(p.x/uE*3.1-uT*1.1));}
// x: داخل السائل، y: المسافة الحقيقية للظل
vec3 fl3(vec2 p){p=pull(p);vec2 a=one(0,p);float k=0.;if(uN>1){vec2 b=one(1,p);k=step(a.x,b.x);a=max(a,b);}return vec3(a,k);}
// سطح الزجاج: وسط شبه مستوٍ وحواف مستديرة مثل العدسة
float hgt(float s){const float R=.054;float x=1.-clamp(s,0.,R)/R;return R*sqrt(1.-x*x);}
vec3 pho(vec2 p,float l){return textureLod(uP,(p-uC.xy)/uC.zw,l).rgb;}
// تعتيم أسفل الصورة وأطرافها حتى تذوب في لون الصفحة
float shade(vec2 p){vec2 v=p/uR,u=(p-uC.xy)/uC.zw;float tall=step(uR.x,uR.y),k=smoothstep(mix(.40,.47,tall),mix(.745,.70,tall),v.y)*mix(.96,1.,tall);
  k=max(k,smoothstep(.30,.0,min(v.x,1.-v.x))*.55*smoothstep(1.,1.6,uR.x/uR.y));k=max(k,smoothstep(.09,.0,min(u.x,1.-u.x)));k=max(k,smoothstep(.93,1.,u.y));return max(k,smoothstep(.16,.0,v.y)*.5);}
// فضة سائلة: أبيض لامع فوق، ورمادي بارد في النص، وعمق فولاذي تحت
vec3 silver(float v){v=clamp(v,0.,1.);vec3 a=mix(vec3(1.),vec3(.86,.878,.905),smoothstep(0.,.34,v));a=mix(a,vec3(.53,.555,.60),smoothstep(.28,.66,v));return mix(a,vec3(.27,.295,.34),smoothstep(.62,1.,v));}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}

void main(){
  vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);
  float sd=shade(p),aa=1.1/uE,e=max(1.,uE*.020);sd=clamp(sd+uD*(1.-sd),0.,1.);vec3 bg=mix(pho(p,0.),INK,sd);
  // النقطة نفسها، ثم ظلها، ثم أربع نقاط حولها لاتجاه السطح: في لفّة واحدة حتى يتجهز البرنامج أسرع
  vec3 fl=vec3(0.);vec2 far=vec2(0.);vec4 nb=vec4(0.);
  for(int i=0;i<6;i++){vec4 m=vec4(equal(ivec4(i),ivec4(2,3,4,5)));vec3 s=fl3(p+vec2(m.y-m.x,m.w-m.z)*e-(i==1?vec2(.015,.085)*uE:vec2(0.)));if(i==0)fl=s;else if(i==1){far=s.xy;if(fl.x<-aa)break;}else nb+=m*s.x;}
  float f=fl.x,cov=smoothstep(-aa,aa,f);bg*=1.-.58*smoothstep(-.24,.10,far.y)*uV*smoothstep(.0,.6,uM);
  vec3 col=bg;
  if(cov>0.){
    float z=uE*1.5,h=hgt(f)*z;
    vec2 g=vec2(hgt(nb.x)-hgt(nb.y),hgt(nb.z)-hgt(nb.w))*z/(2.*e);
    vec3 n=normalize(vec3(g,1.));
    float rim=1.-n.z,dep=h+uE*.62;
    // انكسار الضوء مع تفريق الألوان عند الحواف
    vec3 acc=vec3(0.),w=vec3(0.);float j=hash(p)*.9;
    for(int i=0;i<6;i++){float t=(float(i)+j)/6.;vec3 k=max(vec3(0.),1.-abs(vec3(t)-vec3(.12,.5,.88))/.42);
      vec3 r=refract(vec3(0.,0.,-1.),n,1./mix(1.30,1.62,t));vec2 q=p+r.xy/max(-r.z,.25)*dep;
      acc+=k*mix(pho(q,1.4),INK,.35*sd);w+=k;}
    vec3 back=acc/w,room=textureLod(uP,vec2(.47,.50)+(p/uR-.5)*vec2(.62,0.)+n.xy*vec2(.20,.26),4.8).rgb;
    float li=uL[0].y;if(uN>1&&fl.z>.5)li=uL[1].y;
    vec2 d=normalize(n.xy+1e-5);float lit=dot(n.xy,normalize(vec2(-.42,-1.)));vec3 g0=silver((p.y-li)/uE+.70);
    // الاستوديو الذي ينعكس على السطح: لوح إضاءة فوق، وشريط يتحرك ببطء، وأرضية زرقاء من ضوء الصورة
    vec3 V=normalize(vec3((p-uR*vec2(.5,.62))/uR.x*vec2(1.15,.5),1.)),r=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),3.),y=-r.y;
    vec3 ev=vec3(1.)*smoothstep(.40,.62,y)*smoothstep(1.02,.82,y)*1.35+vec3(.97,.985,1.)*(smoothstep(.14,.05,abs(r.x-uS))+.45*smoothstep(.05,.02,abs(r.x-uS+.26)))*smoothstep(-.6,-.1,y)*1.2+vec3(.34,.48,.80)*smoothstep(-.25,-.75,y)*.55+vec3(.03,.034,.042);
    // جسم الفضة: ما خلفه يظهر من وسطه بلون هادي، والمعدن يتركز ناحية الحواف
    float q1=lum(back*2.3+room*.8);
    vec3 steel=mix(vec3(.30,.32,.355),vec3(.62,.645,.69),smoothstep(0.,2.0,q1))+mix(vec3(lum(back)),back,.30)*.16;
    vec3 body=mix(steel,g0,.26+smoothstep(.02,.55,rim)*.62)+vec3(.86,.91,1.)*pow(max(-lit,0.),1.3)*.44;body*=mix(1.34,.70,clamp((p.y-li)/uE+.70,0.,1.));
    vec3 c=body*(1.-fr*.6)+ev*(.20+.78*fr);
    vec3 L=normalize(vec3((uG-p)/uE,1.1)),H1=normalize(L+vec3(0.,0.,1.));
    c+=vec3(1.)*pow(max(dot(n,H1),0.),90.)*exp(-dot(uG-p,uG-p)/(uE*uE*5.));
    float up=dot(d,normalize(vec2(-.45,-1.))),line=exp(-max(f,0.)*uE/(.5+uE*.0062));
    c+=vec3(.97,.985,1.)*line*(.26+.9*pow(max(up,0.),1.5)+.52*pow(max(-up,0.),2.2));
    c=c/(1.+max(vec3(0.),c-.86)*.48);
    col=mix(bg,c,cov*uV);
  }
  col+=(hash(p+uT)-.5)/190.;
  O=vec4(col,1.);
}`;

  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  const par = gl.getExtension('KHR_parallel_shader_compile'), U = {}; let ready = false, here = false;

  const mk = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); };
  const setup = () => {
    if (!here) return;
    // الانتظار بدون تجميد الصفحة حتى ينتهي الكارت من تجهيز البرنامج
    if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR) && !gl.isContextLost()) { setTimeout(setup, 30); return; }
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr)); onFail(); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uP', 'uF', 'uR', 'uFs', 'uC', 'uT', 'uE', 'uM', 'uTh', 'uD', 'uV', 'uX', 'uG', 'uS', 'uN', 'uL', 'uK', 'uB', 'uA']) U[n] = gl.getUniformLocation(pr, n);
    mk(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    mk(1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(U.uP, 0); gl.uniform1i(U.uF, 1);
    ready = true; if (L) upload();
  };

  const worker = new Worker(URL.createObjectURL(new Blob(['(' + window.Field + ')()'], { type: 'text/javascript' })));
  const M = .26, cache = {}; let L = null, mode = '', wait = '';
  // يرسم سطور الاسم في صورة ثم يرسلها للحساب
  const build = m => {
    if (cache[m]) { mode = m; L = cache[m]; upload(); return; }
    if (wait === m) return; wait = m;
    const q = m === 'one' ? 160 : 190; let H = 0, W = 0;
    const strips = lines[m].map(l => { const [x0, y0, x1, y1] = l.b.map(v => v / 1000), w = Math.ceil((x1 - x0 + 2 * M) * q), h = Math.ceil((y1 - y0 + 2 * M) * q), s = { l, w, h, row: H, bx: x0 - M, by: y0 - M }; H += h; W = Math.max(W, w); return s; });
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff';
    for (const s of strips) for (const [d, x] of s.l.p) { g.setTransform(q / 1000, 0, 0, q / 1000, (x / 1000 - s.bx) * q, s.row - s.by * q); g.fill(new Path2D(d)); }
    const msg = strips.map(s => { const px = g.getImageData(0, s.row, s.w, s.h).data, a = new Uint8Array(s.w * s.h); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3]; return { w: s.w, h: s.h, row: s.row, a }; });
    worker.onmessage = e => { cache[m] = { W, H, q, strips, data: e.data }; if (wait === m) { wait = ''; mode = m; L = cache[m]; upload(); } };
    worker.postMessage({ strips: msg, W, H, q }, msg.map(s => s.a.buffer));
  };
  const upload = () => {
    if (!ready) return;
    gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L.W, L.H, 0, gl.RGBA, gl.FLOAT, L.data);
    measure(); if (!t0) { t0 = performance.now(); onReady(); } kick();
  };

  let dpr = 1, W = 0, H = 0, E = 100, t0 = 0, lay = [], C = [0, 0, 1, 1], q = 1;
  const measure = () => {
    const r = canvas.getBoundingClientRect(), b = photo.getBoundingClientRect(); if (!r.width) return;
    const want = Math.min(devicePixelRatio || 1, 2) * q; dpr = Math.min(want, Math.sqrt(3.2e6 / (r.width * r.height)));
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    C = [(b.left - r.left) * dpr, (b.top - r.top) * dpr, b.width * dpr, b.height * dpr];
    const m = host(); if (m.mode !== mode) { build(m.mode); if (!L || m.mode !== mode) return; }
    lay = m.lines.map(v => ({ x: (v.left - r.left) * dpr, y: (v.base - r.top) * dpr, em: v.em * dpr, fill: v.fill * dpr })); E = lay[0].em;
  };

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3, io = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const spring = t => t <= 0 ? 0 : 1 - Math.exp(-5.2 * t) * Math.cos(7.4 * t);
  const mouse = { x: 0, y: 0, k: 0, on: 0 }, aim = { x: 0, y: 0 }; let scroll = 0, raf = 0, vis = true, paused = false, last = 0, T = 0, slow = 0, prev = 0, wake = 0;
  const lA = new Float32Array(8), kA = new Float32Array(8), bA = new Float32Array(8), aA = new Float32Array(4);
  const draw = now => {
    raf = 0; if (!L || !ready || !vis || !lay.length) return;
    const gap = now - prev; prev = now;
    // لا أحد يلمس الشاشة: ٣٠ لقطة في الثانية تكفي وتوفر البطارية
    if (now - t0 > 3400 && now - wake > 700 && now - last < 30) { kick(); return; }
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!paused) T += dt;
    const t = still ? 9 : (now - t0) / 1000;
    const k = 1 - Math.exp(-dt * 7); mouse.x += (aim.x - mouse.x) * k; mouse.y += (aim.y - mouse.y) * k; mouse.k += (mouse.on - mouse.k) * (1 - Math.exp(-dt * 5));
    const ox = W * (.5 + .36 * Math.sin(T * .42)), oy = lay[0].y - E * (.9 + .5 * Math.sin(T * .7));
    const st = (spring((t - .75) / 1.5) - 1) * .62, out = scroll * scroll * 7 + scroll * .8;
    gl.uniform2f(U.uR, W, H); gl.uniform2f(U.uFs, L.W, L.H); gl.uniform4f(U.uC, ...C); gl.uniform1f(U.uT, T); gl.uniform1f(U.uE, E);
    gl.uniform1f(U.uTh, .92 - .64 * ease((t - .1) / 1.15)); gl.uniform1f(U.uM, io((t - .65) / 1)); gl.uniform1f(U.uV, io(t / .35) * (1 - io((scroll - .72) / .28))); gl.uniform1f(U.uD, io(scroll) * .96);
    gl.uniform3f(U.uX, mouse.x * dpr, mouse.y * dpr, mouse.k * .30); gl.uniform2f(U.uG, ox + (mouse.x * dpr - ox) * mouse.k, oy + (mouse.y * dpr - E * .5 - oy) * mouse.k);
    gl.uniform1f(U.uS, still ? .3 : -.95 * Math.cos((t - 1.1) * .46) + (mouse.x * dpr / W - .5) * mouse.k * .5); gl.uniform1i(U.uN, L.strips.length);
    L.strips.forEach((s, i) => {
      const y = lay[i], K = s.l.k, kc = K ? (K[0] + K[1]) / 2000 : 0, ka = K ? (K[1] - K[0]) / 2000 : 0, base = y.fill / E - s.l.a / 1000, S = K ? base + (base + 2 * ka) * st + out : 0;
      // مركز الكشيدة ثابت في مكانه، والحروف تبتعد عنه في الاتجاهين
      lA[i * 4] = y.x + (K ? (kc + base / 2) * E : -scroll * scroll * W * .9); lA[i * 4 + 1] = y.y; kA[i * 4] = kc; kA[i * 4 + 1] = Math.max(ka, 1e-4); kA[i * 4 + 2] = Math.max(S, -1.4 * ka);
      bA[i * 4] = s.bx; bA[i * 4 + 1] = s.by; bA[i * 4 + 2] = s.w / L.q; bA[i * 4 + 3] = s.h / L.q; aA[i * 2] = L.q; aA[i * 2 + 1] = s.row;
    });
    gl.uniform4fv(U.uL, lA); gl.uniform4fv(U.uK, kA); gl.uniform4fv(U.uB, bA); gl.uniform2fv(U.uA, aA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // جهاز بطيء: نقلل دقة الرسم بدل ما يقطّع
    if (t > 2.4 && !still) { slow = gap > 30 && gap < 400 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && q > .5) { q *= .75; slow = 0; measure(); } }
    if (!still && !(paused && t > 3)) kick();
  };
  const kick = () => { if (!raf && vis && ready) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
  let rz = 0; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (ready) { measure(); kick(); } }, 60); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; ready = false; onFail(); });
  // برنامج الرسم وخريطة الحروف يتجهزان في نفس وقت تحميل الصورة
  build(host().mode); { const go = () => { here = true; setup(); }; photo.decode().then(go, go); }
  return {
    point(x, y, on) { const r = canvas.getBoundingClientRect(); aim.x = x - r.left; aim.y = y - r.top; if (!mouse.on && on && mouse.k < .02) { mouse.x = aim.x; mouse.y = aim.y; } mouse.on = on ? 1 : 0; wake = performance.now(); kick(); },
    scroll(p) { if (p === scroll) return; scroll = p; wake = performance.now(); kick(); },
    pause(v) { paused = v; last = performance.now(); kick(); },
    get info() { return { mode, W, H, E: Math.round(E), q, dpr }; },
  };
};

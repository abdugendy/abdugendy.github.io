// لوجو AG في آخر الصفحة: لوح زجاج سميك بحواف دهبي يقف على سنّه فوق أرض سائلة، واللقطات تتحرك داخله وتنكسر عند حوافه.
// لو المتصفح لا يدعم WebGL2 تبقى النسخة المرسومة بالـ CSS.
window.Seal = o => {
  'use strict';
  const { canvas, win, paths, clips, still, quiet, onReady, onFail } = o;
  const gl = window.Field && canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { onFail(); return null; }

  // ---- قارئ GIF يعمل في Worker: المتصفح لا يعطي WebGL لقطات الـ GIF، فنفكها بأنفسنا لقطة لقطة
  const reader = () => {
    const G = new Map(); let run = false;
    const make = b => {
      let p = 6; const u16 = () => { p += 2; return b[p - 2] | b[p - 1] << 8; }, table = f => { const n = 3 * (2 << (f & 7)); p += n; return b.subarray(p - n, p); }, skip = () => { while (b[p]) p += b[p] + 1; p++; };
      const W = u16(), H = u16(), f0 = b[p]; p += 3; const all = f0 & 128 ? table(f0) : null, first = p, px = new Uint8Array(W * H * 4), ix = new Uint8Array(W * H), pre = new Uint16Array(4096), suf = new Uint8Array(4096), st = new Uint8Array(4097);
      let wipe = null;
      const lzw = n => {
        const min = b[p++], clear = 1 << min; let size = min + 1, old = -1, head = 0, top = clear + 2, bits = 0, acc = 0, o = 0, left = 0, s = 0;
        for (let i = 0; i < clear; i++) suf[i] = i;
        for (;;) {
          while (bits < size) { if (!left) { left = b[p++]; if (!left) return; } acc |= b[p++] << bits; bits += 8; left--; }
          const code = acc & (1 << size) - 1; acc >>>= size; bits -= size;
          if (code === clear) { size = min + 1; top = clear + 2; old = -1; continue; }
          if (code === clear + 1) break;
          if (old < 0) { ix[o++] = head = suf[code]; old = code; continue; }
          let c = code; if (c >= top) { st[s++] = head; c = old; }
          while (c >= clear) { st[s++] = suf[c]; c = pre[c]; }
          st[s++] = head = suf[c];
          if (top < 4096) { pre[top] = old; suf[top++] = head; if (top === 1 << size && size < 12) size++; }
          old = code; while (s) { s--; if (o < n) ix[o++] = st[s]; }
        }
        p += left; skip();
      };
      const next = () => {
        let ms = 100, hole = -1, way = 0;
        for (let guard = 0; guard < 400; guard++) {
          const c = b[p++];
          if (c === 0x21) { if (b[p++] === 0xF9) { p++; const g = b[p++]; ms = u16() * 10; hole = g & 1 ? b[p] : -1; p++; way = g >> 2 & 7; } skip(); }
          else if (c === 0x2C) {
            const x = u16(), y = u16(), w = u16(), h = u16(), g = b[p++], t = g & 128 ? table(g) : all;
            if (wipe) { for (let j = wipe[1]; j < wipe[1] + wipe[3]; j++) px.fill(0, (j * W + wipe[0]) * 4, (j * W + wipe[0] + wipe[2]) * 4); wipe = null; }
            lzw(w * h); if (way === 2) wipe = [x, y, w, h];
            for (let j = 0, k = 0; j < h; j++) for (let i = 0, q = ((y + j) * W + x) * 4; i < w; i++, k++, q += 4) { const v = ix[k]; if (v !== hole) { const m = v * 3; px[q] = t[m]; px[q + 1] = t[m + 1]; px[q + 2] = t[m + 2]; px[q + 3] = 255; } }
            return ms;
          } else { p = first; wipe = null; }
        }
        return 1000;
      };
      return { W, H, px, next };
    };
    const go = (id, g) => {
      if (g.t || !g.d || !g.on || !run) return; const t0 = performance.now(), ms = g.d.next(), buf = g.free.pop();
      if (buf) { new Uint8Array(buf).set(g.d.px); postMessage({ id, w: g.d.W, h: g.d.H, buf }, [buf]); }
      g.t = setTimeout(() => { g.t = 0; go(id, g); }, Math.max(12, ms - performance.now() + t0));
    };
    onmessage = async e => {
      const m = e.data; let g = G.get(m.id);
      if (m.buf) { g.free.push(m.buf); return; }
      if (m.id === undefined) { run = m.run; G.forEach((v, id) => go(id, v)); return; }
      if (!g) { if (!m.on) return; G.set(m.id, g = { on: true, free: [], t: 0, d: null }); try { const r = await fetch(m.url); if (!r.ok) return; g.d = make(new Uint8Array(await r.arrayBuffer())); g.free = [0, 1].map(() => new ArrayBuffer(g.d.px.length)); } catch { return; } } else g.on = m.on;
      go(m.id, g);
    };
  };

  // ---- المرحلة الأولى: اللقطات الظاهرة تُرسم جنب بعض في شريط
  const V1 = '#version 300 es\nin vec2 a;uniform vec4 uQ;uniform vec2 uZ;out vec2 t,k;void main(){k=a;t=(a-.5)*uZ+.5;gl_Position=vec4(mix(uQ.x,uQ.y,a.x)*2.-1.,a.y*2.-1.,0.,1.);}';
  const F1 = `#version 300 es
precision highp float;in vec2 t,k;out vec4 O;uniform sampler2D uI;uniform vec4 uQ;
void main(){vec3 c=texture(uI,t).rgb;float e=min(k.x,1.-k.x)*(uQ.y-uQ.x);O=vec4(c*vec3(.97,.94,.885)*(.35+.65*smoothstep(0.,.004,e)),1.);}`;

  // ---- المرحلة الثانية: اللوح الزجاجي وانعكاسه
  const V2 = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a*2.-1.,0.,1.);}';
  const F2 = `#version 300 es
precision highp float;precision highp sampler2D;
out vec4 O;
uniform sampler2D uF,uV;
uniform vec2 uR,uK,uG;              // مقاس اللوحة، ميل الزجاج، مكان الضوء
uniform vec3 uB;                    // اللوجو: x,y، والارتفاع بالبكسل
uniform float uT,uTh,uM,uC,uS,uA;   // الوقت، التجمّع، التشكّل، صفاء الزجاج، شريط الضوء، الظهور
const float S=2.0643,M=.28,TH=.095;
const vec2 CT=vec2(1.4885,.986);    // نقطة تلامس السن مع الأرض
float RR;

vec4 tx(vec2 p){vec2 c=clamp(p,vec2(-M+.004),vec2(S,1.)+M-.004);float e=length(p-c);vec4 t=texture(uF,(c+M)/(vec2(S,1.)+2.*M));t.ra-=e;t.gb*=exp(-e*20.);return t;}
float fld(vec2 p){vec4 t=tx(p);return mix((t.g-uTh)*.19,t.a,uM);}
float hgt(float s){float x=1.-clamp(s/RR,0.,1.);return RR*sqrt(1.-x*x);}
vec3 nrm(vec2 p){const float e=.0042;vec2 g=vec2(hgt(fld(p-vec2(e,0.)))-hgt(fld(p+vec2(e,0.))),hgt(fld(p-vec2(0.,e)))-hgt(fld(p+vec2(0.,e))))/(2.*e);return normalize(vec3(g*1.15,1.));}
vec3 film(vec2 p,float l){return textureLod(uV,(p+vec2(.10,.06))/vec2(S+.20,1.12),l).rgb;}
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
// ضوء اللقطات حول الزجاج: ناعم ومائل للكهرماني
vec3 aura(vec2 p){p=clamp(p,vec2(.05),vec2(S-.05,.95));vec2 a=vec2(.12,.08),b=vec2(a.x,-a.y);vec3 c=(film(p+a,6.1)+film(p-a,6.1)+film(p+b,6.1)+film(p-b,6.1))*.25;return mix(lum(c)*vec3(1.34,.86,.25),c,.36);}
vec3 gold(float v){v=clamp(v,0.,1.);vec3 a=mix(vec3(1.,.91,.62),vec3(1.,.77,.17),smoothstep(0.,.34,v));a=mix(a,vec3(1.,.66,.02),smoothstep(.28,.66,v));return mix(a,vec3(.80,.37,.0),smoothstep(.62,1.,v));}
vec3 env(vec3 r){float y=-r.y;return vec3(1.,.97,.89)*smoothstep(.36,.64,y)*smoothstep(1.02,.84,y)*1.3+vec3(1.,.95,.82)*(smoothstep(.15,.04,abs(r.x-uS))+.5*smoothstep(.05,.015,abs(r.x-uS+.26)))*smoothstep(-.7,-.1,y)*1.25+vec3(1.,.52,.06)*smoothstep(-.2,-.8,y)*.8+vec3(.05,.03,.008);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}

void main(){
  RR=mix(.135,.050,uM);
  vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),p=(s-uB.xy)/uB.z;
  // أرض سائلة: موجات هادئة تخرج من نقطة التلامس، أمام اللوجو وخلفه
  vec2 c0=p-CT,k=c0*vec2(1.,c0.y>0.?3.5:5.6);
  float fl=c0.y,r0=length(k),w=sin(r0*21.-uT*1.8)*exp(-r0*1.25)*smoothstep(0.,.14,r0)+.35*sin(r0*37.-uT*2.9+1.7)*exp(-r0*2.1),lod=0.,fade=1.;
  vec3 add=(vec3(1.,.80,.34)*pow(max(w,0.),3.)*.46*exp(-r0*.75)*(.65+.35*k.x/max(r0,.03)*uS)+vec3(1.,.62,.14)*.13*exp(-r0*2.1))*uA*smoothstep(-.30,-.02,fl);
  if(fl>0.){
    p=vec2(p.x+k.x/max(r0,.02)*w*.020+sin(p.y*64.+uT*.8)*.0018,CT.y-fl*1.42+w*.016);
    lod=1.+fl*8.;fade=mix(1.,.58*exp(-fl*3.7),smoothstep(0.,.055,fl));
  }
  c0=p-CT;p+=c0*dot(uK,c0)*.034;
  float f=fld(p),aa=(1.05+lod*1.7)/uB.z,cov=smoothstep(-aa,aa,f),al=0.,wl=0.;
  vec4 t0=tx(p);float d=max(-mix(t0.r+.045,t0.a,uM),0.);
  vec3 col=(aura(p)*.70*uC+vec3(1.,.60,.12)*.17)*max(.62*exp(-d*10.5)+.30*exp(-d*4.6)-.045,0.)*uA;
  if(cov<1.&&d<.13){
    // سُمك اللوح: طبقات خلف الوجه، لامعة عند الحافتين وغامقة في الوسط
    vec3 wc=vec3(0.),g1=gold(p.y*.85),b=film(p,4.5);
    for(int i=8;i>0;i--){float j=float(i)/8.,g=smoothstep(-aa,aa,fld(p-uK*TH*j));float e=.13+.98*exp(-j*5.2)+.46*exp(-(1.-j)*7.);wc=mix(wc,(g1*e*mix(vec3(1.05,.70,.30),vec3(1.),smoothstep(.15,.75,e))+b*.22)*(1.-.25*j),g);wl=max(wl,g);}
    col=mix(col,wc,wl);al=wl;
  }
  if(cov>0.){
    vec3 n=nrm(p);float rim=1.-n.z,th=hgt(f)/RR;
    vec3 V=normalize(vec3((p-vec2(S*.5,.5))*vec2(.44,.32)-uK*.45,1.)),r=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),3.);
    // الانكسار: الوجه مستوٍ وصافٍ، والحواف عدسة تثني الصورة وتفرّق ألوانها
    vec2 q=p-uK*.040,h=-n.xy*(.052+.072*rim);
    float bl=lod+2.4*smoothstep(.04,.6,rim);
    vec3 c=vec3(film(q+h*.94,bl).r,film(q+h,bl).g,film(q+h*1.06,bl).b);
    c*=1.-.26*smoothstep(.5,1.,lum(c));
    c*=mix(vec3(1.07,1.06,1.03),vec3(.92,.88,.80),smoothstep(0.,1.,p.y))*mix(vec3(1.),vec3(1.08,.93,.66),.10+.55*rim);
    // عسل كثيف في البداية: فاتح عند الأطراف وعميق في الوسط، ثم يصفو من نقطة التلامس إلى الخارج
    vec3 hon=vec3(1.,.82,.36)*exp(-vec3(.10,.36,2.3)*(.25+1.55*th))*(.80+.42*smoothstep(.1,1.,p.y));
    c=mix(hon,c,smoothstep(0.,.45,uC*2.05-length((p-CT)*vec2(.8,1.))));
    c*=1.-.34*exp(-f/.030)*(1.-rim)*uM;
    c+=vec3(1.,.70,.20)*.20*exp(-length((p-CT)*vec2(1.25,.85))*2.3)*uM;
    c+=env(r)*(vec3(.05,.045,.03)+vec3(.95,.95,.96)*fr);
    // لمعة الوجه المصقول: لوح ضوء عريض وخط رفيع بجانبه
    float s1=dot(p-vec2(S*.5,.5),vec2(.905,-.425))-uS*1.15;
    c+=vec3(1.,.96,.88)*(.105*smoothstep(.27,.0,abs(s1))+.09*smoothstep(.030,.0,abs(s1+.35)))*(1.-rim);
    // حافة دهب مصقولة، ولمعة تجري عليها مع الضوء
    vec2 u=normalize(n.xy+1e-5),l=uG-p;float up=dot(u,normalize(vec2(-.42,-1.))),e1=smoothstep(.0140,.0090,f)*smoothstep(.25,1.,uM);
    vec3 gm=gold(p.y*.92)*(.40+.66*pow(max(up,0.),1.2)+.42*pow(max(-up,0.),1.6))+env(r)*vec3(1.,.84,.5)*.55;
    gm+=vec3(1.,.96,.84)*pow(max(dot(u,normalize(l+1e-4)),0.),5.)*exp(-dot(l,l)*1.5)*1.1;
    c=mix(c,gm,e1);
    c+=vec3(1.,.90,.62)*smoothstep(.0035,.0,abs(f-.0158))*.20*uM;
    c=c/(1.+max(vec3(0.),c-.86)*.48);
    col=mix(col,c,cov);al=mix(al,1.,cov);
  }
  vec2 v=s/uR;float ed=smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x)*smoothstep(0.,.10,v.y)*smoothstep(1.,.80,v.y);
  col=(col*fade+add*(1.-al*fade))*ed;O=vec4(max(col+(hash(s+uT)-.5)/200.,0.),al*fade*ed);
}`;

  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (v, f) => { const p = gl.createProgram(), x = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, x); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); p.x = x; return p; };
  const P1 = prog(V1, F1), P2 = prog(V2, F2), par = gl.getExtension('KHR_parallel_shader_compile'), U = {}, FW = 1024, FH = 512; let ready = 0, fb = null, strip = null;
  const mk = (min, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  let field = null, fTex = null;
  const setup = () => {
    if (gl.isContextLost()) return; if (par && !(gl.getProgramParameter(P1, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(P2, par.COMPLETION_STATUS_KHR))) { setTimeout(setup, 40); return; }
    for (const p of [P1, P2]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(p.x) || gl.getProgramInfoLog(p)); onFail(); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uQ', 'uZ', 'uI']) U[n] = gl.getUniformLocation(P1, n); for (const n of ['uF', 'uV', 'uR', 'uK', 'uG', 'uB', 'uT', 'uTh', 'uM', 'uC', 'uS', 'uA']) U[n] = gl.getUniformLocation(P2, n);
    gl.activeTexture(gl.TEXTURE0); strip = mk(gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, strip, 0); gl.clearColor(.08, .045, .01, 1);
    gl.useProgram(P2); gl.uniform1i(U.uV, 0); gl.uniform1i(U.uF, 1); gl.useProgram(P1); gl.uniform1i(U.uI, 0);
    ready = 1; if (field) plant();
  };
  const plant = () => { gl.activeTexture(gl.TEXTURE1); fTex = mk(gl.LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, field.w, field.h, 0, gl.RGBA, gl.FLOAT, field.data); field.data = null; gl.activeTexture(gl.TEXTURE0); measure(); ready = 2; onReady(); kick(); };

  // خريطة المسافات من شكل اللوجو نفسه
  const M = .28, S = 706 / 342, Q = 380;
  { const w = Math.ceil((S + 2 * M) * Q), h = Math.ceil((1 + 2 * M) * Q), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }), z = Q / 342; g.setTransform(z, 0, 0, z, M * Q - 128 * z, M * Q - 158 * z); for (const d of paths) g.fill(new Path2D(d), 'evenodd');
    const px = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
    const k = new Worker(URL.createObjectURL(new Blob(['(' + window.Field + ')()'], { type: 'text/javascript' })));
    k.onmessage = e => { field = { w, h, data: e.data }; k.terminate(); if (ready) plant(); }; k.postMessage({ strips: [{ w, h, row: 0, a }], W: w, H: h, q: Q, sm: 2 }, [a.buffer]); }

  // ---- اللقطات: الصورة الثابتة أولاً، ثم الـ GIF لما تدخل اللقطة في اللوجو
  let total = 0; const list = clips.map((c, i) => { const w = 1.12 * c.r, x = total; total += w; return { ...c, i, w, x, tex: null, ar: 1, on: null }; });
  const paintPoster = c => { if (c.tex || !c.img.complete || !c.img.naturalWidth) return; c.tex = mk(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.img); c.ar = c.img.naturalWidth / c.img.naturalHeight; };
  const tape = quiet || still ? null : new Worker(URL.createObjectURL(new Blob(['(' + reader + ')()'], { type: 'text/javascript' }))), fresh = new Map();
  if (tape) tape.onmessage = e => { const old = fresh.get(e.data.id); if (old) tape.postMessage({ id: old.id, buf: old.buf }, [old.buf]); fresh.set(e.data.id, e.data); };
  const load = c => { const m = fresh.get(c.i); if (!m) return; fresh.delete(c.i); const px = new Uint8Array(m.buf); if (!c.tex) c.tex = mk(gl.LINEAR); else gl.bindTexture(gl.TEXTURE_2D, c.tex); if (c.gw !== m.w) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); c.gw = m.w; c.ar = m.w / m.h; } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, px); tape.postMessage({ id: m.id, buf: m.buf }, [m.buf]); };

  let q = 1, dpr = 1, W = 0, H = 0, B = [0, 0, 1], raf = 0, vis = false, seen = false, paused = false, last = 0, T = 0, age = 0, slow = 0, run = false;
  const measure = () => {
    const r = canvas.getBoundingClientRect(), b = win.getBoundingClientRect(); if (!r.width || !b.height) return;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / (r.width * r.height))) * q; W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } B = [(b.left - r.left) * dpr, (b.top - r.top) * dpr, b.height * dpr];
  };
  const io = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
  const mouse = { x: 0, y: 0, k: 0, on: 0, ax: 0, ay: 0 };
  const draw = now => {
    raf = 0; if (ready < 2 || !vis) return; const gap = now - last; if (gap < 14 && !still) { kick(); return; }
    last = now; const dt = Math.min(.05, gap / 1000), go = !still && !paused; if (go) { T += dt; if (seen) age += dt; } const t = still ? 9 : age;
    const e = 1 - Math.exp(-dt * 5); mouse.x += (mouse.ax - mouse.x) * e; mouse.y += (mouse.ay - mouse.y) * e; mouse.k += (mouse.on - mouse.k) * (1 - Math.exp(-dt * 3));
    // الشريط
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, FW, FH); gl.useProgram(P1); gl.activeTexture(gl.TEXTURE0); gl.clear(gl.COLOR_BUFFER_BIT);
    const span = S + .2, off = (T * .115) % total;
    for (const c of list) { let x = c.x - off; if (x + c.w < -.3) x += total; const on = x < span + .3; if (tape && on !== c.on) { c.on = on; tape.postMessage({ id: c.i, on, url: c.gif }); }
      if (x > span) continue; paintPoster(c); if (tape) load(c); if (!c.tex) continue; gl.bindTexture(gl.TEXTURE_2D, c.tex); const k = c.r / c.ar; gl.uniform4f(U.uQ, x / span, (x + c.w) / span, 0, 0); gl.uniform2f(U.uZ, Math.min(1, k), Math.min(1, 1 / k)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.bindTexture(gl.TEXTURE_2D, strip); gl.generateMipmap(gl.TEXTURE_2D);
    // اللوح
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P2); const kx = Math.sin(T * .33) * .62, ky = -.34 + Math.sin(T * .23 + 1) * .18, m = mouse.k;
    gl.uniform2f(U.uR, W, H); gl.uniform3f(U.uB, ...B); gl.uniform1f(U.uT, T); gl.uniform2f(U.uK, kx + ((mouse.x - .5) * -1.9 - kx) * m, ky + ((mouse.y - .5) * -1.3 - ky) * m);
    gl.uniform2f(U.uG, S * (.5 + .56 * Math.sin(T * .47)) * (1 - m) + mouse.x * S * m, (.30 + .5 * Math.sin(T * .31 + 2)) * (1 - m) + mouse.y * m); gl.uniform1f(U.uS, still ? -.35 : -1.05 * Math.cos(T * .36) * (1 - m * .5) + (mouse.x - .5) * m * 1.1);
    gl.uniform1f(U.uTh, .94 - .66 * ease(t / 1.5)); gl.uniform1f(U.uM, io((t - .85) / 1.1)); gl.uniform1f(U.uC, io((t - 1.45) / 1.9)); gl.uniform1f(U.uA, io(t / 1.2)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (t > 3.6 && !still) { slow = gap > 27 && gap < 300 ? slow + 1 : Math.max(0, slow - .5); if (slow > 26 && q > .5) { q *= .8; slow = 0; measure(); } }
    if (go || (paused && mouse.k > .01) || list.some(c => !c.tex)) kick();
  };
  const kick = () => { if (!raf && vis && ready > 1) raf = requestAnimationFrame(draw); };
  const sync = () => { const v = vis && !paused && !document.hidden; if (tape && v !== run) { run = v; tape.postMessage({ run }); } kick(); };
  new IntersectionObserver(e => { const x = e[e.length - 1]; vis = x.isIntersecting; if (x.intersectionRatio > .32) seen = true; last = performance.now(); sync(); }, { threshold: [0, .33] }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = performance.now(); sync(); });
  let rz = 0; const ro = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (ready > 1) { measure(); kick(); } }, 60); }); ro.observe(canvas); ro.observe(win);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = 0; if (tape) tape.terminate(); onFail(); });
  setup();
  return {
    point(x, y, on) { const b = win.getBoundingClientRect(); mouse.ax = Math.max(-.2, Math.min(1.2, (x - b.left) / b.width)); mouse.ay = Math.max(-.3, Math.min(1.4, (y - b.top) / b.height)); if (on && mouse.k < .02) { mouse.x = mouse.ax; mouse.y = mouse.ay; } mouse.on = on ? 1 : 0; kick(); },
    pause(v) { paused = v; last = performance.now(); sync(); },
    get info() { return { W, H, q, dpr, T, age, live: list.filter(c => c.gw).length }; },
  };
};

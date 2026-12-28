// «تواصل»: كرة زجاج سايل جوّاها اللوجو، وضوء ذهبي على حواف الشاشة، ونغمة قصيرة مؤلفة للموقع
window.Call = (() => {
  'use strict';
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // الحواف: خط رفيع مضيء، وضوؤه يذوب للداخل، وشدته تختلف من مكان لمكان
  const EDGE = `precision highp float;
uniform vec2 R;uniform float T,A,P,S;
float flow(vec2 p,float t){return .5+.25*sin(p.x*2.6+t*.8+sin(p.y*2.1-t*.55)*1.5)+.25*sin(p.y*3.1-t*.7+sin(p.x*2.3+t*.45)*1.7);}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
void main(){
  vec2 c=gl_FragCoord.xy-R*.5,u=c/min(R.x,R.y),e=max(vec2(0.),R*.5-abs(c));
  float n=flow(u*1.05,T),m=flow(u.yx*1.35+3.,-T*.7),k=.28+1.05*smoothstep(.16,.86,n),w=S*(.7+.6*n)*(1.+P*1.9);
  vec2 s=exp(-e/w),z=exp(-e/(w*4.6)),h=exp(-e/(S*.17));
  float near=1.-(1.-s.x)*(1.-s.y),wide=1.-(1.-z.x)*(1.-z.y),line=max(h.x,h.y);
  float a=clamp((near*.55+wide*.17)*k+line*(.5+.5*k),0.,1.)*A;
  vec3 col=mix(vec3(.93,.43,.07),vec3(1.,.70,.20),smoothstep(.1,.55,m));col=mix(col,vec3(1.,.90,.68),smoothstep(.55,.98,m)*.75);
  col=mix(col*mix(vec3(.92,.72,.5),vec3(1.),near),vec3(1.,.96,.86),line*.8);
  gl_FragColor=vec4(col*a+grain(gl_FragCoord.xy)*.007*a,a);
}`;
  // الكرة: زجاج شفاف فقط. لمعة على الحافة وسُمك خفيف، وضوء اللوجو ينعكس من جوّه
  const BALL = `precision highp float;
uniform vec2 R;uniform float T,A,P,S;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
float arc(vec2 n,float a,float w){return pow(max(0.,dot(n,vec2(cos(a),sin(a)))),w);}
void main(){
  float px=2.2/R.x;vec2 p=(gl_FragCoord.xy/R*2.-1.)*(1.+px);float r=length(p),k=1.-smoothstep(1.-px*1.4,1.,r),z=sqrt(max(0.,1.-r*r));
  vec2 n=p/max(r,.001);float t=sin(T*.5)*.22,f=pow(1.-z,2.4);
  float line=smoothstep(.93,.985,r),ring=exp(-pow((r-.86)/.055,2.));
  vec3 c=vec3(1.,.98,.94)*(f*(.10+.62*arc(n,2.05+t,3.))+line*(.10+.75*arc(n,2.05+t,5.)));
  c+=vec3(1.,.74,.32)*(f*.55*arc(n,-1.05+t,2.5)+line*.65*arc(n,-1.05+t,4.)+ring*.16*arc(n,-1.05+t,2.));
  vec2 g=(p-vec2(-.12+t*.2,.74))*vec2(1.5,5.2);c+=vec3(1.,.98,.95)*.26*exp(-dot(g,g));
  vec2 l=p*vec2(1.05,1.75);float s=exp(-dot(l,l)*2.1);c+=vec3(1.,.60,.12)*s*(.20+.22*P)+vec3(1.,.66,.2)*f*.16*(1.+P);
  float shade=.20*ring*(1.-arc(n,2.05,1.)*.6)+.05;
  float a=clamp(max(max(c.r,c.g),c.b)+shade,0.,1.);
  gl_FragColor=vec4((min(c,1.)+grain(gl_FragCoord.xy)*.008*a)*k,a*k)*A;
}`;
  const light = (cv, FS, fit, a0 = 0) => {
    let g = null, U = {}, raf = 0, t0 = 0, goal = 0, amp = 0, last = 0, pulse = 0, still = false;
    try {
      g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
      const s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
      const p = g.createProgram(); g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('link'); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
      for (const n of ['R', 'T', 'A', 'P', 'S']) U[n] = g.getUniformLocation(p, n);
    } catch (e) { if (g) console.warn(e); g = null; }
    const draw = t => { const [W, H, S] = fit(); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; g.viewport(0, 0, W, H); } g.uniform2f(U.R, W, H); g.uniform1f(U.T, still ? 3 : (t - t0) / 1000 + 3); g.uniform1f(U.A, amp); g.uniform1f(U.S, S); g.uniform1f(U.P, pulse); g.drawArrays(g.TRIANGLES, 0, 3); };
    const step = t => { raf = 0; const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; amp += (goal - amp) * (1 - Math.exp(-dt * (goal ? 5.5 : 8))); pulse *= Math.exp(-dt * 1.9); if (!goal && amp < .01) { amp = 0; draw(t); return; } draw(t); if (!still) raf = requestAnimationFrame(step); };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    addEventListener('resize', () => { if (g && still && goal) draw(0); });
    return {
      ok: !!g,
      on(quiet) { if (!g) return; still = quiet; t0 = performance.now(); goal = 1; amp = quiet ? 1 : a0; pulse = quiet ? 0 : 1; if (quiet) draw(0); else wake(); },
      beat() { if (g && !still) { pulse = 1; wake(); } },
      off() { if (!g) return; goal = 0; if (still) { amp = 0; draw(0); } else wake(); },
    };
  };
  // ضوء الحواف ناعم فيكفيه نصف دقة الشاشة، والكرة بدقتها الكاملة
  const glow = cv => light(cv, EDGE, () => { const w = innerWidth, h = innerHeight, k = Math.min(1, Math.sqrt(1300000 / (w * h))); return [Math.round(w * k), Math.round(h * k), Math.max(9, Math.min(17, Math.min(w, h) * .019)) * k]; });
  const ball = cv => light(cv, BALL, () => { const n = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)) || 1; return [n, n, 1]; }, .6);

  // نغمة من تأليف الموقع: نقطتان زجاجيتان ونَفَس هواء، ولا تستخدم أي ملف صوت
  const score = (ac, out, t, up) => {
    const bus = ac.createGain(), wet = ac.createConvolver(), wg = ac.createGain(), len = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
    wet.buffer = ir; bus.gain.value = .5; wg.gain.value = .16; bus.connect(out); bus.connect(wet); wet.connect(wg); wg.connect(out);
    const tone = (at, f, v, dur, type = 'sine') => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * .985, at); o.frequency.exponentialRampToValueAtTime(f, at + .05); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + .012); a.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(a); a.connect(bus); o.start(at); o.stop(at + dur + .02); };
    const bell = (at, f, v, dur) => { tone(at, f, v, dur); tone(at, f * 2, v * .26, dur * .6); tone(at, f * 3.01, v * .08, dur * .3); tone(at, f / 2, v * .3, dur * .8, 'triangle'); };
    if (up) { bell(t, 440, .5, .55); bell(t + .13, 659.26, .6, 1.15); tone(t + .16, 987.77, .1, .9); } else { bell(t, 659.26, .32, .4); bell(t + .1, 440, .34, .7); }
    if (up) { const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.floor(ac.sampleRate * .7), ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), a = ac.createGain(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(3200, t + .5); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.09, t + .2); a.gain.linearRampToValueAtTime(0, t + .68); n.connect(f); f.connect(a); a.connect(bus); n.start(t); }
  };
  let ac = null;
  // المتصفح يمنع الصوت قبل أول لمسة من الزائر، فنسكت بدل ما النغمة تطلع متأخرة
  const chime = up => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const go = () => score(ac, ac.destination, ac.currentTime + .02, up); if (ac.state === 'running') go(); else ac.resume().then(go, () => {}); } catch (e) { /* بدون صوت */ } };
  return { glow, ball, chime, score };
})();

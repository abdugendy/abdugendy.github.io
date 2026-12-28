// «تواصل»: كرة ضوء سايل، وضوء ذهبي على حواف الشاشة، ونغمة قصيرة مؤلفة للموقع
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
  // الكرة: طبقات ضوء حريرية، كل طبقة لها حافة نظيفة وتذوب بعدها، جوّه كرة إزاز
  const BALL = `precision highp float;
uniform vec2 R;uniform float T,A,P,S;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
vec3 veil(vec2 q,float a,float o,float b,float t,float soft,float len,vec3 c){
  vec2 d=vec2(cos(a),sin(a)),n=vec2(-d.y,d.x);float x=dot(q,d),y=dot(q,n)+o+b*sin(x*2.1+t)+b*.45*sin(x*3.7-t*1.3);
  return c*smoothstep(0.,soft,y)*exp(-max(0.,y)*len)*(.62+.38*cos(x*1.5+t*.7));
}
void main(){
  float px=2.2/R.x;vec2 p=(gl_FragCoord.xy/R*2.-1.)*(1.+px);float r=length(p),k=1.-smoothstep(1.-px*1.4,1.,r),z=sqrt(max(0.,1.-r*r));
  vec2 q=p*(.70+.42*r*r);float t=T*.55;
  vec3 L=veil(q,t*.42+.4,.10,.20,t*1.1,.05,2.0,vec3(.92,.36,.05));
  L+=veil(q,-t*.33+2.3,.06,.24,t*.9+1.7,.035,2.7,vec3(1.,.62,.13));
  L+=veil(q,t*.27+4.1,.02,.22,t*1.2+3.1,.025,3.6,vec3(1.,.80,.40));
  L+=veil(q,-t*.38+5.4,-.06,.18,t*.8+4.4,.02,5.2,vec3(1.,.93,.76))*.8;
  L*=(1.05+P*.6)*(1.-smoothstep(.62,1.04,r)*.75);
  L*=1.-.36*exp(-dot(p*vec2(1.25,2.3),p*vec2(1.25,2.3))*1.6);
  vec3 col=vec3(.030,.017,.009)+L*.92;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  float f=pow(1.-z,2.6),up=smoothstep(-.35,1.,dot(p,normalize(vec2(-.45,.9)))),dn=smoothstep(.1,1.,dot(p,normalize(vec2(.35,-.94))));
  col+=vec3(1.,.95,.86)*f*up*.62+vec3(1.,.66,.22)*f*dn*.75;
  vec2 g=(p-vec2(-.10,.70))*vec2(1.25,3.6);col+=vec3(1.,.97,.92)*.30*exp(-dot(g,g)*1.5);
  float a=k*clamp(.70+.30*max(col.r,f),0.,1.);
  gl_FragColor=vec4((min(col,1.)+grain(gl_FragCoord.xy)*.012)*a,a)*A;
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
  const chime = up => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const go = () => score(ac, ac.destination, ac.currentTime + .02, up); if (ac.state === 'running') go(); else ac.resume().then(go, () => {}); } catch (e) { /* بدون صوت */ } };
  return { glow, ball, chime, score };
})();

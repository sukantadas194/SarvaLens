// The living scenes, and the small physics model under them:
//  - the gas, air or water is a fluid. Your pointer pushes it, it swirls, and it slowly settles back. Everything floating is carried by it.
//  - things have weight: plums swing and fall, sparks rise, kelp and pines bend like springs, fish keep together and avoid you.
//  - in Midnight, pressing and holding makes a small black hole that bends the light around it.
//  - scrolling moves the view with some weight, so near things travel further than far ones.
// It draws soft parts at a third of the size, runs at half speed when you are not using it, lowers its quality on a slow computer, and stops when hidden.
const NOISE = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float smoke(vec2 p){float v=0.,a=.5;for(int i=0;i<OCT;i++){v+=a*noise(p);p=mat2(1.62,1.22,-1.22,1.62)*p+7.3;a*=.5;}return v;}
float soft(vec2 p){return .57*noise(p)+.29*noise(p*2.03+7.)+.14*noise(p*4.1+3.);}`;
const HEAD = `#version 300 es
precision highp float;out vec4 O;uniform vec2 R;uniform float T,U;uniform vec2 C;uniform sampler2D F;uniform vec4 S[4];uniform vec4 L;uniform vec3 G;
vec2 at(){vec2 p=gl_FragCoord.xy/P*R;return vec2(p.x,R.y-p.y);}`.replace('uniform vec4 L;', 'uniform vec4 L;uniform vec2 P;');
const STARS = `${WAVES}uniform sampler2D K;uniform float N;uniform vec4 B[16];uniform sampler2D D1,D2,D3,D4,D5;uniform float DPR;/*OVER*/
vec3 layer(vec2 q,float s,float dense,float lo,float hi,float far){vec2 id=floor(q/s),f=fract(q/s);float h=hash(id+s);if(h>dense)return vec3(0);vec2 r=vec2(hash(id*1.7+s+3.),hash(id*2.3+s+9.));float m=pow(hash(id+s+21.),4.),d=length((f-.22-.56*r)*s),rad=mix(lo,hi,m),b=.35+.65*hash(id+5.);
float tw=1.-(.22+.5*far)*(.5+.5*sin(T*(1.2+3.*h/dense)+h*900.))*(.5+.5*sin(T*2.7+r.x*40.)); // air makes low stars twinkle more
float I=smoothstep(rad+.55,rad-.35,d)*b+exp(-d/(rad*2.4))*m*.42;vec2 a=abs((f-.22-.56*r)*s);I+=step(.78,m)*step(90.,s)*exp(-min(a.x,a.y)*2.6)*exp(-max(a.x,a.y)*.2)*.5;
return mix(mix(vec3(.72,.8,1),vec3(1),r.y),vec3(1,.86,.7),step(.8,r.x))*I*tw;}
void main(){vec2 x=at(),push,v=x-L.xy,y=x;float w=wave(x,push),r=length(v),E=L.z,gl=0.;
// frosted glass, drawn here rather than by blurring the page: sharp things vanish behind it and light bends near its edge
for(int i=0;i<16;i++){vec4 b=B[i];if(b.z<1.)break;vec2 h=b.zw,q=abs(x-b.xy)-h+22.;float s=length(max(q,0.))+min(max(q.x,q.y),0.)-22.;if(s<0.){gl=smoothstep(0.,-1.5,s);vec2 n=max(q,0.);n=length(n)>.01?normalize(n)*sign(x-b.xy):(q.x>q.y?vec2(sign(x.x-b.x),0):vec2(0,sign(x.y-b.y)));y-=n*pow(clamp(1.+s/16.,0.,1.),2.)*20.;}}
if(E>.5){y=x-v*E*E/(r*r+E*2.);}
/*HAZE*/vec4 k=texture(K,vec2(y.x/R.x,1.-y.y/R.y)),f=texture(F,y/R);vec3 c=k.rgb;if(gl>0.){vec2 e=vec2(9.)/R,m=vec2(y.x/R.x,1.-y.y/R.y);c=mix(c,(c+texture(K,m+e).rgb+texture(K,m-e).rgb+texture(K,m+e*vec2(1,-1)).rgb+texture(K,m-e*vec2(1,-1)).rgb)*.2,gl);c=mix(c,PAPER,gl);}y-=push*9.;
#ifdef STARRY
float low=N*smoothstep(.1,.85,x.y/R.y);vec2 z=y;if(N>.5){vec2 o=vec2(R.x*.5,-R.y*.15);float g=T*.0012;z=mat2(cos(g),-sin(g),sin(g),cos(g))*(y-o)+o;}
vec3 st=layer(z+C*.3-f.xy*.12,17.,.62,.25,.7,low)*.8+layer(z+C*.7-f.xy*.25+31.,43.,.6,.45,1.15,low)+layer(z+C*1.5-f.xy*.4+77.,104.,.7,.7,1.7,low)*1.1;c+=st*k.a*(1.+f.z*.6)*(1.-gl*.93)*(R.x>700.?.6:mix(.42,1.,smoothstep(.36,.52,x.y/R.y)));

#endif
over(c,y,gl);if(E>.5){float q=r/E;c*=smoothstep(.62,.8,q);c+=vec3(1.,.74,.46)*exp(-pow((q-.86)/.07,2.))*.95+vec3(.5,.55,1.)*exp(-pow((q-1.05)/.2,2.))*.35;}
O=vec4(c+(hash(gl_FragCoord.xy+T)-.5)/255.,1);}`;
function program(gl, frag) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, frag]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return { p, check() { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getAttachedShaders(p).map((o) => gl.getShaderInfoLog(o)).join(' ') || 'link'); }, u: (n) => u[n] ??= gl.getUniformLocation(p, n) };
}
// A light fluid on a coarse grid: push, carry along, then remove what would squeeze it. It also remembers how far the gas has been carried, and how hot it is.
class Fluid {
  constructor(w, h) { this.c = Math.max(11, Math.sqrt(w * h / 2600)); this.w = Math.ceil(w / this.c) + 1; this.h = Math.ceil(h / this.c) + 1; const n = this.n = this.w * this.h, f = () => new Float32Array(n); Object.assign(this, { u: f(), v: f(), x: f(), y: f(), t: f(), a: f(), b: f(), p: f(), d: f(), out: new Float32Array(n * 4) }); }
  read(A, x, y) { const { w, h } = this; x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001); const i = x | 0, j = y | 0, s = x - i, t = y - j, k = j * w + i; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + w] * (1 - s) + A[k + w + 1] * s) * t; }
  at(x, y) { return [this.read(this.u, x / this.c, y / this.c), this.read(this.v, x / this.c, y / this.c)]; }
  near(x, y, r, fn) { const { c, w, h } = this, q = r * 2.2; for (let j = Math.max(0, (y - q) / c | 0); j <= Math.min(h - 1, (y + q) / c); j++) for (let i = Math.max(0, (x - q) / c | 0); i <= Math.min(w - 1, (x + q) / c); i++) { const dx = i * c - x, dy = j * c - y; fn(j * w + i, Math.exp(-(dx * dx + dy * dy) / (r * r)), dx, dy); } }
  push(x, y, vx, vy, r, heat) { this.near(x, y, r, (k, g) => { this.u[k] += (vx - this.u[k] * .4) * g * .34; this.v[k] += (vy - this.v[k] * .4) * g * .34; this.t[k] = Math.min(1.3, this.t[k] + heat * g); }); }
  spin(x, y, r, s) { this.near(x, y, r, (k, g, dx, dy) => { const l = Math.hypot(dx, dy) + 6; this.u[k] += (-dy / l * s - dx / l * s * .5) * g; this.v[k] += (dx / l * s - dy / l * s * .5) * g; this.t[k] = Math.min(1.1, this.t[k] + .012 * g); }); }
  step(dt) {
    const { w, h, c, n } = this; let { u, v, x, y, t, a, b, p, d } = this; const carry = (A, o, keep) => { for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) o[k] = this.read(A, i - u[k] * dt / c, j - v[k] * dt / c) * keep; };
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; d[k] = (u[k + 1] - u[k - 1] + v[k + w] - v[k - w]) * .5; p[k] *= .8; }
    for (let s = 0; s < 10; s++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; p[k] = (p[k - 1] + p[k + 1] + p[k - w] + p[k + w] - d[k]) * .25; }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; u[k] -= (p[k + 1] - p[k - 1]) * .5; v[k] -= (p[k + w] - p[k - w]) * .5; }
    const slow = Math.exp(-dt * .75), back = Math.exp(-dt * .42), cool = Math.exp(-dt * .95);
    carry(x, a, back); this.x = a; this.a = x; carry(y, b, back); this.y = b; this.b = y; a = this.a; b = this.b; carry(t, a, cool); this.t = a; this.a = t; a = this.a; carry(u, a, slow); carry(v, b, slow); this.u = a; this.v = b; this.a = u; this.b = v;
    ({ u, v, x, y, t } = this); const o = this.out; for (let k = 0; k < n; k++) { x[k] = clamp(x[k] + u[k] * dt, -150, 150); y[k] = clamp(y[k] + v[k] * dt, -150, 150); o[k * 4] = x[k]; o[k * 4 + 1] = y[k]; o[k * 4 + 2] = t[k]; }
  }
}
const spring = (o, k, target, stiff, damp, dt) => { o['v' + k] += ((target - o[k]) * stiff - o['v' + k] * damp) * dt; o[k] += o['v' + k] * dt; };
const pictures = new Map(); // drawn once and reused: the moon and the hills
function picture(key, w, h, paint) { let c = pictures.get(key); if (!c) { if (pictures.size > 14) pictures.clear(); c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * 2), height: Math.ceil(h * 2) }); const g = c.getContext('2d'); g.scale(2, 2); paint(g); pictures.set(key, c); } return c; }

class LiveSky {
  constructor(kind, host) {
    Object.assign(this, { kind, host, scene: SCENES[kind], T: 40, x: 0, y: 0, on: false, px: 0, py: 0, cam: { x: 0, y: 0, vx: 0, vy: 0 }, scroll: 0, hole: 0, vhole: 0, waves: [], meteors: [], dust: [], q: 1, slow: 0, last: 0, used: -9 });
    this.a = el('canvas', { 'aria-hidden': 'true' }); this.host = host; this.b = el('canvas', { 'aria-hidden': 'true' }); host.append(this.a, this.b); this.start();
    this.a.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; this.host.classList.remove('gl'); }); this.a.addEventListener('webglcontextrestored', () => { this.start(); this.size(true); });
  }
  start() { try { const gl = this.gl = this.a.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) throw 0; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf = gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const S = this.scene; this.clouds = program(gl, HEAD + NOISE.replace('OCT', '5') + S.clouds); this.stars = program(gl, HEAD.replace('precision', `${S.stars ? '#define STARRY\n' : ''}#define PAPER ${S.paper ? 'c*.5+vec3(.5)' : 'min(c*.72,vec3(.2,.2,.3)+c*.14)'}\nprecision`) + NOISE.replace('OCT', '4') + STARS.replace('/*OVER*/', S.over).replace('/*HAZE*/', S.haze ? 'y+=haze(x);' : '')); this.tex = gl.createTexture(); this.low = gl.createTexture(); this.art(); this.fbo = gl.createFramebuffer(); this.deep = !!gl.getExtension('EXT_color_buffer_half_float') || !!gl.getExtension('EXT_color_buffer_float'); this.lit = false; this.par = gl.getExtension('KHR_parallel_shader_compile'); this.sim = S.sim && this.deep ? new FireSim(gl) : null; if (S.sim && !this.sim) throw 0; } catch { this.gl = null; } }
  // the scene's own pictures, loaded once
  art() { const gl = this.gl, A = this.scene.art; this.tx = null; this.wait = 0; if (!A) return; this.tx = {}; for (const [n, [url, wrap]] of Object.entries(A)) { const t = this.tx[n] = gl.createTexture(), im = new Image(); this.wait++; im.onload = () => { if (this.gl !== gl) return; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap.includes('x') ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrap.includes('y') ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); this.wait--; this.drawn = ''; }; im.onerror = () => { this.gl = null; this.drawn = ''; }; im.src = url; } }
  // The graphics card prepares the scene in the background. Until then you see the painted version, so opening the panel never waits.
  ready() { const gl = this.gl; if (!gl || this.lit) return !!gl; if (this.wait) return false; const P = [this.clouds, this.stars, ...(this.sim?.programs() || [])]; if (this.par && P.some((p) => !gl.getProgramParameter(p.p, this.par.COMPLETION_STATUS_KHR))) return false; try { P.forEach((p) => p.check()); this.lit = true; this.drawn = ''; this.host.classList.add('gl'); } catch (e) { console.warn('SarvaLens background', e); this.gl = null; } return this.lit; }
  size(force) {
    const w = this.a.clientWidth, h = this.a.clientHeight; if (!w || !h) return false; const k = Math.min(2, devicePixelRatio || 1) * this.q, key = [w, h, k].join(); if (key === this.key && !force) return true; const again = this.w === w && this.h === h; Object.assign(this, { key, w, h, k, U: Math.max(this.scene.unit[0], Math.min(w, this.scene.unit[1])) });
    for (const c of [this.a, this.b]) { c.width = Math.round(w * k); c.height = Math.round(h * k); } this.g = this.b.getContext('2d'); this.g.scale(k, k);
    const gl = this.gl; if (gl) { this.lw = Math.max(8, Math.ceil(w * this.q / 3)); this.lh = Math.max(8, Math.ceil(h * this.q / 3)); const smooth = () => { for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }; gl.bindTexture(gl.TEXTURE_2D, this.low); gl.texImage2D(gl.TEXTURE_2D, 0, this.deep ? gl.RGBA16F : gl.RGBA8, this.lw, this.lh, 0, gl.RGBA, this.deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); smooth(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.low, 0); gl.bindTexture(gl.TEXTURE_2D, this.tex); smooth(); }
    if (!again || force) {
      this.f = new Fluid(w, h); this.core = this.scene.place(w, h, this.gap = this.room()); this.up = 0; this.goal = null; this.near = 0; this.pop = null; this.scene.setup(this);
    } return true;
  }
  room() { if (this.w < 700 || this.host.parentNode !== document.body) return 0; let edge = 0; for (const e of document.querySelectorAll('#body :is(.card, .panel, .spec, .preview)')) edge = Math.max(edge, e.getBoundingClientRect().right); const gap = edge ? this.w - edge : 0; return gap > 110 ? Math.round(gap) : 0; } // on wide pages the planet, moon, fire or basket stands in the open space beside the cards
  // what you do
  move(x, y, dt) { const r = this.a.getBoundingClientRect(); x -= r.left; y -= r.top; if (this.on && this.f) { const vx = clamp((x - this.x) / dt, -900, 900), vy = clamp((y - this.y) / dt, -900, 900), n = Math.min(6, 1 + Math.hypot(x - this.x, y - this.y) / 24 | 0); for (let i = 1; i <= n; i++) this.f.push(this.x + (x - this.x) * i / n, this.y + (y - this.y) * i / n, vx / Math.sqrt(n), vy / Math.sqrt(n), 40, .035 + Math.min(.12, Math.hypot(vx, vy) / 6000)); } this.x = x; this.y = y; this.on = true; this.used = this.T; }
  wave(x, y, k = 1) { this.waves.unshift({ x, y, t: 0, k }); this.waves.length = Math.min(4, this.waves.length); this.used = this.T; }
  tap(x, y, open) { const r = this.a.getBoundingClientRect(); x -= r.left; y -= r.top; this.x = x; this.y = y; this.wave(x, y, open ? .9 : .28); this.scene.tap(this, x, y, open); }
  scare(p, far, k, add) { if (!this.on || this.T - this.used > 1.2) return; const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy) + 1; if (d < far) add(dx / d * k * (1 - d / far), dy / d * k * (1 - d / far)); } // living things keep away from a moving pointer
  spot(R, a) { const [cx, cy, r] = this.core, x = Math.cos(a) * R * r, y = Math.sin(a) * R * r * .33, t = -.36; return [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t), Math.sin(a) > 0]; } // a place on Saturn's ring plane
  comet(x, y) { this.meteors.push({ x, y, vx: 120 + Math.random() * 90, vy: -620, t: 0, life: 1.5, r: 2, up: 1 }); }
  heatUp(k) { const [x, y, r] = this.core; this.f.near(x, y - r * .7, r * .8, (i, g) => { this.f.t[i] = Math.min(1.3, this.f.t[i] + k * g); }); }
  flick(T) { return .82 + .11 * Math.sin(T * 7.3) * Math.sin(T * 3.1 + 1) + .07 * Math.sin(T * 13.7) + (this.heat || 0) * .02; }
  shoot(x, y) { const a = .42 + Math.random() * .5, s = Math.random() < .5 ? -1 : 1, v = 430 + Math.random() * 260, vx = -Math.cos(a) * v * s, vy = Math.sin(a) * v, t = x == null ? 0 : .26; x ??= this.w * (.15 + Math.random() * .7); y ??= this.h * Math.random() * .35; this.meteors.push({ x: x - vx * t, y: y - vy * t, vx, vy, t: 0, life: .75 + Math.random() * .5, r: .8 + Math.random() * .9 }); }
  cue(what, n) { const r = this.a.getBoundingClientRect(), q = n?.getBoundingClientRect(), x = q ? q.left + q.width / 2 - r.left : this.w / 2, y = q ? q.top + q.height / 2 - r.top : this.h / 2; this.used = this.T; if (what === 'saved') { this.wave(x, y, .8); this.scene.cheer(this, x, y); } if (what === 'score') { this.wave(x, y, 1); this.hop = 1; } }
  frame(now, still) {
    if (!this.size()) return; if (this.w > 700 && now - (this.looked || 0) > 400) { this.looked = now; const gap = this.room(); if (Math.abs(gap - this.gap) > 20) { const to = this.scene.place(this.w, this.h, this.gap = gap); if (this.scene.glide && !still) this.goal = to; else this.core = to; this.drawn = ''; } } this.settle(still); const ds = scrollY; if (still) { this.ready(); const look = this.key + this.glass().join(); if (this.drawn === look && this.hw === this.window()) return; this.drawn = look; this.hw = this.window(); this.scroll = ds; this.cam.y = 0; this.paint(now, 1); return; }
    const dt = Math.min(.05, (now - this.last) / 1000 || .016); this.last = now; this.T += dt; const T = this.T, move = clamp(ds - this.scroll, -160, 160); this.scroll = ds; if (move) this.used = T;
    const c = this.cam; spring(c, 'x', this.on ? (this.x / this.w - .5) * 16 : 0, 22, 7, dt); spring(c, 'y', ds * .09 + (this.on ? (this.y / this.h - .5) * 12 : 0), 38, 9, dt);
    if (move) { const f = this.f; for (let i = 0; i < f.n; i++) f.v[i] -= move * (.35 + .3 * Math.sin(i * .37)); }
    if (this.held && T - this.held > .28) { const S = this.scene; spring(this, 'hole', S.hold, 30, 8, dt); this.f.spin(this.x, this.y, 90, S.spin); if (S.lift) this.f.push(this.x, this.y, 0, S.lift, 70, .03); if (S.fan) this.heatUp(.05); this.used = T; } else if (this.hole > .4) { this.hole *= Math.exp(-dt * 9); } else this.hole = this.vhole = 0;
    for (const s of this.waves) { s.t += dt; const R = s.t * 230, f = this.f; if (s.t < 1.1) for (let j = 0, i = 0; j < f.h; j++) for (let q = 0; q < f.w; q++, i++) { const dx = q * f.c - s.x, dy = j * f.c - s.y, d = Math.hypot(dx, dy) + .01, g = Math.exp(-(((d - R) / 26) ** 2)) * s.k * Math.exp(-s.t * 2.4) * 190 * dt; f.x[i] += dx / d * g; f.y[i] += dy / d * g; } } this.waves = this.waves.filter((s) => s.t < 3);
    this.f.step(dt); this.scene.step(this, dt, T); for (const m of this.meteors) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.up) m.vx += 60 * dt; else m.vy += 40 * dt; this.f.push(m.x, m.y, m.vx * .12, m.vy * .12, 22, .02); } this.meteors = this.meteors.filter((m) => m.t < m.life);
    this.fdt = dt; this.paint(now);
  }
  // Saturn and the moon travel to their new place when the page changes, and the moon goes behind the score when there is one
  settle(now) {
    const S = this.scene; if (!S.glide) return; let to = this.goal; if (S.follow && this.w <= 700) { const up = this.host.parentElement.querySelector('.signin') ? 1 : 0; if (up !== this.up) { this.up = up; this.core = S.place(this.w, this.h, 0); if (up) this.core[1] = Math.max(this.core[2] + 14, this.h * .07); this.drawn = ''; } return; } if (S.follow && this.w > 700) { const n = this.window()?.parentElement.querySelector('.lens')?.getBoundingClientRect(); if (n) { to = [n.left + n.width / 2, n.top + n.height / 2, n.width * .67]; this.goal = null; this.back = 1; if (this.near) { this.core = to; return; } } else if (this.back) { this.back = this.near = 0; to = this.goal = S.place(this.w, this.h, this.gap); } }
    if (!to) return; const c = this.core, k = now ? 1 : .09; this.core = c.map((v, i) => v + (to[i] - v) * k); if (Math.hypot(to[0] - this.core[0], to[1] - this.core[1]) < 1) { this.core = to; this.goal = null; this.near = this.back; }
  }
  // where the glass is right now
  glass() { const box = this.host.parentElement, r = this.a.getBoundingClientRect(), out = new Float32Array(64), list = this.panes = []; for (const n of box.querySelectorAll('.cards > *, .card, .panel, .spec, #menu, .signin fieldset')) { if (list.length > 15) break; if (box === document.body && n.closest('.preview') || n.parentElement.closest('.card')) continue; const b = n.getBoundingClientRect(); if (b.width < 2 || b.bottom < 0 || b.top > innerHeight) continue; const v = [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top, b.width / 2, b.height / 2]; out.set(v, list.length * 4); list.push(v); } return out; }
  window() { const c = this.host.parentElement?.querySelector('.head > .window'); return c && c.clientWidth && !c.closest('[hidden]') && (this.host.parentElement !== document.body || !c.closest('.preview')) ? c : null; }
  paint(now, still) {
    const { w, h, T, g } = this, gl = this.ready() ? this.gl : null, S0 = this.scene;
    if (gl) {
      if (this.sim) { const n = this.sim.warm < 90 ? (still ? 100 : 5) : this.fdt > .024 ? 2 : 1, [cx, cy, r] = this.core, [u, v] = this.f.at(clamp(cx, 0, w), clamp(cy - r, 0, h)); for (let i = 0; i < n; i++) { this.fT = (this.fT || 40) + 1 / 60; this.sim.step(1 / 60, this.fT, S0.blowing(this), [clamp(u, -160, 160), clamp(-v, -90, 90)], Math.sin(this.fT * .37) * .5 + Math.sin(this.fT * .9 + 1) * .3); } this.sim.warm += n; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); }
      const set = (P, tw, th) => { gl.useProgram(P.p); const u = P.u; gl.uniform2f(u('R'), w, h); gl.uniform2f(u('P'), tw, th); gl.uniform1f(u('T'), T % 5000); gl.uniform1f(u('U'), this.U); gl.uniform2f(u('C'), this.cam.x, this.cam.y); gl.uniform1i(u('F'), 0); gl.uniform4f(u('L'), this.x, this.y, this.hole, 0); gl.uniform3f(u('G'), ...this.core); const s = new Float32Array(16); this.waves.forEach((v, i) => s.set([v.x, v.y, v.t, v.k], i * 4)); gl.uniform4fv(u('S'), s); };
      gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.f.w, this.f.h, 0, gl.RGBA, gl.FLOAT, this.f.out);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.lw, this.lh); set(this.clouds, this.lw, this.lh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.a.width, this.a.height); set(this.stars, this.a.width, this.a.height); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.low); gl.uniform1i(this.stars.u('K'), 1); gl.uniform1f(this.stars.u('DPR'), this.k); if (this.tx) Object.entries(this.tx).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE7 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.stars.u(n), 7 + i); }); if (this.sim) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.sim.s[0].t); gl.uniform1i(this.stars.u('X'), 4); gl.uniform3f(this.stars.u('A'), 0, 0, S0.blowing(this)); } gl.uniform4fv(this.stars.u('B'), this.glass()); gl.uniform1f(this.stars.u('N'), this.kind === 'night' ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const S = this.scene; g.clearRect(0, 0, w, h); const st = !gl && S.still && pic(S.still); if (st) { const k = Math.max(w / st.width, h / st.height); g.drawImage(st, (w - st.width * k) / 2, h - st.height * k, st.width * k, st.height * k); } else if (!gl) { g.drawImage(picture('back' + this.kind + w + 'x' + h, w, h, (q) => { shadeBack(q, w, h, S.back); if (S.stars) stars(q, w, h * S.stars, seeded(5), 900, .35, 1.4, .8, .4); }), 0, 0, w, h); S.back2d?.(this, g); }
    const lead = this.window(), panes = this.panes; S.paint(this, g, T, lead);
    for (const m of this.meteors) { const f = Math.sin(Math.min(1, m.t / m.life) * Math.PI) ** .6, L = m.up ? .2 : .17, q = g.createLinearGradient(m.x, m.y, m.x - m.vx * L, m.y - m.vy * L), hue = m.up ? '255,220,160' : '205,220,255'; q.addColorStop(0, `rgba(255,255,255,${f})`); q.addColorStop(.2, `rgba(${hue},${f * .6})`); q.addColorStop(1, `rgba(${hue},0)`); g.strokeStyle = q; g.lineCap = 'round'; g.lineWidth = m.r * 1.3; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * L, m.y - m.vy * L); g.stroke(); glow(g, m.x, m.y, m.r * 9, hue, f * .8); }
    if (gl && panes?.length) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.92)'; g.beginPath(); for (const b of panes) g.roundRect(b[0] - b[2], b[1] - b[3], b[2] * 2, b[3] * 2, 22); g.fill(); g.globalCompositeOperation = 'source-over'; for (const m of this.meteors) glow(g, m.x, m.y, 46, '190,206,255', .2); }
    S.ground?.(this, g, T); if (gl && panes?.length && S.ground && this.kind !== 'night') { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.86)'; g.beginPath(); for (const b of panes) g.roundRect(b[0] - b[2], b[1] - b[3], b[2] * 2, b[3] * 2, 22); g.fill(); g.globalCompositeOperation = 'source-over'; } if (lead) this.header(lead, T);
  }
  // gas falling into the black hole
  disc(g, T) { const E = this.hole; g.save(); g.translate(this.x, this.y); g.rotate(-.35); g.scale(1, .3); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,${186 + i * 22},${120 + i * 45},${.5 - i * .14})`; g.lineWidth = 3 - i; g.beginPath(); g.arc(0, 0, E * (1.25 + i * .22), T * (3 - i * .6), T * (3 - i * .6) + 4.4); g.stroke(); } g.restore(); }
  moon(g, x, y, r, T) {
    const im = pic('img/moon.webp'); glow(g, x, y, r * 6.4, '176,196,240', .2 + .015 * Math.sin(T * .4)); glow(g, x, y, r * 2.2, '226,232,250', .42); if (im) g.drawImage(im, x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 4; i++) { const u = ((T * (.011 + i * .003) + i * .27) % 1) * 2 - 1, W = r * 3.4; g.save(); g.translate(x + u * W * 1.3 + this.cam.x, y + r * (.55 - i * .34)); g.scale(1, .17); glow(g, 0, 0, W * (.5 + i * .12), '152,164,200', .34 * (1 - u * u)); g.restore(); }
  }
  // The lead header is a clear window, and each scene does something with the score.
  header(c, T) {
    const w = c.clientWidth, h = c.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } else if (c.height !== Math.round(h * k)) c.height = Math.round(h * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const a = c.getBoundingClientRect(), b = this.a.getBoundingClientRect(), n = c.parentElement.querySelector('.lens')?.getBoundingClientRect(); this.busy = !!c.parentElement.querySelector('.lens.wait'); this.scene.header(this, g, w, h, T, n && { x: n.left + n.width / 2 - a.left, y: n.top + n.height / 2 - a.top, r: n.width / 2 });
  }
}
const skies = new Set(), calm = matchMedia('(prefers-reduced-motion: reduce)'); let ticking = 0, lastFrame = 0, moved = 0, liveOn = true;
const skyCue = (what, node) => { if (liveOn && !calm.matches) for (const s of skies) if (s.f && s.host.parentElement?.contains(node || document.body)) s.cue(what, node); };
function tick(now) {
  ticking = skies.size ? requestAnimationFrame(tick) : 0; let busy = false; for (const s of skies) { if (s.host.isConnected) s.shown = true; else if (!s.shown) continue; else { skies.delete(s); s.gl?.getExtension('WEBGL_lose_context')?.loseContext(); continue; } busy ||= s.T - s.used < 2.5; }
  const gap = now - lastFrame; if (!busy && gap < 30) return; lastFrame = now; const still = calm.matches || !liveOn;
  for (const s of skies) { s.frame(now, still); if (!still && busy && s.q > .5) { s.slow = s.slow * .95 + Math.min(gap, 100) * .05; if (s.slow > 27 && s.T > 43) { s.q *= .8; s.slow = 0; } } } // too slow: draw fewer points
  if (!still && now - moved < 400) shine();
}
// The edge of the glass catches light from where you point.
let hand = [0, 0]; function shine() { for (const n of document.querySelectorAll('[data-sky] :is(.cards > *, .card, .panel, .head, .dock, .spec), body[data-lit] :is(.cards > *, .card, .head, .dock)')) { const r = n.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) continue; n.style.setProperty('--lx', hand[0] - r.left + 'px'); n.style.setProperty('--ly', hand[1] - r.top + 'px'); } }
const each = (fn) => { if (liveOn && !calm.matches) for (const s of skies) if (s.f) fn(s); };
addEventListener('pointermove', (e) => { const now = performance.now(), dt = clamp((now - moved) / 1000, .006, .06); moved = now; hand = [e.clientX, e.clientY]; each((s) => s.move(e.clientX, e.clientY, dt)); }, { passive: true });
addEventListener('pointerdown', (e) => { if (e.button) return; const open = !e.target.closest?.('button, a, input, select, textarea, label, .card, .cards > *, .panel, .spec, .menu, .dock, .tabs2, #menu'); each((s) => { s.tap(e.clientX, e.clientY, open); s.held = s.T; }); }, { passive: true });
const letGo = () => each((s) => { if (s.held && s.hole > 8) { s.wave(s.x, s.y, 1.5); } s.held = 0; }); for (const n of ['pointerup', 'pointercancel', 'blur', 'dragstart']) addEventListener(n, letGo, { passive: true });
document.addEventListener('pointerleave', () => each((s) => { s.on = false; s.held = 0; }));
function skyFor(ui) { const kind = SKY[ui.theme]; if (!kind) return ''; liveOn = ui.live !== false; const host = el('div', { className: 'sky ' + kind, 'aria-hidden': 'true' }); skies.add(new LiveSky(kind, host)); if (!ticking) ticking = requestAnimationFrame(tick); return host; }
function hangSky(ui) { liveOn = ui.live !== false; const old = document.querySelector('body > .sky'), kind = SKY[ui.theme]; if (old?.classList.contains(kind)) { for (const s of skies) s.drawn = ''; return; } old?.remove(); if (kind) document.body.prepend(skyFor(ui)); }
const headSky = (ui) => SKY[ui.theme] ? el('canvas', { className: 'window', 'aria-hidden': 'true' }) : '';

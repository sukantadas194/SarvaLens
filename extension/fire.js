// A small fire, worked out the way real fire behaves: hot gas rises, pulls in air, burns its fuel, cools and leaves smoke.
// It is a flow simulation on a 112 by 208 grid, run on the graphics card. That is about as much work as filling a small icon forty times.
const FIRE = { w: 112, h: 208, wide: 2.9, tall: 5.4 };
class FireSim {
  constructor(gl) {
    this.gl = gl; const H = '#version 300 es\nprecision highp float;out vec4 O;uniform sampler2D V,S,P;uniform float T,D,B,W;uniform vec2 A;const vec2 N=vec2(112.,208.);' + NOISE.replace('OCT', '3').replace(/uniform[^;]*;/g, '');
    const Q = {
      // carry the flow along, then push: heat lifts, wind leans, small eddies tear the edges
      move: `void main(){vec2 g=gl_FragCoord.xy,u=g/N;vec2 v=texture(V,(g-texture(V,u).xy*D)/N).xy;vec4 s=texture(S,u);float t=s.x;float L=texture(V,(g-vec2(1,0))/N).y,R=texture(V,(g+vec2(1,0))/N).y,Up=texture(V,(g+vec2(0,1))/N).x,Dn=texture(V,(g-vec2(0,1))/N).x;float w=(R-L)-(Up-Dn);
vec2 gw=vec2(abs(texture(V,(g+vec2(2,0))/N).y)-abs(texture(V,(g-vec2(2,0))/N).y),abs(texture(V,(g+vec2(0,2))/N).x)-abs(texture(V,(g-vec2(0,2))/N).x));gw/=length(gw)+.01;v+=vec2(gw.y,-gw.x)*w*.17;
v.y+=(t*330.-s.z*12.)*D;float e=noise(vec2(g.x*.09,g.y*.07-T*3.4))-.5,e2=noise(vec2(g.x*.21+7.,g.y*.17-T*5.))-.5;v.x+=(e*330.+e2*420.)*min(t,.8)*D*(.35+u.y*1.6);v.x+=(A.x*(.25+u.y*1.6)*(.3+t)+W*u.y*9.)*D*3.;v.y+=A.y*D*1.5;v*=1.-D*.55;v*=smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x);if(g.y<2.)v.y=max(v.y,0.);O=vec4(v,0,1);}`,
      div: `void main(){vec2 g=gl_FragCoord.xy;O=vec4(.5*(texture(V,(g+vec2(1,0))/N).x-texture(V,(g-vec2(1,0))/N).x+texture(V,(g+vec2(0,1))/N).y-texture(V,(g-vec2(0,1))/N).y)-texture(S,g/N).w*1.6,0,0,1);}`,
      press: `void main(){vec2 g=gl_FragCoord.xy;O=vec4((texture(P,(g+vec2(1,0))/N).x+texture(P,(g-vec2(1,0))/N).x+texture(P,(g+vec2(0,1))/N).x*step(g.y,N.y-1.)+texture(P,(g-vec2(0,1))/N).x-texture(S,g/N).x)*.25,0,0,1);}`,
      still: `void main(){vec2 g=gl_FragCoord.xy;O=vec4(texture(V,g/N).xy-.5*vec2(texture(P,(g+vec2(1,0))/N).x-texture(P,(g-vec2(1,0))/N).x,texture(P,(g+vec2(0,1))/N).x-texture(P,(g-vec2(0,1))/N).x),0,1);}`,
      // x: heat, y: fuel, z: smoke, w: how hard it burns here
      burn: `void main(){vec2 g=gl_FragCoord.xy,u=g/N;vec4 s=texture(S,(g-texture(V,u).xy*D)/N);float t=s.x,f=s.y,k=s.z;float x=(u.x-.5)*2.9,b=min(f,D*2.6*(.35+t)*smoothstep(.12,.5,t));f-=b;t+=b*1.9;k+=b*.32*smoothstep(.95,.4,t);t-=D*(1.5+2.1*t*t)*t;t=max(t-D*.22,0.);k*=1.-D*.42;f*=1.-D*.9;
float y=u.y*5.4,base=.12+.5*exp(-x*x*7.),on=smoothstep(.1,.0,abs(y-base*.75)-.13)*smoothstep(.72,.36,abs(x));float n=noise(vec2(x*4.6+3.+sin(T*.7),T*2.3))*.6+noise(vec2(x*11.,T*5.1))*.4;float e=on*smoothstep(.35,.67,n+(B-1.)*.3)*(1.-.35*abs(x));f=max(f,e*(.4+.5*B));t=max(t,e*.86);O=vec4(min(t,1.7),min(f,1.8),min(k,1.),b/max(D,.001)*.02);}`,
    };
    this.q = {}; for (const k in Q) this.q[k] = program(gl, H + Q[k]);
    const tex = () => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, FIRE.w, FIRE.h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
    this.v = [tex(), tex()]; this.s = [tex(), tex()]; this.p = [tex(), tex()]; this.d = tex(); this.warm = 0;
  }
  programs() { return Object.values(this.q); }
  // run one small step. blow: how strongly it is fanned. air: the wind from your pointer. lean: the slow wind of the night.
  step(dt, T, blow, air, lean) {
    const gl = this.gl; gl.viewport(0, 0, FIRE.w, FIRE.h); gl.disable(gl.BLEND);
    const go = (k, to, V, S, P) => { const q = this.q[k]; gl.useProgram(q.p); [V, S, P].forEach((x, i) => { if (!x) return; gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(q.u('VSP'[i]), 4 + i); }); gl.uniform1f(q.u('T'), T % 1000); gl.uniform1f(q.u('D'), dt); gl.uniform1f(q.u('B'), blow); gl.uniform1f(q.u('W'), lean); gl.uniform2f(q.u('A'), air[0], air[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const { v, s, p } = this; go('move', v[1], v[0], s[0]); go('div', this.d, v[1], s[0]); for (let i = 0; i < 16; i++) { go('press', p[1], null, this.d, p[0]); p.reverse(); } go('still', v[0], v[1], null, p[0]); go('burn', s[1], v[0], s[0]); s.reverse(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
// how the hot gas looks: dim red where it cools, orange, then yellow-white where it burns hardest
const FLAME = `vec4 flame(vec2 u){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0);vec4 s=texture(X,u);float t=s.x*smoothstep(1.,.8,u.y),h=smoothstep(.1,1.25,t+s.y*.1);vec3 c=vec3(1.75,.4,.045)*pow(h,1.6)+vec3(1.3,1.05,.22)*pow(h,3.2)+vec3(.4,.6,.5)*pow(h,7.);c+=vec3(.06,.1,.34)*smoothstep(.2,.8,s.y)*smoothstep(.12,.03,u.y)*.4;return vec4(c,s.z);}`;

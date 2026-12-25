// WebGL2 son işlem: zaman geçişinin su halkası, ışıma, gren, kararma. WebGL2 yoksa 2B yedeğe düşer.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D A, B; uniform vec2 R, C; uniform float rad, mixing, T, iris, grain, under, calm, fade, flash;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 S(sampler2D s, vec2 u){ u=clamp(u,.001,.999); vec3 c=texture(s,u).rgb; vec3 g=textureLod(s,u,3.6).rgb*.6+textureLod(s,u,5.2).rgb*.4; return mix(c,g,.13)+max(g-.52,0.)*.34; }
void main(){
  float as=R.x/R.y; vec2 d=(v-C)*vec2(as,1.); float dist=length(d);
  vec2 u=v;
  u+=under*calm*vec2(sin(v.y*21.+T*1.7),cos(v.x*17.+T*1.3))*.0016;
  vec3 c;
  if(mixing>.5){
    float w=n(vec2(atan(d.y,d.x)*3.,T*2.))*.05+n(v*vec2(as,1.)*9.)*.05;
    float e=dist+w-rad; float ring=exp(-e*e*190.);
    vec2 off=normalize(d+1e-5)*ring*.034*sin(e*62.)*calm;
    float m=smoothstep(.022,-.022,e);
    vec3 a=S(A,u+off), b=S(B,u+off);
    b.r=mix(b.r,S(B,u+off*1.8).r,ring);
    c=mix(a,b,m)+ring*.075;
  } else c=S(A,u);
  float vg=dot((v-.5)*vec2(1.05,1.12),(v-.5)*vec2(1.05,1.12)); c*=1.-vg*1.05;
  float ir=smoothstep(1.35-iris*1.12,.5-iris*.46,dist); c*=mix(1.,ir,step(.001,iris));
  float l=dot(c,vec3(.3,.59,.11));
  c+=(h(v*R+fract(T)*917.)-.5)*grain*(1.1-l);
  c+=(h(v*R*1.7+fract(T*1.3)*311.)-.5)/255.;
  c=mix(c,vec3(.93,.92,.87),flash);
  o=vec4(c*fade,1.);
}`;

export class Post {
  constructor(canvas) {
    this.cv = canvas;
    const gl = (this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }));
    this.ok = false;
    if (!gl) { this.ctx = canvas.getContext('2d', { alpha: false }); return; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => this.init());
    this.init();
  }
  init() {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); return o; };
    const pr = (this.pr = gl.createProgram()); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const k of ['A', 'B', 'R', 'C', 'rad', 'mixing', 'T', 'iris', 'grain', 'under', 'calm', 'fade', 'flash']) this.u[k] = gl.getUniformLocation(pr, k);
    this.tex = [0, 1].map((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; });
    gl.uniform1i(this.u.A, 0); gl.uniform1i(this.u.B, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.ok = true;
  }
  draw(A, B, o) {
    const W = this.cv.width, H = this.cv.height;
    if (!this.gl) {
      const c = this.ctx; c.globalAlpha = 1; c.drawImage(A, 0, 0, W, H);
      if (B) { c.save(); c.beginPath(); c.arc(o.cx * W, o.cy * H, o.rad * H, 0, 7); c.clip(); c.drawImage(B, 0, 0, W, H); c.restore(); }
      const g = c.createRadialGradient(o.cx * W, o.cy * H, H * 0.15, W / 2, H / 2, Math.max(W, H) * (0.75 - o.iris * 0.4)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.5 + o.iris * 0.5})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (o.flash > 0) { c.fillStyle = `rgba(237,235,222,${o.flash})`; c.fillRect(0, 0, W, H); }
      if (o.fade < 1) { c.fillStyle = `rgba(0,0,0,${1 - o.fade})`; c.fillRect(0, 0, W, H); }
      return;
    }
    if (!this.ok) return;
    const gl = this.gl, u = this.u;
    gl.viewport(0, 0, W, H);
    [A, B].forEach((s, i) => { if (!s) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); });
    gl.uniform2f(u.R, W, H); gl.uniform2f(u.C, o.cx, 1 - o.cy); gl.uniform1f(u.mixing, B ? 1 : 0);
    for (const k of ['rad', 'T', 'iris', 'grain', 'under', 'calm', 'fade', 'flash']) gl.uniform1f(u[k], k === 'T' ? o.T % 100 : o[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

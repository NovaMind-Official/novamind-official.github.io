/* Phraortes · G3D — compact WebGL2 renderer for realistic 3D artifacts
   Physically-flavoured shading (GGX-lite + fresnel + hemisphere ambient + env reflection), soft PCF shadows, fog, ACES tone-map.
   const r = G3D.create(wrap,{height:300,bg:[.04,.035,.03]}); if(!r) → fallback.
   Per frame:  r.begin(); r.draw(geo, matrix, {c:[r,g,b],rough,metal,em:[..],a,sh:false}); … r.end();
   Overlay 2D (labels): r.ov (ctx in CSS px) + r.proj([x,y,z]) → [sx,sy,depth] */
(function () {
"use strict";
if (window.G3D) return;
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
const M = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (fa + n) / (n - fa); o[11] = -1; o[14] = 2 * fa * n / (n - fa); return o },
  ortho(l, r, b, t, n, f) { const o = M.id(); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); return o },
  look(e, c, u) { const z = V.nrm(V.sub(e, c)), x = V.nrm(V.cross(u, z)), y = V.cross(z, x), o = M.id(); o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[12] = -V.dot(x, e); o[13] = -V.dot(y, e); o[14] = -V.dot(z, e); return o },
  T(x, y, z) { const o = M.id(); o[12] = x; o[13] = y; o[14] = z; return o },
  S(x, y, z) { const o = M.id(); o[0] = x; o[5] = y == null ? x : y; o[10] = z == null ? x : z; return o },
  RX(a) { const c = Math.cos(a), s = Math.sin(a), o = M.id(); o[5] = c; o[6] = s; o[9] = -s; o[10] = c; return o },
  RY(a) { const c = Math.cos(a), s = Math.sin(a), o = M.id(); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; return o },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a), o = M.id(); o[0] = c; o[1] = s; o[4] = -s; o[5] = c; return o },
  /* translate · rotY · rotX · rotZ · scale */
  trs(p, r, s) { let m = M.T(p[0], p[1], p[2]); if (r) { if (r[1]) m = M.mul(m, M.RY(r[1])); if (r[0]) m = M.mul(m, M.RX(r[0])); if (r[2]) m = M.mul(m, M.RZ(r[2])) } if (s) m = M.mul(m, typeof s === "number" ? M.S(s) : M.S(s[0], s[1], s[2])); return m },
  /* unit cylinder (y∈[-.5,.5], r=1) placed between a and b with radius rad */
  between(a, b, rad) {
    const d = V.sub(b, a), l = V.len(d) || 1e-6, y = V.mul(d, 1 / l), h = Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = V.nrm(V.cross(h, y)), z = V.cross(y, x), mid = V.mul(V.add(a, b), .5), o = M.id();
    o[0] = x[0] * rad; o[1] = x[1] * rad; o[2] = x[2] * rad; o[4] = y[0] * l; o[5] = y[1] * l; o[6] = y[2] * l; o[8] = z[0] * rad; o[9] = z[1] * rad; o[10] = z[2] * rad; o[12] = mid[0]; o[13] = mid[1]; o[14] = mid[2]; return o
  },
  nm3(m) { /* normal matrix for rotation·non-uniform-scale (orthogonal columns): column / |column|² */
    const o = new Float32Array(9); for (let c = 0; c < 3; c++) { const x = m[c * 4], y = m[c * 4 + 1], z = m[c * 4 + 2], l = x * x + y * y + z * z || 1; o[c * 3] = x / l; o[c * 3 + 1] = y / l; o[c * 3 + 2] = z / l } return o
  },
  tp(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]] }
};
const VS = `#version 300 es
in vec3 aP;in vec3 aN;in vec2 aT;uniform mat4 uM,uVP,uL;uniform mat3 uNm;uniform float uTime,uSway;out vec3 vW;out vec3 vN;out vec4 vS;out vec2 vT;
void main(){vec4 w=uM*vec4(aP,1.);
if(uSway>0.){float k=uSway*aT.y;w.x+=(sin(uTime*1.7+w.x*.9+w.z*.6)+.35*sin(uTime*3.9+w.z*2.1))*k;w.z+=cos(uTime*1.3+w.x*.7)*k*.5;}
vW=w.xyz;vN=normalize(uNm*aN);vS=uL*w;vT=aT;gl_Position=uVP*w;}`;
const SVS = `#version 300 es
in vec3 aP;uniform mat4 uM,uL;void main(){gl_Position=uL*uM*vec4(aP,1.);}`;
const SFS = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vW;in vec3 vN;in vec4 vS;in vec2 vT;out vec4 o;
uniform vec3 uC,uE,uCam,uLd,uLc,uSky,uGnd,uFog;uniform float uR,uMt,uA,uFogD,uShOn,uGround,uTexOn,uRim;uniform sampler2DShadow uSh;uniform sampler2D uTex;uniform float uSS;uniform float uUl;uniform float uTime,uWater;uniform vec3 uPP[4],uPC[4],uSun;
float shadow(vec3 n){vec3 p=vS.xyz/vS.w*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
 float b=.0009+.0035*(1.-max(dot(n,uLd),0.));float s=0.;vec2 ts=vec2(uSS);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(uSh,vec3(p.xy+vec2(float(i),float(j))*ts*1.6,p.z-b));
 float edge=smoothstep(.0,.06,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));return mix(1.,s/9.,edge);}
void main(){
 vec3 n=normalize(vN);vec3 vv=uCam-vW;float dist=length(vv);vec3 v=vv/dist;if(dot(n,v)<0.)n=-n;
 vec3 base=uC;if(uTexOn>.5)base=texture(uTex,vT).rgb;base=pow(base,vec3(2.2));
 if(uUl>.5){o=vec4(texture(uTex,vT).rgb,1.);return;}
 if(uWater>.5){vec2 q=vW.xz;vec2 d=vec2(0.);
  d+=vec2(.9,.4)*cos(dot(q,vec2(.9,.4))*2.1+uTime*1.3);d+=vec2(-.5,.85)*cos(dot(q,vec2(-.5,.85))*3.7+uTime*1.9)*.6;d+=vec2(.2,1.)*cos(dot(q,vec2(.2,1.))*7.3+uTime*2.7)*.35;d+=vec2(1.,-.2)*cos(dot(q,vec2(1.,-.2))*13.1-uTime*3.3)*.2;
  n=normalize(vec3(-d.x*.11,1.,-d.y*.11));}
 float nl=max(dot(n,uLd),0.);float sh=mix(1.,shadow(n),uShOn);
 vec3 h=normalize(uLd+v);float nh=max(dot(n,h),0.);float rr=clamp(uR,.06,1.);float a2=rr*rr*rr*rr;float pw=2./(a2+.0004)-2.;
 float vh=clamp(dot(v,h),0.,1.);vec3 f0=mix(vec3(.04),base,uMt);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 float spec=pow(nh,pw)*(pw+8.)/25.13*nl;
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5);
 vec3 diff=base*(1.-uMt)*(uLc*nl*sh+amb*.6);
 vec3 rf=reflect(-v,n);vec3 env=mix(uGnd,uSky,clamp(rf.y*.5+.5,0.,1.))*(.35+.65*(1.-rr));
 float fr=pow(1.-max(dot(n,v),0.),5.);
 float nv=max(dot(n,v),0.);vec3 Fe=f0+(max(vec3(1.-rr),f0)-f0)*pow(1.-nv,5.);vec3 sp=F*(spec*uLc*sh)+env*Fe*(.4+.6*sh)+uSky*fr*uRim*(1.-rr);
 vec3 col=diff+sp+uE;float al=uA;
 for(int i=0;i<4;i++){vec3 L=uPP[i]-vW;float d2=dot(L,L);vec3 l=L*inversesqrt(d2+1e-4);float k=max(dot(n,l),0.)*.85+.15;float at=1./(1.+d2*1.1);col+=base*uPC[i]*k*at;col+=uPC[i]*pow(max(dot(n,normalize(l+v)),0.),pw*.5+2.)*(1.-rr)*at*.6;}
 if(uWater>.5){float fw=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 skyc=pow(uFog,vec3(2.2));col=mix(col,skyc*1.25,fw*.75);col+=uLc*pow(max(dot(reflect(-v,n),uSun),0.),180.)*2.5;}
 float gf=0.;if(uGround>.5){float r=length(vW.xz)/uGround;gf=smoothstep(.45,1.,r);col=base*(uLc*nl*sh*.62+amb*.5)+env*.03;}
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));
 float hz=exp(-max(vW.y,0.)*.16);float f=max(1.-exp(-dist*uFogD*(.45+.9*hz)),gf);
 float sg=pow(max(dot(-v,uSun),0.),8.);vec3 fogc=uFog+uLc*sg*.13;col=mix(col,fogc,clamp(f,0.,1.));
 o=vec4(col,al);}`;
function sh(gl, t, src) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
function prog(gl, v, f) { const p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, "aP"); gl.bindAttribLocation(p, 1, "aN"); gl.bindAttribLocation(p, 2, "aT"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return { p, u } }

/* geometry builders → {P:[],N:[],T:[],I:[]} */
function sphereData(la, lo) { const P = [], N = [], T = [], I = []; for (let i = 0; i <= la; i++) { const th = i / la * Math.PI, y = Math.cos(th), r = Math.sin(th); for (let j = 0; j <= lo; j++) { const ph = j / lo * Math.PI * 2, x = r * Math.cos(ph), z = r * Math.sin(ph); P.push(x, y, z); N.push(x, y, z); T.push(j / lo, i / la) } } for (let i = 0; i < la; i++)for (let j = 0; j < lo; j++) { const a = i * (lo + 1) + j, b = a + lo + 1; I.push(a, b, a + 1, b, b + 1, a + 1) } return { P, N, T, I } }
function boxData() { const P = [], N = [], T = [], I = [], F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]; F.forEach(f => { const n = f[0], u = f[1], v = f[2], b = P.length / 3;[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => { P.push((n[0] + u[0] * q[1] + v[0] * q[0]) * .5, (n[1] + u[1] * q[1] + v[1] * q[0]) * .5, (n[2] + u[2] * q[1] + v[2] * q[0]) * .5); N.push(n[0], n[1], n[2]); T.push(q[0] * .5 + .5, q[1] * .5 + .5) }); I.push(b, b + 1, b + 2, b, b + 2, b + 3) }); return { P, N, T, I } }
function planeData() { return { P: [-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5], N: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], T: [0, 0, 1, 0, 1, 1, 0, 1], I: [0, 2, 1, 0, 3, 2] } }
/* surface of revolution: profile=[[radius,y],…] bottom→top, smooth normals */
function latheData(pr, seg) {
  const P = [], N = [], T = [], I = [], n = pr.length, nr = [];
  for (let i = 0; i < n; i++) { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; nr.push([dy / l, -dx / l]) }
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const ph = j / seg * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph); P.push(pr[i][0] * c, pr[i][1], pr[i][0] * s); const q = nr[i]; N.push(q[0] * c, q[1], q[0] * s); T.push(j / seg, i / (n - 1)) }
  for (let i = 0; i < n - 1; i++)for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1) } return { P, N, T, I }
}

function create(wrap, o) {
  o = o || {};
  const cv = document.createElement("canvas"), ov = document.createElement("canvas");
  cv.style.cssText = "display:block;width:100%;touch-action:pan-y;position:relative"; ov.style.cssText = "position:absolute;left:0;top:0;width:100%;pointer-events:none";
  wrap.style.position = wrap.style.position || "relative"; wrap.appendChild(cv); wrap.appendChild(ov);
  let gl = null; try { gl = cv.getContext("webgl2", { antialias: true, alpha: !!o.alpha, powerPreference: "high-performance", preserveDrawingBuffer: !!o.keep }) } catch (e) { }
  if (!gl) { cv.remove(); ov.remove(); return null }
  let P, SP;
  try { P = prog(gl, VS, FS); SP = prog(gl, SVS, SFS) } catch (e) { console.warn("[G3D]", e); cv.remove(); ov.remove(); return null }
  const R = { gl, cv, ov, ovc: ov.getContext("2d"), w: 300, h: o.height || 300, dpr: 1, V, M, bg: o.bg || [.045, .04, .035], list: [], cam: { t: [0, 0, 0], d: 6, yaw: .6, pitch: .35, fov: .72 }, light: { dir: V.nrm(o.ldir || [.5, .9, .35]), col: o.lcol || [2.3, 2.1, 1.9], sky: o.sky || [.5, .58, .78], gnd: o.gnd || [.09, .075, .06] }, shadowR: o.shadowR || 5, fogD: o.fog == null ? .02 : o.fog, userT: 0, tmat: null };
  /* shadow map */
  const SZ = o.shadow || 1024, dt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SZ, SZ, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const dummy = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dummy); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); gl.activeTexture(gl.TEXTURE0);
  /* geometry */
  function upload(d) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const buf = new Float32Array(d.P.length / 3 * 8); for (let i = 0; i < d.P.length / 3; i++) { buf.set([d.P[i * 3], d.P[i * 3 + 1], d.P[i * 3 + 2], d.N[i * 3], d.N[i * 3 + 1], d.N[i * 3 + 2], d.T[i * 2], d.T[i * 2 + 1]], i * 8) } const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(d.I), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: d.I.length, d } }
  const G = R.geo = { sphere: upload(sphereData(28, 44)), sphereLo: upload(sphereData(8, 12)), box: upload(boxData()), plane: upload(planeData()), cyl: upload(latheData([[0, -.5], [1, -.5], [1, .5], [0, .5]], 36)), lathe(pr, seg) { return upload(latheData(pr, seg || 56)) } };
  /* make cylinder caps flat: rebuild with proper normals */
  (function () { const P = [], N = [], T = [], I = [], seg = 40; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c, -.5, s, c, .5, s); N.push(c, 0, s, c, 0, s); T.push(j / seg, 0, j / seg, 1) } for (let j = 0; j < seg; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } let b = P.length / 3; P.push(0, .5, 0); N.push(0, 1, 0); T.push(.5, .5); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; P.push(Math.cos(a), .5, Math.sin(a)); N.push(0, 1, 0); T.push(0, 0) } for (let j = 0; j < seg; j++)I.push(b, b + 2 + j, b + 1 + j); b = P.length / 3; P.push(0, -.5, 0); N.push(0, -1, 0); T.push(.5, .5); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; P.push(Math.cos(a), -.5, Math.sin(a)); N.push(0, -1, 0); T.push(0, 0) } for (let j = 0; j < seg; j++)I.push(b, b + 1 + j, b + 2 + j); G.cyl = upload({ P, N, T, I }) })();
  R.tex = function (canvasOrImg, rep) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvasOrImg); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(gl.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.activeTexture(gl.TEXTURE0); return t };
  R.retex = function (t, src) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0) };
  function fit() { const d = o.dpr || Math.min(window.devicePixelRatio || 1, 2), w = wrap.clientWidth || 300, h = typeof o.height === "function" ? o.height(w) : (o.height || 300); R.w = w; R.h = h; R.dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + "px"; ov.width = Math.round(w * d); ov.height = Math.round(h * d); ov.style.height = h + "px"; R.ovc.setTransform(d, 0, 0, d, 0, 0); R.onresize && R.onresize() }
  if (window.ResizeObserver) { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(fit, 30) }).observe(wrap) } else addEventListener("resize", fit);
  fit(); R.fit = fit;
  R.begin = function () { R.list.length = 0; R.ovc.clearRect(0, 0, R.w, R.h) };
  R.stat = []; R.hold = false;
  R.draw = function (geo, m, mat) { (R.hold ? R.stat : R.list).push([geo, m, mat || {}]) };
  /* helpers */
  let TID = 0;
  /* merge many primitives (built-in geometry only) into a few static meshes grouped by material → thousands of objects, a handful of draw calls */
  R.bake = function (items) {
    const groups = new Map();
    items.forEach(it => {
      const g = it[0].d, m = it[1], mat = it[2]; if (!g) return; const key = mat.key || JSON.stringify([mat.c, mat.rough, mat.metal, mat.em, mat.a, mat.sh, mat.rs, mat.ground, mat.rim, mat.unlit, mat.sway, mat.water]) + (mat.tex ? (mat.tex._id || (mat.tex._id = ++TID)) : 0);
      let Gp = groups.get(key); if (!Gp) { Gp = { mat, P: [], N: [], T: [], I: [] }; groups.set(key, Gp) }
      const nm = M.nm3(m), o = Gp.P.length / 3, su = mat.uvs ? mat.uvs[0] : 1, sv = mat.uvs ? mat.uvs[1] : 1;
      for (let i = 0; i < g.P.length / 3; i++) { const x = g.P[i * 3], y = g.P[i * 3 + 1], z = g.P[i * 3 + 2], a = g.N[i * 3], b = g.N[i * 3 + 1], c = g.N[i * 3 + 2]; Gp.P.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); let nx = nm[0] * a + nm[3] * b + nm[6] * c, ny = nm[1] * a + nm[4] * b + nm[7] * c, nz = nm[2] * a + nm[5] * b + nm[8] * c; const l = Math.hypot(nx, ny, nz) || 1; Gp.N.push(nx / l, ny / l, nz / l); Gp.T.push(g.T[i * 2] * su, g.T[i * 2 + 1] * sv) }
      for (let i = 0; i < g.I.length; i++) Gp.I.push(g.I[i] + o)
    });
    groups.forEach(Gp => { const mt = Object.assign({}, Gp.mat); delete mt.uvs; R.stat.push([upload(Gp), M.id(), mt]) })
  };
  R.mesh = function (d) { return upload(d) };
  R.limb = function (a, b, rad, mat, caps) { R.draw(G.cyl, M.between(a, b, rad), mat); if (caps !== false) { R.draw(G.sphereLo === null ? G.sphere : G.sphere, M.trs(a, null, rad), mat); R.draw(G.sphere, M.trs(b, null, rad), mat) } };
  R.sphere = function (p, rad, mat) { R.draw(G.sphere, M.trs(p, null, rad), mat) };
  R.box = function (p, s, mat, rot) { R.draw(G.box, M.trs(p, rot, s), mat) };
  R.ground = function (size, col, mat) { R.draw(G.plane, M.trs([R.cam.t[0], 0, R.cam.t[2]], null, [size * 2, 1, size * 2]), Object.assign({ c: col || [.16, .15, .14], rough: .85, ground: size }, mat)) };
  function camPos() { const c = R.cam, cp = Math.cos(c.pitch); return [c.t[0] + c.d * cp * Math.sin(c.yaw), c.t[1] + c.d * Math.sin(c.pitch), c.t[2] + c.d * cp * Math.cos(c.yaw)] }
  R.camPos = camPos;
  let VP = M.id();
  R.proj = function (p) { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * .5 + .5) * R.w, (1 - (y / w * .5 + .5)) * R.h, w] };
  R.ray = function (sx, sy) { /* world ray from screen px */ const inv = invert(VP), nx = sx / R.w * 2 - 1, ny = 1 - sy / R.h * 2, a = unproj(inv, nx, ny, -1), b = unproj(inv, nx, ny, 1); return { o: a, d: V.nrm(V.sub(b, a)) } };
  function unproj(m, x, y, z) { const v = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]], w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [v[0] / w, v[1] / w, v[2] / w] }
  function invert(m) { const o = new Float32Array(16), a = m; const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14]; let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; d = 1 / d; o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d; o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d; o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d; o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d; return o }
  function setMat(u, m, mat) {
    const c = mat.c || [.8, .8, .8], e = mat.em || [0, 0, 0];
    gl.uniformMatrix4fv(u.uM, false, m); if (u.uNm) gl.uniformMatrix3fv(u.uNm, false, M.nm3(m));
    if (u.uC) { gl.uniform3f(u.uC, c[0], c[1], c[2]); gl.uniform3f(u.uE, e[0], e[1], e[2]); gl.uniform1f(u.uR, mat.rough == null ? .5 : mat.rough); gl.uniform1f(u.uMt, mat.metal || 0); gl.uniform1f(u.uA, mat.a == null ? 1 : mat.a); gl.uniform1f(u.uShOn, mat.rs === false ? 0 : 1); gl.uniform1f(u.uGround, mat.ground || 0); gl.uniform1f(u.uTexOn, mat.tex ? 1 : 0); gl.uniform1f(u.uRim, mat.rim == null ? .12 : mat.rim); gl.uniform1f(u.uUl, mat.unlit ? 1 : 0); gl.uniform1f(u.uSway, mat.sway || 0); gl.uniform1f(u.uWater, mat.water ? 1 : 0) }
  }
  R.end = function () {
    const c = R.cam, L = R.light, W = Math.round(R.w * R.dpr), H = Math.round(R.h * R.dpr), eye = camPos();
    const proj = M.persp(c.fov, R.w / R.h, R.near || .1, R.far || 120), view = M.look(eye, c.t, [0, 1, 0]); VP = M.mul(proj, view);
    const lp = V.add(c.t, V.mul(L.dir, 14)), LV = M.mul(M.ortho(-R.shadowR, R.shadowR, -R.shadowR, R.shadowR, 1, 32), M.look(lp, c.t, Math.abs(L.dir[1]) > .98 ? [0, 0, 1] : [0, 1, 0]));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    /* shadow pass */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(SP.p); gl.uniformMatrix4fv(SP.u.uL, false, LV); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.disable(gl.CULL_FACE);
    const ALL = R.stat.length ? R.stat.concat(R.list) : R.list;
    ALL.forEach(it => { const mt = it[2]; if (mt.sh === false || mt.ground || (mt.a != null && mt.a < .99)) return; gl.uniformMatrix4fv(SP.u.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawElements(gl.TRIANGLES, it[0].n, gl.UNSIGNED_INT, 0) });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    /* main pass */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(o.alpha ? 0 : R.bg[0], o.alpha ? 0 : R.bg[1], o.alpha ? 0 : R.bg[2], o.alpha ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.p); const u = P.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uL, false, LV); gl.uniform3f(u.uCam, eye[0], eye[1], eye[2]); gl.uniform3f(u.uLd, L.dir[0], L.dir[1], L.dir[2]); gl.uniform3f(u.uLc, L.col[0], L.col[1], L.col[2]); gl.uniform3f(u.uSky, L.sky[0], L.sky[1], L.sky[2]); gl.uniform3f(u.uGnd, L.gnd[0], L.gnd[1], L.gnd[2]); gl.uniform3f(u.uFog, R.bg[0], R.bg[1], R.bg[2]); gl.uniform1f(u.uFogD, R.fogD); gl.uniform1f(u.uSS, 1 / SZ);
    const pp = new Float32Array(12), pc = new Float32Array(12); (R.lights || []).slice(0, 4).forEach((l, i) => { pp.set(l.p, i * 3); pc.set(l.c, i * 3) });
    gl.uniform3fv(u['uPP[0]'], pp); gl.uniform3fv(u['uPC[0]'], pc); gl.uniform1f(u.uTime, R.time || 0); const sn = V.nrm(R.sun || [0, .2, -1]); gl.uniform3f(u.uSun, sn[0], sn[1], sn[2]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dt); gl.uniform1i(u.uSh, 0); gl.uniform1i(u.uTex, 1);
    const op = [], tr = []; ALL.forEach(it => (it[2].a != null && it[2].a < .99 ? tr : op).push(it));
    gl.disable(gl.BLEND); op.forEach(it => { setMat(u, it[1], it[2]); if (it[2].tex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, it[2].tex); gl.activeTexture(gl.TEXTURE0) } gl.bindVertexArray(it[0].vao); gl.drawElements(gl.TRIANGLES, it[0].n, gl.UNSIGNED_INT, 0) });
    if (tr.length) { tr.sort((a, b) => V.len(V.sub([b[1][12], b[1][13], b[1][14]], eye)) - V.len(V.sub([a[1][12], a[1][13], a[1][14]], eye))); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); tr.forEach(it => { setMat(u, it[1], it[2]); gl.bindVertexArray(it[0].vao); gl.drawElements(gl.TRIANGLES, it[0].n, gl.UNSIGNED_INT, 0) }); gl.depthMask(true); gl.disable(gl.BLEND) }
    gl.bindVertexArray(null);
    /* soft vignette on the overlay */
    const x = R.ovc, vg = x.createRadialGradient(R.w / 2, R.h / 2, Math.min(R.w, R.h) * .35, R.w / 2, R.h / 2, Math.max(R.w, R.h) * .78); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); x.save(); x.globalCompositeOperation = "destination-over"; x.fillStyle = vg; x.fillRect(0, 0, R.w, R.h); x.restore();
  };
  /* orbit controls: horizontal drag rotates, vertical drag scrolls the page (unless lockV), pinch/wheel zooms */
  R.orbit = function (op) {
    op = op || {}; const ps = new Map(); let lastD = 0, mode = null, sx = 0, sy = 0;
    cv.style.touchAction = op.free ? "none" : "pan-y";
    cv.addEventListener("pointerdown", e => { ps.set(e.pointerId, [e.clientX, e.clientY]); sx = e.clientX; sy = e.clientY; mode = null; if (ps.size === 2) { const a = [...ps.values()]; lastD = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); mode = "pinch" } try { cv.setPointerCapture(e.pointerId) } catch (er) { } });
    cv.addEventListener("pointermove", e => {
      if (!ps.has(e.pointerId)) return; const p = ps.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; ps.set(e.pointerId, [e.clientX, e.clientY]); R.userT = performance.now();
      if (ps.size === 2) { const a = [...ps.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (lastD) R.cam.d = Math.max(op.minD || 2, Math.min(op.maxD || 14, R.cam.d * lastD / d)); lastD = d; return }
      if (!mode) { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 6) return; mode = (op.free || Math.abs(e.clientX - sx) > Math.abs(e.clientY - sy)) ? "rot" : "scroll" }
      if (mode === "rot") { R.cam.yaw -= dx * .008; R.cam.pitch = Math.max(op.minP == null ? -.1 : op.minP, Math.min(op.maxP == null ? 1.35 : op.maxP, R.cam.pitch + dy * .006)) }
    });
    const up = e => { ps.delete(e.pointerId); lastD = 0; if (!ps.size) { if (mode == null && op.onTap) { const r = cv.getBoundingClientRect(); op.onTap(e.clientX - r.left, e.clientY - r.top) } mode = null } };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", e => { if (!e.ctrlKey && !op.wheel) return; e.preventDefault(); R.cam.d = Math.max(op.minD || 2, Math.min(op.maxD || 14, R.cam.d * (1 + e.deltaY * .001))) }, { passive: false });
  };
  R.idle = () => performance.now() - R.userT > 2500;
  return R;
}
window.G3D = { create, V, M };
})();

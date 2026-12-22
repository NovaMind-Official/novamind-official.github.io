/* Phraortes · Space Lab — procedural Earth, Solar System and Galaxy (own WebGL2 engine, no textures downloaded).
   Planets are baked once on the GPU into cube maps (continents, biomes, craters, gas bands, clouds, city lights), then lit in real time
   with ray-marched atmospheres, cloud shadows, ocean glints, Saturn's shadowed rings, a 120k-star spiral galaxy, MSAA + HDR bloom + ACES.
   Public: window.PHR_SPACE = { create(wrap, cfg, opts) → S, SCENES }.  S: setScene, focus, setSpeed, cinematic, renderAt, snapshot, resize, destroy. */
(function () {
"use strict";
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
function rng(s) { let a = s >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v) }

/* ───────── matrices (column-major) ───────── */
const M = {
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (fa + n) / (n - fa); o[11] = -1; o[14] = 2 * fa * n / (n - fa); return o },
  look(e, c, up) { let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]) },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
  T(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]) },
  S(k) { return new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]) },
  RY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]) },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) }
};
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c] };
const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]] };
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
/* world vector → object space of a body whose model is RZ(tilt)·RY(spin) */
const toObj = (v, tilt, spin) => rotY(rotZ(v, -tilt), -spin);

/* ───────── GLSL ───────── */
const HEAD = `#version 300 es\nprecision highp float;precision highp int;precision highp samplerCube;\n`;
const NOISE = `
vec3 h33(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453123);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(dot(h33(i),f),dot(h33(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h33(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h33(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
 mix(mix(dot(h33(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h33(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h33(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h33(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
const mat3 RM=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<10;i++){if(i>=o)break;s+=a*gn(p);p=RM*p*2.03;a*=.5;}return s+.5;}
float rdg(vec3 p,int o){float a=.5,s=0.,w=1.;for(int i=0;i<8;i++){if(i>=o)break;float n=1.-abs(gn(p)*1.7);n*=n;s+=a*n*w;w=clamp(n*2.,0.,1.);p=RM*p*2.1;a*=.5;}return s;}
float h11(float x){return fract(sin(x*127.1+11.7)*43758.5453);}
float vn1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f);}
`;
const RINGS = `
float ringDen(float r){float x=(r-1.24)/1.04;if(x<0.||x>1.)return 0.;
 float d=0.;d+=smoothstep(0.,.04,x)*(1.-smoothstep(.08,.12,x))*.06;
 d+=smoothstep(.1,.14,x)*(1.-smoothstep(.3,.34,x))*.26;
 d+=smoothstep(.3,.34,x)*(1.-smoothstep(.6,.62,x))*.92;
 d+=smoothstep(.67,.70,x)*(1.-smoothstep(.93,.96,x))*.62;
 d*=1.-.9*smoothstep(.9,.905,x)*(1.-smoothstep(.915,.92,x));
 d*=.62+.55*vn1(x*340.)+.25*vn1(x*1100.)-.2; d*=.8+.4*vn1(x*60.);
 return clamp(d,0.,1.);}
`;
const BG_VS = `${HEAD}out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
const BG_FS = HEAD + NOISE + `
in vec2 vU;out vec4 o;uniform vec3 uFwd,uRight,uUp,uSunDir;uniform float uTanF,uAsp,uMW,uTime,uSunSize,uDeep;
vec3 hs(vec3 p){uvec3 q=uvec3(ivec3(floor(p))+ivec3(8000));q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;return vec3(q)*(2./4294967295.)-1.;}
float stars(vec3 rd,float sc,float dens,float bri){vec3 p=rd*sc;float px=length(fwidth(p));vec3 id=floor(p),f=fract(p)-.5;vec3 h=hs(p);if(h.x*.5+.5>dens)return 0.;
 vec3 c=h*.32;float d=length(f-c);float r=max(.035,px*.7);float a=smoothstep(r,0.,d);
 float m=(h.y*.5+.5);return a*bri*(.25+m*m*m*4.);}
vec3 starCol(vec3 rd,float sc){vec3 id=floor(rd*sc);float t=hs(id+7.3).z*.5+.5;return mix(vec3(1.,.62,.38),mix(vec3(1.,.93,.82),vec3(.62,.76,1.),smoothstep(.45,1.,t)),smoothstep(0.,.5,t));}
void main(){
 vec2 q=vU*2.-1.;vec3 rd=normalize(uFwd+q.x*uTanF*uAsp*uRight+q.y*uTanF*uUp);
 vec3 gnrm=normalize(vec3(.34,.88,.33)),gc=normalize(vec3(.75,-.12,.64));
 float lat=dot(rd,gnrm);float band=exp(-lat*lat*16.)*uMW;float bulge=pow(max(dot(rd,gc),0.),5.)*uMW;
 float dens=fbm(rd*6.+2.,5);float lane=smoothstep(.52,.8,fbm(rd*vec3(4.,9.,4.)+8.,4))*band*.8;
 vec3 col=vec3(0.);
 vec3 mw=mix(vec3(.50,.58,.85),vec3(1.,.78,.5),clamp(bulge*1.4,0.,1.));
 col+=mw*(band*(.14+.14*dens)+bulge*.2)*(1.-lane*.7);
 float neb=fbm(rd*2.6+vec3(4.,1.,7.),6);float nm=smoothstep(.5,.85,neb)*(.25+band*1.6);
 col+=nm*mix(vec3(.55,.12,.30),vec3(.12,.28,.7),fbm(rd*1.7+3.,3))*.07*(.5+uDeep);
 float dn=1.+band*3.;float s=0.;vec3 sc=vec3(0.);
 float s1=stars(rd,95.,.022*dn,2.2);sc+=s1*starCol(rd,95.);
 float s2=stars(rd,210.,.022*dn,1.6);sc+=s2*starCol(rd,210.);
 float s3=stars(rd,430.,.026*dn,1.1);sc+=s3*starCol(rd,430.);
 float s4=stars(rd,900.,.02*dn,.7);sc+=s4*starCol(rd,900.);
 col+=sc*(1.-lane*.7);
 float c=dot(rd,uSunDir);
 if(uSunSize>0.){float cs=cos(uSunSize);col+=vec3(1.,.93,.8)*smoothstep(cs-.00018,cs+.00018,c)*40.;col+=vec3(1.,.85,.6)*pow(max(c,0.),900.)*3.+vec3(1.,.7,.4)*pow(max(c,0.),90.)*.35+vec3(1.,.6,.35)*pow(max(c,0.),10.)*.05;}
 o=vec4(col,1.);}`;
const PL_VS = `${HEAD}in vec3 aPos;uniform mat4 uVP,uM;uniform float uRa;out vec3 vO;out vec3 vW;
void main(){vec3 p=aPos*uRa;vO=p;vec4 w=uM*vec4(p,1.);vW=w.xyz;gl_Position=uVP*w;}`;
const PLANET_FS = HEAD + NOISE + RINGS + `
in vec3 vO;in vec3 vW;out vec4 o;uniform samplerCube uAlb,uAux,uCld;uniform vec3 uLO,uCO;uniform float uType,uBump,uSunI,uCS,uTime,uMicro,uHasCld,uRing,uAmbK;uniform vec3 uAtm,uRimC;
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}
void main(){
 vec3 d=normalize(vO);vec3 gx=dFdx(d),gy=dFdy(d);vec4 A=textureGrad(uAlb,d,gx,gy);vec3 alb=A.rgb;float h=A.a;
 vec3 t1=normalize(cross(d,abs(d.y)<.99?vec3(0,1,0):vec3(1,0,0)));vec3 t2=cross(d,t1);float e=.0035;
 float hx=textureGrad(uAlb,normalize(d+t1*e),gx,gy).a,hy=textureGrad(uAlb,normalize(d+t2*e),gx,gy).a;
 float md=gn(d*140.)*.6+gn(d*420.)*.4;alb*=1.+md*uMicro;
 vec3 g=(t1*(hx-h)+t2*(hy-h))/e*uBump+(t1*gn(d*260.+1.)+t2*gn(d*260.+9.))*uMicro*.12*uBump*20.;
 vec3 N=normalize(d-g);vec3 V=normalize(uCO-d);vec3 L=uLO;
 float geo=dot(d,L);float ndl=dot(N,L);float dl=max((ndl+.1)/1.1,0.);dl=dl*dl*(3.-2.*dl)*smoothstep(-.12,.12,geo);
 float shade=1.;vec3 extra=vec3(0.);
 if(uType<.5){ // Earth
  vec4 X=textureGrad(uAux,d,gx,gy);float ocean=X.r,city=X.g,ice=X.b;
  vec3 cd=ry(d,-uCS);float cs=textureGrad(uCld,ry(normalize(d+L*.016),-uCS),gx,gy).r;
  shade=1.-.62*smoothstep(.35,.8,cs);
  vec3 Hh=normalize(L+V);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
  float rip=.75+.25*gn(d*900.+uTime*.2);
  float spec=pow(max(dot(N,Hh),0.),520.)*6.+pow(max(dot(N,Hh),0.),70.)*.3;
  extra+=vec3(1.,.93,.82)*spec*ocean*(1.-smoothstep(.3,.8,cs))*rip*step(0.,ndl)*smoothstep(-.02,.1,geo);
  extra+=vec3(.30,.50,.95)*F*ocean*.45*smoothstep(-.1,.4,geo)*(1.-cs*.6);
  float night=smoothstep(.08,-.14,geo);
  vec3 cl=vec3(1.,.70,.36)*city*night*(1.-smoothstep(.2,.7,cs)*.9);extra+=cl*2.6;
  extra+=vec3(1.,.42,.16)*exp(-pow(geo*7.,2.))*.03*(1.-ocean*.4);
 }
 if(uRing>.5){float t=-d.y/(L.y+1e-5);if(t>0.){vec3 hp=d+L*t;float r=length(hp.xz);if(r>1.24&&r<2.28)shade*=1.-ringDen(r)*.94;}}
 vec3 amb=uAtm*uAmbK*(.35+.65*smoothstep(-.4,.6,geo));
 vec3 col=alb*(dl*uSunI*shade+amb+uAtm*.0);
 float fr=pow(1.-max(dot(d,V),0.),3.);col+=uRimC*fr*smoothstep(-.1,.5,geo)*uSunI*.12;
 o=vec4(col+extra,1.);}`;
const CLOUD_FS = HEAD + NOISE + `
in vec3 vO;in vec3 vW;out vec4 o;uniform samplerCube uCld;uniform vec3 uLO,uCO;uniform float uSunI;
void main(){
 vec3 d=normalize(vO);vec3 gx=dFdx(d),gy=dFdy(d);float c=textureGrad(uCld,d,gx,gy).r;
 vec3 t1=normalize(cross(d,abs(d.y)<.99?vec3(0,1,0):vec3(1,0,0)));vec3 t2=cross(d,t1);float e=.004;
 float cx=textureGrad(uCld,normalize(d+t1*e),gx,gy).r,cy=textureGrad(uCld,normalize(d+t2*e),gx,gy).r;
 vec3 N=normalize(d-(t1*(cx-c)+t2*(cy-c))/e*.05);
 vec3 L=uLO;float geo=dot(d,L);float ndl=dot(N,L);
 float dl=max(ndl,0.)*.7+max(geo,0.)*.4;dl*=smoothstep(-.06,.12,geo);
 float tw=exp(-pow(geo*5.5,2.));
 vec3 lit=mix(vec3(1.),vec3(1.,.55,.28),tw*.8)*dl*uSunI*.95;
 vec3 col=lit+vec3(.012,.018,.035)*uSunI;
 col*=1.-.35*smoothstep(.55,1.,c);
 float a=smoothstep(.10,.70,c)*.95;
 o=vec4(col,a);}`;
const ATM_FS = HEAD + `
in vec3 vO;in vec3 vW;out vec4 o;uniform vec3 uLO,uCO,uBeta;uniform float uRa,uH,uInt,uSunI;
void main(){
 vec3 ro=uCO;vec3 rd=normalize(vO-uCO);
 float b=dot(ro,rd);float c=dot(ro,ro)-uRa*uRa;float dsc=b*b-c;if(dsc<0.){o=vec4(0.);return;}
 float sq=sqrt(dsc);float t0=max(-b-sq,0.),t1=-b+sq;
 float pc=dot(ro,ro)-1.;float pd=b*b-pc;if(pd>0.){float tp=-b-sqrt(pd);if(tp>0.)t1=min(t1,tp);}
 if(t1<=t0){o=vec4(0.);return;}
 const int N=14;float dt=(t1-t0)/float(N);vec3 acc=vec3(0.);float od=0.;
 float cs=dot(rd,uLO);float ph=.75*(1.+cs*cs);float g=.76;float mie=(1.-g*g)/pow(1.+g*g-2.*g*cs,1.5)*.035;
 for(int i=0;i<N;i++){
  vec3 p=ro+rd*(t0+dt*(float(i)+.5));float hgt=max(length(p)-1.,0.);float dn=exp(-hgt/uH);float seg=dn*dt/uH;od+=seg;
  float mu=dot(normalize(p),uLO);float sv=smoothstep(-.14,.08,mu);
  float sod=dn/(max(mu,0.)+.07);sod=min(sod,16.);
  vec3 Ts=exp(-uBeta*sod*.085);vec3 Tc=exp(-uBeta*(od-seg*.5)*.085);
  acc+=seg*.085*Tc*Ts*sv*(uBeta*ph*.5+vec3(mie));
 }
 o=vec4(acc*uInt*uSunI*1.6,1.);}`;
const SUN_FS = HEAD + NOISE + `
in vec3 vO;in vec3 vW;out vec4 o;uniform vec3 uCO;uniform float uTime;
void main(){vec3 d=normalize(vO);vec3 V=normalize(uCO-d);float mu=max(dot(d,V),0.);
 float g=fbm(d*11.+vec3(0.,uTime*.04,0.),6);float g2=fbm(d*34.-vec3(uTime*.03,0.,0.),4);
 float spots=smoothstep(.60,.70,fbm(d*3.1+7.,4));
 vec3 c=mix(vec3(1.,.38,.06),vec3(1.,.82,.42),smoothstep(.3,.85,g*.7+g2*.35));
 c*=1.-.62*spots;c*=.55+.5*pow(mu,.55);
 float fl=smoothstep(.72,.92,fbm(d*6.+vec3(0.,uTime*.08,3.),4));c+=vec3(1.,.8,.5)*fl*.5;
 o=vec4(c*3.4,1.);}`;
const GLOW_VS = `${HEAD}uniform mat4 uVP;uniform vec3 uC,uR,uU;uniform float uS;out vec2 vP;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vP=p;vec3 w=uC+(uR*p.x+uU*p.y)*uS;gl_Position=uVP*vec4(w,1.);}`;
const GLOW_FS = HEAD + NOISE + `
in vec2 vP;out vec4 o;uniform vec3 uCol;uniform float uTime,uK;
void main(){float r=length(vP);float a=atan(vP.y,vP.x);
 float ray=pow(fbm(vec3(cos(a)*2.6,sin(a)*2.6,uTime*.04),3),2.2);
 float g=exp(-pow(max(r-.28,0.)*3.0,1.0)*1.6)*.9+exp(-r*3.2)*.8;
 g*=(.55+1.1*ray)*smoothstep(1.,.55,r);
 o=vec4(uCol*g*uK,1.);}`;
const RING_VS = `${HEAD}in vec3 aPos;uniform mat4 uVP,uM;out vec3 vO;void main(){vO=aPos;gl_Position=uVP*uM*vec4(aPos,1.);}`;
const RING_FS = HEAD + NOISE + RINGS + `
in vec3 vO;out vec4 o;uniform vec3 uLO,uCO;uniform float uSunI;
void main(){float r=length(vO.xz);float dn=ringDen(r);if(dn<.004){discard;}
 float x=(r-1.24)/1.04;vec3 c=mix(vec3(.62,.54,.42),vec3(.86,.78,.62),vn1(x*9.))*(.75+.5*vn1(x*130.));c=mix(c,vec3(.55,.5,.46),smoothstep(.1,.3,x)*(1.-smoothstep(.3,.34,x)));
 float sd=sign(uLO.y)*sign(uCO.y);float lit=sd>0.?1.:.2;
 float b=dot(vO,uLO);float cc=dot(vO,vO)-1.;float ds=b*b-cc;float sh=(b<0.&&ds>0.)?.04:1.;
 vec3 col=c*(lit*sh*uSunI*.9+.012);
 o=vec4(col,dn*(sd>0.?.92:.78));}`;
const PT_VS = `${HEAD}in vec3 aP;in vec3 aC;in float aS;uniform mat4 uVP;uniform float uPS,uMin,uMax;out vec3 vC;
void main(){gl_Position=uVP*vec4(aP,1.);vC=aC;gl_PointSize=clamp(aS*uPS/max(gl_Position.w,.001),uMin,uMax);}`;
const PT_FS = `${HEAD}in vec3 vC;out vec4 o;uniform float uDust;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
 if(uDust>.5){o=vec4(vC,exp(-r*3.)*.07);return;}
 float a=exp(-r*4.5);o=vec4(vC*a,1.);}`;
const LN_VS = `${HEAD}in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.);}`;
const LN_FS = `${HEAD}out vec4 o;uniform vec4 uCol;void main(){o=uCol;}`;
const FS_VS = `${HEAD}out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const BRIGHT_FS = `${HEAD}in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform float uThr;
void main(){vec3 c=texture(uTex,vU).rgb;float l=max(max(c.r,c.g),c.b);float k=max(l-uThr,0.)/max(l,1e-4);o=vec4(min(c*k,vec3(30.)),1.);}`;
const BLUR_FS = `${HEAD}in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;
void main(){vec3 c=texture(uTex,vU).rgb*.2270270270;
 c+=(texture(uTex,vU+uDir*1.3846153846).rgb+texture(uTex,vU-uDir*1.3846153846).rgb)*.3162162162;
 c+=(texture(uTex,vU+uDir*3.2307692308).rgb+texture(uTex,vU-uDir*3.2307692308).rgb)*.0702702703;o=vec4(c,1.);}`;
const COMP_FS = `${HEAD}in vec2 vU;out vec4 o;
uniform sampler2D uScene,uB1,uB2;uniform float uExp,uB1k,uB2k,uVig,uGrain,uTime,uFade,uHdr,uSat;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){vec2 uv=vU;vec2 cc=uv-.5;float ca=0.;
 vec3 c;c.r=texture(uScene,uv+cc*ca).r;c.g=texture(uScene,uv).g;c.b=texture(uScene,uv-cc*ca).b;
 c+=texture(uB1,uv).rgb*uB1k+texture(uB2,uv).rgb*uB2k;c*=uExp;
 if(uHdr>.5)c=aces(c);
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);
 c*=1.-uVig*pow(dot(cc,cc)*2.2,1.2);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*uGrain;c*=1.-uFade;o=vec4(c,1.);}`;

/* ───────── baking (planet surfaces → cube maps) ───────── */
const BAKE_FS = HEAD + NOISE + `
in vec2 vU;out vec4 o;uniform float uFace,uMode,uType,uSeed;
vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 faceDir(float f,vec2 uv){
 if(f<.5)return normalize(vec3(1.,-uv.y,-uv.x));if(f<1.5)return normalize(vec3(-1.,-uv.y,uv.x));
 if(f<2.5)return normalize(vec3(uv.x,1.,uv.y));if(f<3.5)return normalize(vec3(uv.x,-1.,-uv.y));
 if(f<4.5)return normalize(vec3(uv.x,-uv.y,1.));return normalize(vec3(-uv.x,-uv.y,-1.));}
float craters(vec3 p,float sc,float seed,float dens){vec3 g=p*sc;vec3 i=floor(g);float h=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(float(x),float(y),float(z));vec3 r=h33(c+seed)*.5+.5;if(r.x>dens)continue;
  vec3 ctr=c+.5+h33(c*1.7+seed)*.32;float rad=.16+.30*r.y*r.y;float d=length(g-ctr)/rad;
  float bowl=d<1.?-(1.-d*d)*(1.-.35*d):0.;float rim=exp(-pow((d-1.06)*4.2,2.))*.42;float ej=exp(-max(d-1.,0.)*2.4)*.05*step(1.,d);
  h+=(bowl*.9+rim+ej)*rad*(1.4+r.z);}
 return h;}
struct E{vec3 alb;float h;float oc;float city;float ice;};
E earth(vec3 d){
 vec3 q=d*1.25+vec3(3.7,1.9,5.1);
 vec3 w=vec3(fbm(q*1.6,4),fbm(q*1.6+17.3,4),fbm(q*1.6+31.7,4))-.5;
 float c=fbm(q*.9+w*.9,8);float e=c-.505;
 e+=(fbm(q*7.+w,5)-.5)*.07;
 float mount=rdg(q*3.4+w*.5,6)*smoothstep(.02,.2,e);
 float H=max(e,0.)+mount*.20;
 float lat=abs(d.y);float jit=fbm(d*5.+9.,4)-.5;
 float temp=1.-pow(lat,1.7)*1.2-H*1.7+jit*.28;
 float moist=fbm(q*2.3+40.,5)*1.3+.02+.16*(1.-lat*2.)-.26*exp(-pow((lat-.30)/.09,2.));
 vec3 desert=L(vec3(.80,.66,.44)),sav=L(vec3(.56,.50,.24)),grass=L(vec3(.30,.43,.15)),forest=L(vec3(.09,.23,.09)),taiga=L(vec3(.13,.24,.17)),tundra=L(vec3(.52,.51,.43)),rock=L(vec3(.43,.38,.34)),snow=L(vec3(.95,.97,1.));
 vec3 b=mix(desert,sav,smoothstep(.22,.38,moist));b=mix(b,grass,smoothstep(.38,.55,moist));b=mix(b,forest,smoothstep(.55,.78,moist));
 b=mix(b,taiga,smoothstep(.5,.3,temp)*smoothstep(.2,.45,moist));b=mix(b,tundra,smoothstep(.32,.18,temp));
 b*=.82+.36*fbm(d*60.,4);b*=.9+.2*fbm(d*14.+3.,4);
 b=mix(b,rock,smoothstep(.16,.34,mount)*smoothstep(.04,.14,e));
 b=mix(b,snow,smoothstep(.12,.0,temp+mount*.25-.02));
 float depth=max(-e,0.);float sh=exp(-depth*20.);
 vec3 ocean=mix(L(vec3(.018,.085,.21)),L(vec3(.10,.52,.56)),pow(sh,1.6));ocean*=.9+.2*fbm(d*9.,3);
 float land=smoothstep(.0,.006,e);
 vec3 alb=mix(ocean,b,land);
 float iceLat=.865+jit*.11;float ice=smoothstep(iceLat,iceLat+.035,lat);
 alb=mix(alb,snow*(.85+.15*fbm(d*40.,3)),ice);
 E r;r.alb=alb;r.ice=ice;
 r.h=.30+land*(.02+H*1.5);
 r.oc=(1.-land)*(1.-ice);
 float pop=smoothstep(.5,.78,fbm(q*5.+99.,4));float dots=smoothstep(.58,.82,fbm(d*110.,3));float dots2=smoothstep(.55,.8,fbm(d*260.,2));
 float coast=1.-smoothstep(.0,.16,e);float lowl=1.-smoothstep(.06,.2,H);
 r.city=land*pop*dots*(.3+.7*dots2)*(.5+.5*coast)*lowl*smoothstep(.15,.4,temp)*(1.-ice)*1.2;
 return r;}
float clouds(vec3 d){vec3 q=d*1.9;
 vec3 w=vec3(fbm(q*1.2+5.,4),fbm(q*1.2+19.,4),fbm(q*1.2+43.,4))-.5;
 float lat=d.y;float bandm=.09*cos(lat*7.5)+.06*cos(lat*17.+1.);
 float n=fbm(q*1.05+w*1.5,7);float sw=fbm(vec3(d.x*2.5,d.y*8.,d.z*2.5)+w*2.4,5);
 float den=n*.72+sw*.28+bandm;
 return smoothstep(.47,.84,den)*(.6+.4*smoothstep(.55,.95,den));}
vec3 gas(vec3 d,float fr,float tb,vec3 c0,vec3 c1,vec3 c2,vec3 c3){
 float t=fbm(vec3(d.x*5.,d.y*13.,d.z*5.)+3.,5)-.5;float yy=d.y*fr+t*tb;
 float b=gn(vec3(yy,1.7,.3))*.5+.5;b=mix(b,gn(vec3(yy*2.3,4.1,2.2))*.5+.5,.4);
 vec3 col=mix(mix(c0,c1,smoothstep(.15,.5,b)),mix(c2,c3,smoothstep(.5,.85,b)),smoothstep(.45,.55,b));
 return col*(1.+.14*(fbm(vec3(d.x*30.,d.y*95.,d.z*30.),4)-.5));}
void main(){
 vec2 uv=vU*2.-1.;vec3 d=faceDir(uTime0(),uv);
 vec4 r=vec4(0.);
 if(uType<.5){E e=earth(d);if(uMode<.5)r=vec4(e.alb,e.h);else r=vec4(e.oc,min(e.city,1.),e.ice,1.);}
 else if(uType<1.5){ // cloud layer
  r=vec4(clouds(d),0.,0.,1.);}
 else if(uType<2.5||uType<3.5){ // Moon (2) and Mercury (3)
  bool merc=uType>2.5;
  float cr=craters(d,5.,uSeed,.6)*.55+craters(d,12.,uSeed+3.,.55)*.4+craters(d,29.,uSeed+7.,.5)*.3+craters(d,64.,uSeed+11.,.45)*.22;
  float mar=merc?0.:smoothstep(.55,.63,fbm(d*1.5+3.+uSeed,5)+.05*gn(d*3.));
  cr*=1.-mar*.7;
  vec3 base=merc?L(vec3(.45,.42,.39)):L(vec3(.62,.60,.57));vec3 dark=merc?L(vec3(.30,.28,.27)):L(vec3(.20,.20,.22));
  vec3 a=mix(base,dark,mar*.92)*(.8+.4*fbm(d*18.,5));
  a*=1.+cr*.9;a*=.92+.16*fbm(d*90.,3);
  r=vec4(a,clamp(.5+cr*.7+(fbm(d*8.,4)-.5)*.05,0.,1.));}
 else if(uType<4.5){ // Venus
  vec3 q=vec3(d.x*3.,d.y*9.,d.z*3.);float f=fbm(q+fbm(d*4.,4)*1.8,6);float s=fbm(d*vec3(2.,10.,2.)+f,4);
  vec3 a=mix(L(vec3(.74,.55,.26)),L(vec3(.97,.87,.62)),smoothstep(.3,.8,f*.7+s*.4));a*=.9+.2*fbm(d*25.,4);
  r=vec4(a,.5);}
 else if(uType<5.5){ // Mars
  float dk=smoothstep(.46,.62,fbm(d*2.6+11.,6));float br=fbm(d*1.3+2.,4);
  vec3 a=mix(L(vec3(.60,.32,.17)),L(vec3(.74,.47,.28)),smoothstep(.4,.7,br));a=mix(a,L(vec3(.28,.15,.10)),dk*.75);
  float cr=craters(d,7.,uSeed,.5)*.5+craters(d,19.,uSeed+4.,.45)*.35+craters(d,52.,uSeed+9.,.4)*.25;
  float rid=rdg(d*5.,5);float hh=fbm(d*3.,6)*.35+rid*.15+cr*.5;
  a*=.88+.3*fbm(d*36.,4);a*=1.+cr*.6;
  float lat=abs(d.y);float cap=smoothstep(.92,.945,lat+(fbm(d*6.,3)-.5)*.05);a=mix(a,L(vec3(.95,.96,1.)),cap);
  r=vec4(a,clamp(.4+hh,0.,1.));}
 else if(uType<6.5){ // Jupiter
  vec3 a=gas(d,9.,1.5,L(vec3(.62,.44,.30)),L(vec3(.86,.74,.58)),L(vec3(.72,.48,.32)),L(vec3(.93,.87,.76)));
  float lon=atan(d.z,d.x);float ex=(lon-1.1)/.34;float ey=(d.y+.31)/.085;float ee=ex*ex+ey*ey;
  float sp=smoothstep(1.,.35,ee);a=mix(a,L(vec3(.74,.30,.17)),sp*.85);a=mix(a,a*1.15,smoothstep(1.7,1.,ee)*(1.-sp)*.5);
  r=vec4(a,.5);}
 else if(uType<7.5){ // Saturn
  vec3 a=gas(d,7.,1.0,L(vec3(.66,.55,.38)),L(vec3(.88,.79,.57)),L(vec3(.76,.65,.44)),L(vec3(.94,.88,.72)));
  r=vec4(a,.5);}
 else if(uType<8.5){ // Uranus
  float b=fbm(vec3(d.x*2.,d.y*6.,d.z*2.),4);vec3 a=mix(L(vec3(.58,.82,.86)),L(vec3(.70,.90,.92)),smoothstep(.3,.7,b));
  a*=1.-.1*smoothstep(.2,.9,abs(d.y)); r=vec4(a,.5);}
 else { // Neptune
  vec3 a=gas(d,6.,.9,L(vec3(.12,.24,.62)),L(vec3(.20,.38,.82)),L(vec3(.14,.30,.72)),L(vec3(.34,.52,.92)));
  float sp=smoothstep(.65,.8,fbm(d*vec3(6.,18.,6.)+uSeed,4));a=mix(a,L(vec3(.85,.92,1.)),sp*.35*smoothstep(.25,.0,abs(d.y+.3)));
  float dk=smoothstep(.1,.0,abs(d.y+.22)+.02*gn(d*9.))*.5; a*=1.-dk*.4;r=vec4(a,.5);}
 o=r;}`.replace("uTime0()", "uFace");
const TYPES = { earth: 0, clouds: 1, moon: 2, mercury: 3, venus: 4, mars: 5, jupiter: 6, saturn: 7, uranus: 8, neptune: 9 };
const RES = { earth: 1024, clouds: 1024, moon: 512, mercury: 384, venus: 384, mars: 512, jupiter: 512, saturn: 384, uranus: 256, neptune: 256 };

/* ───────── scenes ───────── */
const SUN_YEAR = 1;
const PLANETS = [
  { n: "Mercury", tex: "mercury", r: .30, a: 7.6, per: 14, spin: .35, tilt: .0, atm: null, amb: [.05, .05, .05], bump: .06, micro: .12 },
  { n: "Venus", tex: "venus", r: .55, a: 10.6, per: 26, spin: -.06, tilt: 3.09, atm: { c: [1.0, .75, .35], ra: 1.08, h: .045, k: 1.0 }, amb: [.12, .09, .04], bump: 0, micro: .03 },
  { n: "Earth", tex: "earth", r: .60, a: 14.2, per: 42, spin: .55, tilt: .41, clouds: "clouds", atm: { c: [.58, 1.35, 3.3], ra: 1.075, h: .03, k: .7 }, amb: [.012, .02, .045], bump: .022, micro: .1, moon: true },
  { n: "Mars", tex: "mars", r: .42, a: 18.6, per: 70, spin: .5, tilt: .44, atm: { c: [2.4, 1.4, .8], ra: 1.04, h: .02, k: .35 }, amb: [.03, .016, .01], bump: .06, micro: .12 },
  { n: "Jupiter", tex: "jupiter", r: 1.9, a: 27.5, per: 150, spin: 1.3, tilt: .05, atm: { c: [1.5, 1.8, 2.6], ra: 1.035, h: .02, k: .3 }, amb: [.04, .03, .02], bump: 0, micro: .02 },
  { n: "Saturn", tex: "saturn", r: 1.6, a: 37.5, per: 240, spin: 1.2, tilt: .47, ring: true, atm: { c: [1.5, 1.7, 2.4], ra: 1.03, h: .02, k: .25 }, amb: [.04, .035, .02], bump: 0, micro: .02 },
  { n: "Uranus", tex: "uranus", r: 1.0, a: 47, per: 360, spin: -.9, tilt: 1.71, atm: { c: [.9, 1.8, 2.6], ra: 1.06, h: .03, k: .55 }, amb: [.03, .05, .06], bump: 0, micro: .02 },
  { n: "Neptune", tex: "neptune", r: .98, a: 55, per: 520, spin: .95, tilt: .5, atm: { c: [.6, 1.1, 3.2], ra: 1.06, h: .03, k: .7 }, amb: [.01, .02, .07], bump: 0, micro: .02 }
];
const SCENES = { earth: "Earth", solar: "Solar System", galaxy: "Milky Way" };
const ALIAS = { earth: "earth", planet: "earth", globe: "earth", terra: "earth", "زمین": "earth", "کره زمین": "earth", solar: "solar", "solar system": "solar", system: "solar", planets: "solar", "منظومه": "solar", "منظومه شمسی": "solar", galaxy: "galaxy", "milky way": "galaxy", milkyway: "galaxy", "کهکشان": "galaxy", "راه شیری": "galaxy", space: "earth", "فضا": "earth", cosmos: "galaxy" };

/* ───────── geometry ───────── */
function sphereMesh(nl, nn) {
  const v = new Float32Array((nl + 1) * (nn + 1) * 3), ix = new Uint32Array(nl * nn * 6); let k = 0;
  for (let i = 0; i <= nl; i++) { const th = i / nl * PI, y = i === 0 ? 1 : i === nl ? -1 : Math.cos(th), sr = i === 0 || i === nl ? 0 : Math.sin(th); for (let j = 0; j <= nn; j++) { const ph = (j % nn) / nn * TAU; v[k++] = sr * Math.cos(ph); v[k++] = y; v[k++] = sr * Math.sin(ph) } }
  k = 0; for (let i = 0; i < nl; i++)for (let j = 0; j < nn; j++) { const a = i * (nn + 1) + j, b = a + nn + 1; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1 }
  return { v, ix }
}
function annulus(r0, r1, seg) {
  const v = new Float32Array((seg + 1) * 2 * 3), ix = new Uint32Array(seg * 6); let k = 0;
  for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); v[k++] = c * r0; v[k++] = 0; v[k++] = s * r0; v[k++] = c * r1; v[k++] = 0; v[k++] = s * r1 }
  k = 0; for (let i = 0; i < seg; i++) { const a = i * 2; ix[k++] = a; ix[k++] = a + 1; ix[k++] = a + 2; ix[k++] = a + 2; ix[k++] = a + 1; ix[k++] = a + 3 }
  return { v, ix }
}
function galaxyData(R, seed) {
  const r = rng(seed), N = 150000, P = new Float32Array(N * 3), C = new Float32Array(N * 3), Z = new Float32Array(N);
  const tw = 2.7, r0 = R * .08;
  for (let i = 0; i < N; i++) {
    const k = r(); let x, y, z, cr, cg, cb, sz, br;
    if (k < .17) { const g = Math.abs(gauss(r)) * R * .075 + R * .004, u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u); x = g * q * Math.cos(a); z = g * q * Math.sin(a); y = g * u * .72; cr = 1; cg = .76 + r() * .1; cb = .5 + r() * .15; br = .35 + r() * .5; sz = .25 + r() * .35 }
    else if (k < .8) { const rad = R * Math.pow(r(), .62) + R * .04, arm = (r() * 4 | 0), th0 = arm * TAU / 4 + (arm & 1 ? .0 : .12), th = th0 + tw * Math.log(rad / r0 + 1), off = gauss(r) * R * .055 * (.6 + rad / R), ang = th + off / rad; x = Math.cos(ang) * rad; z = Math.sin(ang) * rad; y = gauss(r) * R * .011 * (1.25 - rad / R * .8);
      const m = r(); if (m < .008) { cr = 1; cg = .5 + r() * .2; cb = .62 + r() * .2; br = .9; sz = 1.2 + r() * 1.2 } else { const t = r(); cr = .72 + t * .28; cg = .8 + t * .18; cb = 1; br = .3 + r() * .5; sz = .3 + Math.pow(r(), 3) * .9; if (rad < R * .3) { cr = 1; cg = .85; cb = .65 + t * .2 } } }
    else { const rad = R * Math.pow(r(), .7), a = r() * TAU; x = Math.cos(a) * rad; z = Math.sin(a) * rad; y = gauss(r) * R * .012 * (1.2 - rad / R * .6); cr = 1; cg = .84; cb = .6; br = .18 + r() * .3; sz = .25 + r() * .4 }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = cr * br; C[i * 3 + 1] = cg * br; C[i * 3 + 2] = cb * br; Z[i] = sz
  }
  /* dust lanes, nebulae, core glow */
  const ND = 9000, DP = new Float32Array(ND * 3), DC = new Float32Array(ND * 3), DZ = new Float32Array(ND);
  for (let i = 0; i < ND; i++) { const rad = R * (.12 + .86 * Math.pow(r(), .75)), arm = r() * 4 | 0, th = arm * TAU / 4 + (arm & 1 ? 0 : .12) + tw * Math.log(rad / r0 + 1) - .2 / (.4 + rad / R) + gauss(r) * .05 * (.6 + rad / R); DP[i * 3] = Math.cos(th) * rad; DP[i * 3 + 2] = Math.sin(th) * rad; DP[i * 3 + 1] = gauss(r) * R * .006; DC[i * 3] = .05; DC[i * 3 + 1] = .03; DC[i * 3 + 2] = .02; DZ[i] = 3 + r() * 7 }
  const NN = 150, NP = new Float32Array(NN * 3), NC = new Float32Array(NN * 3), NZ = new Float32Array(NN);
  for (let i = 0; i < NN; i++) { const rad = R * (.2 + .78 * Math.pow(r(), .8)), arm = r() * 4 | 0, th = arm * TAU / 4 + (arm & 1 ? 0 : .12) + tw * Math.log(rad / r0 + 1) + gauss(r) * .05; NP[i * 3] = Math.cos(th) * rad; NP[i * 3 + 2] = Math.sin(th) * rad; NP[i * 3 + 1] = gauss(r) * R * .004; const pk = r() < .65; NC[i * 3] = pk ? .16 : .05; NC[i * 3 + 1] = pk ? .05 : .09; NC[i * 3 + 2] = pk ? .09 : .2; NZ[i] = 7 + r() * 16 }
  const NG = 36, GP = new Float32Array(NG * 3), GC = new Float32Array(NG * 3), GZ = new Float32Array(NG);
  for (let i = 0; i < NG; i++) { const a = r() * TAU, q = r() * R * .035; GP[i * 3] = Math.cos(a) * q; GP[i * 3 + 2] = Math.sin(a) * q; GP[i * 3 + 1] = gauss(r) * 1.2; GC[i * 3] = .95; GC[i * 3 + 1] = .66; GC[i * 3 + 2] = .36; GZ[i] = 18 + r() * 34 }
  return { stars: { P, C, Z, n: N }, dust: { P: DP, C: DC, Z: DZ, n: ND }, neb: { P: NP, C: NC, Z: NZ, n: NN }, core: { P: GP, C: GC, Z: GZ, n: NG } }
}

/* ───────── engine ───────── */
function create(wrap, cfg0, opts) {
  opts = opts || {};
  const cfg = Object.assign({ scene: "earth" }, cfg0 || {});
  const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none"; wrap.appendChild(cv);
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.keep, depth: false, stencil: false });
  if (!gl) { cv.remove(); return null }
  const extF = gl.getExtension("EXT_color_buffer_float"), extH = gl.getExtension("EXT_color_buffer_half_float"), extA = gl.getExtension("EXT_texture_filter_anisotropic");
  let HDR = !!(extF || extH);
  const S = { cfg, destroyed: false, onframe: null, onbake: null, onscene: null, t: 0, clock: 0, speed: 1, scene: null, bodies: [], follow: null, progress: 0, ready: false, scale: 1, cinema: false, fade: 0,
    cam: { yaw: .55, pitch: .2, dist: 3.6, tx: 0, ty: 0, tz: 0, fov: .9 }, want: null, vy: 0, vp: 0, idle: 0, auto: opts.noInput ? 0 : .05, sunDir: norm([.62, .2, .75]), eye: [0, 0, 5] };
  function sh(t, src) { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) + "\n" + src.split("\n").map((l, i) => (i + 1) + ": " + l).join("\n").slice(0, 6000)); return x }
  function prog(vs, fs, attrs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); (attrs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace("[0]", ""); u[nm] = gl.getUniformLocation(p, a.name) } return { p, u } }
  const P = {
    bg: prog(BG_VS, BG_FS), pl: prog(PL_VS, PLANET_FS, ["aPos"]), cl: prog(PL_VS, CLOUD_FS, ["aPos"]), atm: prog(PL_VS, ATM_FS, ["aPos"]), sun: prog(PL_VS, SUN_FS, ["aPos"]), glow: prog(GLOW_VS, GLOW_FS),
    ring: prog(RING_VS, RING_FS, ["aPos"]), pt: prog(PT_VS, PT_FS, ["aP", "aC", "aS"]), ln: prog(LN_VS, LN_FS, ["aP"]), bake: prog(FS_VS, BAKE_FS),
    bright: prog(FS_VS, BRIGHT_FS), blur: prog(FS_VS, BLUR_FS), comp: prog(FS_VS, COMP_FS)
  };
  const f1 = (pr, n, v) => { if (pr.u[n] != null) gl.uniform1f(pr.u[n], v) }, f3 = (pr, n, v) => { if (pr.u[n] != null) gl.uniform3f(pr.u[n], v[0], v[1], v[2]) }, m4 = (pr, n, v) => { if (pr.u[n] != null) gl.uniformMatrix4fv(pr.u[n], false, v) };
  [P.pl, P.cl].forEach(pr => { gl.useProgram(pr.p); if (pr.u.uAlb) gl.uniform1i(pr.u.uAlb, 0); if (pr.u.uAux) gl.uniform1i(pr.u.uAux, 1); if (pr.u.uCld) gl.uniform1i(pr.u.uCld, 2) });
  const fsq = gl.createVertexArray();
  /* meshes */
  function mesh(g) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.ix, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: g.ix.length, vb, ib } }
  const SPH = mesh(sphereMesh(opts.fixed ? 48 : 96, opts.fixed ? 96 : 192)), RING = mesh(annulus(1.24, 2.28, 200));
  function pts(d) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const mkb = (arr, loc, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b }; const b1 = mkb(d.P, 0, 3), b2 = mkb(d.C, 1, 3), b3 = mkb(d.Z, 2, 1); gl.bindVertexArray(null); return { vao, n: d.n || d.P.length / 3, bufs: [b1, b2, b3] } }
  function lines(arr) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return { vao, n: arr.length / 3, b } }

  /* cube maps + baking */
  function cube(size, fmt) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); const lv = Math.floor(Math.log2(size)) + 1, ifmt = fmt === "srgb" ? gl.SRGB8_ALPHA8 : fmt === "r8" ? gl.R8 : gl.RGBA8;
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, lv, ifmt, size, size);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    if (extA) gl.texParameterf(gl.TEXTURE_CUBE_MAP, extA.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(extA.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t
  }
  function flat(r, g, b) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); for (let i = 0; i < 6; i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 128])); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t }
  const DEF = { gray: flat(90, 90, 96), black: flat(0, 0, 0) };
  const TX = {}, jobs = [], bakeFB = gl.createFramebuffer(); let jobsTotal = 0, jobsDone = 0;
  function need(key) {
    if (TX[key]) return; const res = Math.max(128, (RES[key] || 256) >> (opts.fixed ? 1 : 0)), ty = TYPES[key], seed = 3.7 + ty * 5.31, rec = TX[key] = { key, res };
    if (key === "earth") { rec.alb = cube(res, "srgb"); rec.aux = cube(res, "rgba"); queue(rec.alb, res, ty, 0, seed); queue(rec.aux, res, ty, 1, seed) }
    else if (key === "clouds") { rec.cld = cube(res, "r8"); queue(rec.cld, res, ty, 0, seed) }
    else { rec.alb = cube(res, "srgb"); queue(rec.alb, res, ty, 0, seed) }
  }
  function queue(tex, size, type, mode, seed) { const j = { tex, size, type, mode, seed, face: 0 }; jobs.push(j); jobsTotal += 6 }
  function bakeStep() {
    const j = jobs[0]; if (!j) return false;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + j.face, j.tex, 0);
    gl.viewport(0, 0, j.size, j.size); gl.useProgram(P.bake.p); f1(P.bake, "uFace", j.face); f1(P.bake, "uMode", j.mode); f1(P.bake, "uType", j.type); f1(P.bake, "uSeed", j.seed); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    j.face++; jobsDone++;
    if (j.face >= 6) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, j.tex); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); jobs.shift() }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); S.progress = jobsTotal ? jobsDone / jobsTotal : 1; if (!jobs.length) { S.ready = true; jobsTotal = jobsDone = 0 } if (S.onbake) try { S.onbake(S.progress) } catch (e) { } return true
  }
  S.bakeAll = () => { while (bakeStep()); gl.finish() };
  const texOf = (b, k) => { const t = TX[b.tex]; return t && !jobs.some(j => j.tex === t[k]) && t[k] ? t[k] : null };

  /* render targets */
  let T = null, curW = 0, curH = 0;
  function rt(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, HDR ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, HDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h } }
  function freeT() { if (!T) return;[T.scene, T.b0, T.b1, T.q0, T.q1].forEach(r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.fb) }); if (T.ms) { gl.deleteFramebuffer(T.ms); gl.deleteRenderbuffer(T.mc) } gl.deleteRenderbuffer(T.md); T = null }
  function makeT(w, h) {
    freeT(); let samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0); if (opts.fixed) samples = Math.min(samples, 2);
    for (let a = 0; a < 3; a++) {
      const scene = rt(w, h); let ms = null, mc = null; const md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, md);
      if (samples > 0) { mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, HDR ? gl.RGBA16F : gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, mc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md) }
      else { gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md) }
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); const ok2 = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (!(ok && ok2)) { gl.deleteRenderbuffer(md); if (mc) gl.deleteRenderbuffer(mc); if (ms) gl.deleteFramebuffer(ms); gl.deleteTexture(scene.t); gl.deleteFramebuffer(scene.fb); if (samples > 0) samples = 0; else HDR = false; continue }
      const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1), qw = Math.max(2, w >> 2), qh = Math.max(2, h >> 2);
      T = { ms, mc, md, scene, b0: rt(bw, bh), b1: rt(bw, bh), q0: rt(qw, qh), q1: rt(qw, qh), w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return
    }
  }
  let dpr = 1;
  function resize() { const cw = Math.max(2, wrap.clientWidth), ch = Math.max(2, wrap.clientHeight || cw * .62); dpr = opts.dpr || Math.min(window.devicePixelRatio || 1, 2); const k = dpr * S.scale * (opts.quality || 1), w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (w === curW && h === curH) return; curW = w; curH = h; cv.width = w; cv.height = h; makeT(w, h) }
  S.resize = resize;
  const pass = (pr, tgt, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fb : null); gl.viewport(0, 0, tgt ? tgt.w : curW, tgt ? tgt.h : curH); gl.useProgram(pr.p); set && set(pr); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3) };
  const tx = (pr, n, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[n], unit) };

  /* scenes */
  let GAL = null, orbitL = [], belt = null;
  function bodyDef(def, extra) { return Object.assign({ n: def.n, tex: def.tex, r: def.r, a: def.a || 0, per: def.per || 1, spin: 0, spinRate: def.spin || .3, tilt: def.tilt || 0, atm: def.atm, amb: def.amb, bump: def.bump, micro: def.micro, ring: def.ring, clouds: def.clouds, pos: [0, 0, 0], phase: 0, cs: 0, parent: null }, extra || {}) }
  function setScene(name) {
    name = ALIAS[String(name || "").toLowerCase().trim()] || (SCENES[name] ? name : "earth"); S.scene = name; S.bodies = []; S.follow = null; S.want = null; const c = S.cam;
    if (name === "earth") {
      const e = bodyDef(PLANETS[2], { r: 1, spinRate: .07, phase: 0 }); const m = bodyDef({ n: "Moon", tex: "moon", r: .2727, a: 14, per: 260, amb: [.02, .02, .025], bump: .1, micro: .14, spin: TAU / 260 }, { parent: e, phase: 1.7 });
      S.bodies = [e, m]; need("earth"); need("clouds"); need("moon"); c.dist = 3.7 * fit(); c.tx = c.ty = c.tz = 0; c.yaw = .45; c.pitch = .22; S.minD = 1.32; S.maxD = 70; S.sunI = 3.1
    } else if (name === "solar") {
      const L = PLANETS.map((d, i) => bodyDef(d, { phase: i * 1.9 + .6, spinRate: d.spin * .6 })); const e = L[2]; const m = bodyDef({ n: "Moon", tex: "moon", r: .16, a: 1.3, per: 22, amb: [.02, .02, .025], bump: .1, micro: .14, spin: TAU / 22 }, { parent: e, phase: 1 });
      const sun = bodyDef({ n: "Sun", tex: null, r: 3.3, a: 0, per: 1, spin: .04 }, { isSun: true }); S.bodies = [sun].concat(L, [m]); S.bodies.forEach(b => { if (b.tex) need(b.tex) }); need("clouds");
      c.dist = 78; c.pitch = .42; c.yaw = .5; c.tx = c.ty = c.tz = 0; S.minD = .3; S.maxD = 190; S.sunI = 2.3;
      orbitL = L.map(b => { const a = new Float32Array(257 * 3); for (let i = 0; i <= 256; i++) { const t = i / 256 * TAU; a[i * 3] = Math.cos(t) * b.a; a[i * 3 + 2] = Math.sin(t) * b.a } return lines(a) });
      if (!belt) { const r = rng(5), n = 6500, Pp = new Float32Array(n * 3), Cc = new Float32Array(n * 3), Zz = new Float32Array(n); for (let i = 0; i < n; i++) { const a = r() * TAU, d = 21.7 + r() * 3.2 + gauss(r) * .35; Pp[i * 3] = Math.cos(a) * d; Pp[i * 3 + 1] = gauss(r) * .22; Pp[i * 3 + 2] = Math.sin(a) * d; const g = .22 + r() * .4; Cc[i * 3] = g * 1.05; Cc[i * 3 + 1] = g * .95; Cc[i * 3 + 2] = g * .85; Zz[i] = .035 + Math.pow(r(), 4) * .12 } belt = pts({ P: Pp, C: Cc, Z: Zz, n }) }
    } else {
      if (!GAL) { const d = galaxyData(100, 11); GAL = { stars: pts(d.stars), dust: pts(d.dust), neb: pts(d.neb), core: pts(d.core) } }
      c.dist = 240; c.pitch = .62; c.yaw = .3; c.tx = c.ty = c.tz = 0; S.minD = 12; S.maxD = 420; S.sunI = 1; S.ready = true
    }
    S.bodies.forEach(b => { b.spin = Math.random() * TAU }); updateBodies(0); buildLabels();
    if (jobs.length) S.ready = false; if (S.onscene) try { S.onscene(name) } catch (e) { }
  }
  function updateBodies(dt) {
    if (S.scene === "earth") { const sa = 1.7 + S.t * .012; S.sunDir = norm([Math.sin(sa), .2, Math.cos(sa)]) }
    S.bodies.forEach(b => { b.spin += dt * b.spinRate; if (b.cs != null && b.clouds) b.cs += dt * .012 });
    
    S.bodies.forEach(b => { if (b.isSun) { b.pos = [0, 0, 0]; return } const base = b.parent ? b.parent.pos : [0, 0, 0]; if (S.scene === "earth" && !b.parent) { b.pos = [0, 0, 0]; return } const a = b.phase + S.t * TAU / b.per; b.pos = [base[0] + Math.cos(a) * b.a, base[1], base[2] + Math.sin(a) * b.a] });
    S.bodies.forEach(b => { if (b.parent && S.scene === "earth") b.spin = b.phase + S.t * TAU / b.per + PI }); S.bodies.forEach(b => { if (b.parent && S.scene === "solar") b.spin = b.phase + S.t * TAU / b.per + PI })
  }
  const fit = () => clamp(1 / ((curW / curH || 1) * 1.05), 1, 2.3);
  S.bodyNames = () => S.bodies.map(b => b.n);
  S.setScene = setScene;
  S.focus = function (name) {
    if (!name) { S.follow = null; S.want = { dist: (S.scene === "solar" ? 78 : S.scene === "galaxy" ? 240 : 3.7) * fit() }; return true }
    const b = S.bodies.filter(x => x.n.toLowerCase() === String(name).toLowerCase())[0]; if (!b) return false; S.follow = b; S.want = { dist: b.r * (b.ring ? 6.4 : b.isSun ? 3.4 : 3.5) * fit() }; S.idle = 0; return true
  };
  S.setSpeed = v => { S.speed = clamp(+v || 0, 0, 60) };
  S.cinematic = on => { S.cinema = !!on; S.cinT = 0; S.cinI = 0 };

  /* labels */
  let labEl = null;
  function buildLabels() {
    if (labEl) { labEl.remove(); labEl = null } if (opts.labels === false || opts.noInput || S.scene === "galaxy") return;
    labEl = document.createElement("div"); labEl.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden"; if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative"; wrap.appendChild(labEl);
    S.bodies.forEach(b => { const e = document.createElement("button"); e.type = "button"; e.textContent = b.n; e.style.cssText = "position:absolute;left:0;top:0;pointer-events:auto;background:rgba(8,10,22,.35);color:#dfe6ff;border:1px solid rgba(160,180,255,.22);border-radius:99px;padding:3px 9px;font:500 10.5px/1.2 'Space Mono',ui-monospace,monospace;letter-spacing:.8px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);white-space:nowrap;will-change:transform;opacity:0"; e.onclick = ev => { ev.stopPropagation(); S.focus(b.n); S.fly = true }; b.lab = e; labEl.appendChild(e) })
  }
  function placeLabels(VP) {
    if (!labEl) return; const w = wrap.clientWidth, h = wrap.clientHeight;
    S.bodies.forEach(b => { const e = b.lab; if (!e) return; const p = b.pos, cw = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (cw <= 0) { e.style.opacity = 0; return }
      const x = (VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / cw, y = (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / cw; const sx = (x * .5 + .5) * w, sy = (1 - (y * .5 + .5)) * h, d = Math.hypot(S.eye[0] - p[0], S.eye[1] - p[1], S.eye[2] - p[2]);
      const px = b.r / d * h / (2 * Math.tan(S.cam.fov / 2)); const oy = Math.max(10, px + 6); const hide = (S.follow === b && px > 40) || sx < -40 || sx > w + 40 || sy < -20 || sy > h + 20 || (S.scene === "earth" && b.n === "Moon" && px < 3 && d < 3);
      e.style.opacity = hide ? 0 : (px < 2 && S.scene !== "solar" ? .7 : .95); e.style.transform = `translate(${Math.round(sx - e.offsetWidth / 2)}px,${Math.round(sy + oy)}px)`; e.style.pointerEvents = hide ? "none" : "auto" })
  }

  /* draw */
  function bindCubes(b) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, texOf(b, "alb") || DEF.gray); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, texOf(b, "aux") || DEF.black); gl.activeTexture(gl.TEXTURE2); const ct = TX.clouds && !jobs.some(j => j.tex === TX.clouds.cld) ? TX.clouds.cld : DEF.black; gl.bindTexture(gl.TEXTURE_CUBE_MAP, ct) }
  function model(b, extraSpin, k) { return M.mul(M.T(b.pos[0], b.pos[1], b.pos[2]), M.mul(M.RZ(b.tilt), M.mul(M.RY(b.spin + (extraSpin || 0)), M.S(b.r * (k || 1))))) }
  function lightW(b) { return S.scene === "earth" ? S.sunDir : norm([-b.pos[0], -b.pos[1], -b.pos[2]]) }
  function sunI(b) { return S.scene === "solar" ? S.sunI * lerp(1, .55, clamp((b.a || 0) / 55, 0, 1)) * (b.parent ? 1 : 1) : S.sunI }
  function objFrame(b, extra) { const L = toObj(lightW(b), b.tilt, b.spin + (extra || 0)), cw = [(S.eye[0] - b.pos[0]) / b.r, (S.eye[1] - b.pos[1]) / b.r, (S.eye[2] - b.pos[2]) / b.r], co = toObj(cw, b.tilt, b.spin + (extra || 0)); return { L, co } }
  let VPm = null, camB = null;
  function camBasis() { const c = S.cam, cp = Math.cos(c.pitch), eye = [c.tx + c.dist * cp * Math.sin(c.yaw), c.ty + c.dist * Math.sin(c.pitch), c.tz + c.dist * cp * Math.cos(c.yaw)]; const f = norm([c.tx - eye[0], c.ty - eye[1], c.tz - eye[2]]); let r = norm([f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]); r = norm([-f[2], 0, f[0]]); const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return { eye, f, r, u } }
  function renderFrame() {
    if (!T) return; const c = S.cam, B = camBasis(), asp = curW / curH; S.eye = B.eye; camB = B;
    const near = clamp(c.dist * .012, .0025, 2), proj = M.persp(c.fov, asp, near, 9000), view = M.look(B.eye, [c.tx, c.ty, c.tz], [0, 1, 0]); VPm = M.mul(proj, view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms || T.scene.fb); gl.viewport(0, 0, curW, curH); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    /* background */
    gl.disable(gl.DEPTH_TEST); gl.useProgram(P.bg.p); f3(P.bg, "uFwd", B.f); f3(P.bg, "uRight", B.r); f3(P.bg, "uUp", B.u); f3(P.bg, "uSunDir", S.sunDir); f1(P.bg, "uTanF", Math.tan(c.fov / 2)); f1(P.bg, "uAsp", asp); f1(P.bg, "uMW", S.scene === "galaxy" ? .35 : 1); f1(P.bg, "uTime", S.clock); f1(P.bg, "uSunSize", S.scene === "earth" ? .028 : 0); f1(P.bg, "uDeep", S.scene === "galaxy" ? 1 : 0); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (S.scene === "galaxy") drawGalaxy(); else drawSystem();
    /* resolve + post */
    if (T.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fb); gl.blitFramebuffer(0, 0, curW, curH, 0, 0, curW, curH, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
    pass(P.bright, T.b0, p => { tx(p, "uTex", 0, T.scene.t); f1(p, "uThr", HDR ? 1.6 : .75) });
    pass(P.blur, T.b1, p => { tx(p, "uTex", 0, T.b0.t); gl.uniform2f(p.u.uDir, 1 / T.b0.w, 0) }); pass(P.blur, T.b0, p => { tx(p, "uTex", 0, T.b1.t); gl.uniform2f(p.u.uDir, 0, 1 / T.b0.h) });
    pass(P.bright, T.q0, p => { tx(p, "uTex", 0, T.b0.t); f1(p, "uThr", 0) });
    pass(P.blur, T.q1, p => { tx(p, "uTex", 0, T.q0.t); gl.uniform2f(p.u.uDir, 1.8 / T.q0.w, 0) }); pass(P.blur, T.q0, p => { tx(p, "uTex", 0, T.q1.t); gl.uniform2f(p.u.uDir, 0, 1.8 / T.q0.h) });
    pass(P.comp, null, p => { tx(p, "uScene", 0, T.scene.t); tx(p, "uB1", 1, T.b0.t); tx(p, "uB2", 2, T.q0.t); f1(p, "uExp", HDR ? 1 : .8); f1(p, "uB1k", S.scene === "galaxy" ? .55 : .32); f1(p, "uB2k", S.scene === "galaxy" ? .6 : .42); f1(p, "uVig", .38); f1(p, "uGrain", opts.fixed ? .006 : .022); f1(p, "uTime", S.clock); f1(p, "uFade", S.fade); f1(p, "uHdr", HDR ? 1 : 0); f1(p, "uSat", 1.06) });
    gl.activeTexture(gl.TEXTURE0); placeLabels(VPm)
  }
  function drawSystem() {
    const bodies = S.bodies;
    if (S.scene === "solar") {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(P.ln.p); m4(P.ln, "uVP", VPm); gl.uniform4f(P.ln.u.uCol, .55, .65, 1, .16); orbitL.forEach(o => { gl.bindVertexArray(o.vao); gl.drawArrays(gl.LINE_STRIP, 0, o.n) });
      gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.pt.p); m4(P.pt, "uVP", M.mul(VPm, M.RY(S.t * .01))); f1(P.pt, "uPS", curH / (2 * Math.tan(S.cam.fov / 2))); f1(P.pt, "uMin", 1.1); f1(P.pt, "uMax", 4); f1(P.pt, "uDust", 0); gl.bindVertexArray(belt.vao); gl.drawArrays(gl.POINTS, 0, belt.n); gl.depthMask(true); gl.disable(gl.BLEND);
      const sun = bodies[0]; gl.useProgram(P.sun.p); m4(P.sun, "uVP", VPm); m4(P.sun, "uM", model(sun)); f1(P.sun, "uRa", 1); f3(P.sun, "uCO", [S.eye[0] / sun.r, S.eye[1] / sun.r, S.eye[2] / sun.r]); f1(P.sun, "uTime", S.clock); gl.bindVertexArray(SPH.vao); gl.drawElements(gl.TRIANGLES, SPH.n, gl.UNSIGNED_INT, 0);
    }
    /* opaque planet bodies */
    gl.useProgram(P.pl.p); m4(P.pl, "uVP", VPm); f1(P.pl, "uRa", 1); f1(P.pl, "uTime", S.clock); gl.bindVertexArray(SPH.vao);
    bodies.forEach(b => { if (b.isSun) return; const fr = objFrame(b); m4(P.pl, "uM", model(b)); f3(P.pl, "uLO", fr.L); f3(P.pl, "uCO", fr.co); f1(P.pl, "uType", TYPES[b.tex] || 0); f1(P.pl, "uBump", b.bump); f1(P.pl, "uMicro", b.micro); f1(P.pl, "uSunI", sunI(b)); f1(P.pl, "uCS", b.cs || 0); f1(P.pl, "uRing", b.ring ? 1 : 0); f1(P.pl, "uAmbK", 1); f3(P.pl, "uAtm", b.amb || [.02, .02, .02]); const at = b.atm; f3(P.pl, "uRimC", at ? [at.c[0] * .35, at.c[1] * .35, at.c[2] * .35].map(v => v * at.k) : [0, 0, 0]); bindCubes(b); gl.drawElements(gl.TRIANGLES, SPH.n, gl.UNSIGNED_INT, 0) });
    if (S.scene === "solar") { const sun = bodies[0]; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(P.glow.p); m4(P.glow, "uVP", VPm); f3(P.glow, "uC", sun.pos); f3(P.glow, "uR", camB.r); f3(P.glow, "uU", camB.u); f1(P.glow, "uS", sun.r * 3.4); f3(P.glow, "uCol", [1, .6, .26]); f1(P.glow, "uTime", S.clock); f1(P.glow, "uK", .9); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.disable(gl.BLEND) }
    /* transparent shells */
    gl.enable(gl.BLEND); gl.depthMask(false);
    bodies.forEach(b => {
      if (b.isSun) return;
      if (b.ring) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const fr = objFrame(b); gl.useProgram(P.ring.p); m4(P.ring, "uVP", VPm); m4(P.ring, "uM", model(b)); f3(P.ring, "uLO", fr.L); f3(P.ring, "uCO", fr.co); f1(P.ring, "uSunI", sunI(b)); gl.bindVertexArray(RING.vao); gl.drawElements(gl.TRIANGLES, RING.n, gl.UNSIGNED_INT, 0) }
      if (b.clouds && TX.clouds && !jobs.some(j => j.tex === TX.clouds.cld)) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const fr = objFrame(b, b.cs); gl.useProgram(P.cl.p); m4(P.cl, "uVP", VPm); m4(P.cl, "uM", model(b, b.cs)); f1(P.cl, "uRa", 1.012); f3(P.cl, "uLO", fr.L); f3(P.cl, "uCO", fr.co); f1(P.cl, "uSunI", sunI(b)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, TX.clouds.cld); gl.bindVertexArray(SPH.vao); gl.drawElements(gl.TRIANGLES, SPH.n, gl.UNSIGNED_INT, 0) }
    });
    gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.atm.p); m4(P.atm, "uVP", VPm); gl.bindVertexArray(SPH.vao);
    bodies.forEach(b => { const at = b.atm; if (!at || b.isSun) return; const fr = objFrame(b); m4(P.atm, "uM", model(b)); f1(P.atm, "uRa", at.ra); f3(P.atm, "uLO", fr.L); f3(P.atm, "uCO", fr.co); f3(P.atm, "uBeta", at.c); f1(P.atm, "uH", at.h); f1(P.atm, "uInt", at.k); f1(P.atm, "uSunI", sunI(b)); gl.drawElements(gl.TRIANGLES, SPH.n, gl.UNSIGNED_INT, 0) });
    gl.depthMask(true); gl.disable(gl.BLEND)
  }
  function drawGalaxy() {
    const c = S.cam; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(P.pt.p); const spin = S.t * .006; m4(P.pt, "uVP", M.mul(VPm, M.RY(spin))); const ps = curH / (2 * Math.tan(c.fov / 2)); f1(P.pt, "uPS", ps); f1(P.pt, "uMin", 1.15); f1(P.pt, "uMax", 70); f1(P.pt, "uDust", 0);
    gl.bindVertexArray(GAL.stars.vao); gl.drawArrays(gl.POINTS, 0, GAL.stars.n); f1(P.pt, "uMin", 1); gl.bindVertexArray(GAL.neb.vao); gl.drawArrays(gl.POINTS, 0, GAL.neb.n); gl.bindVertexArray(GAL.core.vao); gl.drawArrays(gl.POINTS, 0, GAL.core.n);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); f1(P.pt, "uDust", 1); f1(P.pt, "uMin", 3); gl.bindVertexArray(GAL.dust.vao); gl.drawArrays(gl.POINTS, 0, GAL.dust.n);
    gl.depthMask(true); gl.disable(gl.BLEND)
  }

  /* camera input */
  const ptrs = new Map(); let pinch = 0;
  function touch() { S.idle = 0; S.fly = false }
  if (!opts.noInput) {
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); touch(); S.vy = S.vp = 0; if (ptrs.size === 2) { const a = [...ptrs.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) } });
    cv.addEventListener("pointermove", e => { const o = ptrs.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; o[0] = e.clientX; o[1] = e.clientY; touch();
      if (ptrs.size === 1) { const k = .0055 * clamp(S.cam.fov / .9, .3, 1.4); S.cam.yaw -= dx * k; S.cam.pitch = clamp(S.cam.pitch + dy * k, -1.5, 1.5); S.vy = -dx * k * 60; S.vp = dy * k * 60 }
      else if (ptrs.size === 2) { const a = [...ptrs.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch > 0) zoom(pinch / d); pinch = d } });
    const up = e => { ptrs.delete(e.pointerId); pinch = 0 }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", e => { e.preventDefault(); touch(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  }
  function zoom(k) { const lo = (S.follow ? S.follow.r * 1.28 : 1) * (S.scene === "galaxy" ? 1 : 1), c = S.cam; c.dist = clamp(c.dist * k, S.follow ? lo : S.minD, S.maxD) }

  /* loop */
  let last = 0, raf = 0, ema = 16, adaptT = 0;
  function tick(now) {
    if (S.destroyed) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; if (document.hidden) return;
    if (jobs.length) { const n = opts.fixed ? 1 : (now - (S.bakeT || 0) > 600 ? 1 : 1); bakeStep() }
    step(dt); ema = ema * .92 + dt * 1000 * .08; adaptT += dt;
    if (!opts.fixed && !opts.dpr && adaptT > 1.2 && !jobs.length) { adaptT = 0; if (ema > 26 && S.scale > .55) { S.scale = Math.max(.55, S.scale - .1); resize() } else if (ema < 15 && S.scale < 1) { S.scale = Math.min(1, S.scale + .05); resize() } }
    renderFrame(); if (S.onframe) try { S.onframe(S) } catch (e) { }
  }
  function step(dt) {
    S.clock += dt; S.t += dt * S.speed; updateBodies(dt * S.speed); const c = S.cam; S.idle += dt;
    if (S.follow) { const p = S.follow.pos, k = 1 - Math.exp(-dt * 5); c.tx += (p[0] - c.tx) * k; c.ty += (p[1] - c.ty) * k; c.tz += (p[2] - c.tz) * k } else { const k = 1 - Math.exp(-dt * 3.5); c.tx *= 1 - k; c.ty *= 1 - k; c.tz *= 1 - k }
    if (S.want && S.want.dist != null) { const k = 1 - Math.exp(-dt * 2.4); c.dist += (S.want.dist - c.dist) * k; if (Math.abs(S.want.dist - c.dist) < S.want.dist * .01) S.want = null }
    if (!ptrs.size) { c.yaw += S.vy * dt; c.pitch = clamp(c.pitch + S.vp * dt, -1.5, 1.5); const dm = Math.exp(-dt * 3.2); S.vy *= dm; S.vp *= dm; if (S.idle > 2.2 && S.auto && !S.cinema) c.yaw += S.auto * dt * clamp(S.idle - 2.2, 0, 1) }
    if (S.cinema) cinematicStep(dt)
  }
  function cinematicStep(dt) {
    const c = S.cam; S.cinT += dt; c.yaw += dt * .085; c.pitch = .18 + Math.sin(S.cinT * .21) * .16;
    const dur = S.scene === "solar" ? 9 : 14;
    if (S.cinT > dur) { S.cinT = 0; if (S.scene === "solar") { const L = S.bodies.filter(b => !b.parent || b.isSun); S.cinI = (S.cinI + 1) % L.length; S.focus(L[S.cinI].n); S.cam.yaw += 1.2 } else if (S.scene === "earth") { S.cinI = (S.cinI + 1) % 3; if (S.cinI === 0) S.focus("Earth"); else if (S.cinI === 1) S.want = { dist: 1.75 }; else { S.focus("Moon") } } else S.want = { dist: S.cinI++ % 2 ? 90 : 210 } }
  }
  /* manual / video use */
  S.renderAt = function (t, spec, dt) { spec = spec || {}; if (spec.scene && spec.scene !== S.scene) setScene(spec.scene); if (spec.focus !== undefined) { S.follow = null; if (spec.focus) { const b = S.bodies.filter(x => x.n.toLowerCase() === String(spec.focus).toLowerCase())[0]; if (b) S.follow = b } } S.t = t; const u = spec.u == null ? 0 : spec.u, c = S.cam; updateBodies(0); if (S.follow) { c.tx = S.follow.pos[0]; c.ty = S.follow.pos[1]; c.tz = S.follow.pos[2] }
    const L = (a, b) => a == null ? (b == null ? undefined : b) : (b == null ? a : lerp(a, b, u)); const y = L(spec.yaw0, spec.yaw1), p = L(spec.pitch0, spec.pitch1), d = L(spec.dist0, spec.dist1); if (y != null) c.yaw = y; if (p != null) c.pitch = p; if (d != null) c.dist = d; if (spec.fov) c.fov = spec.fov; S.clock = t; if (jobs.length) S.bakeAll(); resize(); renderFrame() };
  S.snapshot = function () { renderFrame(); try { return cv.toDataURL("image/jpeg", .9) } catch (e) { return null } };
  S.destroy = function () { S.destroyed = true; cancelAnimationFrame(raf); try { ro && ro.disconnect() } catch (e) { } if (labEl) labEl.remove(); try { const x = gl.getExtension("WEBGL_lose_context"); x && x.loseContext() } catch (e) { } cv.remove() };
  S.canvas = cv; S.names = SCENES;
  let ro = null; try { ro = new ResizeObserver(() => resize()); ro.observe(wrap) } catch (e) { addEventListener("resize", resize) }
  resize(); setScene(cfg.scene); if (opts.sync) S.bakeAll();
  if (!opts.manual) raf = requestAnimationFrame(tick);
  return S
}

/* ───────── full-screen studio (used by the Tools menu) ───────── */
let studio = null;
function open(scene) {
  if (studio) { try { studio.S.setScene(scene || "earth") } catch (e) { } return studio }
  const ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:99990;background:#000;color:#e8ecff;font:500 12px/1.3 'Space Mono',ui-monospace,monospace;overscroll-behavior:contain;-webkit-user-select:none;user-select:none";
  const w = document.createElement("div"); w.style.cssText = "position:absolute;inset:0"; ov.appendChild(w);
  const btn = (t, f, extra) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "background:rgba(10,12,26,.55);color:#e8ecff;border:1px solid rgba(160,180,255,.25);border-radius:99px;padding:9px 15px;font:inherit;letter-spacing:.6px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);white-space:nowrap;" + (extra || ""); b.onclick = f; return b };
  const top = document.createElement("div"); top.style.cssText = "position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 0;display:flex;justify-content:space-between;align-items:center;pointer-events:none";
  const title = document.createElement("div"); title.style.cssText = "letter-spacing:2.4px;text-transform:uppercase;font-size:11px;opacity:.85;text-shadow:0 1px 8px #000"; title.textContent = "Space Lab";
  const close = btn("✕", () => destroy(), "pointer-events:auto;padding:8px 13px"); top.appendChild(title); top.appendChild(close); ov.appendChild(top);
  const prog = document.createElement("div"); prog.style.cssText = "position:absolute;left:50%;top:75%;transform:translate(-50%,-50%);text-align:center;letter-spacing:1.6px;font-size:11px;opacity:.9;pointer-events:none;transition:opacity .6s"; prog.innerHTML = '<div style="width:150px;height:3px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin:0 auto 10px"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#8f86ff,#38e1ff);transition:width .2s"></i></div><span>FORGING WORLDS…</span>'; ov.appendChild(prog);
  const bar = document.createElement("div"); bar.style.cssText = "position:absolute;left:0;right:0;bottom:0;padding:0 12px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;flex-direction:column;gap:9px";
  const chips = document.createElement("div"); chips.style.cssText = "display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;padding:2px 2px"; const row = document.createElement("div"); row.style.cssText = "display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;padding:2px 2px";
  bar.appendChild(chips); bar.appendChild(row); ov.appendChild(bar); document.body.appendChild(ov);
  const S = create(w, { scene: scene || "earth" }, Object.assign({}, window.PHR_SPACE_OPTS || {})); if (!S) { ov.remove(); alert("WebGL2 is not available on this device."); return null }
  const sel = (el, on) => { el.style.background = on ? "rgba(143,134,255,.55)" : "rgba(10,12,26,.55)"; el.style.borderColor = on ? "rgba(190,184,255,.7)" : "rgba(160,180,255,.25)" };
  function fillChips() { chips.innerHTML = ""; if (S.scene === "galaxy") return; const all = btn("All", () => { S.focus(null); mark("") }, "padding:6px 12px"); all.dataset.n = ""; chips.appendChild(all); S.bodies.forEach(b => { const c = btn(b.n, () => { S.focus(b.n); mark(b.n) }, "padding:6px 12px"); c.dataset.n = b.n; chips.appendChild(c) }); mark("") }
  function mark(n) { [...chips.children].forEach(c => sel(c, c.dataset.n === n)) }
  const tabs = {}; Object.keys(SCENES).forEach(k => { const t = btn(SCENES[k], () => { S.setScene(k); sync() }); tabs[k] = t; row.appendChild(t) });
  const spd = btn("Speed ×1", () => { const l = [1, 8, 40, 0]; const i = (l.indexOf(S.speed) + 1) % l.length; S.setSpeed(l[i]); spd.textContent = l[i] ? "Speed ×" + l[i] : "Paused" }); row.appendChild(spd);
  const cin = btn("Cinematic", () => { S.cinematic(!S.cinema); sel(cin, S.cinema) }); row.appendChild(cin);
  const snap = btn("Save image", () => { const d = S.snapshot(); if (!d) return; const a = document.createElement("a"); a.href = d; a.download = "space-" + S.scene + ".jpg"; a.click() }); row.appendChild(snap);
  function sync() { Object.keys(tabs).forEach(k => sel(tabs[k], S.scene === k)); fillChips(); sel(cin, S.cinema) }
  S.onscene = () => { sync(); prog.style.opacity = S.ready ? 0 : 1 };
  /* build reveal: blueprint wireframe + named steps while the worlds are being forged, fading into the solid render */
  const STEPS = ["Laying out the sky", "Forging continents and oceans", "Spinning the clouds", "Lighting the atmosphere"];
  const steps = document.createElement("div"); steps.style.cssText = "margin-top:12px;text-align:left;display:inline-block;font-size:11px;letter-spacing:.8px;line-height:1.9;text-transform:none"; prog.appendChild(steps);
  const bp = document.createElement("canvas"); bp.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transition:opacity .9s;opacity:0"; ov.insertBefore(bp, prog);
  let bpOn = false, bpP = 0, bpRaf = 0;
  function bpDraw(ts) {
    if (S.destroyed || !bpOn) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = ov.clientWidth, H = ov.clientHeight;
    if (bp.width !== Math.round(W * dpr)) { bp.width = Math.round(W * dpr); bp.height = Math.round(H * dpr) }
    const c = bp.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const t = ts / 1000, cx = W / 2, cy = H * .5, R = Math.min(W, H) * .315, a = .55 * (1 - bpP * .6); c.lineWidth = 1; c.strokeStyle = "rgba(120,200,255," + a + ")";
    const sc = S.scene;
    if (sc === "earth" || sc === "solar") {
      if (sc === "earth") {
        c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
        for (let i = -3; i <= 3; i++) { const y = i / 4 * R, rx = Math.sqrt(Math.max(0, R * R - y * y)); c.beginPath(); c.ellipse(cx, cy + y, rx, rx * .22, 0, 0, 7); c.stroke() }
        for (let i = 0; i < 6; i++) { const ph = t * .5 + i * Math.PI / 6; c.beginPath(); c.ellipse(cx, cy, Math.abs(Math.cos(ph)) * R, R, 0, 0, 7); c.stroke() }
      } else { for (let i = 1; i <= 8; i++) { c.beginPath(); c.ellipse(cx, cy, R * .22 * i * .55 + 8, (R * .22 * i * .55 + 8) * .38, 0, 0, 7); c.stroke(); const ang = t * (.9 - i * .08) + i; c.fillStyle = "rgba(160,220,255," + a + ")"; c.beginPath(); c.arc(cx + Math.cos(ang) * (R * .22 * i * .55 + 8), cy + Math.sin(ang) * (R * .22 * i * .55 + 8) * .38, 2.4, 0, 7); c.fill() } }
    } else { for (let arm = 0; arm < 3; arm++) { c.beginPath(); for (let k = 0; k < 90; k++) { const r = k / 90 * R * 1.1, th = arm * 2.094 + k * .09 + t * .25; const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * .45; k ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke() } }
    const sy = cy - R + ((t * .6) % 1) * R * 2; c.strokeStyle = "rgba(160,235,255," + (.55 * (1 - bpP)) + ")"; c.beginPath(); c.moveTo(cx - R * 1.15, sy); c.lineTo(cx + R * 1.15, sy); c.stroke();
    bpRaf = requestAnimationFrame(bpDraw)
  }
  function bpStart() { if (bpOn) return; bpOn = true; bp.style.opacity = 1; bpRaf = requestAnimationFrame(bpDraw) }
  function bpStop() { bpOn = false; bp.style.opacity = 0; cancelAnimationFrame(bpRaf) }
  function stepsRender(p) { const k = Math.min(STEPS.length, Math.floor(p * STEPS.length) + (p >= 1 ? 0 : 0)); steps.innerHTML = STEPS.map((t, i) => '<div style="opacity:' + (i <= k ? 1 : .35) + '">' + (i < k || p >= 1 ? "✓ " : i === k ? "◦ " : "  ") + t + "</div>").join("") }
  S.onscene = () => { sync(); prog.style.opacity = S.ready ? 0 : 1; if (S.ready) bpStop(); else { bpP = 0; stepsRender(0); bpStart() } };
  S.onbake = p => { bpP = p; prog.firstChild.firstChild.style.width = Math.round(p * 100) + "%"; stepsRender(p); if (S.ready) { prog.style.opacity = 0; bpStop() } };
  sync(); if (S.ready) prog.style.opacity = 0; else { stepsRender(0); bpStart() }
  function destroy() { try { S.destroy() } catch (e) { } ov.remove(); studio = null }
  studio = { S, destroy, el: ov }; return studio
}
window.openSpace = open; window.PHR_SPACE = { create, open, SCENES, ALIAS, PLANETS: PLANETS.map(p => p.n) };
})();

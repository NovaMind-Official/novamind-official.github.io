/* Phraortes · Real 3D (real3d.js) — a small WebGL2 engine: sun shadows, mirrored water and wet streets, glass,
   sky with day/night, rain/snow/fog, bloom. On top of it: worlds (city, real map from OpenStreetMap, glass villa),
   a video maker and three 3D games. No libraries, no server. */
(function () {
  "use strict";
  var W = window, D = document, PI = Math.PI, TAU = PI * 2;
  if (W.PHR_R3D) return;

  /* ───────── maths ───────── */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)) }
  function mix(a, b, t) { return a + (b - a) * t }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] }
  function sm(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) }
  function ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]) }
  function look(e, t) { var z = norm(sub(e, t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
  function col(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2) }) }

  /* ───────── geometry: position 3, normal 3, colour 3, uv 2, material 1 ───────── */
  var M = { PLAIN: 0, FACADE: 1, ROAD: 2, PAVE: 3, GRASS: 4, PAINT: 5, GLASS: 6, LIGHT: 7, WOOD: 8, WATER: 9 };
  function Geo() { this.a = [] }
  Geo.prototype.v = function (p, n, c, u, m) { this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u[0], u[1], m) };
  Geo.prototype.quad = function (a, b, c, d, col_, m, uv) { var n = norm(cross(sub(b, a), sub(d, a))); uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; var P = [a, b, c, d];[0, 1, 2, 0, 2, 3].forEach(function (i) { this.v(P[i], n, col_, uv[i], m) }, this) };
  Geo.prototype.box = function (x, y, z, sx, sy, sz, c, m, yaw) { // centre x,z; y = bottom
    var hx = sx / 2, hz = sz / 2, cs = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), y1 = y + sy;
    function p(a, h, b) { return [x + a * cs + b * sn, h, z - a * sn + b * cs] }
    var q = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]];
    for (var i = 0; i < 4; i++) { var A = q[i], B = q[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]); this.quad(p(A[0], y, A[1]), p(B[0], y, B[1]), p(B[0], y1, B[1]), p(A[0], y1, A[1]), c, m, [[0, y], [L, y], [L, y1], [0, y1]]) }
    this.quad(p(-hx, y1, hz), p(hx, y1, hz), p(hx, y1, -hz), p(-hx, y1, -hz), c, m === M.FACADE ? M.PLAIN : m, [[x - hx, z + hz], [x + hx, z + hz], [x + hx, z - hz], [x - hx, z - hz]]);
  };
  Geo.prototype.rev = function (x, y, z, rows, seg, c, m, sx, sz) { // a turned shape: rows of [radius, height]
    sx = sx || 1; sz = sz || 1;
    for (var j = 0; j < rows.length - 1; j++) for (var i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, r0 = rows[j], r1 = rows[j + 1], k = this;
      var P = function (a, r) { return [x + Math.sin(a) * r[0] * sx, y + r[1], z + Math.cos(a) * r[0] * sz] };
      var N = function (a, jj) { var u = rows[Math.max(0, jj - 1)], v = rows[Math.min(rows.length - 1, jj + 1)], dr = v[0] - u[0], dh = v[1] - u[1]; return norm([Math.sin(a) * dh / sx, -dr, Math.cos(a) * dh / sz]) };
      [[a0, r0, j], [a1, r0, j], [a1, r1, j + 1], [a0, r0, j], [a1, r1, j + 1], [a0, r1, j + 1]].forEach(function (t) { k.v(P(t[0], t[1]), N(t[0], t[2]), c, [t[0], t[1][1]], m) });
    }
  };
  Geo.prototype.ball = function (x, y, z, rx, ry, rz, c, m, seg) { var rows = []; for (var j = 0; j <= 8; j++) { var a = -PI / 2 + j / 8 * PI; rows.push([Math.cos(a), Math.sin(a) * ry]) } this.rev(x, y, z, rows, seg || 12, c, m, rx, rz) };
  Geo.prototype.cyl = function (x, y, z, r, h, c, m, seg) { this.rev(x, y, z, [[0, 0], [r, 0], [r, .001], [r, h - .001], [r, h], [0, h]], seg || 10, c, m) };
  function area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 }
  function ears(p) { // ear clipping for building roofs and lakes
    var ix = p.map(function (_, i) { return i }), out = [], guard = 0; if (area(p) < 0) ix.reverse();
    function cr(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) }
    while (ix.length > 2 && guard++ < 4000) {
      var done = false;
      for (var i = 0; i < ix.length && !done; i++) {
        var a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length];
        if (cr(p[a], p[b], p[c]) <= 0) continue;
        if (ix.some(function (k) { return k !== a && k !== b && k !== c && cr(p[a], p[b], p[k]) >= 0 && cr(p[b], p[c], p[k]) >= 0 && cr(p[c], p[a], p[k]) >= 0 })) continue;
        out.push([a, b, c]); ix.splice(i, 1); done = true;
      }
      if (!done) ix.splice(0, 1);
    }
    return out;
  }
  Geo.prototype.flat = function (poly, y, c, m) { var self = this; ears(poly).forEach(function (t) { [t[0], t[2], t[1]].forEach(function (i) { self.v([poly[i][0], y, poly[i][1]], [0, 1, 0], c, poly[i], m) }) }) };
  Geo.prototype.prism = function (poly, h, c, m, roof) {
    var p = area(poly) > 0 ? poly : poly.slice().reverse(), u = 0;
    for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], h, a[1]], [b[0], h, b[1]], c, m, [[u + L, 0], [u, 0], [u, h], [u + L, h]]); u += L }
    this.flat(p, h, roof || c, M.PLAIN);
  };
  Geo.prototype.ribbon = function (line, w, y, c, m) { // a road along a polyline
    var s = 0; for (var i = 0; i < line.length - 1; i++) { var a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .1) continue; var nx = -dz / L * w / 2, nz = dx / L * w / 2, ex = dx / L * w * .2, ez = dz / L * w * .2;
      this.quad([a[0] - ex + nx, y, a[1] - ez + nz], [b[0] + ex + nx, y, b[1] + ez + nz], [b[0] + ex - nx, y, b[1] + ez - nz], [a[0] - ex - nx, y, a[1] - ez - nz], c, m, [[0, s], [0, s + L], [1, s + L], [1, s]]); s += L; y += .0006 }
  };

  /* ───────── things that move: car, person, dog, tree, lamp ───────── */
  function parts() {
    var P = {}, g;
    g = P.car = new Geo(); var paint = [1, 1, 1], dark = col("#15161b"), glass = col("#20303c");
    g.box(0, .34, 0, 1.9, .5, 4.3, paint, M.PAINT); g.box(0, .84, -.25, 1.72, .12, 2.5, paint, M.PAINT); g.box(0, .96, -.3, 1.66, .5, 2.05, glass, M.GLASS); g.box(0, 1.46, -.35, 1.6, .09, 1.7, paint, M.PAINT);
    [[-.95, 1.4], [.95, 1.4], [-.95, -1.4], [.95, -1.4]].forEach(function (w) { for (var i = 0; i < 16; i++) { var a = i / 16 * TAU, b = (i + 1) / 16 * TAU, x = w[0], s = x < 0 ? -.13 : .13; var q = function (t, r, dx) { return [x + dx, .37 + Math.sin(t) * r, w[1] + Math.cos(t) * r] }; g.quad(q(a, .37, -s), q(b, .37, -s), q(b, .37, s), q(a, .37, s), dark, M.PLAIN); var o = [x + s * 1.02, .37, w[1]]; if (s < 0) g.quad(o, q(b, .26, s * 1.02), q(a, .26, s * 1.02), o, col("#b9bec7"), M.PAINT); else g.quad(o, q(a, .26, s * 1.02), q(b, .26, s * 1.02), o, col("#b9bec7"), M.PAINT); g.quad(q(a, .37, s), q(b, .37, s), q(b, .26, s), q(a, .26, s), dark, M.PLAIN) } });
    [-.62, .62].forEach(function (x) { g.box(x, .58, 2.16, .42, .17, .06, col("#fff3c4"), M.LIGHT); g.box(x, .6, -2.16, .42, .14, .06, col("#ff2418"), M.LIGHT); g.box(x * 1.62, .95, .72, .2, .14, .2, paint, M.PAINT) });
    /* people: white = the tint (clothes); skin and hair keep their own colour */
    var skin = col("#c98f6b"), hair = col("#2a1c14"), lip = col("#9c4a44"), white = col("#f4f4f4");
    g = P.body = new Geo(); g.rev(0, .92, 0, [[0, 0], [.17, 0], [.16, .2], [.21, .46], [.19, .56], [.07, .62]], 14, [1, 1, 1], M.PLAIN, 1, .66); g.cyl(0, 1.52, 0, .055, .1, skin, M.PLAIN);
    g.ball(0, 1.73, 0, .125, .15, .13, skin, M.PLAIN, 16); g.ball(0, 1.79, -.025, .138, .11, .14, hair, M.PLAIN, 16); g.ball(0, 1.72, .128, .022, .035, .028, skin, M.PLAIN); g.ball(0, 1.665, .118, .042, .011, .012, lip, M.PLAIN);
    [-1, 1].forEach(function (s) { g.ball(s * .045, 1.752, .112, .022, .015, .012, white, M.PLAIN); g.ball(s * .045, 1.752, .123, .009, .01, .006, hair, M.PLAIN); g.box(s * .047, 1.775, .118, .05, .008, .012, hair, M.PLAIN); g.ball(s * .128, 1.73, 0, .018, .035, .025, skin, M.PLAIN); g.ball(s * .135, 1.695, .004, .008, .008, .008, col("#ffd36a"), M.PAINT) });
    g = P.leg = new Geo(); g.rev(0, 0, 0, [[0, -.86], [.055, -.86], [.062, -.45], [.085, -.02], [0, .04]], 10, col("#2d3650"), M.PLAIN); g.box(0, -.93, .045, .12, .08, .25, col("#1d1410"), M.PLAIN);
    g = P.arm = new Geo(); g.rev(0, 0, 0, [[0, -.5], [.032, -.5], [.038, -.28], [.058, 0], [0, .04]], 8, [1, 1, 1], M.PLAIN); g.cyl(0, -.62, 0, .03, .12, skin, M.PLAIN); g.ball(0, -.65, 0, .034, .05, .022, skin, M.PLAIN); for (var f = -2; f < 2; f++) g.box(f * .016 + .008, -.74, 0, .012, .06, .012, skin, M.PLAIN);
    g = P.dog = new Geo(); var fur = [1, 1, 1], nose = col("#141010"); g.ball(0, .46, 0, .17, .17, .36, fur, M.PLAIN, 14); g.ball(0, .68, .34, .13, .13, .13, fur, M.PLAIN, 14); g.ball(0, .65, .47, .065, .055, .09, fur, M.PLAIN); g.ball(0, .67, .555, .028, .022, .018, nose, M.PLAIN); [-1, 1].forEach(function (s) { g.ball(s * .1, .76, .3, .035, .085, .045, col("#6b4630"), M.PLAIN); g.ball(s * .05, .72, .452, .019, .019, .012, nose, M.PLAIN) }); g.rev(0, .52, -.34, [[0, 0], [.035, 0], [.01, .26]], 6, fur, M.PLAIN);
    g = P.paw = new Geo(); g.rev(0, 0, 0, [[0, -.36], [.04, -.36], [.04, -.3], [.035, -.1], [.06, .03], [0, .05]], 8, [1, 1, 1], M.PLAIN);
    g = P.tree = new Geo(); g.rev(0, 0, 0, [[.22, 0], [.14, 1.2], [.09, 2.4]], 8, col("#4b3322"), M.WOOD); var r = rng(7); for (var i = 0; i < 11; i++) { var s = .6 + r() * .55; g.ball((r() - .5) * 1.7, 2.6 + r() * 1.5, (r() - .5) * 1.7, s, s * .85, s, mix3(col("#2f6b33"), col("#6fa044"), r()), M.GRASS, 9) }
    g = P.lamp = new Geo(); g.cyl(0, 0, 0, .09, 5, col("#20242c"), M.PAINT); g.box(.45, 4.95, 0, 1, .09, .14, col("#20242c"), M.PAINT); g.box(.9, 4.82, 0, .34, .12, .22, col("#ffd28a"), M.LIGHT);
    g = P.gem = new Geo(); g.rev(0, -.5, 0, [[0, 0], [.42, .5], [0, 1]], 6, col("#ffcc33"), M.LIGHT);
    g = P.drone = new Geo(); g.ball(0, 0, 0, .6, .34, .6, col("#c8ccd6"), M.PAINT, 16); g.ball(0, .02, .52, .17, .17, .12, col("#ff3b30"), M.LIGHT); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) { g.box(k[0] * .55, .02, k[1] * .55, .14, .07, .14, col("#2a2d36"), M.PAINT); g.cyl(k[0] * .72, .14, k[1] * .72, .34, .02, col("#3a3f4c"), M.PAINT) });
    return P;
  }

  /* ───────── shaders ───────── */
  var SKY = "uniform vec3 uSun,uSunC,uZen,uHor;uniform float uNight,uCloud,uTime;" +
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1)),f.x),f.y);}" +
    "float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}" +
    "vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(y,.55));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,900.)*14.+pow(s,8.)*.22)*(1.-uCloud*.8);" +
    "if(d.y>0.){vec2 q=d.xz/(d.y+.12)*1.3+uTime*.006;float k=smoothstep(.62-uCloud*.42,.95-uCloud*.3,fbm(q));c=mix(c,mix(uHor,uSunC*.5+uZen*.5,.6)*(1.-uCloud*.35),k*.8*smoothstep(0.,.18,d.y));" +
    "c+=vec3(.8,.85,1.)*step(.9985,h21(floor(d.xz/(d.y+.3)*260.)))*uNight*(1.-k);}return c;}";
  var VS = "#version 300 es\nlayout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec2 uv;layout(location=4)in float mt;layout(location=5)in vec4 iP;layout(location=6)in vec4 iS;layout(location=7)in vec3 iC;" +
    "uniform mat4 uVP,uLVP;out vec3 W,N,C;out vec2 U;out vec4 L;flat out float T;" +
    "void main(){vec3 q=p*iS.xyz,m=n/max(iS.xyz,vec3(.001));float a=cos(iS.w),b=sin(iS.w);q=vec3(q.x,q.y*a-q.z*b,q.y*b+q.z*a);m=vec3(m.x,m.y*a-m.z*b,m.y*b+m.z*a);a=cos(iP.w);b=sin(iP.w);q=vec3(q.x*a+q.z*b,q.y,-q.x*b+q.z*a);m=vec3(m.x*a+m.z*b,m.y,-m.x*b+m.z*a);" +
    "W=q+iP.xyz;N=m;C=c*mix(vec3(1),iC,step(.999,min(c.r,min(c.g,c.b))));U=uv;T=mt;L=uLVP*vec4(W+normalize(m)*.08,1);gl_Position=uVP*vec4(W,1);}";
  var FS = "#version 300 es\nprecision highp float;precision highp sampler2DShadow;in vec3 W,N,C;in vec2 U;in vec4 L;flat in float T;out vec4 O;" + SKY +
    "uniform vec3 uEye,uAmbS,uAmbG,uFogC;uniform float uFog,uWet,uClip,uSnow,uShade;uniform sampler2DShadow uShadow;uniform sampler2D uMirror;uniform vec2 uRes;uniform vec4 uLamps[24];" +
    "float shadow(){vec3 q=L.xyz/L.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float s=0.,px=1./2048.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(uShadow,vec3(q.xy+vec2(x,y)*px*1.3,q.z-.0009));return s/9.;}" +
    "void main(){if(uClip>.5&&W.y<.03)discard;int m=int(T+.5);vec3 n=normalize(N),V=normalize(uEye-W);if(dot(n,V)<0.&&m!=6)n=-n;vec3 base=C,emit=vec3(0);float rough=.8,spec=.04,refl=0.,mirror=0.;" +
    "if(m==1){vec2 g=vec2(U.x/2.6,U.y/3.3),f=fract(g),id=floor(g);float h=h21(id+floor(base.xy*91.));float win=step(.14,f.x)*step(f.x,.86)*step(.2,f.y)*step(f.y,.84)*step(abs(n.y),.5)*step(1.,id.y);" +
    "float frame=win*(step(abs(f.x-.5),.012)+step(abs(f.y-.52),.012));base*=.86+.28*vn(U*vec2(1.7,5.))-.1*step(f.y,.07);if(U.y<3.3){float s=step(.08,fract(U.x/4.))*step(.4,U.y)*step(U.y,2.8)*step(abs(n.y),.5);base=mix(base,vec3(.015,.02,.03),s);emit+=vec3(1.,.7,.4)*s*(.05+uNight*1.3)*step(.3,h21(floor(U/4.)));refl=s*.25;}" +
    "if(win>0.&&frame<.5){base=vec3(.012,.018,.028);rough=.06;spec=.3;refl=.32+.2*h;emit+=mix(vec3(1.,.66,.32),vec3(.7,.82,1.),step(.82,h))*step(.58,fract(h*7.3))*uNight*(.7+h)*(.75+.25*f.y);}}" +
    "else if(m==2){float u=U.x,v=U.y;base*=.75+.5*vn(W.xz*9.)*vn(W.xz*.6+3.);float line=step(abs(u-.5),.012)*step(.5,fract(v/6.))+step(abs(u-.06),.008)+step(abs(u-.94),.008);base=mix(base,vec3(.6,.55,.4),clamp(line,0.,1.));rough=.7-uWet*.62;float pud=smoothstep(.42,.6,fbm(W.xz*.16));mirror=uWet*(.3+.65*pud);base*=1.-uWet*.5;}" +
    "else if(m==3){vec2 f=fract(W.xz/1.2);base*=.82+.3*h21(floor(W.xz/1.2))-.25*(step(f.x,.03)+step(f.y,.03));mirror=uWet*.3*smoothstep(.45,.65,fbm(W.xz*.2+5.));base*=1.-uWet*.35;rough=.8-uWet*.5;}" +
    "else if(m==4){base*=.65+.7*vn(W.xz*3.+W.y*5.)*(.6+.8*vn(W.xz*14.+W.y*11.));}" +
    "else if(m==5){rough=.14;spec=.25;refl=.16;}else if(m==6){rough=.02;spec=.5;refl=.55;}else if(m==7){emit+=base*(1.2+uNight*5.);}" +
    "else if(m==8){base*=.7+.5*vn(vec2(U.x*2.+W.x*1.5,W.y*14.+W.z*14.));}else{base*=.93+.14*vn(W.xz*7.+W.y*9.);}" +
    "if(uSnow>0.&&m!=7&&m!=6){float s=uSnow*smoothstep(.55,.9,n.y)*(.7+.3*vn(W.xz*2.));base=mix(base,vec3(.75,.78,.85),s);mirror*=1.-s;refl*=1.-s;}" +
    "float ndl=max(dot(n,uSun),0.),sh=ndl>0.?shadow():0.;vec3 H=normalize(uSun+V),amb=mix(uAmbG,uAmbS,n.y*.5+.5);float ao=mix(.55,1.,smoothstep(0.,3.5,W.y)+step(.9,n.y));" +
    "vec3 col=base*(amb*ao+uSunC*ndl*sh*uShade)+uSunC*pow(max(dot(n,H),0.),mix(400.,8.,rough))*sh*spec*(1.-rough)*4.*uShade;" +
    "for(int i=0;i<24;i++){if(uLamps[i].w<=0.)break;vec3 d=uLamps[i].xyz-W;float r2=dot(d,d);if(r2>400.)continue;float k=max(dot(n,normalize(d)),0.)*uLamps[i].w/(1.+r2*.12)*(1.-r2/400.);col+=base*vec3(1.,.68,.34)*k*5.;col+=vec3(1.,.68,.34)*pow(max(dot(n,normalize(normalize(d)+V)),0.),200.)*uWet*k*6.;}" +
    "float fr=pow(1.-max(dot(n,V),0.),5.);if(refl>0.){vec3 R=reflect(-V,n);vec3 env=R.y>0.?sky(R):uAmbG*1.4;col=mix(col,env,clamp(refl*(.35+.65*fr)*1.6,0.,.92));}" +
    "if(mirror>0.&&n.y>.9){vec2 s=gl_FragCoord.xy/uRes;s.y=1.-s.y;vec2 w=(vec2(vn(W.xz*5.+uTime),vn(W.xz*5.-uTime))-.5)*.008;vec3 mr=texture(uMirror,s+w).rgb*.6+texture(uMirror,s+w+vec2(0,.006)).rgb*.25+texture(uMirror,s+w-vec2(0,.012)).rgb*.15;col=mix(col,mr,clamp(mirror*(.25+.75*pow(1.-max(V.y,0.),3.)),0.,.92));}" +
    "if(m==9){vec2 q=W.xz*.55;float t=uTime*.8;float e=.15;float a=fbm(q+vec2(t*.3,t*.17))+fbm(q*2.3-vec2(t*.2,-t*.4))*.5;float ax=fbm(q+vec2(e+t*.3,t*.17))+fbm((q+vec2(e,0))*2.3-vec2(t*.2,-t*.4))*.5;float az=fbm(q+vec2(t*.3,e+t*.17))+fbm((q+vec2(0,e))*2.3-vec2(t*.2,-t*.4))*.5;" +
    "vec3 wn=normalize(vec3((a-ax)*.7,1.,(a-az)*.7));vec2 s=gl_FragCoord.xy/uRes;s.y=1.-s.y;vec3 mr=texture(uMirror,clamp(s+wn.xz*.09,.002,.998)).rgb;float f=.06+.94*pow(1.-max(dot(wn,V),0.),4.);col=mix(C*(amb+uSunC*.12),mr,clamp(f+.18,0.,.96))+uSunC*pow(max(dot(wn,H),0.),500.)*5.*sh;}" +
    "col+=emit;float d=length(uEye-W);float fg=1.-exp(-d*uFog*mix(1.,.45,clamp(W.y/60.,0.,1.)));col=mix(col,uFogC+uSunC*pow(max(dot(-V,uSun),0.),6.)*.25,fg);O=vec4(col,1);}";
  var QUAD = "#version 300 es\nout vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p*.5+.5;gl_Position=vec4(p,.99999,1);}";
  var SKYF = "#version 300 es\nprecision highp float;in vec2 q;out vec4 O;" + SKY + "uniform vec3 uX,uY,uZ;void main(){vec2 p=q*2.-1.;vec3 d=normalize(uZ+uX*p.x+uY*p.y);vec3 c=sky(d);if(d.y<0.)c=mix(uHor,uHor*.35,clamp(-d.y*4.,0.,1.));O=vec4(c,1);}";
  var BLUR = "#version 300 es\nprecision mediump float;in vec2 q;out vec4 O;uniform sampler2D s;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0);float w[5]=float[](.227,.194,.121,.054,.016);for(int i=-4;i<=4;i++){vec3 t=texture(s,q+d*float(i)).rgb;t=max(t-th,0.);c+=min(t,vec3(6.))*w[abs(i)];}O=vec4(c,1);}";
  var POST = "#version 300 es\nprecision mediump float;in vec2 q;out vec4 O;uniform sampler2D s,b1,b2;uniform float uToon;float lum(vec2 o){vec3 v=texture(s,q+o/vec2(textureSize(s,0))).rgb;v=v/(1.+v);return dot(v,vec3(.3,.6,.1));}void main(){vec2 p=q-.5;vec3 c=texture(s,q).rgb;c+=texture(b1,q).rgb*.16+texture(b2,q).rgb*.22;c*=.82;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.12);c*=1.-dot(p,p)*.38;if(uToon>.5){float g=dot(c,vec3(.299,.587,.114));c=mix(vec3(g),c,1.4);c=c*(floor(g*5.+.7)/5.+.04)/max(g,.04);float e=abs(lum(vec2(-1.5,0))-lum(vec2(1.5,0)))+abs(lum(vec2(0,-1.5))-lum(vec2(0,1.5)));c=clamp(c,0.,1.)*(1.-smoothstep(.07,.2,e)*.85);}c+=(fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;O=vec4(c,1);}";
  var DROPV = "#version 300 es\nuniform mat4 uVP;uniform vec3 uEye;uniform float uTime,uSnow;out float a;" +
    "void main(){int k=gl_InstanceID;float f=float(k);vec3 r=fract(vec3(f*.1031,f*.11369,f*.13787)+fract(f*vec3(.7548,.5698,.3141)));float sp=uSnow>.5?1.4:19.;vec3 p=vec3((r.x-.5)*50.,mod(r.y*30.-uTime*sp,30.),(r.z-.5)*50.);p.xz+=uEye.xz;p.y+=max(uEye.y-14.,0.);" +
    "if(uSnow>.5)p.x+=sin(uTime+f)*.6;p.y-=float(gl_VertexID)*(uSnow>.5?.07:.55);a=uSnow>.5?.8:.28;gl_Position=uVP*vec4(p,1);}";
  var DROPF = "#version 300 es\nprecision mediump float;in float a;out vec4 O;void main(){O=vec4(.75,.8,.95,a);}";
  var SHV = "#version 300 es\nlayout(location=0)in vec3 p;layout(location=5)in vec4 iP;layout(location=6)in vec4 iS;uniform mat4 uVP;void main(){vec3 q=p*iS.xyz;float a=cos(iS.w),b=sin(iS.w);q=vec3(q.x,q.y*a-q.z*b,q.y*b+q.z*a);a=cos(iP.w);b=sin(iP.w);q=vec3(q.x*a+q.z*b,q.y,-q.x*b+q.z*a);gl_Position=uVP*vec4(q+iP.xyz,1);}";
  var SHF = "#version 300 es\nprecision mediump float;void main(){}";

  /* ───────── renderer ───────── */
  function Engine(canvas) {
    var gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("webgl2");
    var hdr = !!gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
    function prog(v, f) { var p = gl.createProgram();[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh) }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); var u = {}; return { p: p, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) } } }
    var main = prog(VS, FS), skyP = prog(QUAD, SKYF), blur = prog(QUAD, BLUR), post = prog(QUAD, POST), drop = prog(DROPV, DROPF), shp = prog(SHV, SHF);
    function tex(w, h, internal, fmt, type, filter) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, null);[[gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]) }); return t }
    function color(w, h) { return hdr ? tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE) }
    function target(w, h, depth, samples) {
      var t = { w: w, h: h, f: gl.createFramebuffer(), t: color(w, h), rb: [] }; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0);
      if (depth) { var d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); t.rb.push(d) }
      if (samples) { t.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.ms); var c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, hdr ? gl.RGBA16F : gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); var z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); t.rb.push(c, z) }
      return t;
    }
    var shadowT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);[[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]) });
    var shadowF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowT, 0);
    var T = null, meshes = [];
    function free() { if (!T) return;[T.scene, T.mirror, T.b1, T.b1b, T.b2, T.b2b].forEach(function (t) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); if (t.ms) gl.deleteFramebuffer(t.ms); t.rb.forEach(function (r) { gl.deleteRenderbuffer(r) }) }) }
    function size(w, h) { if (canvas.width === w && canvas.height === h && T) return; free(); canvas.width = w; canvas.height = h; var s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); T = { scene: target(w, h, false, s), mirror: target(w >> 1, h >> 1, true), b1: target(w >> 2, h >> 2), b1b: target(w >> 2, h >> 2), b2: target(w >> 3, h >> 3), b2b: target(w >> 3, h >> 3) } }
    function mesh(geo, dynamic) {
      var vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.a), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 1, 11]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 48, a[2] * 4) });
      var m = { vao: vao, b: b, n: geo.a.length / 12, inst: null, count: 0, ib: null };
      if (dynamic) { m.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib);[[5, 4, 0], [6, 4, 4], [7, 3, 8]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 44, a[2] * 4); gl.vertexAttribDivisor(a[0], 1) }) }
      gl.bindVertexArray(null); meshes.push(m); return m;
    }
    function clear() { meshes.forEach(function (m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.b); if (m.ib) gl.deleteBuffer(m.ib) }); meshes = [] }
    function set(m, list) { var a = new Float32Array(list.length * 11); list.forEach(function (i, k) { a.set([i[0], i[1], i[2], i[3] || 0, i[4] || 1, i[5] || 1, i[6] || 1, i[7] || 0, i[8] == null ? 1 : i[8], i[9] == null ? 1 : i[9], i[10] == null ? 1 : i[10]], k * 11) }); m.count = list.length; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW) }
    function drawAll() { meshes.forEach(function (m) { if (!m.n) return; gl.bindVertexArray(m.vao); if (m.ib) { if (m.count) gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.count) } else { gl.vertexAttrib4f(5, 0, 0, 0, 0); gl.vertexAttrib4f(6, 1, 1, 1, 0); gl.vertexAttrib3f(7, 1, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, m.n) } }); gl.bindVertexArray(null) }
    function env(P, E) { gl.uniform3fv(P.u("uSun"), E.sun); gl.uniform3fv(P.u("uSunC"), E.sunC); gl.uniform3fv(P.u("uZen"), E.zen); gl.uniform3fv(P.u("uHor"), E.hor); gl.uniform1f(P.u("uNight"), E.night); gl.uniform1f(P.u("uCloud"), E.cloud); gl.uniform1f(P.u("uTime"), E.time) }
    function bindT(P, name, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(name), unit) }
    function pass(cam, asp, E, lvp, mirrored, to) {
      var eye = cam.eye, at = cam.at; if (mirrored) { eye = [eye[0], -eye[1], eye[2]]; at = [at[0], -at[1], at[2]] }
      var fov = cam.fov || .95, VP = mul(persp(fov, asp, .25, 2500), look(eye, at));
      var z = norm(sub(at, eye)), x = norm(cross(z, [0, 1, 0])), y = cross(x, z), t = Math.tan(fov / 2);
      gl.useProgram(skyP.p); env(skyP, E); gl.uniform3f(skyP.u("uX"), x[0] * t * asp, x[1] * t * asp, x[2] * t * asp); gl.uniform3f(skyP.u("uY"), y[0] * t, y[1] * t, y[2] * t); gl.uniform3fv(skyP.u("uZ"), z);
      gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(main.p); env(main, E); gl.uniformMatrix4fv(main.u("uVP"), false, VP); gl.uniformMatrix4fv(main.u("uLVP"), false, lvp); gl.uniform3fv(main.u("uEye"), eye);
      gl.uniform3fv(main.u("uAmbS"), E.ambS); gl.uniform3fv(main.u("uAmbG"), E.ambG); gl.uniform3fv(main.u("uFogC"), E.fogC); gl.uniform1f(main.u("uFog"), E.fog); gl.uniform1f(main.u("uWet"), mirrored ? 0 : E.wet); gl.uniform1f(main.u("uSnow"), E.snow); gl.uniform1f(main.u("uShade"), E.shade); gl.uniform1f(main.u("uClip"), mirrored ? 1 : 0);
      gl.uniform2f(main.u("uRes"), to.w, to.h); gl.uniform4fv(main.u("uLamps"), E.lamps); bindT(main, "uShadow", 0, shadowT); bindT(main, "uMirror", 1, mirrored ? T.b2.t : T.mirror.t);
      drawAll();
      return VP;
    }
    function screen(P, to) { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.useProgram(P.p) }
    function render(cam, E) {
      var asp = canvas.width / canvas.height, c = cam.focus || cam.at, R = cam.radius || 90;
      var lv = look([c[0] + E.sun[0] * 300, c[1] + E.sun[1] * 300, c[2] + E.sun[2] * 300], c), lvp = mul(ortho(R, 20, 700), lv);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowF); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shp.p); gl.uniformMatrix4fv(shp.u("uVP"), false, lvp); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); drawAll(); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.mirror.f); gl.viewport(0, 0, T.mirror.w, T.mirror.h); gl.clear(gl.DEPTH_BUFFER_BIT); pass(cam, asp, E, lvp, true, T.mirror);
      var S = T.scene; gl.bindFramebuffer(gl.FRAMEBUFFER, S.ms); gl.viewport(0, 0, S.w, S.h); gl.clear(gl.DEPTH_BUFFER_BIT); var VP = pass(cam, asp, E, lvp, false, S);
      if (E.rain || E.snow) { gl.useProgram(drop.p); gl.uniformMatrix4fv(drop.u("uVP"), false, VP); gl.uniform3fv(drop.u("uEye"), cam.eye); gl.uniform1f(drop.u("uTime"), E.time); gl.uniform1f(drop.u("uSnow"), E.snow ? 1 : 0); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (E.snow) { for (var k = 0; k < 3; k++) gl.drawArraysInstanced(gl.LINES, k, 2, 2600) } else gl.drawArraysInstanced(gl.LINES, 0, 2, 3000); gl.depthMask(true); gl.disable(gl.BLEND) }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.f); gl.blitFramebuffer(0, 0, S.w, S.h, 0, 0, S.w, S.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST);
      function bl(src, to, dx, dy, th) { screen(blur, to); bindT(blur, "s", 0, src.t); gl.uniform2f(blur.u("d"), dx / src.w, dy / src.h); gl.uniform1f(blur.u("th"), th); gl.drawArrays(gl.TRIANGLES, 0, 3) }
      bl(S, T.b1b, 3, 0, hdr ? 1.7 : .9); bl(T.b1b, T.b1, 0, 1.5, 0); bl(T.b1, T.b2b, 3, 0, 0); bl(T.b2b, T.b2, 0, 3, 0);
      screen(post); gl.uniform1f(post.u("uToon"), cam.toon ? 1 : 0); bindT(post, "s", 0, S.t); bindT(post, "b1", 1, T.b1.t); bindT(post, "b2", 2, T.b2.t); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return VP;
    }
    return { gl: gl, size: size, mesh: mesh, set: set, clear: clear, render: render, dispose: function () { clear(); free(); var e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext() } };
  }

  /* ───────── time of day and weather ───────── */
  function sky(hour, weather, time) {
    var a = (hour - 6) / 12 * PI, el = Math.sin(a), day = sm(-.08, .22, el), gold = sm(-.12, .05, el) * (1 - sm(.12, .55, el)), night = 1 - sm(-.12, .12, el);
    var cloud = weather === "rain" ? .95 : weather === "snow" ? .8 : weather === "fog" ? .6 : .2;
    var sun = norm(el > -.05 ? [Math.cos(a) * .8, Math.max(.05, el), .45] : [-.4, .65, -.5]);
    var sunC = el > -.05 ? mix3([3.1, 1.45, .6], [2.5, 2.32, 2.05], sm(.05, .5, el)).map(function (v) { return v * sm(-.05, .08, el) }) : [.14, .2, .38];
    var zen = mix3([.004, .007, .022], [.1, .26, .66], day), hor = mix3([.022, .03, .07], [.55, .68, .9], day); hor = mix3(hor, [1.05, .5, .26], gold * .75); zen = mix3(zen, [.18, .14, .36], gold * .6);
    var grey = (hor[0] + hor[1] + hor[2]) / 3; if (cloud > .5) { var k = (cloud - .5) * 1.7; hor = mix3(hor, [grey, grey, grey * 1.08], k); zen = mix3(zen, [grey * .6, grey * .62, grey * .7], k) }
    return { sun: sun, sunC: sunC, shade: 1 - cloud * .75, zen: zen, hor: hor, night: night, cloud: cloud, time: time, ambS: mix3(zen, hor, .45).map(function (v) { return v * (1 + cloud * .4) + .025 }), ambG: mix3([.015, .015, .025], [.2, .17, .14], day), fogC: mix3(hor, zen, .2), fog: weather === "fog" ? .012 : weather === "rain" ? .0032 : weather === "snow" ? .004 : .00055, wet: weather === "rain" ? 1 : 0, snow: weather === "snow" ? 1 : 0, rain: weather === "rain", lamps: new Float32Array(96) };
  }

  /* ───────── worlds ───────── */
  var WALLS = ["#b9a58d", "#8c5a46", "#c9c4ba", "#6f7783", "#46525f", "#a8815f", "#d8cdb8", "#5b4a44"];
  function blank() { return { geo: new Geo(), solids: [], lamps: [], trees: [], lanes: [], walks: [], spawn: [0, 6], reach: 140, view: { dist: 150, pitch: .42, at: [0, 14, 0] } } }
  function cityWorld(o) {
    var w = blank(), g = w.geo, r = rng(o.seed || 11), tall = o.tall || 1, B = 44, R = 14, N = 4, half = N * (B + R);
    g.quad([-half, 0, half], [half + 26, 0, half], [half + 26, 0, -half], [-half, 0, -half], col("#4a4a4d"), M.PAVE);
    g.quad([half + 26, -.6, half], [900, -.6, half], [900, -.6, -half], [half + 26, -.6, -half], col("#0b2a33"), M.WATER);
    g.quad([-900, -.6, -half], [900, -.6, -half], [900, -.6, -900], [-900, -.6, -900], col("#0b2a33"), M.WATER);
    g.quad([-900, -.02, 900], [half + 26, -.02, 900], [half + 26, -.02, half], [-900, -.02, half], col("#3c4a30"), M.GRASS);
    g.quad([-900, -.02, half], [-half, -.02, half], [-half, -.02, -half], [-900, -.02, -half], col("#3c4a30"), M.GRASS);
    for (var i = -N; i <= N; i++) {
      var c = i * (B + R);
      g.ribbon([[c, -half], [c, half]], R - 4, .02, col("#232428"), M.ROAD); g.ribbon([[-half, c], [half, c]], R - 4, .035, col("#232428"), M.ROAD);
      w.lanes.push([[c - 2.3, half], [c - 2.3, -half]], [[c + 2.3, -half], [c + 2.3, half]], [[-half, c - 2.3], [half, c - 2.3]], [[half, c + 2.3], [-half, c + 2.3]]);
    }
    for (var bx = -N; bx < N; bx++) for (var bz = -N; bz < N; bz++) {
      var x = (bx + .5) * (B + R), z = (bz + .5) * (B + R), near = Math.max(0, 1 - Math.hypot(x, z) / 210);
      w.walks.push([[x - B / 2 - .5, z - B / 2 - .5], [x + B / 2 + .5, z - B / 2 - .5]], [[x + B / 2 + .5, z + B / 2 + .5], [x - B / 2 - .5, z + B / 2 + .5]]);
      for (var k = -1; k <= 1; k += 2) for (var t = -12; t <= 12; t += 12) { w.trees.push([x + t, z + k * (B / 2 - 1.2)]) }
      w.lamps.push([x - B / 2 - 1.2, z - B / 2 - 1.2], [x + B / 2 + 1.2, z + B / 2 + 1.2]);
      if (bx === -1 && bz === -1) { g.quad([x - 20, .06, z + 20], [x + 20, .06, z + 20], [x + 20, .06, z - 20], [x - 20, .06, z - 20], col("#4a6b30"), M.GRASS); g.cyl(x, 0, z, 9, .5, col("#9a9a9a"), M.PAVE, 28); g.quad([x - 6, .55, z + 6], [x + 6, .55, z + 6], [x + 6, .55, z - 6], [x - 6, .55, z - 6], col("#2a6a70"), M.GLASS); for (var q = 0; q < 26; q++) w.trees.push([x - 17 + r() * 34, z + (r() < .5 ? -1 : 1) * (11 + r() * 6)]); continue }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        var sx = 13 + r() * 4, sz = 13 + r() * 4, px = x + q[0] * 9.2, pz = z + q[1] * 9.2, h = (9 + r() * 20 + near * near * (30 + r() * 90)) * tall, c = col(WALLS[r() * WALLS.length | 0]);
        g.box(px, 0, pz, sx, h, sz, c, M.FACADE); g.box(px, h, pz, sx + .5, .7, sz + .5, c, M.PLAIN);
        w.solids.push([px - sx / 2, pz - sz / 2, px + sx / 2, pz + sz / 2]);
        if (h > 45 * tall) { g.box(px, h + .7, pz, sx * .7, h * .22, sz * .7, c, M.FACADE); g.box(px, h * 1.22 + .7, pz, sx * .42, h * .12, sz * .42, c, M.FACADE); if (r() < .5) g.rev(px, h * 1.34 + .7, pz, [[1.3, 0], [.35, 5], [.08, h * .16]], 8, col("#cfd6df"), M.PAINT); g.box(px, h * 1.34 + .9, pz, .35, .35, .35, col("#ff3020"), M.LIGHT) }
        else { g.cyl(px + sx * .2, h + .7, pz - sz * .2, 1.4, 2.6, col("#5a3c28"), M.WOOD); g.box(px - sx * .2, h + .7, pz + sz * .2, 3, 1.2, 2.4, col("#777b80"), M.PAINT) }
      });
    }
    for (var s = -half; s < half; s += 9) w.trees.push([half + 9, s]);
    w.view = { dist: 250, pitch: .34, at: [20, 26, 0] }; w.reach = half; w.spawn = [2.3, 20];
    return w;
  }
  function villaWorld(o) {
    var w = blank(), g = w.geo, r = rng(o.seed || 5), stone = col("#d8d2c6"), wood = col("#8a5a34"), white = col("#e8e6e1"), dark = col("#26282e"), gl_ = col("#3a5560");
    var H = 3.3 * (o.tall || 1);
    /* lawn with a hole for the pool */
    var P = [-9, 5, 9, 15];
    [[-90, -90, 90, P[1]], [-90, P[3], 90, 90], [-90, P[1], P[0], P[3]], [P[2], P[1], 90, P[3]]].forEach(function (a) { g.quad([a[0], 0, a[3]], [a[2], 0, a[3]], [a[2], 0, a[1]], [a[0], 0, a[1]], col("#47682c"), M.GRASS) });
    g.quad([P[0], -.25, P[3]], [P[2], -.25, P[3]], [P[2], -.25, P[1]], [P[0], -.25, P[1]], col("#0d6675"), M.WATER);
    [[0, P[1] - .7, 20.8, 1.4], [0, P[3] + .7, 20.8, 1.4], [P[0] - .7, 10, 1.4, 10], [P[2] + .7, 10, 1.4, 10]].forEach(function (a) { g.box(a[0], -.3, a[1], a[2], .36, a[3], stone, M.PAVE) });
    g.box(0, -.1, -4, 20, .2, 13, col("#a9845c"), M.WOOD); g.box(0, -.08, 3, 20, .14, 1.8, stone, M.PAVE);
    /* shell: white slabs, a solid back wall, glass front and sides */
    g.box(0, H, -4.4, 21.6, .35, 14.6, white, M.PLAIN); g.box(0, H - .06, -4.4, 21.2, .06, 14.2, wood, M.WOOD); g.box(0, 0, -10.4, 20, H, .4, white, M.PLAIN);
    g.box(-10, 0, -7.4, .4, H, 6, stone, M.PAVE);
    for (var x = -10; x <= 10; x += 2.5) { g.box(x, 0, 2.4, .09, H, .12, dark, M.PAINT); if (x < 10 && Math.abs(x + 1.25) > 2) { g.quad([x + .05, .1, 2.4], [x + 2.45, .1, 2.4], [x + 2.45, H - .05, 2.4], [x + .05, H - .05, 2.4], gl_, M.GLASS); w.solids.push([x, 2.3, x + 2.5, 2.5]) } }
    for (var z = -4.4; z < 2.4; z += 3.4) g.box(10, 0, z, .09, H, .12, dark, M.PAINT);
    /* upper floor */
    g.box(-4, H + .35, -5, 11, H * .9, 9, white, M.PLAIN); for (x = -8.6; x < 1; x += 2.6) g.box(x, H + .7, -.45, 2.1, H * .65, .1, gl_, M.GLASS); g.box(-4, H * 1.9 + .35, -5, 12, .3, 10, dark, M.PLAIN);
    g.box(5.5, H + .35, 1.9, 8, 1.05, .08, gl_, M.GLASS); g.box(5.5, H + 1.4, 1.9, 8, .07, .14, dark, M.PAINT);
    /* rooms */
    function solid(x_, y_, z_, sx, sy, sz, c, m) { g.box(x_, y_, z_, sx, sy, sz, c, m); w.solids.push([x_ - sx / 2, z_ - sz / 2, x_ + sx / 2, z_ + sz / 2]) }
    var cloth = col("#9a3f32"), cream = col("#e3d6bf");
    g.box(-5.5, .1, -4, 6, .03, 4.4, col("#44506b"), M.PLAIN);
    solid(-5.5, .1, -6, 4.2, .45, 1.3, cloth, M.PLAIN); g.box(-5.5, .55, -6.5, 4.2, .75, .35, cloth, M.PLAIN); [-7.8, -3.2].forEach(function (x_) { g.box(x_, .1, -6, .35, .85, 1.3, cloth, M.PLAIN) });[-6.6, -4.4].forEach(function (x_) { g.ball(x_, .9, -6.2, .42, .34, .18, cream, M.PLAIN) });
    solid(-5.5, .5, -3.9, 2, .08, 1, wood, M.WOOD);[[-6.4, -4.3], [-4.6, -4.3], [-6.4, -3.5], [-4.6, -3.5]].forEach(function (p) { g.cyl(p[0], .1, p[1], .05, .42, dark, M.PAINT) }); g.cyl(-5.2, .58, -3.9, .12, .26, col("#2f7f86"), M.PAINT);
    g.box(-5.5, 1.1, -10.15, 3.6, 1.8, .08, col("#0b0d12"), M.GLASS); g.box(-5.5, .3, -10, 4.4, .5, .5, wood, M.WOOD);
    solid(5, .78, -5, 3.2, .09, 1.5, wood, M.WOOD);[[3.6, -5.6], [6.4, -5.6], [3.6, -4.4], [6.4, -4.4]].forEach(function (p) { g.cyl(p[0], .1, p[1], .06, .7, dark, M.PAINT) });
    [3.9, 5, 6.1].forEach(function (x_) { [-6.2, -3.8].forEach(function (z_) { g.box(x_, .1, z_, .55, .48, .55, dark, M.PAINT); g.box(x_, .58, z_ + (z_ < -5 ? -.24 : .24), .55, .65, .08, cream, M.PLAIN) }); g.cyl(x_, .87, -5, .2, .02, white, M.PAINT, 16) });
    [[-9, -9.4], [9, -9.2], [8.8, 1.4]].forEach(function (p) { g.cyl(p[0], .1, p[1], .32, .55, col("#b5663c"), M.PLAIN); for (var i = 0; i < 7; i++) g.ball(p[0] + (r() - .5) * .5, .8 + r() * .8, p[1] + (r() - .5) * .5, .24, .3, .24, col("#3f7f3a"), M.GRASS, 8) });
    [-5.5, 5].forEach(function (x_) { g.cyl(x_, H - .85, -5, .015, .8, dark, M.PAINT); g.ball(x_, H - .95, -5, .28, .18, .28, col("#ffd9a0"), M.LIGHT); w.lamps.push([x_, -5, H - 1.1]) });
    /* garden */
    [-15, 15].forEach(function (x_) { for (var z_ = -14; z_ <= 22; z_ += 6) w.trees.push([x_ + r() * 2, z_ + r() * 2]) }); for (x = -40; x <= 40; x += 7) w.trees.push([x, -22 - r() * 12]);
    for (x = -12; x <= 12; x += 1.5) { g.ball(x, .3, 19.5, .55, .45, .5, col("#4c7a34"), M.GRASS, 8); if (r() < .6) g.ball(x + .2, .7, 19.6, .12, .1, .12, col(["#ff5f7a", "#ffd23f", "#f4f1ea"][r() * 3 | 0]), M.PLAIN) }
    [[-11.5, 17], [11.5, 17], [-11.5, 3], [11.5, 3]].forEach(function (p) { w.lamps.push([p[0], p[1], 1]); g.cyl(p[0], 0, p[1], .08, .9, dark, M.PAINT); g.ball(p[0], 1, p[1], .16, .16, .16, col("#ffdca0"), M.LIGHT) });
    g.ribbon([[-90, 27], [90, 27]], 8, .03, col("#232428"), M.ROAD);
    w.lanes.push([[-90, 25.2], [90, 25.2]], [[90, 28.8], [-90, 28.8]]); w.walks.push([[-9, 3.4], [9, 3.4]], [[-13, 18], [13, 18]]);
    w.view = { dist: 34, pitch: .24, at: [0, 2.2, 0] }; w.reach = 45; w.spawn = [1, 4]; w.villa = true;
    return w;
  }
  /* a real place from OpenStreetMap (free, no key) */
  async function mapWorld(o) {
    var geo = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(o.place))).json();
    if (!geo || !geo[0]) throw new Error("place");
    var la = +geo[0].lat, lo = +geo[0].lon, at = "(around:420," + la + "," + lo + ")";
    var q = "[out:json][timeout:25];(way" + at + "[building];way" + at + "[highway];way" + at + "[natural=water];way" + at + "[waterway=riverbank];way" + at + "[leisure=park];);out geom 2600;";
    var res = await (await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q) })).json();
    return osmWorld(res, la, lo, o);
  }
  function osmWorld(res, la, lo, o) {
    var w = blank(), g = w.geo, r = rng(3), tall = o.tall || 1, kx = 111320 * Math.cos(la * PI / 180), kz = 110540, n = 0;
    g.quad([-900, -.05, 900], [900, -.05, 900], [900, -.05, -900], [-900, -.05, -900], col("#48484b"), M.PAVE);
    (res.elements || []).forEach(function (e) {
      if (!e.geometry || e.geometry.length < 2) return; var t = e.tags || {}, p = e.geometry.map(function (q) { return [(q.lon - lo) * kx, -(q.lat - la) * kz] });
      var closed = p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1; if (closed) p = p.slice(0, -1);
      if (t.building && closed) {
        var h = parseFloat(t.height) || (parseFloat(t["building:levels"]) * 3.3) || 8 + r() * 14; h = clamp(h, 3, 560) * tall; g.prism(p, h, col(WALLS[r() * WALLS.length | 0]), M.FACADE, col("#6a6a70")); n++;
        var xs = p.map(function (a) { return a[0] }), zs = p.map(function (a) { return a[1] }); w.solids.push([Math.min.apply(0, xs), Math.min.apply(0, zs), Math.max.apply(0, xs), Math.max.apply(0, zs)]);
      } else if (t.highway) {
        var big = /motorway|trunk|primary|secondary|tertiary|residential|unclassified/.test(t.highway), wd = /motorway|trunk|primary/.test(t.highway) ? 13 : big ? 8 : 2.5;
        g.ribbon(p, wd, big ? .03 + r() * .01 : .015, col(big ? "#232428" : "#6a655c"), big ? M.ROAD : M.PAVE);
        if (big && p.length > 1) { w.lanes.push(p); w.walks.push([p[0], p[1]]); for (var i = 0; i < p.length - 1; i += 2) w.lamps.push([p[i][0] + wd / 2 + 1, p[i][1] + 1]) }
      } else if (closed && (t.natural === "water" || t.waterway)) g.flat(p, .06, col("#0b2a33"), M.WATER);
      else if (closed && t.leisure === "park") { g.flat(p, .012, col("#47682c"), M.GRASS); for (var k = 0; k < p.length; k += 2) w.trees.push([p[k][0] * .96, p[k][1] * .96]) }
    });
    if (!n) throw new Error("empty");
    w.view = { dist: 330, pitch: .55, at: [0, 20, 0] }; w.reach = 420; w.spawn = w.lanes.length ? w.lanes[0][0] : [0, 0];
    return w;
  }

  /* ───────── a living scene: engine + world + movers ───────── */
  function Scene(canvas) {
    var E = Engine(canvas), P = parts(), mv, world = null, cars = [], folk = [], dogs = [], S = { hour: 17.6, weather: "clear", engine: E, extra: { gem: [], drone: [], car: [] } };
    function load(w) {
      E.clear(); world = S.world = w; E.mesh(w.geo); mv = {}; Object.keys(P).forEach(function (k) { mv[k] = E.mesh(P[k], true) });
      var r = rng(99), shirt = ["#b83b36", "#2f62a8", "#e0b13a", "#3d8a5a", "#e8e4da", "#33343c", "#7a4f9a"], paint = ["#c02a22", "#f2c11a", "#f2c11a", "#e9e9ec", "#14151a", "#2457a8", "#8a9099"];
      var nc = w.villa ? 3 : Math.min(70, w.lanes.length), np = w.villa ? 5 : Math.min(90, w.walks.length);
      cars = []; folk = []; dogs = [];
      for (var i = 0; i < nc; i++) { var l = w.lanes[w.villa ? i % w.lanes.length : (i * 7) % w.lanes.length]; if (l) cars.push({ path: l, s: r() * len(l), v: 7 + r() * 6, c: col(paint[r() * paint.length | 0]) }) }
      for (i = 0; i < np; i++) { var k = w.walks[i % w.walks.length]; if (k) folk.push({ path: k, s: r() * len(k) * 2, v: .9 + r() * .7, c: col(shirt[r() * shirt.length | 0]), h: .9 + r() * .18, off: (r() - .5) * 1.2 }) }
      for (i = 0; i < (w.villa ? 2 : 10); i++) { var d = w.walks[(i * 5 + 1) % w.walks.length]; if (d) dogs.push({ path: d, s: r() * len(d) * 2, v: 1.2 + r(), c: col(["#c9975a", "#e8e0d0", "#5b3b28"][i % 3]), off: 1.1 }) }
      var still = { tree: w.trees.map(function (t, i) { var s = .8 + (i * 37 % 10) / 22; return [t[0], 0, t[1], i, s, s, s] }), lamp: w.villa ? [] : w.lamps.map(function (p) { return [p[0], 0, p[1], 0] }) };
      E.set(mv.tree, still.tree); E.set(mv.lamp, still.lamp);
    }
    function len(p) { var s = 0; for (var i = 0; i < p.length - 1; i++) s += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); return s || 1 }
    function on(p, s) { for (var i = 0; i < p.length - 1; i++) { var dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], L = Math.hypot(dx, dz); if (s <= L || i === p.length - 2) { var t = L ? clamp(s / L, 0, 1) : 0; return [p[i][0] + dx * t, p[i][1] + dz * t, Math.atan2(dx, dz)] } s -= L } return [p[0][0], p[0][1], 0] }
    function move(t) {
      var C = [], B = [], Lg = [], Ar = [], Dg = [], Pw = [];
      cars.forEach(function (c) { var q = on(c.path, (c.s + c.v * t) % len(c.path)); C.push([q[0], 0, q[1], q[2], 1, 1, 1, 0, c.c[0], c.c[1], c.c[2]]) });
      S.extra.car.forEach(function (c) { C.push(c) });
      function walker(f) { var L = len(f.path), s = (f.s + f.v * t) % (2 * L), back = s > L, q = on(f.path, back ? 2 * L - s : s), yaw = q[2] + (back ? PI : 0); return [q[0] + Math.cos(yaw) * f.off, q[1] - Math.sin(yaw) * f.off, yaw] }
      folk.forEach(function (f) {
        var q = walker(f), x = q[0], z = q[1], y = q[2], h = f.h, sw = Math.sin(t * f.v * 4.6 + f.s) * .55, bob = Math.abs(Math.cos(t * f.v * 4.6 + f.s)) * .03, c = f.c, rx = Math.cos(y), rz = -Math.sin(y);
        B.push([x, bob, z, y, h, h, h, 0, c[0], c[1], c[2]]);
        [-1, 1].forEach(function (s) { Lg.push([x + rx * s * .09 * h, .93 * h + bob, z + rz * s * .09 * h, y, h, h, h, s * sw]); Ar.push([x + rx * s * .25 * h, 1.45 * h + bob, z + rz * s * .25 * h, y, h, h, h, -s * sw * .8, c[0], c[1], c[2]]) });
      });
      dogs.forEach(function (f) {
        var q = walker(f), x = q[0], z = q[1], y = q[2], sw = Math.sin(t * f.v * 8) * .6, c = f.c, fx = Math.sin(y), fz = Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
        Dg.push([x, 0, z, y, 1, 1, 1, 0, c[0], c[1], c[2]]);
        [[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(function (k) { Pw.push([x + fx * k[0] * .22 + rx * k[1] * .11, .38, z + fz * k[0] * .22 + rz * k[1] * .11, y, 1, 1, 1, k[0] * k[1] * sw, c[0], c[1], c[2]]) });
      });
      E.set(mv.car, C); E.set(mv.body, B); E.set(mv.leg, Lg); E.set(mv.arm, Ar); E.set(mv.dog, Dg); E.set(mv.paw, Pw); E.set(mv.gem, S.extra.gem); E.set(mv.drone, S.extra.drone);
    }
    S.load = load;
    S.cars = function () { return cars };
    S.render = function (cam, t) {
      if (!world) return null; move(t); var sk = sky(S.hour, S.weather, t);
      if (sk.night > .03 || sk.wet) { var f = cam.focus || cam.at; world.lamps.map(function (p) { return [Math.pow(p[0] - f[0], 2) + Math.pow(p[1] - f[2], 2), p] }).sort(function (a, b) { return a[0] - b[0] }).slice(0, 24).forEach(function (q, i) { sk.lamps.set([q[1][0] + (q[1][2] ? 0 : .9), q[1][2] || 4.7, q[1][1], Math.max(sk.night, sk.wet * .25) * (world.villa ? .7 : 1.6)], i * 4) }) }
      return E.render(cam, sk);
    };
    S.blocked = function (x, z, pad) { return world.solids.some(function (b) { return x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad }) };
    return S;
  }
  function orbit(v, yaw, pitch, dist, R) { var at = v.at; return { eye: [at[0] + Math.sin(yaw) * Math.cos(pitch) * dist, Math.max(1.2, at[1] + Math.sin(pitch) * dist), at[2] + Math.cos(yaw) * Math.cos(pitch) * dist], at: at, radius: R || clamp(dist * .7, 24, 200) } }
  function shot(w, kind, t) { // t 0..1
    var v = w.view, e = sm(0, 1, t), c;
    if (kind === "rise") c = orbit({ at: [v.at[0], mix(2, v.at[1], e), v.at[2]] }, .5 + e * .5, mix(.02, v.pitch + .1, e), v.dist * mix(.6, 1, e));
    else if (kind === "street") { var x = w.spawn[0], z = mix(w.spawn[1] + 34, w.spawn[1] - 26, t); if (w.villa) c = { eye: [mix(-13, 7, e), 1.7, mix(21, 16.5, e)], at: [0, 2.2, -2], radius: 30 }; else c = { eye: [x + 1.5, 2.2, z], at: [x - .5, 4.5, z - 20], radius: 45, fov: 1.05 } }
    else if (kind === "close") c = orbit({ at: w.villa ? [-3, 1.3, -4] : [v.at[0], v.at[1] * .6, v.at[2]] }, mix(-.5, .5, e) + (w.villa ? 0 : .9), w.villa ? .12 : .16, v.dist * (w.villa ? .42 : .38));
    else if (kind === "top") c = orbit(v, .3 + t * .5, mix(1.15, .8, e), v.dist * mix(1.1, .85, e));
    else c = orbit(v, .7 + t * 1.3, v.pitch, v.dist * mix(1, .85, e));
    return c;
  }
  W.PHR_R3D = { Scene: Scene, Engine: Engine, cityWorld: cityWorld, villaWorld: villaWorld, mapWorld: mapWorld, osmWorld: osmWorld, sky: sky, orbit: orbit, shot: shot, _: { clamp: clamp, mix: mix, sm: sm, mul: mul } };
})();

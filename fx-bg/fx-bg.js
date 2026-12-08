// FXLYF animated 3D backgrounds (original work; source: fxlyf-next-source/lib/fx-bg/engine.ts)
// FXLYF animated 3D backgrounds — original work, no third-party assets, no dependencies (raw WebGL 1).
// The scenes share one small engine:
//   chart     — a wire-mesh market landscape with live, glowing price lines (home and market heroes)
//   silk      — a glossy dark surface folding like liquid, lit with lime highlights (home, markets)
//   liquidity — a 3D field of glowing points rolling like a market surface (alternative)
//   globe     — a dotted planet with live connection arcs (company, contact, partners)
//   aurora    — slow silk ribbons of light (account types, blog, legal, quiet sections)
//   grid      — a perspective floor grid with data pulses running to the horizon (closing call-to-action)
//   candles   — a red/green candlestick chart that builds step by step from the bottom-left corner to the top right, then keeps running (home hero)
// Every background: decorative only (aria-hidden), stops drawing off-screen and in hidden tabs (the candle market's
// clock keeps running, so it has moved on when seen again), paints a single still frame for prefers-reduced-motion,
// caps pixel density, lowers detail on phones, recovers from a lost graphics context, and falls back to a CSS gradient
// when WebGL is unavailable or the context does not come back.
const LIME = [0.773, 0.929, 0.318]; // #C5ED51 brand lime
const TEAL = [0.06, 0.42, 0.36];
// ---------- small GL helpers ----------
const pendingLinks = new WeakMap();
function shader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
}
function program(gl, vsSrc, fsSrc) {
    const p = gl.createProgram(), vs = shader(gl, gl.VERTEX_SHADER, vsSrc), fs = shader(gl, gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    let q = pendingLinks.get(gl);
    if (!q) {
        q = [];
        pendingLinks.set(gl, q);
    }
    q.push([p, vs, fs]);
    return p;
}
function verifyPrograms(gl) {
    const q = pendingLinks.get(gl);
    if (!q?.length)
        return;
    pendingLinks.delete(gl);
    for (const [p, vs, fs] of q) {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            const msg = (!gl.getShaderParameter(vs, gl.COMPILE_STATUS) && gl.getShaderInfoLog(vs))
                || (!gl.getShaderParameter(fs, gl.COMPILE_STATUS) && gl.getShaderInfoLog(fs))
                || gl.getProgramInfoLog(p) || 'link';
            throw new Error(msg);
        }
    }
}
function buffer(gl, data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
}
function attrib(gl, p, b, name, size, stride = 0, offset = 0) {
    if (name === 'aPos' || name === 'aGrid')
        for (let i = 0; i < 4; i++)
            gl.disableVertexAttribArray(i); // first attribute of a program: clear the previous program's
    const loc = gl.getAttribLocation(p, name);
    if (loc < 0)
        return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
}
const U = (gl, p, n) => gl.getUniformLocation(p, n);
function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(e, c) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz);
    zx /= l;
    zy /= l;
    zz /= l;
    const xy = 0;
    let xx = zz, xz = -zx;
    l = Math.hypot(xx, xz) || 1;
    xx /= l;
    xz /= l; // up = (0,1,0)
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}
const QUAD_VS = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
const NOISE = `
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a*noise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }`;
const vec3s = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`;
// ---------- shared layer: bokeh (soft out-of-focus light specks drifting in depth) ----------
function makeBokeh(c, count) {
    const { gl } = c;
    const p = program(gl, `attribute vec4 aSeed; uniform float uTime, uSize, uAspect; uniform vec2 uPointer; varying float vA; varying float vRing;
void main(){
  float depth = 0.35 + aSeed.z*0.65;                       // 0.35 near .. 1 far
  vec2 pos = aSeed.xy*2.0 - 1.0;
  pos.y = mod(pos.y + 1.0 + uTime*0.012*(1.2 - depth), 2.0) - 1.0;
  pos.x += sin(uTime*0.07 + aSeed.w*6.28)*0.04;
  pos += uPointer * (0.035 / depth);
  gl_Position = vec4(pos.x, pos.y, 0.0, 1.0);
  gl_PointSize = uSize * (1.0/depth) * (0.6 + aSeed.w);
  vA = (0.06 + 0.10*aSeed.w) * smoothstep(1.0, 0.75, abs(pos.y)) * (0.6 + 0.4*sin(uTime*0.5 + aSeed.w*20.0));
  vRing = aSeed.w; }`, `precision mediump float; varying float vA; varying float vRing; uniform float uIntensity;
void main(){ float d = length(gl_PointCoord - 0.5)*2.0;
  float disc = smoothstep(1.0, 0.82, d);
  float ring = smoothstep(0.7, 0.92, d) * disc * 0.8;
  float a = (disc*0.55 + ring) * vA * uIntensity;
  vec3 col = mix(${vec3s(TEAL)}, ${vec3s(LIME)}, vRing);
  gl_FragColor = vec4(col*a, a); }`);
    let seed = 11;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const data = new Float32Array(count * 4);
    for (let i = 0; i < data.length; i++)
        data[i] = r();
    const b = buffer(gl, data);
    return {
        draw(c2, t) {
            const g = c2.gl;
            g.disable(g.DEPTH_TEST);
            g.blendFunc(g.ONE, g.ONE);
            g.useProgram(p);
            for (let i = 0; i < 4; i++)
                g.disableVertexAttribArray(i);
            attrib(g, p, b, 'aSeed', 4);
            g.uniform1f(U(g, p, 'uTime'), t);
            g.uniform1f(U(g, p, 'uSize'), 14 * c2.dpr * Math.max(0.7, c2.h / 900));
            g.uniform2f(U(g, p, 'uPointer'), c2.px, -c2.py);
            g.uniform1f(U(g, p, 'uIntensity'), c2.intensity);
            g.drawArrays(g.POINTS, 0, count);
        },
    };
}
// ---------- scene: silk (a glossy dark surface folding like liquid, lit with brand-lime highlights) ----------
function silk() {
    let p, bG, bI, nIdx = 0, bok;
    return {
        scale: 1,
        init(c) {
            const { gl } = c;
            gl.getExtension('OES_standard_derivatives');
            p = program(gl, `attribute vec2 aGrid; uniform mat4 uProj, uView; uniform float uTime;
varying vec3 vN; varying vec3 vP; varying float vH; varying float vFade;
float H(vec2 q, float t){
  vec2 w = q*0.34;
  float a = sin(w.x*1.25 + t*0.28 + sin(w.y*0.85 - t*0.19)*1.3);
  float b = sin(w.y*1.6 - t*0.23 + sin(w.x*0.65 + t*0.14)*1.6);
  float c2 = sin((w.x - w.y)*2.1 + t*0.37)*0.25;
  return (a*0.55 + b*0.45 + c2)*0.85; }
void main(){
  vec2 q = vec2((aGrid.x - 0.5)*22.0, aGrid.y*22.0 - 3.0);
  float t = uTime, e = 0.06;
  float h = H(q, t);
  vec3 n = normalize(vec3(-(H(q + vec2(e, 0.0), t) - h)/e, 1.0, (H(q + vec2(0.0, e), t) - h)/e));
  vec3 pos = vec3(q.x, h, -q.y);
  vec4 v = uView * vec4(pos, 1.0);
  gl_Position = uProj * v;
  vN = n; vP = pos; vH = h;
  float d = -v.z;
  vFade = smoothstep(21.0, 7.0, d) * smoothstep(0.0, 0.14, aGrid.x) * smoothstep(1.0, 0.86, aGrid.x);
}`, `#extension GL_OES_standard_derivatives : enable
precision highp float; varying vec3 vN; varying vec3 vP; varying float vH; varying float vFade;
uniform vec3 uEye; uniform float uIntensity, uTime;
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  vec3 L = normalize(vec3(0.55, 0.75, -0.35));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 55.0);
  float spec2 = pow(max(dot(N, normalize(normalize(vec3(-0.25, 0.32, -1.0)) + V)), 0.0), 48.0); // back light: glowing crests
  float fres = pow(1.0 - max(dot(N, V), 0.0), 6.0);
  vec3 base = vec3(0.018, 0.045, 0.050);
  vec3 col = base*(0.2 + 1.3*diff)
           + mix(${vec3s(LIME)}, vec3(1.0), 0.2)*spec*0.75
           + mix(${vec3s(LIME)}, vec3(1.0), 0.15)*spec2*0.95
           + ${vec3s(TEAL)}*fres*0.14;
  float iso = vH*7.0 + uTime*0.0;
  float lw = fwidth(iso)*1.2;
  float fi = fract(iso);
  float line = 1.0 - smoothstep(0.0, lw, min(fi, 1.0 - fi));
  col += ${vec3s(LIME)} * line * (0.16 + 0.3*spec2);
  float crest = smoothstep(0.35, 0.95, vH);                          // crests always glow a little
  col += mix(${vec3s(TEAL)}, ${vec3s(LIME)}, crest) * crest * 0.10;
  float a = vFade * uIntensity;
  gl_FragColor = vec4(col * a, a); }`);
            const nx = c.low ? 120 : 200, nz = c.low ? 90 : 150;
            const g = new Float32Array(nx * nz * 2);
            for (let j = 0, k = 0; j < nz; j++)
                for (let i = 0; i < nx; i++) {
                    g[k++] = i / (nx - 1);
                    g[k++] = j / (nz - 1);
                }
            bG = buffer(gl, g);
            const idx = new Uint16Array((nx - 1) * (nz - 1) * 6);
            for (let j = 0, k = 0; j < nz - 1; j++)
                for (let i = 0; i < nx - 1; i++) {
                    const a = j * nx + i, b2 = a + 1, c3 = a + nx, d = c3 + 1;
                    idx[k++] = a;
                    idx[k++] = c3;
                    idx[k++] = b2;
                    idx[k++] = b2;
                    idx[k++] = c3;
                    idx[k++] = d;
                }
            nIdx = idx.length;
            bI = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
            bok = makeBokeh(c, c.low ? 26 : 48);
        },
        draw(c, t) {
            const { gl } = c;
            const wide = c.w / c.h > 1;
            const eye = [c.px * 0.6, 1.9 - c.py * 0.25, 4.2];
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(p);
            attrib(gl, p, bG, 'aGrid', 2);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
            gl.uniformMatrix4fv(U(gl, p, 'uProj'), false, perspective(0.8, c.w / c.h, 0.1, 60));
            gl.uniformMatrix4fv(U(gl, p, 'uView'), false, lookAt(eye, [wide ? 1.8 : 0, -0.5, -6]));
            gl.uniform3f(U(gl, p, 'uEye'), eye[0], eye[1], eye[2]);
            gl.uniform1f(U(gl, p, 'uTime'), t);
            gl.uniform1f(U(gl, p, 'uIntensity'), c.intensity);
            gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
            bok.draw(c, t);
        },
    };
}
// ---------- scene: liquidity (3D point surface) ----------
function liquidity() {
    let p, count = 0;
    return {
        scale: 1,
        init(c) {
            const { gl } = c;
            p = program(gl, `
attribute vec2 aGrid; uniform mat4 uProj, uView; uniform float uTime, uSize;
varying float vH; varying float vFade; varying float vGlow;
float h(vec2 q, float t){
  return sin(q.x*0.55 + t*0.32)*0.42 + sin(q.y*0.75 - t*0.24)*0.34
       + sin((q.x + q.y)*1.15 + t*0.45)*0.14 + sin(length(q - vec2(-3.0, 5.0))*1.25 - t*0.55)*0.22; }
void main(){
  vec2 q = vec2((aGrid.x - 0.5)*20.0, aGrid.y*20.0 - 3.0);
  float y = h(q, uTime);
  vec4 v = uView * vec4(q.x, y, -q.y, 1.0);
  gl_Position = uProj * v;
  float d = -v.z;
  gl_PointSize = min(uSize * 7.0 / d, uSize * 2.4);
  vH = y;
  float sweep = mod(uTime*1.6, 34.0) - 17.0;                       // a band of light crossing the market
  float tw = fract(sin(dot(aGrid, vec2(12.9898, 78.233))) * 43758.5453);
  vGlow = exp(-pow((q.x*0.8 + q.y*0.35 - sweep)*0.9, 2.0)) * 1.4 + 0.25*sin(uTime*1.7 + tw*40.0)*step(0.85, tw);
  vFade = smoothstep(19.0, 6.0, d) * smoothstep(0.0, 0.12, aGrid.x) * smoothstep(1.0, 0.88, aGrid.x) * smoothstep(0.6, 2.2, d);
}`, `
precision mediump float; varying float vH; varying float vFade; varying float vGlow; uniform float uIntensity;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float dotA = smoothstep(0.5, 0.05, d);
  float k = smoothstep(-0.55, 0.75, vH);
  vec3 col = mix(${vec3s(TEAL)}, ${vec3s(LIME)}, clamp(k + vGlow*0.5, 0.0, 1.0));
  float a = dotA * vFade * (0.32 + 0.68*k*k + vGlow*0.55) * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);
            const nx = c.low ? 130 : 230, nz = c.low ? 90 : 150;
            count = nx * nz;
            const g = new Float32Array(count * 2);
            for (let j = 0, k = 0; j < nz; j++)
                for (let i = 0; i < nx; i++) {
                    g[k++] = i / (nx - 1);
                    g[k++] = j / (nz - 1);
                }
            attrib(gl, p, buffer(gl, g), 'aGrid', 2);
        },
        draw(c, t) {
            const { gl } = c;
            gl.disable(gl.DEPTH_TEST);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.useProgram(p);
            const wide = c.w / c.h > 1;
            gl.uniformMatrix4fv(U(gl, p, 'uProj'), false, perspective(0.85, c.w / c.h, 0.1, 60));
            gl.uniformMatrix4fv(U(gl, p, 'uView'), false, lookAt([c.px * 0.8, 2.4 - c.py * 0.3, 4.0], [wide ? 1.6 : 0, -0.8, -5]));
            gl.uniform1f(U(gl, p, 'uTime'), t);
            gl.uniform1f(U(gl, p, 'uSize'), (c.low ? 3.0 : 3.6) * c.dpr);
            gl.uniform1f(U(gl, p, 'uIntensity'), c.intensity);
            gl.drawArrays(gl.POINTS, 0, count);
        },
    };
}
// ---------- scene: globe (dotted planet + arcs + atmosphere) ----------
function globe() {
    let pDots, pArcs, pAtmo, pSph, bSph, bSphI, nSph = 0, bok;
    let bDots, bArcs, bQuad, nDots = 0, nArcs = 0;
    const DIST = 3.2, FOV = 0.7;
    // deterministic pseudo-random + 3D value noise for abstract "continents" (no map data)
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
    const n3 = (x, y, z) => {
        const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
        const sm = (v) => v * v * (3 - 2 * v);
        const u = sm(xf), v = sm(yf), w = sm(zf);
        const L = (a, b, t) => a + (b - a) * t;
        const H = (i, j, k) => h3(xi + i, yi + j, zi + k);
        return L(L(L(H(0, 0, 0), H(1, 0, 0), u), L(H(0, 1, 0), H(1, 1, 0), u), v), L(L(H(0, 0, 1), H(1, 0, 1), u), L(H(0, 1, 1), H(1, 1, 1), u), v), w);
    };
    const land = (x, y, z) => n3(x * 1.6 + 3, y * 1.6, z * 1.6) * 0.65 + n3(x * 3.4, y * 3.4 + 7, z * 3.4) * 0.35;
    const ROT = `
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }`;
    const VS_HEAD = `uniform mat4 uProj; uniform float uTime, uSize, uScale; uniform vec2 uOffset, uTilt; ${ROT}
vec4 place(vec3 pos, out float facing){
  vec3 r = rotX(0.38 + uTilt.y) * rotY(uTime*0.05 + uTilt.x) * pos * uScale;
  facing = r.z;
  vec4 clip = uProj * vec4(r - vec3(0.0, 0.0, ${DIST.toFixed(2)}), 1.0);
  clip.xy += uOffset * clip.w;
  return clip; }`;
    return {
        scale: 1,
        init(c) {
            const { gl } = c;
            pDots = program(gl, `attribute vec3 aPos; varying float vF; ${VS_HEAD}
void main(){ float f; gl_Position = place(aPos, f); vF = f; gl_PointSize = uSize * (0.75 + 0.45*max(f, 0.0)); }`, `
precision mediump float; varying float vF; uniform float uIntensity;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d);
  float front = smoothstep(-0.25, 0.6, vF);
  a *= (0.25 + 0.85*front) * uIntensity;
  gl_FragColor = vec4(mix(${vec3s(TEAL)}, ${vec3s(LIME)}, front) * a, a); }`);
            pArcs = program(gl, `attribute vec3 aPos; attribute vec2 aArc; varying float vA; ${VS_HEAD}
void main(){ float f; gl_Position = place(aPos, f);
  float head = fract(uTime*0.11 + aArc.y*0.618);
  float s = aArc.x;
  float trail = smoothstep(head - 0.3, head, s) * step(s, head);
  vA = (0.12 + 1.6*trail) * smoothstep(-0.35, 0.2, f);
  gl_PointSize = uSize * (0.9 + 1.6*trail); }`, `
precision mediump float; varying float vA; uniform float uIntensity;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * uIntensity;
  gl_FragColor = vec4(${vec3s(LIME)} * a, a); }`);
            pAtmo = program(gl, QUAD_VS, `
precision mediump float; uniform vec2 uCenter; uniform float uRadius, uIntensity;
void main(){ float d = distance(gl_FragCoord.xy, uCenter) / uRadius;
  float rim = exp(-pow((d - 1.0) * 11.0, 2.0)) * 0.32 + smoothstep(1.45, 1.0, d) * 0.07 * step(1.0, d);
  float core = smoothstep(1.0, 0.2, d) * 0.06;
  float a = (rim + core) * uIntensity;
  gl_FragColor = vec4(mix(${vec3s(TEAL)}, ${vec3s(LIME)}, 0.55) * a, a); }`);
            // dots: Fibonacci sphere, keep "land"
            const N = c.low ? 9000 : 16000, pts = [], landPts = [];
            const ga = Math.PI * (3 - Math.sqrt(5));
            for (let i = 0; i < N; i++) {
                const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i, x = Math.cos(th) * r, z = Math.sin(th) * r;
                if (land(x, y, z) > 0.52) {
                    pts.push(x, y, z);
                    landPts.push([x, y, z]);
                }
            }
            const RING = c.low ? 420 : 760;
            for (let i = 0; i < RING; i++) {
                const a = (i / RING) * Math.PI * 2, r = 1.36 + 0.015 * Math.sin(i * 12.9898);
                const x = Math.cos(a) * r, z = Math.sin(a) * r, tilt = 0.32;
                pts.push(x, -z * Math.sin(tilt), z * Math.cos(tilt));
            }
            nDots = pts.length / 3;
            bDots = buffer(gl, new Float32Array(pts));
            // arcs between random land points, lifted above the surface
            const arcs = [], SEG = 90, NA = c.low ? 8 : 14;
            for (let a = 0; a < NA; a++) {
                const A = landPts[Math.floor(rnd() * landPts.length)], B = landPts[Math.floor(rnd() * landPts.length)];
                const dot = Math.max(-0.99, Math.min(0.99, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])), om = Math.acos(dot);
                if (om < 0.5) {
                    a--;
                    continue;
                }
                for (let s = 0; s < SEG; s++) {
                    const t = s / (SEG - 1), k1 = Math.sin((1 - t) * om) / Math.sin(om), k2 = Math.sin(t * om) / Math.sin(om);
                    const lift = 1.0 + 0.18 * om * Math.sin(Math.PI * t);
                    arcs.push((A[0] * k1 + B[0] * k2) * lift, (A[1] * k1 + B[1] * k2) * lift, (A[2] * k1 + B[2] * k2) * lift, t, a / NA);
                }
            }
            nArcs = arcs.length / 5;
            bArcs = buffer(gl, new Float32Array(arcs));
            bQuad = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
            // solid planet body (hides the far side; lit rim)
            pSph = program(gl, `attribute vec3 aPos; varying vec3 vR; ${VS_HEAD}
void main(){ float f; gl_Position = place(aPos, f);
  vR = rotX(0.38 + uTilt.y) * rotY(uTime*0.05 + uTilt.x) * aPos; }`, `
precision mediump float; varying vec3 vR; uniform float uIntensity;
void main(){ vec3 n = normalize(vR);
  float rim = pow(1.0 - max(n.z, 0.0), 2.6);
  float light = max(dot(n, normalize(vec3(0.5, 0.6, 0.6))), 0.0);
  vec3 col = vec3(0.008, 0.02, 0.024) * (0.6 + light) + mix(${vec3s(TEAL)}, ${vec3s(LIME)}, 0.45) * rim * 0.45;
  gl_FragColor = vec4(col * uIntensity, 1.0); }`);
            const SEGU = 72, SEGV = 36, sv = [], si = [];
            for (let j = 0; j <= SEGV; j++)
                for (let i = 0; i <= SEGU; i++) {
                    const th = (j / SEGV) * Math.PI, ph = (i / SEGU) * Math.PI * 2, R = 0.992;
                    sv.push(Math.sin(th) * Math.cos(ph) * R, Math.cos(th) * R, Math.sin(th) * Math.sin(ph) * R);
                }
            for (let j = 0; j < SEGV; j++)
                for (let i = 0; i < SEGU; i++) {
                    const a = j * (SEGU + 1) + i, b2 = a + SEGU + 1;
                    si.push(a, b2, a + 1, a + 1, b2, b2 + 1);
                }
            bSph = buffer(gl, new Float32Array(sv));
            nSph = si.length;
            bSphI = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bSphI);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(si), gl.STATIC_DRAW);
            bok = makeBokeh(c, c.low ? 20 : 36);
        },
        draw(c, t) {
            const { gl } = c, aspect = c.w / c.h, wide = aspect > 1.05;
            const proj = perspective(FOV, aspect, 0.1, 20);
            const off = wide ? [0.45, -0.3] : [0, -0.55];
            const k = Math.min(1, aspect * 1.15); // narrow screens: a smaller globe that fits the width
            const radiusNdcY = k / (Math.sqrt(DIST * DIST - k * k) * Math.tan(FOV / 2));
            // projected globe radius (fraction of half the height): tan(asin(1/D)) / tan(FOV/2) ≈ 0.9
            const radiusPx = radiusNdcY * c.h / 2;
            const tilt = [c.px * 0.25, c.py * 0.12];
            gl.disable(gl.DEPTH_TEST);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.useProgram(pAtmo);
            attrib(gl, pAtmo, bQuad, 'aPos', 2);
            gl.uniform2f(U(gl, pAtmo, 'uCenter'), (off[0] + 1) / 2 * gl.drawingBufferWidth, (off[1] + 1) / 2 * gl.drawingBufferHeight);
            gl.uniform1f(U(gl, pAtmo, 'uRadius'), radiusPx * c.dpr);
            gl.uniform1f(U(gl, pAtmo, 'uIntensity'), c.intensity);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(pSph);
            attrib(gl, pSph, bSph, 'aPos', 3);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bSphI);
            gl.uniformMatrix4fv(U(gl, pSph, 'uProj'), false, proj);
            gl.uniform1f(U(gl, pSph, 'uTime'), t);
            gl.uniform1f(U(gl, pSph, 'uScale'), k);
            gl.uniform2f(U(gl, pSph, 'uOffset'), off[0], off[1]);
            gl.uniform2f(U(gl, pSph, 'uTilt'), tilt[0], tilt[1]);
            gl.uniform1f(U(gl, pSph, 'uIntensity'), Math.min(1, c.intensity));
            gl.drawElements(gl.TRIANGLES, nSph, gl.UNSIGNED_SHORT, 0);
            gl.depthMask(false);
            gl.blendFunc(gl.ONE, gl.ONE);
            for (const [pp, b, n, isArc] of [[pDots, bDots, nDots, false], [pArcs, bArcs, nArcs, true]]) {
                gl.useProgram(pp);
                if (isArc) {
                    attrib(gl, pp, b, 'aPos', 3, 20, 0);
                    attrib(gl, pp, b, 'aArc', 2, 20, 12);
                }
                else
                    attrib(gl, pp, b, 'aPos', 3);
                gl.uniformMatrix4fv(U(gl, pp, 'uProj'), false, proj);
                gl.uniform1f(U(gl, pp, 'uTime'), t);
                gl.uniform1f(U(gl, pp, 'uScale'), k);
                gl.uniform2f(U(gl, pp, 'uOffset'), off[0], off[1]);
                gl.uniform2f(U(gl, pp, 'uTilt'), tilt[0], tilt[1]);
                gl.uniform1f(U(gl, pp, 'uSize'), (isArc ? 2.6 : 2.4) * c.dpr * Math.max(0.8, c.h / 900));
                gl.uniform1f(U(gl, pp, 'uIntensity'), c.intensity);
                gl.drawArrays(gl.POINTS, 0, n);
            }
            gl.depthMask(true);
            bok.draw(c, t);
        },
    };
}
// ---------- scene: aurora (silk light ribbons) ----------
function aurora() {
    let p, b, bok;
    return {
        scale: 0.75,
        init(c) {
            const { gl } = c;
            p = program(gl, QUAD_VS, `precision highp float; uniform vec2 uRes; uniform float uTime, uIntensity; uniform vec2 uPointer; ${NOISE}
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5*uRes) / uRes.y;
  float t = uTime * 0.12;
  vec3 acc = vec3(0.0); float al = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float x = p.x + uPointer.x*0.02;
    float base = -0.22 + fi*0.055 + x*(0.26 + fi*0.035);
    float y = base + 0.09*sin(x*(1.5 + fi*0.33) + t*(1.0 + fi*0.21) + fi*1.7)
                   + 0.06*(noise(vec2(x*1.7 + fi*3.0, t*0.5 + fi)) - 0.5);
    float d = abs(p.y - y);
    float w = 0.003 + 0.010*(0.5 + 0.5*sin(x*2.2 + fi*1.3 + t*0.8));
    float core = exp(-d*d/(w*w));
    float halo = exp(-d*16.0) * 0.16;
    float k = smoothstep(-0.8, 0.9, x);
    vec3 col = mix(${vec3s(TEAL)}, ${vec3s(LIME)}, clamp(k*0.85 + fi*0.03, 0.0, 1.0));
    float a = (core*0.6 + halo) * (0.45 + 0.55*fi/5.0);
    acc += col*a; al += a;
  }
  float side = smoothstep(-1.1, 0.2, p.x);
  float fog = smoothstep(1.2, 0.1, length(p - vec2(0.45, 0.1))) * 0.05;
  acc = (acc + ${vec3s(TEAL)}*fog) * side * uIntensity; al = min((al + fog) * side * uIntensity, 1.0);
  gl_FragColor = vec4(acc, al); }`);
            b = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
            bok = makeBokeh(c, c.low ? 16 : 28);
        },
        draw(c, t) {
            const { gl } = c;
            gl.useProgram(p);
            attrib(gl, p, b, 'aPos', 2);
            gl.uniform2f(U(gl, p, 'uRes'), gl.drawingBufferWidth, gl.drawingBufferHeight);
            gl.uniform1f(U(gl, p, 'uTime'), t);
            gl.uniform1f(U(gl, p, 'uIntensity'), c.intensity);
            gl.uniform2f(U(gl, p, 'uPointer'), c.px, c.py);
            gl.disable(gl.DEPTH_TEST);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            bok?.draw(c, t);
        },
    };
}
// ---------- scene: grid (perspective floor with data pulses) ----------
function grid() {
    let p, b, bok;
    return {
        scale: 0.75,
        init(c) {
            const { gl } = c;
            gl.getExtension('OES_standard_derivatives');
            p = program(gl, QUAD_VS, `#extension GL_OES_standard_derivatives : enable
precision highp float; uniform vec2 uRes; uniform float uTime, uIntensity; uniform vec2 uPointer;
float h1(float x){ return fract(sin(x*91.17)*43758.5453); }
void main(){
  vec2 p = (gl_FragCoord.xy - vec2(0.5 + uPointer.x*0.03, 0.56) * uRes) / uRes.y;
  vec3 col = ${vec3s(LIME)}; float a = 0.0;
  if (p.y < 0.0) {
    float z = 0.42 / (-p.y);
    float x = p.x * z * 1.6;
    vec2 g = vec2(x, z - uTime*0.35);
    vec2 w = fwidth(g) * 1.1;
    vec2 gl2 = abs(fract(g) - 0.5) / max(w, vec2(1e-4));
    float line = 1.0 - min(min(gl2.x, gl2.y), 1.0);
    float lineX = 1.0 - min(abs(fract(x) - 0.5) / max(w.x, 1e-4), 1.0);
    float lane = floor(x);
    float sp = 0.9 + 1.6*h1(lane);
    float zp = mod(h1(lane + 3.0)*40.0 - uTime*sp, 40.0);
    float dz = z - zp; float pulse = (exp(-abs(dz)*1.6) + exp(-max(dz, 0.0)*0.35)*0.35*step(0.0, dz)) * step(0.4, h1(lane + 7.0));
    float fade = exp(-z*0.09) * smoothstep(0.0, 0.03, -p.y);
    a = (line*0.26 + lineX*pulse*2.0) * fade;
  }
  a += exp(-abs(p.y)*38.0) * 0.30 * smoothstep(1.1, 0.0, abs(p.x));
  a += smoothstep(0.55, 0.0, length(p - vec2(0.0, 0.05))) * 0.10;
  a *= uIntensity;
  gl_FragColor = vec4(col * a, a); }`);
            b = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
            bok = makeBokeh(c, c.low ? 16 : 28);
        },
        draw(c, t) {
            const { gl } = c;
            gl.useProgram(p);
            attrib(gl, p, b, 'aPos', 2);
            gl.uniform2f(U(gl, p, 'uRes'), gl.drawingBufferWidth, gl.drawingBufferHeight);
            gl.uniform1f(U(gl, p, 'uTime'), t);
            gl.uniform1f(U(gl, p, 'uIntensity'), c.intensity);
            gl.uniform2f(U(gl, p, 'uPointer'), c.px, c.py);
            gl.disable(gl.DEPTH_TEST);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            bok?.draw(c, t);
        },
    };
}
// ---------- scene: chart (a living market landscape) ----------
// The trading-platform hero look (as on xm.com: neon price lines riding a wire-mesh mountain), built as real-time 3D
// in FXLYF lime/teal. A lit landscape rises to the right; a fine, anti-aliased grid on it travels with the price
// history; glowing price lines ride its ridge, draw themselves in on first view and then keep ticking, and the live
// price is tagged. The camera frames itself around the page every frame: on wide screens the lines rise above the
// home hero's 3D F logo and stay right of the headline; on one-column screens they sit under the hero text and pass
// behind the F. Prices are decorative numbers only (no instrument names, no real data).
function chart() {
    // world: x runs left→right (the price history), the ridge sits at z = ZR, y is up
    const ZR = -5, X0 = -13.5, X1 = 6.0, DX = 0.25, SPEED = 0.22, LIFT = 7.8, AMP = 0.42;
    // trend = linear part K + accelerating part A·e^((x−X1)/Lx), eased per framing; YS scales the landscape's heights
    let K = 0.5, A = 0, Lx = 5, YS = 1;
    const TEAL_B = [0.2, 0.8, 0.64];
    const PALE = [0.62, 0.72, 0.84];
    const f1 = (v) => v.toFixed(3);
    const RIDGE = `uniform float uK, uA, uL, uYS;
float R(float x, float s){ float q = x + s; return uK*x + uA*exp((x - ${f1(X1)}) / uL) + 0.45*sin(q*0.31) + 0.25*sin(q*0.77 + 1.3) + 0.12*sin(q*1.9 + 0.4); }
float G(float dz){ return exp(-dz*dz / (dz > 0.0 ? 16.0 : 9.0)); }
float Hh(float x, float z, float s, float t){ return ((R(x, s) + ${f1(LIFT)}) * ${f1(AMP)} * G(z - (${f1(ZR)})) + 0.06*sin(x*1.1 + s*1.1 - z*0.7 + t*0.4) + 0.05*sin(z*1.7 + t*0.3)) * uYS; }`;
    const ridge = (x, s) => { const q = x + s; return K * x + A * Math.exp((x - X1) / Lx) + 0.45 * Math.sin(q * 0.31) + 0.25 * Math.sin(q * 0.77 + 1.3) + 0.12 * Math.sin(q * 1.9 + 0.4); };
    const G = (dz) => Math.exp(-dz * dz / (dz > 0 ? 16 : 9));
    const ground = (x, z, s) => (ridge(x, s) + LIFT) * AMP * G(z - ZR) * YS;
    const hash = (seed, i) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
    const vnoise = (seed, u) => { const i = Math.floor(u), f = u - i, w = f * f * (3 - 2 * f); return hash(seed, i) * (1 - w) + hash(seed, i + 1) * w; };
    const tick = (seed, i) => (hash(seed, i) - 0.5) * 0.22 + (vnoise(seed + 9, i / 5) - 0.5) * 0.55 + (vnoise(seed + 21, i / 17) - 0.5) * 0.9;
    const LINES = [
        { z: ZR - 2.6, off: 1.7, amp: 0.45, seed: 3, col: PALE, alpha: 0.32, glow: 7, core: 0.9, base: 0, scale: 0, mark: 0, main: false },
        { z: ZR + 1.4, off: 0.3, amp: 0.5, seed: 7, col: TEAL_B, alpha: 0.8, glow: 9, core: 1.1, base: 0.6981, scale: 0.0061, mark: 17, main: false },
        { z: ZR, off: 0.45, amp: 0.6, seed: 1, col: LIME, alpha: 1, glow: 12, core: 1.35, base: 1.0712, scale: 0.0048, mark: 13, main: true },
    ];
    const DEBUG = /[?&]fxbg-debug\b/.test(location.search);
    const ENV = 0.7; // share of a line's noise amplitude kept clear of text and of the F
    const yAt = (L, x, s) => {
        const u = (x + s) / DX, i = Math.floor(u), f = u - i;
        return ground(x, L.z, s) + L.off + (tick(L.seed, i) * (1 - f) + tick(L.seed, i + 1) * f) * L.amp;
    };
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const ease = (v) => 1 - Math.pow(1 - v, 3);
    // soft mask for the F: 1 outside its parts, uBoxMin inside (0 = the F hides what is behind it)
    const MASK = `uniform vec4 uBox0, uBox1, uBox2, uBox3; uniform float uBoxOn, uBoxMin, uFeather;
float boxSd(vec2 p, vec4 b){ vec2 d = max(b.xy - p, p - b.zw); return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float fMask(vec2 p){ float sd = min(min(boxSd(p, uBox0), boxSd(p, uBox1)), min(boxSd(p, uBox2), boxSd(p, uBox3))); return mix(1.0, mix(uBoxMin, 1.0, smoothstep(-uFeather * 0.3, uFeather, sd)), uBoxOn); }`;
    let pT, pR, pN, pF, pP, bP, nP = 0;
    let bG, bI, nI = 0, bR, bN, bF;
    const cap = Math.ceil((X1 - X0) / DX) + 4;
    const rib = new Float32Array(cap * 2 * 11);
    const fill = new Float32Array(cap * 2 * 5);
    const nodes = new Float32Array(64 * 9);
    let lab = null, labCanvas = null, lw = 0, lh = 0;
    const ldpr = Math.min(window.devicePixelRatio || 1, 2);
    const offAll = (gl) => { for (let i = 0; i < 8; i++)
        gl.disableVertexAttribArray(i); };
    const attr = (gl, p, name, size, stride, off) => {
        const loc = gl.getAttribLocation(p, name);
        if (loc < 0)
            return;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
    };
    let lay = { wide: true, textR: 0.4, allR: 0, textB: 0, boxes: [] }, layAt = -1e9, fSeen = 0;
    // the home hero's live 3D F logo at rest, as parts of its 16:9 stage [left, top, right, bottom]: top bar, stem + arm,
    // lower stem (measured 2026-11-23 from the settled F; the F plays a grow-in intro first)
    // (+ the small notch between the foot and the arm, so no stray piece of line shows inside the F's outline)
    const F_PARTS = [[0.63, 0.148, 0.848, 0.3], [0.556, 0.29, 0.79, 0.625], [0.556, 0.615, 0.658, 0.738], [0.6, 0.6, 0.715, 0.685]];
    const measure = (c) => {
        const host = c.host, hr = host.getBoundingClientRect();
        let headR = 0, allR = 0, textB = 0;
        // the text column = text starting left of the headline block's right edge (cards inside a hero artwork are not part of it)
        const h1 = host.querySelector('h1, h2'), colR = h1 ? h1.getBoundingClientRect().right - hr.left - 4 : 1e9;
        const rg = document.createRange();
        const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const n = walker.currentNode, el = n.parentElement;
            if (!el || !n.textContent || !n.textContent.trim() || el.closest('.fx-bg, [data-fx-flayer], script, style, [aria-hidden="true"]'))
                continue;
            rg.selectNodeContents(n);
            const head = !!el.closest('h1, h2, p');
            for (const b of rg.getClientRects()) {
                if (b.width < 1 || b.bottom < hr.top || b.top > hr.bottom || b.left - hr.left > colR)
                    continue;
                if (head)
                    headR = Math.max(headR, b.right - hr.left);
                allR = Math.max(allR, b.right - hr.left);
                textB = Math.max(textB, b.bottom - hr.top);
            }
        }
        for (const a of host.querySelectorAll('a, button')) {
            const b = a.getBoundingClientRect();
            if (b.width && b.bottom > hr.top && b.top < hr.bottom && b.left - hr.left <= colR) {
                textB = Math.max(textB, b.bottom - hr.top);
                allR = Math.max(allR, b.right - hr.left);
            }
        }
        const textR = hr.width ? headR / hr.width : 0.4;
        // the F counts while it is shown or still loading (its frame exists and is not hidden, e.g. by reduced motion);
        // if it has not appeared 12 s after its frame did, it failed to load and the lines take the open column instead
        const boxes = [];
        const stage = host.querySelector('.fx-fstage'), frame = stage?.querySelector('iframe');
        const live = !!stage?.closest('.is-live');
        if (frame && !fSeen)
            fSeen = performance.now();
        if (stage && frame && (live || performance.now() - fSeen < 12000) && getComputedStyle(frame).visibility !== 'hidden' && getComputedStyle(frame).display !== 'none') {
            const r = stage.getBoundingClientRect(), x = r.left - hr.left, y = r.top - hr.top;
            if (r.width > 10 && r.height > 10)
                for (const [a, b, cc, d] of F_PARTS)
                    boxes.push([x + a * r.width, y + b * r.height, x + cc * r.width, y + d * r.height]);
        }
        // two columns (text left, open space right) unless some text, the stats row for instance, runs across the width
        lay = { wide: textR > 0 && textR < 0.62 && allR / Math.max(1, hr.width) < 0.6, textR, allR, textB, boxes };
    };
    // ---- self-framing camera: offsets eased towards the values the constraints ask for ----
    const cam = { lift: 0, shift: 0, zoom: 1, ys: 1, ok: false };
    const camFor = (c, t, lift, shift, zoom) => {
        const w = lay.wide;
        const a = c.w / c.h;
        // base views: wide = across the landscape from the front-left; one column = stepped back, newest prices in view
        const tn = Math.tan((w ? 0.62 : 1.0) / 2);
        const back = w ? 1 : Math.min(2.6, Math.max(1.1, (4.6 + Math.max(0, a - 0.34) * 6) / (tn * a) / 14.5));
        const T = [(w ? 1.0 : 4.0) + shift, (w ? 4.0 : 4.4) - lift, ZR];
        const off = w ? [-2.2, -0.1, 14.5] : [0, 0.8, 14.5 * back];
        const drift = Math.sin(t * 0.05) * 0.6;
        const E = [T[0] + off[0] * zoom + drift * (w ? 1 : 0.5) + c.px * 0.9, T[1] + off[1] * zoom - c.py * 0.35, T[2] + off[2] * zoom];
        const fov = w ? 0.62 : 1.0;
        const dist = Math.hypot(off[0], off[1], off[2]) * zoom;
        return { P: perspective(fov, a, 0.1, 120), V: lookAt(E, T), E, ppw: c.h / (2 * dist * Math.tan(fov / 2)) };
    };
    const projector = (P, V, w, h) => {
        const M = new Float32Array(16);
        for (let col = 0; col < 4; col++)
            for (let r = 0; r < 4; r++) {
                let v = 0;
                for (let k = 0; k < 4; k++)
                    v += P[k * 4 + r] * V[col * 4 + k];
                M[col * 4 + r] = v;
            }
        return (x, y, z) => {
            const cx = M[0] * x + M[4] * y + M[8] * z + M[12], cy = M[1] * x + M[5] * y + M[9] * z + M[13], cw = M[3] * x + M[7] * y + M[11] * z + M[15];
            return [(cx / cw * 0.5 + 0.5) * w, (0.5 - cy / cw * 0.5) * h];
        };
    };
    // framings: 'stand' = home with the F (the F stands on the chart: lines run under the text and the F), 'beside' = home
    // without the F (lines in the open right column), 'floor' = market pages (under the artwork), 'below' = one column
    const mode = (c) => !lay.wide ? 'below' : c.quiet ? 'floor' : lay.boxes.length ? 'stand' : 'beside';
    const visible = (c, L) => !(c.quiet && !L.mark) && (L.col !== PALE || mode(c) === 'beside');
    // where the lines may be: right of the headline, under the navigation, above the stats and (wide) above the F
    const solve = (c, t, s, iters) => {
        let { lift, shift, zoom, ys } = cam;
        const W = c.w, H = c.h, md = mode(c), beside = md === 'beside', floor = md === 'floor', stand = md === 'stand';
        const fadeX = beside ? (lay.textR + 0.06) * W : floor ? (lay.textR + 0.03) * W : 0;
        if (!stand)
            ys += (1 - ys) * 0.2;
        for (let it = 0; it < iters; it++) {
            YS = ys;
            const v = camFor(c, t, lift, shift, zoom), pr = projector(v.P, v.V, W, H);
            if (stand) {
                // home hero with the F: the main line enters low under the text, passes behind the F and comes out high beside
                // it. Lift puts the live price in the open space right of the F's arm, under its top bar; the height scale
                // makes the rise steep enough that the line stays under the stats on the left.
                const b0 = lay.boxes[0], b1 = lay.boxes[1], main = LINES[2];
                const hxT = Math.min(W - 112, b1[2] + 72), hyT = b0[3] + 0.2 * (b1[3] - b0[3]);
                const [hx, hy] = pr(X1, ground(X1, main.z, s) + main.off, main.z);
                shift += (hx - hxT) / v.ppw;
                lift += (hy - hyT) / v.ppw;
                let e = 1e9, bo = -1e9;
                for (const L of LINES) {
                    if (!visible(c, L))
                        continue;
                    for (let x = X0; x <= X1 + 1e-6; x += 0.5) {
                        const yl = ground(x, L.z, s) + L.off, [sx, lo] = pr(x, yl - ENV * L.amp, L.z), hi = pr(x, yl + ENV * L.amp, L.z)[1];
                        if (sx < 0 || sx > W)
                            continue;
                        if (sx < lay.allR + 40)
                            e = Math.min(e, hi - (lay.textB + 30));
                        bo = Math.max(bo, lo - 0.99 * H);
                    }
                }
                if (e < 0)
                    ys *= 1 + Math.min(0.12, -e / 500);
                else if (e > 50 && bo < -10)
                    ys *= 0.99;
                if (bo > 0 && e > 0)
                    ys *= 0.985;
                ys = Math.min(3.2, Math.max(0.6, ys));
                zoom += (1 - zoom) * 0.3;
                continue;
            }
            // horizontal: the live price sits at 84% (wide) / 70% (one column) of the width
            const main = LINES[2], [hx] = pr(X1, ground(X1, main.z, s) + main.off, main.z);
            shift += (hx - (beside ? 0.84 : stand ? 0.9 : lay.wide ? 0.86 : 0.7) * W) / v.ppw;
            let over = -1e9, under = -1e9, yMin = 1e9, yMax = -1e9, bandTop = 0, bandBottom = H;
            for (const L of LINES) {
                if (!visible(c, L))
                    continue;
                for (let x = X0; x <= X1 + 1e-6; x += 0.5) {
                    const yl = ground(x, L.z, s) + L.off, [sx, lo] = pr(x, yl - ENV * L.amp, L.z), hi = pr(x, yl + ENV * L.amp, L.z)[1];
                    if (sx < fadeX || sx > W)
                        continue;
                    const bottom = H * (beside ? 0.66 : floor ? 0.97 : stand ? 0.95 : 0.92);
                    // below the text where there is text (further right the lines may rise), and on the home hero below the F
                    const top = floor ? H * 0.4 : beside || sx > lay.allR + 40 ? Math.max(96, H * 0.13) : lay.textB + 28;
                    over = Math.max(over, lo - bottom);
                    under = Math.max(under, top - hi);
                    yMin = Math.min(yMin, hi);
                    yMax = Math.max(yMax, lo);
                    bandTop = top;
                    bandBottom = bottom;
                }
            }
            if (over < -1e8)
                break;
            if (floor) { // market pages: scale the chart to the free band (both ways), then rest it on the hero bottom
                zoom *= Math.min(1.25, Math.max(0.8, (yMax - yMin) / Math.max(40, (bandBottom - bandTop) * 0.92)));
                zoom = Math.min(2.2, Math.max(0.55, zoom));
                lift += over / v.ppw;
                continue;
            }
            if (beside) {
                lift += over / v.ppw;
                if (under > 0 && over > -4)
                    zoom *= 1.03;
            } // hug the stats line from above
            else {
                lift -= under / v.ppw;
                if (over > 0 && under > -4)
                    zoom *= 1.03;
            } // hug the text (and the F) from below
            if (over < -24 && under < -24)
                zoom = Math.max(1, zoom * 0.985); // room again: ease back to the designed size
            zoom = Math.min(2.2, Math.max(0.8, zoom));
        }
        YS = cam.ys;
        return { lift, shift, zoom, ys };
    };
    return {
        scale: 1,
        init(c) {
            const { gl } = c;
            gl.getExtension('OES_standard_derivatives');
            // landscape: a lit surface with a grid drawn in the fragment shader (anti-aliased, fades out before it can shimmer)
            pT = program(gl, `attribute vec2 aGrid; uniform mat4 uProj, uView; uniform float uS, uTime;
varying vec3 vP; varying vec3 vN; varying float vEdge; varying float vDist; varying float vHN;
${RIDGE}
void main(){
  float x = mix(-17.0, 17.0, aGrid.x), z = mix(${f1(ZR - 11)}, ${f1(ZR + 9)}, aGrid.y), e = 0.08;
  float y = Hh(x, z, uS, uTime);
  vN = normalize(vec3(-(Hh(x + e, z, uS, uTime) - Hh(x - e, z, uS, uTime)) / (2.0*e), 1.0, -(Hh(x, z + e, uS, uTime) - Hh(x, z - e, uS, uTime)) / (2.0*e)));
  vP = vec3(x, y, z); vHN = clamp(y / (4.8 * uYS), 0.0, 1.0);
  vec4 v = uView * vec4(vP, 1.0); gl_Position = uProj * v; vDist = -v.z;
  vEdge = smoothstep(0.0, 0.16, aGrid.x) * smoothstep(1.0, 0.84, aGrid.x) * smoothstep(0.0, 0.22, aGrid.y) * smoothstep(1.0, 0.74, aGrid.y);
}`, `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vP; varying vec3 vN; varying float vEdge; varying float vDist; varying float vHN;
uniform vec3 uEye; uniform float uS, uTime, uFade, uIntensity, uLeft, uW; uniform vec2 uFog, uLR, uTop;
${MASK}
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP), L = normalize(vec3(0.45, 0.8, 0.35));
  float diff = max(dot(N, L), 0.0), rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float hN = vHN;
  vec2 g = vec2((vP.x + uS) * 2.0, vP.z * 2.0);
  vec2 fw = max(fwidth(g), vec2(1e-4));
  vec2 cd = abs(fract(g - 0.5) - 0.5);
  vec2 dl = cd / fw;
  float line = 1.0 - min(min(dl.x, dl.y), 1.0);
  float lod = 1.0 - smoothstep(0.3, 0.75, max(fw.x, fw.y));
  float dotv = 1.0 - smoothstep(1.0, 2.2, length(dl));
  float fog = smoothstep(uFog.y, uFog.x, vDist);
  float sweep = exp(-pow((vP.x - (mod(uTime * 1.8, 50.0) - 25.0)) * 0.45, 2.0));
  vec3 gridCol = mix(${vec3s(TEAL_B)} * 0.85, ${vec3s(LIME)}, smoothstep(0.15, 0.95, hN));
  float lit = 0.35 + 0.65 * diff;
  vec3 col = vec3(0.006, 0.016, 0.016) * (0.4 + diff)
           + gridCol * (line * 0.08 + dotv * 0.06) * lod * lit * (0.45 + 0.55 * hN) * (1.0 + 1.1 * sweep)
           + ${vec3s(LIME)} * rim * 0.12 * hN;
  float side = mix(1.0, 0.05 + 0.95 * smoothstep(uLR.x, uLR.y, gl_FragCoord.x / uW), uLeft);
  float av = fMask(gl_FragCoord.xy);
  float top = 1.0 - smoothstep(uTop.x, uTop.y, gl_FragCoord.y);   // the landscape melts into the dark above the line band
  float a = vEdge * fog * uFade * uIntensity * top;
  gl_FragColor = vec4(col * a * side * av, 0.9 * a);
}`);
            // the dotted mountain: a dense field of fine, lit dots on the landscape (gives the mesh its refined, XM-like grain)
            pP = program(gl, `attribute vec2 aGrid; uniform mat4 uProj, uView; uniform float uS, uTime, uPt; uniform vec2 uFog;
varying float vA; varying vec3 vC;
${RIDGE}
void main(){
  float x = mix(-17.0, 17.0, aGrid.x), z = mix(${f1(ZR - 11)}, ${f1(ZR + 9)}, aGrid.y), e = 0.08;
  float y = Hh(x, z, uS, uTime);
  vec3 n = normalize(vec3(-(Hh(x + e, z, uS, uTime) - y) / e, 1.0, -(Hh(x, z + e, uS, uTime) - y) / e));   // forward differences: 3 samples per dot
  vec4 v = uView * vec4(x, y + 0.1, z, 1.0); gl_Position = uProj * v;   // lifted clear of the coarser surface mesh
  float d = -v.z;
  gl_PointSize = clamp(30.0 / d, 1.2, 3.2) * uPt;
  float hN = clamp(y / (4.8 * uYS), 0.0, 1.0), diff = max(dot(n, normalize(vec3(0.45, 0.8, 0.35))), 0.0);
  float tw = fract(sin(dot(aGrid, vec2(12.9898, 78.233))) * 43758.5453);
  float sweep = exp(-pow((x - (mod(uTime * 1.8, 50.0) - 25.0)) * 0.45, 2.0));
  float edge = smoothstep(0.0, 0.16, aGrid.x) * smoothstep(1.0, 0.84, aGrid.x) * smoothstep(0.0, 0.22, aGrid.y) * smoothstep(1.0, 0.74, aGrid.y);
  vC = mix(${vec3s(TEAL_B)} * 0.9, ${vec3s(LIME)}, smoothstep(0.12, 0.95, hN));
  vA = edge * smoothstep(uFog.y, uFog.x, d) * (0.4 + 0.6 * diff) * (0.55 + 0.45 * hN) * (0.72 + 0.28 * sin(uTime * 1.3 + tw * 40.0)) * (1.0 + 1.1 * sweep);
}`, `precision mediump float; varying float vA; varying vec3 vC;
uniform float uFade, uIntensity, uLeft, uW, uAlpha; uniform vec2 uLR, uTop;
${MASK}
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vA * smoothstep(1.0, 0.3, d) * uAlpha * uFade * uIntensity * (1.0 - smoothstep(uTop.x, uTop.y, gl_FragCoord.y))
          * mix(1.0, 0.05 + 0.95 * smoothstep(uLR.x, uLR.y, gl_FragCoord.x / uW), uLeft) * fMask(gl_FragCoord.xy);
  gl_FragColor = vec4(vC * a, a); }`);
            // price lines: screen-space ribbons, crisp core + soft glow (a second, wide pass adds the bloom)
            pR = program(gl, `attribute vec3 aP; attribute vec3 aPrev; attribute vec3 aNext; attribute vec2 aSU;
uniform mat4 uProj, uView; uniform vec2 uHalf; uniform mediump float uWidth;   // same precision as in the fragment shader
varying float vSide; varying float vU;
void main(){
  mat4 M = uProj * uView;
  vec4 c = M * vec4(aP, 1.0); vec4 p = M * vec4(aPrev, 1.0); vec4 n = M * vec4(aNext, 1.0);
  vec2 sc = c.xy / c.w * uHalf, sp = p.xy / p.w * uHalf, sn = n.xy / n.w * uHalf;
  vec2 d1 = sc - sp, d2 = sn - sc;
  d1 = length(d1) > 1e-4 ? normalize(d1) : normalize(d2 + vec2(1e-6, 0.0));
  d2 = length(d2) > 1e-4 ? normalize(d2) : d1;
  vec2 tg = normalize(d1 + d2 + vec2(1e-6, 0.0)), nr = vec2(-tg.y, tg.x);
  float m = 1.0 / max(dot(nr, vec2(-d1.y, d1.x)), 0.6);
  c.xy += nr * aSU.x * uWidth * m / uHalf * c.w;
  gl_Position = c; vSide = aSU.x; vU = aSU.y;
}`, `precision mediump float; varying float vSide; varying float vU;
uniform vec3 uColor; uniform float uAlpha, uReveal, uIntensity, uLeft, uW, uWidth, uCore, uHalo, uSideMin; uniform vec2 uLR;
${MASK}
void main(){
  float px = abs(vSide) * uWidth;
  float core = (1.0 - smoothstep(uCore - 0.7, uCore + 0.7, px)) * (1.0 - uHalo);
  float glow = exp(-px * px / (uWidth * uWidth * 0.11)) * (uHalo > 0.5 ? 0.16 : 0.5);
  float fade = smoothstep(0.0, 0.14, vU) * (1.0 - smoothstep(uReveal - 0.02, uReveal, vU));
  float side = mix(1.0, uSideMin + (1.0 - uSideMin) * smoothstep(uLR.x, uLR.y, gl_FragCoord.x / uW), uLeft);
  float av = fMask(gl_FragCoord.xy);
  float a = (core + glow) * uAlpha * fade * side * av * uIntensity;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.35) * a, a); }`);
            // soft light falling from the main line down to the landscape
            pF = program(gl, `attribute vec4 aF; attribute float aU; uniform mat4 uProj, uView; varying float vV; varying float vU;
void main(){ gl_Position = uProj * uView * vec4(aF.xyz, 1.0); vV = aF.w; vU = aU; }`, `precision mediump float; varying float vV; varying float vU;
uniform vec3 uColor; uniform float uAlpha, uReveal, uIntensity, uLeft, uW, uSideMin; uniform vec2 uLR;
${MASK}
void main(){
  float a = pow(1.0 - vV, 2.2) * uAlpha * uIntensity * smoothstep(0.0, 0.14, vU) * (1.0 - smoothstep(uReveal - 0.02, uReveal, vU))
          * mix(1.0, uSideMin + (1.0 - uSideMin) * smoothstep(uLR.x, uLR.y, gl_FragCoord.x / uW), uLeft)
          * fMask(gl_FragCoord.xy);
  gl_FragColor = vec4(uColor * a, a); }`);
            // nodes: markers and the live price (dot + halo, pulse ring)
            pN = program(gl, `attribute vec4 aP; attribute vec4 aC; attribute float aK;
uniform mat4 uProj, uView; uniform float uDpr; varying vec4 vC; varying float vK;
void main(){ gl_Position = uProj * uView * vec4(aP.xyz, 1.0); gl_PointSize = aP.w * uDpr; vC = aC; vK = aK; }`, `precision mediump float; varying vec4 vC; varying float vK;
uniform float uIntensity, uLeft, uW, uSideMin; uniform vec2 uLR;
${MASK}
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0, a, w = 0.0;
  if (vK < 0.5) { a = smoothstep(0.32, 0.2, d) + pow(max(1.0 - d, 0.0), 2.4) * 0.6; w = smoothstep(0.24, 0.0, d) * 0.65; }
  else { a = smoothstep(0.78, 0.9, d) * smoothstep(1.0, 0.92, d); }
  a *= vC.a * uIntensity * mix(1.0, uSideMin + (1.0 - uSideMin) * smoothstep(uLR.x, uLR.y, gl_FragCoord.x / uW), uLeft)
     * fMask(gl_FragCoord.xy);
  gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), w) * a, a); }`);
            const nx = c.low ? 120 : 200, nz = c.low ? 54 : 90;
            const g = new Float32Array(nx * nz * 2);
            for (let j = 0, k = 0; j < nz; j++)
                for (let i = 0; i < nx; i++) {
                    g[k++] = i / (nx - 1);
                    g[k++] = j / (nz - 1);
                }
            bG = buffer(gl, g);
            const px = c.low ? 300 : 560, pz = c.low ? 60 : 110, gp = new Float32Array(px * pz * 2);
            for (let j = 0, k = 0; j < pz; j++)
                for (let i = 0; i < px; i++) {
                    gp[k++] = i / (px - 1);
                    gp[k++] = j / (pz - 1);
                } // dotted rows across the landscape
            bP = buffer(gl, gp);
            nP = px * pz;
            const idx = new Uint16Array((nx - 1) * (nz - 1) * 6);
            for (let j = 0, k = 0; j < nz - 1; j++)
                for (let i = 0; i < nx - 1; i++) {
                    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
                    idx[k++] = a;
                    idx[k++] = cc;
                    idx[k++] = b;
                    idx[k++] = b;
                    idx[k++] = cc;
                    idx[k++] = d;
                }
            nI = idx.length;
            bI = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
            bR = gl.createBuffer();
            bN = gl.createBuffer();
            bF = gl.createBuffer();
            // price tags are drawn on a 2D canvas on top (crisp text at any pixel density)
            const wrap = gl.canvas.parentElement;
            if (wrap && !labCanvas) { // once (init runs again after a lost context)
                labCanvas = document.createElement('canvas');
                labCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
                wrap.appendChild(labCanvas);
                lab = labCanvas.getContext('2d');
            }
        },
        draw(c, t) {
            const { gl } = c;
            const s = t * SPEED;
            const rv = c.quiet ? 1 : ease(clamp((t - 12.4) / 3.6)), tf = c.quiet ? 1 : clamp((t - 12) / 1.6);
            const now = performance.now();
            if (now - layAt > 600) {
                layAt = now;
                measure(c);
            }
            if (DEBUG)
                window.__fxChart = { lay, cam, mode: mode(c), K, A, YS };
            // trend per framing: an accelerating rise on the home hero, a straight one elsewhere
            const tw = mode(c) === 'stand' ? [0.05, 3.4, 4.5] : mode(c) === 'beside' ? [0.12, 2.6, 5] : [0.5, 0, 5], ek = cam.ok ? 0.05 : 1;
            K += (tw[0] - K) * ek;
            A += (tw[1] - A) * ek;
            Lx += (tw[2] - Lx) * ek;
            // camera: snap on the first frame, then ease (the ridge drifts slowly as prices scroll)
            const want = solve(c, t, s, cam.ok ? 2 : 8);
            const k = cam.ok ? 0.05 : 1;
            cam.lift += (want.lift - cam.lift) * k;
            cam.shift += (want.shift - cam.shift) * k;
            cam.zoom += (want.zoom - cam.zoom) * k;
            cam.ys += (want.ys - cam.ys) * k;
            YS = cam.ys;
            cam.ok = true;
            const { P, V, E } = camFor(c, t, cam.lift, cam.shift, cam.zoom);
            const md = mode(c), sideFade = md === 'beside' || md === 'floor'; // lines beside the text fade in right of it
            // lines beside the text fade in right of it; on the home hero they run under the stats, softened there
            const left = sideFade || md === 'stand' ? 1 : 0, sideMin = md === 'stand' ? 0.32 : 0;
            const lr0 = md === 'beside' ? lay.textR + 0.06 : sideFade ? lay.textR + 0.03 : md === 'stand' ? lay.allR / c.w - 0.14 : 0;
            const lr1 = md === 'stand' ? lay.allR / c.w + 0.03 : lr0 + 0.1;
            // the landscape also stays dark under the text column on the home hero
            const landLeft = sideFade || md === 'stand' ? 1 : 0;
            const ll0 = md === 'stand' ? lay.allR / c.w - 0.04 : lr0 - 0.08, ll1 = md === 'stand' ? lay.allR / c.w + 0.1 : lr1 + 0.04;
            // the F's parts in drawing-buffer pixels (y from the bottom); lines vanish behind the F on the home hero and
            // are dimmed behind it on one-column screens, where they cannot avoid it
            const sc = gl.drawingBufferWidth / c.w;
            const bx = [0, 1, 2, 3].map((i) => { const b = lay.boxes[i]; return b ? [b[0] * sc, (c.h - b[3]) * sc, b[2] * sc, (c.h - b[1]) * sc] : [-9e4, -9e4, -8.9e4, -8.9e4]; });
            const boxOn = lay.boxes.length ? 1 : 0, lineMin = md === 'below' ? 0.18 : 0;
            const shared = (p) => {
                gl.uniformMatrix4fv(U(gl, p, 'uProj'), false, P);
                gl.uniformMatrix4fv(U(gl, p, 'uView'), false, V);
                gl.uniform1f(U(gl, p, 'uIntensity'), c.intensity);
                gl.uniform1f(U(gl, p, 'uLeft'), left);
                gl.uniform1f(U(gl, p, 'uW'), gl.drawingBufferWidth);
                gl.uniform2f(U(gl, p, 'uLR'), lr0, lr1);
                gl.uniform1f(U(gl, p, 'uSideMin'), sideMin);
                bx.forEach((b, i) => gl.uniform4f(U(gl, p, 'uBox' + i), b[0], b[1], b[2], b[3]));
                gl.uniform1f(U(gl, p, 'uBoxOn'), boxOn);
                gl.uniform1f(U(gl, p, 'uBoxMin'), lineMin);
                gl.uniform1f(U(gl, p, 'uFeather'), 16 * sc);
            };
            // 1. landscape (depth-tested against itself, so folds hide what is behind them)
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(pT);
            offAll(gl);
            gl.bindBuffer(gl.ARRAY_BUFFER, bG);
            attr(gl, pT, 'aGrid', 2, 0, 0);
            const topCss = md === 'below' ? lay.textB + 28 : md === 'floor' ? c.h * 0.4 : -1e5;
            const dist = Math.hypot(E[0] - 2, E[1] - 2, E[2] - ZR);
            const land = (p) => {
                shared(p);
                gl.uniform1f(U(gl, p, 'uBoxMin'), 0.45);
                gl.uniform1f(U(gl, p, 'uLeft'), landLeft);
                gl.uniform2f(U(gl, p, 'uLR'), ll0, ll1);
                gl.uniform2f(U(gl, p, 'uTop'), (c.h - topCss - 50) * sc, (c.h - topCss + 30) * sc);
                gl.uniform1f(U(gl, p, 'uS'), s);
                gl.uniform1f(U(gl, p, 'uTime'), t);
                gl.uniform1f(U(gl, p, 'uFade'), tf);
                gl.uniform1f(U(gl, p, 'uK'), K);
                gl.uniform1f(U(gl, p, 'uA'), A);
                gl.uniform1f(U(gl, p, 'uL'), Lx);
                gl.uniform1f(U(gl, p, 'uYS'), YS);
                gl.uniform2f(U(gl, p, 'uFog'), dist - 4, dist + 16);
            };
            land(pT);
            gl.uniform3f(U(gl, pT, 'uEye'), E[0], E[1], E[2]);
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(2, 4); // the dots sit exactly on the surface: keep them in front
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
            gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_SHORT, 0);
            gl.disable(gl.POLYGON_OFFSET_FILL);
            // the dotted mountain on top (depth-tested, so dots behind a ridge stay hidden)
            gl.depthMask(false);
            gl.blendFunc(gl.ONE, gl.ONE);
            gl.useProgram(pP);
            offAll(gl);
            gl.bindBuffer(gl.ARRAY_BUFFER, bP);
            attr(gl, pP, 'aGrid', 2, 0, 0);
            land(pP);
            gl.uniform1f(U(gl, pP, 'uPt'), c.dpr);
            gl.uniform1f(U(gl, pP, 'uAlpha'), 2.0);
            gl.drawArrays(gl.POINTS, 0, nP);
            // 2. price lines (+ the light under the main line), additive; they float above the landscape, so no depth test
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.blendFunc(gl.ONE, gl.ONE);
            const heads = [];
            const marks = [];
            const i0 = Math.ceil((X0 + s) / DX);
            for (const L of LINES) {
                if (!visible(c, L))
                    continue;
                const xs = [X0];
                for (let i = i0; i * DX - s < X1 - 0.02; i++) {
                    const x = i * DX - s;
                    if (x > X0 + 0.02)
                        xs.push(x);
                    if (L.mark && !c.quiet && i % L.mark === 0)
                        marks.push({ L, x, y: 0, a: 0 });
                }
                xs.push(X1);
                const jit = rv >= 1 ? (hash(L.seed + 40, Math.floor(t * 4)) - 0.5) * 0.05 : 0;
                const ys = xs.map((x, q) => yAt(L, x, s) + (q === xs.length - 1 ? jit : 0));
                const n = xs.length;
                if (L.main) {
                    let fo = 0;
                    for (let q = 0; q < n; q++) {
                        const u = (xs[q] - X0) / (X1 - X0);
                        fill.set([xs[q], ys[q], L.z, 0, u, xs[q], ground(xs[q], L.z, s), L.z, 1, u], fo);
                        fo += 10;
                    }
                    gl.useProgram(pF);
                    offAll(gl);
                    shared(pF);
                    gl.bindBuffer(gl.ARRAY_BUFFER, bF);
                    gl.bufferData(gl.ARRAY_BUFFER, fill.subarray(0, fo), gl.DYNAMIC_DRAW);
                    attr(gl, pF, 'aF', 4, 20, 0);
                    attr(gl, pF, 'aU', 1, 20, 16);
                    gl.uniform3f(U(gl, pF, 'uColor'), L.col[0], L.col[1], L.col[2]);
                    gl.uniform1f(U(gl, pF, 'uAlpha'), c.quiet ? 0.06 : 0.12);
                    gl.uniform1f(U(gl, pF, 'uReveal'), rv * 1.03);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
                }
                let o = 0;
                for (let q = 0; q < n; q++) {
                    const px = xs[q], py = ys[q];
                    const qx = q > 0 ? xs[q - 1] : 2 * px - xs[q + 1], qy = q > 0 ? ys[q - 1] : 2 * py - ys[q + 1];
                    const nx2 = q < n - 1 ? xs[q + 1] : 2 * px - xs[q - 1], ny2 = q < n - 1 ? ys[q + 1] : 2 * py - ys[q - 1];
                    const u = (px - X0) / (X1 - X0);
                    for (const side of [-1, 1]) {
                        rib.set([px, py, L.z, qx, qy, L.z, nx2, ny2, L.z, side, u], o);
                        o += 11;
                    }
                }
                gl.useProgram(pR);
                offAll(gl);
                shared(pR);
                gl.bindBuffer(gl.ARRAY_BUFFER, bR);
                gl.bufferData(gl.ARRAY_BUFFER, rib.subarray(0, o), gl.DYNAMIC_DRAW);
                attr(gl, pR, 'aP', 3, 44, 0);
                attr(gl, pR, 'aPrev', 3, 44, 12);
                attr(gl, pR, 'aNext', 3, 44, 24);
                attr(gl, pR, 'aSU', 2, 44, 36);
                gl.uniform2f(U(gl, pR, 'uHalf'), gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2);
                gl.uniform3f(U(gl, pR, 'uColor'), L.col[0], L.col[1], L.col[2]);
                gl.uniform1f(U(gl, pR, 'uAlpha'), L.alpha * (c.quiet ? 0.85 : 1));
                gl.uniform1f(U(gl, pR, 'uReveal'), rv * 1.03);
                gl.uniform1f(U(gl, pR, 'uCore'), L.core * c.dpr);
                if (L.main && !c.quiet) { // bloom pass: a wide, faint halo under the main line
                    gl.uniform1f(U(gl, pR, 'uWidth'), 30 * c.dpr);
                    gl.uniform1f(U(gl, pR, 'uHalo'), 1);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
                }
                gl.uniform1f(U(gl, pR, 'uWidth'), L.glow * c.dpr);
                gl.uniform1f(U(gl, pR, 'uHalo'), 0);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
                const hx = X0 + Math.min(rv, 1) * (X1 - X0);
                heads.push({ L, x: hx, y: yAt(L, hx, s) + (rv >= 1 ? jit : 0) });
            }
            // 3. nodes: markers along the lines, the live heads with a pulse ring
            let nn = 0;
            const node = (x, y, z, size, col, a, kind) => { if (nn < 64 && a > 0.01) {
                nodes.set([x, y, z, size, col[0], col[1], col[2], a, kind], nn * 9);
                nn++;
            } };
            for (const m of marks) {
                const u = (m.x - X0) / (X1 - X0);
                m.y = yAt(m.L, m.x, s);
                m.a = clamp((u - 0.14) / 0.08) * clamp((0.9 - u) / 0.06) * (u < rv ? 1 : 0);
                node(m.x, m.y, m.L.z, 8, m.L.col, 0.9 * m.a, 0);
            }
            const ph = (t * 0.6) % 1;
            for (const h of heads) {
                const big = h.L.mark ? 1 : 0.6;
                node(h.x, h.y, h.L.z, 15 * big, h.L.col, h.L.alpha * tf, 0);
                if (h.L.mark && !c.quiet)
                    node(h.x, h.y, h.L.z, 12 + 46 * ph, h.L.col, (1 - ph) * 0.75 * tf, 1);
            }
            gl.useProgram(pN);
            offAll(gl);
            shared(pN);
            gl.bindBuffer(gl.ARRAY_BUFFER, bN);
            gl.bufferData(gl.ARRAY_BUFFER, nodes.subarray(0, nn * 9), gl.DYNAMIC_DRAW);
            attr(gl, pN, 'aP', 4, 36, 0);
            attr(gl, pN, 'aC', 4, 36, 16);
            attr(gl, pN, 'aK', 1, 36, 32);
            gl.uniform1f(U(gl, pN, 'uDpr'), c.dpr);
            gl.drawArrays(gl.POINTS, 0, nn);
            gl.depthMask(true);
            // 4. price tags, guide and glow (2D canvas: crisp text)
            if (!lab || !labCanvas)
                return;
            if (lw !== c.w || lh !== c.h) {
                lw = c.w;
                lh = c.h;
                labCanvas.width = Math.round(lw * ldpr);
                labCanvas.height = Math.round(lh * ldpr);
            }
            lab.setTransform(ldpr, 0, 0, ldpr, 0, 0);
            lab.clearRect(0, 0, lw, lh);
            if (c.quiet)
                return;
            const proj = projector(P, V, lw, lh);
            const rgba = (col, a) => `rgba(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)},${Math.max(0, a).toFixed(3)})`;
            const fam = '"GeneralSans-Medium", "General Sans", system-ui, sans-serif';
            const kk = c.intensity, small = lw < 600;
            const boxClear = (sx, sy) => {
                let sd = 1e9;
                for (const b of lay.boxes) {
                    const dx = Math.max(b[0] - sx, sx - b[2]), dy = Math.max(b[1] - sy, sy - b[3]);
                    sd = Math.min(sd, Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0));
                }
                return lay.boxes.length ? clamp((sd - 4) / 14) : 1;
            };
            const clear = (sx, sy) => (sideFade ? clamp((sx / lw - lr0) / 0.1) : 1) * (md === 'stand' ? clamp((sx - lay.allR - 40) / 40) : 1) * boxClear(sx, sy);
            lab.textAlign = 'center';
            lab.textBaseline = 'alphabetic';
            lab.font = `500 ${small ? 10 : 11}px ${fam}`;
            lab.shadowColor = 'rgba(0,0,0,0.95)';
            lab.shadowBlur = 6; // keeps a label readable where it crosses another line
            for (const m of marks) {
                if (m.a < 0.02)
                    continue;
                const [sx, sy] = proj(m.x, m.y, m.L.z), ly = m.L.main ? sy - 12 : sy + 20, cl = clear(sx, ly);
                if (cl < 0.02 || sx < 34 || sx > lw - 34)
                    continue;
                lab.fillStyle = rgba(m.L.col, 0.72 * m.a * kk * cl);
                lab.fillText((m.L.base + m.y * m.L.scale).toFixed(5), sx, ly);
            }
            lab.shadowBlur = 0;
            lab.shadowColor = 'transparent';
            lab.textAlign = 'left';
            lab.textBaseline = 'middle';
            for (const h of heads) {
                if (!h.L.mark || tf <= 0)
                    continue;
                const [sx, sy] = proj(h.x, h.y, h.L.z);
                const txt = (h.L.base + h.y * h.L.scale).toFixed(5);
                lab.font = `600 ${h.L.main ? (small ? 11 : 12) : (small ? 10 : 11)}px ${fam}`;
                const tw2 = lab.measureText(txt).width, ph2 = h.L.main ? 22 : 19, rr = ph2 / 2, bw = tw2 + 18;
                const flip = sx + 16 + bw + 6 > lw; // no room on the right: tag on the left of the dot
                const tagMid = flip ? sx - 16 - bw / 2 : sx + 16 + bw / 2;
                const cl = Math.min(clear(sx, sy), clear(tagMid, sy)) * tf * kk; // the dot and its tag must both be clear
                if (cl < 0.02)
                    continue;
                if (h.L.main) { // a soft light around the live price
                    lab.globalCompositeOperation = 'lighter';
                    const gr = lab.createRadialGradient(sx, sy, 0, sx, sy, 90);
                    gr.addColorStop(0, rgba(h.L.col, 0.2 * cl));
                    gr.addColorStop(1, rgba(h.L.col, 0));
                    lab.fillStyle = gr;
                    lab.fillRect(sx - 90, sy - 90, 180, 180);
                    lab.globalCompositeOperation = 'source-over';
                }
                // guide: dashed line from the live price to the right edge; drop line to the landscape
                lab.setLineDash([3, 4]);
                lab.lineWidth = 1;
                lab.strokeStyle = rgba(h.L.col, (h.L.main ? 0.34 : 0.2) * cl);
                lab.beginPath();
                lab.moveTo(sx + 12, sy);
                lab.lineTo(lw, sy);
                lab.stroke();
                lab.setLineDash([]);
                if (h.L.main) {
                    const [gx, gy] = proj(h.x, ground(h.x, h.L.z, s), h.L.z);
                    const gr = lab.createLinearGradient(sx, sy, gx, gy);
                    gr.addColorStop(0, rgba(h.L.col, 0.38 * cl));
                    gr.addColorStop(1, rgba(h.L.col, 0));
                    lab.strokeStyle = gr;
                    lab.beginPath();
                    lab.moveTo(sx, sy + 8);
                    lab.lineTo(gx, gy);
                    lab.stroke();
                }
                const bx = flip ? sx - 16 - bw : sx + 16, by = sy - ph2 / 2;
                lab.beginPath();
                lab.moveTo(bx + rr, by);
                lab.lineTo(bx + bw - rr, by);
                lab.arc(bx + bw - rr, by + rr, rr, -Math.PI / 2, Math.PI / 2);
                lab.lineTo(bx + rr, by + ph2);
                lab.arc(bx + rr, by + rr, rr, Math.PI / 2, Math.PI * 1.5);
                lab.fillStyle = h.L.main ? rgba(h.L.col, 0.95 * cl) : `rgba(6,14,14,${(0.78 * cl).toFixed(3)})`;
                lab.fill();
                if (!h.L.main) {
                    lab.strokeStyle = rgba(h.L.col, 0.6 * cl);
                    lab.lineWidth = 1;
                    lab.stroke();
                }
                lab.fillStyle = h.L.main ? `rgba(8,8,8,${cl.toFixed(3)})` : rgba(h.L.col, 0.95 * cl);
                lab.fillText(txt, bx + 9, sy + 0.5);
            }
        },
    };
}
// ---------- scene: candles (a live red/green candlestick chart that builds, then keeps running, home hero) ----------
// After the owner's "Red-Green Candlestick Chart" video (flat, crisp green rising / red falling candles, one wick line
// through each body, a thin grey price line and a dark price tag) and the owner's direction: the chart starts in the
// bottom-left corner and builds one candle at a time, left to right in BUILD_SECONDS, climbing to the top right, as a
// scripted real market (rally, steep crash, slow recovery, repeated, final rally to a new high). Then it keeps running
// (owner): it scrolls left at the same pace while each new candle forms on the right, and the market carries on
// endlessly - from the high it crashes, recovers slowly, rallies (sometimes in two legs), crashes again... - inside the
// first build's fixed price range, so candles only ever move sideways. Each page load starts from a random market.
// Candles never change once formed. Reduced motion: the finished first build, still.
// Sharpness: rendered at 2-3x the screen's pixels, every candle snapped to whole device pixels with exact pixel
// coverage. The placed candles are re-uploaded only when a new one is added (a few times a second).
function candles() {
    const GREEN = [0.192, 0.749, 0.404], RED = [0.929, 0.290, 0.314], LINE = [0.78, 0.80, 0.82]; // #31BF67 #ED4A50
    const CANDLES_ACROSS = 72; // bigger than the video's ~128 across (owner's request)
    const BUILD_SECONDS = 17.5; // left to right (owner: 17-18 s); seconds per candle = BUILD_SECONDS / count
    const PRICE0 = 1548, PRICE_PER_UNIT = 3; // the tag shows an index-like price: PRICE0 + p * PRICE_PER_UNIT
    const STRIDE = 12; // corner2 centre2 half2 colour3 alpha, minimum height (CSS px), unused
    const MAXQ = 900; // quads: wick + body + volume bar per candle
    const MAXN = 292; // most candles across (any screen)
    // volume bars along the bottom (as on a trading platform): bigger on crash candles and long ranges, translucent
    const VOL_H = 0.075, VOL_A = 0.22; // tallest bar: share of the chart's height; opacity
    const volOf = (cd, i) => {
        let h = Math.imul((i ^ 0x9e3779b9) >>> 0, 2654435761) >>> 0;
        h ^= h >>> 15; // fixed per candle (no flicker)
        return Math.min(1, 0.12 + Math.abs(cd.c - cd.o) * 0.2 + (cd.h - cd.l) * 0.06 + ((h % 1000) / 1000) * 0.25);
    };
    const GROUP = [['rally', 0.155], ['crash', 0.06], ['recovery', 0.16]];
    const CRASH_SPEED = 1.6;
    const MIN_LEN = { rally: 3, crash: 2, recovery: 3 };
    const CRASH_GIVEBACK = [0.5, 0.68];
    const GREEN_RUN_MAX = 6;
    function layout(n, rnd) {
        const fin = Math.max(4, Math.round(0.17 * n));
        const room = n - fin;
        // how many rally / crash / recovery groups: two crashes need room; wide charts vary it per build
        let groups = room >= 22 ? 2 : 1;
        if (room >= 44) {
            const r = rnd();
            groups = r < 0.15 ? 1 : r < 0.8 ? 2 : 3;
        }
        const segs = [];
        for (let i = 0; i < groups; i++)
            segs.push(...GROUP);
        const want = segs.map(([, f]) => f * (0.7 + 0.6 * rnd()));
        const total = want.reduce((a, b) => a + b, 0);
        const lens = segs.map(([kind], i) => Math.max(MIN_LEN[kind], Math.round(want[i] / total * room)));
        // fit exactly into the room: trim or grow the recoveries and rallies (never the crashes below their minimum)
        let diff = room - lens.reduce((a, b) => a + b, 0);
        for (let guard = 0; diff !== 0 && guard < 200; guard++) {
            const i = guard % lens.length, kind = segs[i][0];
            if (kind === 'crash')
                continue;
            if (diff > 0) {
                lens[i]++;
                diff--;
            }
            else if (lens[i] > MIN_LEN[kind]) {
                lens[i]--;
                diff++;
            }
        }
        const out = [];
        segs.forEach(([kind], i) => { for (let j = 0; j < lens[i]; j++)
            out.push(kind); });
        while (out.length > n - fin)
            out.pop(); // very small n: the room was too small
        while (out.length < n)
            out.push('rally');
        return out;
    }
    function market(seed, n) {
        let s = seed >>> 0;
        const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2831853 * rnd()); // 1 - rnd() is in (0, 1]
        const regime = layout(n, rnd);
        const finalStart = regime.lastIndexOf('crash') >= 0 ? regime.indexOf('rally', regime.lastIndexOf('crash')) : 0;
        const out = [];
        let p = 0, lastLow = 0, planned = [], at = 0, greenRun = 0, rallyStep = 1;
        const segLen = (k) => { let len = 0; while (k + len < n && regime[k + len] === regime[k])
            len++; return len; };
        for (let k = 0; k < n; k++) {
            const kind = regime[k], o = p;
            if (k === 0 || regime[k - 1] !== kind) {
                // plan the whole segment when it starts
                const len = segLen(k);
                at = k;
                if (kind === 'crash') {
                    const room = p - lastLow;
                    let drop = Math.max(2.5, room * (CRASH_GIVEBACK[0] + (CRASH_GIVEBACK[1] - CRASH_GIVEBACK[0]) * rnd()));
                    drop = Math.max(drop, CRASH_SPEED * rallyStep * len); // steeper than the rally before it
                    drop = Math.min(drop, Math.max(0.8, room * 0.85)); // never below the previous low
                    const w = Array.from({ length: len }, (_, i) => 0.7 + Math.sin(Math.PI * (i + 0.5) / len) + 0.3 * rnd());
                    if (len >= 5)
                        w[1 + Math.floor(rnd() * (len - 3))] = -0.3; // a dead-cat bounce
                    const sum = w.reduce((x, y) => x + y, 0);
                    planned = w.map((x) => -drop * x / sum);
                }
                else if (kind === 'recovery') {
                    // slow and choppy: about 40% red candles, small bodies, drifting up (net forced upward below)
                    const gain = len * (0.3 + 0.15 * rnd());
                    planned = Array.from({ length: len }, () => gain / len + (rnd() < 0.55 ? 1 : -1) * (0.3 + 0.45 * rnd()));
                    const net = planned.reduce((a, b) => a + b, 0);
                    if (net < gain * 0.6)
                        planned = planned.map((x) => x + (gain * 0.6 - net) / len); // always nets upward
                }
                else {
                    planned = Array.from({ length: len }, (_, i) => {
                        const edge = k + i < 2 || k + i >= n - 2; // first/last two candles: no pullback
                        if (!edge && rnd() < 0.18)
                            return -(0.3 + 0.4 * rnd()); // pullback
                        if (rnd() < 0.08)
                            return 0.08 + 0.15 * rnd(); // the odd doji / inside bar
                        return 0.85 + 1.0 * rnd() + gauss() * 0.15;
                    });
                    if (k > 0 && regime[k - 1] === 'recovery') { // ease in from the slow recovery
                        planned = planned.map((x, i) => (x > 0 && i < 2 ? x * (i === 0 ? 0.55 : 0.8) : x));
                    }
                    if (k === finalStart) {
                        // the final rally: no pullbacks when short, and it must end above every earlier high (top right)
                        if (len <= 5)
                            planned = planned.map((x) => Math.abs(x));
                        const hiSoFar = out.length ? Math.max(...out.map((d) => d.h)) : 0, loSoFar = out.length ? Math.min(...out.map((d) => d.l)) : 0;
                        const need = hiSoFar - p + 0.08 * Math.max(1, hiSoFar - loSoFar);
                        const up = planned.filter((x) => x > 0).reduce((a, b) => a + b, 0), down = planned.filter((x) => x < 0).reduce((a, b) => a + b, 0);
                        if (up + down < need && up > 0)
                            planned = planned.map((x) => (x > 0 ? x * (need - down) / up : x));
                    }
                    const ups = planned.filter((x) => x > 0.15);
                    rallyStep = ups.length ? ups.reduce((a, b) => a + b, 0) / ups.length : rallyStep;
                }
            }
            let step = planned[k - at];
            // real markets do not print 10+ green candles in a row: after GREEN_RUN_MAX greens (near-flat dojis do not break
            // the run), a small red candle (not in the last two candles; the final high is guaranteed below)
            if (kind !== 'crash' && step > 0.15 && greenRun >= GREEN_RUN_MAX && k >= 2 && k < n - 2)
                step = -(0.25 + 0.35 * rnd());
            greenRun = step > 0.15 ? greenRun + 1 : step < -0.15 ? 0 : greenRun;
            let wickUp, wickDown;
            if (kind === 'crash') {
                wickUp = 0.15 + Math.abs(gauss()) * 0.3;
                wickDown = 0.4 + Math.abs(gauss()) * Math.abs(step) * 0.45;
            }
            else if (kind === 'rally') {
                wickUp = 0.2 + Math.abs(gauss()) * 0.45;
                wickDown = 0.2 + Math.abs(gauss()) * 0.4;
            }
            else {
                wickUp = 0.12 + Math.abs(gauss()) * 0.3;
                wickDown = 0.12 + Math.abs(gauss()) * 0.3;
            }
            const c = o + step;
            let l = Math.min(o, c) - wickDown;
            if (k >= 3)
                l = Math.max(l, Math.min(out[0].l, Math.min(o, c))); // no wick below the start (bottom-left corner)
            out.push({ o, c, h: Math.max(o, c) + wickUp, l });
            p = c;
            if (kind === 'crash' && (k + 1 >= n || regime[k + 1] !== 'crash'))
                lastLow = Math.min(...out.slice(at).map((d) => d.c));
        }
        // safety: the last candle holds the chart's high (top right)
        const last = out[n - 1], prevHigh = Math.max(...out.slice(0, -1).map((d) => d.h));
        if (n > 1 && last.h <= prevHigh) {
            const lift = prevHigh - last.h + 0.3;
            last.c += lift;
            last.h += lift;
        }
        return out;
    }
    function continuation(seed, lo, hi, start) {
        let s = seed >>> 0;
        const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2831853 * rnd());
        const R = Math.max(4, hi - lo), level = (f) => lo + R * f;
        // narrow charts have a smaller range (phones: ~10-16 units against ~18-30 on desktop): shorter recoveries and dips,
        // and rally tops kept a wick's length under the top, so nothing runs flat along the floor or the ceiling
        const k = Math.max(0.35, Math.min(1, R / 24)), maxTop = 1 - Math.max(0.03, 1.6 / R);
        let p = start, greenRun = 0, redRun = 0, rallyStep = 1.3, next = rnd() < 0.3 ? 'range' : 'crash', secondLeg = false;
        const queue = [];
        const sum = (a) => a.reduce((x, y) => x + y, 0);
        const plan = () => {
            if (next === 'range' && p > level(maxTop) - 0.5)
                next = 'crash'; // no room to chop sideways at the very top
            if (next === 'range') {
                // a top that chops sideways for a few candles before it turns (small mixed candles, no drift)
                const len = Math.max(3, Math.round((3 + rnd() * 4) * k));
                let drift = 0;
                for (let i = 0; i < len; i++) {
                    const x = (rnd() < 0.5 ? 1 : -1) * (0.15 + 0.4 * rnd()) - drift * 0.6;
                    drift += x;
                    queue.push(['range', x]);
                }
                next = 'crash';
            }
            else if (next === 'crash') {
                const drop = Math.max(0.5, p - level(0.15 + 0.27 * rnd()));
                if (rnd() < 0.62) {
                    // a sharp sell-off: short and steep, at least CRASH_SPEED x the rally before it: the biggest (red) candles,
                    // one dead-cat bounce if long
                    const len = Math.max(R < 16 ? 2 : 3, Math.min(8, Math.round(drop / Math.max(2.6 + rnd(), CRASH_SPEED * rallyStep))));
                    const w = Array.from({ length: len }, (_, i) => 0.7 + Math.sin(Math.PI * (i + 0.5) / len) + 0.3 * rnd());
                    if (len >= 5)
                        w[1 + Math.floor(rnd() * (len - 3))] = -0.3;
                    const total = sum(w);
                    w.forEach((x) => queue.push(['crash', -drop * x / total]));
                }
                else {
                    // a slower slide: more, medium red candles stepping down, with small green bounces (at least one when long).
                    // The bounces have their own small size and the red candles share the drop plus the bounces, so no step can
                    // blow up (first and last candle are always red).
                    const len = Math.max(4, Math.min(12, Math.round(drop / (1.2 + 0.6 * rnd()))));
                    const bounce = Array.from({ length: len }, (_, i) => (i > 0 && i < len - 1 && rnd() < 0.3 ? 0.3 + 0.3 * rnd() : 0));
                    if (len >= 6 && !bounce.some((x) => x > 0))
                        bounce[2 + Math.floor(rnd() * (len - 4))] = 0.3 + 0.3 * rnd();
                    const w = bounce.map((x) => (x > 0 ? 0 : 0.7 + 0.6 * rnd())), wt = sum(w), down = drop + sum(bounce);
                    w.forEach((x, i) => queue.push(['slide', bounce[i] > 0 ? bounce[i] : -down * x / wt]));
                }
                next = 'recovery';
            }
            else if (next === 'recovery') {
                // slow and choppy, about 40% red candles, always netting upward (as in the build)
                const len = Math.max(3, Math.round((6 + rnd() * 7) * k)), gain = Math.min(len * (0.3 + 0.15 * rnd()), R * (0.12 + 0.1 * rnd()));
                // drawn again (not shifted, which would turn its red candles into tiny green ones) until it nets 60-160% of
                // the planned gain; the shift is only a fallback
                let steps = [];
                for (let tries = 0; tries < 20; tries++) {
                    steps = Array.from({ length: len }, () => gain / len + (rnd() < 0.55 ? 1 : -1) * (0.3 + 0.45 * rnd()));
                    if (sum(steps) >= gain * 0.6 && sum(steps) <= gain * 1.6)
                        break;
                }
                const fix = Math.max(0, gain * 0.6 - sum(steps)) / len;
                steps.forEach((x) => queue.push(['recovery', x + fix]));
                next = 'rally';
            }
            else if (next === 'dip') {
                // a shallow pause in the rally: a few small red candles
                const len = Math.max(2, Math.round((2 + rnd() * 3) * k));
                for (let i = 0; i < len; i++)
                    queue.push(['dip', -(0.35 + 0.45 * rnd())]);
                next = 'rally';
                secondLeg = true;
            }
            else {
                // how strong this rally is: a gentle grind (small candles, more pullbacks), normal, or a strong run (big green
                // candles, few pullbacks)
                const r = rnd(), strength = r < 0.25 ? 0.7 + 0.15 * rnd() : r < 0.72 ? 0.95 + 0.15 * rnd() : 1.45 + 0.4 * rnd();
                const pull = strength < 0.9 ? 0.24 : strength > 1.3 ? 0.1 : 0.18;
                const target = level(Math.min(maxTop, secondLeg ? 0.86 + 0.11 * rnd() : 0.62 + 0.34 * rnd()));
                const gain = Math.max(0.5, Math.min(level(maxTop) - p, Math.max(target - p, 0.15 * R)));
                const len = Math.max(4, Math.min(30, Math.round(gain / strength)));
                const body = (i) => Math.max(0.3, 0.85 + 1.0 * rnd() + gauss() * 0.15) * (secondLeg ? 1 : i === 0 ? 0.55 : i === 1 ? 0.8 : 1);
                let steps = Array.from({ length: len }, (_, i) => {
                    if (i > 1 && i < len - 1 && rnd() < pull)
                        return -(0.3 + 0.4 * rnd()); // pullback
                    if (rnd() < 0.08)
                        return 0.08 + 0.15 * rnd(); // the odd doji / inside bar
                    return body(i);
                });
                // rare draw of almost only dojis and pullbacks: its few green candles would be stretched huge, so plain candles
                if (sum(steps.filter((x) => x > 0)) < 0.45 * len)
                    steps = steps.map((_, i) => body(i));
                const up = sum(steps.filter((x) => x > 0)), down = sum(steps.filter((x) => x < 0));
                const scaled = steps.map((x) => (x > 0 ? x * (gain - down) / up : x));
                const ups = scaled.filter((x) => x > 0.15);
                if (ups.length)
                    rallyStep = sum(ups) / ups.length;
                scaled.forEach((x) => queue.push(['rally', x]));
                const top = p + gain;
                next = !secondLeg && top < level(0.8) && rnd() < 0.55 ? 'dip' : rnd() < 0.3 ? 'range' : 'crash';
                secondLeg = false;
            }
        };
        return () => {
            if (!queue.length)
                plan();
            const [kind, planned] = queue.shift();
            let step = planned;
            // as in the build: no more than GREEN_RUN_MAX green candles in a row, and outside a sharp sell-off no more than
            // GREEN_RUN_MAX red ones either (a small bounce): the market keeps fluctuating
            if (kind !== 'crash' && step > 0.15 && greenRun >= GREEN_RUN_MAX)
                step = -(0.25 + 0.35 * rnd());
            else if (kind !== 'crash' && step < -0.15 && redRun >= GREEN_RUN_MAX)
                step = 0.2 + 0.3 * rnd();
            greenRun = step > 0.15 ? greenRun + 1 : step < -0.15 ? 0 : greenRun;
            redRun = step < -0.15 ? redRun + 1 : step > 0.15 ? 0 : redRun;
            const o = p, c = Math.min(hi - 0.01 * R, Math.max(lo + 0.02 * R, o + step));
            let wu, wd;
            if (kind === 'crash') {
                wu = 0.15 + Math.abs(gauss()) * 0.3;
                wd = 0.4 + Math.abs(gauss()) * Math.abs(c - o) * 0.45;
            }
            else if (kind === 'rally') {
                wu = 0.2 + Math.abs(gauss()) * 0.45;
                wd = 0.2 + Math.abs(gauss()) * 0.4;
            }
            else if (kind === 'slide') {
                wu = 0.15 + Math.abs(gauss()) * 0.3;
                wd = 0.25 + Math.abs(gauss()) * 0.4;
            }
            else {
                wu = 0.12 + Math.abs(gauss()) * 0.3;
                wd = 0.12 + Math.abs(gauss()) * 0.3;
            }
            p = c;
            return { o, c, h: Math.min(hi, Math.max(o, c) + wu), l: Math.max(lo, Math.min(o, c) - wd) };
        };
    }
    // ---- three indicator lines (owner's "Three Indicator Lines" video, 2026-11-24): moving averages of the candles ----
    // Real exponential moving averages of the closes, so they behave as on a trading platform: the fast (purple) one hugs
    // the price, the medium (blue) and slow (green) ones lag, flatten in the chop and cross during crashes and rallies.
    // Colours measured from the video. They are drawn over the candles as smooth anti-aliased curves (Catmull-Rom through
    // one point per candle, mitred ribbons with exact edge coverage) plus a faint glow, grow with the build, and their tip
    // follows the forming candle's live price (the moving end in the video). Each has a small value label on the axis.
    // Seeding: as if the chart opened in the middle of an uptrend, the slower averages start a little below the first
    // candle and come up from below (as in the video), instead of all three starting from one point.
    const MAS = [
        { n: 8, col: [0.580, 0.349, 0.675], w: 1.25, label: 'EMA 8' }, // #9459AC
        { n: 21, col: [0.290, 0.439, 0.729], w: 1.25, label: 'EMA 21' }, // #4A70BA
        { n: 44, col: [0.541, 0.690, 0.463], w: 1.25, label: 'EMA 44' }, // #8AB076
    ];
    const MA_TREND = 0.35; // seeding: assumed earlier rise per candle (price units)
    const MA_SUB = 4; // curve points per candle
    const MA_FLOATS = 6; // per vertex: x, y, normal x, normal y, side, unused
    let lp, lbo, lineVerts;
    const LA = {}, LU = {};
    // ema[j][i] belongs to data[i]; emaLast: the value after the newest made candle (also those made but not kept)
    let ema = MAS.map(() => []), emaLast = MAS.map(() => 0);
    const maTrack = (cd) => { for (let j = 0; j < MAS.length; j++)
        emaLast[j] += (cd.c - emaLast[j]) * 2 / (MAS[j].n + 1); };
    const maPush = (cd) => { maTrack(cd); for (let j = 0; j < MAS.length; j++)
        ema[j].push(emaLast[j]); };
    const maSeed = (o) => { emaLast = MAS.map((m) => o - MA_TREND * (m.n - 1) / 2); ema = MAS.map(() => []); };
    let maTags = [];
    const maTagY = MAS.map(() => -1), maTagTxt = MAS.map(() => ''), maTagS = MAS.map(() => -1);
    let qp, ibo, vbo, dyn;
    let verts, dynVerts;
    // data[i] is candle (first + i); feed() makes the next candle once the first build is used up
    let data = [], first = 0, feed = null;
    let lo = 0, hi = 1, dataN = 0, dataStill = false, count = 0, builtK = -1, builtFirst = -1, builtW = 0, builtH = 0;
    let tag = null, tagText = '', tagY = -1, tagA = -1, low = false, still = false;
    // label TEXT changes re-layout the page; positions move every frame, the digits update 10x a second (2026-11-25)
    let labelTextAt = 0, labelTextOk = true;
    // the live dot: a pulsing point where the price line leaves the forming candle (the market is live)
    let liveDot = null, liveX = -1, liveY = -1;
    // the engine's clock starts at 12 s (so the other scenes open mid-motion); this chart counts from its own first
    // frame instead, so every page load starts empty and builds from the bottom-left corner
    let startT = -1;
    // the chart's own clock: real time, except that a short hitch (the page and the F logo loading, ~0.1-0.25 s) only
    // advances it by one frame, so the building chart never jumps several candles at once; a long gap (a hidden tab, a
    // sleeping computer) is caught up in full, so the market still runs in real time
    let clk = 0, lastT = -1;
    const HITCH_MAX = 1, FRAME_MAX = 1 / 30;
    const seedBase = 1572 + Math.floor(Math.random() * 1e6) * 7; // a different first market on every page load
    let motionQuery = null;
    const A = {}, Un = {};
    const put = (v, q, cx, cy, hx, hy, col, a, minH) => {
        const C = [-1, -1, 1, -1, 1, 1, -1, 1];
        for (let k = 0; k < 4; k++) {
            const o = (q * 4 + k) * STRIDE;
            v[o] = C[k * 2];
            v[o + 1] = C[k * 2 + 1];
            v[o + 2] = cx;
            v[o + 3] = cy;
            v[o + 4] = hx;
            v[o + 5] = hy;
            v[o + 6] = col[0];
            v[o + 7] = col[1];
            v[o + 8] = col[2];
            v[o + 9] = a;
            v[o + 10] = minH;
            v[o + 11] = 0;
        }
    };
    // one candle: wick (1.5 px, one line through the body) and body; y in price units (placed) or px (forming), see uScale
    const candleQuads = (v, q, x, cd, Y, dx, a = 1) => {
        const up = cd.c >= cd.o, col = up ? GREEN : RED;
        const top = Y(Math.max(cd.o, cd.c)), bot = Y(Math.min(cd.o, cd.c));
        put(v, q++, x, (Y(cd.h) + Y(cd.l)) / 2, 0.75, Math.abs(Y(cd.l) - Y(cd.h)) / 2, col, a, 1);
        put(v, q++, x, (top + bot) / 2, dx * 0.32, Math.abs(bot - top) / 2, col, a, 1);
        return q;
    };
    // phones and tablets: the hero is taller than the screen, so the chart uses the part visible without scrolling (the
    // screen height when the chart starts, kept so a hiding address bar does not shift it)
    let visHeight = 0;
    const visH = (c) => Math.min(c.h, visHeight || window.innerHeight || c.h);
    const land = (c) => c.w > visH(c);
    const geo = (c) => {
        const narrow = c.w < 1025;
        const dx = Math.max(9, c.w / (narrow ? (c.w >= 600 ? c.w / 20 : 40) : CANDLES_ACROSS));
        // the first build's lowest price sits at y = bottom, its highest at y = top (one fixed scale); the market rises, so
        // the chart runs from the bottom-left corner to the top right. x0: the first candle; the last slot stops before the tag.
        return narrow
            // narrow: the band sits in the part visible without scrolling; landscape (tablets) gets more height, under the stats
            ? { narrow, dx, bottom: visH(c) * 0.965, top: visH(c) * (land(c) ? 0.64 : 0.74), fade: [visH(c) * (land(c) ? 0.56 : 0.66), visH(c) * (land(c) ? 0.61 : 0.71)], edge: 4, tagW: c.quiet ? 0 : 64, x0: dx * 0.7 }
            // desktop (owner): starts low in the bottom-left corner and rises to the top right
            : { narrow, dx, bottom: c.h * 0.93, top: c.h * 0.19, fade: [c.h * 0.10, c.h * 0.17], edge: 4, tagW: c.quiet ? 0 : 76, x0: dx * 0.7 };
    };
    const engineDpr = () => Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5);
    const targetDpr = () => Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5);
    return {
        live: true, // a market never pauses: see Scene
        get scale() { return targetDpr() / engineDpr(); },
        init(c) {
            const gl = c.gl;
            low = c.low;
            motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            still = motionQuery.matches;
            qp = program(gl, `attribute vec2 aCorner; attribute vec2 aCenter; attribute vec2 aHalf; attribute vec3 aCol; attribute vec3 aLook;
uniform vec2 uRes; uniform float uDpr; uniform float uOff; uniform vec2 uY; uniform vec2 uTilt; uniform float uScale;
varying vec2 vP; varying vec2 vHalf; varying vec3 vCol; varying float vA; varying vec2 vS;
void main(){
  float cx = aCenter.x + uOff;
  // price units -> px with the fixed price scale (uY: centre price, px per unit) on the rising trend line
  // (uTilt: y at x = 0, slope); or already px
  float cy = uScale > 0.5 ? (uTilt.x + uTilt.y * cx) - (aCenter.y - uY.x) * uY.y : aCenter.y;
  float hy = uScale > 0.5 ? aHalf.y * uY.y : aHalf.y;
  // snap to the device-pixel grid: whole-pixel size, whole-pixel left/top edge (razor-sharp edges)
  vec2 cd = vec2(cx, cy) * uDpr;
  vec2 sz = max(floor(vec2(aHalf.x, hy) * 2.0 * uDpr + 0.5), vec2(1.0, aLook.y * uDpr));
  vec2 lo = floor(cd - sz * 0.5 + 0.5);
  vec2 c = (lo + sz * 0.5) / uDpr, hs = sz * 0.5 / uDpr;
  vec2 p = aCorner * (hs + vec2(1.5 / uDpr));
  vec2 s = c + p;
  vP = p; vHalf = hs; vCol = aCol; vA = aLook.x; vS = s;
  vec2 px = s * uDpr;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}`, `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uDpr; uniform float uFade; uniform vec2 uTop; uniform float uEdge;
varying vec2 vP; varying vec2 vHalf; varying vec3 vCol; varying float vA; varying vec2 vS;
void main(){
  vec2 d2 = (vHalf - abs(vP)) * uDpr;                       // device pixels inside each edge
  float cov = clamp(d2.x + 0.5, 0.0, 1.0) * clamp(d2.y + 0.5, 0.0, 1.0);   // exact pixel coverage of the rectangle
  float a = cov * vA * uFade * smoothstep(uTop.x, uTop.y, vS.y) * smoothstep(0.0, uEdge, vS.x);
  gl_FragColor = vec4(vCol * a, a);
}`);
            for (const n of ['aCorner', 'aCenter', 'aHalf', 'aCol', 'aLook'])
                A[n] = gl.getAttribLocation(qp, n);
            for (const n of ['uRes', 'uDpr', 'uOff', 'uY', 'uTilt', 'uScale', 'uFade', 'uTop', 'uEdge'])
                Un[n] = U(gl, qp, n);
            const idx = new Uint16Array(MAXQ * 6);
            for (let q = 0; q < MAXQ; q++)
                idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
            ibo = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
            verts = new Float32Array(MAXQ * 4 * STRIDE);
            vbo = gl.createBuffer();
            dynVerts = new Float32Array(8 * 4 * STRIDE);
            dyn = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, dyn);
            gl.bufferData(gl.ARRAY_BUFFER, dynVerts.byteLength, gl.DYNAMIC_DRAW);
            if (!c.quiet && !tag) { // once (init runs again after a lost context)
                const wrap = gl.canvas.parentElement;
                if (wrap) {
                    // the averages' axis labels first, so the live price tag stays on top where they meet
                    maTags = MAS.map((m) => {
                        const d = document.createElement('div');
                        d.className = 'fx-candles-ma';
                        d.style.setProperty('--ma', `rgb(${m.col.map((v) => Math.round(v * 255)).join(' ')})`);
                        d.title = m.label;
                        wrap.appendChild(d);
                        return d;
                    });
                    liveDot = document.createElement('div');
                    liveDot.className = 'fx-candles-live';
                    wrap.appendChild(liveDot);
                    tag = document.createElement('div');
                    tag.className = 'fx-candles-tag';
                    wrap.appendChild(tag);
                }
            }
            // indicator lines: ribbons in CSS px; side -1..1 across the ribbon (exact edge coverage in the fragment shader)
            lp = program(gl, `attribute vec2 aPos; attribute vec2 aNrm; attribute float aSide;
uniform vec2 uRes; uniform float uDpr; uniform float uHalf;
varying float vSide; varying vec2 vS;
void main(){
  vec2 s = aPos + aNrm * aSide * (uHalf + 1.0 / uDpr);
  vSide = aSide; vS = s;
  vec2 px = s * uDpr;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}`, `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uDpr; uniform float uHalf; uniform vec3 uCol; uniform float uA; uniform float uGlow;
uniform float uFade; uniform vec2 uTop; uniform float uEdge; uniform float uTipX;
varying float vSide; varying vec2 vS;
void main(){
  float hw = uHalf * uDpr, d = abs(vSide) * (hw + 1.0);
  // core: exact coverage of a hw-wide line; glow: a soft falloff across the whole (wide) ribbon
  float a = uGlow > 0.5 ? pow(1.0 - abs(vSide), 2.2) : clamp(hw + 0.5 - d, 0.0, 1.0);
  a *= uA * uFade * smoothstep(uTop.x, uTop.y, vS.y) * smoothstep(0.0, uEdge, vS.x) * (1.0 - smoothstep(uTipX - 1.0, uTipX + 0.5, vS.x));
  gl_FragColor = vec4(uCol * a, a);
}`);
            for (const n of ['aPos', 'aNrm', 'aSide'])
                LA[n] = gl.getAttribLocation(lp, n);
            for (const n of ['uRes', 'uDpr', 'uHalf', 'uCol', 'uA', 'uGlow', 'uFade', 'uTop', 'uEdge', 'uTipX'])
                LU[n] = U(gl, lp, n);
            lineVerts = new Float32Array(MAS.length * (MAXQ / 2 + 4) * MA_SUB * 2 * MA_FLOATS);
            lbo = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, lbo);
            gl.bufferData(gl.ARRAY_BUFFER, lineVerts.byteLength, gl.DYNAMIC_DRAW);
            builtK = -1;
            builtFirst = -1; // new (empty) buffers: upload the placed candles again
        },
        draw(c, t) {
            const gl = c.gl, W = c.w, H = c.h, dpr = c.dpr;
            let g = geo(c);
            const dx = g.dx;
            if (motionQuery)
                still = motionQuery.matches; // switched on while the page is open
            // the candles that fit between the bottom-left corner and the tag (the first build fills exactly these slots)
            const N = Math.max(8, Math.min(MAXN, Math.floor((W - g.tagW - dx - g.x0) / dx) + 1));
            const STEP = BUILD_SECONDS / N;
            const dt = lastT < 0 ? 0 : t - lastT;
            lastT = t;
            clk += dt > 0 && dt < HITCH_MAX ? Math.min(dt, FRAME_MAX) : Math.max(0, dt);
            t = clk;
            if (startT < 0)
                startT = t;
            // safety: the engine's clock does not run backwards, but if it ever went back past the kept candles, build again
            const back = !still && dataN > 0 && (t - startT) / STEP < first;
            if (N !== dataN || still !== dataStill || back) {
                // first frame, the width changed the slots, or reduced motion was switched: the first build again (still: shown
                // finished; moving: built from the bottom-left corner)
                startT = t;
                dataN = N;
                dataStill = still;
                first = 0;
                builtK = -1;
                data = market(seedBase, N);
                maSeed(data[0].o);
                data.forEach(maPush);
                visHeight = window.innerHeight || 0;
                g = geo(c);
                lo = Math.min(...data.map((d) => d.l));
                hi = Math.max(...data.map((d) => d.h));
                feed = continuation(seedBase ^ 0x5bd1e995, lo, hi, data[N - 1].c);
            }
            // pos: candles since the start (continuous). The first N build the chart; from the last of them on, the chart
            // scrolls left one slot per candle, so the forming candle always sits in the last slot, before the price tag.
            const pos = still ? N - 1 : (t - startT) / STEP;
            const k = Math.floor(pos), f = still ? 1 : pos - k; // candle k is forming (f: 0..1)
            const shift = still ? 0 : Math.max(0, pos - (N - 1)); // in slots
            const oldest = Math.floor(shift) - 2; // candles further left are off screen
            if (oldest > first + data.length) {
                // a long gap (the computer slept with the page open): the candles that scrolled past unseen are made, so the
                // market stays continuous, but not kept; after a very long one the market simply carries on from the last close
                const gap = oldest - (first + data.length);
                if (gap > 4000)
                    feed = continuation(seedBase + oldest, lo, hi, data[data.length - 1].c);
                else
                    for (let i = 0; i < gap; i++)
                        maTrack(feed()); // the averages still see every candle
                data = [];
                ema = MAS.map(() => []);
                first = oldest;
            }
            while (first + data.length <= k) {
                const cd = feed();
                data.push(cd);
                maPush(cd);
            }
            if (oldest - first > 48) {
                const cut = oldest - first;
                data.splice(0, cut);
                ema.forEach((a) => a.splice(0, cut));
                first = oldest;
            }
            // one fixed price scale: the first build's lowest price at the bottom, its highest at the top
            const ppu = (g.bottom - g.top) / Math.max(1e-6, hi - lo);
            const xAt = (i) => g.x0 + (i - first) * dx; // relative to the oldest kept candle
            const off = -(shift - Math.floor(shift)) * dx - (Math.floor(shift) - first) * dx;
            const volH = g.narrow ? visH(c) : H, volBase = volH * 0.995, volMax = volH * VOL_H * (g.narrow ? 0.6 : 1);
            const volQuad = (v, q, x, cd, i, px, grow = 1) => {
                const hpx = Math.max(1, volMax * volOf(cd, i) * grow), col = cd.c >= cd.o ? GREEN : RED;
                put(v, q, x, px ? volBase - hpx / 2 : lo + (g.bottom - (volBase - hpx / 2)) / ppu, dx * 0.32, px ? hpx / 2 : hpx / 2 / ppu, col, VOL_A, 1);
                return q + 1;
            };
            gl.useProgram(qp);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.uniform2f(Un.uRes, gl.canvas.width, gl.canvas.height);
            gl.uniform1f(Un.uDpr, dpr);
            gl.uniform1f(Un.uFade, Math.min(1, c.intensity));
            gl.uniform2f(Un.uY, lo, ppu);
            gl.uniform2f(Un.uTilt, g.bottom, 0);
            gl.uniform2f(Un.uTop, g.fade[0], g.fade[1]);
            gl.uniform1f(Un.uEdge, g.edge);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            const bind = (b) => {
                gl.bindBuffer(gl.ARRAY_BUFFER, b);
                const S = STRIDE * 4;
                for (const [nm, size, off2] of [['aCorner', 2, 0], ['aCenter', 2, 2], ['aHalf', 2, 4], ['aCol', 3, 6], ['aLook', 3, 9]]) {
                    const loc = A[nm];
                    if (loc < 0)
                        continue;
                    gl.enableVertexAttribArray(loc);
                    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, S, off2 * 4);
                }
            };
            // placed candles (price units; the shader applies the scale), re-uploaded only when a candle is added
            if (builtK !== k || builtFirst !== first || builtW !== W || builtH !== H) {
                let q = 0;
                for (let i = Math.max(first, oldest); i < k; i++) {
                    q = volQuad(verts, q, xAt(i), data[i - first], i, false);
                    q = candleQuads(verts, q, xAt(i), data[i - first], (p) => p, dx);
                }
                count = q;
                builtK = k;
                builtFirst = first;
                builtW = W;
                builtH = H;
                gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
                gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, Math.max(1, q) * 4 * STRIDE), gl.DYNAMIC_DRAW);
            }
            if (count) {
                gl.uniform1f(Un.uOff, off);
                gl.uniform1f(Un.uScale, 1);
                bind(vbo);
                gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);
            }
            // the forming candle: its body grows from the open to the close (easing out), its wicks reach out as it forms
            const fin = data[k - first], xl = xAt(k) + off;
            const e = 1 - Math.pow(1 - f, 3), cur = fin.o + (fin.c - fin.o) * e, reach = Math.min(1, f * 1.3);
            const live = { o: fin.o, c: cur, h: Math.max(fin.o, cur, fin.o + (fin.h - fin.o) * reach), l: Math.min(fin.o, cur, fin.o + (fin.l - fin.o) * reach) };
            const Ypx = (p) => g.bottom - (p - lo) * ppu, headY = Ypx(cur);
            let q = volQuad(dynVerts, 0, xl, live, k, true, Math.min(1, f * 1.6));
            q = candleQuads(dynVerts, q, xl, live, Ypx, dx, Math.min(1, f * 4));
            if (!c.quiet) {
                const lx = xl + dx * 0.6, lw = W - lx; // price line: live candle -> tag
                if (lw > 0)
                    put(dynVerts, q++, lx + lw / 2, headY, lw / 2, 0.5, LINE, 0.42, 1);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, dyn);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynVerts.subarray(0, q * 4 * STRIDE));
            gl.uniform1f(Un.uOff, 0);
            gl.uniform1f(Un.uScale, 0);
            bind(dyn);
            gl.drawElements(gl.TRIANGLES, q * 6, gl.UNSIGNED_SHORT, 0);
            // ---- indicator lines: one point per placed candle (its average after its close), then the live tip, which
            // reaches out toward the forming candle in the first part of its life and carries the average of its live price
            const tipVals = [], tipShown = [];
            const s0 = Math.max(first, oldest);
            const grow = still ? 1 : Math.min(1, f * 2.5);
            const xPrev = k - 1 >= s0 ? xAt(k - 1) + off : xl - dx;
            const tipX = xPrev + (xl - xPrev) * (1 - Math.pow(1 - grow, 2));
            let lv = 0;
            const ranges = [];
            for (let j = 0; j < MAS.length; j++) {
                const prev = k - 1 >= first ? ema[j][k - 1 - first] : emaLast[j];
                const tipV = prev + (cur - prev) * 2 / (MAS[j].n + 1);
                tipVals.push(tipV);
                tipShown.push(prev + (tipV - prev) * grow);
                const P = [];
                for (let i = s0; i < k; i++)
                    P.push(xAt(i) + off, Ypx(ema[j][i - first]));
                P.push(tipX, Ypx(prev + (tipV - prev) * grow));
                const m = P.length / 2;
                if (m < 2) {
                    ranges.push([lv, 0]);
                    continue;
                }
                // Catmull-Rom through the points, MA_SUB samples per candle
                const C = [];
                const px = (i) => P[Math.max(0, Math.min(m - 1, i)) * 2], py = (i) => P[Math.max(0, Math.min(m - 1, i)) * 2 + 1];
                for (let i = 0; i < m - 1; i++) {
                    for (let s = 0; s < MA_SUB; s++) {
                        const u = s / MA_SUB, u2 = u * u, u3 = u2 * u;
                        const b0 = -0.5 * u3 + u2 - 0.5 * u, b1 = 1.5 * u3 - 2.5 * u2 + 1, b2 = -1.5 * u3 + 2 * u2 + 0.5 * u, b3 = 0.5 * u3 - 0.5 * u2;
                        C.push(b0 * px(i - 1) + b1 * px(i) + b2 * px(i + 1) + b3 * px(i + 2), b0 * py(i - 1) + b1 * py(i) + b2 * py(i + 1) + b3 * py(i + 2));
                    }
                }
                C.push(px(m - 1), py(m - 1));
                const cn = C.length / 2, start = lv;
                for (let i = 0; i < cn; i++) {
                    const a = Math.max(0, i - 1), b = Math.min(cn - 1, i + 1);
                    let tx = C[b * 2] - C[a * 2], ty = C[b * 2 + 1] - C[a * 2 + 1];
                    const len = Math.hypot(tx, ty) || 1;
                    tx /= len;
                    ty /= len;
                    for (const side of [-1, 1]) {
                        const o = lv * MA_FLOATS;
                        lineVerts[o] = C[i * 2];
                        lineVerts[o + 1] = C[i * 2 + 1];
                        lineVerts[o + 2] = -ty;
                        lineVerts[o + 3] = tx;
                        lineVerts[o + 4] = side;
                        lineVerts[o + 5] = 0;
                        lv++;
                    }
                }
                ranges.push([start, lv - start]);
            }
            if (lv > 0) {
                gl.useProgram(lp);
                gl.bindBuffer(gl.ARRAY_BUFFER, lbo);
                gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineVerts.subarray(0, lv * MA_FLOATS));
                const S = MA_FLOATS * 4;
                for (const [nm, size, o2] of [['aPos', 2, 0], ['aNrm', 2, 2], ['aSide', 1, 4]]) {
                    const loc = LA[nm];
                    if (loc < 0)
                        continue;
                    gl.enableVertexAttribArray(loc);
                    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, S, o2 * 4);
                }
                gl.uniform2f(LU.uRes, gl.canvas.width, gl.canvas.height);
                gl.uniform1f(LU.uDpr, dpr);
                gl.uniform1f(LU.uFade, Math.min(1, c.intensity));
                gl.uniform2f(LU.uTop, g.fade[0], g.fade[1]);
                gl.uniform1f(LU.uEdge, g.edge);
                gl.uniform1f(LU.uTipX, tipX);
                // slow under fast (as in the video, the purple line on top); glow first (additive), then the crisp cores
                for (const glow of [1, 0]) {
                    gl.blendFunc(gl.ONE, glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
                    gl.uniform1f(LU.uGlow, glow);
                    gl.uniform1f(LU.uHalf, glow ? 4.5 : 1.1);
                    gl.uniform1f(LU.uA, glow ? 0.11 : 0.95);
                    for (let j = MAS.length - 1; j >= 0; j--) {
                        const [st, n] = ranges[j];
                        if (n < 4)
                            continue;
                        gl.uniform3f(LU.uCol, MAS[j].col[0], MAS[j].col[1], MAS[j].col[2]);
                        gl.drawArrays(gl.TRIANGLE_STRIP, st, n);
                    }
                }
                // the candle program's attributes are bound again (by bind()) at the next frame's draws
                for (const nm of ['aPos', 'aNrm', 'aSide'])
                    if (LA[nm] >= 0)
                        gl.disableVertexAttribArray(LA[nm]);
            }
            // the averages' axis labels: at their line's live value, pushed apart (the price tag keeps its place)
            if (maTags.length) {
                const G = g.narrow ? 16 : 18;
                // each label shows its line's value at the line's tip: when a candle opens, the tip starts from the last close's
                // average and grows in, so the value and the label move smoothly (the raw value jumped at every new candle)
                const items = [{ y: Math.round(headY * 2) / 2, fixed: true, j: -1 }, ...tipShown.map((v, j) => ({ y: Ypx(v), fixed: false, j }))];
                for (let pass = 0; pass < 6; pass++) {
                    items.sort((a, b) => a.y - b.y);
                    for (let i = 0; i + 1 < items.length; i++) {
                        const A2 = items[i], B2 = items[i + 1], gap = B2.y - A2.y;
                        if (gap >= G)
                            continue;
                        const need = G - gap;
                        if (A2.fixed)
                            B2.y += need;
                        else if (B2.fixed)
                            A2.y -= need;
                        else {
                            A2.y -= need / 2;
                            B2.y += need / 2;
                        }
                    }
                }
                const show = k >= 1 || still;
                labelTextOk = still || performance.now() - labelTextAt >= 100;
                if (labelTextOk)
                    labelTextAt = performance.now();
                for (const it of items) {
                    if (it.j < 0)
                        continue;
                    // eased toward the pushed-apart place (labels glide when they make room instead of snapping), kept inside the hero
                    const lim = (g.narrow ? visH(c) : H) - 12;
                    const want = Math.max(12, Math.min(lim, it.y));
                    maTagS[it.j] = maTagS[it.j] < 0 || still ? want : maTagS[it.j] + (want - maTagS[it.j]) * 0.5;
                    const el = maTags[it.j], y = Math.round(maTagS[it.j] * 2) / 2;
                    const txt = (PRICE0 + tipShown[it.j] * PRICE_PER_UNIT).toFixed(2);
                    if (txt !== maTagTxt[it.j] && (labelTextOk || !maTagTxt[it.j])) {
                        if (el.firstChild)
                            el.firstChild.nodeValue = txt;
                        else
                            el.textContent = txt;
                        maTagTxt[it.j] = txt;
                    }
                    if (y !== maTagY[it.j]) {
                        el.style.transform = `translate3d(0, ${y}px, 0) translateY(-50%)`;
                        maTagY[it.j] = y;
                    }
                    if (show && el.style.opacity !== '1')
                        el.style.opacity = '1';
                }
            }
            gl.useProgram(qp);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            if (tag) {
                const txt = (PRICE0 + cur * PRICE_PER_UNIT).toFixed(2), y = Math.round(headY * 2) / 2;
                // the text node's value, not textContent: replacing the node every frame is a DOM change that page observers
                // (the animation saver) would see 60 times a second
                if (txt !== tagText && (labelTextOk || !tagText)) {
                    if (tag.firstChild)
                        tag.firstChild.nodeValue = txt;
                    else
                        tag.textContent = txt;
                    tagText = txt;
                }
                if (y !== tagY) {
                    tag.style.transform = `translate3d(0, ${y}px, 0) translateY(-50%)`;
                    tagY = y;
                }
                if (tagA !== 1) {
                    tag.style.opacity = '1';
                    tagA = 1;
                }
            }
            if (liveDot) {
                const x = Math.round((xl + dx * 0.6) * 2) / 2, y = Math.round(headY * 2) / 2;
                if (x !== liveX || y !== liveY) {
                    liveDot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
                    liveX = x;
                    liveY = y;
                }
                if (liveDot.style.opacity !== '1')
                    liveDot.style.opacity = '1';
            }
            gl.blendFunc(gl.ONE, gl.ONE);
        },
    };
}
const SCENES = { chart, silk, liquidity, globe, aurora, grid, candles };
const LOST_MS = 4000; // how long to wait for a lost graphics context
/** Mounts an animated background as the first child of `host`; returns a cleanup function. */
// Edge fade in WebGL (2026-11-25, smoother scrolling). The overlays' top/bottom fades were CSS masks on the whole
// layer. On a canvas that changes every frame, that makes the browser re-mask a section-sized layer every frame — the
// main cause of scroll stutter on the home and market pages (measured: frames over 50 ms 4-17 -> 0-1 without it).
// The engine now multiplies the same vertical fade into the picture (one cheap full-screen pass); the layer's static
// decorations (its background and ::after shade) keep the CSS fade, which is painted only once. Only a single
// vertical linear-gradient with 2-4 stops is taken over; anything else simply stays a CSS mask.
const FADE_VS = 'attribute vec2 aPos; varying float vY; void main(){ vY = 0.5 - aPos.y * 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
const FADE_FS = `precision mediump float; varying float vY; uniform vec4 uPos; uniform vec4 uA;
float seg(float a, float p0, float p1, float a0, float a1){ return vY >= p0 ? mix(a0, a1, clamp((vY - p0) / max(p1 - p0, 1e-5), 0.0, 1.0)) : a; }
void main(){ float a = uA.x; a = seg(a, uPos.x, uPos.y, uA.x, uA.y); a = seg(a, uPos.y, uPos.z, uA.y, uA.z); a = seg(a, uPos.z, uPos.w, uA.z, uA.w);
  gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`;
/** "linear-gradient(180deg, rgb(0, 0, 0) 70%, rgba(0, 0, 0, 0) 100%)" -> stops (0..1 from the top, mask alpha). */
function parseVerticalFade(mask) {
    const g = mask.trim().match(/^linear-gradient\((.*)\)$/);
    if (!g || /\)\s*,\s*[a-z-]+-gradient\(/.test(g[1]))
        return null; // exactly one gradient
    const parts = [];
    let depth = 0, cur = '';
    for (const ch of g[1]) {
        if (ch === '(')
            depth++;
        if (ch === ')')
            depth--;
        if (ch === ',' && depth === 0) {
            parts.push(cur.trim());
            cur = '';
        }
        else
            cur += ch;
    }
    parts.push(cur.trim());
    if (/^(-?[\d.]+(deg|turn|rad|grad)|to\s)/.test(parts[0])) {
        if (!/^(180deg|0\.5turn|to bottom)$/.test(parts[0]))
            return null;
        parts.shift();
    }
    if (parts.length < 2 || parts.length > 4)
        return null;
    const pos = [], alpha = [];
    for (let i = 0; i < parts.length; i++) {
        const m = parts[i].match(/^(.*?)(?:\s+(-?[\d.]+)%)?$/);
        if (!m)
            return null;
        const col = m[1].trim().toLowerCase();
        let a;
        if (col === 'transparent')
            a = 0;
        else if (/^(#000|#000000|black)$/.test(col))
            a = 1;
        else {
            const c = col.match(/^rgba?\(([^)]*)\)$/);
            if (!c)
                return null;
            const n = c[1].split(/[\s,/]+/).filter(Boolean);
            a = n.length >= 4 ? parseFloat(n[3]) * (n[3].endsWith('%') ? 0.01 : 1) : 1;
        }
        const p = m[2] !== undefined ? parseFloat(m[2]) / 100 : i === 0 ? 0 : i === parts.length - 1 ? 1 : NaN;
        if (!isFinite(a) || !isFinite(p))
            return null;
        pos.push(p);
        alpha.push(a);
    }
    return { pos, alpha };
}
function mountFxBackground(host, opts) {
    const wrap = document.createElement('div');
    wrap.className = `fx-bg fx-bg--${opts.scene}${opts.overlay ? ` fx-bg--${opts.overlay}` : ''}`;
    wrap.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    wrap.appendChild(canvas);
    host.classList.add('fx-bg-host');
    const hostPosition = host.style.position; // put back on cleanup
    if (getComputedStyle(host).position === 'static')
        host.style.position = 'relative';
    host.insertBefore(wrap, host.firstChild);
    const undoHost = () => { wrap.remove(); host.classList.remove('fx-bg-host'); host.style.position = hostPosition; };
    const fail = () => { wrap.classList.add('fx-bg--fallback'); };
    const low = (navigator.hardwareConcurrency || 8) <= 4 || window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    // multisampling only where it shows (the chart's fine lines) and the device can afford it
    const gl = canvas.getContext('webgl', { alpha: true, depth: true, antialias: opts.scene === 'chart' && !low, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) {
        fail();
        return undoHost;
    }
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ctx = { gl, w: 1, h: 1, dpr: 1, low, intensity: opts.intensity ?? 1, px: 0, py: 0, quiet: !!opts.quiet, host };
    // opt-in timing for verification: add ?fxbg-debug to the address, read window.__fxBgStats (ms per frame, GPU included)
    let stats = null;
    if (/[?&]fxbg-debug\b/.test(location.search)) {
        stats = { scene: opts.scene, frames: 0, total: 0, avg: 0, max: 0 };
        const w = window;
        (w.__fxBgStats || (w.__fxBgStats = [])).push(stats);
    }
    let scene;
    try {
        scene = SCENES[opts.scene]();
        scene.init(ctx);
        verifyPrograms(gl);
    }
    catch (e) {
        console.warn('[fx-bg]', e);
        fail();
        return undoHost;
    }
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    let raf = 0, visible = false, running = false, dead = false, lost = false, last = 0, paused = 0, hiddenAt = 0;
    // Adapt decorative resolution under load, preserving display-rate motion instead of halving its cadence.
    let emaDt = 1000 / 60, lastRaf = 0, throttled = false;
    const t0 = performance.now();
    let tx = 0, ty = 0;
    const minFrame = 1000 / 60;
    const resize = () => {
        const r = wrap.getBoundingClientRect();
        ctx.w = Math.max(1, r.width);
        ctx.h = Math.max(1, r.height);
        ctx.dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5) * (throttled ? .75 : 1);
        canvas.width = Math.round(ctx.w * ctx.dpr * scene.scale);
        canvas.height = Math.round(ctx.h * ctx.dpr * scene.scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (!running)
            frame(performance.now(), true);
    };
    // edge fade taken over from the CSS mask (see FADE_VS above); set up once the overlay class is on the layer
    let fade = null, fadeProg = null, fadeBuf = null;
    const takeOverFade = () => {
        const cs = getComputedStyle(wrap);
        const mask = (cs.maskImage && cs.maskImage !== 'none' ? cs.maskImage : cs.getPropertyValue('-webkit-mask-image')) || 'none';
        const stops = mask === 'none' ? null : parseVerticalFade(mask);
        if (!stops)
            return;
        fade = stops;
        wrap.style.setProperty('--fx-fade', mask);
        if (cs.backgroundImage && cs.backgroundImage !== 'none')
            wrap.style.setProperty('--fx-bgimg', cs.backgroundImage);
        wrap.classList.add('fx-bg--glfade');
    };
    const applyFade = () => {
        if (!fade)
            return;
        if (!fadeProg) {
            fadeProg = program(gl, FADE_VS, FADE_FS);
            fadeBuf = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
        }
        const depth = gl.isEnabled(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.useProgram(fadeProg);
        attrib(gl, fadeProg, fadeBuf, 'aPos', 2);
        const n = fade.pos.length, pos = [0, 1, 2, 3].map((i) => fade.pos[Math.min(i, n - 1)]), al = [0, 1, 2, 3].map((i) => fade.alpha[Math.min(i, n - 1)]);
        gl.uniform4fv(U(gl, fadeProg, 'uPos'), pos);
        gl.uniform4fv(U(gl, fadeProg, 'uA'), al);
        gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); // premultiplied: every channel x mask alpha
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.blendFunc(gl.ONE, gl.ONE);
        if (depth)
            gl.enable(gl.DEPTH_TEST);
    };
    const render = (time) => {
        ctx.px += (tx - ctx.px) * 0.04;
        ctx.py += (ty - ctx.py) * 0.04;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const dprSave = ctx.dpr;
        ctx.dpr = ctx.dpr * scene.scale; // scenes size points in canvas pixels
        if (stats) {
            const a = performance.now();
            scene.draw(ctx, time);
            applyFade();
            gl.finish();
            const ms = performance.now() - a;
            stats.frames++;
            stats.total += ms;
            stats.max = Math.max(stats.max, ms);
            stats.avg = stats.total / stats.frames;
        }
        else {
            scene.draw(ctx, time);
            applyFade();
        }
        if (!wrap.hasAttribute('data-first-frame'))
            wrap.setAttribute('data-first-frame', '');
        ctx.dpr = dprSave;
    };
    // Between drawn frames the loop SLEEPS on a timer instead of asking for every screen refresh (2026-11-28, owner: "site
    // feels slow and choppy"): each requested animation frame makes the browser run a full rendering pass on the main
    // thread (style, layerize, commit, intersection observers) even when nothing is drawn - measured on a throttled phone,
    // that kept the main thread ~90 % busy on pages with a 30 fps scene. Touch screens draw at 30 fps (as `low` did).
    let sleepT = 0, slept = false;
    const sleep = (ms) => {
        slept = true;
        sleepT = window.setTimeout(() => { sleepT = 0; if (running && !dead && !lost)
            raf = requestAnimationFrame((n) => frame(n)); }, Math.max(1, ms));
    };
    function frame(now, once = false) {
        if (dead || lost)
            return;
        if (!once) {
            // the late-frame detector only uses back-to-back frames (not the gap after a sleep)
            if (lastRaf && !slept)
                emaDt += (Math.min(now - lastRaf, 200) - emaDt) * 0.08;
            lastRaf = now;
            slept = false;
            const previousQuality = throttled;
            if (!throttled && emaDt > 24)
                throttled = true;
            else if (throttled && emaDt < 18)
                throttled = false;
            if (previousQuality !== throttled)
                resize();
        }
        const step = minFrame;
        if (!once && now - last < step - 2) {
            const wait = step - (now - last) - 6; // wake a little early: the next animation frame lands on time
            if (wait > 4)
                sleep(wait);
            else
                raf = requestAnimationFrame((n) => frame(n));
            return;
        }
        if (!once)
            raf = requestAnimationFrame((n) => frame(n));
        last = now;
        // stopped (off screen, tab hidden): the clock stays where it stopped, also for one-off frames such as a resize;
        // a live scene runs on real time instead (it has carried on when it is seen again)
        const time = mql.matches ? 18 : scene.live ? (now - t0) / 1000 + 12 : (now - t0 - paused - (hiddenAt ? now - hiddenAt : 0)) / 1000 + 12;
        render(time);
    }
    const setRunning = (on) => {
        on = on && !mql.matches && !document.hidden && !lost;
        if (on === running)
            return;
        running = on;
        if (on) {
            if (hiddenAt)
                paused += performance.now() - hiddenAt;
            hiddenAt = 0;
            lastRaf = 0;
            raf = requestAnimationFrame((n) => frame(n));
        }
        else {
            cancelAnimationFrame(raf);
            clearTimeout(sleepT);
            sleepT = 0;
            hiddenAt = performance.now();
            frame(performance.now(), true);
        }
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible); }, { rootMargin: '100px' });
    io.observe(wrap);
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const onVis = () => setRunning(visible);
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; };
    // No pointer parallax (owner, 2026-11-25: the background must not move with the mouse). The camera stays centred;
    // set FOLLOW_POINTER to true to bring the old behaviour back.
    const FOLLOW_POINTER = false;
    const pointer = () => {
        if (FOLLOW_POINTER && fine && !mql.matches)
            window.addEventListener('pointermove', onMove, { passive: true });
        else
            window.removeEventListener('pointermove', onMove);
    };
    const onMotion = () => { pointer(); setRunning(visible); frame(performance.now(), true); };
    document.addEventListener('visibilitychange', onVis);
    mql.addEventListener('change', onMotion);
    pointer();
    // A lost graphics context (GPU reset, driver update, waking from sleep, memory pressure): the browser usually gives it
    // back within a moment. Then the scene's GPU resources are made again and it carries on where it was (the scene keeps
    // its own state, so the candle market just continues). Only if it does not come back within LOST_MS: CSS fallback
    // (and if it comes back later still, the background returns).
    let lostTimer = 0;
    canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault(); // asks the browser to restore the context when it can
        if (dead)
            return; // unmounting
        if (running) {
            cancelAnimationFrame(raf);
            hiddenAt = performance.now();
        }
        lost = true;
        running = false;
        clearTimeout(lostTimer);
        lostTimer = window.setTimeout(fail, LOST_MS);
    });
    canvas.addEventListener('webglcontextrestored', () => {
        if (dead)
            return;
        clearTimeout(lostTimer);
        try {
            scene.init(ctx);
            verifyPrograms(gl);
        }
        catch (e) {
            console.warn('[fx-bg]', e);
            dead = true;
            fail();
            return;
        }
        fadeProg = null;
        fadeBuf = null; // the old GPU objects went with the lost context
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        lost = false;
        wrap.classList.remove('fx-bg--fallback');
        resize();
        setRunning(visible);
    });
    const instantReveal = opts.scene === 'candles' || host.hasAttribute('data-fx-scene-required');
    if (opts.overlay || instantReveal) {
        takeOverFade();
        if (instantReveal)
            wrap.classList.add('is-live');
    }
    resize();
    if (!instantReveal)
        requestAnimationFrame(() => { takeOverFade(); wrap.classList.add('is-live'); if (fade && !running)
            frame(performance.now(), true); });
    return () => {
        dead = true;
        clearTimeout(lostTimer);
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        mql.removeEventListener('change', onMotion);
        window.removeEventListener('pointermove', onMove);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        undoHost();
    };
}

// ---- FXLYF background director (same rules as fxlyf-next-source/components/backgrounds/FxBackgrounds.tsx) ----
const RULES = [
 {
  "block": "marketHeroSection",
  "scene": "chart",
  "intensity": 0.9,
  "overlay": "floor",
  "quiet": true
 },
 {
  "block": "accountTypeBanner",
  "scene": "aurora",
  "intensity": 0.9,
  "overlay": "hero",
  "quiet": false
 },
 {
  "block": "contactHero",
  "scene": "globe",
  "intensity": 0.75,
  "overlay": "hero",
  "quiet": false
 },
 {
  "block": "introducingHero",
  "scene": "globe",
  "intensity": null,
  "overlay": "hero",
  "quiet": false
 },
 {
  "block": "blogBanner",
  "scene": "aurora",
  "intensity": 0.8,
  "overlay": "hero",
  "quiet": false
 },
 {
  "block": "detailsHero",
  "scene": "aurora",
  "intensity": 0.6,
  "overlay": "hero",
  "quiet": false
 },
 {
  "block": "oneEcosystem",
  "scene": "aurora",
  "intensity": 0.55,
  "overlay": "band",
  "quiet": false
 },
 {
  "block": "visionSection",
  "scene": "grid",
  "intensity": null,
  "overlay": "band",
  "quiet": false
 }
];
const mounted = new Map();
const hasFiber = (el) => Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
// the deepest last element React rendered (elements a page script appended, e.g. the Blog hero's stats row, have no fiber)
const lastElement = (el) => {
  let x = el;
  for (;;) { let c = x.lastElementChild; while (c && !hasFiber(c)) c = c.previousElementSibling; if (!c) return x; x = c; }
};
// Start-up is spread out (2026-11-26): setting up a WebGL background (context, shader compile, first frame) waits on
// the graphics card; mounting every background of a page in one go made one long main-thread task (Account Types:
// 140 ms on a desktop, measured up to 750 ms with a busy GPU), during which a click or scroll waited. Now: ONE
// background per idle moment, never while the page is being scrolled, the next one at the following idle moment.
// Except the first screen's own background (2026-11-26, see firstScreen below): it is part of the page's first view.
let startedAt = 0, retry = 0, idle = 0, lastScroll = -1e9, farT = 0, farPending = false;
// Only backgrounds near the screen are set up (2026-11-28, Blog: the closing section's grid, ~4 screens down, was set
// up during the hero's entrance - a 160-230 ms main-thread stall that made the hero picture jump). A section further
// than ~1.5 screens away waits until a scroll ends near it (that waiting does not count toward the 15 s limit).
const near = (el) => { const r = el.getBoundingClientRect(), h = innerHeight; return r.top < h * 2.5 && r.bottom > -h * 1.5; };
addEventListener('scroll', () => {
  lastScroll = performance.now();
  if (farPending) { clearTimeout(farT); farT = setTimeout(() => { farPending = false; startedAt = 0; schedule(0); }, 350); }
}, { passive: true });
function schedule(ms) {
  clearTimeout(retry);
  retry = setTimeout(() => { idle = (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(scan, { timeout: 1000 }); }, ms);
}
function candidates() {
  const out = [];
  for (const r of RULES) {
    const suf = '__' + r.block;
    for (const el of document.querySelectorAll('[class*="' + suf + '"]')) {
      if (mounted.has(el) || ![...el.classList].some((c) => c.endsWith(suf)) || el.closest('header, footer, [data-fx-bg-probe]')) continue;
      if (el.parentElement && el.parentElement.closest('.fx-bg-host')) continue;
      out.push([el, r]);
    }
  }
  return out;
}
function mountOne(el, r, now) {
  const stop = mountFxBackground(el, { scene: r.scene, intensity: r.intensity ?? undefined, quiet: r.quiet });
  const w = el.querySelector(':scope > .fx-bg');
  if (w) { w.classList.add('fx-bg--' + r.overlay); if (now) w.classList.add('fx-bg--now', 'is-live'); }
  mounted.set(el, stop);
}
function scan() {
  if (!startedAt) startedAt = performance.now();
  if (performance.now() - lastScroll < 300) { startedAt += 200; schedule(200); return; }   // scrolling: wait, without counting it
  let waiting = false, done = false;
  for (const [host, stop] of mounted) if (!host.isConnected) { stop(); mounted.delete(host); }
  for (const [el, r] of candidates()) {
    if (hiddenHost.has(el)) continue;
    if (!near(el)) { farPending = true; continue; }
    if (done || !hasFiber(el) || (!hasFiber(lastElement(el)) && performance.now() - startedAt < 5000)) { waiting = true; continue; }
    // a layer the page's CSS hides (e.g. Partners, Blog, the picture pages) is not started at all: no WebGL work
    if (layerHidden(el)) { hiddenHost.add(el); continue; }
    mountOne(el, r, false);
    done = true;   // the next background at the next idle moment
  }
  if (waiting && performance.now() - startedAt < 15000) schedule(done ? 0 : 200);
}
// The first screen's own animated background (2026-11-26): mounted as soon as its section belongs to React (hydrated
// on a direct visit; at once after an in-app navigation, from the mutation callback, i.e. before that frame is
// painted), drawn right away and shown without the fade-in, so the page's content and its background appear in the
// same frame (fxlyf-bg-ready waits for it on a direct visit). Not for: a layer the page's CSS hides (its picture is the
// background there), and Home's candle chart (it starts empty and builds up: its first frame is the picture alone).
// React marks a DOM node with its fiber while rendering, before that render is committed (hydration is time-sliced and
// can restart, and would then meet a node it did not expect). React's own "is this fiber mounted" test: a fiber with
// no alternate is still being inserted or hydrated while it or an ancestor carries Placement (2) | Hydrating (4096);
// a committed tree leads up to the HostRoot (tag 3).
function committed(el) {
  const k = Object.keys(el).find((x) => x.startsWith('__reactFiber$')); if (!k) return false;
  let node = el[k];
  if (!node.alternate) { let f = node; while (f) { if (f.flags & 4098) return false; node = f; f = f.return; } }
  else while (node.return) node = node.return;
  return node.tag === 3;
}
const hiddenHost = new WeakSet();   // sections whose layer the page's CSS hides (their picture is the background)
// does the page's CSS hide this section's background layer? (a probe element with the layer's class, removed at once)
function layerHidden(el) {
  const probe = document.createElement('div'); probe.className = 'fx-bg';
  el.insertBefore(probe, el.firstChild); const hidden = getComputedStyle(probe).display === 'none'; probe.remove();
  return hidden;
}
function firstScreen(now) {
  let pending = false, handled = false;
  for (const [el, r] of candidates()) {
    if (r.block === 'herobanner' || hiddenHost.has(el) || el.getBoundingClientRect().top >= innerHeight) continue;
    // (not committed after 3 s: React keeps no such marks in this build - fall back to the fiber marks alone)
    if (!hasFiber(el) || !hasFiber(lastElement(el)) || (!committed(el) && performance.now() < firstUntil - 12000)) { pending = true; continue; }
    const hidden = layerHidden(el);
    handled = true;
    if (hidden) { hiddenHost.add(el); continue; }
    mountOne(el, r, now);
  }
  return { pending, handled };
}
let timer = 0, path = '', firstUntil = 0, pend = false, pollT = 0, navNow = false, navSeen = true;
function early() {   // until the first screen's background is in: at each DOM change, and every 50 ms (15 s at most)
  clearTimeout(pollT); pollT = 0;
  if (!firstUntil) firstUntil = performance.now() + 15000;
  // without the fade only when the page and its scene appear together: in-app navigation (mounted before that frame
  // is painted) or a direct visit whose page is still held hidden by fxlyf-bg-ready until the scene is drawn
  const s = firstScreen(navNow || document.documentElement.classList.contains('fx-bg-wait'));
  if (s.handled) navSeen = true;
  // after an in-app navigation, keep looking until the new page's first screen has been seen: the address can change
  // before the page does (a Back/Forward held by fxlyf-bg-ready until the destination's picture is ready)
  pend = (s.pending || !navSeen) && performance.now() < firstUntil;
  if (pend) pollT = setTimeout(early, 50);
}
const isProbe = (n) => n.nodeType === 1 && (n.hasAttribute('data-fx-bg-probe') || n.classList.contains('fx-bg'));
const start = () => {
  path = location.pathname;
  early();
  new MutationObserver((recs) => {
    // our own probe / layer insertions and fxlyf-bg-ready's invisible copies are not page changes
    if (recs.every((m) => [...m.addedNodes, ...m.removedNodes].every(isProbe))) return;
    if (location.pathname !== path) { path = location.pathname; firstUntil = 0; navNow = true; navSeen = false; early(); }   // in-app navigation
    else if (pend) early();
    clearTimeout(timer); timer = setTimeout(() => { startedAt = 0; schedule(0); }, 150);
  }).observe(document.body, { childList: true, subtree: true });
};
// never touch the page before React has hydrated it (that would be a hydration mismatch): the first screen's
// background as soon as its section is hydrated and committed, the others after the load event at idle moments
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
const later = () => schedule(600);
if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });

// ---- looping animations (fxlyf-next-source/lib/motion/animation-saver.ts) ----
// Keeps the page's looping decorative animations from costing anything when nobody can see them.
// The captured sections run infinite CSS animations (pulsing dots, the hub's glow, flowing dashes) and SVG
// SMIL animations (glowing dots moving along the step arrows and around the hub, each with a blur filter).
// Browsers keep ticking these even far off screen, and the SMIL ones re-lay out and repaint the whole page
// every frame: measured on the home page at rest on the hero, 181 page repaints in 3 s without this, 2 with it.
//   - off screen (with an 80px margin): paused; they resume the moment they come back into view
//   - while scrolling: visible motion keeps its timeline; canvas renderers can lower their draw rate
// Only decorative loops and SVG SMIL are touched; entrances and transitions run as before.
// The legacy float generator uses 100000 repeats, so those must be owned just like infinite loops.
// Also used by the local reference site: scripts/build-fx-bg-local.mjs appends it to fx-bg/fx-bg.js.
const MARGIN = '80px 0px';
const HOLD_MS = 160;
const SMIL = 'animate, animateTransform, animateMotion, set';
// Visibility is checked per GROUP, not per animated element (2026-11-25): the Forex hero alone has ~200 animated SVG
// parts, and one IntersectionObserver target each cost ~1.2 s of main-thread time per 10 s of scrolling on a throttled
// phone. A group is the animated element's section (or header/footer, or an element marked data-fx-anim-group).
const GROUP = 'section, header, footer, [data-fx-anim-group]';
function startAnimationSaver() {
    const svgs = new Set();
    const groups = new Map();
    const known = new WeakSet();
    const visible = new WeakSet();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const win = window;
    let holdT = 0, scanT = 0, startT = 0;
    const runs = (g) => visible.has(g) && !document.hidden && !reduce.matches &&
        !win.__fxNavPaused && !document.documentElement.classList.contains('fx-bg-wait');
    const apply = (g) => {
        if (svgs.has(g)) {
            if (runs(g))
                g.unpauseAnimations();
            else
                g.pauseAnimations();
        }
        const set = groups.get(g);
        if (set)
            for (const a of set) {
                if (a.playState === 'finished' || a.playState === 'idle' || !a.effect?.target?.isConnected) {
                    set.delete(a);
                    known.delete(a);
                    continue;
                }
                if (runs(g)) {
                    if (a.playState !== 'running')
                        a.play();
                }
                else if (a.playState !== 'paused')
                    a.pause();
            }
    };
    const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (e.isIntersecting)
                visible.add(e.target);
            else
                visible.delete(e.target);
            apply(e.target);
        }
    }, { rootMargin: MARGIN });
    const scan = () => {
        for (const svg of document.querySelectorAll('svg')) {
            if (svgs.has(svg) || svg.ownerSVGElement || !svg.querySelector(SMIL))
                continue;
            svgs.add(svg);
            io.observe(svg);
        }
        for (const a of document.getAnimations()) {
            if (known.has(a))
                continue;
            const t = a.effect?.target;
            const iterations = a.effect?.getTiming().iterations ?? 1;
            if (!t || (iterations !== Infinity && iterations < 1000))
                continue;
            known.add(a);
            const g = t.closest(GROUP) || t;
            let set = groups.get(g);
            if (!set) {
                set = new Set();
                groups.set(g, set);
                io.observe(g);
            } // the first callback applies the state
            else if (!runs(g))
                a.pause();
            set.add(a);
        }
        for (const t of [...svgs])
            if (!t.isConnected) {
                svgs.delete(t);
                io.unobserve(t);
            }
        for (const g of [...groups.keys()])
            if (!g.isConnected) {
                groups.delete(g);
                io.unobserve(g);
            }
    };
    const applyAll = () => { for (const t of svgs)
        apply(t); for (const g of groups.keys())
        apply(g); };
    // Inner scroll containers do not change the page's canvas pacing.
    const onScroll = (e) => {
        if (e.target !== document)
            return;
        win.__fxPageScrolling = true;
        clearTimeout(holdT);
        holdT = window.setTimeout(() => { win.__fxPageScrolling = false; }, HOLD_MS);
    };
    // re-scan at most 300 ms after the first change (not after the page has been quiet for 300 ms: something that changes
    // the page every frame, such as a live price tag, would postpone the scan forever)
    const mo = new MutationObserver(() => { if (!scanT)
        scanT = window.setTimeout(() => { scanT = 0; scan(); }, 300); });
    const start = () => {
        scan();
        mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    };
    // Starts at once (2026-11-25, phone scrolling): it used to wait for the load event + 1 s, which on a cold, throttled
    // phone visit is 3-5 s after the first paint. A visitor who scrolls during that time had all ~250 animations of the
    // Forex hero running on the main thread every frame, also with the hero off screen (style + SVG layout + paint per
    // frame, measured in scroll traces). Late stylesheets can start new looping animations without any DOM mutation,
    // so the page is scanned once more 1 s after the load event.
    start();
    const onVisibility = () => applyAll();
    const onReduce = () => { scan(); applyAll(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('fx:navgate', onVisibility);
    reduce.addEventListener('change', onReduce);
    const onLoad = () => { startT = window.setTimeout(scan, 1000); };
    if (document.readyState === 'complete')
        onLoad();
    else
        window.addEventListener('load', onLoad, { once: true });
    return () => {
        clearTimeout(startT);
        clearTimeout(holdT);
        clearTimeout(scanT);
        window.removeEventListener('load', onLoad);
        window.removeEventListener('scroll', onScroll, { capture: true });
        document.removeEventListener('visibilitychange', onVisibility);
        reduce.removeEventListener('change', onReduce);
        window.removeEventListener('fx:navgate', onVisibility);
        mo.disconnect();
        io.disconnect();
        for (const s of svgs)
            s.unpauseAnimations();
        for (const set of groups.values())
            for (const a of set)
                if (a.playState === 'paused')
                    a.play();
        win.__fxPageScrolling = false;
    };
}
if (!window.__fxAnimSaverStarted) { window.__fxAnimSaverStarted = true; startAnimationSaver(); }

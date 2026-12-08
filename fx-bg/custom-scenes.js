export function buildCustomScenes({ QUAD_VS, NOISE, program, buffer, attrib, U }) {
  const mkShader = (fsBody) => () => {
    let p, b;
    return {
      scale: 1,
      init(c) {
        const { gl } = c;
        p = program(gl, QUAD_VS, `precision mediump float;
uniform vec2 uRes; uniform float uTime, uIntensity; uniform vec2 uMouse;
${NOISE}
${fsBody}`);
        b = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
      },
      draw(c, t) {
        const { gl, w, h, px, py, intensity } = c;
        gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(p);
        attrib(gl, p, b, 'aPos', 2);
        gl.uniform2f(U(gl, p, 'uRes'), w, h);
        gl.uniform1f(U(gl, p, 'uTime'), t);
        gl.uniform1f(U(gl, p, 'uIntensity'), intensity);
        gl.uniform2f(U(gl, p, 'uMouse'), px, py);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  };

  // Top-down normalized coords helper injected into each shader: uv.y = 0 at TOP, 1 at BOTTOM
  const COORD = `vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
  vec2 st = vec2(gl_FragCoord.x - 0.5*uRes.x, -(gl_FragCoord.y - 0.5*uRes.y)) / uRes.y;`;

  // 1. /restricted-countries — Hexagonal compliance lattice + crimson/amber radar sweeps
  const geoFencePerimeter = mkShader(`
float hexD(vec2 p){ p = abs(p); return max(p.x*0.866025 + p.y*0.5, p.y); }
vec2 hexUV(vec2 uv){
  vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
  vec2 a = mod(uv, r) - h, b = mod(uv - h, r) - h;
  return dot(a, a) < dot(b, b) ? a : b;
}
void main(){
  ${COORD}
  vec2 hub = vec2(0.46, -0.14) + uMouse*0.03;
  vec2 d = st - hub;
  float r = length(d);
  float ang = atan(d.y, d.x);
  float sweep = pow(max(0.0, cos(ang + uTime*0.42)), 14.0) * smoothstep(0.95, 0.12, r);
  float arc1 = smoothstep(0.008, 0.0, abs(r - 0.24)) * (0.45 + 0.55*step(0.0, sin(ang*6.0 + uTime*0.25)));
  float arc2 = smoothstep(0.009, 0.0, abs(r - 0.42)) * (0.4 + 0.6*step(-0.2, sin(ang*8.0 - uTime*0.18)));
  float arc3 = smoothstep(0.007, 0.0, abs(r - 0.62));
  vec2 hu = hexUV((st - vec2(0.24, -0.10)) * 7.5);
  float hx = smoothstep(0.465, 0.492, hexD(hu)) * exp(-r*1.7);
  float rimL = smoothstep(0.42, 0.0, uv.x) * smoothstep(0.02, 0.0, abs(uv.y - 0.24 - 0.04*sin(uv.x*9.0 + uTime*0.35)));
  float textKeep = mix(0.30, 1.0, smoothstep(0.18, 0.52, length(uv - vec2(0.28, 0.24))));
  vec3 crim = vec3(0.957, 0.247, 0.369);
  vec3 amb  = vec3(0.961, 0.620, 0.043);
  vec3 col = crim * (sweep*0.60 + arc1*0.72 + arc3*0.34 + hx*0.50) + amb * (arc2*0.68 + rimL*0.48 + hx*0.28);
  float a = uIntensity * textKeep * smoothstep(0.98, 0.18, uv.y);
  gl_FragColor = vec4(col * a, a);
}`);

  // 2. Blog 1 (/blog/institutional-trading-strategies-volatile-forex-markets) — Domain-warped fluid cyan/lime caustics
  const causticStream = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.44, abs(uv.x - 0.5))) * smoothstep(0.96, 0.14, uv.y);
  vec2 q = vec2(st.x*2.4, st.y*3.2);
  float n1 = fbm(q + vec2(uTime*0.14, -uTime*0.09) + uMouse*0.18);
  float n2 = fbm(q*1.6 + vec2(n1*2.4 - uTime*0.11, n1*1.8));
  float rib1 = exp(-pow(abs(sin((st.y*4.5 + n2*2.2) * 3.14159)), 0.7) * 5.0);
  float rib2 = exp(-pow(abs(cos((st.x*2.2 + n1*2.0 - uTime*0.08) * 3.14159)), 0.8) * 6.0);
  vec3 cyan = vec3(0.220, 0.741, 0.973);
  vec3 lime = vec3(0.655, 1.000, 0.310);
  vec3 col = cyan * (rib1*0.75 + n2*0.24) + lime * (rib2*0.65);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 3. Blog 2 (/blog/understanding-multi-asset-liquidity-zero-pip-spreads) — Parallel photonic order filaments
  const photonicSpread = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.44, abs(uv.x - 0.5))) * smoothstep(0.95, 0.12, uv.y);
  vec3 col = vec3(0.0);
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    float y0 = 0.09 + fi * 0.048;
    float d = abs(uv.y - y0 - 0.006*sin(uv.x*7.0 + uTime*0.7 + fi));
    float beam = exp(-d * 170.0) * (0.45 + 0.55*sin(uv.x*9.0 - uTime*(1.1 + fi*0.17) + fi*2.1));
    float pkt = exp(-abs(fract(uv.x*1.6 - uTime*(0.22 + fi*0.03) + fi*0.19) - 0.5) * 16.0) * exp(-d * 95.0);
    vec3 c = mix(vec3(0.078, 0.722, 0.651), vec3(0.655, 1.000, 0.310), mod(fi, 2.0));
    col += c * (max(0.0, beam)*0.48 + pkt*0.85);
  }
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 4. Blog 3 (/blog/risk-management-position-sizing-drawdown-control) — Precision tilted gyroscope & equilibrium plane
  const gyroEquilibrium = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.44, abs(uv.x - 0.5))) * smoothstep(0.95, 0.12, uv.y);
  float horizon = exp(-abs(uv.y - 0.28) * 130.0) * 0.7;
  vec2 lP = st - vec2(-0.56, -0.22);
  vec2 rP = st - vec2( 0.56, -0.22);
  float ang1 = uTime*0.22, ang2 = -uTime*0.18;
  mat2 rot1 = mat2(cos(ang1), -sin(ang1), sin(ang1), cos(ang1));
  mat2 rot2 = mat2(cos(ang2), -sin(ang2), sin(ang2), cos(ang2));
  vec2 lp1 = rot1 * lP; float r1 = length(vec2(lp1.x, lp1.y*1.65));
  vec2 rp1 = rot2 * rP; float r2 = length(vec2(rp1.x, rp1.y*1.65));
  float gL = smoothstep(0.008, 0.0, abs(r1 - 0.20)) + smoothstep(0.007, 0.0, abs(length(lP) - 0.25))*0.65;
  float gR = smoothstep(0.008, 0.0, abs(r2 - 0.20)) + smoothstep(0.007, 0.0, abs(length(rP) - 0.25))*0.65;
  vec3 jade = vec3(0.063, 0.725, 0.506);
  vec3 amber = vec3(0.961, 0.620, 0.043);
  vec3 col = jade * (gL*0.85 + horizon*0.55) + amber * (gR*0.85 + horizon*0.45);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 5. Blog 4 (/blog/mt5-vs-ctrader-choosing-trading-terminal) — Dual-spectrum isometric prism blades
  const dualPrismTerminal = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.44, abs(uv.x - 0.5))) * smoothstep(0.95, 0.14, uv.y);
  float side = smoothstep(0.45, 0.55, uv.x);
  vec3 leftCol  = vec3(0.220, 0.741, 0.973);
  vec3 rightCol = vec3(0.655, 1.000, 0.310);
  float tilt = uv.x*2.4 - uv.y*0.65;
  float blades = pow(abs(sin(tilt*11.0 + uTime*0.35)), 8.0) * 0.62 + pow(abs(cos(tilt*5.0 - uTime*0.22)), 6.0)*0.38;
  float glow = exp(-abs(uv.y - 0.27 - 0.03*sin(uv.x*6.0 + uTime*0.5)) * 18.0) * 0.48;
  vec3 col = mix(leftCol, rightCol, side) * (blades + glow);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 6. Blog 5 (/blog/gold-silver-central-bank-accumulation-trends) — Brushed molten gold & silver foil caustics
  const bullionFoilCaustics = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.24, 1.0, smoothstep(0.18, 0.44, abs(uv.x - 0.5))) * smoothstep(0.96, 0.14, uv.y);
  float v1 = fbm(vec2(st.x*3.0 + uTime*0.07, st.y*1.4 - uTime*0.05) + uMouse*0.12);
  float sheenL = pow(max(0.0, sin((st.x*2.8 + st.y*1.2 + v1*2.2)*3.14159)), 6.0);
  float sheenR = pow(max(0.0, cos((st.x*2.8 - st.y*1.1 + v1*2.0)*3.14159)), 6.0);
  vec3 gold   = vec3(0.918, 0.702, 0.031);
  vec3 silver = vec3(0.840, 0.880, 0.940);
  vec3 col = mix(gold, silver, smoothstep(0.45, 0.75, uv.x)) * (sheenL*0.60 + sheenR*0.48 + v1*0.22);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 7. Blog 6 (/blog/algorithmic-execution-api-webhooks-retail-traders) — Orthogonal webhook circuit telemetry pulses
  const webhookNeuralBus = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.45, abs(uv.x - 0.5))) * smoothstep(0.95, 0.14, uv.y);
  vec2 g = uv * vec2(18.0, 10.0);
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = hash(id);
  float traceH = smoothstep(0.06, 0.0, abs(f.y)) * step(0.42, h);
  float traceV = smoothstep(0.06, 0.0, abs(f.x)) * step(0.65, fract(h*7.13));
  float pulse = exp(-abs(fract(uv.x*2.2 - uTime*0.38 + h) - 0.5) * 14.0);
  float node = smoothstep(0.14, 0.05, length(f)) * step(0.72, h);
  vec3 lime = vec3(0.655, 1.000, 0.310);
  vec3 mint = vec3(0.063, 0.725, 0.506);
  vec3 col = mint * (traceH*0.55 + traceV*0.48) + lime * ((traceH + traceV)*pulse*0.95 + node*0.88);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 8. Blog 7 (/blog/mastering-candlestick-confirmation-order-flow) — Volumetric bid/ask order-flow depth waves
  const orderflowDepthRibbons = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.18, 0.46, abs(uv.x - 0.5))) * smoothstep(0.95, 0.12, uv.y);
  float side = smoothstep(0.45, 0.55, uv.x);
  vec3 bid = vec3(0.133, 0.773, 0.369);
  vec3 ask = vec3(0.957, 0.247, 0.369);
  float rows = 0.0;
  for (int i = 0; i < 10; i++){
    float fi = float(i);
    float y = 0.08 + fi * 0.040;
    float w = 0.14 + 0.16*fbm(vec2(fi*1.7, uTime*0.35 + side*3.0));
    float dX = min(uv.x, 1.0 - uv.x);
    float inBar = smoothstep(w + 0.02, w - 0.02, dX);
    float line = exp(-abs(uv.y - y) * 140.0);
    rows += line * inBar * (0.48 + 0.52*sin(uTime*1.1 + fi));
  }
  vec3 col = mix(bid, ask, side) * rows * 0.86;
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  // 9. Blog 8 (/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs) — Acoustic macro interference ripples
  const macroShockwave = mkShader(`
void main(){
  ${COORD}
  float flank = mix(0.22, 1.0, smoothstep(0.20, 0.46, abs(uv.x - 0.5))) * smoothstep(0.95, 0.12, uv.y);
  float dL = length(st - vec2(-0.62, -0.22));
  float dR = length(st - vec2( 0.62, -0.22));
  float wL = pow(max(0.0, sin(dL*34.0 - uTime*1.6)), 10.0) * exp(-dL*2.0);
  float wR = pow(max(0.0, sin(dR*34.0 - uTime*1.6 + 1.5)), 10.0) * exp(-dR*2.0);
  vec3 saph = vec3(0.231, 0.510, 0.965);
  vec3 teal = vec3(0.078, 0.722, 0.651);
  vec3 col = saph * (wL*0.92 + wR*0.28) + teal * (wR*0.92 + wL*0.28);
  float a = flank * uIntensity;
  gl_FragColor = vec4(col * a, a);
}`);

  return {
    geoFencePerimeter,
    causticStream,
    photonicSpread,
    gyroEquilibrium,
    dualPrismTerminal,
    bullionFoilCaustics,
    webhookNeuralBus,
    orderflowDepthRibbons,
    macroShockwave,
  };
}

// 마진이 5종을 그리고 움직이는 엔진. 라이브러리 없이 WebGL2만 쓴다.
//
// 원칙 하나: 모든 함수는 시각 t(초)만 받아 그 순간의 그림을 돌려준다. 이전 프레임을 기억하지 않는다.
// 그래서 아무 시각이나 바로 그릴 수 있고, 프레임을 나눠 여러 개로 뽑아도 결과가 같다.
//
// 밖에서 쓰는 것
//   mgo(색, t, 길, 키, 옵션)  길·시선·표정·그림자를 한 번에. 보통 이것만 쓴다
//   mjn(값들)                  한 마리를 정지 그림으로
//   hop / gaze / mshadow / trap / MC   부품(움직임 / 시선 / 그림자 / 가감속 / 색)
// 값의 뜻과 예시는 같은 폴더의 README.md와 examples.js에 있다.
(() => {
  /* ───────── 1. 작은 계산 도구 ───────── */

  const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const mix = (a, b, p) => a + (b - a) * p;
  const seg = (t, a, b) => cl((t - a) / (b - a)); // t가 a~b 구간의 어디쯤인지 0~1로

  // CSS cubic-bezier와 같은 곡선
  const bezier = (x1, y1, x2, y2) => {
    const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
    const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
    const sx = (u) => ((ax * u + bx) * u + cx) * u;
    const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
    const sy = (u) => ((ay * u + by) * u + cy) * u;
    return (p) => {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      let u = p;
      for (let i = 0; i < 6; i++) {
        const d = dx(u);
        if (Math.abs(d) < 1e-6) break;
        u -= (sx(u) - p) / d;
      }
      return sy(cl(u));
    };
  };
  const easeInOut = bezier(0.65, 0, 0.35, 1);

  const at = (v, t) => (typeof v === "function" ? v(t) : v); // 숫자든 t => 숫자든 받는다
  const fixed = (n) => n.toFixed(2);

  /* ───────── 2. 색 ───────── */

  // deep → mid → glow  안쪽 빛(가장 진한 곳 → 가장 밝은 곳)
  // alt                안쪽에 살짝 섞이는 두 번째 색
  // rim → rim2         겉면 가장자리의 위 → 아래
  // sh                 껍질의 밝은 쪽, 어두운 쪽
  const MC = {
    blue: { deep: "#0A2BE0", mid: "#128DFF", glow: "#7FE3FF", alt: "#5B4DFF", rim: "#9AD4FF", rim2: "#6F9BFF", sh: ["#FDFEFF", "#E6F0FF"], name: "파랑" },
    sky: { deep: "#1B7FEA", mid: "#3CC4FF", glow: "#C4F6FF", alt: "#2F9BE8", rim: "#A9EAFB", rim2: "#74C6F6", sh: ["#FDFEFF", "#E4F7FE"], name: "하늘" },
    mint: { deep: "#0B8C93", mid: "#2FD3A6", glow: "#C6FBDD", alt: "#2B7FC0", rim: "#A6EBD3", rim2: "#6CC8C6", sh: ["#FDFFFE", "#E2F8F0"], name: "민트" },
    lime: { deep: "#93CC12", mid: "#D3F03C", glow: "#FBFFC4", alt: "#54BDF2", rim: "#CDE97C", rim2: "#86CFD8", sh: ["#FFFFFD", "#F4FBE0"], name: "라임" },
    sand: { deep: "#FF7F45", mid: "#FFBE6E", glow: "#FFF3CC", alt: "#86A9FF", rim: "#FADDB8", rim2: "#D9C3DC", sh: ["#FFFFFE", "#FEF4E6"], name: "살구" },
  };

  /* ───────── 3. 젤리 몸: 높이마다 따로 늘어나고 눌린다 ─────────
     젤리 상태 j = { s, sh, fl }
       s(v)   높이 v(0 바닥, 1 꼭대기)에서 세로로 늘어난 정도. 1보다 작으면 눌린 것
       sh(v)  높이 v에서 옆으로 쏠린 양
       fl     바닥에 납작하게 닿은 정도 0~1
     눌린 만큼 옆으로 퍼진다(부피 유지). 아래가 먼저 눌리고 위가 늦게 내려앉게 만들면 무게가 느껴진다. */

  const BODY_H = 1.64; // 셰이더 안에서 몸의 키
  const REST = { s: (v) => mix(0.94, 1.02, v), sh: () => 0, fl: 0.6 }; // 가만히 앉은 모양
  const ROWS = 25, ROW_STEP = 0.1; // 셰이더에 넘기는 높이표의 줄 수와 간격

  // 높이표 만들기: 화면에서의 높이 → [눌리기 전 높이, 폭, 쏠림]
  function heightTable(j, t, wobble) {
    const stretch = (v) => j.s(cl(v)) + wobble * 0.012 * Math.sin(t * 2.5 - v * 1.5);
    const n = 64, rows = [];
    let y = 0;
    for (let i = 0; i <= n; i++) {
      const v = (i / n) * 1.5, q = Math.max(0, 1 - v / 0.34);
      const width = (Math.pow(1 / stretch(v), 0.8) * 2 + Math.pow(1 / stretch(v + 0.14), 0.8) + Math.pow(1 / stretch(v - 0.14), 0.8)) / 4;
      if (i) y += stretch(v - 0.75 / n) * (1.5 / n) * (1 - j.fl * (q * q - 2 * (v / 0.34) * q * (q > 0 ? 1 : 0)));
      rows.push([Math.max(y, i * 1e-4) * BODY_H, v * BODY_H, width, j.sh(cl(v)) * BODY_H]);
    }
    const out = new Float32Array(ROWS * 3);
    let k = 0;
    for (let i = 0; i < ROWS; i++) {
      const Y = i * ROW_STEP;
      while (k < n - 1 && rows[k + 1][0] < Y) k++;
      const a = rows[k], b = rows[k + 1], p = cl((Y - a[0]) / Math.max(1e-5, b[0] - a[0]), 0, 4);
      for (let c = 0; c < 3; c++) out[i * 3 + c] = mix(a[c + 1], b[c + 1], p);
    }
    return out;
  }

  /* ───────── 4. 셰이더: 몸의 모양, 안쪽 빛, 겉면, 눈 ─────────
     ell(타원체 거리)과 smin(매끄러운 합치기)은 iquilezles.org에 공개된 공식, h31은 "Hash without Sine" 방식의 난수다. */

  const FRAGMENT = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uR;                 // 그림 크기(px)
uniform vec3 W[${ROWS}];              // 높이표
uniform float uYaw, uPit, uT;    // 몸을 돌린 각, 고개, 시각
uniform float uEye, uSmile;      // 1 뜬 눈 / 0 감은 눈, 1 웃는 눈
uniform float uGrain, uLum;      // 입자 세기, 안쪽 빛 세기
uniform vec2 uGaze, uLiq;        // 눈동자 위치, 안쪽 빛이 쏠린 양
uniform vec4 uFt;                // 발 [왼발 들기, 왼발 앞뒤, 오른발 들기, 오른발 앞뒤]
uniform float uLs;               // 혹이 달린 쪽(1 왼쪽, -1 오른쪽)
uniform vec3 uLump;              // 혹이 흔들린 양
uniform vec3 cD, cM, cG, cA, cR, cR2, cS, cS2; // deep mid glow alt rim rim2 sh[0] sh[1]

float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k / 6.; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// 화면 속의 점 → 눌리고 돌아가기 전 몸에서의 점
vec3 body(vec3 p) {
  float g = clamp(p.y / ${ROW_STEP}, 0., ${ROWS - 1}. - .001);
  int i = int(g);
  vec3 a = mix(W[i], W[i + 1], g - float(i));
  vec3 q = vec3((p.x - a.z) / a.y, a.x + min(p.y, 0.), p.z / a.y);
  q.xz = rot(-uYaw) * q.xz;
  float b = smoothstep(.15, 1.1, q.y);
  q.yz = rot(uPit * b) * (q.yz - vec2(.7, 0.)) + vec2(.7, 0.);
  return q;
}

// 몸 = 큰 타원체 + 발 둘 + 뒤쪽 혹. 숫자는 [중심], [반지름]
float shape(vec3 q) {
  float d = ell(q - vec3(0., .90, .05), vec3(.91, .735, .79));
  vec2 fa = rot(-uYaw) * vec2(uFt.y, 0.), fb = rot(-uYaw) * vec2(uFt.w, 0.);
  d = smin(d, ell(q - vec3(-.43 + fa.x, .44 + uFt.x, -.02 + fa.y), vec3(.50, .445, .58)), .20);
  d = smin(d, ell(q - vec3(.43 + fb.x, .43 + uFt.z, -.02 + fb.y), vec3(.49, .435, .58)), .20);
  return smin(d, ell(q - vec3(-.47 * uLs, 1.27, -.36) - uLump, vec3(.42, .35, .40)), .26);
}
float map(vec3 p) { return shape(body(p)); }

float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), u = fract(p);
  u = u * u * (3. - 2. * u);
  float a = mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), u.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), u.x), u.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), u.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), u.x), u.y),
    u.z);
  return a;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uR * 3.2 + vec2(-1.6, -.4);
  O = vec4(0);

  // 카메라: 살짝 위에서 내려다본다(cp 라디안)
  float cp = .13;
  vec3 up = vec3(0, cos(cp), -sin(cp)), fw = vec3(0, -sin(cp), -cos(cp));
  vec3 P0 = vec3(uv.x, 0, 0) + up * uv.y;
  vec3 rd = normalize(fw + vec3(uv.x * .07, 0, 0) + up * (uv.y - .8) * .07), ro = P0 - rd * 3.;

  // 겉면 찾기. 스쳐 지나간 픽셀은 가장 가까웠던 거리로 가장자리를 부드럽게 한다
  float t = 1.3, d = 0., md = 9., mt = 0., cov = 1., pw = 3.9 / uR.x;
  bool hit = false;
  for (int i = 0; i < 110; i++) {
    d = map(ro + rd * t);
    if (d < md) { md = d; mt = t; }
    if (d < .0016) { hit = true; break; }
    t += d * .5;
    if (t > 5.) break;
  }
  if (!hit) { if (md > pw) return; t = mt; cov = 1. - md / pw; }
  vec3 p = ro + rd * t;
  vec2 e = vec2(.004, 0);
  vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))), q = body(p);
  float nv = clamp(-dot(n, rd), 0., 1.), fr = pow(1. - nv, 2.1);

  // 안쪽 빛: 굴절된 시선을 따라 몸속을 18번 지나며 빛 덩어리 다섯(c0~c4)을 모은다.
  // 물체를 넣은 것이 아니라 경계가 없는 빛이다. uLiq만큼 함께 쏠린다
  vec3 rr = refract(rd, n, 1. / 1.18), lq = vec3(uLiq, 0);
  lq.xz = rot(-uYaw) * lq.xz;
  vec3 c0 = vec3(-.20 + .05 * sin(uT * 1.3), .70, .02) + lq,
       c1 = vec3(.10, .82, .08 + .05 * cos(uT * 1.1)) + lq * .62,
       c2 = vec3(.34 + .06 * sin(uT * .9), 1.04, .22) + lq * .35,
       c3 = vec3(-.58, .36, -.05) + lq * .3,
       c4 = c0 + vec3(.27, .17, .12) + lq * .15;
  vec4 I = vec4(0);
  float th = 0., I4 = 0.;
  for (int i = 0; i < 18; i++) {
    vec3 s = p + rr * (float(i) + .5) * .11;
    float in0 = smoothstep(.03, -.07, map(s));
    if (i == 0) in0 = 1.;
    vec3 b = body(s),
         a0 = (b - c0) / vec3(.60, .50, .60),
         a1 = (b - c1) / vec3(.84, .64, .80),
         a2 = (b - c2) / vec3(.46, .37, .46),
         a3 = (b - c3) / vec3(.56, .44, .56),
         a4 = (b - c4) / vec3(.44, .36, .44);
    I4 += exp(-dot(a4, a4) * 1.5) * .11 * in0;
    I += vec4(exp(-dot(a0, a0) * 1.6), exp(-dot(a1, a1) * 1.5), exp(-dot(a2, a2) * 1.5), exp(-dot(a3, a3) * 1.4)) * .11 * in0;
    th += .11 * in0;
  }

  // 껍질 바탕색
  vec3 L1 = normalize(vec3(-.40, .80, .50)), L2 = normalize(vec3(.72, -.28, .52)), U1 = normalize(cross(vec3(0.12, 1, 0), L1)), V1 = cross(L1, U1), rf = reflect(rd, n);
  float wrap = .5 + .5 * dot(n, L1);
  vec3 col = mix(cS2, cS, smoothstep(.15, .95, wrap));
  col = mix(col, mix(cR2, cR, smoothstep(-.35, .6, n.y)), .26 * (1. - exp(-th * .9)));

  // 모은 빛을 색으로
  float w0 = clamp(I.x / .80, 0., 1.), w1 = clamp(I.y / 1.12, 0., 1.), w2 = clamp(I.z / .62, 0., 1.), w3 = clamp(I.w / .74, 0., 1.);
  col = mix(col, cM, w1 * w1 * (3. - 2. * w1) * .50);
  col = mix(col, cA, w3 * w3 * .50);
  col = mix(col, mix(cM, cD, smoothstep(.18, 1., w0)), smoothstep(.0, .92, w0));
  col = mix(col, cG, pow(w2, 1.3) * .85 * (1. - w0 * w0 * .5));

  // 발광: 가운데가 밝고 그 빛이 둘레 젤리로 번진다(더하기 혼합)
  float w4 = clamp(I4 / .60, 0., 1.), lu = uLum;
  col = mix(col, mix(cM, cG, .30), w4 * w4 * .52 * lu);
  col = 1. - (1. - col) * (1. - mix(cM, cG, .4) * (w0 * w0 * .16 + w4 * .12) * lu);

  // 겉면: 가장자리 색, 왼쪽 위의 부드러운 창, 아래쪽 되비침
  col = mix(col, mix(cR2, cR, smoothstep(-.45, .55, n.y)), clamp(fr * 1.15, 0., .94));
  col *= mix(.93, 1.03, smoothstep(0., .8, wrap));
  float k1 = dot(rf, L1), bx = length(vec2(dot(rf, U1) / .52, (dot(rf, V1) + .04) / .21));
  col = mix(col, vec3(1), smoothstep(.35, 1., k1) * .42 * (1. - .85 * w0));
  if (k1 > 0.) col = mix(col, vec3(1), (1. - smoothstep(.35, 1.25, bx)) * .80);
  col = mix(col, vec3(1), smoothstep(.72, 1., dot(rf, L2)) * .30 * (1. - w0) * smoothstep(.15, -.5, n.y));
  col = mix(col, vec3(1), smoothstep(.55, .95, fr) * smoothstep(.1, .8, dot(n, normalize(vec3(-.5, .75, -.2)))) * .55);
  col = mix(col, cR2 * .94, .42 * exp(-max(p.y, 0.) * 9.));

  // 고운 입자와 옅은 얼룩. 화면이 아니라 몸에 붙어서 함께 움직인다
  float g = (h31(floor(q * 152.) + 7.) - .5) * 1.05 + (vn(q * 58.) - .5) * .45 + (vn(q * 6.) - .5) * .30, lum = dot(col, vec3(.3, .6, .1));
  col += g * uGrain * mix(1.15, .35, smoothstep(.5, 1., lum));

  // 눈. 뜬 눈(타원)과 감은 눈(휜 선)이 하나의 식이라 중간에 모양이 바뀌는 순간이 없다
  if (q.z > .1) for (int s = 0; s < 2; s++) {
    float sg = s == 0 ? -1. : 1.;
    vec2 E = vec2(sg * .215 + uGaze.x, 1.10 + uGaze.y), a = q.xy - E;
    a.x *= 1. + .06 * sg;
    float op = uEye * (1. - uSmile), cz = 1. - smoothstep(0., .55, op);
    a.y -= cz * mix(-.030 + a.x * a.x * 4.6, .045 - a.x * a.x * 6.2, smoothstep(.25, .75, uSmile));
    vec2 r = vec2(mix(.089, .102, cz), max(.150 * op, .0185)), b = abs(a / r);
    float nn = mix(2., 2.5, cz), m = pow(pow(b.x, nn) + pow(b.y, nn), 1. / nn), in_ = 1. - smoothstep(-.008, .006, (m - 1.) * r.y);
    vec3 ec = mix(vec3(.29, .33, .39), vec3(.025, .03, .045), smoothstep(-.9, .45, a.y / r.y));
    ec = mix(ec, vec3(.06, .075, .10), cz);
    ec = mix(ec, vec3(1), (1. - smoothstep(.7, 1.15, length((a - vec2(-.026, .062 * op)) / vec2(.028, max(.034 * op, .004))))) * .92 * (1. - cz));
    ec = mix(ec, vec3(.75, .82, .9), (1. - smoothstep(.4, 1.2, length((a - vec2(.03, -.075 * op)) / vec2(.035, max(.03 * op, .004))))) * .28 * (1. - cz));
    col = mix(col, ec, in_);
  }
  O = vec4(clamp(col, 0., 1.) * cov, cov);
}`;

  // 화면을 덮는 삼각형 하나
  const VERTEX = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";

  const canvas = document.createElement("canvas");
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  let ready = null;

  function setup() {
    if (ready) return ready;
    const g = canvas.getContext("webgl2", { alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
    if (!g) throw new Error("WebGL2를 쓸 수 없습니다");
    const compile = (type, source) => {
      const s = g.createShader(type);
      g.shaderSource(s, source);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
      return s;
    };
    const program = g.createProgram();
    g.attachShader(program, compile(g.VERTEX_SHADER, VERTEX));
    g.attachShader(program, compile(g.FRAGMENT_SHADER, FRAGMENT));
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(program));
    g.useProgram(program);
    g.bindVertexArray(g.createVertexArray());
    const cache = {};
    return (ready = { g, u: (name) => cache[name] ?? (cache[name] = g.getUniformLocation(program, name)) });
  }

  /* 한 마리를 그려 svg 조각으로 돌려준다.
       c 색 이름 / x 가운데 / y 발이 닿는 높이 / h 키(px)
       j 젤리 상태(hop이 돌려준 값, 없으면 가만히 앉은 모양) / rot 기울기(도)
       yaw 몸을 돌린 각(0 정면, + 오른쪽, 3.14 뒷모습) / pitch 고개(+ 아래)
       gx, gy 눈동자가 몸보다 먼저 가는 양 / lump 혹이 흔들린 양 [x,y,z] / ft 발 [왼발 들기, 앞뒤, 오른발 들기, 앞뒤]
       eye 1 뜸 0 감음(1.25까지 크게) / smile 1 웃는 눈
       liq 안쪽 빛이 쏠린 양 / lum 안쪽 빛 세기 / grain 입자 세기(기본 .05)
       flip 혹을 오른쪽에 / op 투명도 / ss 몇 배로 그릴지(기본 2) / t 시각 */
  function mjn(o) {
    const { g, u } = setup(), c = MC[o.c || "blue"], t = o.t || 0;
    const unit = o.h / BODY_H, box = 3.2 * unit; // 셰이더는 몸보다 넓은 3.2 칸짜리 정사각형을 그린다
    const N = Math.min(1400, Math.ceil((box * (o.ss || 2)) / 8) * 8);
    if (canvas.width !== N) canvas.width = canvas.height = N;
    g.viewport(0, 0, N, N);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.uniform2f(u("uR"), N, N);
    g.uniform3fv(u("W"), heightTable(o.j || REST, t, o.wob ?? 1));
    const numbers = {
      uYaw: o.yaw ?? 0.5, uPit: o.pitch || 0, uT: t,
      uEye: cl(o.eye ?? 1, 0, 1.25), uSmile: cl(o.smile || 0),
      uGrain: o.grain ?? 0.05, uLum: o.lum ?? 1, uLs: o.flip ? -1 : 1,
    };
    for (const [name, v] of Object.entries(numbers)) g.uniform1f(u(name), v);
    g.uniform2f(u("uLiq"), ...(o.liq || [0, -0.1]));
    g.uniform2f(u("uGaze"), cl(o.gx || 0, -0.16, 0.16), cl(o.gy || 0, -0.12, 0.12));
    g.uniform3fv(u("uLump"), o.lump || [0, 0, 0]);
    g.uniform4f(u("uFt"), ...(o.ft || [0, 0, 0, 0]));
    const colors = { cD: c.deep, cM: c.mid, cG: c.glow, cA: c.alt, cR: c.rim, cR2: c.rim2, cS: c.sh[0], cS2: c.sh[1] };
    for (const [name, v] of Object.entries(colors)) g.uniform3fv(u(name), rgb(v));
    // 움직임을 숫자로 재고 싶을 때: window.MJLOG = [] 를 먼저 만들어 두면 그릴 때마다 값이 쌓인다
    if (window.MJLOG)
      MJLOG.push({ c: o.c, x: o.x, y: o.y, h: o.h, yaw: o.yaw ?? 0.5, pitch: o.pitch || 0, gx: o.gx || 0, gy: o.gy || 0, eye: o.eye ?? 1, smile: o.smile || 0, rot: o.rot || 0, lx: (o.lump || [0])[0], ly: (o.lump || [0, 0])[1], qx: (o.liq || [0])[0], qy: (o.liq || [0, 0])[1] });
    g.drawArrays(g.TRIANGLES, 0, 3);
    return `<g transform="translate(${fixed(o.x)} ${fixed(o.y)}) rotate(${fixed(o.rot || 0)} 0 ${fixed(-o.h * 0.45)})" opacity="${(o.op ?? 1).toFixed(3)}"><image href="${canvas.toDataURL("image/png")}" x="${fixed(-box / 2)}" y="${fixed(-box * (2.8 / 3.2))}" width="${fixed(box)}" height="${fixed(box)}"/></g>`;
  }

  /* ───────── 5. 움직임 ─────────
     길 C = [{ t, x, y, … }, …]  발이 닿는 지점을 시간순으로 적는다. 사이는 중력으로 날아간다.
       t      닿는 시각
       x, y   가운데 x와 바닥 y. t => 값 이어도 된다(움직이는 물건 위에 있을 때)
       lv     떠나는 시각. 없으면 닿자마자 되튀고, 크게 주면(99) 계속 머문다
       up     떠날 때 뛰는 높이(px). 없으면 걸리는 시간에서 중력으로 계산 / rise 도착 쪽에서 정할 때
       soft   착지 출렁임 배수 / still 1 앉을 때 눈을 감지 않음 / off 1 화면 밖·물건 뒤라 그림자를 남기지 않음
       walk   [[시작, 끝, 도착 x, 출발 완급, 멈춤 완급], …] 바닥에서 걷기
       dist   t => 바닥이 흐른 거리(배경이 움직일 때 발을 굴린다) / dx  t => x에 더할 값
       slide  1 걷지 않고 미끄러지기 / stride 보폭(키의 배수, 기본 .66) / dir 걷는 방향을 직접 정할 때
       fly    1 날기. x·y 함수를 그대로 따라가며 가는 쪽으로 몸을 눕힌다 / gy 그림자가 지는 바닥 y */

  // 중력(px/s²). 키 260px 기준이고 큰 마진이는 조금 더 빨리 떨어진다. 참고 영상에서 0.29초에 468px 떨어진 값으로 정했다
  const gravity = (H) => 11000 * Math.pow(H / 260, 0.35);
  const HOLD = 0.13; // 되튈 때 바닥에 닿아 있는 시간
  const CROUCH = 0.26; // 뛰기 전에 움츠리는 시간

  // 사다리꼴 속도: 처음 a만큼 빨라지고 끝 b만큼 느려진다. 가운데는 일정한 속도
  const trap = (p, a = 0.2, b = 0.28) => {
    const A = 1 - a / 2 - b / 2;
    return p <= 0 ? 0 : p >= 1 ? 1 : (p < a ? (p * p) / (2 * a) : p < 1 - b ? p - a / 2 : A - ((1 - p) * (1 - p)) / (2 * b)) / A;
  };

  // 바닥에 있을 때의 자리와 지금까지 걸은 거리
  const ground = (c, t) => {
    let x = at(c.x, t), from = x, d = c.dist ? c.dist(t) : 0;
    for (const [a, b, to, sa, sb] of c.walk || []) {
      const q = trap(seg(t, a, b), sa, sb);
      d += Math.abs(to - from) * q;
      x += (to - from) * q;
      from = to;
    }
    return { x: x + (c.dx ? c.dx(t) : 0), y: at(c.y, t), d };
  };

  // 지금 이 순간의 자리·기울기·발·젤리 상태
  function hop(t, C, H, o = {}) {
    const n = C.length, G = gravity(H);
    const leave = (i) => (C[i].fly ? C[i + 1]?.t ?? 1e9 : C[i].lv ?? (i < n - 1 ? C[i].t + HOLD : 1e9));
    const arc = (i) => {
      const a = C[i], b = C[i + 1], lv = leave(i), T = b.t - lv, p = ground(a, lv), q = ground(b, b.t);
      return { lv, T, p, q, hh: a.up ?? b.rise ?? (G * T * T) / 8, vx: (q.x - p.x) / T };
    };
    const landingSpeed = (i) => {
      if (i < 1) return C[0].v0 ?? 2600;
      if (C[i - 1].fly) return 620;
      const q = arc(i - 1);
      return (q.q.y - q.p.y) / q.T + (4 * q.hh) / q.T;
    };
    let i = 0;
    while (i < n - 1 && t >= C[i + 1].t) i++;
    const a = C[i], lv = leave(i), J = o.jelly ?? 1, K = 1 / 24000;
    const airStretch = (vy) => (v) => 1 + cl(Math.abs(vy) * K, 0, 0.16) * (vy > 0 ? 0.45 + 0.95 * v : 1.35 - 0.9 * v);

    // 날기: 속도로 몸을 눕히고, 발을 뒤로 흘리고, 가속 반대쪽으로 쏠린다
    if (a.fly) {
      const P = (s) => [at(a.x, s), at(a.y, s)], e = 0.035, p0 = P(t), pa = P(t - e), pb = P(t + e);
      const vx = (pb[0] - pa[0]) / (2 * e), vy = (pb[1] - pa[1]) / (2 * e), ax = (pb[0] - 2 * p0[0] + pa[0]) / e / e;
      const hx = Math.tanh(vx / (H * 8)), sp = Math.tanh(Math.hypot(vx, vy) / (H * 8)), dr = -0.15 * hx;
      return {
        x: p0[0], y: p0[1], air: 1, i, p: 0, ground: a.gy == null ? p0[1] : at(a.gy, t), vx, vy,
        rot: 24 * hx, ft: [0.05 * sp, dr * 1.15, 0.05 * sp, dr * 0.8],
        j: {
          s: (v) => 1 + 0.075 * sp * (0.6 + 0.8 * v) + 0.014 * Math.sin(t * 5.2 - v * 2.2),
          sh: (v) => -0.1 * Math.tanh(ax / (H * 70)) * v + 0.03 * sp * Math.sin(t * 9 - v * 3.4) * v,
          fl: 0.45 * (1 - sp),
        },
      };
    }

    // 공중: 포물선. 떨어질수록 위가 길어진다
    if (t >= lv && i < n - 1) {
      const q = arc(i), p = (t - lv) / q.T, ta = t - lv, vy = (q.q.y - q.p.y) / q.T - (4 * q.hh * (1 - 2 * p)) / q.T;
      const s0 = airStretch(vy), sk = cl(q.vx * 0.00011, -0.15, 0.15);
      return {
        x: mix(q.p.x, q.q.x, p), y: mix(q.p.y, q.q.y, p) - 4 * q.hh * p * (1 - p), air: 1, i, p,
        ground: a.off ? q.q.y : C[i + 1].off ? q.p.y : mix(q.p.y, q.q.y, p), vx: q.vx, vy,
        rot: cl(q.vx * 0.0035, -6, 6) * Math.sin(Math.PI * p), ft: [0, 0, 0, 0],
        j: {
          s: (v) => s0(v) + J * 0.05 * Math.exp(-5 * ta) * Math.sin((2 * Math.PI * (ta - 0.05 * v)) / 0.3) * (1 - p),
          sh: (v) => -sk * Math.sin(Math.PI * Math.min(p * 1.6, 1) * 0.5) * v,
          fl: 0.7 * Math.exp(-ta / 0.035),
        },
      };
    }

    // 바닥: 착지 출렁임 + 걸음 + 다음에 뛸 준비
    const d = t - a.t, vin = landingSpeed(i);
    const A = J * cl(vin / 2900, 0.25, 1.05) * (a.soft ?? 1) * (i || a.v0 ? 1 : 0);
    const s0 = i || a.v0 ? airStretch(vin) : () => 1;
    const fromFly = i > 0 && C[i - 1].fly, vxIn = i && !fromFly ? arc(i - 1).vx : 0, sk = cl(vxIn * 0.00011, -0.15, 0.15);
    const rebound = a.lv == null && i < n - 1, left = lv - t;
    const jelly = (tau, v) => (tau <= 0 ? s0(v) - 1 : (s0(v) - 1) * Math.exp(-tau / 0.028) - A * 0.37 * Math.exp(-5 * tau) * Math.sin((2 * Math.PI * tau) / 0.37) * (1.12 - 0.3 * v));

    // 걸음: 걸어간 거리로 발이 나간다. 그래서 빨라지면 잦아지고 멈추면 멎는다
    const g = ground(a, t), g1 = ground(a, t - 0.012), g2 = ground(a, t + 0.012);
    const vd = (g2.d - g1.d) / 0.024, vx = (g2.x - g1.x) / 0.024, dir = a.dir || Math.sign(vx) || 1;
    const e0 = a.slide ? 0 : cl(vd / (H * 1.0)), en = e0 * e0 * (3 - 2 * e0);
    const phase = g.d / ((a.stride ?? 0.66) * H), k = Math.floor(phase), fr = phase - k, odd = ((k % 2) + 2) % 2;
    const sw = 0.17 * en, lift = 0.15 * en * Math.sin(Math.PI * fr);
    const front = dir * mix(-sw, sw, fr * fr * (3 - 2 * fr)), back = dir * mix(sw, -sw, fr);
    const acc = (g2.x - 2 * g.x + g1.x) / 0.012 / 0.012;
    const tilt = dir * 0.055 * en - cl((acc / H) * 0.0011, -0.14, 0.14) + (a.slide ? -dir * cl((vd / H) * 0.012, 0, 0.1) : 0);

    const S = (v) => {
      const rest = mix(1, REST.s(v), cl(d / 0.25));
      let s;
      if (rebound) {
        const p = cl((d - 0.018 * v) / HOLD);
        s = 1 + (s0(v) - 1) * Math.pow(1 - p, 3) - A * 0.3 * Math.sin(Math.PI * p) + 0.1 * p * p * p;
      } else {
        s = rest + jelly(d - 0.05 * v, v);
        if (i < n - 1 && left < CROUCH) {
          const q = 1 - left / CROUCH - 0.06 * v;
          s += q <= 0 ? 0 : q < 0.62 ? -0.18 * Math.sin(((Math.PI / 2) * q) / 0.62) : mix(-0.18, 0.12, easeInOut((q - 0.62) / 0.38));
        }
      }
      return cl(s - 0.03 * en * Math.cos(2 * Math.PI * phase), 0.6, 1.4);
    };
    return {
      x: g.x, y: g.y - H * 0.028 * en * Math.sin(Math.PI * fr), air: 0, i, p: 0, ground: g.y, vx, vy: 0,
      rot: 2.6 * en * Math.sin(Math.PI * (phase + 0.5)), ft: odd ? [0, back, lift, front] : [lift, front, 0, back],
      j: {
        s: S,
        sh: (v) => {
          const tau = d - 0.03 * v;
          return -sk * v * Math.exp(-4.4 * Math.max(0, tau)) * Math.cos((2 * Math.PI * Math.max(0, tau)) / 0.4) + tilt * v;
        },
        fl: (fromFly ? mix(0.45, 0.7, cl(d / 0.12)) : 0.7 * cl(d / 0.03)) * (1 - 0.5 * en),
      },
    };
  }

  // 바닥 그림자: 높이 뜰수록 옅고 작다. 회색 한 겹 + 몸 색이 비친 한 겹
  const mshadow = (x, groundY, y, H, o = 1, tint = "#5F9DFF") => {
    const a = cl((groundY - y) / (H * 1.9)), w = H * mix(0.52, 0.24, a);
    if (o * (1 - a) < 0.02) return "";
    return `<ellipse cx="${fixed(x)}" cy="${fixed(groundY + H * 0.01)}" rx="${fixed(w)}" ry="${fixed(H * mix(0.05, 0.028, a))}" fill="rgb(34,66,120)" opacity="${(o * 0.2 * (1 - a)).toFixed(3)}" style="filter:blur(${fixed(H * 0.028)}px)"/><ellipse cx="${fixed(x + w * 0.1)}" cy="${fixed(groundY + H * 0.015)}" rx="${fixed(w * 0.72)}" ry="${fixed(H * mix(0.034, 0.02, a))}" fill="${tint}" opacity="${(o * 0.34 * (1 - a)).toFixed(3)}" style="filter:blur(${fixed(H * 0.022)}px)"/>`;
  };

  /* ───────── 6. 시선 ─────────
     see = [[시각, 대상], …]. 대상은 화면 좌표 [x, y], t => [x, y], "cam"(정면), { a: [yaw, pitch] } 중 하나.
     머리에서 대상까지의 실제 방향을 구하고, 눈동자(빠른 용수철)가 먼저, 몸(느린 용수철)이 뒤따라간다.
     지난 1.3초를 매번 다시 계산하므로 어느 시각에서 그려도 같고, 값이 뚝 끊기는 순간이 없다. */

  const aim = (target, h, D, t) => {
    if (target === "cam") return [0, 0.03];
    const v = at(target, t);
    if (v && v.a) return v.a;
    const dx = v[0] - h.x, dy = v[1] - (h.y - D * 0.62);
    return [cl(Math.atan2(dx, 430), -0.92, 0.92), cl(Math.atan2(dy, 620), -0.34, 0.42)];
  };

  function gaze(t, C, H, o, D) {
    const L = o.see || [[0, "cam"]], n = 78, dt = 1 / 60;
    const bodySpeed = o.wb ?? 8.5, eyeSpeed = 24;
    const goal = (tt) => {
      let g = L[0][1];
      for (const e of L) if (tt >= e[0]) g = e[1];
      const h = hop(tt, C, H, o), a = aim(g, h, D, tt);
      return [a[0], a[1] + (h.air ? cl(h.vy / 9000, -0.16, 0.16) : 0)];
    };
    // 넘치지 않고 따라붙는 용수철(임계 감쇠)
    const spring = (w, y, v, u) => {
      const e = y - u, k = v + w * e, q = Math.exp(-w * dt);
      return [u + (e + k * dt) * q, (v - w * k * dt) * q];
    };
    let u = goal(t - n * dt), B = [[u[0] * 0.82, 0], [u[1] * 0.85, 0]], E = [[u[0], 0], [u[1], 0]];
    for (let i = n - 1; i >= 0; i--) {
      u = goal(t - i * dt);
      B = [spring(bodySpeed, ...B[0], u[0] * 0.82), spring(bodySpeed, ...B[1], u[1] * 0.85)];
      E = [spring(eyeSpeed, ...E[0], u[0]), spring(eyeSpeed, ...E[1], u[1])];
    }
    const s = o.ph || 0, id = o.idle ?? 1;
    return {
      yaw: B[0][0] + id * (0.03 * Math.sin(t * 0.95 + s * 2) + 0.018 * Math.sin(t * 1.63 + s)),
      pitch: B[1][0] + id * 0.016 * Math.sin(t * 1.21 + s * 3),
      gx: cl((E[0][0] - B[0][0]) * 0.17, -0.085, 0.085),
      gy: cl(-(E[1][0] - B[1][0]) * 0.22, -0.05, 0.05),
    };
  }

  /* ───────── 7. 눈꺼풀과 작은 표현 ───────── */

  const random = (i, s) => {
    const x = Math.sin(i * 91.7 + s * 37.3) * 43758.5453;
    return x - Math.floor(x);
  };

  // 깜빡임 한 번: 0.09초에 감고 0.03초 머문 뒤 0.15초에 뜬다(사람도 뜰 때가 더 느리다)
  const blinkAt = (t, L) =>
    L.reduce((e, b) => {
      const d = t - b;
      return Math.min(e, d < -0.09 || d > 0.18 ? 1 : d < 0 ? 1 - easeInOut((d + 0.09) / 0.09) : d < 0.03 ? 0 : easeInOut((d - 0.03) / 0.15));
    }, 1);

  // 깜빡일 시각: 크게 고개를 돌릴 때 한 번, 그 밖에는 약 3.4초에 한 번. 서로 1초 안에 겹치면 뺀다
  const blinkTimes = (C, H, o, D) => {
    const s = o.ph || 0, L = o.see || [], times = [...(o.blink || [])];
    const busy = [...C.filter((c, i) => i && !c.off && !c.still && c.lv != null).map((c) => c.t + 0.1), ...(o.shut || []).flatMap(([a, b]) => [a, b])];
    L.forEach((e, i) => {
      if (!i) return;
      const h = hop(e[0], C, H, o), a = aim(L[i - 1][1], h, D, e[0]), b = aim(e[1], h, D, e[0]);
      if (Math.abs(a[0] - b[0]) > 0.62 && ![...times, ...busy].some((x) => Math.abs(x - e[0]) < 0.7)) times.push(e[0] + 0.05);
    });
    for (let k = -2; k < 9; k++) {
      const b = (k + 0.5) * 3.4 + (random(k, s) - 0.5) * 1.3 + random(9, s) * 2;
      if (![...times, ...busy].some((x) => Math.abs(x - b) < 1)) times.push(b);
    }
    return times;
  };

  // 앉는 순간 눈을 감고 nap초 뒤 천천히 뜬다
  const sitEyes = (t, C, nap) =>
    C.reduce((e, c, i) => {
      if (!i || c.off || c.still || (c.lv == null && i < C.length - 1) || !nap) return e;
      const n = Math.min(nap, ((c.lv ?? 99) - c.t) * 0.45), d = t - c.t;
      return Math.min(e, d < -0.09 ? 1 : d < 0.05 ? 1 - easeInOut((d + 0.09) / 0.14) : d < n ? 0 : easeInOut(seg(d, n, n + 0.28)));
    }, 1);

  // 눈을 감고 있는 구간 [[시작, 끝], …]
  const shutEyes = (t, L) => (L || []).reduce((e, [a, b]) => Math.min(e, 1 - easeInOut(seg(t, a, a + 0.13)) * (1 - easeInOut(seg(t, b, b + 0.26)))), 1);

  // [[시각, 값, 걸리는 시간 .28], …]을 부드럽게 잇는다. 함수를 주면 그대로 쓴다
  const keys = (t, K, v0) => (typeof K === "function" ? K(t) : (K || []).reduce((v, [a, b, d]) => mix(v, b, easeInOut(seg(t, a, a + (d || 0.28)))), v0));

  const nodding = (t, N) => (N || []).reduce((v, a) => v + 0.2 * Math.sin(Math.PI * easeInOut(seg(t, a, a + 0.46))), 0);

  /* ───────── 8. 안쪽 빛의 무게 ─────────
     몸 안에 용수철로 매달린 추로 보고 지난 0.75초를 다시 계산한다.
     가만히 있으면 아래로 가라앉고, 떨어지는 동안은 떠오르고, 닿으면 바닥으로 쏠렸다가 출렁인다. */
  function slosh(t, C, H, o) {
    const n = 45, dt = 1 / 60, w = 2 * Math.PI * 2.3, z = 0.2, G = gravity(H);
    const pos = (tt) => {
      const h = hop(tt, C, H, o);
      return [h.x / H, (h.y - H * 0.45 * h.j.s(0.4)) / H];
    };
    let rx = 0, ry = G / H / (w * w), vx = 0, vy = 0, a = pos(t - (n + 1) * dt), b = pos(t - n * dt);
    for (let i = n - 1; i >= 0; i--) {
      const c = pos(t - i * dt);
      const ax = cl((c[0] - 2 * b[0] + a[0]) / dt / dt, -420, 420), ay = cl((c[1] - 2 * b[1] + a[1]) / dt / dt, -420, 420);
      vx += (-w * w * rx - 2 * z * w * vx - ax) * dt;
      vy += (-w * w * ry - 2 * z * w * vy - ay + G / H) * dt;
      rx += vx * dt;
      ry += vy * dt;
      a = b;
      b = c;
    }
    const soft = (v, m) => m * Math.tanh(v / m);
    return [soft(rx, 0.3), -soft(ry, 0.27)];
  }

  /* ───────── 9. 한 번에 ─────────
     mgo(색, t, 길, 키, 옵션) → [그림자 svg, 몸 svg]. 결과의 .x와 .top(머리 꼭대기 y)으로 물건을 얹거나 붙인다.
       see    무엇을 볼지(6번) / wb 몸이 따라 도는 빠르기(기본 8.5) / idle 가만히 있을 때 흔들림(기본 1)
       eyes   [[시각, 눈 크기], …] / smile [[시각, 0~1], …] / lean [[시각, 앞뒤 기울기], …] / tall [[시각, 키 배수], …]
       shut   [[시작, 끝], …] 눈 감기 / blink [시각, …] / nap 앉은 뒤 눈을 감고 있는 시간(기본 .30, 0이면 감지 않음) / nod [시각, …]
       size   그리는 크기가 길의 키와 다를 때 / op 투명도 / flip 혹을 오른쪽에 / shadow 0이면 그림자 없음
       ph     마리마다 다른 수를 준다. 같으면 깜빡임과 흔들림이 한꺼번에 일어난다 / jelly 출렁임 배수 */
  const mgo = (c, t, C, H, o = {}) => {
    const op = o.op ?? 1, D = o.size ?? H, h = hop(t, C, H, o);
    const out = (shadow, body, top) => Object.assign([shadow, body], { top: top ?? h.y - D, x: h.x, h });
    if (op <= 0.004) return out("", "");

    const q = hop(t - 0.07, C, H, o), s = o.ph || 0; // 혹은 0.07초 늦게 따라온다
    const lump = [
      cl(((q.x - h.x) / H) * 0.32, -0.16, 0.16),
      cl(((q.y - h.y) / H) * -0.3, -0.16, 0.16) + 0.02 * Math.sin(t * 3.1 + s),
      0.02 * Math.sin(t * 2.3 + s * 2),
    ];
    const lean = keys(t, o.lean, 0), tall = keys(t, o.tall, 1) * (1 + 0.008 * Math.sin(t * 2.3 + s)); // 뒤쪽은 숨쉬기
    const s1 = h.j.s, sh0 = h.j.sh;
    h.j.s = (v) => s1(v) * tall;
    h.j.sh = (v) => sh0(v) + lean * v * (0.4 + 0.6 * v);

    const top = h.y - (D * 0.985 * (h.j.s(0.12) + h.j.s(0.37) + h.j.s(0.62) + h.j.s(0.87))) / 4;
    const shadow = o.shadow === 0 ? "" : mshadow(h.x, h.ground, h.y, D, op * (o.shadow ?? 1), MC[c].mid);
    if (h.y < -D * 0.4 || h.x < -D || h.x > 1920 + D) return out(shadow, "", top); // 화면 밖이면 그리지 않는다

    const liq = slosh(t, C, H, o);
    const lum = 1 + 0.1 * Math.sin((t + s) * 2.1) + 0.9 * Math.max(0, Math.hypot(liq[0], liq[1] + 0.13) - 0.06); // 출렁일수록 밝다
    const look = gaze(t, C, H, o, D);
    const eye = Math.min(blinkAt(t, blinkTimes(C, H, o, D)), sitEyes(t, C, o.nap ?? 0.3), shutEyes(t, o.shut)) * keys(t, o.eyes, 1);
    return out(
      shadow,
      mjn({
        c, x: h.x, y: h.y, h: D, j: h.j, rot: h.rot, ft: h.ft, flip: o.flip, t: t + s,
        eye, smile: keys(t, o.smile, 0),
        yaw: look.yaw, pitch: look.pitch + nodding(t, o.nod), gx: look.gx, gy: look.gy,
        lump, op, liq, lum,
      }),
      top,
    );
  };

  Object.assign(window, { MC, mjn, hop, mshadow, blinkAt, mgo, gaze, trap });
})();

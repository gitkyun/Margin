/**
 * 마진이 엔진의 앱용 판. 원본은 docs/design/majini/majini.js(캐릭터 개편안, PR #263)예요.
 *
 * 원본은 영상과 그림을 뽑으려고 한 장마다 toDataURL로 구워 svg에 붙입니다(한 마리 약 9ms).
 * 앱에서는 보이지 않는 WebGL2 캔버스 하나를 모든 자리가 함께 쓰고, 그린 즉시 각 자리의 2D 캔버스로
 * 옮겨 그립니다(drawImage). 브라우저가 한 화면에 열어 주는 WebGL 개수에 제한이 있어서예요.
 *
 * 셰이더 본문(몸 모양, 안쪽 빛, 겉면, 눈)은 원본과 같습니다. 달라진 점은 둘뿐이에요.
 *   1. 그리는 범위를 몸 둘레(uView)로 좁혔어요. 원본은 뛰기·그림자 자리까지 3.2칸을 그립니다.
 *   2. 가장자리를 부드럽게 하는 폭(pw)을 그 범위에 맞춰 계산해요.
 */
import { MAJINI_PALETTES, type MajiniColor } from "./majini-palette";

/* ───────── 작은 계산 도구 ───────── */

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** CSS cubic-bezier와 같은 곡선 */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const ax = 3 * x1 - 3 * x2 + 1,
    bx = 3 * x2 - 6 * x1,
    cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1,
    by = 3 * y2 - 6 * y1,
    cy = 3 * y1;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  return (p: number) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let u = p;
    for (let i = 0; i < 6; i++) {
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= (sx(u) - p) / d;
    }
    return sy(clamp(u));
  };
}
export const easeInOut = bezier(0.65, 0, 0.35, 1);

/* ───────── 젤리 몸 ─────────
   s(v)  높이 v(0 바닥, 1 꼭대기)에서 세로로 늘어난 정도. 1보다 작으면 눌린 것
   sh(v) 높이 v에서 옆으로 쏠린 양 / fl 바닥에 납작하게 닿은 정도 0~1 */
export type Jelly = { s: (v: number) => number; sh: (v: number) => number; fl: number };

const BODY_H = 1.64;
const ROWS = 25;
const ROW_STEP = 0.1;
export const REST: Jelly = { s: (v) => mix(0.94, 1.02, v), sh: () => 0, fl: 0.6 };

/** 높이표: 화면에서의 높이 → [눌리기 전 높이, 폭, 쏠림]. 원본 heightTable과 같아요. */
export function heightTable(j: Jelly, t: number, wobble: number): Float32Array {
  const stretch = (v: number) => j.s(clamp(v)) + wobble * 0.012 * Math.sin(t * 2.5 - v * 1.5);
  const n = 64;
  const rows: number[][] = [];
  let y = 0;
  for (let i = 0; i <= n; i++) {
    const v = (i / n) * 1.5,
      q = Math.max(0, 1 - v / 0.34);
    const width =
      (Math.pow(1 / stretch(v), 0.8) * 2 + Math.pow(1 / stretch(v + 0.14), 0.8) + Math.pow(1 / stretch(v - 0.14), 0.8)) / 4;
    if (i) y += stretch(v - 0.75 / n) * (1.5 / n) * (1 - j.fl * (q * q - 2 * (v / 0.34) * q * (q > 0 ? 1 : 0)));
    rows.push([Math.max(y, i * 1e-4) * BODY_H, v * BODY_H, width, j.sh(clamp(v)) * BODY_H]);
  }
  const out = new Float32Array(ROWS * 3);
  let k = 0;
  for (let i = 0; i < ROWS; i++) {
    const Y = i * ROW_STEP;
    while (k < n - 1 && rows[k + 1][0] < Y) k++;
    const a = rows[k],
      b = rows[k + 1],
      p = clamp((Y - a[0]) / Math.max(1e-5, b[0] - a[0]), 0, 4);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = mix(a[c + 1], b[c + 1], p);
  }
  return out;
}

/* ───────── 셰이더 ─────────
   ell(타원체 거리)과 smin(매끄러운 합치기)은 Inigo Quilez가 iquilezles.org에 공개한 공식(글 목록 페이지의 고지에 따라 MIT),
   h31은 Dave Hoskins의 "Hash without Sine"(MIT, Copyright (c) 2014 David Hoskins)이에요.
   고지는 THIRD_PARTY_NOTICES.md와 public/licenses/Majini-shader-MIT.txt에 있어요. */

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uR;
uniform vec3 uView;
uniform vec3 W[${ROWS}];
uniform float uYaw, uPit, uT;
uniform float uEye, uSmile;
uniform float uGrain, uLum;
uniform vec2 uGaze, uLiq;
uniform vec4 uFt;
uniform float uLs;
uniform vec3 uLump;
uniform vec3 cD, cM, cG, cA, cR, cR2, cS, cS2;

float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k / 6.; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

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
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), u.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), u.x), u.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), u.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), u.x), u.y),
    u.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uR * uView.z + uView.xy;
  O = vec4(0);
  float cp = .13;
  vec3 up = vec3(0, cos(cp), -sin(cp)), fw = vec3(0, -sin(cp), -cos(cp));
  vec3 P0 = vec3(uv.x, 0, 0) + up * uv.y;
  vec3 rd = normalize(fw + vec3(uv.x * .07, 0, 0) + up * (uv.y - .8) * .07), ro = P0 - rd * 3.;

  float t = 1.3, d = 0., md = 9., mt = 0., cov = 1., pw = 1.22 * uView.z / uR.x;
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

  vec3 L1 = normalize(vec3(-.40, .80, .50)), L2 = normalize(vec3(.72, -.28, .52)), U1 = normalize(cross(vec3(0.12, 1, 0), L1)), V1 = cross(L1, U1), rf = reflect(rd, n);
  float wrap = .5 + .5 * dot(n, L1);
  vec3 col = mix(cS2, cS, smoothstep(.15, .95, wrap));
  col = mix(col, mix(cR2, cR, smoothstep(-.35, .6, n.y)), .26 * (1. - exp(-th * .9)));

  float w0 = clamp(I.x / .80, 0., 1.), w1 = clamp(I.y / 1.12, 0., 1.), w2 = clamp(I.z / .62, 0., 1.), w3 = clamp(I.w / .74, 0., 1.);
  col = mix(col, cM, w1 * w1 * (3. - 2. * w1) * .50);
  col = mix(col, cA, w3 * w3 * .50);
  col = mix(col, mix(cM, cD, smoothstep(.18, 1., w0)), smoothstep(.0, .92, w0));
  col = mix(col, cG, pow(w2, 1.3) * .85 * (1. - w0 * w0 * .5));

  float w4 = clamp(I4 / .60, 0., 1.), lu = uLum;
  col = mix(col, mix(cM, cG, .30), w4 * w4 * .52 * lu);
  col = 1. - (1. - col) * (1. - mix(cM, cG, .4) * (w0 * w0 * .16 + w4 * .12) * lu);

  col = mix(col, mix(cR2, cR, smoothstep(-.45, .55, n.y)), clamp(fr * 1.15, 0., .94));
  col *= mix(.93, 1.03, smoothstep(0., .8, wrap));
  float k1 = dot(rf, L1), bx = length(vec2(dot(rf, U1) / .52, (dot(rf, V1) + .04) / .21));
  col = mix(col, vec3(1), smoothstep(.35, 1., k1) * .42 * (1. - .85 * w0));
  if (k1 > 0.) col = mix(col, vec3(1), (1. - smoothstep(.35, 1.25, bx)) * .80);
  col = mix(col, vec3(1), smoothstep(.72, 1., dot(rf, L2)) * .30 * (1. - w0) * smoothstep(.15, -.5, n.y));
  col = mix(col, vec3(1), smoothstep(.55, .95, fr) * smoothstep(.1, .8, dot(n, normalize(vec3(-.5, .75, -.2)))) * .55);
  col = mix(col, cR2 * .94, .42 * exp(-max(p.y, 0.) * 9.));

  float g = (h31(floor(q * 152.) + 7.) - .5) * 1.05 + (vn(q * 58.) - .5) * .45 + (vn(q * 6.) - .5) * .30, lum = dot(col, vec3(.3, .6, .1));
  col += g * uGrain * mix(1.15, .35, smoothstep(.5, 1., lum));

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

const VERTEX =
  "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";

/** 몸 둘레만 그리는 정사각형: 왼쪽 아래 (x, y)에서 한 변 size. 스핀·숨쉬기·눌림까지 들어가게 잡았어요. */
const VIEW = { x: -1.16, y: -0.22, size: 2.32 } as const;

/* ───────── 색 ───────── */

const hexRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** 셰이더 색 8개(deep mid glow alt rim rim2 shell[0] shell[1])를 한 줄로 */
export type PaletteVector = Float32Array;
const paletteCache = new Map<MajiniColor, PaletteVector>();
export function paletteVector(color: MajiniColor): PaletteVector {
  const cached = paletteCache.get(color);
  if (cached) return cached;
  const c = MAJINI_PALETTES[color];
  const v = new Float32Array([c.deep, c.mid, c.glow, c.alt, c.rim, c.rim2, c.shell[0], c.shell[1]].flatMap(hexRgb));
  paletteCache.set(color, v);
  return v;
}
export function mixPalette(a: PaletteVector, b: PaletteVector, p: number, out = new Float32Array(24)): PaletteVector {
  for (let i = 0; i < 24; i++) out[i] = mix(a[i], b[i], p);
  return out;
}

/* ───────── 한 장면 ───────── */

export type MajiniPose = {
  t: number;
  yaw: number;
  pitch: number;
  eye: number;
  smile: number;
  gaze: readonly [number, number];
  liq: readonly [number, number];
  lum: number;
  grain: number;
  lump: readonly [number, number, number];
  feet: readonly [number, number, number, number];
  jelly: Jelly;
  wobble: number;
  palette: PaletteVector;
};

const UNIFORMS = ["uR", "uView", "W", "uYaw", "uPit", "uT", "uEye", "uSmile", "uGrain", "uLum", "uGaze", "uLiq", "uFt", "uLs", "uLump", "cD", "cM", "cG", "cA", "cR", "cR2", "cS", "cS2"] as const;
type UniformName = (typeof UNIFORMS)[number];
const COLOR_UNIFORMS = ["cD", "cM", "cG", "cA", "cR", "cR2", "cS", "cS2"] as const;

export type MajiniRenderer = {
  /** pose를 px×px로 그려 target 2D 캔버스에 옮겨요. 실패하면 false */
  draw(pose: MajiniPose, px: number, target: CanvasRenderingContext2D): boolean;
};

let shared: MajiniRenderer | null | undefined;

/** WebGL2가 없거나 셰이더가 실패하면 null. 그때는 정지 그림으로 대신해요. */
export function majiniRenderer(): MajiniRenderer | null {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const compile = (type: number, source: string) => {
      const s = gl.createShader(type);
      if (!s) throw new Error("shader");
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    const u = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
      UniformName,
      WebGLUniformLocation | null
    >;
    let lost = false;
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      // 다시 만들도록 비워 둡니다. 다음 그리기에서 새 판을 만들어요.
      shared = undefined;
    });

    shared = {
      draw(pose, px, target) {
        if (lost || gl.isContextLost()) return false;
        const N = Math.max(8, Math.min(512, Math.round(px)));
        if (canvas.width < N || canvas.height < N) {
          const next = Math.max(N, canvas.width);
          canvas.width = canvas.height = next;
        }
        gl.viewport(0, 0, N, N);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u.uR, N, N);
        gl.uniform3f(u.uView, VIEW.x, VIEW.y, VIEW.size);
        gl.uniform3fv(u.W, heightTable(pose.jelly, pose.t, pose.wobble));
        gl.uniform1f(u.uYaw, pose.yaw);
        gl.uniform1f(u.uPit, pose.pitch);
        gl.uniform1f(u.uT, pose.t);
        gl.uniform1f(u.uEye, clamp(pose.eye, 0, 1.25));
        gl.uniform1f(u.uSmile, clamp(pose.smile));
        gl.uniform1f(u.uGrain, pose.grain);
        gl.uniform1f(u.uLum, pose.lum);
        gl.uniform1f(u.uLs, 1);
        gl.uniform2f(u.uGaze, clamp(pose.gaze[0], -0.16, 0.16), clamp(pose.gaze[1], -0.12, 0.12));
        gl.uniform2f(u.uLiq, pose.liq[0], pose.liq[1]);
        gl.uniform3f(u.uLump, pose.lump[0], pose.lump[1], pose.lump[2]);
        gl.uniform4f(u.uFt, pose.feet[0], pose.feet[1], pose.feet[2], pose.feet[3]);
        COLOR_UNIFORMS.forEach((name, i) => gl.uniform3fv(u[name], pose.palette.subarray(i * 3, i * 3 + 3)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const out = target.canvas;
        if (out.width !== N || out.height !== N) {
          out.width = N;
          out.height = N;
        } else {
          target.clearRect(0, 0, N, N);
        }
        // WebGL은 왼쪽 아래가 원점이라 큰 판의 아래쪽 N×N을 잘라 옮겨요.
        target.drawImage(canvas, 0, canvas.height - N, N, N, 0, 0, N, N);
        return true;
      },
    };
  } catch {
    shared = null;
  }
  return shared;
}

/** 테스트용: 공유 판을 비워 다음에 다시 만들게 해요. */
export function resetMajiniRenderer() {
  shared = undefined;
}

/*
 * 마진 도트(글리프) 필드
 * Margin-repo/apps/home-preview/src/components/marketing/FooterGlyphField.tsx를
 * React 없이 쓰도록 옮긴 것입니다. 알고리즘·색·마스코트 처리 방식은 원본을 따릅니다.
 *   - 하단 필드: 브랜드 파랑 칸이 아래와 양옆을 채우고 위로 갈수록 점·네모·엑스로 흩어짐
 *   - 마스코트: 원본 그림을 칸 단위로 읽어 흰 칸 + 무늬로 그림, 눈은 포인터를 따라봄
 * 지구본(scenes.js)도 같은 무늬 함수를 씁니다(window.MarginGlyph).
 */
(() => {
  const PALETTES = {
    light: { ramp: ['#e3eeff', '#a9c6ff', '#6e98fb'], eye: '#3f6ff0', grid: 'rgba(255,255,255,0.45)', shape: '#ffffff', markOnShape: '#8aaaf6', markOnGround: 'rgba(255,255,255,0.85)' },
    // 흰 페이지 하단: 바탕이 거의 흰색이라 마스코트 몸을 옅은 파랑으로 칠해 눈만 떠 보이지 않게 합니다.
    paper: { ramp: ['#e3eeff', '#a9c6ff', '#6e98fb'], eye: '#2f5fe0', grid: 'rgba(255,255,255,0.45)', shape: '#c9d9fb', markOnShape: '#7f9ff0', markOnGround: 'rgba(255,255,255,0.85)' },
    // 밤하늘에서 이어지므로 하단은 원본의 다크 팔레트를 씁니다.
    dark: { ramp: ['#1a2540', '#25427f', '#3561c2'], eye: '#2a4fb0', grid: 'rgba(255,255,255,0.06)', shape: '#c9d8ff', markOnShape: '#4a6cc4', markOnGround: 'rgba(205,220,255,0.45)' }
  };

  const hexToRgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function rampColor(ramp, t) {
    const [a, b] = t < 0.6 ? [ramp[0], ramp[1]] : [ramp[1], ramp[2]];
    const k = t < 0.6 ? t / 0.6 : (t - 0.6) / 0.4;
    const ca = hexToRgb(a), cb = hexToRgb(b);
    const m = ca.map((v, i) => Math.round(v + (cb[i] - v) * k));
    return `rgb(${m[0]} ${m[1]} ${m[2]})`;
  }
  function hash(a, b, seed = 0) {
    let x = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1442695041);
    x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967295;
  }
  function markForTone(tone) {
    if (tone >= 0.86) return 'none';
    if (tone >= 0.72) return 'dot';
    if (tone >= 0.58) return 'square';
    if (tone >= 0.45) return 'cross';
    return 'grain';
  }
  function drawMark(ctx, mark, x, y, size, color) {
    if (mark === 'none') return;
    const c = size / 2;
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 1;
    if (mark === 'dot') ctx.fillRect(x + c - 1, y + c - 1, 2, 2);
    else if (mark === 'square') { const s = Math.round(size * 0.52), o = Math.round((size - s) / 2) + 0.5; ctx.strokeRect(x + o, y + o, s - 1, s - 1); }
    else if (mark === 'cross') { const p = size * 0.24; ctx.beginPath(); ctx.moveTo(x + p, y + p); ctx.lineTo(x + size - p, y + size - p); ctx.moveTo(x + size - p, y + p); ctx.lineTo(x + p, y + size - p); ctx.stroke(); }
    else { const q = size / 4; for (const [gx, gy] of [[1, 1], [3, 1], [1, 3], [3, 3]]) ctx.fillRect(x + gx * q - 0.75, y + gy * q - 0.75, 1.5, 1.5); }
  }
  window.MarginGlyph = { PALETTES, rampColor, hash, drawMark, markForTone };

  /* ---------------- 하단 필드 + 마스코트 ---------------- */
  const MASCOT_SRC = new URL('intro-assets/mascot-idle.png', document.currentScript ? document.currentScript.src : location.href).href;
  const CROP = { x: 130, y: 210, w: 760, h: 670 };
  const EYES = [{ x: 535, y: 485, rx: 58, ry: 80 }, { x: 680, y: 452, rx: 53, ry: 75 }];

  function mount(canvas) {
    const host = canvas.parentElement;
    let ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    const palette = PALETTES[canvas.dataset.palette] || PALETTES.dark;
    // footer: 하단 카드 옆 마스코트 · stage: 화면 가운데 아래에서 살짝살짝 움직이는 마스코트 · none: 도트만
    const mode = canvas.dataset.layout || 'footer';
    let baseY = 0, bob = 0;
    // sky: 하단 위쪽처럼 성긴 점만(밤 장면 → 하단이 끊김 없이 이어지도록)
    const sky = canvas.dataset.density === 'sky';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const base = document.createElement('canvas');
    const baseCtx = base.getContext('2d');
    let width = 0, height = 0, scale = 1, cell = 10, cols = 0, rows = 0;
    let frame = 0, previous = 0, elapsed = 0, visible = false;
    let pointer = { x: -1e4, y: -1e4 }, smoothed = { x: -1e4, y: -1e4 };
    let mascot = { x: 0, y: 0, w: 0, h: 0 };
    let tones = null, groundMap = null, toneCols = 0, toneRows = 0, artwork = null;

    const inEye = (sx, sy, ox = 0, oy = 0, squash = 1) => EYES.some(e => {
      const dx = (sx - e.x - ox) / e.rx, dy = (sy - e.y - oy) / (e.ry * squash);
      return dx * dx + dy * dy <= 1;
    });
    function artworkPoint(col, row) {
      const cx = col * cell + cell / 2 - mascot.x, cy = row * cell + cell / 2 - mascot.y;
      if (cx < 0 || cy < 0 || cx >= mascot.w || cy >= mascot.h) return null;
      return { sx: CROP.x + (cx / mascot.w) * CROP.w, sy: CROP.y + (cy / mascot.h) * CROP.h };
    }
    function sampleArtwork() {
      if (tones || !artwork) return;
      toneCols = Math.round(CROP.w / 4); toneRows = Math.round(CROP.h / 4);
      const sample = document.createElement('canvas');
      sample.width = toneCols; sample.height = toneRows;
      const sctx = sample.getContext('2d', { willReadFrequently: true });
      sctx.drawImage(artwork, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, toneCols, toneRows);
      const data = sctx.getImageData(0, 0, toneCols, toneRows).data;
      const count = toneCols * toneRows, next = new Float32Array(count);
      for (let i = 0; i < count; i++) next[i] = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) / 255;
      const outside = new Uint8Array(count), stack = [];
      const seed = i => { if (!outside[i] && next[i] < 0.6) { outside[i] = 1; stack.push(i); } };
      for (let c = 0; c < toneCols; c++) { seed(c); seed((toneRows - 1) * toneCols + c); }
      for (let r = 0; r < toneRows; r++) { seed(r * toneCols); seed(r * toneCols + toneCols - 1); }
      while (stack.length) {
        const i = stack.pop(), c = i % toneCols;
        if (c > 0) seed(i - 1); if (c < toneCols - 1) seed(i + 1);
        if (i >= toneCols) seed(i - toneCols); if (i < count - toneCols) seed(i + toneCols);
      }
      for (let i = 0; i < count; i++) next[i] = outside[i] ? -1 : Math.min(1, 0.32 + next[i] * 0.72);
      tones = next;
    }
    function toneAt(col, row) {
      if (!tones) return -1;
      const p = artworkPoint(col, row); if (!p) return -1;
      const tc = Math.floor(((p.sx - CROP.x) / CROP.w) * toneCols), tr = Math.floor(((p.sy - CROP.y) / CROP.h) * toneRows);
      if (tc < 0 || tr < 0 || tc >= toneCols || tr >= toneRows) return -1;
      return tones[tr * toneCols + tc];
    }
    function shapeTone(col, row) {
      const tone = toneAt(col, row); if (tone < 0) return -1;
      const p = artworkPoint(col, row);
      if (p && inEye(p.sx, p.sy)) return 0.6;
      return Math.min(1, tone + (hash(col, row, 7) - 0.5) * 0.08);
    }
    function density(col, row) {
      const nx = ((col + 0.5) * cell) / width, ny = (((row + 0.5) * cell) / height) * (sky ? 0.14 : 1);
      const side = Math.max(Math.exp(-Math.pow(nx / 0.2, 2)), Math.exp(-Math.pow((1 - nx) / 0.2, 2)));
      const wave = (Math.sin(nx * 6.3 + ny * 2.1) + Math.sin(nx * 2.4 - ny * 4.7)) * 0.07 * ny;
      return Math.max(0, Math.min(1, Math.pow(ny, 2.1) * 1.25 + side * (0.12 + 0.88 * ny) + wave));
    }
    const isGround = (col, row) => (groundMap ? groundMap[row * cols + col] === 1 : false);

    function drawBase() {
      base.width = canvas.width; base.height = canvas.height;
      baseCtx.setTransform(scale, 0, 0, scale, 0, 0);
      baseCtx.clearRect(0, 0, width, height);
      groundMap = new Uint8Array(cols * rows);
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const d = density(col, row), x = col * cell, y = row * cell;
        if (hash(col, row, 1) < Math.pow(d, 1.25)) {
          groundMap[row * cols + col] = 1;
          baseCtx.fillStyle = rampColor(palette.ramp, Math.pow(d, 1.6));
          baseCtx.fillRect(x, y, cell, cell);
          baseCtx.fillStyle = palette.grid;
          baseCtx.fillRect(x, y, cell, 1); baseCtx.fillRect(x, y, 1, cell);
          if (d < 0.8 && hash(col, row, 5) < (0.8 - d) * 0.45) drawMark(baseCtx, d < 0.5 ? 'square' : 'dot', x, y, cell, palette.markOnGround);
        } else if (hash(col, row, 2) < d * (1 - d) * 1.8) {
          const mark = d > 0.55 ? 'grain' : d > 0.35 ? 'cross' : d > 0.18 ? 'square' : 'dot';
          drawMark(baseCtx, mark, x, y, cell, rampColor(palette.ramp, Math.min(1, d + 0.45)));
        }
      }
      if (tones) {
        const c0 = Math.max(0, Math.floor(mascot.x / cell)), r0 = Math.max(0, Math.floor(mascot.y / cell));
        const c1 = Math.min(cols, Math.ceil((mascot.x + mascot.w) / cell)), r1 = Math.min(rows, Math.ceil((mascot.y + mascot.h) / cell));
        for (let row = r0; row < r1; row++) for (let col = c0; col < c1; col++) {
          const tone = shapeTone(col, row); if (tone < 0) continue;
          baseCtx.fillStyle = palette.shape; baseCtx.fillRect(col * cell, row * cell, cell, cell);
          drawMark(baseCtx, markForTone(tone), col * cell, row * cell, cell, palette.markOnShape);
        }
      }
    }
    function drawEyes(time) {
      if (!tones) return;
      let ox = 0, oy = 0;
      if (!reduced.matches && smoothed.x > -1e3) {
        const cx = mascot.x + mascot.w * 0.55, cy = mascot.y + mascot.h * 0.42;
        const dx = smoothed.x - cx, dy = smoothed.y - cy, d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 260), px = (cell * 1.5 * CROP.w) / mascot.w;
        ox = (dx / d) * reach * px; oy = (dy / d) * reach * px;
      }
      const blink = !reduced.matches && time % 5200 > 5060 ? 0.16 : 1;
      const c0 = Math.max(0, Math.floor(mascot.x / cell)), r0 = Math.max(0, Math.floor(mascot.y / cell));
      const c1 = Math.min(cols, Math.ceil((mascot.x + mascot.w) / cell)), r1 = Math.min(rows, Math.ceil((mascot.y + mascot.h) / cell));
      ctx.fillStyle = palette.eye;
      for (let row = r0; row < r1; row++) for (let col = c0; col < c1; col++) {
        const p = artworkPoint(col, row);
        if (p && inEye(p.sx, p.sy, ox, oy, blink)) ctx.fillRect(col * cell, row * cell, cell, cell);
      }
    }
    function drawLive(time) {
      if (reduced.matches) return;
      const tick = Math.floor(time / 700);
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        if (hash(col, row, tick) > 0.0035) continue;
        const tone = shapeTone(col, row), onShape = tone >= 0;
        if (!onShape && !isGround(col, row)) continue;
        const mark = onShape ? markForTone(Math.max(0.45, tone - 0.2)) : hash(col, row, tick + 9) > 0.5 ? 'square' : 'dot';
        drawMark(ctx, mark, col * cell, row * cell, cell, onShape ? palette.markOnShape : palette.markOnGround);
      }
      if (smoothed.x > -1e3) {
        const radius = cell * 11;
        const c0 = Math.max(0, Math.floor((smoothed.x - radius) / cell)), c1 = Math.min(cols, Math.ceil((smoothed.x + radius) / cell));
        const r0 = Math.max(0, Math.floor((smoothed.y - radius) / cell)), r1 = Math.min(rows, Math.ceil((smoothed.y + radius) / cell));
        const marks = ['square', 'cross', 'dot', 'none'];
        for (let row = r0; row < r1; row++) for (let col = c0; col < c1; col++) {
          const d = Math.hypot(col * cell + cell / 2 - smoothed.x, row * cell + cell / 2 - smoothed.y);
          if (d > radius) continue;
          const ring = (d / cell - time / 90) % 4, band = ring < 0 ? ring + 4 : ring;
          const mark = marks[Math.floor(band)];
          if (mark === 'none' || hash(col, row, 11) > 1 - d / radius + 0.25) continue;
          const onShape = shapeTone(col, row) >= 0;
          drawMark(ctx, mark, col * cell, row * cell, cell, onShape ? palette.markOnShape : isGround(col, row) ? palette.markOnGround : palette.ramp[2]);
        }
      }
    }
    function draw(time) {
      if (!width || !height) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawEyes(time); drawLive(time);
    }
    function layout() {
      const b = canvas.getBoundingClientRect();
      width = b.width; height = b.height;
      scale = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(width, 1));
      canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
      cell = width < 600 ? 8 : 10;
      cols = Math.ceil(width / cell); rows = Math.ceil(height / cell);
      // 중간 화면: 마스코트가 카드 오른쪽 뒤에 숨어 두 눈만 내밂. 좁은 화면: 카드 아래에서 올라옴.
      const card = host.querySelector('.footer-card')?.getBoundingClientRect();
      const cardRight = card ? card.right - b.left : width * 0.85;
      const cardBottom = card ? card.bottom - b.top : height * 0.75;
      if (mode === 'peek') {
        // 하단 카드 위로 마스코트가 살짝 튀어나옴(아래쪽은 카드 뒤에 가려짐)
        const card = host.querySelector('.footer-card')?.getBoundingClientRect();
        const cw = card ? card.width : width * 0.9, cl = card ? card.left - b.left : width * 0.05, ct = card ? card.top - b.top : height * 0.2;
        const w = Math.max(200, Math.min(320, cw * 0.2)), h = (w * CROP.h) / CROP.w;
        baseY = Math.round((ct - h * 0.6) / cell) * cell;
        mascot = { x: Math.round((cl + cw * (width < 600 ? 0.5 : 0.82) - w / 2) / cell) * cell, y: baseY + bob * cell, w, h };
      } else if (mode === 'stage') {
        const w = Math.max(220, Math.min(width * 0.3, 430)), h = (w * CROP.h) / CROP.w;
        baseY = Math.round((height * 0.9 - h) / cell) * cell;
        mascot = { x: Math.round((width / 2 - w * 0.53) / cell) * cell, y: baseY + bob * cell, w, h };
      } else if (mode === 'none') {
        mascot = { x: -1e4, y: -1e4, w: 0, h: 0 };
      } else if (width < 600) {
        const w = Math.min(width * 0.86, 420);
        mascot = { x: Math.round((width / 2 - w / 2) / cell) * cell, y: Math.round((cardBottom + 20) / cell) * cell, w, h: (w * CROP.h) / CROP.w };
      } else if (width >= 1100) {
        // 넓은 화면: 카드 오른쪽 빈자리에 마스코트 전체가 서 있고, 왼쪽 끝만 카드 뒤로 살짝 들어감.
        const space = width - cardRight;
        const w = Math.max(260, Math.min(460, space * 0.92)), h = (w * CROP.h) / CROP.w;
        mascot = { x: Math.round((cardRight - w * 0.08) / cell) * cell, y: Math.round((cardBottom - h * 0.78) / cell) * cell, w, h };
      } else {
        const w = Math.max(200, Math.min(460, (width - cardRight - 20) / 0.36)), h = (w * CROP.h) / CROP.w;
        mascot = { x: Math.round((cardRight + 14 - 0.457 * w) / cell) * cell, y: Math.round((cardBottom - 0.4 * h - 90) / cell) * cell, w, h };
      }
      sampleArtwork(); drawBase();
      if (visible) draw(elapsed);
    }
    function animate(now) {
      frame = 0;
      if (!visible || document.hidden || reduced.matches) return;
      if (now - previous >= 1000 / 30) {
        elapsed += previous ? Math.min(now - previous, 50) : 0;
        previous = now;
        if ((mode === 'stage' || mode === 'peek') && tones) {
          // 살짝살짝: 1칸씩 숨 쉬듯 오르내리고, 6초마다 작게 폴짝
          const t = elapsed / 1000, hop = t % 6.2, jump = hop < 0.5 ? Math.round(Math.sin((hop / 0.5) * Math.PI) * 3) : 0;
          const next = -(Math.round(Math.sin(t * 2.2) * 0.9 + 0.1) + jump);
          if (next !== bob) { bob = next; mascot.y = baseY + bob * cell; drawBase(); }
        }
        if (pointer.x > -1e3) { smoothed.x += (pointer.x - smoothed.x) * 0.18; smoothed.y += (pointer.y - smoothed.y) * 0.18; }
        else smoothed = { ...pointer };
        draw(elapsed);
      }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame); frame = 0; previous = 0;
      if (!visible || document.hidden) return;
      draw(elapsed);
      if (!reduced.matches) frame = requestAnimationFrame(animate);
    }
    host.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || reduced.matches) return;
      const b = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - b.left, y: e.clientY - b.top };
      if (smoothed.x < -1e3) smoothed = { ...pointer };
    }, { passive: true });
    host.addEventListener('pointerleave', () => { pointer = { x: -1e4, y: -1e4 }; });
    document.addEventListener('visibilitychange', sync);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { artwork = img; layout(); };
    if (mode !== 'none') img.src = MASCOT_SRC;
    new ResizeObserver(layout).observe(host);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { rootMargin: '80px' }).observe(host);
    layout();
  }

  const start = () => document.querySelectorAll('canvas[data-glyph-field]').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

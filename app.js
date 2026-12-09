(() => {
  "use strict";

  // 4x4 ordered Bayer matrix normalized to [0, 1) — matches the halftone stipple DNA of the hands
  const BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16],
  ];

  // Subtle monochrome-first palettes (hands stay crisp bone-white, tint affects only the flower)
  const TINTS = [
    {
      name: "Mono",
      dot: "#f4f4f0",
      hand: [240, 240, 236],
      flower: [252, 252, 248],
      stem: [214, 214, 208],
      core: [255, 255, 255],
      glow: "rgba(255, 255, 250, 0.56)",
    },
    {
      name: "Ivory",
      dot: "#f7dfb0",
      hand: [236, 234, 228],
      flower: [255, 236, 194],
      stem: [204, 198, 174],
      core: [255, 248, 224],
      glow: "rgba(255, 226, 160, 0.62)",
    },
    {
      name: "Rose",
      dot: "#f2a9b4",
      hand: [236, 236, 236],
      flower: [252, 186, 198],
      stem: [198, 204, 196],
      core: [255, 232, 236],
      glow: "rgba(248, 164, 180, 0.62)",
    },
  ];

  const SPEEDS = [0.65, 1.0, 1.75];
  const LEVEL_BRIGHTNESS = [0, 0.44, 0.74, 0.99];

  // Slow meditative cadence matched gently to the piano intro (~17.5s at 1.0x speed)
  const BUILD_DURATION = 17.5;
  const PIXEL_SETTLE_WINDOW = 0.16;
  const HOLD_BEFORE_LOOP = 6.5;
  const DISSOLVE_DURATION = 3.8;

  // Melancholic slow D-minor notes for optional built-in ambient music box when no custom song is chosen
  const AMBIENT_MELODY = [
    293.66, 440.0, 659.25, 587.33, 523.25, 440.0, 349.23, 440.0,
    233.08, 349.23, 523.25, 440.0, 392.0, 349.23, 329.63, 440.0,
  ];
  const AMBIENT_BASS = [73.42, 73.42, 58.27, 65.41];

  const stageEl = document.getElementById("stage");
  const mainCanvas = document.getElementById("mainCanvas");
  const glowCanvas = document.getElementById("glowCanvas");
  const mainCtx = mainCanvas.getContext("2d", { alpha: false });
  const glowCtx = glowCanvas.getContext("2d");

  const sceneSwitcher = document.getElementById("sceneSwitcher");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const replayBtn = document.getElementById("replayBtn");
  const loopBtn = document.getElementById("loopBtn");
  const speedBtn = document.getElementById("speedBtn");
  const tintBtn = document.getElementById("tintBtn");
  const tintDot = document.getElementById("tintDot");
  const tintLabel = document.getElementById("tintLabel");
  const audioToggleBtn = document.getElementById("audioToggleBtn");
  const audioLabel = document.getElementById("audioLabel");
  const audioInput = document.getElementById("audioInput");
  const imageInput = document.getElementById("imageInput");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const progressFill = document.getElementById("progressFill");
  const progressLabel = document.getElementById("progressLabel");
  const trackStatus = document.getElementById("trackStatus");
  const quoteLeft = document.getElementById("quoteLeft");
  const quoteRight = document.getElementById("quoteRight");

  // Full-viewport integer pixel buffer (fills entire browser window seamlessly with zero box seam)
  let bufferCanvas = document.createElement("canvas");
  let bufferCtx = bufferCanvas.getContext("2d");
  let imgData = null;
  let rgba = null;
  let rgba32 = null;

  // Flower scratch buffer in native pixel resolution
  const FLOWER_BUF_SIZE = 132;
  const FLOWER_HALF = FLOWER_BUF_SIZE >> 1;
  const flowerLum = new Float32Array(FLOWER_BUF_SIZE * FLOWER_BUF_SIZE);
  const flowerKind = new Uint8Array(FLOWER_BUF_SIZE * FLOWER_BUF_SIZE); // 0=empty, 1=petal, 2=stem, 3=core

  const state = {
    scenes: (window.PIXEL_SCENES || []).map(decodeScene),
    activeIndex: 0,
    scene: null,
    viewW: 327,
    viewH: 584,
    offsetX: 0,
    offsetY: 0,
    isPlaying: true,
    isLooping: false,
    speedIndex: 1,
    tintIndex: 0,
    worldTime: 0,
    phase: "build", // "build" | "hold" | "dissolve"
    phaseTime: 0,
    progress: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPtrX: 0,
    smoothPtrY: 0,
    pointerActive: false,
    stars: [],
    ambientDust: [],
    pollen: [],
    embers: [],
    sparks: [],
    audioEnergy: 0,
    lastFrame: performance.now(),
    idleTimer: null,
    dragDepth: 0,
  };

  // Unified audio engine: supports custom picked/dropped songs, optional ./music.mp3, or built-in ambient synth
  const audio = {
    mode: "ambient", // "ambient" | "file"
    active: false,
    pendingAutoplay: false,
    trackName: "Ambient",
    objectUrl: null,
    el: null,
    fadeTimer: null,
    ctx: null,
    analyser: null,
    freqBins: null,
    mediaConnected: false,
    ambientGain: null,
    droneOscs: [],
    stepTimer: null,
    stepIndex: 0,
  };

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function easeOutCubic(t) {
    const u = 1 - t;
    return 1 - u * u * u;
  }

  function easeInOutSine(t) {
    return 0.5 - 0.5 * Math.cos(t * Math.PI);
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function computeEdgeFeather(xs, ys, count) {
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < count; i++) {
      if (xs[i] < minX) minX = xs[i];
      if (xs[i] > maxX) maxX = xs[i];
    }
    if (!Number.isFinite(minX)) {
      return { minX: 0, maxX: 0, fadeLeft: 0, fadeRight: 0 };
    }
    let leftHits = 0;
    let rightHits = 0;
    for (let i = 0; i < count; i++) {
      if (xs[i] <= minX + 4) leftHits++;
      if (xs[i] >= maxX - 4) rightHits++;
    }
    // Softly dissolve clipped side-border hands (e.g. Scene II) into stippled darkness on wide windows
    return {
      minX,
      maxX,
      fadeLeft: leftHits > 45 ? 36 : 10,
      fadeRight: rightHits > 45 ? 36 : 10,
    };
  }

  function decodeScene(raw) {
    const bin = atob(raw.data);
    const count = raw.count;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const view = new DataView(bytes.buffer);

    const xs = new Uint16Array(count);
    const ys = new Uint16Array(count);
    const levels = new Uint8Array(count);
    const layers = new Uint8Array(count);
    const delays = new Float32Array(count);
    const seeds = new Float32Array(count);
    const riseOffsets = new Float32Array(count);
    const driftX = new Float32Array(count);
    const tipIndices = [];

    const maxDelaySpan = 1 - PIXEL_SETTLE_WINDOW;
    for (let i = 0; i < count; i++) {
      const val = view.getUint32(i * 4, true);
      const x = val & 0x1ff;
      const y = (val >>> 9) & 0x3ff;
      const lvl = (val >>> 19) & 0x3;
      const layer = (val >>> 21) & 0x7;
      const delayNorm = ((val >>> 24) & 0xff) / 255;

      const s1 = hash1(i * 1.13 + x * 0.17 + y * 0.31);
      const s2 = hash1(i * 2.41 + y * 0.19 - x * 0.11);

      xs[i] = x;
      ys[i] = y;
      levels[i] = lvl;
      layers[i] = layer;
      delays[i] = delayNorm * maxDelaySpan;
      seeds[i] = s1;
      riseOffsets[i] = 10 + s1 * 18;
      driftX[i] = (s2 - 0.5) * 9.5;

      if (layer === 4 && y <= raw.handTipY + 46 && lvl >= 2 && s1 > 0.72) {
        tipIndices.push(i);
      }
    }

    const edge = computeEdgeFeather(xs, ys, count);
    return {
      id: raw.id,
      label: raw.label,
      width: raw.width,
      height: raw.height,
      flowerX: raw.flowerX,
      flowerY: raw.flowerY,
      flowerScale: raw.flowerScale || 1.0,
      handTipX: raw.handTipX || raw.flowerX,
      handTipY: raw.handTipY || Math.round(raw.height * 0.28),
      ...edge,
      count,
      xs,
      ys,
      levels,
      layers,
      delays,
      seeds,
      riseOffsets,
      driftX,
      tipIndices,
    };
  }

  function imageToScene(img) {
    const targetW = 290;
    const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const subjectH = Math.max(160, Math.min(410, Math.round(targetW * aspect)));
    const topPad = 128;
    const canvasW = targetW + 12;
    const canvasH = subjectH + topPad;

    const tmp = document.createElement("canvas");
    tmp.width = targetW;
    tmp.height = subjectH;
    const tctx = tmp.getContext("2d");
    tctx.drawImage(img, 0, 0, targetW, subjectH);
    const data = tctx.getImageData(0, 0, targetW, subjectH).data;

    let edgeSum = 0;
    let edgeCnt = 0;
    for (let x = 0; x < targetW; x += 4) {
      const iTop = x * 4;
      const iBot = ((subjectH - 1) * targetW + x) * 4;
      edgeSum += (data[iTop] + data[iTop + 1] + data[iTop + 2]) / 3;
      edgeSum += (data[iBot] + data[iBot + 1] + data[iBot + 2]) / 3;
      edgeCnt += 2;
    }
    const invert = edgeSum / Math.max(1, edgeCnt) > 155;

    const pts = [];
    let topSumX = 0;
    let topCnt = 0;
    let minY = subjectH;

    for (let y = 0; y < subjectH; y++) {
      for (let x = 0; x < targetW; x++) {
        const idx = (y * targetW + x) * 4;
        const alpha = data[idx + 3] / 255;
        if (alpha < 0.15) continue;
        let lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
        if (invert) lum = 1 - lum;
        lum = clamp01((lum - 0.12) * 1.18) * alpha;
        if (lum < 0.08) continue;

        const thr = BAYER4[y & 3][x & 3];
        if (lum > thr) {
          const margin = lum - thr;
          const lvl = margin > 0.34 ? 3 : margin > 0.15 ? 2 : 1;
          pts.push(x + 6, y + topPad, lvl);
          if (y < minY) minY = y;
          if (y < minY + 34) {
            topSumX += x + 6;
            topCnt++;
          }
        }
      }
    }

    const count = pts.length / 3;
    const xs = new Uint16Array(count);
    const ys = new Uint16Array(count);
    const levels = new Uint8Array(count);
    const layers = new Uint8Array(count);
    const delays = new Float32Array(count);
    const seeds = new Float32Array(count);
    const riseOffsets = new Float32Array(count);
    const driftX = new Float32Array(count);
    const tipIndices = [];
    const maxDelaySpan = 1 - PIXEL_SETTLE_WINDOW;
    const handTipY = minY + topPad;

    for (let i = 0; i < count; i++) {
      const x = pts[i * 3];
      const y = pts[i * 3 + 1];
      const lvl = pts[i * 3 + 2];
      const ny = (y - topPad) / Math.max(1, subjectH);
      const s1 = hash1(i * 1.37 + x * 0.21);
      const s2 = hash1(i * 2.17 + y * 0.29);
      const wave = Math.sin(x * 0.075 + y * 0.04) * 0.035 + (s1 - 0.5) * 0.05;

      xs[i] = x;
      ys[i] = y;
      levels[i] = lvl;
      layers[i] = ny < 0.36 ? 4 : Math.floor((1 - ny) * 3.5);
      delays[i] = clamp01(1 - ny + wave) * maxDelaySpan;
      seeds[i] = s1;
      riseOffsets[i] = 10 + s1 * 18;
      driftX[i] = (s2 - 0.5) * 9;

      if (y <= handTipY + 42 && lvl >= 2 && s1 > 0.72) {
        tipIndices.push(i);
      }
    }

    const edge = computeEdgeFeather(xs, ys, count);
    const centerX = topCnt > 0 ? Math.round(topSumX / topCnt) : Math.round(canvasW * 0.5);
    return {
      id: "custom",
      label: "Custom",
      width: canvasW,
      height: canvasH,
      flowerX: Math.max(58, Math.min(canvasW - 58, centerX)),
      flowerY: 68,
      flowerScale: 1.0,
      handTipX: centerX,
      handTipY,
      ...edge,
      count,
      xs,
      ys,
      levels,
      layers,
      delays,
      seeds,
      riseOffsets,
      driftX,
      tipIndices,
    };
  }

  function seedStarfield() {
    const areaFactor = Math.max(1, (state.viewW * state.viewH) / (320 * 560));
    const starCount = Math.min(180, Math.round(34 * areaFactor));
    state.stars = [];
    for (let i = 0; i < starCount; i++) {
      state.stars.push({
        x: Math.floor(hash1(i * 3.1 + 1) * state.viewW),
        y: Math.floor(hash1(i * 5.7 + 2) * state.viewH * 0.92),
        phase: hash1(i * 7.3 + 4) * Math.PI * 2,
        speed: 0.4 + hash1(i * 2.9 + 8) * 1.15,
        peak: 0.2 + hash1(i * 4.3 + 9) * 0.46,
      });
    }

    const dustCount = Math.min(48, Math.round(12 * areaFactor));
    state.ambientDust = [];
    for (let i = 0; i < dustCount; i++) {
      state.ambientDust.push(createAmbientDust(true));
    }
  }

  function createAmbientDust(randomPos) {
    const life = 7 + Math.random() * 7;
    return {
      x: Math.random() * state.viewW,
      y: randomPos ? Math.random() * state.viewH : state.viewH + Math.random() * 12,
      vx: (Math.random() - 0.5) * 3.2,
      vy: -(2.4 + Math.random() * 4.2),
      age: randomPos ? Math.random() * life : 0,
      life,
      phase: Math.random() * Math.PI * 2,
      peak: 0.16 + Math.random() * 0.3,
    };
  }

  function seedAtmosphere(scene) {
    seedStarfield();
    state.pollen = [];
    for (let i = 0; i < 32; i++) {
      state.pollen.push(createPollen(scene, i < 15, true));
    }
    state.embers = [];
    for (let i = 0; i < 20; i++) {
      state.embers.push(createEmber(scene, true));
    }
    state.sparks = [];
  }

  function createPollen(scene, downward, randomAge) {
    const spread = downward ? 14 : 32;
    const life = downward ? 3.8 + Math.random() * 2.8 : 4.4 + Math.random() * 3.6;
    return {
      x: scene.flowerX + (Math.random() - 0.5) * spread * 2,
      y: downward
        ? scene.flowerY + 12 + Math.random() * 28
        : scene.flowerY + (Math.random() - 0.5) * 26,
      vx: (Math.random() - 0.5) * (downward ? 2.6 : 5.4),
      vy: downward ? 6.5 + Math.random() * 5.5 : -(4.0 + Math.random() * 6.4),
      age: randomAge ? Math.random() * life : 0,
      life,
      phase: Math.random() * Math.PI * 2,
      downward,
      size: Math.random() > 0.82 ? 2 : 1,
    };
  }

  function createEmber(scene, randomAge) {
    let sx = scene.handTipX + (Math.random() - 0.5) * 38;
    let sy = scene.handTipY + Math.random() * 32;
    if (scene.tipIndices.length > 0) {
      const idx = scene.tipIndices[(Math.random() * scene.tipIndices.length) | 0];
      sx = scene.xs[idx];
      sy = scene.ys[idx];
    }
    const life = 2.8 + Math.random() * 2.4;
    return {
      x: sx,
      y: sy,
      vx: (scene.flowerX - sx) * 0.08 + (Math.random() - 0.5) * 3.2,
      vy: -(6.5 + Math.random() * 6.5),
      age: randomAge ? Math.random() * life : 0,
      life,
      phase: Math.random() * Math.PI * 2,
    };
  }

  // Size the native pixel buffer to match the full window aspect ratio with square pixels
  function resizeCanvases() {
    const scene = state.scene;
    if (!scene) return;
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const viewAspect = vw / vh;
    const sceneAspect = scene.width / scene.height;

    let viewW;
    let viewH;
    if (viewAspect >= sceneAspect) {
      viewH = scene.height;
      viewW = Math.max(scene.width, Math.round(viewH * viewAspect));
    } else {
      viewW = scene.width;
      viewH = Math.max(scene.height, Math.round(viewW / viewAspect));
    }

    state.viewW = viewW;
    state.viewH = viewH;
    state.offsetX = Math.floor((viewW - scene.width) * 0.5);
    state.offsetY = viewH - scene.height;

    mainCanvas.width = viewW;
    mainCanvas.height = viewH;
    bufferCanvas.width = viewW;
    bufferCanvas.height = viewH;
    imgData = bufferCtx.createImageData(viewW, viewH);
    rgba = imgData.data;
    rgba32 = new Uint32Array(rgba.buffer);

    glowCanvas.width = Math.max(96, Math.round(viewW * 0.25));
    glowCanvas.height = Math.max(96, Math.round(viewH * 0.25));

    seedStarfield();
  }

  function loadScene(index, resetWorld = false) {
    const scene = state.scenes[index];
    if (!scene) return;
    state.activeIndex = index;
    state.scene = scene;
    state.phase = "build";
    state.phaseTime = 0;
    state.progress = 0;
    if (resetWorld) state.worldTime = 0;

    resizeCanvases();
    seedAtmosphere(scene);
    syncSwitcherUI();
    updateProgressUI();
  }

  function syncSwitcherUI() {
    const buttons = sceneSwitcher.querySelectorAll(".seg-btn");
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.scene);
      btn.classList.toggle("is-active", idx === state.activeIndex);
    });
  }

  function updateProgressUI() {
    const pct = Math.round(clamp01(state.progress) * 100);
    progressFill.style.width = `${pct}%`;
    progressLabel.textContent = `${pct}%`;
    const isDissolving = state.phase === "dissolve";
    if (quoteLeft) {
      quoteLeft.classList.toggle("is-visible", !isDissolving && state.progress >= 0.22);
    }
    if (quoteRight) {
      quoteRight.classList.toggle("is-visible", !isDissolving && state.progress >= 0.58);
    }
  }

  function putPixel(x, y, r, g, b, alpha) {
    const w = state.viewW;
    const h = state.viewH;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
    const nr = (r * alpha) | 0;
    const ng = (g * alpha) | 0;
    const nb = (b * alpha) | 0;
    const idx = (iy * w + ix) * 4;
    if (nr > rgba[idx]) rgba[idx] = nr;
    if (ng > rgba[idx + 1]) rgba[idx + 1] = ng;
    if (nb > rgba[idx + 2]) rgba[idx + 2] = nb;
  }

  // Paint one shaded, dark-rimmed lotus petal into the local luminance scratch buffer
  function paintPetal(opts) {
    const {
      baseX,
      baseY,
      angle,
      length,
      maxWidth,
      bend,
      bellyPos,
      tipPow,
      shadeBase,
      shadeMid,
      shadeTip,
      rimBoost,
      lightDir,
      veinStrength,
    } = opts;

    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const bound = Math.ceil(length + maxWidth + Math.abs(bend) + 5);
    const minX = Math.max(0, Math.floor(FLOWER_HALF + baseX - bound));
    const maxX = Math.min(FLOWER_BUF_SIZE - 1, Math.ceil(FLOWER_HALF + baseX + bound));
    const minY = Math.max(0, Math.floor(FLOWER_HALF + baseY - bound));
    const maxY = Math.min(FLOWER_BUF_SIZE - 1, Math.ceil(FLOWER_HALF + baseY + bound));

    for (let py = minY; py <= maxY; py++) {
      const dy = py - FLOWER_HALF - baseY;
      for (let px = minX; px <= maxX; px++) {
        const dx = px - FLOWER_HALF - baseX;
        const along = dx * sinA - dy * cosA;
        const v = along / length;
        if (v < -0.06 || v > 1.07) continue;

        const vc = clamp01(v);
        const across = dx * cosA + dy * sinA - bend * vc * vc;

        const baseProfile = Math.pow(Math.min(1, vc / bellyPos), 0.56);
        const tipProfile = Math.pow(
          Math.max(0, 1 - Math.max(0, vc - bellyPos) / (1 - bellyPos)),
          tipPow
        );
        const halfW = maxWidth * baseProfile * tipProfile;
        const distFromEdge = halfW - Math.abs(across);
        const tipMargin = Math.min(along + 0.6, length - along + 0.6);
        const edgeDist = Math.min(distFromEdge, tipMargin);

        if (edgeDist < -1.35) continue;

        const idx = py * FLOWER_BUF_SIZE + px;
        if (edgeDist < 0.05) {
          if (flowerKind[idx] === 1) {
            flowerLum[idx] *= 0.14;
          }
          continue;
        }

        const u = halfW > 0.001 ? across / halfW : 0;
        const absU = Math.abs(u);
        const pillow = Math.sqrt(Math.max(0, 1 - u * u * 0.78));

        let lum;
        if (vc < 0.58) {
          lum = shadeBase + (shadeMid - shadeBase) * smoothstep(0, 0.58, vc);
        } else {
          lum = shadeMid + (shadeTip - shadeMid) * smoothstep(0.58, 1, vc);
        }

        lum *= 0.68 + 0.34 * pillow;
        lum += u * lightDir * 0.14 * (1 - absU * 0.35);
        lum += Math.cos(u * Math.PI * 3.0) * veinStrength * (1 - absU * 0.5) * Math.sin(vc * Math.PI);

        const rim = smoothstep(1.75, 0.1, edgeDist) * (0.32 + 0.68 * vc);
        lum += rim * rimBoost;

        flowerLum[idx] = clamp01(lum);
        flowerKind[idx] = 1;
      }
    }
  }

  function paintStemSegment(x0, y0, x1, y1, r0, r1, l0, l1, kind) {
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = FLOWER_HALF + x0 + (x1 - x0) * t;
      const cy = FLOWER_HALF + y0 + (y1 - y0) * t;
      const rad = r0 + (r1 - r0) * t;
      const lum = l0 + (l1 - l0) * t;
      const pad = Math.ceil(rad + 1);
      for (let dy = -pad; dy <= pad; dy++) {
        const py = Math.round(cy + dy);
        if (py < 0 || py >= FLOWER_BUF_SIZE) continue;
        for (let dx = -pad; dx <= pad; dx++) {
          const px = Math.round(cx + dx);
          if (px < 0 || px >= FLOWER_BUF_SIZE) continue;
          const d = Math.hypot(px - cx, py - cy);
          if (d <= rad) {
            const idx = py * FLOWER_BUF_SIZE + px;
            const v = lum * (1 - (d / (rad + 0.55)) * 0.45);
            if (v > flowerLum[idx]) {
              flowerLum[idx] = v;
              flowerKind[idx] = kind;
            }
          }
        }
      }
    }
  }

  function paintLeaf(baseX, baseY, angle, length, maxWidth, bend, shade) {
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const bound = Math.ceil(length + maxWidth + Math.abs(bend) + 3);
    const minX = Math.max(0, Math.floor(FLOWER_HALF + baseX - bound));
    const maxX = Math.min(FLOWER_BUF_SIZE - 1, Math.ceil(FLOWER_HALF + baseX + bound));
    const minY = Math.max(0, Math.floor(FLOWER_HALF + baseY - bound));
    const maxY = Math.min(FLOWER_BUF_SIZE - 1, Math.ceil(FLOWER_HALF + baseY + bound));

    for (let py = minY; py <= maxY; py++) {
      const dy = py - FLOWER_HALF - baseY;
      for (let px = minX; px <= maxX; px++) {
        const dx = px - FLOWER_HALF - baseX;
        const along = dx * sinA - dy * cosA;
        const v = along / length;
        if (v < 0 || v > 1) continue;
        const across = dx * cosA + dy * sinA - bend * v * v;
        const halfW = maxWidth * Math.sin(Math.pow(v, 0.72) * Math.PI);
        if (Math.abs(across) > halfW) continue;
        const u = halfW > 0.01 ? across / halfW : 0;
        const midrib = smoothstep(0.28, 0.0, Math.abs(u)) * 0.28 * (1 - v * 0.35);
        const edge = smoothstep(1.2, 0.0, halfW - Math.abs(across)) * 0.22;
        const lum = clamp01(shade * (0.55 + 0.45 * (1 - v * 0.3)) + midrib + edge);
        const idx = py * FLOWER_BUF_SIZE + px;
        if (lum > flowerLum[idx]) {
          flowerLum[idx] = lum;
          flowerKind[idx] = 2;
        }
      }
    }
  }

  function renderFlower(scene, tint, t, resonance, energy) {
    flowerLum.fill(0);
    flowerKind.fill(0);

    const sc = scene.flowerScale;
    const hoverY = Math.sin(t * 1.05) * 3.0 + Math.cos(t * 0.47) * 0.9 - energy * 1.8;
    const hoverX = Math.sin(t * 0.62 + 0.6) * 1.4 + state.smoothPtrX * 5.2;
    const tilt = Math.sin(t * 0.76) * 0.068 + state.smoothPtrX * 0.078;
    const open = 0.87 + 0.13 * Math.sin(t * 0.88 - 0.4) + resonance * 0.11 + energy * 0.09;
    const glowBoost = 0.94 + 0.06 * Math.sin(t * 1.9) + resonance * 0.14 + energy * 0.16;

    const fx = state.offsetX + scene.flowerX + hoverX;
    const fy = state.offsetY + scene.flowerY + hoverY + state.smoothPtrY * 2.6;

    // 1. Slender curving stem dissolving downward toward the reaching hand
    let prevX = 0;
    let prevY = 10.5 * sc;
    const stemLen = 33.5 * sc;
    const segs = 11;
    for (let i = 1; i <= segs; i++) {
      const f = i / segs;
      const sway = Math.sin(t * 0.92 - f * 1.7) * (2.6 * f) * sc;
      const sx = sway + Math.sin(f * Math.PI) * 1.3 * sc;
      const sy = (10.5 + f * (stemLen / sc)) * sc;
      const fade = smoothstep(1.0, 0.44, f);
      paintStemSegment(
        prevX,
        prevY,
        sx,
        sy,
        (1.32 - f * 0.44) * sc,
        (1.26 - f * 0.5) * sc,
        0.7 * fade,
        0.66 * smoothstep(1.0, 0.38, f),
        2
      );
      prevX = sx;
      prevY = sy;
    }

    // Two slender asymmetric leaves
    const leafSway = Math.sin(t * 0.92 - 0.65) * 0.09;
    paintLeaf(-0.9 * sc, 23.2 * sc, -1.24 + leafSway, 14.2 * sc, 3.1 * sc, 2.2 * sc, 0.66);
    paintLeaf(1.0 * sc, 27.6 * sc, 1.24 + leafSway * 0.9, 12.8 * sc, 2.9 * sc, -2.0 * sc, 0.62);

    // 2. Back outer sweeping petals
    paintPetal({
      baseX: -2.0 * sc,
      baseY: 9.0 * sc,
      angle: tilt - 1.16 * open,
      length: 25.8 * sc,
      maxWidth: 9.0 * sc,
      bend: 4.8 * sc,
      bellyPos: 0.48,
      tipPow: 0.72,
      shadeBase: 0.22,
      shadeMid: 0.5,
      shadeTip: 0.76,
      rimBoost: 0.26,
      lightDir: 0.9,
      veinStrength: 0.065,
    });
    paintPetal({
      baseX: 2.0 * sc,
      baseY: 9.0 * sc,
      angle: tilt + 1.16 * open,
      length: 25.8 * sc,
      maxWidth: 9.0 * sc,
      bend: -4.8 * sc,
      bellyPos: 0.48,
      tipPow: 0.72,
      shadeBase: 0.22,
      shadeMid: 0.5,
      shadeTip: 0.76,
      rimBoost: 0.26,
      lightDir: -0.9,
      veinStrength: 0.065,
    });

    // 3. Upper diagonal crown petals
    paintPetal({
      baseX: -1.6 * sc,
      baseY: 8.6 * sc,
      angle: tilt - 0.57 * open,
      length: 28.8 * sc,
      maxWidth: 9.5 * sc,
      bend: 3.1 * sc,
      bellyPos: 0.47,
      tipPow: 0.7,
      shadeBase: 0.24,
      shadeMid: 0.58,
      shadeTip: 0.83,
      rimBoost: 0.28,
      lightDir: 0.7,
      veinStrength: 0.08,
    });
    paintPetal({
      baseX: 1.6 * sc,
      baseY: 8.6 * sc,
      angle: tilt + 0.57 * open,
      length: 28.8 * sc,
      maxWidth: 9.5 * sc,
      bend: -3.1 * sc,
      bellyPos: 0.47,
      tipPow: 0.7,
      shadeBase: 0.24,
      shadeMid: 0.58,
      shadeTip: 0.83,
      rimBoost: 0.28,
      lightDir: -0.7,
      veinStrength: 0.08,
    });

    // 4. Tall center crown petal
    paintPetal({
      baseX: 0,
      baseY: 8.2 * sc,
      angle: tilt,
      length: 31.2 * sc,
      maxWidth: 9.9 * sc,
      bend: Math.sin(t * 0.7) * 0.9 * sc,
      bellyPos: 0.48,
      tipPow: 0.68,
      shadeBase: 0.22,
      shadeMid: 0.55,
      shadeTip: 0.85,
      rimBoost: 0.3,
      lightDir: 0.18,
      veinStrength: 0.085,
    });

    // 5. Delicate glowing stamen filaments
    const stamenAngles = [-0.36, -0.18, 0, 0.18, 0.36];
    const stamenLens = [14.5, 18.2, 20.5, 18.2, 14.5];
    for (let i = 0; i < stamenAngles.length; i++) {
      const a = tilt + stamenAngles[i] * open + Math.sin(t * 1.6 + i) * 0.035;
      const len = stamenLens[i] * sc;
      const tx = Math.sin(a) * len;
      const ty = 7.6 * sc - Math.cos(a) * len;
      paintStemSegment(0, 7.6 * sc, tx, ty, 0.55 * sc, 0.45 * sc, 0.48, 0.86, 3);
      paintStemSegment(tx, ty, tx, ty - 0.4, 1.3 * sc, 1.3 * sc, 1.0, 1.0, 3);
    }

    // 6. Front embracing cupped side petals
    paintPetal({
      baseX: -2.2 * sc,
      baseY: 10.2 * sc,
      angle: tilt - 0.61 * open,
      length: 22.8 * sc,
      maxWidth: 9.3 * sc,
      bend: -3.2 * sc,
      bellyPos: 0.44,
      tipPow: 0.74,
      shadeBase: 0.16,
      shadeMid: 0.49,
      shadeTip: 0.8,
      rimBoost: 0.32,
      lightDir: -0.65,
      veinStrength: 0.08,
    });
    paintPetal({
      baseX: 2.2 * sc,
      baseY: 10.2 * sc,
      angle: tilt + 0.61 * open,
      length: 22.8 * sc,
      maxWidth: 9.3 * sc,
      bend: 3.2 * sc,
      bellyPos: 0.44,
      tipPow: 0.74,
      shadeBase: 0.16,
      shadeMid: 0.49,
      shadeTip: 0.8,
      rimBoost: 0.32,
      lightDir: 0.65,
      veinStrength: 0.08,
    });

    // 7. Front central cupped heart petal
    paintPetal({
      baseX: 0,
      baseY: 11.4 * sc,
      angle: tilt,
      length: 18.6 * sc,
      maxWidth: 9.2 * sc,
      bend: 0,
      bellyPos: 0.46,
      tipPow: 0.78,
      shadeBase: 0.15,
      shadeMid: 0.5,
      shadeTip: 0.82,
      rimBoost: 0.36,
      lightDir: 0.0,
      veinStrength: 0.07,
    });

    // 8. Small base sepals
    paintLeaf(0, 11.8 * sc, tilt - 1.72, 8.2 * sc, 2.3 * sc, 1.9 * sc, 0.62);
    paintLeaf(0, 11.8 * sc, tilt + 1.72, 8.2 * sc, 2.3 * sc, -1.9 * sc, 0.62);

    const originX = Math.round(fx) - FLOWER_HALF;
    const originY = Math.round(fy) - FLOWER_HALF;
    const shimmerClock = t * 2.1;

    for (let py = 0; py < FLOWER_BUF_SIZE; py++) {
      const gy = originY + py;
      if (gy < 0 || gy >= state.viewH) continue;
      const bRow = BAYER4[gy & 3];
      const rowOff = py * FLOWER_BUF_SIZE;
      for (let px = 0; px < FLOWER_BUF_SIZE; px++) {
        const rawLum = flowerLum[rowOff + px];
        if (rawLum <= 0.05) continue;
        const gx = originX + px;
        if (gx < 0 || gx >= state.viewW) continue;

        const kind = flowerKind[rowOff + px];
        const lum = clamp01(rawLum * glowBoost);
        const micro = Math.sin(gx * 0.63 + gy * 0.47 + shimmerClock) * 0.032;
        const thr = bRow[gx & 3] + micro;

        if (kind === 3 && lum > 0.78) {
          putPixel(gx, gy, tint.core[0], tint.core[1], tint.core[2], 1.0);
          continue;
        }

        if (lum > thr) {
          const margin = lum - thr;
          const level = margin > 0.28 || lum > 0.89 ? 3 : margin > 0.11 ? 2 : 1;
          const alpha = LEVEL_BRIGHTNESS[level];
          const col = kind === 2 ? tint.stem : kind === 3 ? tint.core : tint.flower;
          putPixel(gx, gy, col[0], col[1], col[2], alpha);
        }
      }
    }

    // 9. Minimal dotted starburst halo rays reacting subtly to resonance and music energy
    const crownX = Math.round(fx + Math.sin(tilt) * 8 * sc);
    const crownY = Math.round(fy - 4 * sc);
    const pulse = 0.84 + 0.16 * Math.sin(t * 1.45) + resonance * 0.34 + energy * 0.42;
    const rayAngles = [0, -0.34, 0.34, -0.72, 0.72, -1.16, 1.16, -1.62, 1.62];
    const rayStarts = [28, 28, 28, 29, 29, 30, 30, 31, 31];
    const rayLengths = [34, 15, 15, 19, 19, 13, 13, 9, 9];

    for (let r = 0; r < rayAngles.length; r++) {
      const a = rayAngles[r] + tilt * 0.45;
      const start = rayStarts[r] * sc;
      const len = rayLengths[r] * sc * pulse;
      const step = r === 0 ? 2 : 3;
      const march = (t * (r === 0 ? 4.2 : 2.6) + r * 1.7) % step;
      for (let d = start + march; d < start + len; d += step) {
        const norm = (d - start) / Math.max(1, len);
        const rx = Math.round(crownX + Math.sin(a) * d);
        const ry = Math.round(crownY - Math.cos(a) * d);
        const fade = (1 - norm * norm) * (r === 0 ? 0.92 : 0.72);
        if (fade > 0.12) {
          putPixel(rx, ry, tint.core[0], tint.core[1], tint.core[2], fade);
        }
      }
    }

    return { fx, fy };
  }

  function renderHands(scene, tint, t, progress, dissolve, energy) {
    const [hr, hg, hb] = tint.hand;
    const {
      xs,
      ys,
      levels,
      layers,
      delays,
      seeds,
      riseOffsets,
      driftX,
      count,
      minX,
      maxX,
      fadeLeft,
      fadeRight,
    } = scene;
    const h = scene.height;
    const ox = state.offsetX;
    const oy = state.offsetY;
    const featherSides = state.viewW > scene.width + 12;

    const reachBreath =
      Math.sin(t * 0.86) * 2.1 + smoothstep(0.74, 1.0, progress) * -2.6 - energy * 1.2;
    const swayBreath = Math.sin(t * 0.56) * 0.95;

    for (let i = 0; i < count; i++) {
      const delay = delays[i];
      const rawLocal = (progress - delay) / PIXEL_SETTLE_WINDOW;
      if (rawLocal <= 0) continue;

      const baseX = xs[i];
      const baseY = ys[i];
      let edgeAlpha = 1;

      // In widescreen mode, dissolve hard vertical edges from narrow reference art using Bayer stippling
      if (featherSides) {
        let ratio = 1;
        if (fadeLeft > 0) {
          const dl = (baseX - minX) / fadeLeft;
          if (dl < ratio) ratio = dl;
        }
        if (fadeRight > 0) {
          const dr = (maxX - baseX) / fadeRight;
          if (dr < ratio) ratio = dr;
        }
        if (ratio < 1) {
          const smooth = smoothstep(0, 1, ratio);
          const bThr = BAYER4[baseY & 3][baseX & 3];
          if (smooth < bThr * 0.92) continue;
          edgeAlpha = 0.35 + 0.65 * smooth;
        }
      }

      const s = seeds[i];
      const layer = layers[i];
      const baseAlpha = LEVEL_BRIGHTNESS[levels[i]] * edgeAlpha;

      let dissolveT = 0;
      if (dissolve > 0) {
        const dDelay = (1 - baseY / h) * 0.58 + s * 0.18;
        dissolveT = clamp01((dissolve - dDelay) / 0.34);
        if (dissolveT >= 1) continue;
      }

      let px = ox + baseX;
      let py = oy + baseY;
      let alpha = baseAlpha;

      const heightFactor = smoothstep(h * 0.98, scene.handTipY, baseY);
      const isHero = layer === 4;
      const sidePhase = layer * 1.15;
      const sideY = Math.sin(t * 0.68 + sidePhase) * 1.15 * heightFactor;
      const sideX = Math.cos(t * 0.5 + sidePhase) * 0.65 * heightFactor;
      const heroBlend = isHero ? smoothstep(h * 0.62, h * 0.36, baseY) : 0;
      const heroY = reachBreath * heightFactor;
      const heroX = swayBreath * heightFactor + state.smoothPtrX * 2.1 * heightFactor;
      const liveY = sideY + (heroY - sideY) * heroBlend;
      const liveX = sideX + (heroX - sideX) * heroBlend;

      if (rawLocal < 1) {
        const eased = easeOutCubic(rawLocal);
        const remain = 1 - eased;

        px += driftX[i] * remain + Math.sin(rawLocal * Math.PI * 2 + s * 6.28) * 1.6 * remain + liveX * eased;
        py += riseOffsets[i] * remain + liveY * eased;

        const fadeIn = smoothstep(0.0, 0.38, rawLocal);
        const shimmer = 0.65 + 0.35 * Math.sin(t * 9.0 + s * 31.4);
        const crest = Math.sin(clamp01((rawLocal - 0.52) / 0.48) * Math.PI) * 0.34 * edgeAlpha;
        alpha = clamp01(baseAlpha * fadeIn * (rawLocal < 0.55 ? shimmer : 1) + crest);
      } else {
        px += liveX;
        py += liveY;

        if (levels[i] === 1) {
          const tw = Math.sin(t * (1.8 + s * 2.2) + s * 62.8);
          if (tw < -0.76) continue;
          alpha *= 0.8 + 0.25 * tw;
        } else if (levels[i] === 2) {
          alpha *= 0.92 + 0.08 * Math.sin(t * 1.7 + s * 41.0);
        } else if (isHero && baseY < scene.handTipY + 48) {
          const tipGlow = smoothstep(scene.handTipY + 48, scene.handTipY, baseY);
          alpha = clamp01(alpha + tipGlow * (0.08 + energy * 0.1) * (0.6 + 0.4 * Math.sin(t * 1.8)));
        }
      }

      if (dissolveT > 0) {
        const de = dissolveT * dissolveT;
        py -= de * (16 + riseOffsets[i] * 0.9);
        px += driftX[i] * de * 1.3;
        alpha *= 1 - smoothstep(0.0, 0.95, dissolveT);
      }

      putPixel(px, py, hr, hg, hb, alpha);
    }
  }

  function updateAndRenderAtmosphere(scene, tint, dt, t, resonance, energy) {
    const ox = state.offsetX;
    const oy = state.offsetY;

    // 1. Full-window twinkling monochrome starfield
    for (let i = 0; i < state.stars.length; i++) {
      const st = state.stars[i];
      const tw = 0.5 + 0.5 * Math.sin(t * st.speed + st.phase);
      const a = st.peak * tw * tw * (1 + energy * 0.35);
      if (a > 0.05) {
        putPixel(st.x, st.y, tint.hand[0], tint.hand[1], tint.hand[2], clamp01(a));
      }
    }

    // 2. Slow rising dust motes across the whole viewport
    for (let i = 0; i < state.ambientDust.length; i++) {
      const d = state.ambientDust[i];
      d.age += dt;
      if (d.age >= d.life || d.y < -4) {
        state.ambientDust[i] = createAmbientDust(false);
        continue;
      }
      d.x += (d.vx + Math.sin(t * 0.9 + d.phase) * 2.2 + state.smoothPtrX * 4.5) * dt;
      d.y += d.vy * (1 + energy * 0.45) * dt;
      const env = Math.sin((d.age / d.life) * Math.PI);
      const a = env * d.peak;
      if (a > 0.05) {
        putPixel(d.x, d.y, tint.hand[0], tint.hand[1], tint.hand[2], a);
      }
    }

    // 3. Flower pollen motes (ascending light + gentle trail falling toward the fingertips)
    for (let i = 0; i < state.pollen.length; i++) {
      const p = state.pollen[i];
      p.age += dt;
      if (p.age >= p.life) {
        state.pollen[i] = createPollen(scene, p.downward, false);
        continue;
      }
      const lifeNorm = p.age / p.life;
      p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 3.1 + state.smoothPtrX * 5.2) * dt;
      p.y += p.vy * (1 + energy * 0.3) * dt;

      const env = Math.sin(lifeNorm * Math.PI);
      const twinkle = 0.55 + 0.45 * Math.sin(t * 5.2 + p.phase);
      const strength = (p.downward ? 0.55 + resonance * 0.42 : 0.74) + energy * 0.18;
      const a = clamp01(env * twinkle * strength);
      const col = p.downward ? tint.flower : tint.core;
      putPixel(ox + p.x, oy + p.y, col[0], col[1], col[2], a);
      if (p.size === 2 && a > 0.48) {
        putPixel(ox + p.x + 1, oy + p.y, col[0], col[1], col[2], a * 0.55);
      }
    }

    // 4. Embers rising gently from the outstretched fingertips toward the flower
    if (resonance > 0.02) {
      for (let i = 0; i < state.embers.length; i++) {
        const e = state.embers[i];
        e.age += dt;
        if (e.age >= e.life) {
          state.embers[i] = createEmber(scene, false);
          continue;
        }
        const ln = e.age / e.life;
        e.x += (e.vx + Math.sin(t * 1.8 + e.phase) * 2.8) * dt;
        e.y += e.vy * dt;
        const a = Math.sin(ln * Math.PI) * resonance * 0.8;
        putPixel(ox + e.x, oy + e.y, tint.core[0], tint.core[1], tint.core[2], a);
      }
    }

    // 5. Interactive click/tap pixel sparks anywhere in the window
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const sp = state.sparks[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        state.sparks.splice(i, 1);
        continue;
      }
      const ln = sp.age / sp.life;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy -= 4.5 * dt;
      sp.vx *= 0.985;
      const a = (1 - ln) * (0.65 + 0.35 * Math.sin(ln * 18));
      putPixel(sp.x, sp.y, tint.flower[0], tint.flower[1], tint.flower[2], a);
    }
  }

  function renderGlowBackdrop(scene, tint, bloom, resonance, energy) {
    const gw = glowCanvas.width;
    const gh = glowCanvas.height;
    const sx = gw / state.viewW;
    const sy = gh / state.viewH;
    const cx = bloom.fx * sx;
    const cy = bloom.fy * sy;
    const radius = (52 + resonance * 20 + energy * 30) * scene.flowerScale * sy;

    glowCtx.clearRect(0, 0, gw, gh);
    const grad = glowCtx.createRadialGradient(cx, cy, 1, cx, cy, radius);
    grad.addColorStop(0, tint.glow);
    grad.addColorStop(0.42, tint.glow.replace(/[\d.]+\)$/, "0.18)"));
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    glowCtx.fillStyle = grad;
    glowCtx.fillRect(0, 0, gw, gh);
  }

  function spawnClickSparks(clientX, clientY) {
    const rect = mainCanvas.getBoundingClientRect();
    const gx = ((clientX - rect.left) / Math.max(1, rect.width)) * state.viewW;
    const gy = ((clientY - rect.top) / Math.max(1, rect.height)) * state.viewH;

    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
      const spd = 8 + Math.random() * 18;
      state.sparks.push({
        x: gx,
        y: gy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 4,
        age: 0,
        life: 0.9 + Math.random() * 0.9,
      });
    }
  }

  // --- Audio helpers ---
  function ensureAudioContext() {
    if (audio.ctx) return audio.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    audio.analyser = audio.ctx.createAnalyser();
    audio.analyser.fftSize = 128;
    audio.analyser.smoothingTimeConstant = 0.82;
    audio.freqBins = new Uint8Array(audio.analyser.frequencyBinCount);
    audio.analyser.connect(audio.ctx.destination);
    return audio.ctx;
  }

  function startAmbientSynth() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    if (audio.ambientGain) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 1.8);
    master.connect(audio.analyser);
    audio.ambientGain = master;

    // Warm dark echo delay for cavernous atmosphere
    const delayL = ctx.createDelay(1.2);
    const delayR = ctx.createDelay(1.2);
    delayL.delayTime.value = 0.44;
    delayR.delayTime.value = 0.66;
    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.42;
    fbR.gain.value = 0.38;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.value = 1100;
    delayL.connect(fbL);
    fbL.connect(echoFilter);
    echoFilter.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(master);
    delayR.connect(master);

    // Whisper-soft breathing drone fifth (D2 + A2)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 210;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.16;
    droneFilter.connect(droneGain);
    droneGain.connect(master);

    audio.droneOscs = [73.42, 110.0].map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.connect(droneFilter);
      osc.start();
      return osc;
    });

    const triggerNote = () => {
      if (!audio.ambientGain || !audio.ctx) return;
      const now = audio.ctx.currentTime;
      const step = audio.stepIndex++;
      const freq = AMBIENT_MELODY[step % AMBIENT_MELODY.length];

      // Soft music-box chime
      const osc = audio.ctx.createOscillator();
      const overtone = audio.ctx.createOscillator();
      const filter = audio.ctx.createBiquadFilter();
      const env = audio.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overGain = audio.ctx.createGain();
      overGain.gain.value = 0.08;

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 2.8);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

      osc.connect(filter);
      overtone.connect(overGain);
      overGain.connect(filter);
      filter.connect(env);
      env.connect(master);
      env.connect(delayL);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 3.3);
      overtone.stop(now + 3.3);

      // Gentle bass root shift every 4 notes
      if (step % 4 === 0 && audio.droneOscs[0]) {
        const root = AMBIENT_BASS[(step / 4) % AMBIENT_BASS.length];
        audio.droneOscs[0].frequency.setTargetAtTime(root, now, 0.9);
      }
    };

    triggerNote();
    audio.stepTimer = setInterval(triggerNote, 1180);
  }

  function stopAmbientSynth() {
    clearInterval(audio.stepTimer);
    audio.stepTimer = null;
    if (!audio.ambientGain || !audio.ctx) return;
    const now = audio.ctx.currentTime;
    const gainNode = audio.ambientGain;
    const oscs = audio.droneOscs;
    audio.ambientGain = null;
    audio.droneOscs = [];
    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch (_) {}
        });
        gainNode.disconnect();
      }, 500);
    } catch (_) {}
  }

  function fadeAudioVolume(el, targetVol, durationMs) {
    clearInterval(audio.fadeTimer);
    const startVol = el.volume;
    const steps = 24;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    let cur = 0;
    audio.fadeTimer = setInterval(() => {
      cur++;
      const t = cur / steps;
      el.volume = clamp01(startVol + (targetVol - startVol) * t);
      if (cur >= steps) {
        clearInterval(audio.fadeTimer);
        audio.fadeTimer = null;
      }
    }, stepMs);
  }

  function ensureAudioElement() {
    if (audio.el) return audio.el;
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    el.addEventListener("error", () => {
      // Gracefully fall back to built-in ambient synth if music.mp3 is deleted/missing
      if (audio.mode === "file" && !audio.objectUrl) {
        audio.mode = "ambient";
        audio.trackName = "Ambient";
        audio.active = false;
        audio.pendingAutoplay = false;
        syncAudioUI();
      }
    });
    audio.el = el;
    return el;
  }

  function connectElementAnalyser(el) {
    if (audio.mediaConnected) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const src = ctx.createMediaElementSource(el);
      src.connect(audio.analyser);
      audio.mediaConnected = true;
    } catch (_) {}
  }

  function syncAudioUI() {
    audioToggleBtn.classList.toggle("is-active", audio.active);
    audioToggleBtn.setAttribute("aria-pressed", String(audio.active));
    audioLabel.textContent = audio.mode === "file" ? "Musik" : "Ambient";

    if (audio.pendingAutoplay && audio.mode === "file") {
      trackStatus.hidden = false;
      trackStatus.textContent = `♪ ${audio.trackName} — klik layar untuk putar`;
    } else if (audio.active) {
      trackStatus.hidden = false;
      trackStatus.textContent = `♪ ${audio.trackName}`;
    } else if (audio.mode === "file") {
      trackStatus.hidden = false;
      trackStatus.textContent = `♪ ${audio.trackName} (jeda)`;
    } else {
      trackStatus.hidden = true;
    }
  }

  async function setAudioActive(turnOn) {
    audio.pendingAutoplay = false;
    if (audio.mode === "file" && audio.el) {
      stopAmbientSynth();
      if (turnOn) {
        if (window.location.protocol !== "file:") {
          connectElementAnalyser(audio.el);
        }
        if (audio.ctx && audio.ctx.state === "suspended") {
          await audio.ctx.resume().catch(() => {});
        }
        try {
          audio.el.volume = 0;
          await audio.el.play();
          fadeAudioVolume(audio.el, 0.8, 1600);
          audio.active = true;
        } catch (_) {
          audio.active = false;
          audio.pendingAutoplay = true;
        }
      } else {
        clearInterval(audio.fadeTimer);
        audio.el.pause();
        audio.active = false;
      }
    } else {
      if (audio.el) audio.el.pause();
      if (turnOn) {
        startAmbientSynth();
        audio.active = true;
      } else {
        stopAmbientSynth();
        audio.active = false;
      }
    }
    syncAudioUI();
  }

  function loadAudioSource(src, label, isObjectUrl, autoPlay = true) {
    if (audio.objectUrl) {
      URL.revokeObjectURL(audio.objectUrl);
      audio.objectUrl = null;
    }
    if (isObjectUrl) audio.objectUrl = src;
    stopAmbientSynth();
    const el = ensureAudioElement();
    el.src = src;
    el.currentTime = 0;
    audio.mode = "file";
    audio.trackName = label.replace(/\.[^/.]+$/, "");
    if (autoPlay) {
      setAudioActive(true);
    } else {
      audio.active = false;
      syncAudioUI();
    }
  }

  function loadAudioFile(file) {
    const url = URL.createObjectURL(file);
    loadAudioSource(url, file.name || "Lagu", true, true);
    wakeHud();
  }

  function loadImageFile(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const customScene = imageToScene(img);
      URL.revokeObjectURL(url);
      let customIdx = state.scenes.findIndex((s) => s.id === "custom");
      if (customIdx === -1) {
        customIdx = state.scenes.length;
        state.scenes.push(customScene);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "seg-btn";
        btn.dataset.scene = String(customIdx);
        btn.textContent = "Custom";
        sceneSwitcher.appendChild(btn);
      } else {
        state.scenes[customIdx] = customScene;
      }
      loadScene(customIdx);
      wakeHud();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }

  // Load bundled ./music.mp3 immediately as the default soundtrack (Live Server, GitHub Pages, or file://)
  function detectDefaultTrack() {
    loadAudioSource("music.mp3", "soundtrack", false, true);
  }

  function sampleAudioEnergy(dt) {
    let target = 0;
    if (audio.active && audio.analyser && audio.freqBins) {
      audio.analyser.getByteFrequencyData(audio.freqBins);
      const span = Math.min(20, audio.freqBins.length);
      let sum = 0;
      for (let i = 0; i < span; i++) sum += audio.freqBins[i];
      target = clamp01(sum / (span * 210));
    } else if (audio.active && audio.mode === "file") {
      target = 0.22 + 0.14 * Math.sin(state.worldTime * 3.1);
    }
    const rate = target > state.audioEnergy ? 9 : 4.2;
    state.audioEnergy += (target - state.audioEnergy) * Math.min(1, dt * rate);
    return state.audioEnergy;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    wakeHud();
  }

  function syncFullscreenUI() {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.classList.toggle("is-active", isFs);
    fullscreenBtn.setAttribute("aria-pressed", String(isFs));
    fullscreenBtn.setAttribute("aria-label", isFs ? "Keluar layar penuh" : "Masuk layar penuh");
    fullscreenBtn.title = isFs ? "Keluar layar penuh (F / Esc)" : "Layar penuh (F)";
    resizeCanvases();
  }

  function tick(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - state.lastFrame) / 1000));
    state.lastFrame = now;
    const speed = SPEEDS[state.speedIndex];
    const dt = state.isPlaying ? rawDt : 0;

    state.smoothPtrX += ((state.pointerActive ? state.pointerX : 0) - state.smoothPtrX) * Math.min(1, rawDt * 3.5);
    state.smoothPtrY += ((state.pointerActive ? state.pointerY : 0) - state.smoothPtrY) * Math.min(1, rawDt * 3.5);

    const energy = sampleAudioEnergy(rawDt);

    let dissolve = 0;
    if (dt > 0) {
      state.worldTime += dt;
      if (state.phase === "build") {
        state.phaseTime += dt * speed;
        const linear = clamp01(state.phaseTime / BUILD_DURATION);
        state.progress = linear * 0.55 + easeInOutSine(linear) * 0.45;
        if (linear >= 1) {
          state.progress = 1;
          state.phase = "hold";
          state.phaseTime = 0;
        }
        updateProgressUI();
      } else if (state.phase === "hold") {
        if (state.isLooping) {
          state.phaseTime += dt;
          if (state.phaseTime >= HOLD_BEFORE_LOOP) {
            state.phase = "dissolve";
            state.phaseTime = 0;
          }
        }
      } else if (state.phase === "dissolve") {
        state.phaseTime += dt * speed;
        dissolve = clamp01(state.phaseTime / DISSOLVE_DURATION);
        state.progress = 1 - dissolve;
        updateProgressUI();
        if (dissolve >= 1) {
          state.phase = "build";
          state.phaseTime = 0;
          state.progress = 0;
        }
      }
    }

    const scene = state.scene;
    if (scene && rgba32) {
      const tint = TINTS[state.tintIndex];
      const resonance = smoothstep(0.76, 1.0, state.progress) * (1 - dissolve);

      // Fast opaque pure-black fill across the entire full-viewport buffer
      rgba32.fill(0xff000000);

      updateAndRenderAtmosphere(scene, tint, dt, state.worldTime, resonance, energy);
      renderHands(scene, tint, state.worldTime, state.progress, dissolve, energy);
      const bloom = renderFlower(scene, tint, state.worldTime, resonance, energy);

      bufferCtx.putImageData(imgData, 0, 0);
      mainCtx.imageSmoothingEnabled = false;
      mainCtx.drawImage(bufferCanvas, 0, 0);
      renderGlowBackdrop(scene, tint, bloom, resonance, energy);
    }

    requestAnimationFrame(tick);
  }

  function wakeHud() {
    stageEl.classList.remove("is-idle");
    clearTimeout(state.idleTimer);
    state.idleTimer = setTimeout(() => {
      stageEl.classList.add("is-idle");
    }, 3200);
  }

  function togglePlay() {
    state.isPlaying = !state.isPlaying;
    playPauseBtn.classList.toggle("is-paused", !state.isPlaying);
    playPauseBtn.setAttribute("aria-label", state.isPlaying ? "Jeda animasi" : "Lanjutkan animasi");
    wakeHud();
  }

  function replay() {
    state.phase = "build";
    state.phaseTime = 0;
    state.progress = 0;
    if (!state.isPlaying) togglePlay();
    updateProgressUI();
    wakeHud();
  }

  function toggleLoop() {
    state.isLooping = !state.isLooping;
    loopBtn.classList.toggle("is-active", state.isLooping);
    loopBtn.setAttribute("aria-pressed", String(state.isLooping));
    wakeHud();
  }

  function cycleSpeed() {
    state.speedIndex = (state.speedIndex + 1) % SPEEDS.length;
    speedBtn.textContent = `${SPEEDS[state.speedIndex].toFixed(1)}×`;
    wakeHud();
  }

  function cycleTint() {
    state.tintIndex = (state.tintIndex + 1) % TINTS.length;
    const tint = TINTS[state.tintIndex];
    tintDot.style.background = tint.dot;
    tintDot.style.boxShadow = `0 0 6px ${tint.dot}`;
    tintLabel.textContent = tint.name;
    wakeHud();
  }

  // Event bindings
  sceneSwitcher.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    loadScene(Number(btn.dataset.scene));
    wakeHud();
  });

  playPauseBtn.addEventListener("click", togglePlay);
  replayBtn.addEventListener("click", replay);
  loopBtn.addEventListener("click", toggleLoop);
  speedBtn.addEventListener("click", cycleSpeed);
  tintBtn.addEventListener("click", cycleTint);
  audioToggleBtn.addEventListener("click", () => {
    setAudioActive(!audio.active);
    wakeHud();
  });
  fullscreenBtn.addEventListener("click", toggleFullscreen);

  audioInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadAudioFile(file);
    audioInput.value = "";
  });

  imageInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadImageFile(file);
    imageInput.value = "";
  });

  // Drag & drop support for both songs and images anywhere on the window
  window.addEventListener("dragenter", (e) => {
    e.preventDefault();
    state.dragDepth++;
    stageEl.classList.add("is-dragging");
  });

  window.addEventListener("dragover", (e) => {
    e.preventDefault();
  });

  window.addEventListener("dragleave", () => {
    state.dragDepth = Math.max(0, state.dragDepth - 1);
    if (state.dragDepth === 0) stageEl.classList.remove("is-dragging");
  });

  window.addEventListener("drop", (e) => {
    e.preventDefault();
    state.dragDepth = 0;
    stageEl.classList.remove("is-dragging");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    if (file.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name)) {
      loadAudioFile(file);
    } else if (file.type.startsWith("image/")) {
      loadImageFile(file);
    }
  });

  stageEl.addEventListener("pointermove", (e) => {
    state.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    state.pointerActive = true;
    wakeHud();
  });

  stageEl.addEventListener("pointerleave", () => {
    state.pointerActive = false;
  });

  stageEl.addEventListener("pointerdown", (e) => {
    if (audio.pendingAutoplay && !e.target.closest("#audioToggleBtn") && !e.target.closest(".song-btn")) {
      setAudioActive(true);
    }
    if (e.target.closest(".hud-dock")) return;
    spawnClickSparks(e.clientX, e.clientY);
    wakeHud();
  });

  window.addEventListener("keydown", (e) => {
    if (audio.pendingAutoplay && e.key !== "m" && e.key !== "M") {
      setAudioActive(true);
    }
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "r" || e.key === "R") {
      replay();
    } else if (e.key === "l" || e.key === "L") {
      toggleLoop();
    } else if (e.key === "m" || e.key === "M") {
      setAudioActive(!audio.active);
      wakeHud();
    } else if (e.key === "f" || e.key === "F") {
      toggleFullscreen();
    } else if (e.key === "1") {
      loadScene(0);
    } else if (e.key === "2" && state.scenes.length > 1) {
      loadScene(1);
    }
  });

  document.addEventListener("fullscreenchange", syncFullscreenUI);
  window.addEventListener("resize", resizeCanvases);

  window.__pixelBloom = {
    seek(normProgress, worldTime = 2.0) {
      state.isPlaying = false;
      playPauseBtn.classList.add("is-paused");
      state.phase = normProgress >= 1 ? "hold" : "build";
      state.progress = clamp01(normProgress);
      state.worldTime = worldTime;
      updateProgressUI();
    },
    setScene: (i) => loadScene(i),
    setTint: (i) => {
      state.tintIndex = i % TINTS.length;
      const tint = TINTS[state.tintIndex];
      tintDot.style.background = tint.dot;
      tintDot.style.boxShadow = `0 0 6px ${tint.dot}`;
      tintLabel.textContent = tint.name;
    },
  };

  if (state.scenes.length > 0) {
    loadScene(0, true);
    syncAudioUI();
    detectDefaultTrack();
    wakeHud();
    requestAnimationFrame(tick);
  }
})();

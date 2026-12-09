(() => {
  "use strict";

  // 4x4 ordered Bayer matrix normalized to [0, 1) — matches the halftone stipple DNA of the hands
  const BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16],
  ];

  // Monochrome hands with crimson-red flower as default (Mono & Ivory remain selectable)
  const TINTS = [
    {
      name: "Red",
      dot: "#f0283a",
      hand: [240, 240, 236],
      flower: [242, 36, 52],
      stem: [152, 174, 150],
      core: [255, 142, 148],
      glow: "rgba(232, 26, 46, 0.74)",
    },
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
  ];

  const SPEEDS = [0.65, 1.0, 1.75];
  const LEVEL_BRIGHTNESS = [0, 0.44, 0.74, 0.99];

  // Slow meditative cadence matched to the 0:00-0:15 piano intro (~15s at 1.0x speed)
  const BUILD_DURATION = 15.0;
  const PIXEL_SETTLE_WINDOW = 0.16;
  const HOLD_BEFORE_LOOP = 6.5;
  const DISSOLVE_DURATION = 3.8;

  // Geser nilai ini (dalam detik) jika lirik terasa sedikit terlalu cepat (+) atau lambat (-)
  const LYRICS_OFFSET = 0.0;

  // Synced karaoke lyric cues [startSec, endSec, text] matched to default music.mp3
  const LYRICS = [
    // Verse 1
    [15.0, 17.8, "Vertigo in your arms"],
    [17.9, 21.3, "One second you hate me then it's false alarm"],
    [21.6, 24.9, "That's just what you always do, every time"],
    [25.1, 29.0, "Watch me when I break and say it's paradise"],

    [29.3, 32.1, "Set my body aflame"],
    [32.3, 35.6, "Lock me up and close the door when it rains"],
    [35.9, 39.2, "Maybe it's my fault I put you up so high"],
    [39.4, 43.3, "Darling, I think you could make the devil cry"],

    // Pre-Chorus 1
    [43.8, 46.5, "And I've been waiting for the sunset"],
    [46.6, 48.6, "Waiting on a sorry"],
    [48.7, 51.6, "But you're never sorry, are you?"],
    [51.7, 53.8, "No, you don't even care"],
    [53.9, 58.6, "How can you stand to watch while I'm"],

    // Chorus 1
    [58.7, 60.7, "Breaking all my bones"],
    [60.8, 62.5, "Tryna hold you close"],
    [62.6, 66.0, "Cut my heart right out my body"],
    [66.1, 67.9, "Tearing off my skin"],
    [68.0, 69.8, "Just to let you in"],
    [69.9, 73.1, "Isn't it a bit unethical?"],
    [73.2, 75.0, "Got me on my knees"],
    [75.1, 76.9, "Have you any mercy"],
    [77.0, 80.2, "Every time you hurt me, baby?"],
    [80.4, 83.9, "Tell me have I not given you enough?"],
    [84.0, 88.2, "If you ever loved me, let me go"],

    // Verse 2
    [90.2, 92.8, "I don't know what it is"],
    [92.9, 96.3, "Got me wrapped around your cold fingertips"],
    [96.6, 99.8, "Maybe it's my fault I can't walk away"],
    [100.1, 104.0, "Maybe I just thought you'd feel a little shame"],

    // Pre-Chorus 2
    [104.2, 106.8, "Oh I've been waiting for the sunset"],
    [106.9, 108.9, "Waiting on a sorry"],
    [109.0, 111.8, "But you're never sorry, are you?"],
    [111.9, 114.0, "No, you don't even care"],
    [114.1, 118.8, "How can you stand to watch while I'm"],

    // Chorus 2
    [118.9, 120.8, "Breaking all my bones"],
    [120.9, 122.6, "Tryna hold you close"],
    [122.7, 126.0, "Cut my heart right out my body"],
    [126.1, 127.9, "Tearing off my skin"],
    [128.0, 129.8, "Just to let you in"],
    [129.9, 133.2, "Isn't it a bit unethical?"],
    [133.3, 135.1, "Got me on my knees"],
    [135.2, 136.9, "Have you any mercy"],
    [137.0, 140.3, "Every time you hurt me, baby?"],
    [140.5, 144.0, "Tell me have I not given you enough?"],
    [144.1, 148.5, "If you ever loved me, let me go"],

    // Bridge
    [149.5, 152.6, "Let me go"],
    [152.8, 155.8, "I'll let you go if"],
    [156.0, 159.3, "You let me go"],
    [159.5, 161.4, "Let me go"],

    // Pre-Chorus 3
    [161.5, 163.9, "And I've been waiting for the sunset"],
    [164.0, 165.9, "Waiting on a sorry"],
    [166.0, 168.8, "But you're never sorry, are you?"],
    [168.9, 170.9, "No, you don't even care"],
    [171.0, 175.6, "How can you stand to watch while I'm"],

    // Chorus 3
    [175.7, 177.6, "Breaking all my bones"],
    [177.7, 179.4, "Tryna hold you close"],
    [179.5, 182.8, "Cut my heart right out my body"],
    [182.9, 184.7, "Tearing off my skin"],
    [184.8, 186.6, "Just to let you in"],
    [186.7, 190.0, "Isn't it a bit unethical?"],
    [190.1, 191.9, "Got me on my knees"],
    [192.0, 193.7, "Have you any mercy"],
    [193.8, 197.1, "Every time you hurt me, baby?"],
    [197.3, 200.8, "Tell me have I not given you enough?"],
    [200.9, 205.8, "If you ever loved me, let me go"],
  ];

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
  const quoteBlock = document.getElementById("quoteBlock");
  const quoteLine1 = document.getElementById("quoteLine1");
  const quoteLine2 = document.getElementById("quoteLine2");
  const lyricPanel = document.getElementById("lyricPanel");
  const lyricStage = document.getElementById("lyricStage");

  const lyricsState = {
    activeIndex: -1,
    activeEl: null,
    words: [],
  };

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
    meteor: {
      active: false,
      pointerId: null,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      charge: 0,
      emitCarry: 0,
      idleCarry: 0,
      trail: [],
    },
    shockwaves: [],
    blastFlashes: [],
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
    state.shockwaves = [];
    state.blastFlashes = [];
    state.meteor.active = false;
    state.meteor.trail = [];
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
    const showFirst = !isDissolving && state.progress >= 0.22;
    const showSecond = !isDissolving && state.progress >= 0.56;
    if (quoteBlock) quoteBlock.classList.toggle("is-started", showFirst);
    if (quoteLine1) quoteLine1.classList.toggle("is-visible", showFirst);
    if (quoteLine2) quoteLine2.classList.toggle("is-visible", showSecond);
  }

  function findLyricIndex(timeSec) {
    for (let i = 0; i < LYRICS.length; i++) {
      if (timeSec >= LYRICS[i][0] && timeSec < LYRICS[i][1]) return i;
    }
    return -1;
  }

  function setActiveLyric(index) {
    if (index === lyricsState.activeIndex) return;
    lyricsState.activeIndex = index;

    if (lyricsState.activeEl) {
      const prev = lyricsState.activeEl;
      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      setTimeout(() => {
        if (prev.parentNode) prev.parentNode.removeChild(prev);
      }, 500);
      lyricsState.activeEl = null;
      lyricsState.words = [];
    }

    if (!lyricPanel || !lyricStage) return;
    if (index < 0) {
      lyricPanel.classList.remove("has-lyric");
      return;
    }

    const text = LYRICS[index][2];
    const parts = text.split(" ");
    const weights = parts.map((w) => {
      const letters = Math.max(1.3, w.replace(/[^a-zA-Z0-9']/g, "").length);
      const pause = /[,?]$/.test(w) ? 1.8 : 0;
      return letters + pause;
    });
    const total = weights.reduce((a, b) => a + b, 0);

    const lineEl = document.createElement("p");
    lineEl.className = "lyric-line";
    const wordMeta = [];
    let cursor = 0;

    for (let i = 0; i < parts.length; i++) {
      const span = document.createElement("span");
      span.className = "lyric-word";
      span.textContent = parts[i];
      lineEl.appendChild(span);

      const spanStart = cursor / total;
      cursor += weights[i];
      const spanEnd = cursor / total;
      wordMeta.push({ el: span, start: spanStart, end: spanEnd });
    }

    lyricStage.appendChild(lineEl);
    // Double rAF triggers clean fade-in transition on the freshly attached line
    requestAnimationFrame(() => {
      if (lyricsState.activeEl === lineEl) {
        lineEl.classList.add("is-active");
      }
    });

    lyricsState.activeEl = lineEl;
    lyricsState.words = wordMeta;
    lyricPanel.classList.add("has-lyric");
  }

  function updateKaraokeLyrics() {
    const usingDefaultTrack = audio.mode === "file" && !audio.objectUrl && audio.el;
    if (!usingDefaultTrack || (!audio.active && audio.el.currentTime <= 0.05)) {
      setActiveLyric(-1);
      return;
    }

    const t = audio.el.currentTime - LYRICS_OFFSET;
    const idx = findLyricIndex(t);
    setActiveLyric(idx);

    if (idx < 0 || lyricsState.words.length === 0) return;
    const [start, end] = LYRICS[idx];
    // Complete highlight slightly before cut-off so final word fully glows before fading out
    const lineProg = clamp01((t - start) / Math.max(0.25, (end - start) * 0.92));

    for (let i = 0; i < lyricsState.words.length; i++) {
      const w = lyricsState.words[i];
      const wp = clamp01((lineProg - w.start) / Math.max(0.01, w.end - w.start));
      w.el.style.setProperty("--p", `${Math.round(wp * 100)}%`);
      w.el.classList.toggle("is-lit", wp > 0.08);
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

  // Crisp integer pixel streak used for the dragged meteor tail and radiating firework trails
  function drawPixelLine(x0, y0, x1, y1, r, g, b, alphaStart, alphaEnd, thick = false) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const px = x0 + dx * f;
      const py = y0 + dy * f;
      const a = alphaStart + (alphaEnd - alphaStart) * f;
      if (a <= 0.04) continue;
      putPixel(px, py, r, g, b, a);
      if (thick && a > 0.35) {
        const side = a * 0.52;
        putPixel(px + 1, py, r, g, b, side);
        putPixel(px, py + 1, r, g, b, side);
      }
    }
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

  // Rotate and displace a pixel smoothly around a hand's own wrist anchor for organic pulling motion
  function applyHandTransform(x, y, pivotX, pivotY, tx, ty, angleRad, weight) {
    if (weight <= 0.0001) return [x, y];
    const ang = angleRad * weight;
    const dx = x - pivotX;
    const dy = y - pivotY;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    return [
      pivotX + dx * cosA - dy * sinA + tx * weight,
      pivotY + dx * sinA + dy * cosA + ty * weight,
    ];
  }

  // Smooth asymmetric surge curve periodic over 2*PI (reaches hard, snaps back with heavy drag)
  function pullWave(phase) {
    return (
      Math.sin(phase) * 0.72 +
      Math.sin(phase * 2 - 0.55) * 0.24 +
      Math.sin(phase * 3 - 1.1) * 0.08
    );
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
    const w = scene.width;
    const h = scene.height;
    const ox = state.offsetX;
    const oy = state.offsetY;
    const isScene2 = scene.id === "offering";
    const featherSides = state.viewW > w + 12;

    // Seamless infinite 6.2s periodic tug-of-war struggle ramped in smoothly as the hands materialize
    const loopPhase = (t * Math.PI * 2) / 6.2;
    const struggle = smoothstep(0.32, 0.94, progress) * (1 - dissolve);
    const intensity = 1 + energy * 0.3;

    // Causal pull choreography:
    // - Clutching hand surges slightly up to latch on, then yanks sharply downward
    // - Hero reaching arm stretches hard upward toward the bloom, shudders at peak strain,
    //   and reacts ~0.35 rad later by being pulled back down toward the abyss
    const clutchPull = pullWave(loopPhase - 1.35) * intensity;
    const heroDrive = pullWave(loopPhase) * intensity;
    const heroYanked = Math.max(0, clutchPull) * 8.5;
    const heroStrain = smoothstep(0.45, 0.98, heroDrive) * (0.7 + energy * 0.9);
    const heroTy = -heroDrive * 11.8 + heroYanked - smoothstep(0.7, 1.0, progress) * 2.5;
    const heroTx =
      Math.sin(loopPhase * 1 - 0.4) * 3.8 * intensity +
      Math.sin(t * 21.5) * 0.85 * heroStrain +
      state.smoothPtrX * 3.2;
    const heroRot = Math.sin(loopPhase + 0.25) * 0.052 * intensity + state.smoothPtrX * 0.025;

    // Right rival hand lunges eagerly up & inward whenever the hero hand gets dragged back
    const rightLunge = pullWave(loopPhase - 2.35) * intensity;
    const rightTx = -rightLunge * (isScene2 ? 12.5 : 10.5) + Math.sin(t * 16.2) * 0.4 * Math.max(0, rightLunge);
    const rightTy = -rightLunge * (isScene2 ? 11.5 : 15.0);
    const rightRot = -rightLunge * 0.088;

    // Center-left clutching hand (Scene I) / left pointing rival hand (Scene II)
    const clutchTx = isScene2
      ? Math.sin(loopPhase - 3.6) * 10.5 * intensity
      : -Math.sin(loopPhase - 1.1) * 4.2 + Math.max(0, clutchPull) * 3.4;
    const clutchTy = isScene2
      ? -pullWave(loopPhase - 3.6) * 10.5 * intensity
      : clutchPull * 10.8 + Math.sin(t * 18.4) * 0.45 * Math.max(0, clutchPull);
    const clutchRot = isScene2 ? pullWave(loopPhase - 3.6) * 0.08 : clutchPull * 0.068;

    // Far-left lower hand clawing diagonally up-right toward the center struggle
    const farLeftLunge = pullWave(loopPhase - 4.15) * intensity;
    const farLeftTx = farLeftLunge * (isScene2 ? 6.5 : 11.5);
    const farLeftTy = -farLeftLunge * (isScene2 ? 13.5 : 12.8);
    const farLeftRot = farLeftLunge * 0.075;

    // Lower-right hand scrambling up-left and pulling downward against the upper crowd
    const lowRightLunge = pullWave(loopPhase - 0.85) * intensity;
    const lowRightTx = -lowRightLunge * (isScene2 ? 8.2 : 7.2);
    const lowRightTy = -lowRightLunge * (isScene2 ? 13.8 : 13.5);
    const lowRightRot = -lowRightLunge * 0.072;

    // Bottom-most hand surging upward from below in desperation
    const bottomSurge = pullWave(loopPhase - 5.1) * intensity;
    const bottomTx = Math.sin(loopPhase * 2 + 0.6) * 4.6 * intensity;
    const bottomTy = -bottomSurge * 12.2;
    const bottomRot = Math.sin(loopPhase - 0.5) * 0.058 * intensity;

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

      // Assign each hand using diagonal gaps on Scene I so no palm or fingertip splits mid-pull
      const nx = baseX / w;
      const nySrc = (baseY - (isScene2 ? 16 : 104)) / (h - (isScene2 ? 16 : 104));
      let handId = layer;
      if (!isScene2 && scene.id === "reaching") {
        if (nySrc < 0.45 || (nySrc < 0.515 && nx > 0.395 + (nySrc - 0.45) * 0.85 && nx < 0.54)) {
          handId = 4; // Hero central reaching arm & open palm
        } else if (nx > 0.56 && nySrc < 0.72 && nySrc < 0.56 + (nx - 0.56) * 0.95) {
          handId = 3; // Right middle rival hand
        } else if (nySrc < 0.72 && nx >= 0.29 && nx <= 0.56 && nySrc < 0.54 + (nx - 0.24) * 1.15) {
          handId = 2; // Center-left clutching hand wrapped over the wrist
        } else if (nx < 0.41 && nySrc > 0.55) {
          handId = 5; // Far-left angled climbing hand
        } else if (nySrc < 0.74 + (nx - 0.38) * 0.82 && nx >= 0.44) {
          handId = 1; // Lower-right rising hand (kept intact along dark diagonal gap)
        } else {
          handId = 0; // Bottom-center grasping hand
        }
      } else if (layer === 1 && baseX < w * 0.45) {
        handId = 5;
      }

      const isHero = handId === 4;
      let tx = 0;
      let ty = 0;
      let rot = 0;
      let pivX = w * 0.5;
      let pivY = h * 0.96;
      let weight = struggle;
      let microFinger = 0;

      if (isHero) {
        pivX = w * (isScene2 ? 0.5 : 0.46);
        pivY = h * (isScene2 ? 0.88 : 0.64);
        const reachWeight = smoothstep(h * (isScene2 ? 0.95 : 0.63), h * (isScene2 ? 0.38 : 0.25), baseY);
        weight *= 0.22 + 0.88 * reachWeight;
        tx = heroTx;
        ty = heroTy;
        rot = heroRot;
        // Subtle individual fingertip clench-and-splay flicker while straining for the bloom
        if (baseY < scene.handTipY + 58) {
          const tipAmt = smoothstep(scene.handTipY + 58, scene.handTipY, baseY);
          const fingerWave = Math.sin(t * 2.9 + (baseX - scene.handTipX) * 0.16);
          microFinger = fingerWave * 2.4 * tipAmt * struggle * intensity;
          ty += microFinger;
          tx += Math.sin(t * 2.4 + s * 2.0) * (baseX - scene.handTipX) * 0.045 * tipAmt * struggle;
        }
      } else if (handId === 3) {
        pivX = w * (isScene2 ? 0.96 : 0.82);
        pivY = h * (isScene2 ? 0.68 : 0.78);
        weight *= smoothstep(h * 0.86, h * 0.42, baseY) * 0.85 + 0.15;
        tx = rightTx;
        ty = rightTy;
        rot = rightRot;
      } else if (handId === 2) {
        pivX = w * (isScene2 ? 0.04 : 0.41);
        pivY = h * (isScene2 ? 0.68 : 0.74);
        weight *= isScene2
          ? smoothstep(w * 0.02, w * 0.26, baseX) * 0.8 + 0.2
          : smoothstep(h * 0.82, h * 0.48, baseY) * 0.82 + 0.18;
        tx = clutchTx;
        ty = clutchTy;
        rot = clutchRot;
      } else if (handId === 5) {
        pivX = w * (isScene2 ? 0.28 : 0.06);
        pivY = h * 0.96;
        weight *= smoothstep(h * 0.99, h * 0.6, baseY);
        tx = farLeftTx;
        ty = farLeftTy;
        rot = farLeftRot;
      } else if (handId === 1) {
        pivX = w * 0.86;
        pivY = h * 0.98;
        weight *= smoothstep(h * 0.99, h * 0.64, baseY);
        tx = lowRightTx;
        ty = lowRightTy;
        rot = lowRightRot;
      } else {
        pivX = w * (isScene2 ? 0.66 : 0.56);
        pivY = h * 0.99;
        weight *= smoothstep(h * 1.0, h * (isScene2 ? 0.62 : 0.74), baseY);
        tx = isScene2 ? lowRightTx : bottomTx;
        ty = isScene2 ? lowRightTy : bottomTy;
        rot = isScene2 ? lowRightRot : bottomRot;
      }

      const [movedX, movedY] = applyHandTransform(baseX, baseY, pivX, pivY, tx, ty, rot, weight);
      const liveX = movedX - baseX;
      const liveY = movedY - baseY;

      let px = ox + baseX;
      let py = oy + baseY;
      let alpha = baseAlpha;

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
          alpha = clamp01(alpha + tipGlow * (0.1 + heroStrain * 0.14 + energy * 0.1));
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

  function updateAndRenderAtmosphere(scene, tint, dt, rawDt, t, resonance, energy) {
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

    // 5. Held-cursor falling meteor streak + trailing firework sparks + release bursts
    updateAndRenderMeteor(tint, rawDt, performance.now() * 0.001);
  }

  function clientToGrid(clientX, clientY) {
    const rect = mainCanvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * state.viewW,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * state.viewH,
    };
  }

  function spawnTrailSpark(x, y, baseVx, baseVy, hot = false) {
    if (state.sparks.length > 860) return;
    const angle = Math.random() * Math.PI * 2;
    const spread = hot ? 14 + Math.random() * 34 : 8 + Math.random() * 24;
    state.sparks.push({
      x: x + (Math.random() - 0.5) * 2.2,
      y: y + (Math.random() - 0.5) * 2.2,
      px: x,
      py: y,
      vx: -baseVx * (0.08 + Math.random() * 0.14) + Math.cos(angle) * spread,
      vy: -baseVy * (0.08 + Math.random() * 0.14) + Math.sin(angle) * spread + 8,
      age: 0,
      life: 0.36 + Math.random() * 0.52,
      gravity: 42 + Math.random() * 26,
      drag: 0.955,
      streak: hot ? 1.1 : 0.7,
      core: hot && Math.random() > 0.35,
      crackle: false,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleFreq: 18 + Math.random() * 14,
      size: Math.random() > 0.8 ? 2 : 1,
    });
  }

  function spawnMeteorExplosion(x, y, launchVx, launchVy, charge) {
    const boost = 1 + clamp01(charge) * 0.38;
    const inheritX = Math.max(-28, Math.min(28, launchVx * 0.12));
    const inheritY = Math.max(-28, Math.min(28, launchVy * 0.12));

    // Outer wide dramatic firework crown with long curved streaks
    const outerCount = Math.round(78 * boost);
    for (let i = 0; i < outerCount; i++) {
      const a = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
      const spd = (88 + Math.random() * 108) * boost;
      state.sparks.push({
        x,
        y,
        px: x,
        py: y,
        vx: inheritX + Math.cos(a) * spd,
        vy: inheritY + Math.sin(a) * spd - 16,
        age: 0,
        life: (1.15 + Math.random() * 0.72) * (0.95 + charge * 0.2),
        gravity: 38 + Math.random() * 20,
        drag: 0.968,
        streak: 2.55,
        core: i % 2 === 0,
        crackle: i % 3 === 0,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleFreq: 16 + Math.random() * 16,
        size: i % 3 === 0 ? 2 : 1,
      });
    }

    // Inner dense luminous bloom ring
    const innerCount = Math.round(48 * boost);
    for (let i = 0; i < innerCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (28 + Math.random() * 68) * boost;
      state.sparks.push({
        x,
        y,
        px: x,
        py: y,
        vx: inheritX * 0.5 + Math.cos(a) * spd,
        vy: inheritY * 0.5 + Math.sin(a) * spd - 10,
        age: 0,
        life: 0.82 + Math.random() * 0.58,
        gravity: 30 + Math.random() * 16,
        drag: 0.956,
        streak: 1.7,
        core: Math.random() > 0.3,
        crackle: false,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleFreq: 22 + Math.random() * 16,
        size: Math.random() > 0.6 ? 2 : 1,
      });
    }

    // Fast core star glint specks
    for (let i = 0; i < 20; i++) {
      const a = (Math.PI * 2 * i) / 20;
      const spd = 14 + Math.random() * 24;
      state.sparks.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        age: 0,
        life: 0.38 + Math.random() * 0.26,
        gravity: 10,
        drag: 0.92,
        streak: 1.15,
        core: true,
        crackle: false,
        twinklePhase: i,
        twinkleFreq: 30,
        size: 2,
      });
    }

    // Expanding dotted pixel shockwave rings
    state.shockwaves.push({
      x,
      y,
      age: 0,
      life: 0.85,
      maxRadius: 108 * boost,
      dots: 72,
      phase: Math.random() * Math.PI * 2,
    });
    state.shockwaves.push({
      x,
      y,
      age: 0,
      life: 0.6,
      maxRadius: 66 * boost,
      dots: 48,
      phase: Math.random() * Math.PI * 2,
    });

    // Screen-blended atmospheric radial flash rendered on glowCanvas
    state.blastFlashes.push({
      x,
      y,
      age: 0,
      life: 0.88,
      radius: 176 * boost,
      strength: 1.0,
    });
  }

  function updateAndRenderMeteor(tint, dt, t) {
    const m = state.meteor;
    const stepDt = dt > 0 ? dt : 0;

    if (m.active && stepDt > 0) {
      m.charge = Math.min(1, m.charge + stepDt * 0.9);
      m.trail.push({ x: m.x, y: m.y, age: 0 });
      if (m.trail.length > 34) m.trail.shift();

      // Continuous fuse sparks even when holding still
      m.idleCarry += stepDt * (24 + m.charge * 18);
      while (m.idleCarry >= 1) {
        m.idleCarry -= 1;
        spawnTrailSpark(m.x, m.y, m.vx, m.vy, Math.random() > 0.45);
      }
      m.vx *= Math.pow(0.08, stepDt);
      m.vy *= Math.pow(0.08, stepDt);
    }

    // Age and draw tapered pixel meteor tail line
    for (let i = m.trail.length - 1; i >= 0; i--) {
      m.trail[i].age += stepDt;
      if (m.trail[i].age >= 0.42) {
        m.trail.splice(i, 1);
      }
    }
    if (m.trail.length > 1) {
      for (let i = 1; i < m.trail.length; i++) {
        const p0 = m.trail[i - 1];
        const p1 = m.trail[i];
        const f0 = (1 - p0.age / 0.42) * (i / m.trail.length);
        const f1 = (1 - p1.age / 0.42) * ((i + 1) / m.trail.length);
        const col = f1 > 0.58 ? tint.core : tint.flower;
        drawPixelLine(p0.x, p0.y, p1.x, p1.y, col[0], col[1], col[2], clamp01(f0), clamp01(f1), f1 > 0.68);
      }
    }

    // Crisp pulsing star-cross meteor head while pointer is held down
    if (m.active) {
      const arm = Math.round(3 + m.charge * 3.2 + Math.sin(t * 28) * 0.8);
      const [cr, cg, cb] = tint.core;
      const [fr, fg, fb] = tint.flower;
      putPixel(m.x, m.y, cr, cg, cb, 1);
      for (let d = 1; d <= arm; d++) {
        const a = 1 - d / (arm + 1.2);
        putPixel(m.x + d, m.y, cr, cg, cb, a);
        putPixel(m.x - d, m.y, cr, cg, cb, a);
        putPixel(m.x, m.y + d, cr, cg, cb, a);
        putPixel(m.x, m.y - d, cr, cg, cb, a);
        if (d <= 2) {
          putPixel(m.x + d, m.y + d, fr, fg, fb, a * 0.68);
          putPixel(m.x - d, m.y - d, fr, fg, fb, a * 0.68);
          putPixel(m.x + d, m.y - d, fr, fg, fb, a * 0.68);
          putPixel(m.x - d, m.y + d, fr, fg, fb, a * 0.68);
        }
      }
    }

    // Expanding pixel shockwave rings on release explosion
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.age += stepDt;
      if (sw.age >= sw.life) {
        state.shockwaves.splice(i, 1);
        continue;
      }
      const ln = sw.age / sw.life;
      const rad = sw.maxRadius * easeOutCubic(ln);
      const alpha = (1 - ln) * (1 - ln) * 0.88;
      const col = ln < 0.35 ? tint.core : tint.flower;
      for (let k = 0; k < sw.dots; k++) {
        if ((k + (sw.age * 30) | 0) % 5 === 0) continue;
        const a = sw.phase + (Math.PI * 2 * k) / sw.dots;
        putPixel(sw.x + Math.cos(a) * rad, sw.y + Math.sin(a) * rad, col[0], col[1], col[2], alpha);
      }
    }

    // Trail sparks & bursting firework streaks with secondary crackle pops
    const dragPow = stepDt * 60;
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const sp = state.sparks[i];
      sp.age += stepDt;
      if (sp.age >= sp.life) {
        if (sp.crackle && state.sparks.length < 900) {
          for (let c = 0; c < 4; c++) {
            const ca = Math.random() * Math.PI * 2;
            const cs = 16 + Math.random() * 32;
            state.sparks.push({
              x: sp.x,
              y: sp.y,
              px: sp.x,
              py: sp.y,
              vx: Math.cos(ca) * cs,
              vy: Math.sin(ca) * cs,
              age: 0,
              life: 0.22 + Math.random() * 0.24,
              gravity: 28,
              drag: 0.93,
              streak: 0.7,
              core: true,
              crackle: false,
              twinklePhase: Math.random() * 6.28,
              twinkleFreq: 34,
              size: 1,
            });
          }
        }
        state.sparks.splice(i, 1);
        continue;
      }
      if (stepDt > 0) {
        const factor = Math.pow(sp.drag, dragPow);
        sp.px = sp.x - sp.vx * stepDt * sp.streak * 2.1;
        sp.py = sp.y - sp.vy * stepDt * sp.streak * 2.1;
        sp.x += sp.vx * stepDt;
        sp.y += sp.vy * stepDt;
        sp.vx *= factor;
        sp.vy = sp.vy * factor + sp.gravity * stepDt;
      }
      const ln = sp.age / sp.life;
      const fade = ln < 0.7 ? 1 - ln * 0.55 : (1 - ln) / 0.3 * 0.62;
      const twinkle = ln > 0.45 ? 0.38 + 0.62 * Math.abs(Math.sin(sp.age * sp.twinkleFreq + sp.twinklePhase)) : 1;
      const a = clamp01(fade * twinkle);
      const col = sp.core ? tint.core : tint.flower;
      drawPixelLine(sp.px, sp.py, sp.x, sp.y, col[0], col[1], col[2], a * 0.14, a, sp.size === 2 && ln < 0.45);
      if (sp.size === 2 && a > 0.4) {
        putPixel(sp.x + 1, sp.y, col[0], col[1], col[2], a * 0.65);
        putPixel(sp.x, sp.y + 1, col[0], col[1], col[2], a * 0.65);
      }
    }

    for (let i = state.blastFlashes.length - 1; i >= 0; i--) {
      state.blastFlashes[i].age += stepDt;
      if (state.blastFlashes[i].age >= state.blastFlashes[i].life) {
        state.blastFlashes.splice(i, 1);
      }
    }
  }

  function releaseMeteor() {
    const m = state.meteor;
    if (!m.active) return;
    m.active = false;
    m.pointerId = null;
    spawnMeteorExplosion(m.x, m.y, m.vx, m.vy, m.charge);
    m.charge = 0;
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

    // Warm moving glow underneath the dragged meteor head
    if (state.meteor.active) {
      const mx = state.meteor.x * sx;
      const my = state.meteor.y * sy;
      const mr = (34 + state.meteor.charge * 24) * sy;
      const mg = glowCtx.createRadialGradient(mx, my, 1, mx, my, mr);
      mg.addColorStop(0, tint.glow);
      mg.addColorStop(1, "rgba(0, 0, 0, 0)");
      glowCtx.fillStyle = mg;
      glowCtx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    // Bright blooming atmospheric flash during firework explosions
    for (let i = 0; i < state.blastFlashes.length; i++) {
      const fl = state.blastFlashes[i];
      const ln = fl.age / fl.life;
      const alpha = (1 - ln) * (1 - ln) * fl.strength;
      const fx = fl.x * sx;
      const fy = fl.y * sy;
      const fr = fl.radius * (0.45 + 0.65 * easeOutCubic(ln)) * sy;
      const fg = glowCtx.createRadialGradient(fx, fy, 1, fx, fy, fr);
      fg.addColorStop(0, tint.glow.replace(/[\d.]+\)$/, `${(alpha * 0.95).toFixed(3)})`));
      fg.addColorStop(0.45, tint.glow.replace(/[\d.]+\)$/, `${(alpha * 0.32).toFixed(3)})`));
      fg.addColorStop(1, "rgba(0, 0, 0, 0)");
      glowCtx.fillStyle = fg;
      glowCtx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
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
    updateKaraokeLyrics();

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

      updateAndRenderAtmosphere(scene, tint, dt, rawDt, state.worldTime, resonance, energy);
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

  window.addEventListener("pointermove", (e) => {
    state.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    state.pointerActive = true;

    const m = state.meteor;
    if (m.active && (m.pointerId === null || e.pointerId === m.pointerId)) {
      const pos = clientToGrid(e.clientX, e.clientY);
      const dx = pos.x - m.x;
      const dy = pos.y - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.4) {
        m.vx = dx * 28;
        m.vy = dy * 28;
        m.trail.push({ x: pos.x, y: pos.y, age: 0 });
        if (m.trail.length > 34) m.trail.shift();

        // Scatter firework sparks cleanly along the full swept distance so fast drags stay lush
        m.emitCarry += dist * 0.58;
        const count = Math.min(18, Math.floor(m.emitCarry));
        m.emitCarry -= count;
        for (let i = 0; i < count; i++) {
          const f = count > 1 ? i / count : 1;
          spawnTrailSpark(m.x + dx * f, m.y + dy * f, m.vx, m.vy, i % 2 === 0);
        }
        m.x = pos.x;
        m.y = pos.y;
      }
    }
    wakeHud();
  });

  stageEl.addEventListener("pointerleave", () => {
    if (!state.meteor.active) {
      state.pointerActive = false;
    }
  });

  stageEl.addEventListener("pointerdown", (e) => {
    if (audio.pendingAutoplay && !e.target.closest("#audioToggleBtn") && !e.target.closest(".song-btn")) {
      setAudioActive(true);
    }
    if (e.button !== 0 || e.target.closest(".hud-dock")) return;
    const pos = clientToGrid(e.clientX, e.clientY);
    const m = state.meteor;
    m.active = true;
    m.pointerId = e.pointerId;
    m.x = pos.x;
    m.y = pos.y;
    m.vx = 0;
    m.vy = 0;
    m.charge = 0.25;
    m.emitCarry = 0;
    m.idleCarry = 0;
    m.trail = [{ x: pos.x, y: pos.y, age: 0 }];
    for (let i = 0; i < 8; i++) {
      spawnTrailSpark(pos.x, pos.y, 0, 0, true);
    }
    wakeHud();
  });

  window.addEventListener("pointerup", (e) => {
    if (state.meteor.active && (state.meteor.pointerId === null || e.pointerId === state.meteor.pointerId)) {
      const pos = clientToGrid(e.clientX, e.clientY);
      state.meteor.x = pos.x;
      state.meteor.y = pos.y;
      releaseMeteor();
    }
  });

  window.addEventListener("pointercancel", releaseMeteor);
  window.addEventListener("blur", releaseMeteor);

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

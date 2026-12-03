window.__ModuleLoader__.load({
  id: "moodtune-dsh",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// client/src/index.jsx
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// client/src/player-bar.jsx
var import_react3 = require("react");

// client/src/api.js
var BASE = "/moodtune/api";
async function request(path, options = {}) {
  const response = await fetch(`${BASE}/${path}`, {
    cache: "no-store",
    ...options,
    headers: { "content-type": "application/json", ...options.headers || {} }
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`\u63A5\u53E3\u8FD4\u56DE\u975E JSON\uFF08${response.status}\uFF09`);
  }
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `\u8BF7\u6C42\u5931\u8D25\uFF08${response.status}\uFF09`);
  }
  return data;
}
var api = {
  state: () => request("state"),
  player: (action) => request("player", { method: "POST", body: JSON.stringify(action) }),
  setEq: (eq, effects) => request("eq", { method: "POST", body: JSON.stringify({ eq, effects }) }),
  loginStart: () => request("login/start", { method: "POST", body: "{}" }),
  loginPoll: () => request("login/poll", { method: "POST", body: "{}" }),
  logout: () => request("login/logout", { method: "POST", body: "{}" })
};

// vendor/core/constants.js
var EQ_FREQUENCIES = Object.freeze([
  31,
  62,
  125,
  250,
  500,
  1e3,
  2e3,
  4e3,
  8e3,
  16e3
]);
var EQ_CONFIG = Object.freeze({
  frequencies: EQ_FREQUENCIES,
  minGainDb: -12,
  maxGainDb: 12,
  minPreampDb: -12,
  maxPreampDb: 3,
  presetsLimit: 50
});
var EFFECTS_CONFIG = Object.freeze({
  width: Object.freeze({
    min: 0,
    max: 2,
    default: 1
  }),
  crossfeed: Object.freeze({
    amountMin: 0,
    amountMax: 1,
    amountDefault: 0.45,
    cutoffMin: 300,
    cutoffMax: 1500,
    cutoffDefault: 700,
    delayMin: 0,
    delayMax: 1.2,
    delayDefault: 0.3
  }),
  spatial: Object.freeze({
    amountMin: 0,
    amountMax: 1,
    amountDefault: 0.4
  }),
  reverb: Object.freeze({
    wetMin: 0,
    wetMax: 1,
    wetDefault: 0.3,
    durationMin: 200,
    durationMax: 4e3,
    durationDefault: 1600,
    decayMin: 0.6,
    decayMax: 8,
    decayDefault: 2.6,
    preDelayMin: 0,
    preDelayMax: 100,
    preDelayDefault: 12
  }),
  dynamics: Object.freeze({
    thresholdMin: -60,
    thresholdMax: 0,
    thresholdDefault: -18,
    ratioMin: 1,
    ratioMax: 20,
    ratioDefault: 4,
    makeupMin: 0,
    makeupMax: 12,
    makeupDefault: 0,
    driveMin: 0,
    driveMax: 1,
    driveDefault: 0
  })
});
var INTENT_CONFIG = Object.freeze({
  // 一次决策最多 5 条检索动作：并发执行 + 单条挖歌上限，防止规划出 8 条把预算吃光。
  maxQueries: 5,
  maxTargetCount: 20,
  // 单条 searchPlaylists 最多挖几个歌单、每个歌单最多取多少首。
  playlistQueriesLimit: 4,
  playlistTracksLimit: 150,
  coarseFilterMultiplier: 8,
  coarseFilterMin: 60,
  coarseFilterMax: 120,
  rerankReasonMaxLen: 60,
  // 原文直搜的召回条数：只取平台相关性最高的前 N 首。
  literalSearchLimit: 10,
  // 一次检索的硬预算。超过就直接中止，不允许再出现跑十分钟的情况。
  // 其中决策独占 25s（推理型模型要时间），剩下的都留给「执行 + 精排」。
  searchBudgetMs: 6e4
});
var SESSION_CONFIG = Object.freeze({
  maxSessions: 30,
  maxMessagesPerSession: 100
});
var PLAYER_DEFAULTS = Object.freeze({
  volume: 0.8,
  // 与 src/core/playback.js 的 PLAYBACK_MODES.SEQUENTIAL 保持一致。
  playbackMode: "sequential"
});

// vendor/core/effects.js
var EFFECT_BLOCKS = Object.freeze([
  "width",
  "crossfeed",
  "spatial",
  "reverb",
  "dynamics"
]);
function toNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function clampRound(value, min, max, fallback, digits = 2) {
  const n = toNumber(value, fallback);
  const factor = 10 ** digits;
  return Math.min(max, Math.max(min, Math.round(n * factor) / factor));
}
var C = EFFECTS_CONFIG;
function defaultEffects() {
  return {
    enabled: true,
    width: { enabled: false, amount: C.width.default },
    crossfeed: {
      enabled: false,
      amount: C.crossfeed.amountDefault,
      cutoffHz: C.crossfeed.cutoffDefault,
      delayMs: C.crossfeed.delayDefault
    },
    spatial: { enabled: false, amount: C.spatial.amountDefault },
    reverb: {
      enabled: false,
      wet: C.reverb.wetDefault,
      durationMs: C.reverb.durationDefault,
      decay: C.reverb.decayDefault,
      preDelayMs: C.reverb.preDelayDefault
    },
    dynamics: {
      enabled: false,
      thresholdDb: C.dynamics.thresholdDefault,
      ratio: C.dynamics.ratioDefault,
      makeupDb: C.dynamics.makeupDefault,
      drive: C.dynamics.driveDefault
    }
  };
}
function normalizeEffects(effects) {
  const source = effects && typeof effects === "object" ? effects : {};
  const base = defaultEffects();
  const width = source.width && typeof source.width === "object" ? source.width : {};
  const crossfeed = source.crossfeed && typeof source.crossfeed === "object" ? source.crossfeed : {};
  const spatial = source.spatial && typeof source.spatial === "object" ? source.spatial : {};
  const reverb = source.reverb && typeof source.reverb === "object" ? source.reverb : {};
  const dynamics = source.dynamics && typeof source.dynamics === "object" ? source.dynamics : {};
  return {
    enabled: source.enabled !== false,
    width: {
      enabled: width.enabled === true,
      amount: clampRound(width.amount, C.width.min, C.width.max, base.width.amount)
    },
    crossfeed: {
      enabled: crossfeed.enabled === true,
      amount: clampRound(crossfeed.amount, C.crossfeed.amountMin, C.crossfeed.amountMax, base.crossfeed.amount),
      cutoffHz: clampRound(
        crossfeed.cutoffHz,
        C.crossfeed.cutoffMin,
        C.crossfeed.cutoffMax,
        base.crossfeed.cutoffHz,
        0
      ),
      delayMs: clampRound(
        crossfeed.delayMs,
        C.crossfeed.delayMin,
        C.crossfeed.delayMax,
        base.crossfeed.delayMs
      )
    },
    spatial: {
      enabled: spatial.enabled === true,
      amount: clampRound(spatial.amount, C.spatial.amountMin, C.spatial.amountMax, base.spatial.amount)
    },
    reverb: {
      enabled: reverb.enabled === true,
      wet: clampRound(reverb.wet, C.reverb.wetMin, C.reverb.wetMax, base.reverb.wet),
      durationMs: clampRound(
        reverb.durationMs,
        C.reverb.durationMin,
        C.reverb.durationMax,
        base.reverb.durationMs,
        0
      ),
      decay: clampRound(reverb.decay, C.reverb.decayMin, C.reverb.decayMax, base.reverb.decay),
      preDelayMs: clampRound(
        reverb.preDelayMs,
        C.reverb.preDelayMin,
        C.reverb.preDelayMax,
        base.reverb.preDelayMs
      )
    },
    dynamics: {
      enabled: dynamics.enabled === true,
      thresholdDb: clampRound(
        dynamics.thresholdDb,
        C.dynamics.thresholdMin,
        C.dynamics.thresholdMax,
        base.dynamics.thresholdDb,
        0
      ),
      ratio: clampRound(dynamics.ratio, C.dynamics.ratioMin, C.dynamics.ratioMax, base.dynamics.ratio),
      makeupDb: clampRound(
        dynamics.makeupDb,
        C.dynamics.makeupMin,
        C.dynamics.makeupMax,
        base.dynamics.makeupDb
      ),
      drive: clampRound(dynamics.drive, C.dynamics.driveMin, C.dynamics.driveMax, base.dynamics.drive)
    }
  };
}
function hasActiveEffects(effects) {
  if (!effects || typeof effects !== "object" || effects.enabled === false) return false;
  return EFFECT_BLOCKS.some((block) => effects[block]?.enabled === true);
}

// vendor/core/eq.js
function dbToGain(db) {
  return Math.pow(10, db / 20);
}
function defaultEq() {
  return {
    enabled: true,
    preampDb: 0,
    bands: EQ_CONFIG.frequencies.map((frequencyHz) => ({ frequencyHz, gainDb: 0 }))
  };
}

// vendor/app/audio/graph.js
var RAMP_SECONDS = 0.02;
var IR_CACHE_LIMIT = 8;
var EARLY_TAPS = Object.freeze([
  { delayMs: 9.7, gain: -0.32, from: 0, to: 1 },
  { delayMs: 15.3, gain: 0.24, from: 1, to: 0 },
  { delayMs: 21.1, gain: -0.18, from: 0, to: 1 },
  { delayMs: 27.7, gain: 0.13, from: 1, to: 0 }
]);
function setParam(param, value, when) {
  if (!param) return;
  if (typeof param.setTargetAtTime === "function") {
    if (typeof param.cancelScheduledValues === "function") param.cancelScheduledValues(when);
    param.setTargetAtTime(value, when, RAMP_SECONDS);
    return;
  }
  param.value = value;
}
function createBlock(ctx, build) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  dry.gain.value = 1;
  wet.gain.value = 0;
  const inner = build();
  input.connect(dry);
  dry.connect(output);
  input.connect(inner.input);
  inner.output.connect(wet);
  wet.connect(output);
  return {
    input,
    output,
    dryGain: dry,
    wetGain: wet,
    inner,
    setActive(active, when) {
      setParam(dry.gain, active ? 0 : 1, when);
      setParam(wet.gain, active ? 1 : 0, when);
    }
  };
}
function buildWidth(ctx) {
  const input = ctx.createGain();
  const split = ctx.createChannelSplitter(2);
  const merger = ctx.createChannelMerger(2);
  const mid = ctx.createGain();
  const side = ctx.createGain();
  const toMidL = ctx.createGain();
  const toMidR = ctx.createGain();
  const toSideL = ctx.createGain();
  const toSideR = ctx.createGain();
  const sideGain = ctx.createGain();
  const sideInv = ctx.createGain();
  const left = ctx.createGain();
  const right = ctx.createGain();
  toMidL.gain.value = 0.5;
  toMidR.gain.value = 0.5;
  toSideL.gain.value = 0.5;
  toSideR.gain.value = -0.5;
  sideGain.gain.value = 1;
  sideInv.gain.value = -1;
  input.connect(split);
  split.connect(toMidL, 0);
  split.connect(toSideL, 0);
  split.connect(toMidR, 1);
  split.connect(toSideR, 1);
  toMidL.connect(mid);
  toMidR.connect(mid);
  toSideL.connect(side);
  toSideR.connect(side);
  mid.connect(left);
  mid.connect(right);
  side.connect(sideGain);
  sideGain.connect(left);
  sideGain.connect(sideInv);
  sideInv.connect(right);
  left.connect(merger, 0, 0);
  right.connect(merger, 0, 1);
  return {
    input,
    output: merger,
    nodes: { sideGain, mid, side },
    update(params, when) {
      setParam(sideGain.gain, params.amount, when);
    }
  };
}
function buildCrossfeed(ctx) {
  const input = ctx.createGain();
  const split = ctx.createChannelSplitter(2);
  const merger = ctx.createChannelMerger(2);
  const directL = ctx.createGain();
  const directR = ctx.createGain();
  directL.gain.value = 1;
  directR.gain.value = 1;
  const delayL = ctx.createDelay(0.01);
  const delayR = ctx.createDelay(0.01);
  const lowpassL = ctx.createBiquadFilter();
  const lowpassR = ctx.createBiquadFilter();
  const crossL = ctx.createGain();
  const crossR = ctx.createGain();
  crossL.gain.value = 0;
  crossR.gain.value = 0;
  lowpassL.type = "lowpass";
  lowpassR.type = "lowpass";
  input.connect(split);
  split.connect(directL, 0);
  split.connect(delayL, 0);
  split.connect(directR, 1);
  split.connect(delayR, 1);
  directL.connect(merger, 0, 0);
  directR.connect(merger, 0, 1);
  delayL.connect(lowpassL);
  lowpassL.connect(crossL);
  crossL.connect(merger, 0, 1);
  delayR.connect(lowpassR);
  lowpassR.connect(crossR);
  crossR.connect(merger, 0, 0);
  return {
    input,
    output: merger,
    nodes: { crossL, crossR, lowpassL, lowpassR, delayL, delayR },
    update(params, when) {
      setParam(crossL.gain, params.amount * 0.6, when);
      setParam(crossR.gain, params.amount * 0.6, when);
      setParam(lowpassL.frequency, params.cutoffHz, when);
      setParam(lowpassR.frequency, params.cutoffHz, when);
      setParam(delayL.delayTime, params.delayMs / 1e3, when);
      setParam(delayR.delayTime, params.delayMs / 1e3, when);
    }
  };
}
function buildSpatial(ctx) {
  const input = ctx.createGain();
  const split = ctx.createChannelSplitter(2);
  const merger = ctx.createChannelMerger(2);
  const taps = EARLY_TAPS.map((tap) => {
    const delay = ctx.createDelay(0.1);
    const gain = ctx.createGain();
    delay.delayTime.value = tap.delayMs / 1e3;
    gain.gain.value = 0;
    delay.connect(gain);
    gain.connect(merger, 0, tap.to);
    return { delay, gain, config: tap };
  });
  taps.forEach((tap) => {
    split.connect(tap.delay, tap.config.from);
  });
  input.connect(split);
  return {
    input,
    output: merger,
    nodes: { taps },
    update(params, when) {
      taps.forEach((tap) => {
        setParam(tap.gain.gain, tap.config.gain * params.amount, when);
      });
    }
  };
}
function createImpulseResponse(ctx, { durationMs, decay }) {
  const rate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(durationMs / 1e3 * rate));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let seed = 49734321 + channel * 7919;
    let lowpassed = 0;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      const noise = seed / 4294967296 * 2 - 1;
      lowpassed = lowpassed * 0.45 + noise * 0.55;
      const progress = i / length;
      data[i] = lowpassed * Math.exp(-decay * 6.9 * progress);
    }
  }
  let energy = 0;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) energy += data[i] * data[i];
  }
  const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] *= scale;
  }
  return buffer;
}
function buildReverb(ctx) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  const preDelay = ctx.createDelay(0.5);
  const convolver = ctx.createConvolver();
  dry.gain.value = 1;
  wet.gain.value = 0;
  input.connect(dry);
  dry.connect(output);
  input.connect(preDelay);
  preDelay.connect(convolver);
  convolver.connect(wet);
  wet.connect(output);
  const irCache = /* @__PURE__ */ new Map();
  const getIr = ({ durationMs, decay }) => {
    const key = `${durationMs}|${decay}`;
    if (irCache.has(key)) return irCache.get(key);
    const buffer = createImpulseResponse(ctx, { durationMs, decay });
    if (irCache.size >= IR_CACHE_LIMIT) irCache.delete(irCache.keys().next().value);
    irCache.set(key, buffer);
    return buffer;
  };
  return {
    input,
    output,
    nodes: { dry, wet, preDelay, convolver },
    update(params, when) {
      setParam(dry.gain, 1 - params.wet, when);
      setParam(wet.gain, params.wet, when);
      setParam(preDelay.delayTime, params.preDelayMs / 1e3, when);
      const buffer = getIr(params);
      if (buffer && convolver.buffer !== buffer) convolver.buffer = buffer;
    }
  };
}
function createDriveCurve(drive) {
  const samples = 1024;
  const curve = new Float32Array(samples);
  const k = 1 + drive * 6;
  const norm = Math.tanh(k);
  const mix = Math.min(0.6, drive * 0.6);
  for (let i = 0; i < samples; i++) {
    const x = i / (samples - 1) * 2 - 1;
    const saturated = Math.tanh(k * x) / norm;
    curve[i] = (1 - mix) * x + mix * saturated;
  }
  return curve;
}
function buildDynamics(ctx) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  const compressor = ctx.createDynamicsCompressor();
  const makeup = ctx.createGain();
  makeup.gain.value = 1;
  compressor.knee.value = 6;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.25;
  input.connect(shaper);
  shaper.connect(compressor);
  compressor.connect(makeup);
  makeup.connect(output);
  let driveApplied = 0;
  return {
    input,
    output,
    nodes: { shaper, compressor, makeup },
    update(params, when) {
      setParam(compressor.threshold, params.thresholdDb, when);
      setParam(compressor.ratio, params.ratio, when);
      setParam(makeup.gain, dbToGain(params.makeupDb), when);
      if (Math.abs(params.drive - driveApplied) > 1e-3) {
        driveApplied = params.drive;
        shaper.curve = params.drive > 0 ? createDriveCurve(params.drive) : null;
      }
    }
  };
}
function buildLimiter(ctx) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -1;
  compressor.knee.value = 0;
  compressor.ratio.value = 20;
  compressor.attack.value = 3e-3;
  compressor.release.value = 0.25;
  input.connect(compressor);
  compressor.connect(output);
  return {
    input,
    output,
    nodes: { compressor },
    update() {
    }
  };
}
var BLOCK_BUILDERS = Object.freeze({
  width: buildWidth,
  crossfeed: buildCrossfeed,
  spatial: buildSpatial,
  reverb: buildReverb,
  dynamics: buildDynamics
});
var BLOCK_ORDER = Object.freeze(Object.keys(BLOCK_BUILDERS));
function createAudioGraph({ ctx, source, destination, now = () => ctx.currentTime } = {}) {
  if (!ctx) throw new Error("createAudioGraph \u9700\u8981 AudioContext");
  if (!source) throw new Error("createAudioGraph \u9700\u8981 source");
  if (!destination) throw new Error("createAudioGraph \u9700\u8981 destination");
  const preamp = ctx.createGain();
  preamp.gain.value = 1;
  const filters = EQ_FREQUENCIES.map((frequency) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "peaking";
    filter.frequency.value = frequency;
    filter.Q.value = 1;
    filter.gain.value = 0;
    return filter;
  });
  let tail = source;
  tail.connect(preamp);
  tail = preamp;
  for (const filter of filters) {
    tail.connect(filter);
    tail = filter;
  }
  const blocks = {};
  for (const name of BLOCK_ORDER) {
    const build = BLOCK_BUILDERS[name];
    let block = null;
    try {
      block = createBlock(ctx, () => build(ctx));
    } catch (error) {
      console.warn(`[AudioGraph] \u8DF3\u8FC7\u6548\u679C\u5757 ${name}\uFF1A`, error?.message || error);
    }
    if (!block) continue;
    tail.connect(block.input);
    tail = block.output;
    blocks[name] = block;
  }
  let limiter = null;
  try {
    limiter = createBlock(ctx, () => buildLimiter(ctx));
    tail.connect(limiter.input);
    tail = limiter.output;
  } catch (error) {
    console.warn("[AudioGraph] \u8DF3\u8FC7\u9650\u5E45\u5668\uFF1A", error?.message || error);
  }
  tail.connect(destination);
  function applyEq(eq) {
    const when = now();
    const enabled = eq?.enabled !== false;
    setParam(preamp.gain, enabled ? dbToGain(eq?.preampDb || 0) : 1, when);
    for (let i = 0; i < filters.length; i++) {
      const frequency = EQ_FREQUENCIES[i];
      const band = (eq?.bands || []).find((item) => Number(item.frequencyHz) === frequency);
      const gain = enabled && band ? Number(band.gainDb) || 0 : 0;
      setParam(filters[i].gain, gain, when);
    }
  }
  function applyEffects(effects) {
    const when = now();
    const normalized = normalizeEffects(effects);
    const master = normalized.enabled !== false;
    for (const name of BLOCK_ORDER) {
      const block = blocks[name];
      if (!block) continue;
      const params = normalized[name];
      const active = master && params.enabled === true;
      block.setActive(active, when);
      if (active) block.inner.update(params, when);
    }
    limiter?.setActive(master && hasActiveEffects(normalized), when);
  }
  return {
    ctx,
    preamp,
    filters,
    blocks,
    limiter,
    applyEq,
    applyEffects
  };
}

// client/src/engine.js
var engine = null;
function getEngine() {
  if (!engine) engine = createEngine();
  return engine;
}
function createEngine() {
  const audio = new Audio();
  audio.preload = "auto";
  audio.crossOrigin = "anonymous";
  let audioCtx = null;
  let graph = null;
  let currentId = null;
  let eq = defaultEq();
  let effects = null;
  const endedHandlers = /* @__PURE__ */ new Set();
  const timeHandlers = /* @__PURE__ */ new Set();
  audio.addEventListener("ended", () => {
    for (const handler of endedHandlers) {
      try {
        handler();
      } catch {
      }
    }
  });
  audio.addEventListener("timeupdate", () => {
    for (const handler of timeHandlers) {
      try {
        handler(audio.currentTime * 1e3, audio.duration ? audio.duration * 1e3 : 0);
      } catch {
      }
    }
  });
  function ensureGraph() {
    if (graph) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) throw new Error("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301 Web Audio");
    audioCtx = new Ctor();
    const source = audioCtx.createMediaElementSource(audio);
    graph = createAudioGraph({ ctx: audioCtx, source, destination: audioCtx.destination });
    graph.applyEq(eq);
    if (effects) graph.applyEffects(effects);
  }
  async function load(track) {
    if (!track?.id) return;
    if (String(track.id) === currentId) return;
    currentId = String(track.id);
    ensureGraph();
    audio.src = `/moodtune/audio/${track.id}`;
    audio.load();
  }
  async function play() {
    ensureGraph();
    if (audioCtx?.state === "suspended") await audioCtx.resume();
    await audio.play();
  }
  function pause() {
    audio.pause();
  }
  function seek(positionMs) {
    if (!Number.isFinite(positionMs)) return;
    try {
      audio.currentTime = Math.max(positionMs, 0) / 1e3;
    } catch {
    }
  }
  function setVolume(volume) {
    audio.volume = Math.min(Math.max(Number(volume) || 0, 0), 1);
  }
  function applyEq(nextEq) {
    eq = nextEq || defaultEq();
    graph?.applyEq(eq);
  }
  function applyEffects(nextEffects) {
    effects = nextEffects || null;
    if (effects) graph?.applyEffects(effects);
  }
  return {
    audio,
    load,
    play,
    pause,
    seek,
    setVolume,
    applyEq,
    applyEffects,
    onEnded(handler) {
      endedHandlers.add(handler);
      return () => endedHandlers.delete(handler);
    },
    onTime(handler) {
      timeHandlers.add(handler);
      return () => timeHandlers.delete(handler);
    },
    get positionMs() {
      return audio.currentTime * 1e3;
    },
    get durationMs() {
      return Number.isFinite(audio.duration) ? audio.duration * 1e3 : 0;
    }
  };
}

// client/src/eq-panel.jsx
var import_react = require("react");

// vendor/core/sound-presets.js
var SOUND_PRESET_GROUPS = Object.freeze([
  "\u57FA\u7840\u97F3\u8272",
  "\u7A7A\u95F4\u4E0E\u52A8\u6001"
]);
function makeEq(gains, preampDb = 0) {
  return {
    enabled: true,
    preampDb,
    bands: EQ_FREQUENCIES.map((frequencyHz, index) => ({
      frequencyHz,
      gainDb: gains[index] ?? 0
    }))
  };
}
function makeEffects({ width, crossfeed, spatial, reverb, dynamics } = {}) {
  const base = defaultEffects();
  return normalizeEffects({
    ...base,
    width: { ...base.width, ...width },
    crossfeed: { ...base.crossfeed, ...crossfeed },
    spatial: { ...base.spatial, ...spatial },
    reverb: { ...base.reverb, ...reverb },
    dynamics: { ...base.dynamics, ...dynamics }
  });
}
var BUILTIN_SOUND_PRESETS = Object.freeze([
  {
    id: "flat",
    name: "\u539F\u58F0",
    tagline: "\u4E0D\u6DFB\u8272\uFF0C\u56DE\u5230\u539F\u59CB\u6DF7\u97F3",
    accent: "slate",
    group: "\u57FA\u7840\u97F3\u8272",
    eq: makeEq([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    effects: makeEffects()
  },
  {
    id: "clean-vocal",
    name: "\u6E05\u6F88\u4EBA\u58F0",
    tagline: "\u4EBA\u58F0\u9760\u524D\uFF0C\u9F7F\u97F3\u6536\u655B",
    accent: "sky",
    group: "\u57FA\u7840\u97F3\u8272",
    eq: makeEq([-4, -3, -2, -3, 0, 2, 3, 2, -2, -3]),
    effects: makeEffects()
  },
  {
    id: "bass-boost",
    name: "\u4F4E\u9891\u589E\u5F3A",
    tagline: "\u4E0B\u6F5C\u66F4\u6DF1\uFF0C\u91CF\u611F\u66F4\u8DB3",
    accent: "violet",
    group: "\u57FA\u7840\u97F3\u8272",
    // 低频抬得多，前级留余量；再用轻微谐波激励把「量」变成听感上的「下潜」
    eq: makeEq([6, 5, 3, 0, -1, -1, 0, 0, 1, 0], -5),
    effects: makeEffects({
      dynamics: {
        enabled: true,
        thresholdDb: -18,
        ratio: 3,
        makeupDb: 1,
        drive: 0.25
      }
    })
  },
  {
    id: "warm",
    name: "\u6E29\u6696\u5BBD\u677E",
    tagline: "\u4F4E\u9891\u67D4\u548C\uFF0C\u9AD8\u9891\u4E0D\u523A",
    accent: "amber",
    group: "\u57FA\u7840\u97F3\u8272",
    eq: makeEq([2, 2, 1, 0, -1, 0, 1, 0, -2, -3], -1),
    effects: makeEffects()
  },
  {
    id: "car-audio",
    name: "\u8F66\u8F7D\u8865\u507F",
    tagline: "\u8865\u56DE\u8F66\u53A2\u5403\u6389\u7684\u4F4E\u9891\u4E0E\u9AD8\u9891",
    accent: "teal",
    group: "\u57FA\u7840\u97F3\u8272",
    eq: makeEq([4, 3, 1, -2, -1, 1, 2, 1, 2, 3], -2),
    effects: makeEffects()
  },
  {
    id: "oriental",
    name: "\u4E1C\u65B9\u97F5\u5473",
    tagline: "\u4E2D\u9891\u9971\u6EE1\uFF0C\u6CDB\u97F3\u901A\u900F",
    accent: "rose",
    group: "\u57FA\u7840\u97F3\u8272",
    eq: makeEq([-2, -1, 0, 1, 2, 2, 3, 2, 0, -1]),
    effects: makeEffects()
  },
  {
    id: "club",
    name: "\u8D85\u55E8 DJ",
    tagline: "\u4F4E\u9891\u7D27\u5B9E\uFF0C\u58F0\u573A\u66F4\u5BBD",
    accent: "fuchsia",
    group: "\u7A7A\u95F4\u4E0E\u52A8\u6001",
    // 低频与补偿增益都不小，靠末端限幅兜底
    eq: makeEq([4, 4, 2, 0, -1, -1, 0, 1, 2, 1], -4),
    effects: makeEffects({
      width: { enabled: true, amount: 1.35 },
      dynamics: {
        enabled: true,
        thresholdDb: -22,
        ratio: 5,
        makeupDb: 3,
        drive: 0.15
      }
    })
  },
  {
    id: "front",
    name: "\u524D\u7F6E\u542C\u611F",
    tagline: "\u58F0\u50CF\u4ECE\u8111\u4E2D\u632A\u5230\u989D\u524D\uFF0C\u4E45\u542C\u4E0D\u7D2F",
    accent: "indigo",
    group: "\u7A7A\u95F4\u4E0E\u52A8\u6001",
    // 串音把对侧信号低通后混回来，是「在前方」的关键；EQ 只负责提亮
    eq: makeEq([-3, -2, -1, 0, 0, 1, 2, 2, 0, -1], -2),
    effects: makeEffects({
      crossfeed: { enabled: true, amount: 0.7, cutoffHz: 700, delayMs: 0.3 },
      reverb: {
        enabled: true,
        wet: 0.16,
        durationMs: 1e3,
        decay: 3.2,
        preDelayMs: 8
      }
    })
  },
  {
    id: "wide",
    name: "\u5BBD\u9614\u73AF\u7ED5",
    tagline: "\u58F0\u573A\u62C9\u5F00\uFF0C\u4E24\u4FA7\u6709\u53CD\u5C04",
    accent: "emerald",
    group: "\u7A7A\u95F4\u4E0E\u52A8\u6001",
    eq: makeEq([1, 1, 0, 0, 0, 0, 1, 1, 1, 0], -3),
    effects: makeEffects({
      width: { enabled: true, amount: 1.8 },
      spatial: { enabled: true, amount: 0.65 },
      // 混响时长按「衰减到 -60dB 约需 duration/decay 秒」换算，实际尾巴 ~1.4s
      reverb: {
        enabled: true,
        wet: 0.38,
        durationMs: 3e3,
        decay: 2.2,
        preDelayMs: 20
      }
    })
  },
  {
    id: "live",
    name: "\u73B0\u573A\u611F",
    tagline: "\u50CF\u5728\u5C0F\u578B\u73B0\u573A\uFF0C\u5C3E\u5DF4\u66F4\u81EA\u7136",
    accent: "orange",
    group: "\u7A7A\u95F4\u4E0E\u52A8\u6001",
    eq: makeEq([0, 1, 0, -1, 0, 1, 1, 0, 0, 0], -3),
    effects: makeEffects({
      width: { enabled: true, amount: 1.3 },
      spatial: { enabled: true, amount: 0.55 },
      reverb: {
        enabled: true,
        wet: 0.45,
        durationMs: 3200,
        decay: 2,
        preDelayMs: 30
      },
      dynamics: {
        enabled: true,
        thresholdDb: -20,
        ratio: 3,
        makeupDb: 1.5,
        drive: 0
      }
    })
  },
  {
    id: "immersive",
    name: "\u6C89\u6D78\u58F0\u573A",
    tagline: "\u5305\u56F4\u611F\u5F3A\uFF0C\u9002\u5408\u6234\u8033\u673A\u542C\u6574\u5F20\u4E13\u8F91",
    accent: "pink",
    group: "\u7A7A\u95F4\u4E0E\u52A8\u6001",
    eq: makeEq([1, 1, 0, 0, 0, 0, 0, 1, 1, 0], -4),
    effects: makeEffects({
      width: { enabled: true, amount: 1.7 },
      crossfeed: { enabled: true, amount: 0.4, cutoffHz: 800, delayMs: 0.25 },
      spatial: { enabled: true, amount: 0.8 },
      reverb: {
        enabled: true,
        wet: 0.35,
        durationMs: 2600,
        decay: 2.4,
        preDelayMs: 15
      },
      dynamics: {
        enabled: true,
        thresholdDb: -22,
        ratio: 2.5,
        makeupDb: 1,
        drive: 0
      }
    })
  }
]);

// client/src/eq-panel.jsx
var import_jsx_runtime = require("react/jsx-runtime");
function bandValue(eq, frequencyHz) {
  const band = (eq?.bands || []).find((item) => Number(item.frequencyHz) === frequencyHz);
  return band ? Number(band.gainDb) || 0 : 0;
}
function withBand(eq, frequencyHz, gainDb) {
  const bands = EQ_FREQUENCIES.map((frequency) => ({
    frequencyHz: frequency,
    gainDb: Number(frequency) === Number(frequencyHz) ? gainDb : bandValue(eq, frequency)
  }));
  return { ...eq, enabled: true, bands };
}
function EqPanel({ eq, onApply, t }) {
  const [local, setLocal] = (0, import_react.useState)(eq);
  const timer = (0, import_react.useRef)(null);
  const signature = `${eq?.preampDb ?? 0}:${(eq?.bands || []).map((band) => Number(band.gainDb) || 0).join(",")}`;
  (0, import_react.useEffect)(() => {
    setLocal(eq);
  }, [signature]);
  function schedule(next) {
    setLocal(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onApply(next), 160);
  }
  function pickPreset(preset) {
    schedule({ ...preset.eq });
  }
  const groups = ["\u57FA\u7840\u97F3\u8272", "\u7A7A\u95F4\u4E0E\u52A8\u6001"];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-eq", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-eq-presets", children: groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-eq-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-eq-group-label", children: group }),
      BUILTIN_SOUND_PRESETS.filter((preset) => preset.group === group).map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "mt-eq-preset",
          title: preset.tagline,
          onClick: () => pickPreset(preset),
          children: preset.name
        },
        preset.id
      ))
    ] }, group)) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-eq-bands", children: [
      EQ_FREQUENCIES.map((frequency) => {
        const value = bandValue(local, frequency);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mt-eq-band", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-eq-value", children: value > 0 ? `+${value}` : value }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              type: "range",
              min: "-12",
              max: "12",
              step: "1",
              value,
              onChange: (event) => schedule(withBand(local, frequency, Number(event.target.value)))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-eq-freq", children: frequency >= 1e3 ? `${frequency / 1e3}k` : frequency })
        ] }, frequency);
      }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mt-eq-band mt-eq-preamp", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-eq-value", children: local?.preampDb ?? 0 }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            type: "range",
            min: "-12",
            max: "3",
            step: "1",
            value: local?.preampDb ?? 0,
            onChange: (event) => schedule({ ...local, preampDb: Number(event.target.value) })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-eq-freq", children: "\u524D\u7EA7" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-eq-actions", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => pickPreset(BUILTIN_SOUND_PRESETS[0]), children: t("eq.reset") }) })
  ] });
}

// client/src/login-panel.jsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function LoginPanel({ auth, onChanged, t }) {
  const [login, setLogin] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)("");
  const [busy, setBusy] = (0, import_react2.useState)(false);
  async function start() {
    setBusy(true);
    setError("");
    try {
      const result = await api.loginStart();
      setLogin(result.login);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  (0, import_react2.useEffect)(() => {
    if (!login || login.status === "ok" || login.status === "expired") return void 0;
    const timer = setInterval(async () => {
      try {
        const result = await api.loginPoll();
        setLogin(result.login);
        if (result.login.status === "ok") onChanged?.();
      } catch (e) {
        setError(e.message);
      }
    }, 2e3);
    return () => clearInterval(timer);
  }, [login?.status, login?.unikey]);
  if (auth?.loggedIn) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-login mt-login-done", children: [
      auth.profile?.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { className: "mt-avatar", src: auth.profile.avatarUrl, alt: "" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "mt-avatar mt-avatar-fallback", children: t("login.me") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "mt-login-name", children: auth.profile?.nickname || t("login.loggedIn") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "button",
        {
          type: "button",
          onClick: async () => {
            await api.logout().catch(() => {
            });
            onChanged?.();
          },
          children: t("login.logout")
        }
      )
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-login", children: [
    !login ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: busy, onClick: start, children: busy ? t("login.starting") : t("login.scan") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-login-scan", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "img",
        {
          className: "mt-qr",
          alt: t("login.qrAlt"),
          src: `data:image/svg+xml;utf8,${encodeURIComponent(login.qrSvg)}`
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-login-hint", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: login.message }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: start, children: t("login.refresh") })
      ] })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "mt-error", children: error }) : null
  ] });
}

// client/src/format.js
function formatTime(ms) {
  const total = Math.max(Math.round((Number(ms) || 0) / 1e3), 0);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// client/src/player-bar.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var MODE_ORDER = { sequential: "repeat-one", "repeat-one": "shuffle", shuffle: "sequential" };
function PlayerBar({ t }) {
  const [snapshot, setSnapshot] = (0, import_react3.useState)(null);
  const [error, setError] = (0, import_react3.useState)("");
  const [eqOpen, setEqOpen] = (0, import_react3.useState)(false);
  const [loginOpen, setLoginOpen] = (0, import_react3.useState)(false);
  const [progress, setProgress] = (0, import_react3.useState)({ positionMs: 0, durationMs: 0 });
  const [needsGesture, setNeedsGesture] = (0, import_react3.useState)(false);
  const [logoutArmed, setLogoutArmed] = (0, import_react3.useState)(false);
  const engineRef = (0, import_react3.useRef)(null);
  if (!engineRef.current) engineRef.current = getEngine();
  const engine2 = engineRef.current;
  const refresh = (0, import_react3.useCallback)(async () => {
    try {
      const next = await api.state();
      setSnapshot(next);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  (0, import_react3.useEffect)(() => {
    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [refresh]);
  (0, import_react3.useEffect)(() => engine2.onTime((positionMs, durationMs) => {
    setProgress({ positionMs, durationMs });
  }), [engine2]);
  (0, import_react3.useEffect)(() => engine2.onEnded(() => {
    api.player({ action: "ended" }).then(refresh).catch(() => {
    });
  }), [engine2, refresh]);
  const player = snapshot?.player;
  const queue = player?.queue || [];
  const track = queue[player?.index ?? 0] || null;
  const trackId = track ? String(track.id) : "";
  (0, import_react3.useEffect)(() => {
    if (!player) return;
    engine2.setVolume(player.volume);
  }, [engine2, player?.volume]);
  (0, import_react3.useEffect)(() => {
    if (!snapshot) return;
    engine2.applyEq(snapshot.eq);
    engine2.applyEffects(snapshot.effects);
  }, [engine2, snapshot?.eq, snapshot?.effects]);
  (0, import_react3.useEffect)(() => {
    if (!player) return void 0;
    let cancelled = false;
    (async () => {
      if (!track) {
        engine2.pause();
        return;
      }
      await engine2.load(track).catch(() => {
      });
      if (cancelled) return;
      if (player.playing) {
        try {
          await engine2.play();
          setNeedsGesture(false);
        } catch {
          setNeedsGesture(true);
        }
      } else {
        engine2.pause();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [engine2, trackId, player?.playing]);
  const act = (0, import_react3.useCallback)((action) => {
    api.player(action).then(refresh).catch((e) => setError(e.message));
  }, [refresh]);
  const debounceRef = (0, import_react3.useRef)(null);
  const actLater = (0, import_react3.useCallback)((action) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      api.player(action).then(refresh).catch((e) => setError(e.message));
    }, 260);
  }, [refresh]);
  const duration = progress.durationMs || track?.durationMs || 0;
  const position = Math.min(progress.positionMs, duration);
  const mode = player?.mode || "sequential";
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-dock", children: [
    needsGesture ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "mt-gesture", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", onClick: () => engine2.play().then(() => setNeedsGesture(false)).catch(() => {
    }), children: t("bar.gesture") }) }) : null,
    eqOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      EqPanel,
      {
        eq: snapshot?.eq,
        t,
        onApply: (next) => {
          engine2.applyEq(next);
          api.setEq(next).then(refresh).catch((e) => setError(e.message));
        }
      }
    ) : null,
    loginOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(LoginPanel, { auth: snapshot?.auth, onChanged: refresh, t }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "mt-error", children: error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-now", children: [
        track?.cover ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("img", { className: "mt-cover", src: track.cover, alt: "", loading: "lazy" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "mt-cover mt-cover-empty", children: "\u266A" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-titles", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "mt-title", title: track?.name || "", children: track ? track.name : t("bar.emptyTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "mt-artist", title: track?.artists || "", children: track ? track.artists || "" : t("bar.emptyHint") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-transport", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", title: t("bar.prev"), onClick: () => act({ action: "prev" }), disabled: !queue.length, children: "\u23EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: "mt-play",
            title: player?.playing ? t("bar.pause") : t("bar.play"),
            onClick: () => act({ action: "toggle" }),
            disabled: !queue.length,
            children: player?.playing ? "\u23F8" : "\u25B6"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", title: t("bar.next"), onClick: () => act({ action: "next" }), disabled: !queue.length, children: "\u23ED" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-progress", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "mt-time", children: formatTime(position) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "input",
          {
            type: "range",
            min: "0",
            max: Math.max(duration, 1),
            step: "1000",
            value: position,
            disabled: !track || !duration,
            onChange: (event) => {
              const next = Number(event.target.value);
              engine2.seek(next);
              setProgress((current) => ({ ...current, positionMs: next }));
              actLater({ action: "seek", positionMs: next });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "mt-time", children: formatTime(duration) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-side", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: "mt-chip",
            title: t("bar.mode"),
            onClick: () => act({ action: "mode", mode: MODE_ORDER[mode] }),
            children: t(`mode.${mode}`)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "mt-count", title: t("bar.queue"), children: queue.length }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "input",
          {
            className: "mt-volume",
            type: "range",
            min: "0",
            max: "1",
            step: "0.01",
            value: player?.volume ?? 0.8,
            title: t("bar.volume"),
            onChange: (event) => {
              const volume = Number(event.target.value);
              engine2.setVolume(volume);
              actLater({ action: "volume", volume });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: eqOpen ? "mt-chip mt-chip-on" : "mt-chip",
            onClick: () => setEqOpen((open) => !open),
            children: "EQ"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: loginOpen ? "mt-chip mt-chip-on" : "mt-chip",
            onClick: () => setLoginOpen((open) => !open),
            children: snapshot?.auth?.loggedIn ? snapshot.auth.profile?.nickname || t("login.me") : t("login.enter")
          }
        ),
        snapshot?.auth?.loggedIn ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: logoutArmed ? "mt-chip mt-chip-danger" : "mt-chip mt-chip-quiet",
            title: t("login.logoutHint"),
            onClick: async () => {
              if (!logoutArmed) {
                setLogoutArmed(true);
                setTimeout(() => setLogoutArmed(false), 3e3);
                return;
              }
              setLogoutArmed(false);
              engine2.pause();
              await api.logout().catch(() => {
              });
              await refresh();
            },
            children: logoutArmed ? t("login.logoutConfirm") : t("login.logoutShort")
          }
        ) : null
      ] })
    ] })
  ] });
}

// client/src/track-card.jsx
var import_react4 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
function TrackCard({ block, t }) {
  const [added, setAdded] = (0, import_react4.useState)(() => /* @__PURE__ */ new Set());
  const [busy, setBusy] = (0, import_react4.useState)(false);
  if (block.phase !== "result") {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "mt-card mt-card-pending", children: t("card.searching") });
  }
  if (block.isError) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "mt-card mt-card-error", children: t("card.failed") });
  }
  const tracks = block.meta?.tracks || [];
  if (tracks.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "mt-card mt-card-pending", children: block.meta?.message || t("card.empty") });
  }
  function add(track) {
    setBusy(true);
    api.player({ action: "add", tracks: [track] }).then(() => setAdded((current) => new Set(current).add(track.id))).catch(() => {
    }).finally(() => setBusy(false));
  }
  function playAll() {
    setBusy(true);
    api.player({ action: "set-queue", tracks, play: true }).catch(() => {
    }).finally(() => setBusy(false));
  }
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "mt-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "mt-card-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "mt-card-title", children: block.meta?.message || t("card.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "mt-card-count", children: tracks.length }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "mt-card-action", disabled: busy, onClick: playAll, children: t("card.playAll") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("ul", { className: "mt-card-list", children: tracks.map((track, index) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "mt-card-index", children: index + 1 }),
      track.cover ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("img", { className: "mt-card-cover", src: track.cover, alt: "", loading: "lazy" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "mt-card-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "mt-card-name", title: track.name, children: track.name }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "mt-card-sub", children: [track.artists, track.album].filter(Boolean).join(" \xB7 ") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "mt-card-reason", children: track.reason }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "mt-card-add",
          title: t("card.add"),
          disabled: busy || added.has(track.id),
          onClick: () => add(track),
          children: added.has(track.id) ? "\u2713" : "+"
        }
      )
    ] }, `${track.id}-${index}`)) })
  ] });
}

// client/src/styles.js
var CSS = `
.mt-dock {
  position: relative;
  z-index: 0;
  box-sizing: border-box;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 952px);
  margin: 0 auto calc(-1 * var(--dsh-composer-stack-gap, 6px));
  border-radius: var(--dsw-radius-panel, 28px) var(--dsw-radius-panel, 28px) 0 0;
  background: linear-gradient(
    to bottom,
    var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.10)) 0%,
    var(--dsw-specific-input-major, rgba(127, 127, 127, 0.06)) 62%
  );
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12.5px;
  line-height: 1.35;
}
.mt-dock::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  height: calc(var(--dsw-radius-panel, 28px) + 2px);
  background: var(--dsw-specific-input-major, rgba(127, 127, 127, 0.06));
  z-index: -1;
}

/* ---- \u4E3B\u884C ---- */
.mt-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
}
.mt-now {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 0 1 260px;
  min-width: 0;
}
.mt-cover {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: calc(var(--dsw-radius-sm, 8px) + 2px);
  object-fit: cover;
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.14));
}
.mt-cover-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
}
.mt-titles { min-width: 0; }
.mt-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #1f2328);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-artist {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---- \u4F20\u8F93\u63A7\u5236 ---- */
.mt-transport {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.mt-dock button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font: inherit;
  color: var(--dsw-alias-label-secondary, #444);
  background: transparent;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.mt-dock button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-primary, #111);
}
.mt-dock button:disabled { opacity: 0.4; cursor: default; }
.mt-transport button {
  width: 28px;
  height: 28px;
  font-size: 12px;
}
.mt-play {
  width: 30px !important;
  height: 30px !important;
  font-size: 12px !important;
  color: var(--dsw-alias-label-on-color, #fff) !important;
  background: var(--dsw-alias-brand-primary, #3b82f6) !important;
}
.mt-play:hover:not(:disabled) {
  background: var(--dsw-alias-brand-primary, #3b82f6) !important;
  color: var(--dsw-alias-label-on-color, #fff) !important;
  opacity: 0.88;
}

/* ---- \u8FDB\u5EA6 ---- */
.mt-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 96px;
  max-width: 420px;
}
.mt-progress input {
  width: 100%;
  height: 4px;
  accent-color: var(--dsw-alias-brand-primary, #3b82f6);
  cursor: pointer;
}
.mt-progress input:disabled { cursor: default; opacity: 0.6; }
.mt-time {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  white-space: nowrap;
}

/* ---- \u53F3\u4FA7 ---- */
.mt-side {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
  margin-left: auto;
}
.mt-chip {
  height: 24px;
  padding: 0 9px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}
.mt-chip-on {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.16)) !important;
  color: var(--dsw-alias-label-primary, #111) !important;
}
/* \u9000\u51FA\u767B\u5F55\uFF1A\u5E73\u65F6\u4F4E\u8C03\uFF0C\u70B9\u4E00\u6B21\u53D8\u7EA2\u8981\u4E8C\u6B21\u786E\u8BA4\uFF0C\u907F\u514D\u8BEF\u89E6\u3002 */
.mt-chip-quiet {
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9)) !important;
}
.mt-chip-quiet:hover {
  color: var(--dsw-alias-label-primary, #111) !important;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.16)) !important;
}
.mt-chip-danger {
  color: #fff !important;
  background: #d93b3b !important;
  border-color: #d93b3b !important;
}
.mt-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  padding: 0 2px;
}
.mt-volume {
  width: 54px;
  height: 4px;
  accent-color: var(--dsw-alias-label-secondary, #666);
  cursor: pointer;
}

/* ---- \u63D0\u793A / \u9762\u677F ---- */
.mt-gesture, .mt-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  font-size: 11.5px;
}
.mt-error { color: var(--dsw-alias-label-danger, #d1242f); }
.mt-gesture button {
  height: 24px;
  padding: 0 10px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)) !important;
}
.mt-eq, .mt-login {
  padding: 9px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
}
.mt-eq-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-bottom: 9px;
}
.mt-eq-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mt-eq-group-label {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
}
.mt-eq-preset {
  height: 22px;
  padding: 0 8px !important;
  font-size: 11px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}
.mt-eq-bands { display: flex; align-items: flex-end; gap: 6px; }
.mt-eq-band {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  flex: 1 1 0;
  min-width: 0;
}
.mt-eq-band input {
  -webkit-appearance: slider-vertical;
  appearance: slider-vertical;
  writing-mode: vertical-lr;
  width: 16px;
  height: 64px;
  accent-color: var(--dsw-alias-brand-primary, #3b82f6);
}
.mt-eq-value {
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
}
.mt-eq-freq {
  font-size: 9.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
  white-space: nowrap;
}
.mt-eq-actions { display: flex; justify-content: flex-end; margin-top: 2px; }
.mt-eq-actions button {
  height: 22px;
  padding: 0 9px !important;
  font-size: 11px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}

/* ---- \u767B\u5F55 ---- */
.mt-login { display: flex; align-items: center; gap: 10px; }
.mt-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  object-fit: cover;
}
.mt-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10.5px;
  color: var(--dsw-alias-label-secondary, #555);
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.16));
}
.mt-login-name { font-size: 12px; font-weight: 600; }
.mt-login > button, .mt-login-hint button {
  height: 24px;
  padding: 0 10px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)) !important;
}
.mt-login-scan { display: flex; gap: 12px; align-items: center; }
.mt-qr {
  width: 116px;
  height: 116px;
  border-radius: calc(var(--dsw-radius-sm, 8px));
  background: #fff;
  padding: 4px;
}
.mt-login-hint p {
  margin: 0 0 6px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, #555);
}

/* ---- \u7ED3\u679C\u5361\u7247 ---- */
.mt-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  border-radius: var(--dsw-radius-md, 12px);
  padding: 9px 11px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.05));
  color: var(--dsw-alias-label-primary, #1f2328);
}
.mt-card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; }
.mt-card-title { font-size: 12.5px; font-weight: 600; }
.mt-card-count {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  font-variant-numeric: tabular-nums;
}
.mt-card-action {
  margin-left: auto;
  height: 24px;
  padding: 0 10px;
  font-size: 11.5px;
  font: inherit;
  color: var(--dsw-alias-label-primary, #111);
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 999px;
  cursor: pointer;
}
.mt-card-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.mt-card-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1px; }
.mt-card-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px;
  border-radius: calc(var(--dsw-radius-sm, 8px));
}
.mt-card-list li:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.10)); }
.mt-card-index {
  width: 16px;
  text-align: right;
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
  font-variant-numeric: tabular-nums;
}
.mt-card-cover { width: 30px; height: 30px; border-radius: calc(var(--dsw-radius-sm, 8px) - 2px); object-fit: cover; flex: 0 0 30px; }
.mt-card-meta { min-width: 0; flex: 0 1 auto; }
.mt-card-name {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-sub {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-reason {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-add {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  font: inherit;
  color: var(--dsw-alias-label-secondary, #444);
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.2));
  border-radius: 999px;
  cursor: pointer;
}
.mt-card-add:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.mt-card-add:disabled { opacity: 0.55; cursor: default; }
.mt-card-pending, .mt-card-error {
  padding: 7px 11px;
  font-size: 11.5px;
  border: 1px dashed var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
}
.mt-card-error { color: var(--dsw-alias-label-danger, #d1242f); }
`;

// client/src/index.jsx
var zh = {
  "bar.emptyTitle": "\u8FD8\u6CA1\u6709\u5728\u542C\u7684\u6B4C",
  "bar.emptyHint": "\u8BD5\u7740\u8BF4\uFF1A\u6DF1\u591C\u5199\u4EE3\u7801\u542C\u7684\u6B4C\uFF0C8 \u9996",
  "bar.play": "\u64AD\u653E",
  "bar.pause": "\u6682\u505C",
  "bar.prev": "\u4E0A\u4E00\u9996",
  "bar.next": "\u4E0B\u4E00\u9996",
  "bar.mode": "\u64AD\u653E\u6A21\u5F0F",
  "bar.queue": "\u961F\u5217\u4E2D\u7684\u6B4C\u66F2\u6570",
  "bar.volume": "\u97F3\u91CF",
  "bar.gesture": "\u70B9\u51FB\u8FD9\u91CC\u5F00\u59CB\u64AD\u653E",
  "mode.sequential": "\u987A\u5E8F",
  "mode.repeat-one": "\u5355\u66F2",
  "mode.shuffle": "\u968F\u673A",
  "eq.reset": "\u56DE\u5230\u539F\u58F0",
  "login.enter": "\u767B\u5F55",
  "login.me": "\u6211\u7684",
  "login.scan": "\u626B\u7801\u767B\u5F55\u7F51\u6613\u4E91",
  "login.starting": "\u6B63\u5728\u83B7\u53D6\u4E8C\u7EF4\u7801\u2026",
  "login.qrAlt": "\u7F51\u6613\u4E91\u767B\u5F55\u4E8C\u7EF4\u7801",
  "login.refresh": "\u5237\u65B0\u4E8C\u7EF4\u7801",
  "login.loggedIn": "\u5DF2\u767B\u5F55",
  "login.logout": "\u9000\u51FA",
  "login.logoutShort": "\u9000\u51FA\u767B\u5F55",
  "login.logoutConfirm": "\u786E\u8BA4\u9000\u51FA\uFF1F",
  "login.logoutHint": "\u6E05\u9664\u672C\u5730\u4FDD\u5B58\u7684\u7F51\u6613\u4E91\u767B\u5F55\u51ED\u636E",
  "card.searching": "\u6B63\u5728\u6309\u8BED\u5883\u68C0\u7D22\u2026",
  "card.failed": "\u8FD9\u6B21\u68C0\u7D22\u5931\u8D25\u4E86\uFF0C\u53EF\u4EE5\u518D\u8BF4\u4E00\u6B21\u6216\u6362\u4E2A\u8BF4\u6CD5\u3002",
  "card.empty": "\u6CA1\u6709\u627E\u5230\u5408\u9002\u7684\u6B4C\u3002",
  "card.title": "\u4E3A\u4F60\u6311\u4E86\u4E00\u6279",
  "card.playAll": "\u5168\u90E8\u64AD\u653E",
  "card.add": "\u52A0\u5165\u961F\u5217"
};
var en = {
  "bar.emptyTitle": "Nothing playing yet",
  "bar.emptyHint": "Try: quiet songs for late-night coding, 8 tracks",
  "bar.play": "Play",
  "bar.pause": "Pause",
  "bar.prev": "Previous",
  "bar.next": "Next",
  "bar.mode": "Playback mode",
  "bar.queue": "Tracks in queue",
  "bar.volume": "Volume",
  "bar.gesture": "Click to start playback",
  "mode.sequential": "In order",
  "mode.repeat-one": "Repeat one",
  "mode.shuffle": "Shuffle",
  "eq.reset": "Reset to flat",
  "login.enter": "Sign in",
  "login.me": "Account",
  "login.scan": "Scan to sign in to NetEase",
  "login.starting": "Fetching QR code\u2026",
  "login.qrAlt": "NetEase sign-in QR code",
  "login.refresh": "Refresh QR code",
  "login.loggedIn": "Signed in",
  "login.logout": "Sign out",
  "login.logoutShort": "Sign out",
  "login.logoutConfirm": "Confirm?",
  "login.logoutHint": "Delete the NetEase credential stored on this machine",
  "card.searching": "Searching by mood\u2026",
  "card.failed": "This search failed. Try again or rephrase.",
  "card.empty": "Nothing suitable found.",
  "card.title": "Picked for you",
  "card.playAll": "Play all",
  "card.add": "Add to queue"
};
function injectStyles() {
  const style = document.createElement("style");
  style.setAttribute("data-moodtune", "");
  style.textContent = CSS;
  document.head.appendChild(style);
  return () => style.remove();
}
var plugin = {
  name: "moodtune",
  inject: ["slots", "locale"],
  apply(ctx) {
    ctx.effect(() => ctx.locale.register("moodtune", { zh, en }), "moodtune: locale");
    ctx.effect(() => injectStyles(), "moodtune: styles");
    ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
      name: "conversation.input.dock",
      id: "moodtune-player",
      order: 20,
      locale: "moodtune"
    }, PlayerBar));
    ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
      name: "tool.call.toolview",
      key: "moodtune_search",
      locale: "moodtune"
    }, TrackCard));
  }
};
var index_default = plugin;

    return module.exports.default || module.exports;
  },
});

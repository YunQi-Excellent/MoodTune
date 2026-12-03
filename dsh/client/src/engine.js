import { createAudioGraph } from '../../vendor/app/audio/graph.js';
import { defaultEq } from '../../vendor/core/eq.js';

/**
 * 音频引擎：整个页面只有一个。
 *
 * 它不挂在 React 组件里，而是模块级单例——面板收起、切换会话、甚至
 * 播放条被卸载都不应该让音乐停下来。真正的中断只来自浏览器策略或关页面。
 */
let engine = null;

export function getEngine() {
  if (!engine) engine = createEngine();
  return engine;
}

function createEngine() {
  const audio = new Audio();
  audio.preload = 'auto';
  audio.crossOrigin = 'anonymous';

  let audioCtx = null;
  let graph = null;
  let currentId = null;
  let eq = defaultEq();
  let effects = null;
  const endedHandlers = new Set();
  const timeHandlers = new Set();

  audio.addEventListener('ended', () => {
    for (const handler of endedHandlers) {
      try {
        handler();
      } catch {}
    }
  });

  audio.addEventListener('timeupdate', () => {
    for (const handler of timeHandlers) {
      try {
        handler(audio.currentTime * 1000, audio.duration ? audio.duration * 1000 : 0);
      } catch {}
    }
  });

  function ensureGraph() {
    if (graph) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) throw new Error('当前浏览器不支持 Web Audio');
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
    if (audioCtx?.state === 'suspended') await audioCtx.resume();
    await audio.play();
  }

  function pause() {
    audio.pause();
  }

  function seek(positionMs) {
    if (!Number.isFinite(positionMs)) return;
    try {
      audio.currentTime = Math.max(positionMs, 0) / 1000;
    } catch {}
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
      return audio.currentTime * 1000;
    },
    get durationMs() {
      return Number.isFinite(audio.duration) ? audio.duration * 1000 : 0;
    },
  };
}

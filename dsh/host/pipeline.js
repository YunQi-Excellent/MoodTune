import { createTimeoutSignal, isAbortError } from '../vendor/core/abort.js';
import { INTENT_CONFIG } from '../vendor/core/constants.js';
import { extractJson } from '../vendor/core/json.js';
import { trackKey } from '../vendor/core/track.js';
import {
  coarseFilter,
  dedupByWeight,
  executeQuery,
  normalizePlan,
  selectPicks,
} from '../vendor/agent/recommendation.js';
import { DECIDE_SYSTEM, RERANK_SYSTEM } from '../vendor/agent/prompts.js';

const DECIDE_TIMEOUT_MS = 25000;
const RERANK_MIN_REMAINING_MS = 6000;
const QUERY_CONCURRENCY = 3;

function priorRoundBlock(lastRound) {
  if (!lastRound || !lastRound.topic) return '';
  const heard = Array.isArray(lastRound.picks) ? lastRound.picks.slice(0, 12) : [];
  const names = heard.map(item => `${item.name}${item.artists ? ` - ${item.artists}` : ''}`).join('；');
  return `\n\n【上一轮】主题：${lastRound.topic}${names ? `\n上一轮已给出的歌：${names}` : ''}`;
}

function compactCandidate(song) {
  return {
    id: song.id,
    name: song.name,
    artists: song.artists,
    album: song.album,
    durationMs: song.durationMs,
  };
}

/** 简单工作池：并发跑检索动作，单路失败只丢这一路。 */
async function runQueries(queries, provider, signal) {
  const results = [];
  const errors = [];
  let cursor = 0;

  async function worker() {
    while (cursor < queries.length) {
      const index = cursor++;
      const query = queries[index];
      try {
        const tracks = await executeQuery(query, provider, { signal });
        results.push(...tracks);
      } catch (error) {
        if (isAbortError(error) || signal?.aborted) throw error;
        errors.push({ tool: query?.tool, keyword: query?.keyword, message: error?.message || String(error) });
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(QUERY_CONCURRENCY, queries.length) }, worker));
  return { tracks: results, errors };
}

/**
 * 四阶段检索：规划 → 执行 → 粗筛 → 精排。
 *
 * 与浏览器扩展保持同一套设计：模型只调用两次，中间的检索和过滤全在本地完成，
 * 所以模型永远看不到几百首原始数据。
 *
 * @param {{
 *   need: string,
 *   provider: object,
 *   complete: (args: {system: string, user: string, signal?: AbortSignal, timeoutMs?: number}) => Promise<string>,
 *   excludeIds?: Set<string>,
 *   lastRound?: {topic?: string, picks?: Array<object>} | null,
 *   budgetMs?: number,
 *   signal?: AbortSignal,
 *   onPhase?: (phase: string, detail?: object) => void,
 * }} options
 */
export async function runSearch({
  need,
  provider,
  complete,
  excludeIds = new Set(),
  lastRound = null,
  budgetMs = INTENT_CONFIG.searchBudgetMs,
  signal,
  onPhase = () => {},
} = {}) {
  if (!provider) throw new Error('runSearch 需要 provider');
  if (typeof complete !== 'function') throw new Error('runSearch 需要 complete');

  const startedAt = Date.now();
  const deadline = startedAt + budgetMs;
  const timings = { decide: 0, execute: 0, rerank: 0 };
  const remaining = () => deadline - Date.now();

  // ---- 阶段 1：意图 + 检索规划（一次调用）----
  onPhase('decide');
  const decideStart = Date.now();
  const decideTimeout = createTimeoutSignal(
    signal,
    Math.min(DECIDE_TIMEOUT_MS, Math.max(remaining(), 1000)),
  );

  let decision;
  try {
    const raw = await complete({
      system: DECIDE_SYSTEM,
      user: `${need}${priorRoundBlock(lastRound)}`,
      signal: decideTimeout.signal,
      timeoutMs: Math.min(DECIDE_TIMEOUT_MS, Math.max(remaining(), 1000)),
    });
    decision = extractJson(raw);
  } finally {
    decideTimeout.cancel();
    timings.decide = Date.now() - decideStart;
  }

  if (!decision) throw new Error('模型没有给出有效的决策结果');
  if (decision.mode && decision.mode !== 'search') {
    return {
      mode: decision.mode,
      reply: decision.reply || '',
      payload: decision.payload || {},
      picks: [],
      stats: { candidates: 0, filtered: 0, errors: [] },
      timings,
    };
  }

  const plan = normalizePlan(decision);
  onPhase('execute', { queries: plan.queries });

  // ---- 阶段 2：并发检索 ----
  const execStart = Date.now();
  let tracks = [];
  let queryErrors = [];
  try {
    const result = await runQueries(plan.queries, provider, signal);
    tracks = result.tracks;
    queryErrors = result.errors;
  } finally {
    timings.execute = Date.now() - execStart;
  }

  if (tracks.length === 0) {
    throw new Error(queryErrors.length
      ? `检索全部失败：${queryErrors[0].message}`
      : '没有检索到任何歌曲');
  }

  // ---- 阶段 3：去重 + 排除 + 粗筛 ----
  let candidates = dedupByWeight(tracks);
  const before = candidates.length;
  if (excludeIds.size > 0) {
    candidates = candidates.filter((song) => {
      const key = trackKey(song) || String(song.id);
      return !excludeIds.has(key) && !excludeIds.has(String(song.id));
    });
  }
  candidates = coarseFilter(candidates, plan.filters, plan.targetCount);

  // ---- 阶段 4：精排（预算不足就跳过）----
  let picks;
  let rerankSkipped = false;
  if (remaining() >= RERANK_MIN_REMAINING_MS && candidates.length > 0) {
    onPhase('rerank', { candidates: candidates.length });
    const rerankStart = Date.now();
    const rerankTimeout = createTimeoutSignal(signal, remaining());
    try {
      const raw = await complete({
        system: RERANK_SYSTEM,
        user: `需求：${need}\n目标数量：${plan.targetCount}\n候选：\n${JSON.stringify(candidates.map(compactCandidate))}`,
        signal: rerankTimeout.signal,
        timeoutMs: remaining(),
      });
      const parsed = extractJson(raw);
      picks = selectPicks(parsed?.picks, candidates, plan.targetCount);
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) throw error;
      picks = candidates.slice(0, plan.targetCount);
      rerankSkipped = true;
    } finally {
      rerankTimeout.cancel();
      timings.rerank = Date.now() - rerankStart;
    }
  } else {
    picks = candidates.slice(0, plan.targetCount);
    rerankSkipped = true;
  }

  return {
    mode: 'search',
    plan,
    picks,
    candidates: candidates.map(compactCandidate),
    stats: {
      candidates: before,
      filtered: candidates.length,
      errors: queryErrors,
      rerankSkipped,
      topic: plan.topic || '',
    },
    timings,
  };
}

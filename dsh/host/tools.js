import { runSearch } from './pipeline.js';
import { tuneEq } from '../vendor/agent/eq-tuner.js';

/**
 * 本地版的 `defineTool`。
 *
 * 官方实现在 `@deepseek-ai/dsh-tools` 里，但第三方插件无法 import 它
 * （模块解析只覆盖 DSH 安装目录）。它做的事其实就是「把作者态参数表编译成
 * JSON Schema + 声明 output + 返回 execute」，这里照做，只是不做入参校验：
 * 本插件的 execute 会对每个字段自己做 String/Number 归一化。
 */
function compileParameters(spec) {
  const properties = {};
  const required = [];
  for (const [key, value] of Object.entries(spec)) {
    const { required: isRequired, ...rest } = value;
    properties[key] = rest;
    if (isRequired === true) required.push(key);
  }
  return {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

function defineTool({ name, description, parameters, output, timeoutMs, execute }) {
  return {
    name,
    description,
    parameters: compileParameters(parameters),
    output,
    ...(Number.isFinite(timeoutMs) ? { timeoutMs } : {}),
    execute,
  };
}

const trackProperties = {
  id: { type: 'string' },
  name: { type: 'string' },
  artists: { type: 'string' },
  album: { type: 'string' },
  durationMs: { type: 'integer' },
  cover: { type: 'string' },
  link: { type: 'string' },
  reason: { type: 'string' },
};

function toTextLines(tracks) {
  return tracks
    .map((track, index) => `${index + 1}. ${track.name} — ${track.artists} [id:${track.id}]${track.reason ? `（${track.reason}）` : ''}`)
    .join('\n');
}

function normalizeTrack(track) {
  return {
    id: String(track.id ?? ''),
    name: String(track.name ?? ''),
    artists: String(track.artists ?? ''),
    album: String(track.album ?? ''),
    durationMs: Number(track.durationMs) || 0,
    cover: String(track.cover ?? ''),
    link: String(track.link ?? ''),
    reason: String(track.reason ?? ''),
  };
}

/**
 * 三个模型可见的工具。
 *
 * 检索严格沿用扩展的四阶段管线：规划 → 并发检索 → 粗筛 → 精排，
 * 模型只调用两次，中间的检索和过滤都在 Host 本地完成。
 */
export function registerTools({ ctx, deps }) {
  const { session, netease, store, llm, config } = deps;
  const disposers = [];

  disposers.push(ctx.tools.register(defineTool({
    name: 'moodtune_search',
    description: [
      '按「语境」而不是歌名找歌：用户说想听什么场景/氛围/心情时调用（例如"深夜写代码听的"、"跑步时听的"）。',
      '内部会做多路检索 + 粗筛 + 精排，返回一小批带推荐理由的候选，并已记录为「会话歌单」。',
      '用户点名具体作品/歌手时可以照常调用（如"周杰伦的晴天"）。',
      '返回结果只是候选，不会自动播放；要播放请接着调用 moodtune_player。',
    ].join(''),
    parameters: {
      query: {
        type: 'string',
        required: true,
        description: '用户的原始需求，尽量保留原话里的氛围、场景、限定词，不要改写成关键词列表。',
      },
      count: {
        type: 'integer',
        description: '想要几首，5-20，默认 10。用户说了数量就传（"来 8 首" → 8）。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          mode: { type: 'string' },
          message: { type: 'string' },
          tracks: {
            type: 'array',
            items: { type: 'object', additionalProperties: false, properties: trackProperties },
          },
        },
      },
      render(args, value) {
        if (!value.tracks?.length) {
          return [{ type: 'text', text: value.message || '没有找到合适的歌曲。' }];
        }
        return [{
          type: 'text',
          text: `找到 ${value.tracks.length} 首：\n${toTextLines(value.tracks)}`,
        }];
      },
      presentationMeta(args, value) {
        return { tracks: value.tracks, message: value.message, mode: value.mode };
      },
    },
    timeoutMs: 70000,
    async execute(args, exec) {
      const sessionId = exec.agent?.id || 'standalone';
      const queue = store.player().queue || [];
      const excludeIds = new Set(queue.map(track => String(track.id)));
      const lastRound = store.lastRound(sessionId);

      const result = await runSearch({
        need: String(args.query || '').trim(),
        provider: netease.provider,
        complete: completeArgs => llm.complete({ ...completeArgs, agent: exec.agent }),
        excludeIds,
        lastRound,
        budgetMs: Number(config.searchBudgetMs) || 60000,
        signal: exec.signal,
      });

      if (result.mode !== 'search') {
        return {
          ok: true,
          mode: result.mode,
          message: result.reply || '',
          tracks: [],
        };
      }

      const limit = Number.isFinite(Number(args.count))
        ? Math.min(Math.max(Number(args.count), 5), 20)
        : result.picks.length;
      const tracks = result.picks.slice(0, limit).map(normalizeTrack);

      await store.setLastRound(sessionId, {
        need: String(args.query || ''),
        topic: result.stats.topic,
        picks: tracks,
        candidates: result.candidates,
        updatedAt: Date.now(),
      });

      return {
        ok: true,
        mode: 'search',
        message: result.stats.rerankSkipped ? '已按检索结果给出（未精排）' : '已按你的描述精挑了一批',
        tracks,
      };
    },
  })));

  disposers.push(ctx.tools.register(defineTool({
    name: 'moodtune_player',
    description: [
      '控制 MoodTune 播放器：播放/加入队列/下一首/上一首/暂停/继续/查看状态。',
      '播放某几首歌时传 trackIds（来自 moodtune_search 的结果）；不传则播放当前队列。',
      '播放器是全局的，不会因为用户切换会话而中断。',
    ].join(''),
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['play', 'add', 'next', 'prev', 'pause', 'resume', 'status', 'clear'],
        description: 'play=播放这些歌；add=加入队列；next/prev=切歌；pause/resume=暂停/继续；status=查看状态；clear=清空队列。',
      },
      trackIds: {
        type: 'array',
        items: { type: 'string' },
        description: '要操作的歌曲 ID，通常来自 moodtune_search 的结果。不传则对当前队列操作。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          playing: { type: 'boolean' },
          index: { type: 'integer' },
          total: { type: 'integer' },
          current: { type: 'string' },
        },
      },
      render(args, value) {
        const suffix = value.current ? `：${value.current}` : '';
        return [{ type: 'text', text: `${value.playing ? '正在播放' : '已暂停'}（${value.index + 1}/${value.total}）${suffix}` }];
      },
      presentationMeta(args, value) {
        return value;
      },
    },
    timeoutMs: 20000,
    async execute(args, exec) {
      const sessionId = exec.agent?.id || 'standalone';
      const lastRound = store.lastRound(sessionId);
      const catalog = [
        ...(lastRound?.picks || []),
        ...(lastRound?.candidates || []),
        ...(store.player().queue || []),
      ];
      const byId = new Map(catalog.map(track => [String(track.id), track]));
      const wanted = Array.isArray(args.trackIds) ? args.trackIds.map(String) : [];
      const tracks = wanted.map(id => byId.get(id)).filter(Boolean);

      const action = String(args.action || 'status');
      const player = store.player();
      let next = player;

      if (action === 'play' && tracks.length > 0) {
        next = await store.updatePlayer({
          queue: tracks,
          index: 0,
          positionMs: 0,
          playing: true,
        });
      } else if (action === 'play') {
        next = await store.updatePlayer({ playing: true });
      } else if (action === 'add' && tracks.length > 0) {
        const seen = new Set((player.queue || []).map(track => String(track.id)));
        const additions = tracks.filter(track => !seen.has(String(track.id)));
        next = await store.updatePlayer({ queue: [...(player.queue || []), ...additions] });
      } else if (action === 'next' || action === 'prev') {
        const stepped = await applyStep(store, player, action === 'prev' ? -1 : 1);
        next = stepped.player;
      } else if (action === 'pause') {
        next = await store.updatePlayer({ playing: false });
      } else if (action === 'resume') {
        next = await store.updatePlayer({ playing: true });
      } else if (action === 'clear') {
        next = await store.updatePlayer({ queue: [], index: 0, playing: false, positionMs: 0 });
      }

      const current = next.queue?.[next.index];
      return {
        ok: true,
        playing: Boolean(next.playing),
        index: Number(next.index) || 0,
        total: Array.isArray(next.queue) ? next.queue.length : 0,
        current: current ? `${current.name} — ${current.artists}` : '',
      };
    },
  })));

  disposers.push(ctx.tools.register(defineTool({
    name: 'moodtune_eq',
    description: '按自然语言描述调整 10 段均衡器（例如"低频再轻一点，人声清晰些"）。返回调整后的完整 EQ 参数。',
    parameters: {
      prompt: {
        type: 'string',
        required: true,
        description: '用户的听感描述，保留原话。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          reason: { type: 'string' },
          preampDb: { type: 'number' },
          bands: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                frequencyHz: { type: 'number' },
                gainDb: { type: 'number' },
              },
            },
          },
        },
      },
      render(args, value) {
        return [{ type: 'text', text: `已调整 EQ：${value.reason || ''}` }];
      },
      presentationMeta(args, value) {
        return { reason: value.reason };
      },
    },
    timeoutMs: 60000,
    async execute(args, exec) {
      const result = await tuneEq({
        llm: llm.streamAdapter(exec.agent),
        userNeed: String(args.prompt || '').trim(),
        currentEq: store.eq(),
        signal: exec.signal,
      });
      await store.setEq(result.eq);
      return {
        ok: true,
        reason: result.reason || '',
        preampDb: Number(result.eq?.preampDb) || 0,
        bands: (result.eq?.bands || []).map(band => ({
          frequencyHz: Number(band.frequencyHz) || 0,
          gainDb: Number(band.gainDb) || 0,
        })),
      };
    },
  })));

  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {}
    }
  };
}

/** 工具里的 next/prev 复用路由的索引规则：抽成小函数避免两套逻辑。 */
async function applyStep(store, player, delta) {
  const total = player.queue?.length || 0;
  let index = player.index;
  if (total > 0) {
    if (player.mode === 'repeat-one' && delta > 0) index = player.index;
    else if (player.mode === 'shuffle' && total > 1) {
      while (index === player.index) index = Math.floor(Math.random() * total);
    } else index = Math.min(Math.max(player.index + delta, 0), total - 1);
  }
  const next = await store.updatePlayer({ index, playing: true, positionMs: 0 });
  return { player: next };
}

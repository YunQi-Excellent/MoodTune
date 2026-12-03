import { Readable } from 'node:stream';

const MAX_BODY_BYTES = 256 * 1024;
const URL_CACHE_TTL_MS = 10 * 60 * 1000;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  });
  res.end(body);
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('请求体过大');
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('请求体不是合法 JSON');
  }
}

/** 顺序 / 单曲循环 / 随机 三种模式的「下一首是谁」，只算索引。 */
function nextIndex(player, delta) {
  const total = player.queue.length;
  if (total === 0) return 0;
  if (player.mode === 'repeat-one') return player.index;
  if (player.mode === 'shuffle') {
    if (total === 1) return 0;
    let index = player.index;
    while (index === player.index) index = Math.floor(Math.random() * total);
    return index;
  }
  const next = player.index + delta;
  if (next < 0) return 0;
  if (next >= total) return total - 1;
  return next;
}

/**
 * 客户端与工具共用的 HTTP 入口。
 *
 * 走同一个同源前缀 `/moodtune`：面板 fetch、音频代理、以及（后续的）卡片按钮
 * 都从这里进 Host，避免出现两套操作逻辑。
 */
export function registerRoutes({ ctx, deps }) {
  const { session, login, netease, store, config } = deps;
  const urlCache = new Map();

  async function resolveStreamUrl(id) {
    const cached = urlCache.get(id);
    if (cached && Date.now() - cached.at < URL_CACHE_TTL_MS) return cached.url;
    const url = await netease.provider.resolveStreamUrl({ id });
    urlCache.set(id, { url, at: Date.now() });
    return url;
  }

  // 匿名访问也会拿到 NMTID 之类的 Cookie，只有 MUSIC_U 才代表真的登录了。
  function hasMusicU() {
    return /(^|;\s*)MUSIC_U=/.test(session.cookie || '');
  }

  function authSnapshot() {
    return {
      loggedIn: hasMusicU(),
      profile: session.profile,
    };
  }

  async function handlePlayer(body) {
    const action = String(body.action || '');
    const player = store.player();
    const queue = Array.isArray(player.queue) ? player.queue : [];

    if (action === 'add') {
      const incoming = Array.isArray(body.tracks) ? body.tracks.filter(Boolean) : [];
      const seen = new Set(queue.map(track => String(track.id)));
      const added = incoming.filter(track => !seen.has(String(track.id)));
      const nextQueue = [...queue, ...added];
      const shouldPlay = body.play === true && queue.length === 0;
      const next = await store.updatePlayer({
        queue: nextQueue,
        index: shouldPlay ? 0 : player.index,
        playing: shouldPlay ? true : player.playing,
      });
      return { player: next, added: added.length };
    }

    if (action === 'set-queue') {
      const incoming = Array.isArray(body.tracks) ? body.tracks : [];
      const index = Math.min(Math.max(Number(body.index) || 0, 0), Math.max(incoming.length - 1, 0));
      const next = await store.updatePlayer({
        queue: incoming,
        index,
        positionMs: 0,
        playing: body.play === true,
      });
      return { player: next };
    }

    if (action === 'play-index') {
      const index = Math.min(Math.max(Number(body.index) || 0, 0), Math.max(queue.length - 1, 0));
      const next = await store.updatePlayer({ index, playing: true, positionMs: 0 });
      return { player: next };
    }

    if (action === 'toggle') {
      const next = await store.updatePlayer({ playing: !player.playing });
      return { player: next };
    }

    if (action === 'next' || action === 'prev' || action === 'ended') {
      const delta = action === 'prev' ? -1 : 1;
      const index = nextIndex(player, delta);
      const atEnd = index === player.index && action === 'ended' && player.mode !== 'repeat-one';
      const next = await store.updatePlayer({
        index,
        playing: atEnd ? false : true,
        positionMs: 0,
      });
      return { player: next };
    }

    if (action === 'seek') {
      const next = await store.updatePlayer({ positionMs: Math.max(Number(body.positionMs) || 0, 0) });
      return { player: next };
    }

    if (action === 'volume') {
      const volume = Math.min(Math.max(Number(body.volume) || 0, 0), 1);
      const next = await store.updatePlayer({ volume });
      return { player: next };
    }

    if (action === 'mode') {
      const mode = ['sequential', 'repeat-one', 'shuffle'].includes(body.mode)
        ? body.mode
        : 'sequential';
      const next = await store.updatePlayer({ mode });
      return { player: next };
    }

    if (action === 'clear') {
      const next = await store.updatePlayer({ queue: [], index: 0, playing: false, positionMs: 0 });
      return { player: next };
    }

    throw new Error(`未知的播放器操作：${action}`);
  }

  async function handleAudio(req, res, id) {
    if (!/^\d+$/.test(id)) {
      sendJson(res, 400, { ok: false, error: '歌曲 ID 不合法' });
      return;
    }
    if (!hasMusicU()) {
      sendJson(res, 401, { ok: false, error: '请先在播放条右侧登录网易云' });
      return;
    }

    let url;
    try {
      url = await resolveStreamUrl(id);
    } catch (error) {
      sendJson(res, 502, { ok: false, error: error?.message || '无法获取播放地址' });
      return;
    }

    const headers = {
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      referer: 'https://music.163.com/',
    };
    if (req.headers.range) headers.range = String(req.headers.range);
    if (session.cookie) headers.cookie = session.cookie;

    const upstream = await fetch(url, { headers });
    if (!upstream.ok && upstream.status !== 206) {
      sendJson(res, 502, { ok: false, error: `音频源返回 ${upstream.status}` });
      return;
    }

    const passthrough = {};
    for (const key of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
      const value = upstream.headers.get(key);
      if (value) passthrough[key] = value;
    }
    res.writeHead(upstream.status, passthrough);

    if (req.method === 'HEAD' || !upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body).pipe(res);
  }

  async function handler(req, res) {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const path = url.pathname;

    try {
      // ---- 音频代理 ----
      const audioMatch = path.match(/^\/moodtune\/audio\/([^/]+)$/);
      if (audioMatch) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { allow: 'GET, HEAD' });
          res.end();
          return;
        }
        await handleAudio(req, res, audioMatch[1]);
        return;
      }

      if (!path.startsWith('/moodtune/api/')) {
        sendJson(res, 404, { ok: false, error: 'not found' });
        return;
      }

      const api = path.slice('/moodtune/api/'.length);
      const method = req.method || 'GET';

      if (api === 'state' && method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          player: store.player(),
          eq: store.eq(),
          effects: store.effects(),
          auth: authSnapshot(),
          login: login.snapshot(),
        });
        return;
      }

      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: '请用 POST' });
        return;
      }

      const body = await readJson(req);

      if (api === 'player') {
        const result = await handlePlayer(body);
        sendJson(res, 200, { ok: true, ...result });
        return;
      }

      if (api === 'eq') {
        const result = await store.setEq(body.eq, body.effects);
        sendJson(res, 200, { ok: true, ...result });
        return;
      }

      if (api === 'login/start') {
        const state = await login.start();
        sendJson(res, 200, { ok: true, login: { ...state, loggedIn: false, profile: session.profile } });
        return;
      }

      if (api === 'login/poll') {
        const state = await login.poll();
        if (state.status === 'ok') {
          await store.setAuth({ cookie: session.cookie, profile: session.profile });
        }
        sendJson(res, 200, { ok: true, login: state, auth: authSnapshot() });
        return;
      }

      if (api === 'login/cookie') {
        try {
          const state = await login.loginWithCookie(body.cookie);
          await store.setAuth({ cookie: session.cookie, profile: session.profile });
          sendJson(res, 200, { ok: true, login: state, auth: authSnapshot() });
        } catch (error) {
          sendJson(res, 400, { ok: false, error: error?.message || 'Cookie 登录失败' });
        }
        return;
      }

      if (api === 'login/logout') {
        session.cookie = '';
        session.profile = null;
        login.reset();
        await store.clearAuth();
        sendJson(res, 200, { ok: true, auth: authSnapshot() });
        return;
      }

      sendJson(res, 404, { ok: false, error: `未知接口：${api}` });
    } catch (error) {
      ctx.logger?.warn?.(`[moodtune] ${req.method} ${req.url} 失败：${error?.message || error}`);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: error?.message || String(error) });
      else res.end();
    }
  }

  return ctx.webServer.register({ kind: 'prefix', path: '/moodtune', handler });
}

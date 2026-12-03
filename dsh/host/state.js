import { sessionKey } from './storage.js';

/**
 * 播放器 / EQ / 会话 sidecar 的状态层。
 *
 * 写入走 domain 的写链（先持久化再改内存），读取同步走内存。
 * 这里加一层串行队列，避免连续操作（下一首 + 改音量）交错覆盖。
 */
export function createStateStore({ domain, onChange = async () => {} }) {
  const sessions = domain.table('sessions');
  const secrets = domain.table('secrets');
  let chain = Promise.resolve();

  function enqueue(task) {
    chain = chain.then(task, task);
    return chain;
  }

  function global() {
    return domain.global.get();
  }

  async function commit(next) {
    const value = { ...next, version: (next.version || 0) + 1 };
    await domain.global.set(value);
    await onChange(value);
    return value;
  }

  function player() {
    return global().player;
  }

  function eq() {
    return global().eq;
  }

  function effects() {
    return global().effects;
  }

  async function updatePlayer(patch) {
    const current = global();
    const nextPlayer = { ...current.player, ...patch, updatedAt: Date.now() };
    const next = await enqueue(() => commit({ ...current, player: nextPlayer }));
    return next.player;
  }

  async function setEq(nextEq, nextEffects) {
    const current = global();
    const next = await enqueue(() => commit({
      ...current,
      eq: nextEq,
      effects: nextEffects === undefined ? current.effects : nextEffects,
    }));
    return { eq: next.eq, effects: next.effects };
  }

  function lastRound(sessionId) {
    const record = sessions.get(sessionKey(sessionId));
    return record?.lastRound || null;
  }

  async function setLastRound(sessionId, round) {
    const key = sessionKey(sessionId);
    await enqueue(() => sessions.put(key, { lastRound: round, updatedAt: Date.now() }));
    return round;
  }

  function auth() {
    const record = secrets.get('netease');
    return record || null;
  }

  async function setAuth({ cookie, profile }) {
    const record = { cookie: cookie || '', profile: profile || null, updatedAt: Date.now() };
    await enqueue(() => secrets.put('netease', record));
    return record;
  }

  /** 退出登录：把凭据记录连同磁盘文件一起删掉，不留空壳。 */
  async function clearAuth() {
    await enqueue(() => secrets.delete('netease'));
    return null;
  }

  return {
    player,
    eq,
    effects,
    updatePlayer,
    setEq,
    lastRound,
    setLastRound,
    auth,
    setAuth,
    clearAuth,
  };
}

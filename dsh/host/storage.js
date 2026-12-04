import { chmod, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * 插件数据目录：和 DSH 官方 storage 后端同一个根（`$DSH_HOME/storages/`），
 * 只是不走 domain 服务——第三方插件无法 import `@deepseek-ai/dsh-storage-domain`，
 * 所以这里用纯 JSON 文件实现同样的形状：global 单元 + 按会话分片的记录。
 */

const INITIAL_GLOBAL = {
  player: {
    queue: [],
    index: 0,
    playing: false,
    volume: 0.8,
    mode: 'sequential',
    positionMs: 0,
    updatedAt: 0,
  },
  eq: { enabled: true, preampDb: 0, bands: [] },
  effects: null,
  version: 0,
};

export function moodtuneRoot() {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, 'storages', 'moodtune');
}

export function sessionKey(sessionId) {
  const raw = String(sessionId || 'standalone');
  const safe = raw.replace(/[^A-Za-z0-9_-]/g, '-');
  return safe || 'standalone';
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined;
    return undefined;
  }
}

async function writeJsonAtomic(file, value, mode) {
  const temp = `${file}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  if (mode) await chmod(temp, mode).catch(() => {});
  await rename(temp, file);
}

/**
 * 打开一个「像 domain 一样」的存储句柄：
 *   domain.global.get() / set(value)
 *   domain.table(name).get(key) / put(key, value) / delete(key)
 *   domain.close()
 */
export async function openFileDomain({ root = moodtuneRoot() } = {}) {
  await mkdir(root, { recursive: true });

  const tables = new Map();
  const tableDir = name => join(root, name);

  async function loadTable(name) {
    if (tables.has(name)) return tables.get(name);
    const dir = tableDir(name);
    await mkdir(dir, { recursive: true });
    const records = new Map();
    let entries = [];
    try {
      entries = await readdir(dir);
    } catch {
      entries = [];
    }
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const key = entry.slice(0, -'.json'.length);
      const value = await readJson(join(dir, entry));
      if (value !== undefined) records.set(key, value);
    }
    tables.set(name, records);
    return records;
  }

  const globalFile = join(root, 'global.json');
  let globalValue = await readJson(globalFile);
  if (!globalValue || typeof globalValue !== 'object') {
    // 兼容缺字段的旧文件：只补缺失的顶层字段，不覆盖用户数据。
    globalValue = { ...INITIAL_GLOBAL, ...(globalValue || {}) };
    globalValue.player = { ...INITIAL_GLOBAL.player, ...(globalValue.player || {}) };
    globalValue.eq = { ...INITIAL_GLOBAL.eq, ...(globalValue.eq || {}) };
  }

  let chain = Promise.resolve();

  function enqueue(task) {
    chain = chain.then(task, task);
    return chain;
  }

  const global = {
    get: () => globalValue,
    set: async (value) => {
      globalValue = value;
      await enqueue(() => writeJsonAtomic(globalFile, value));
    },
  };

  function table(name) {
    // `secrets/` 里放的是网易云 MUSIC_U，属于凭据：目录 0700、文件 0600。
    const isSecret = name === 'secrets';
    const mode = isSecret ? 0o600 : undefined;

    return {
      get(key) {
        return tables.get(name)?.get(key);
      },
      async put(key, value) {
        const records = await loadTable(name);
        records.set(key, value);
        await enqueue(() => writeJsonAtomic(join(tableDir(name), `${key}.json`), value, mode));
      },
      async delete(key) {
        const records = await loadTable(name);
        records.delete(key);
        // 必须真的删文件：只删内存映射的话，下次重启又会被读回来。
        await enqueue(() => unlink(join(tableDir(name), `${key}.json`)).catch(() => {}));
      },
      entries() {
        return (tables.get(name) || new Map()).entries();
      },
    };
  }

  // 预热：两个表都先读进来，保证同步读路径可用。
  await loadTable('sessions');
  await loadTable('secrets');
  // 老版本写下的 secrets 是 0664 的明文，这里顺手收紧一次权限。
  await chmod(tableDir('secrets'), 0o700).catch(() => {});
  for (const entry of await readdir(tableDir('secrets')).catch(() => [])) {
    if (entry.endsWith('.json')) await chmod(join(tableDir('secrets'), entry), 0o600).catch(() => {});
  }

  return {
    root,
    global,
    table,
    close: async () => {
      await chain.catch(() => {});
    },
  };
}

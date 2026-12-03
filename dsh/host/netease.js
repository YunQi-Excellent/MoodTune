import { createNeteaseClient } from '../vendor/providers/netease/client.js';
import { createNeteaseProvider } from '../vendor/providers/netease/index.js';
import { NETEASE_BASE_URL } from '../vendor/providers/netease/constants.js';

/**
 * 一份可变的登录态。浏览器扩展靠 `credentials: 'include'` 自动带 Cookie，
 * DSH 的 Host 是独立 Node 进程，拿不到浏览器 Cookie，所以必须自己持有。
 */
export function createSessionState() {
  return {
    /** @type {string} 形如 `MUSIC_U=...; __csrf=...` */
    cookie: '',
    /** @type {{userId?: number|string, nickname?: string, avatarUrl?: string}|null} */
    profile: null,
    updatedAt: 0,
  };
}

/** 把 set-cookie 头和响应体里的 cookie 合并成一条请求头。 */
export function mergeCookies(current, incoming) {
  const jar = new Map();

  const push = (pair) => {
    const text = String(pair || '').split(';')[0].trim();
    const index = text.indexOf('=');
    if (index <= 0) return;
    jar.set(text.slice(0, index), text.slice(index + 1));
  };

  for (const pair of String(current || '').split(';')) push(pair);
  for (const pair of incoming || []) push(pair);

  return [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
}

/**
 * 网易云 HTTP 客户端。契约与 `vendor/providers/netease/http.js` 一致
 * （`requestJson(path, {params, signal})`），区别是每次请求都从 session
 * 读取最新的 Cookie，并把响应里的 Set-Cookie 回写进去。
 */
export function createNeteaseHttp({ session, fetchImpl = globalThis.fetch, baseUrl = NETEASE_BASE_URL } = {}) {
  async function requestJson(path, { params, signal, expectCode = 200 } = {}) {
    const url = path instanceof URL ? path : new URL(path, baseUrl);
    for (const [key, value] of Object.entries(params || {})) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, String(value));
    }

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Referer: 'https://music.163.com/',
      Accept: 'application/json, text/plain, */*',
    };
    if (session?.cookie) headers.Cookie = session.cookie;

    const response = await fetchImpl(url.toString(), { headers, signal, redirect: 'follow' });

    const setCookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];

    if (!response.ok) {
      throw new Error(`[netease] ${url.pathname} HTTP ${response.status}`);
    }

    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error(`[netease] ${url.pathname} 返回非 JSON`, { cause: error });
    }

    const bodyCookie = typeof data?.cookie === 'string' ? [data.cookie] : [];
    const merged = mergeCookies(session?.cookie || '', [...setCookies, ...bodyCookie]);
    if (session && merged && merged !== session.cookie) {
      session.cookie = merged;
      session.updatedAt = Date.now();
    }

    if (typeof data?.code === 'number' && data.code !== expectCode) {
      throw new Error(`[netease] ${url.pathname} code=${data.code}`);
    }

    return data;
  }

  return { requestJson };
}

/** 组装 provider + 底层客户端，供工具与路由共用。 */
export function createNetease({ session, fetchImpl } = {}) {
  const http = createNeteaseHttp({ session, fetchImpl });
  const client = createNeteaseClient({ http });
  const provider = createNeteaseProvider({ http, client });
  return { http, client, provider };
}

import { mergeCookies } from './netease.js';
import { qrSvg } from './qr.js';

const LOGIN_BASE = 'https://music.163.com';

/**
 * 网易云扫码登录。
 *
 * Host 进程无法读取浏览器 Cookie，所以走官方网页的二维码登录流程：
 *   1. unikey  → 拿到一次性 key，生成二维码
 *   2. client/login 轮询 → 800 过期 / 801 待扫 / 802 已扫 / 803 成功
 *   3. 803 时响应（Set-Cookie 或响应体）带 MUSIC_U，写进 session
 *
 * 轮询由客户端驱动（面板每 2 秒问一次），Host 不持有定时器。
 */
export function createLoginFlow({ session, fetchImpl = globalThis.fetch } = {}) {
  let state = {
    status: 'idle',
    unikey: '',
    qrSvg: '',
    message: '',
    startedAt: 0,
  };

  async function request(path, params = {}) {
    const url = new URL(path, LOGIN_BASE);
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, String(value));
    }

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Referer: 'https://music.163.com/',
      Accept: 'application/json, text/plain, */*',
    };
    if (session.cookie) headers.Cookie = session.cookie;

    const response = await fetchImpl(url.toString(), { headers });
    const setCookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
    const data = await response.json().catch(() => ({}));

    const bodyCookie = typeof data?.cookie === 'string' ? [data.cookie] : [];
    const merged = mergeCookies(session.cookie, [...setCookies, ...bodyCookie]);
    if (merged && merged !== session.cookie) {
      session.cookie = merged;
      session.updatedAt = Date.now();
    }

    return data;
  }

  async function fetchProfile() {
    const data = await request('/api/nuser/account/get', {});
    if (data?.code === 200 && data?.profile) {
      session.profile = {
        userId: data.profile.userId ?? data.account?.id,
        nickname: data.profile.nickname || '',
        avatarUrl: data.profile.avatarUrl || '',
      };
      return session.profile;
    }
    return null;
  }

  async function start() {
    const data = await request('/api/login/qrcode/unikey', { type: 1 });
    if (data?.code !== 200 || !data?.unikey) {
      throw new Error(`获取二维码失败：${data?.message || data?.code || '未知错误'}`);
    }

    const content = `https://music.163.com/login?codekey=${data.unikey}`;
    state = {
      status: 'waiting',
      unikey: data.unikey,
      qrSvg: qrSvg(content, { size: 220 }),
      message: '用网易云音乐 App 扫码登录',
      startedAt: Date.now(),
    };
    return state;
  }

  async function poll() {
    if (!state.unikey) return state;

    // 二维码本身有效期约 5 分钟，超时后不再打接口。
    if (Date.now() - state.startedAt > 5 * 60 * 1000 && state.status !== 'ok') {
      state = { ...state, status: 'expired', message: '二维码已过期，请刷新' };
      return state;
    }

    const data = await request('/api/login/qrcode/client/login', {
      key: state.unikey,
      type: 1,
    });

    const code = Number(data?.code);
    if (code === 800) {
      state = { ...state, status: 'expired', message: '二维码已过期，请刷新' };
      return state;
    }
    if (code === 801) {
      state = { ...state, status: 'waiting', message: '等待扫码…' };
      return state;
    }
    if (code === 802) {
      state = { ...state, status: 'scanned', message: '已扫码，请在手机上确认' };
      return state;
    }
    if (code === 803) {
      const profile = await fetchProfile().catch(() => null);
      state = {
        ...state,
        status: 'ok',
        message: profile?.nickname ? `已登录：${profile.nickname}` : '登录成功',
      };
      return state;
    }

    state = { ...state, message: data?.message || `登录状态未知（${code || '无返回'}）` };
    return state;
  }

  function reset() {
    state = { status: 'idle', unikey: '', qrSvg: '', message: '', startedAt: 0 };
    return state;
  }

  function snapshot() {
    const loggedIn = /(^|;\s*)MUSIC_U=/.test(session.cookie || '');
    // 二维码只在扫码过程中有用，登录后不再随每次状态轮询返回 9KB 的 SVG。
    const { qrSvg: _qr, ...rest } = state;
    return { ...rest, qrSvg: state.status === 'ok' || state.status === 'idle' ? '' : state.qrSvg, loggedIn, profile: session.profile };
  }

  async function restoreProfile() {
    if (!session.cookie) return null;
    return fetchProfile().catch(() => null);
  }

  /**
   * 手动 Cookie 登录。
   *
   * 扫码链路会被网易云风控拦下来（`client/login` 返回 8821「安全环境风险」），
   * 这台机器的出口 IP 大概已经被标记，换几张码都过不去。兜底方案是让用户
   * 从浏览器里复制 `MUSIC_U`。两种粘贴都支持：整条 cookie 串，或只给值。
   */
  async function loginWithCookie(raw) {
    const text = String(raw || '').trim();
    if (!text) throw new Error('Cookie 不能为空');

    const looksLikePair = /(^|;\s*)[^=;\s]+=/.test(text);
    const injected = looksLikePair ? text : `MUSIC_U=${text}`;
    if (!/(^|;\s*)MUSIC_U=/.test(injected)) {
      throw new Error('这条 Cookie 里没有 MUSIC_U，请确认复制的是登录状态下的 Cookie');
    }

    const previous = session.cookie;
    session.cookie = mergeCookies(session.cookie, injected.split(';'));

    const profile = await fetchProfile().catch(() => null);
    if (!profile) {
      session.cookie = previous;
      throw new Error('Cookie 无效或已过期（没能取到账号信息）');
    }

    state = {
      status: 'ok',
      unikey: '',
      qrSvg: '',
      message: `已登录：${profile.nickname}`,
      startedAt: Date.now(),
    };
    return snapshot();
  }

  return { start, poll, reset, snapshot, restoreProfile, loginWithCookie };
}

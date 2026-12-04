const BASE = '/moodtune/api';

async function request(path, options = {}) {
  const response = await fetch(`${BASE}/${path}`, {
    cache: 'no-store',
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) },
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`接口返回非 JSON（${response.status}）`);
  }
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `请求失败（${response.status}）`);
  }
  return data;
}

export const api = {
  state: () => request('state'),
  player: action => request('player', { method: 'POST', body: JSON.stringify(action) }),
  setEq: (eq, effects) => request('eq', { method: 'POST', body: JSON.stringify({ eq, effects }) }),
  loginStart: () => request('login/start', { method: 'POST', body: '{}' }),
  loginPoll: () => request('login/poll', { method: 'POST', body: '{}' }),
  logout: () => request('login/logout', { method: 'POST', body: '{}' }),
};

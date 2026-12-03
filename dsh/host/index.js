import { createLoginFlow } from './auth.js';
import { createLlm } from './llm.js';
import { createNetease, createSessionState } from './netease.js';
import { registerRoutes } from './routes.js';
import { createStateStore } from './state.js';
import { openFileDomain } from './storage.js';
import { registerTools } from './tools.js';

/**
 * MoodTune 的 Host 半。
 *
 * 职责：网易云检索/播放地址、四阶段检索管线、工具注册、HTTP 路由，
 * 以及把播放器与会话 sidecar 持久化到 `$DSH_HOME/storages/moodtune/`。
 * 渲染与音频在 Client 半（`./client`）。
 *
 * 注意：第三方插件无法 import `@deepseek-ai/*` 官方包，所以这个包只依赖
 * `ctx` 服务、Node 内置模块和 `vendor/` 里的本地副本。
 */
export const name = 'moodtune-dsh';
export const inject = ['tools', 'webServer', 'llm'];

export async function apply(ctx, config = {}) {
  const session = createSessionState();

  const domain = await openFileDomain();
  ctx.effect(() => () => {
    void domain.close();
  }, 'moodtune: flush storage');

  const store = createStateStore({ domain });

  const saved = store.auth();
  if (saved?.cookie) {
    session.cookie = saved.cookie;
    session.profile = saved.profile || null;
  }

  const netease = createNetease({ session });
  const login = createLoginFlow({ session });
  const llm = createLlm({ ctx, config });

  const deps = { config, ctx, llm, login, netease, session, store };

  ctx.effect(() => registerRoutes({ ctx, deps }), 'moodtune: http routes');
  ctx.effect(() => registerTools({ ctx, deps }), 'moodtune: tools');

  // 登录态是跨进程持久化的，启动时顺手把昵称补回来（失败不影响可用性）。
  if (session.cookie) {
    login.restoreProfile().catch(() => {});
  }

  ctx.logger?.info?.('[moodtune] host ready');
}

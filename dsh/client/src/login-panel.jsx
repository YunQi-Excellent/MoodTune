import { useEffect, useState } from 'react';
import { api } from './api.js';

/**
 * 扫码登录。
 *
 * Host 进程读不到浏览器 Cookie，所以走网易云官方网页的二维码登录：
 * Host 拿 unikey 并生成二维码 SVG，这里只负责显示和轮询。
 */
export function LoginPanel({ auth, onChanged, t }) {
  const [login, setLogin] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setError('');
    try {
      const result = await api.loginStart();
      setLogin(result.login);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!login || login.status === 'ok' || login.status === 'expired') return undefined;
    const timer = setInterval(async () => {
      try {
        const result = await api.loginPoll();
        setLogin(result.login);
        if (result.login.status === 'ok') onChanged?.();
      } catch (e) {
        setError(e.message);
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [login?.status, login?.unikey]);

  if (auth?.loggedIn) {
    return (
      <div className="mt-login mt-login-done">
        {auth.profile?.avatarUrl
          ? <img className="mt-avatar" src={auth.profile.avatarUrl} alt="" />
          : <span className="mt-avatar mt-avatar-fallback">{t('login.me')}</span>}
        <span className="mt-login-name">{auth.profile?.nickname || t('login.loggedIn')}</span>
        <button
          type="button"
          onClick={async () => {
            await api.logout().catch(() => {});
            onChanged?.();
          }}
        >
          {t('login.logout')}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-login">
      {!login ? (
        <button type="button" disabled={busy} onClick={start}>
          {busy ? t('login.starting') : t('login.scan')}
        </button>
      ) : (
        <div className="mt-login-scan">
          <img
            className="mt-qr"
            alt={t('login.qrAlt')}
            src={`data:image/svg+xml;utf8,${encodeURIComponent(login.qrSvg)}`}
          />
          <div className="mt-login-hint">
            <p>{login.message}</p>
            <button type="button" onClick={start}>{t('login.refresh')}</button>
          </div>
        </div>
      )}
      {error ? <p className="mt-error">{error}</p> : null}
    </div>
  );
}

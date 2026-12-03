import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { getEngine } from './engine.js';
import { EqPanel } from './eq-panel.jsx';
import { LoginPanel } from './login-panel.jsx';
import { formatTime } from './format.js';

const MODE_ORDER = { sequential: 'repeat-one', 'repeat-one': 'shuffle', shuffle: 'sequential' };

/**
 * 输入框上方的播放条（`conversation.input.dock`）。
 *
 * 它只是遥控器：真正的播放状态在 Host，音频引擎是模块级单例，
 * 所以收起面板、切换会话都不会中断播放。
 *
 * 视觉上它被做成 composer 卡片的「顶盖」：EQ / 登录 / 提示这些面板放在
 * 主行**上方**，主行永远贴着卡片，展开面板时不会把它顶离卡片。
 */
export function PlayerBar({ t }) {
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');
  const [eqOpen, setEqOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [progress, setProgress] = useState({ positionMs: 0, durationMs: 0 });
  const [needsGesture, setNeedsGesture] = useState(false);
  const [logoutArmed, setLogoutArmed] = useState(false);
  const engineRef = useRef(null);
  if (!engineRef.current) engineRef.current = getEngine();
  const engine = engineRef.current;

  const refresh = useCallback(async () => {
    try {
      const next = await api.state();
      setSnapshot(next);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => engine.onTime((positionMs, durationMs) => {
    setProgress({ positionMs, durationMs });
  }), [engine]);

  useEffect(() => engine.onEnded(() => {
    api.player({ action: 'ended' }).then(refresh).catch(() => {});
  }), [engine, refresh]);

  const player = snapshot?.player;
  const queue = player?.queue || [];
  const track = queue[player?.index ?? 0] || null;
  const trackId = track ? String(track.id) : '';

  useEffect(() => {
    if (!player) return;
    engine.setVolume(player.volume);
  }, [engine, player?.volume]);

  useEffect(() => {
    if (!snapshot) return;
    engine.applyEq(snapshot.eq);
    engine.applyEffects(snapshot.effects);
  }, [engine, snapshot?.eq, snapshot?.effects]);

  useEffect(() => {
    if (!player) return undefined;
    let cancelled = false;
    (async () => {
      if (!track) {
        engine.pause();
        return;
      }
      await engine.load(track).catch(() => {});
      if (cancelled) return;
      if (player.playing) {
        try {
          await engine.play();
          setNeedsGesture(false);
        } catch {
          setNeedsGesture(true);
        }
      } else {
        engine.pause();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [engine, trackId, player?.playing]);

  const act = useCallback((action) => {
    api.player(action).then(refresh).catch(e => setError(e.message));
  }, [refresh]);

  // 拖动滑杆时不要每个像素都打一次接口。
  const debounceRef = useRef(null);
  const actLater = useCallback((action) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      api.player(action).then(refresh).catch(e => setError(e.message));
    }, 260);
  }, [refresh]);

  const duration = progress.durationMs || track?.durationMs || 0;
  const position = Math.min(progress.positionMs, duration);
  const mode = player?.mode || 'sequential';

  return (
    <div className="mt-dock">
      {needsGesture ? (
        <div className="mt-gesture">
          <button type="button" onClick={() => engine.play().then(() => setNeedsGesture(false)).catch(() => {})}>
            {t('bar.gesture')}
          </button>
        </div>
      ) : null}

      {eqOpen ? (
        <EqPanel
          eq={snapshot?.eq}
          t={t}
          onApply={(next) => {
            engine.applyEq(next);
            api.setEq(next).then(refresh).catch(e => setError(e.message));
          }}
        />
      ) : null}

      {loginOpen ? (
        <LoginPanel auth={snapshot?.auth} onChanged={refresh} t={t} />
      ) : null}

      {error ? <div className="mt-error">{error}</div> : null}

      <div className="mt-bar">
        <div className="mt-now">
          {track?.cover
            ? <img className="mt-cover" src={track.cover} alt="" loading="lazy" />
            : <div className="mt-cover mt-cover-empty">♪</div>}
          <div className="mt-titles">
            <div className="mt-title" title={track?.name || ''}>
              {track ? track.name : t('bar.emptyTitle')}
            </div>
            <div className="mt-artist" title={track?.artists || ''}>
              {track ? (track.artists || '') : t('bar.emptyHint')}
            </div>
          </div>
        </div>

        <div className="mt-transport">
          <button type="button" title={t('bar.prev')} onClick={() => act({ action: 'prev' })} disabled={!queue.length}>⏮</button>
          <button
            type="button"
            className="mt-play"
            title={player?.playing ? t('bar.pause') : t('bar.play')}
            onClick={() => act({ action: 'toggle' })}
            disabled={!queue.length}
          >
            {player?.playing ? '⏸' : '▶'}
          </button>
          <button type="button" title={t('bar.next')} onClick={() => act({ action: 'next' })} disabled={!queue.length}>⏭</button>
        </div>

        <div className="mt-progress">
          <span className="mt-time">{formatTime(position)}</span>
          <input
            type="range"
            min="0"
            max={Math.max(duration, 1)}
            step="1000"
            value={position}
            disabled={!track || !duration}
            onChange={(event) => {
              const next = Number(event.target.value);
              engine.seek(next);
              setProgress(current => ({ ...current, positionMs: next }));
              actLater({ action: 'seek', positionMs: next });
            }}
          />
          <span className="mt-time">{formatTime(duration)}</span>
        </div>

        <div className="mt-side">
          <button
            type="button"
            className="mt-chip"
            title={t('bar.mode')}
            onClick={() => act({ action: 'mode', mode: MODE_ORDER[mode] })}
          >
            {t(`mode.${mode}`)}
          </button>
          <span className="mt-count" title={t('bar.queue')}>{queue.length}</span>
          <input
            className="mt-volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={player?.volume ?? 0.8}
            title={t('bar.volume')}
            onChange={(event) => {
              const volume = Number(event.target.value);
              engine.setVolume(volume);
              actLater({ action: 'volume', volume });
            }}
          />
          <button
            type="button"
            className={eqOpen ? 'mt-chip mt-chip-on' : 'mt-chip'}
            onClick={() => setEqOpen(open => !open)}
          >
            EQ
          </button>
          <button
            type="button"
            className={loginOpen ? 'mt-chip mt-chip-on' : 'mt-chip'}
            onClick={() => setLoginOpen(open => !open)}
          >
            {snapshot?.auth?.loggedIn
              ? (snapshot.auth.profile?.nickname || t('login.me'))
              : t('login.enter')}
          </button>
          {snapshot?.auth?.loggedIn ? (
            <button
              type="button"
              className={logoutArmed ? 'mt-chip mt-chip-danger' : 'mt-chip mt-chip-quiet'}
              title={t('login.logoutHint')}
              onClick={async () => {
                if (!logoutArmed) {
                  setLogoutArmed(true);
                  setTimeout(() => setLogoutArmed(false), 3000);
                  return;
                }
                setLogoutArmed(false);
                engine.pause();
                await api.logout().catch(() => {});
                await refresh();
              }}
            >
              {logoutArmed ? t('login.logoutConfirm') : t('login.logoutShort')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

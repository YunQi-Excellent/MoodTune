import { useState } from 'react';
import { api } from './api.js';

/**
 * `moodtune_search` 的结果卡片。
 *
 * 结果卡片走 `tool.call.toolview`（按工具名 keyed），不替换宿主的对话渲染。
 * 卡片数据来自 output.presentationMeta——canonical 值不下发到客户端。
 */
export function TrackCard({ block, t }) {
  const [added, setAdded] = useState(() => new Set());
  const [busy, setBusy] = useState(false);

  if (block.phase !== 'result') {
    return <div className="mt-card mt-card-pending">{t('card.searching')}</div>;
  }
  if (block.isError) {
    return <div className="mt-card mt-card-error">{t('card.failed')}</div>;
  }

  const tracks = block.meta?.tracks || [];
  if (tracks.length === 0) {
    return <div className="mt-card mt-card-pending">{block.meta?.message || t('card.empty')}</div>;
  }

  function add(track) {
    setBusy(true);
    api.player({ action: 'add', tracks: [track] })
      .then(() => setAdded(current => new Set(current).add(track.id)))
      .catch(() => {})
      .finally(() => setBusy(false));
  }

  function playAll() {
    setBusy(true);
    api.player({ action: 'set-queue', tracks, play: true })
      .catch(() => {})
      .finally(() => setBusy(false));
  }

  return (
    <div className="mt-card">
      <div className="mt-card-head">
        <span className="mt-card-title">{block.meta?.message || t('card.title')}</span>
        <span className="mt-card-count">{tracks.length}</span>
        <button type="button" className="mt-card-action" disabled={busy} onClick={playAll}>
          {t('card.playAll')}
        </button>
      </div>
      <ul className="mt-card-list">
        {tracks.map((track, index) => (
          <li key={`${track.id}-${index}`}>
            <span className="mt-card-index">{index + 1}</span>
            {track.cover ? <img className="mt-card-cover" src={track.cover} alt="" loading="lazy" /> : null}
            <div className="mt-card-meta">
              <div className="mt-card-name" title={track.name}>{track.name}</div>
              <div className="mt-card-sub">
                {[track.artists, track.album].filter(Boolean).join(' · ')}
              </div>
            </div>
            <span className="mt-card-reason">{track.reason}</span>
            <button
              type="button"
              className="mt-card-add"
              title={t('card.add')}
              disabled={busy || added.has(track.id)}
              onClick={() => add(track)}
            >
              {added.has(track.id) ? '✓' : '+'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

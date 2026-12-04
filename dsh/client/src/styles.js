/**
 * 播放条样式。
 *
 * 设计目标：让播放条看起来是输入卡片的「顶盖」，而不是浮在上面的另一块东西。
 * 做法：
 *   1. 宽度对齐 `--dsh-composer-card-max-width`，左右居中；
 *   2. 负 margin 吃掉 composer stack 的 6px 间距，和卡片贴死；
 *   3. 只在顶部保留 `--dsw-radius-panel`（28px）圆角，下沿一条分隔线；
 *   4. `::before` 向下延伸 28px 用卡片同色填充，盖住卡片顶部圆角留下的缺口。
 *
 * 颜色一律用真实存在的 `--dsw-*` token，并且保留兜底值：token 改名最多
 * 变成中性色，不会像之前那样退回近黑导致文字消失。
 */
export const CSS = `
.mt-dock {
  position: relative;
  z-index: 0;
  box-sizing: border-box;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 952px);
  margin: 0 auto calc(-1 * var(--dsh-composer-stack-gap, 6px));
  border-radius: var(--dsw-radius-panel, 28px) var(--dsw-radius-panel, 28px) 0 0;
  background: linear-gradient(
    to bottom,
    var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.10)) 0%,
    var(--dsw-specific-input-major, rgba(127, 127, 127, 0.06)) 62%
  );
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 12.5px;
  line-height: 1.35;
}
.mt-dock::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  height: calc(var(--dsw-radius-panel, 28px) + 2px);
  background: var(--dsw-specific-input-major, rgba(127, 127, 127, 0.06));
  z-index: -1;
}

/* ---- 主行 ---- */
.mt-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
}
.mt-now {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 0 1 260px;
  min-width: 0;
}
.mt-cover {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: calc(var(--dsw-radius-sm, 8px) + 2px);
  object-fit: cover;
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.14));
}
.mt-cover-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
}
.mt-titles { min-width: 0; }
.mt-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #1f2328);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-artist {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---- 传输控制 ---- */
.mt-transport {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.mt-dock button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font: inherit;
  color: var(--dsw-alias-label-secondary, #444);
  background: transparent;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.mt-dock button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-primary, #111);
}
.mt-dock button:disabled { opacity: 0.4; cursor: default; }
.mt-transport button {
  width: 28px;
  height: 28px;
  font-size: 12px;
}
.mt-play {
  width: 30px !important;
  height: 30px !important;
  font-size: 12px !important;
  color: var(--dsw-alias-label-on-color, #fff) !important;
  background: var(--dsw-alias-brand-primary, #3b82f6) !important;
}
.mt-play:hover:not(:disabled) {
  background: var(--dsw-alias-brand-primary, #3b82f6) !important;
  color: var(--dsw-alias-label-on-color, #fff) !important;
  opacity: 0.88;
}

/* ---- 进度 ---- */
.mt-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 96px;
  max-width: 420px;
}
.mt-progress input {
  width: 100%;
  height: 4px;
  accent-color: var(--dsw-alias-brand-primary, #3b82f6);
  cursor: pointer;
}
.mt-progress input:disabled { cursor: default; opacity: 0.6; }
.mt-time {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  white-space: nowrap;
}

/* ---- 右侧 ---- */
.mt-side {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
  margin-left: auto;
}
.mt-chip {
  height: 24px;
  padding: 0 9px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}
.mt-chip-on {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.16)) !important;
  color: var(--dsw-alias-label-primary, #111) !important;
}
/* 退出登录：平时低调，点一次变红要二次确认，避免误触。 */
.mt-chip-quiet {
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9)) !important;
}
.mt-chip-quiet:hover {
  color: var(--dsw-alias-label-primary, #111) !important;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.16)) !important;
}
.mt-chip-danger {
  color: #fff !important;
  background: #d93b3b !important;
  border-color: #d93b3b !important;
}
.mt-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  padding: 0 2px;
}
.mt-volume {
  width: 54px;
  height: 4px;
  accent-color: var(--dsw-alias-label-secondary, #666);
  cursor: pointer;
}

/* ---- 提示 / 面板 ---- */
.mt-gesture, .mt-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  font-size: 11.5px;
}
.mt-error { color: var(--dsw-alias-label-danger, #d1242f); }
.mt-gesture button {
  height: 24px;
  padding: 0 10px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)) !important;
}
.mt-eq, .mt-login {
  padding: 9px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
}
.mt-eq-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-bottom: 9px;
}
.mt-eq-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mt-eq-group-label {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
}
.mt-eq-preset {
  height: 22px;
  padding: 0 8px !important;
  font-size: 11px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}
.mt-eq-bands { display: flex; align-items: flex-end; gap: 6px; }
.mt-eq-band {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  flex: 1 1 0;
  min-width: 0;
}
.mt-eq-band input {
  -webkit-appearance: slider-vertical;
  appearance: slider-vertical;
  writing-mode: vertical-lr;
  width: 16px;
  height: 64px;
  accent-color: var(--dsw-alias-brand-primary, #3b82f6);
}
.mt-eq-value {
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
}
.mt-eq-freq {
  font-size: 9.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
  white-space: nowrap;
}
.mt-eq-actions { display: flex; justify-content: flex-end; margin-top: 2px; }
.mt-eq-actions button {
  height: 22px;
  padding: 0 9px !important;
  font-size: 11px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)) !important;
}

/* ---- 登录 ---- */
.mt-login { display: flex; align-items: center; gap: 10px; }
.mt-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  object-fit: cover;
}
.mt-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10.5px;
  color: var(--dsw-alias-label-secondary, #555);
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.16));
}
.mt-login-name { font-size: 12px; font-weight: 600; }
.mt-login > button, .mt-login-hint button {
  height: 24px;
  padding: 0 10px !important;
  font-size: 11.5px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)) !important;
}
.mt-login-scan { display: flex; gap: 12px; align-items: center; }
.mt-qr {
  width: 116px;
  height: 116px;
  border-radius: calc(var(--dsw-radius-sm, 8px));
  background: #fff;
  padding: 4px;
}
.mt-login-hint p {
  margin: 0 0 6px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, #555);
}

/* ---- 结果卡片 ---- */
.mt-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  border-radius: var(--dsw-radius-md, 12px);
  padding: 9px 11px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.05));
  color: var(--dsw-alias-label-primary, #1f2328);
}
.mt-card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; }
.mt-card-title { font-size: 12.5px; font-weight: 600; }
.mt-card-count {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  font-variant-numeric: tabular-nums;
}
.mt-card-action {
  margin-left: auto;
  height: 24px;
  padding: 0 10px;
  font-size: 11.5px;
  font: inherit;
  color: var(--dsw-alias-label-primary, #111);
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 999px;
  cursor: pointer;
}
.mt-card-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.mt-card-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1px; }
.mt-card-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px;
  border-radius: calc(var(--dsw-radius-sm, 8px));
}
.mt-card-list li:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.10)); }
.mt-card-index {
  width: 16px;
  text-align: right;
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.85));
  font-variant-numeric: tabular-nums;
}
.mt-card-cover { width: 30px; height: 30px; border-radius: calc(var(--dsw-radius-sm, 8px) - 2px); object-fit: cover; flex: 0 0 30px; }
.mt-card-meta { min-width: 0; flex: 0 1 auto; }
.mt-card-name {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-sub {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-reason {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.9));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mt-card-add {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  font: inherit;
  color: var(--dsw-alias-label-secondary, #444);
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.2));
  border-radius: 999px;
  cursor: pointer;
}
.mt-card-add:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.mt-card-add:disabled { opacity: 0.55; cursor: default; }
.mt-card-pending, .mt-card-error {
  padding: 7px 11px;
  font-size: 11.5px;
  border: 1px dashed var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-secondary, rgba(127, 127, 127, 0.95));
}
.mt-card-error { color: var(--dsw-alias-label-danger, #d1242f); }
`;

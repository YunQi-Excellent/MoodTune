export function formatTime(ms) {
  const total = Math.max(Math.round((Number(ms) || 0) / 1000), 0);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

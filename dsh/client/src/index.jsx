import { PlayerBar } from './player-bar.jsx';
import { TrackCard } from './track-card.jsx';
import { CSS } from './styles.js';

const zh = {
  'bar.emptyTitle': '还没有在听的歌',
  'bar.emptyHint': '试着说：深夜写代码听的歌，8 首',
  'bar.play': '播放',
  'bar.pause': '暂停',
  'bar.prev': '上一首',
  'bar.next': '下一首',
  'bar.mode': '播放模式',
  'bar.queue': '队列中的歌曲数',
  'bar.volume': '音量',
  'bar.gesture': '点击这里开始播放',
  'mode.sequential': '顺序',
  'mode.repeat-one': '单曲',
  'mode.shuffle': '随机',
  'eq.reset': '回到原声',
  'login.enter': '登录',
  'login.me': '我的',
  'login.scan': '扫码登录网易云',
  'login.starting': '正在获取二维码…',
  'login.qrAlt': '网易云登录二维码',
  'login.refresh': '刷新二维码',
  'login.loggedIn': '已登录',
  'login.logout': '退出',
  'login.logoutShort': '退出登录',
  'login.logoutConfirm': '确认退出？',
  'login.logoutHint': '清除本地保存的网易云登录凭据',
  'card.searching': '正在按语境检索…',
  'card.failed': '这次检索失败了，可以再说一次或换个说法。',
  'card.empty': '没有找到合适的歌。',
  'card.title': '为你挑了一批',
  'card.playAll': '全部播放',
  'card.add': '加入队列',
};

const en = {
  'bar.emptyTitle': 'Nothing playing yet',
  'bar.emptyHint': 'Try: quiet songs for late-night coding, 8 tracks',
  'bar.play': 'Play',
  'bar.pause': 'Pause',
  'bar.prev': 'Previous',
  'bar.next': 'Next',
  'bar.mode': 'Playback mode',
  'bar.queue': 'Tracks in queue',
  'bar.volume': 'Volume',
  'bar.gesture': 'Click to start playback',
  'mode.sequential': 'In order',
  'mode.repeat-one': 'Repeat one',
  'mode.shuffle': 'Shuffle',
  'eq.reset': 'Reset to flat',
  'login.enter': 'Sign in',
  'login.me': 'Account',
  'login.scan': 'Scan to sign in to NetEase',
  'login.starting': 'Fetching QR code…',
  'login.qrAlt': 'NetEase sign-in QR code',
  'login.refresh': 'Refresh QR code',
  'login.loggedIn': 'Signed in',
  'login.logout': 'Sign out',
  'login.logoutShort': 'Sign out',
  'login.logoutConfirm': 'Confirm?',
  'login.logoutHint': 'Delete the NetEase credential stored on this machine',
  'card.searching': 'Searching by mood…',
  'card.failed': 'This search failed. Try again or rephrase.',
  'card.empty': 'Nothing suitable found.',
  'card.title': 'Picked for you',
  'card.playAll': 'Play all',
  'card.add': 'Add to queue',
};

function injectStyles() {
  const style = document.createElement('style');
  style.setAttribute('data-moodtune', '');
  style.textContent = CSS;
  document.head.appendChild(style);
  return () => style.remove();
}

const plugin = {
  name: 'moodtune',
  inject: ['slots', 'locale'],
  apply(ctx) {
    ctx.effect(() => ctx.locale.register('moodtune', { zh, en }), 'moodtune: locale');

    ctx.effect(() => injectStyles(), 'moodtune: styles');

    ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
      name: 'conversation.input.dock',
      id: 'moodtune-player',
      order: 20,
      locale: 'moodtune',
    }, PlayerBar));

    ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview',
      key: 'moodtune_search',
      locale: 'moodtune',
    }, TrackCard));
  },
};

export default plugin;

import qrcode from '../vendor/qr.js';

/**
 * 生成二维码 SVG 字符串。
 *
 * 放在 Host 侧生成而不是 Client 侧：DSH 的客户端 bundle 只能使用
 * baseline 模块（react 等），不允许引入第三方运行时依赖。
 * Host 侧是普通 Node 环境，可以自由打包。
 *
 * @param {string} text
 * @param {{size?: number, margin?: number, label?: string}} [options]
 */
export function qrSvg(text, { size = 240, margin = 4 } = {}) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();

  const count = qr.getModuleCount();
  const box = count + margin * 2;
  const parts = [];

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!qr.isDark(row, col)) continue;
      parts.push(`M${col + margin} ${row + margin}h1v1h-1z`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="网易云登录二维码"><rect width="${box}" height="${box}" fill="#fff"/><path d="${parts.join('')}" fill="#000"/></svg>`;
}

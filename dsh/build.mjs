import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('.', import.meta.url);
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));

await mkdir(new URL('lib/', root), { recursive: true });

const result = await build({
  entryPoints: [fileURLToPath(new URL('client/src/index.jsx', root))],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'automatic',
  // 只外置宿主模块表里已有的模块：打进去会出现第二份 React。
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
  logLevel: 'info',
});

const code = result.outputFiles[0].text;

const wrapper = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(pkg.name)},
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
${code}
    return module.exports.default || module.exports;
  },
});
`;

await writeFile(new URL('lib/client.js', root), wrapper);
console.log(`built lib/client.js (${(wrapper.length / 1024).toFixed(1)} KiB)`);

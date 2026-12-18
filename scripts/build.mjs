#!/usr/bin/env node
// Builds PDF Toolbox into dist/ — the app itself is dist/index.html, so the site root opens
// it directly.
//
//   npm run build
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { createAppConfig, buildCsp } from './lib/vite-config.mjs';
import { collectNotices } from './lib/notices.mjs';
import { distDir } from './lib/paths.mjs';

const started = Date.now();

console.log('\n▶ Building PDF Toolbox');
await build({ ...(await createAppConfig()), logLevel: 'warn' });

// The app used to live at ./pdf-toolbox/ (when the site was a multi-tool launcher). Keep old
// bookmarks working with a tiny redirect page back to the site root.
fs.mkdirSync(path.join(distDir, 'pdf-toolbox'), { recursive: true });
fs.writeFileSync(
  path.join(distDir, 'pdf-toolbox', 'index.html'),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${buildCsp().replace(/"/g, '&quot;')}" />
    <meta name="referrer" content="no-referrer" />
    <meta http-equiv="refresh" content="0; url=../" />
    <title>PDF Toolbox has moved</title>
  </head>
  <body>
    <p>PDF Toolbox has moved to <a href="../">the site root</a>.</p>
  </body>
</html>
`,
);

// GitHub Pages: serve files verbatim (no Jekyll processing).
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
fs.copyFileSync(
  path.join(import.meta.dirname, 'OFFLINE-README.txt'),
  path.join(distDir, 'OFFLINE-README.txt'),
);
fs.copyFileSync(path.join(import.meta.dirname, 'serve.mjs'), path.join(distDir, 'serve.mjs'));
const notices = collectNotices();
fs.writeFileSync(path.join(distDir, 'THIRD-PARTY-NOTICES.txt'), notices.text);
console.log(`  Wrote licence notices for ${notices.count} bundled packages`);

console.log(`\n✔ Built PDF Toolbox into dist/ in ${((Date.now() - started) / 1000).toFixed(1)}s`);
